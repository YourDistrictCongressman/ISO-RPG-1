//! The training range: a separate map where the commander (and a few
//! soldiers) learn the game, one station at a time, like going down a
//! checklist.
//!
//! Nine firing ranges side by side, all facing north, each behind a boom
//! gate that lifts when its station starts. An instructor stands at the
//! mouth of each. South of them is the base (HQ, tents, a parked tank,
//! soldiers idling and smoking); east is the walled arena for the
//! graduation skirmish. The fog of war is cleared everywhere except the
//! range where it's taught.
//!
//! Stations:
//!  1. Cigar and Shift routes (stabbed, smoke to heal, one order there and back)
//!  2. Grenades over a wall (dummies behind it, a restock pad by the entrance)
//!  3. Cover (a rifleman, a boulder, a dummy)
//!  4. Clearing trees (shoot down a row of trees blocking the way)
//!  5. Sandbags (a machine gunner digs in and goes on overwatch; dummies down the range)
//!  6. The field medic (a wounded rifleman at the far end)
//!  7. Selection (four riflemen: pull back only the wounded one)
//!  8. Supply crates (a medkit, grenades and a promotion)
//!  9. Fog and scouting (find the squad lost in the fog)
//! 10. Graduation (a few real enemies in the arena)
//!
//! It always starts from the first station (it's short); leaving resets it.
//! (Starting part-way is still supported by the setup, with the earlier
//! gates open and the soldiers trained so far waiting at the base.)

use std::f32::consts::PI;

use bevy::prelude::*;

use crate::actions::{Action, HighlightAction};
use crate::combat::Weapon;
use crate::cover::InCover;
use crate::crates::{CrateContents, CratesOpened, spawn_crate};
use crate::fog::{Dormant, Fog};
use crate::grenade::{GrenadePouch, MAX_GRENADES};
use crate::gunner::Emplacement;
use crate::handheld::{HandAction, HandKind};
use crate::level::LevelLayout;
use crate::map::{MAP_SIZE, MapData};
use crate::menu::{MenuAction, spawn_button};
use crate::models::Dying;
use crate::morale::Fleeing;
use crate::selection::{PLAYER_FACTION, ShiftRoute, Waypoints, shift_held};
use crate::stance::Overwatch;
use crate::state::{AppState, CrateReward, Paused, Progress, SetupSet, in_game, in_tutorial};
use crate::story::say;
use crate::units::{Faction, Health, Npc, Path, Selected, Unit, UnitKind, plan_path, spawn_unit, unit_scale};
use crate::util::{GameRng, Rng, hash2};

/// Stations, the graduation included.
pub const STATIONS: usize = 10;
/// Firing ranges (every station but the graduation has one).
const LANES: usize = 9;
/// Tiles across the inside of a range...
const LANE_W: i32 = 7;
/// ...and from one range to the next (a two-tile wall between).
const PITCH: i32 = 9;
/// West edge of the first range.
const LANE_X0: i32 = 18;
/// The inside of every range runs from this row (north end)...
const NORTH: i32 = 60;
/// ...to the gate row (exclusive). Rows count up going south.
const GATE_Z: i32 = 93;
/// The walls stand on these rows at the north end.
const NORTH_WALL: i32 = 58;
/// The arena: inside columns and the gate in its south wall.
const ARENA_X0: i32 = 102;
const ARENA_X1: i32 = 122;
const ARENA_GATE: (i32, i32) = (108, 115);
/// The range taught in the dark.
const FOG_LANE: usize = 8;
/// Where trained soldiers fall in (south of the HQ).
const MUSTER: Vec2 = Vec2::new(30.0, 118.5);
/// Wait this long (game seconds) after a station before the next one opens.
const BREATHER: f32 = 3.0 * crate::speed::BASE_SPEED;
/// The stab that opens the first lesson.
const STAB: f32 = 35.0;
/// Never let the commander drop below this here (it's training).
const HERO_FLOOR: f32 = 5.0;

pub struct TutorialPlugin;

impl Plugin for TutorialPlugin {
    fn build(&self, app: &mut App) {
        app.add_systems(
            OnEnter(AppState::InGame),
            (setup_tutorial.in_set(SetupSet::Resources), spawn_tutorial.in_set(SetupSet::Spawn)).run_if(in_tutorial),
        )
        .add_systems(
            Update,
            (
                light_fog,
                drive,
                skip_button,
                show_panel,
                keep_dummies,
                protect_hero,
                lift_gates,
                idle_smokers,
                leave_by_exit_pad,
                (
                    station_route.run_if(at(0)),
                    station_grenades.run_if(at(1)),
                    station_cover.run_if(at(2)),
                    station_trees.run_if(at(3)),
                    station_sandbags.run_if(at(4)),
                    station_medic.run_if(at(5)),
                    station_selection.run_if(at(6)),
                    station_crates.run_if(at(7)),
                    station_fog.run_if(at(8)),
                    station_graduation.run_if(at(9)),
                ),
            )
                .chain()
                .run_if(in_state(AppState::InGame))
                .run_if(in_tutorial)
                .run_if(resource_exists::<Tutorial>),
        );
    }
}

/// Run condition: this station is under way (set up, not yet passed).
fn at(n: usize) -> impl Fn(Option<Res<Tutorial>>) -> bool + Clone {
    move |t: Option<Res<Tutorial>>| t.is_some_and(|t| t.station == n && t.started == Some(n) && t.done_in.is_none())
}

// ---------------------------------------------------------------------------
// Geometry

fn lane_x(i: usize) -> i32 {
    LANE_X0 + PITCH * i as i32
}

/// A point in range `i`: `across` tiles from its west wall, `up` tiles in
/// from the gate.
fn lane_pt(i: usize, across: f32, up: f32) -> Vec3 {
    Vec3::new(lane_x(i) as f32 + across, 0.0, GATE_Z as f32 - up)
}

fn arena_pt(across: f32, up: f32) -> Vec3 {
    Vec3::new(ARENA_X0 as f32 + across, 0.0, GATE_Z as f32 - up)
}

/// In front of a station's gate, out in the base.
fn mouth(station: usize) -> Vec3 {
    if station < LANES {
        lane_pt(station, LANE_W as f32 * 0.5, -4.0)
    } else {
        Vec3::new((ARENA_GATE.0 + ARENA_GATE.1) as f32 * 0.5, 0.0, GATE_Z as f32 + 4.0)
    }
}

/// A flat rectangle on the ground (the green squares you're sent to).
#[derive(Clone, Copy)]
struct Pad {
    center: Vec3,
    half: Vec2,
}

impl Pad {
    const fn new(center: Vec3, half: Vec2) -> Self {
        Self { center, half }
    }
    fn contains(&self, p: Vec3) -> bool {
        (p.x - self.center.x).abs() <= self.half.x && (p.z - self.center.z).abs() <= self.half.y
    }
}

fn far_pad() -> Pad {
    Pad::new(lane_pt(0, 3.5, 30.0), Vec2::new(2.0, 1.5))
}
fn start_pad() -> Pad {
    Pad::new(lane_pt(0, 3.5, 3.0), Vec2::new(2.0, 1.5))
}
fn restock_pad() -> Pad {
    Pad::new(lane_pt(1, 5.5, 2.0), Vec2::new(1.0, 1.0))
}
fn trees_goal() -> Pad {
    Pad::new(lane_pt(3, 3.5, 27.0), Vec2::new(2.5, 1.5))
}
fn firing_line() -> Pad {
    Pad::new(lane_pt(4, 3.5, 9.0), Vec2::new(3.0, 1.0))
}
fn aid_post() -> Pad {
    Pad::new(lane_pt(6, 5.0, 26.0), Vec2::new(1.5, 1.5))
}
/// Stand on this to leave the training range (back to the main menu).
fn exit_pad() -> Pad {
    Pad::new(Vec3::new(13.5, 0.0, 100.5), Vec2::new(1.5, 1.5))
}
fn all_pads() -> [Pad; 7] {
    [far_pad(), start_pad(), restock_pad(), trees_goal(), firing_line(), aid_post(), exit_pad()]
}
/// Stand on the exit pad this long (real seconds) to leave.
const EXIT_HOLD: f32 = 1.5;

/// Cover in the arena: sandbag crescents (where the men behind them stand,
/// the way the bags face, radius), boulders (tile, size) and trees.
fn arena_crescents() -> Vec<(Vec3, Vec3, f32)> {
    vec![
        // Ours, just inside the gate, facing north.
        (arena_pt(4.5, 7.5), Vec3::NEG_Z, 1.3),
        (arena_pt(15.5, 7.5), Vec3::NEG_Z, 1.3),
        // Theirs, facing south at you.
        (arena_pt(10.5, 25.5), Vec3::Z, 1.6),
    ]
}
fn arena_boulders() -> Vec<(IVec2, f32)> {
    [(2.0, 13.0, 1.4), (9.0, 12.0, 1.5), (17.0, 14.0, 1.3), (12.0, 18.0, 1.2), (5.0, 22.0, 1.3), (16.0, 23.0, 1.2)]
        .iter()
        .map(|&(x, up, s)| (IVec2::new(ARENA_X0 + x as i32, GATE_Z - 1 - up as i32), s))
        .collect()
}
fn arena_trees() -> Vec<IVec2> {
    [(4, 17), (5, 18), (4, 19), (14, 19), (15, 20), (14, 16), (0, 27), (19, 28), (19, 9), (0, 10)]
        .iter()
        .map(|&(x, up)| IVec2::new(ARENA_X0 + x, GATE_Z - 1 - up))
        .collect()
}

/// The tiles a crescent of bags sits on, each facing out from its middle.
fn crescent_tiles(c: Vec3, face: Vec3, r: f32) -> Vec<(IVec2, Vec3)> {
    let face2 = Vec2::new(face.x, face.z);
    let mut normals: std::collections::HashMap<IVec2, Vec2> = std::collections::HashMap::new();
    let me = IVec2::new(c.x.floor() as i32, c.z.floor() as i32);
    for k in 0..=40 {
        let a = (k as f32 / 40.0 - 0.5) * 2.0 * CRESCENT_HALF_ARC;
        let dir = Vec2::from_angle(a).rotate(face2);
        let p = Vec2::new(c.x, c.z) + dir * r;
        let t = IVec2::new(p.x.floor() as i32, p.y.floor() as i32);
        if t != me {
            *normals.entry(t).or_insert(Vec2::ZERO) += dir;
        }
    }
    let mut tiles: Vec<(IVec2, Vec3)> = normals
        .into_iter()
        .map(|(t, n)| {
            let n = n.normalize_or(face2);
            (t, Vec3::new(n.x, 0.0, n.y))
        })
        .collect();
    tiles.sort_by_key(|(t, _)| (t.y, t.x));
    tiles
}
/// Half the arc a crescent spans (as the mission's).
const CRESCENT_HALF_ARC: f32 = 1.2;

/// Rows of the wall across the grenade range, and of the trees across the
/// tree range (tiles in from the gate).
const GRENADE_WALL_UP: [i32; 2] = [13, 14];
const TREE_ROW_UP: i32 = 12;
/// The boulder on the cover range.
const COVER_ROCK_UP: i32 = 13;

/// Every wall as a rectangle of tiles: (x0, z0, x1, z1), ends exclusive.
fn walls() -> Vec<(i32, i32, i32, i32)> {
    let mut w = Vec::new();
    let west = LANE_X0 - 2;
    let east = lane_x(LANES - 1) + LANE_W + 2;
    // Along the north end of the ranges.
    w.push((west, NORTH_WALL, east, NORTH));
    // Between the ranges (and at either side), down to the gate row.
    for i in 0..=LANES {
        let x = west + PITCH * i as i32;
        w.push((x, NORTH_WALL, x + 2, GATE_Z + 1));
    }
    // The arena.
    w.push((ARENA_X0 - 2, NORTH_WALL, ARENA_X1 + 2, NORTH));
    w.push((ARENA_X0 - 2, NORTH_WALL, ARENA_X0, GATE_Z + 1));
    w.push((ARENA_X1, NORTH_WALL, ARENA_X1 + 2, GATE_Z + 1));
    w.push((ARENA_X0, GATE_Z, ARENA_GATE.0, GATE_Z + 1));
    w.push((ARENA_GATE.1, GATE_Z, ARENA_X1, GATE_Z + 1));
    // Across the grenade range.
    let x = lane_x(1);
    let rows: Vec<i32> = GRENADE_WALL_UP.iter().map(|u| GATE_Z - 1 - u).collect();
    let (z0, z1) = (*rows.iter().min().unwrap(), *rows.iter().max().unwrap() + 1);
    w.push((x, z0, x + LANE_W, z1));
    w
}

/// Gate tiles for each station: (west x, east x exclusive) on the gate row.
fn gate_span(station: usize) -> (i32, i32) {
    if station < LANES {
        (lane_x(station), lane_x(station) + LANE_W)
    } else {
        ARENA_GATE
    }
}

/// The HQ building's tiles (x0, z0, x1, z1).
const HQ: (i32, i32, i32, i32) = (54, 105, 65, 113);
/// Tents: centre tiles.
const TENTS: [(i32, i32); 4] = [(32, 108), (39, 110), (80, 108), (87, 110)];

// ---------------------------------------------------------------------------
// The map

/// What the generator decided, kept for spawning.
#[derive(Resource)]
struct RangeMap {
    walls: Vec<(i32, i32, i32, i32)>,
}

pub fn generate_range(size: usize) -> (MapData, LevelLayout) {
    let mut map = MapData::new(size);
    let block = |map: &mut MapData, x: i32, z: i32| {
        let t = IVec2::new(x, z);
        if map.in_bounds(t) {
            let i = map.idx(t);
            map.blocked[i] = true;
        }
    };
    for (x0, z0, x1, z1) in walls() {
        for z in z0..z1 {
            for x in x0..x1 {
                block(&mut map, x, z);
            }
        }
    }
    // Gates start shut.
    for s in 0..STATIONS {
        let (x0, x1) = gate_span(s);
        for x in x0..x1 {
            block(&mut map, x, GATE_Z);
        }
    }
    // The HQ and the tents.
    for z in HQ.1..HQ.3 {
        for x in HQ.0..HQ.2 {
            block(&mut map, x, z);
        }
    }
    for (cx, cz) in TENTS {
        for dz in -1..=1 {
            block(&mut map, cx, cz + dz);
        }
    }

    // The boulder on the cover range, and a few out in the scenery.
    let mut boulders = Vec::new();
    let mut rock = |map: &mut MapData, t: IVec2, size: f32, yaw: f32| {
        let mid = map.tile_center(t);
        let i = map.idx(t);
        map.blocked[i] = true;
        map.boulders.insert(t, mid);
        boulders.push((mid, size, yaw));
    };
    rock(&mut map, IVec2::new(lane_x(2) + 3, GATE_Z - 1 - COVER_ROCK_UP), 1.5, 0.4);
    for (k, (t, s)) in arena_boulders().into_iter().enumerate() {
        rock(&mut map, t, s, k as f32 * 1.9);
    }
    for (c, face, r) in arena_crescents() {
        for (t, n) in crescent_tiles(c, face, r) {
            let i = map.idx(t);
            map.blocked[i] = true;
            map.sandbags.insert(t, n);
        }
    }
    for (x, z, s) in [(8, 70, 1.3), (11, 96, 1.1), (44, 46, 1.4), (70, 44, 1.2), (96, 50, 1.0), (125, 100, 1.3), (14, 123, 1.2)] {
        rock(&mut map, IVec2::new(x, z), s, x as f32 * 0.7);
    }

    // Trees: a row blocking the tree range, and woods round the outside.
    let mut trees = Vec::new();
    let tz = GATE_Z - 1 - TREE_ROW_UP;
    for k in 0..LANE_W {
        let t = IVec2::new(lane_x(3) + k, tz);
        let p = map.tile_center(t);
        trees.push((p + Vec3::new((hash2(k, 1, 9) - 0.5) * 0.2, 0.0, 0.0), 0.9 + hash2(k, 2, 9) * 0.3));
        let i = map.idx(t);
        map.blocked[i] = true;
    }
    for (k, t) in arena_trees().into_iter().enumerate() {
        let i = map.idx(t);
        if !map.blocked[i] {
            trees.push((map.tile_center(t), 0.9 + hash2(k as i32, 5, 9) * 0.35));
            map.blocked[i] = true;
        }
    }
    let mut rng = Rng::new(4242);
    let n = size as i32;
    for z in 0..n {
        for x in 0..n {
            let t = IVec2::new(x, z);
            let i = map.idx(t);
            if map.blocked[i] || all_pads().iter().any(|p| p.contains(map.tile_center(t))) {
                continue;
            }
            // Thick round the edges and north of the ranges; thin in the base.
            let edge = x < 10 || x >= n - 3 || z >= n - 5 || z < 50;
            let base = z > GATE_Z + 2 && !(HQ.0 - 4..HQ.2 + 4).contains(&x);
            let near_walls = (LANE_X0 - 4..=ARENA_X1 + 4).contains(&x) && (NORTH_WALL - 3..=GATE_Z + 6).contains(&z);
            let p = if near_walls {
                0.0
            } else if edge {
                0.2
            } else if base {
                0.012
            } else {
                0.03
            };
            if rng.chance(p) {
                let c = map.tile_center(t);
                trees.push((c + Vec3::new(rng.range(-0.2, 0.2), 0.0, rng.range(-0.2, 0.2)), rng.range(0.8, 1.3)));
                map.blocked[i] = true;
            }
        }
    }

    let layout = LevelLayout {
        hero_start: mouth(0),
        road: (Vec3::ZERO, Vec3::ZERO),
        helipad: Vec3::new(-100.0, 0.0, -100.0),
        trees,
        boulders,
        dead_red_infantry: Vec::new(),
        dead_blue_infantry: Vec::new(),
        tank_wreck: (Vec3::new(-100.0, 0.0, -100.0), 0.0),
        enemy_tanks: Vec::new(),
        squads: Vec::new(),
        enemy_posts: Vec::new(),
        outpost: (Vec3::new(-100.0, 0.0, -100.0), 0.0),
        battle_dead: Vec::new(),
        battle_wrecks: Vec::new(),
        emplacements: Vec::new(),
        dug_in: Vec::new(),
    };
    (map, layout)
}

// ---------------------------------------------------------------------------
// State

/// Where the training has got to.
#[derive(Resource)]
pub struct Tutorial {
    pub station: usize,
    /// The station whose soldiers and props are out.
    started: Option<usize>,
    step: u32,
    /// Game seconds in this step.
    t: f32,
    /// Counting down to the next station (passed, or skipped).
    done_in: Option<f32>,
    skip: bool,
    finished: bool,
    title: String,
    text: String,
    hero: Entity,
    instructors: Vec<Entity>,
    /// This station's soldiers (the enemies, for the graduation).
    trainees: Vec<Entity>,
    /// Things to clear away when the station's over (dummies).
    props: Vec<Entity>,
    /// Scratch for the station scripts.
    flag: bool,
    warned: bool,
    count: f32,
    mark: f32,
    timer: f32,
    starts: Vec<Vec3>,
    routed: Vec<Entity>,
    mustered: usize,
}

impl Tutorial {
    fn say(&mut self, text: impl Into<String>) {
        self.text = text.into();
    }
    fn step(&mut self, step: u32, text: impl Into<String>) {
        self.step = step;
        self.t = 0.0;
        self.text = text.into();
    }
    fn pass(&mut self, text: impl Into<String>) {
        self.text = text.into();
        self.done_in = Some(BREATHER);
    }
    fn instructor(&self) -> Entity {
        self.instructors[self.station.min(self.instructors.len() - 1)]
    }
}

/// An indestructible practice target: an enemy soldier who can't shoot,
/// can't move, and is patched up the moment he's hit. Counts what he took.
#[derive(Component)]
pub struct Dummy {
    post: Vec3,
    /// All the damage it's taken (what the stations count).
    pub hurt: f32,
    /// Taken since it last popped up: a rifleman's worth knocks it down.
    taken: f32,
    /// Seconds (real) down so far; None while standing.
    down: Option<f32>,
    /// How far over it is (0 standing, 1 flat on its back).
    tilt: f32,
}

/// A dummy goes down after this much (a rifleman's health)...
const DUMMY_HP: f32 = 10.0;
/// ...and pops back up this long after (real seconds).
const DUMMY_DOWN: f32 = 5.0;
/// How far back a downed dummy tips (radians).
const DUMMY_FALL: f32 = 1.35;

/// A boom gate across a range's (or the arena's) entrance.
#[derive(Component)]
struct Gate {
    station: usize,
    open: bool,
    lift: f32,
}

/// Soldiers idling round the base, who light up now and then.
#[derive(Component)]
struct Idler;

#[derive(Component)]
struct PanelTitle;
#[derive(Component)]
struct PanelText;
#[derive(Component)]
struct SkipButton;
#[derive(Component)]
struct Graduated;

fn setup_tutorial(mut commands: Commands, mut cutscene: ResMut<crate::story::Cutscene>) {
    let (mut map, mut layout) = generate_range(MAP_SIZE);
    // It's short: always from the top (leaving resets it).
    let station = 0;
    layout.hero_start = mouth(station);
    // Carrying on: the gates passed so far are already open.
    for s in 0..station {
        let (x0, x1) = gate_span(s);
        for x in x0..x1 {
            let i = map.idx(IVec2::new(x, GATE_Z));
            map.blocked[i] = false;
        }
    }
    commands.insert_resource(RangeMap { walls: walls() });
    commands.insert_resource(map);
    commands.insert_resource(layout);
    commands.insert_resource(crate::level::LevelOutcome::default());
    cutscene.active = false;
    commands.insert_resource(Tutorial {
        station,
        started: None,
        step: 0,
        t: 0.0,
        done_in: None,
        skip: false,
        finished: false,
        title: String::new(),
        text: String::new(),
        hero: Entity::PLACEHOLDER,
        instructors: Vec::new(),
        trainees: Vec::new(),
        props: Vec::new(),
        flag: false,
        warned: false,
        count: 0.0,
        mark: 0.0,
        timer: 0.0,
        starts: Vec::new(),
        routed: Vec::new(),
        mustered: 0,
    });
}

fn mat(materials: &mut Assets<StandardMaterial>, r: f32, g: f32, b: f32) -> Handle<StandardMaterial> {
    materials.add(StandardMaterial {
        base_color: Color::srgb(r, g, b),
        perceptual_roughness: 0.92,
        ..default()
    })
}

fn yaw_towards(from: Vec3, to: Vec3) -> f32 {
    let d = to - from;
    (-d.x).atan2(-d.z)
}

/// A soldier of ours who isn't under the player's command.
#[allow(clippy::too_many_arguments)]
fn spawn_npc(
    commands: &mut Commands,
    meshes: &mut Assets<Mesh>,
    materials: &mut Assets<StandardMaterial>,
    map: &MapData,
    kind: UnitKind,
    p: Vec3,
    yaw: f32,
) -> Entity {
    let e = spawn_unit(commands, meshes, materials, map, kind, PLAYER_FACTION, p.x, p.z);
    let y = map.height_at(p.x, p.z);
    commands
        .entity(e)
        .insert((Npc, Transform::from_xyz(p.x, y, p.z).with_rotation(Quat::from_rotation_y(yaw)).with_scale(Vec3::splat(unit_scale(kind)))))
        .remove::<Weapon>();
    e
}

#[allow(clippy::too_many_arguments)]
fn spawn_tutorial(
    mut commands: Commands,
    mut meshes: ResMut<Assets<Mesh>>,
    mut materials: ResMut<Assets<StandardMaterial>>,
    map: Res<MapData>,
    layout: Res<LevelLayout>,
    range: Res<RangeMap>,
    mut tut: ResMut<Tutorial>,
) {
    let (meshes, materials) = (&mut *meshes, &mut *materials);
    crate::level::spawn_boulders(&mut commands, meshes, materials, &layout.boulders);

    // Concrete walls.
    let concrete = mat(materials, 0.56, 0.55, 0.51);
    let cap = mat(materials, 0.47, 0.46, 0.43);
    const WALL_H: f32 = 1.5;
    for &(x0, z0, x1, z1) in &range.walls {
        let (w, d) = ((x1 - x0) as f32, (z1 - z0) as f32);
        let c = Vec3::new(x0 as f32 + w * 0.5, 0.0, z0 as f32 + d * 0.5);
        commands.spawn((
            Mesh3d(meshes.add(Cuboid::new(w - 0.1, WALL_H, d - 0.1))),
            MeshMaterial3d(concrete.clone()),
            Transform::from_translation(c + Vec3::Y * WALL_H * 0.5),
            in_game(),
            Name::new("Wall"),
        ));
        commands.spawn((
            Mesh3d(meshes.add(Cuboid::new(w, 0.12, d))),
            MeshMaterial3d(cap.clone()),
            Transform::from_translation(c + Vec3::Y * (WALL_H + 0.06)),
            in_game(),
        ));
    }

    // Boom gates: a post at each end and a striped arm that lifts.
    let red = mat(materials, 0.8, 0.12, 0.1);
    let white = mat(materials, 0.92, 0.92, 0.9);
    let post_mat = mat(materials, 0.25, 0.25, 0.27);
    let post = meshes.add(Cuboid::new(0.3, 1.3, 0.3));
    let stripe = meshes.add(Cuboid::new(1.0, 0.16, 0.16));
    for s in 0..STATIONS {
        let (x0, x1) = gate_span(s);
        let z = GATE_Z as f32 + 0.5;
        let open = map.walkable(IVec2::new(x0, GATE_Z));
        for x in [x0 as f32 + 0.2, x1 as f32 - 0.2] {
            commands.spawn((Mesh3d(post.clone()), MeshMaterial3d(post_mat.clone()), Transform::from_xyz(x, 0.65, z), in_game()));
        }
        let pivot = commands
            .spawn((
                Transform::from_xyz(x0 as f32 + 0.2, 1.05, z),
                Visibility::default(),
                Gate { station: s, open, lift: if open { 1.0 } else { 0.0 } },
                in_game(),
                Name::new("Gate"),
            ))
            .id();
        let len = (x1 - x0) as f32 - 0.4;
        let pieces = len.ceil() as i32;
        for k in 0..pieces {
            let seg = (len - k as f32).min(1.0);
            commands.spawn((
                Mesh3d(stripe.clone()),
                MeshMaterial3d(if k % 2 == 0 { red.clone() } else { white.clone() }),
                Transform::from_xyz(k as f32 + seg * 0.5, 0.0, 0.0).with_scale(Vec3::new(seg, 1.0, 1.0)),
                ChildOf(pivot),
            ));
        }
    }

    // The green squares (and the yellow restock pad).
    let pads = [
        (far_pad(), Color::srgba(0.2, 1.0, 0.3, 0.35)),
        (start_pad(), Color::srgba(0.2, 1.0, 0.3, 0.35)),
        (restock_pad(), Color::srgba(1.0, 0.85, 0.2, 0.45)),
        (trees_goal(), Color::srgba(0.2, 1.0, 0.3, 0.35)),
        (firing_line(), Color::srgba(0.2, 1.0, 0.3, 0.35)),
        (aid_post(), Color::srgba(0.2, 1.0, 0.3, 0.35)),
        (exit_pad(), Color::srgba(1.0, 0.3, 0.2, 0.45)),
    ];
    for (pad, color) in pads {
        let fill = materials.add(StandardMaterial {
            base_color: color,
            alpha_mode: AlphaMode::Blend,
            unlit: true,
            ..default()
        });
        let edge = materials.add(StandardMaterial {
            base_color: color.with_alpha(0.9),
            unlit: true,
            ..default()
        });
        let c = pad.center + Vec3::Y * 0.03;
        commands.spawn((
            Mesh3d(meshes.add(Plane3d::default().mesh().size(pad.half.x * 2.0, pad.half.y * 2.0))),
            MeshMaterial3d(fill),
            Transform::from_translation(c),
            in_game(),
            Name::new("Pad"),
        ));
        let (hx, hz) = (pad.half.x, pad.half.y);
        for (off, size) in [
            (Vec3::new(0.0, 0.0, -hz), Vec3::new(hx * 2.0, 0.04, 0.1)),
            (Vec3::new(0.0, 0.0, hz), Vec3::new(hx * 2.0, 0.04, 0.1)),
            (Vec3::new(-hx, 0.0, 0.0), Vec3::new(0.1, 0.04, hz * 2.0)),
            (Vec3::new(hx, 0.0, 0.0), Vec3::new(0.1, 0.04, hz * 2.0)),
        ] {
            commands.spawn((
                Mesh3d(meshes.add(Cuboid::from_size(size))),
                MeshMaterial3d(edge.clone()),
                Transform::from_translation(c + off),
                in_game(),
            ));
        }
    }

    for (c, face, r) in arena_crescents() {
        let c = Vec3::new(c.x, map.height_at(c.x, c.z), c.z);
        crate::level::spawn_crescent(&mut commands, meshes, materials, &map, c, face, r, CRESCENT_HALF_ARC);
    }

    spawn_base(&mut commands, meshes, materials, &map);

    // An instructor at the mouth of every range, and one for the arena.
    for s in 0..STATIONS {
        let p = if s < LANES {
            Vec3::new(lane_x(s) as f32 + LANE_W as f32 + 0.9, 0.0, GATE_Z as f32 + 2.2)
        } else {
            Vec3::new(ARENA_GATE.1 as f32 + 1.5, 0.0, GATE_Z as f32 + 2.2)
        };
        let e = spawn_npc(&mut commands, meshes, materials, &map, UnitKind::Infantry, p, yaw_towards(p, p + Vec3::new(-0.6, 0.0, 1.0)));
        commands.entity(e).insert(Name::new(format!("Instructor {}", s + 1)));
        tut.instructors.push(e);
    }

    // The commander, at the station you're on.
    let start = layout.hero_start;
    let hero = spawn_unit(&mut commands, meshes, materials, &map, UnitKind::Hero, PLAYER_FACTION, start.x, start.z);
    commands.entity(hero).insert(Selected);
    tut.hero = hero;

    // Carrying on: the soldiers trained so far wait at the base.
    for s in 0..tut.station {
        let (trainees, _) = spawn_station(&mut commands, meshes, materials, &map, s, true);
        for e in trainees {
            let spot = muster_spot(tut.mustered);
            tut.mustered += 1;
            let y = map.height_at(spot.x, spot.z);
            commands.entity(e).insert(Transform::from_xyz(spot.x, y, spot.z));
        }
    }

    spawn_panel(&mut commands);
}

fn muster_spot(k: usize) -> Vec3 {
    Vec3::new(MUSTER.x + (k % 18) as f32 * 1.3, 0.0, MUSTER.y + (k / 18) as f32 * 1.3)
}

/// The base: HQ, flag, tents, supplies, a parked tank, soldiers idling.
fn spawn_base(commands: &mut Commands, meshes: &mut Assets<Mesh>, materials: &mut Assets<StandardMaterial>, map: &MapData) {
    let walls = mat(materials, 0.62, 0.57, 0.45);
    let roof = mat(materials, 0.33, 0.3, 0.26);
    let dark = mat(materials, 0.12, 0.12, 0.13);
    let glass = materials.add(StandardMaterial {
        base_color: Color::srgb(0.35, 0.5, 0.6),
        emissive: LinearRgba::rgb(0.2, 0.25, 0.3),
        perceptual_roughness: 0.2,
        ..default()
    });
    let (x0, z0, x1, z1) = (HQ.0 as f32, HQ.1 as f32, HQ.2 as f32, HQ.3 as f32);
    let (w, d) = (x1 - x0, z1 - z0);
    let c = Vec3::new(x0 + w * 0.5, 0.0, z0 + d * 0.5);
    let hq = commands.spawn((Transform::from_translation(c), Visibility::default(), in_game(), Name::new("HQ"))).id();
    let part = |commands: &mut Commands, mesh: Handle<Mesh>, m: &Handle<StandardMaterial>, t: Transform| {
        commands.spawn((Mesh3d(mesh), MeshMaterial3d(m.clone()), t, ChildOf(hq)));
    };
    part(commands, meshes.add(Cuboid::new(w - 0.4, 3.0, d - 0.4)), &walls, Transform::from_xyz(0.0, 1.5, 0.0));
    part(commands, meshes.add(Cuboid::new(w + 0.2, 0.35, d + 0.2)), &roof, Transform::from_xyz(0.0, 3.15, 0.0));
    // Door and windows on the north face (towards the ranges).
    let front = -d * 0.5 + 0.18;
    part(commands, meshes.add(Cuboid::new(1.4, 2.1, 0.1)), &dark, Transform::from_xyz(0.0, 1.05, front));
    for wx in [-3.6, -1.9, 1.9, 3.6] {
        part(commands, meshes.add(Cuboid::new(1.1, 0.8, 0.1)), &glass, Transform::from_xyz(wx, 1.9, front));
    }
    // Radio mast and a dish on the roof.
    part(commands, meshes.add(Cylinder::new(0.06, 4.0)), &dark, Transform::from_xyz(w * 0.35, 5.3, d * 0.2));
    part(commands, meshes.add(Cylinder::new(0.5, 0.12)), &walls, Transform::from_xyz(-w * 0.3, 3.6, 0.0).with_rotation(Quat::from_rotation_x(0.6)));
    // Sandbag walls either side of the door.
    for side in [-1.0f32, 1.0] {
        let p = c + Vec3::new(side * 2.6, 0.0, -d * 0.5 - 1.3);
        crate::level::spawn_crescent(commands, meshes, materials, map, p + Vec3::Z * 1.0, Vec3::NEG_Z, 0.9, 0.6);
    }

    // The flag out front.
    let pole_at = c + Vec3::new(-w * 0.5 - 1.5, 0.0, -d * 0.5 - 1.0);
    let flag_red = mat(materials, 0.75, 0.08, 0.08);
    commands.spawn((Mesh3d(meshes.add(Cylinder::new(0.05, 5.0))), MeshMaterial3d(dark.clone()), Transform::from_translation(pole_at + Vec3::Y * 2.5), in_game()));
    commands.spawn((
        Mesh3d(meshes.add(Cuboid::new(1.3, 0.75, 0.03))),
        MeshMaterial3d(flag_red),
        Transform::from_translation(pole_at + Vec3::new(0.68, 4.55, 0.0)),
        in_game(),
        Name::new("Flag"),
    ));

    // Tents: canvas ridges half sunk into the ground.
    let canvas = mat(materials, 0.38, 0.4, 0.27);
    let tent = meshes.add(Cuboid::new(2.0, 2.0, 3.0));
    for (tx, tz) in TENTS {
        commands.spawn((
            Mesh3d(tent.clone()),
            MeshMaterial3d(canvas.clone()),
            Transform::from_xyz(tx as f32 + 0.5, 0.0, tz as f32 + 0.5).with_rotation(Quat::from_rotation_z(PI * 0.25)),
            in_game(),
            Name::new("Tent"),
        ));
    }

    // Supplies stacked by the HQ: crates and fuel drums.
    let wood = mat(materials, 0.5, 0.36, 0.2);
    let drum = mat(materials, 0.25, 0.32, 0.2);
    let box_mesh = meshes.add(Cuboid::new(0.7, 0.7, 0.7));
    let drum_mesh = meshes.add(Cylinder::new(0.3, 0.9));
    let stack = c + Vec3::new(w * 0.5 + 1.2, 0.0, 1.0);
    for (k, off) in [Vec3::ZERO, Vec3::new(0.75, 0.0, 0.1), Vec3::new(0.35, 0.7, 0.05), Vec3::new(0.0, 0.0, 0.8)].iter().enumerate() {
        commands.spawn((
            Mesh3d(box_mesh.clone()),
            MeshMaterial3d(wood.clone()),
            Transform::from_translation(stack + *off + Vec3::Y * 0.35).with_rotation(Quat::from_rotation_y(k as f32 * 0.3)),
            in_game(),
        ));
    }
    for k in 0..4 {
        commands.spawn((
            Mesh3d(drum_mesh.clone()),
            MeshMaterial3d(drum.clone()),
            Transform::from_translation(c + Vec3::new(-w * 0.5 - 1.0, 0.45, 1.5 + k as f32 * 0.65)),
            in_game(),
        ));
    }

    // A Behemoth parked by the HQ.
    let tank_at = Vec3::new(72.5, 0.0, 104.5);
    spawn_npc(commands, meshes, materials, map, UnitKind::Tank, tank_at, 0.4);

    // Soldiers idling round the base.
    let idlers = [
        (Vec3::new(33.5, 0.0, 105.0), 2.6),
        (Vec3::new(35.0, 0.0, 105.6), -2.4),
        (Vec3::new(41.5, 0.0, 107.0), 1.2),
        (Vec3::new(52.0, 0.0, 103.0), 3.0),
        (Vec3::new(66.5, 0.0, 103.5), -1.0),
        (Vec3::new(78.5, 0.0, 105.5), 0.4),
        (Vec3::new(84.0, 0.0, 113.5), -2.0),
        (Vec3::new(89.5, 0.0, 106.5), 2.2),
    ];
    for (p, yaw) in idlers {
        let e = spawn_npc(commands, meshes, materials, map, UnitKind::Infantry, p, yaw);
        commands.entity(e).insert(Idler);
    }
}

/// A weapon that never fires (anyone shooting at a unit needs it to have
/// one, and so does a medic to work).
fn harmless_weapon() -> Weapon {
    let mut w = Weapon::new(UnitKind::Infantry);
    w.range = 0.0;
    w.damage = 0.0;
    w.interval = f32::MAX;
    w.magazine = None;
    w
}

/// The station's soldiers and dummies. `graduated`: just the soldiers it
/// trained (for carrying on part-way), and nothing else.
fn spawn_station(
    commands: &mut Commands,
    meshes: &mut Assets<Mesh>,
    materials: &mut Assets<StandardMaterial>,
    map: &MapData,
    station: usize,
    graduated: bool,
) -> (Vec<Entity>, Vec<Entity>) {
    let mut trainees = Vec::new();
    let mut props = Vec::new();
    let mut ours = |commands: &mut Commands, kind: UnitKind, p: Vec3| -> Entity {
        let e = spawn_unit(commands, meshes, materials, map, kind, PLAYER_FACTION, p.x, p.z);
        let y = map.height_at(p.x, p.z);
        // Facing up the range.
        commands.entity(e).insert(Transform::from_xyz(p.x, y, p.z).with_scale(Vec3::splat(unit_scale(kind))));
        if graduated {
            commands.entity(e).insert(Graduated);
        }
        trainees.push(e);
        e
    };
    match station {
        2 => {
            ours(commands, UnitKind::Infantry, lane_pt(2, 3.5, 2.5));
        }
        4 => {
            ours(commands, UnitKind::Gunner, lane_pt(4, 3.5, 2.5));
        }
        5 => {
            ours(commands, UnitKind::Medic, lane_pt(5, 3.5, 2.0));
            let w = ours(commands, UnitKind::Infantry, lane_pt(5, 3.5, 27.0));
            if !graduated {
                let max = UnitKind::Infantry.max_hp();
                commands.entity(w).insert(Health { current: max * 0.2, max });
            }
        }
        6 => {
            for (k, x) in [1.5, 2.8, 4.1, 5.4].into_iter().enumerate() {
                let e = ours(commands, UnitKind::Infantry, lane_pt(6, x, 4.0));
                if k == 2 && !graduated {
                    let max = UnitKind::Infantry.max_hp();
                    commands.entity(e).insert(Health { current: max * 0.2, max });
                }
            }
        }
        8 => {
            let spots = [(2.0, 28.0), (3.5, 28.6), (5.0, 28.0), (3.5, 30.0)];
            for (k, (x, up)) in spots.into_iter().enumerate() {
                let kind = if k == 3 { UnitKind::Medic } else { UnitKind::Infantry };
                let e = ours(commands, kind, lane_pt(FOG_LANE, x, up));
                if !graduated {
                    commands.entity(e).insert((Dormant { squad: 900 }, Visibility::Hidden));
                }
            }
        }
        _ => {}
    }
    if graduated {
        return (trainees, props);
    }
    let mut dummy = |commands: &mut Commands, p: Vec3| {
        let e = spawn_unit(commands, meshes, materials, map, UnitKind::Infantry, Faction::Blue, p.x, p.z);
        let y = map.height_at(p.x, p.z);
        let post = Vec3::new(p.x, y, p.z);
        // Facing down the range, at the trainees.
        // A weapon that never fires (anyone shooting at a unit needs it to
        // have one: that's where the aim point comes from).
        let harmless = harmless_weapon();
        commands.entity(e).insert((
            Dummy { post, hurt: 0.0, taken: 0.0, down: None, tilt: 0.0 },
            Transform::from_translation(post).with_rotation(Quat::from_rotation_y(PI)),
            harmless,
            Name::new("Dummy"),
        ));
        props.push(e);
    };
    match station {
        1 => {
            for x in [1.5, 3.5, 5.5] {
                dummy(commands, lane_pt(1, x, 18.5));
            }
        }
        2 => dummy(commands, lane_pt(2, 3.5, 17.5)),
        6 => {
            // A medic waiting at the aid post (ours, but not yours to order).
            let p = aid_post().center + Vec3::new(0.8, 0.0, -0.6);
            let e = spawn_unit(commands, meshes, materials, map, UnitKind::Medic, PLAYER_FACTION, p.x, p.z);
            let y = map.height_at(p.x, p.z);
            commands
                .entity(e)
                // (Medics need a weapon to work; this one never fires.)
                .insert((
                    Npc,
                    Transform::from_xyz(p.x, y, p.z).with_rotation(Quat::from_rotation_y(PI)),
                    harmless_weapon(),
                    Name::new("Aid post medic"),
                ));
            props.push(e);
        }
        4 => {
            for x in [1.5, 3.5, 5.5] {
                dummy(commands, lane_pt(4, x, 14.0));
            }
        }
        7 => {
            let rewards = [CrateReward::Heal, CrateReward::Grenades, CrateReward::Promotion];
            for (k, reward) in rewards.into_iter().enumerate() {
                let p = lane_pt(7, 3.5, 8.0 + k as f32 * 7.0);
                let c = spawn_crate(commands, meshes, materials, Vec3::new(p.x, map.height_at(p.x, p.z), p.z));
                commands.entity(c).insert(CrateContents(reward));
            }
        }
        9 => {
            for (kind, x, up) in [
                (UnitKind::Infantry, 5.0, 26.0),
                (UnitKind::Infantry, 9.0, 28.0),
                (UnitKind::Gunner, 10.0, 25.0),
                (UnitKind::Infantry, 11.0, 28.0),
                (UnitKind::Infantry, 15.0, 26.0),
            ] {
                let p = arena_pt(x, up);
                let p = Vec3::new(p.x, map.height_at(p.x, p.z), p.z);
                let e = crate::level::spawn_enemy(commands, meshes, materials, map, kind, p, p);
                trainees.push(e);
            }
        }
        _ => {}
    }
    (trainees, props)
}

// ---------------------------------------------------------------------------
// The instruction panel

fn spawn_panel(commands: &mut Commands) {
    commands
        .spawn((
            Node {
                position_type: PositionType::Absolute,
                top: Val::Px(10.0),
                // Clear of the counters and speed slider down the right.
                left: Val::Px(20.0),
                right: Val::Px(290.0),
                justify_content: JustifyContent::Center,
                ..default()
            },
            Pickable::IGNORE,
            in_game(),
        ))
        .with_children(|p| {
            p.spawn((
                Node {
                    width: Val::Percent(100.0),
                    max_width: Val::Px(640.0),
                    flex_direction: FlexDirection::Column,
                    padding: UiRect::axes(Val::Px(16.0), Val::Px(10.0)),
                    row_gap: Val::Px(6.0),
                    border: UiRect::all(Val::Px(2.0)),
                    ..default()
                },
                BackgroundColor(Color::srgba(0.05, 0.06, 0.05, 0.85)),
                BorderColor::all(Color::srgb(0.75, 0.62, 0.25)),
            ))
            .with_children(|p| {
                p.spawn(Node {
                    justify_content: JustifyContent::SpaceBetween,
                    align_items: AlignItems::Center,
                    ..default()
                })
                .with_children(|p| {
                    p.spawn((
                        Text::new(""),
                        TextFont { font_size: 20.0, ..default() },
                        TextColor(Color::srgb(1.0, 0.85, 0.3)),
                        PanelTitle,
                    ));
                    p.spawn((
                        Button,
                        Node {
                            padding: UiRect::axes(Val::Px(10.0), Val::Px(4.0)),
                            border: UiRect::all(Val::Px(1.0)),
                            ..default()
                        },
                        BackgroundColor(Color::srgb(0.2, 0.2, 0.2)),
                        BorderColor::all(Color::srgb(0.5, 0.5, 0.5)),
                        SkipButton,
                    ))
                    .with_child((Text::new("Skip station"), TextFont { font_size: 14.0, ..default() }, TextColor(Color::srgb(0.85, 0.85, 0.85))));
                });
                p.spawn((Text::new(""), TextFont { font_size: 16.0, ..default() }, TextColor(Color::srgb(0.92, 0.92, 0.88)), PanelText));
                p.spawn((
                    Text::new("To leave, walk the commander onto the red EXIT pad west of range 1."),
                    TextFont { font_size: 13.0, ..default() },
                    TextColor(Color::srgb(0.65, 0.65, 0.6)),
                ));
            });
        });
}

const TITLES: [&str; STATIONS] = [
    "Smoke and march",
    "Grenades",
    "Taking cover",
    "Clearing a path",
    "Digging in",
    "The field medic",
    "Picking your men",
    "Supply crates",
    "Fog of war",
    "Graduation",
];

fn show_panel(
    tut: Res<Tutorial>,
    mut title: Single<&mut Text, (With<PanelTitle>, Without<PanelText>)>,
    mut text: Single<&mut Text, (With<PanelText>, Without<PanelTitle>)>,
) {
    if !tut.is_changed() {
        return;
    }
    if title.0 != tut.title {
        title.0.clone_from(&tut.title);
    }
    if text.0 != tut.text {
        text.0.clone_from(&tut.text);
    }
}

fn skip_button(
    mut tut: ResMut<Tutorial>,
    mut buttons: Query<(&Interaction, &mut BackgroundColor), (Changed<Interaction>, With<SkipButton>)>,
) {
    for (interaction, mut bg) in &mut buttons {
        bg.0 = match interaction {
            Interaction::Pressed => Color::srgb(0.45, 0.35, 0.12),
            Interaction::Hovered => Color::srgb(0.3, 0.3, 0.3),
            Interaction::None => Color::srgb(0.2, 0.2, 0.2),
        };
        if *interaction == Interaction::Pressed && tut.done_in.is_none() && !tut.finished {
            tut.skip = true;
        }
    }
}

// ---------------------------------------------------------------------------
// Running the stations

/// Clear the fog everywhere but the fog range.
fn light_fog(mut fog: ResMut<Fog>) {
    if !fog.lit.is_empty() {
        return;
    }
    let n = fog.size;
    let x0 = lane_x(FOG_LANE) - 2;
    let x1 = lane_x(FOG_LANE) + LANE_W + 2;
    fog.lit = (0..n * n)
        .map(|i| {
            let (x, z) = ((i % n) as i32, (i / n) as i32);
            !((x0..x1).contains(&x) && (NORTH_WALL - 2..=GATE_Z).contains(&z))
        })
        .collect();
}

/// Sets each station up, opens its gate, and moves on once it's passed.
#[allow(clippy::too_many_arguments)]
fn drive(
    mut commands: Commands,
    mut meshes: ResMut<Assets<Mesh>>,
    mut materials: ResMut<Assets<StandardMaterial>>,
    mut map: ResMut<MapData>,
    mut tut: ResMut<Tutorial>,
    time: Res<Time>,
    mut progress: ResMut<Progress>,
    mut gates: Query<&mut Gate>,
    mut camera: Option<Single<&mut crate::camera::RtsCamera>>,
    mut highlight: ResMut<HighlightAction>,
    mut paused: ResMut<Paused>,
    mut virtual_time: ResMut<Time<Virtual>>,
    units: Query<&Transform>,
) {
    if tut.finished {
        return;
    }
    let dt = time.delta_secs();
    tut.t += dt;
    if tut.skip {
        tut.skip = false;
        tut.done_in = Some(0.0);
    }
    if let Some(left) = tut.done_in {
        let left = left - dt;
        if left > 0.0 {
            tut.done_in = Some(left);
            return;
        }
        tut.done_in = None;
        // Clear away the dummies; send the soldiers trained here to the base.
        for e in std::mem::take(&mut tut.props) {
            commands.entity(e).try_despawn();
        }
        let trainees = std::mem::take(&mut tut.trainees);
        if tut.station < LANES {
            for e in trainees {
                let Ok(t) = units.get(e) else { continue };
                let spot = muster_spot(tut.mustered);
                tut.mustered += 1;
                if let Some(path) = plan_path(&map, t.translation, spot) {
                    commands.entity(e).try_insert(path).try_remove::<(Overwatch, Dormant)>();
                }
            }
        }
        highlight.0 = None;
        tut.station += 1;
        tut.started = None;
        if tut.station >= STATIONS {
            tut.finished = true;
            tut.title = "Training complete".into();
            tut.text = "That's everything. You're ready for the real thing, Commander.".into();
            progress.tutorial_done = true;
            progress.tutorial_station = 0;
            progress.save();
            spawn_graduation_banner(&mut commands);
            paused.0 = true;
            virtual_time.pause();
            return;
        }
    }
    if tut.started == Some(tut.station) {
        return;
    }
    // Start the station.
    let s = tut.station;
    tut.started = Some(s);
    tut.step = 0;
    tut.t = 0.0;
    tut.flag = false;
    tut.warned = false;
    tut.count = 0.0;
    tut.mark = 0.0;
    tut.timer = 0.0;
    tut.starts.clear();
    tut.title = format!("Station {} of {}: {}", s + 1, STATIONS, TITLES[s]);
    // Open its gate (and any before it).
    for mut gate in &mut gates {
        if gate.station <= s && !gate.open {
            gate.open = true;
            let (x0, x1) = gate_span(gate.station);
            for x in x0..x1 {
                let i = map.idx(IVec2::new(x, GATE_Z));
                map.blocked[i] = false;
            }
        }
    }
    let (trainees, props) = spawn_station(&mut commands, &mut meshes, &mut materials, &map, s, false);
    tut.starts = Vec::new();
    tut.trainees = trainees;
    tut.props = props;
    if let Some(camera) = camera.as_mut() {
        let m = mouth(s);
        camera.focus = Vec3::new(m.x, 0.0, m.z - 6.0);
    }
}

fn spawn_graduation_banner(commands: &mut Commands) {
    commands
        .spawn((
            Node {
                position_type: PositionType::Absolute,
                width: Val::Percent(100.0),
                top: Val::Percent(30.0),
                flex_direction: FlexDirection::Column,
                align_items: AlignItems::Center,
                row_gap: Val::Px(20.0),
                ..default()
            },
            GlobalZIndex(5),
            in_game(),
        ))
        .with_children(|p| {
            p.spawn((
                Text::new("TRAINING COMPLETE\nYou passed every station."),
                TextFont { font_size: 42.0, ..default() },
                TextLayout::new_with_justify(Justify::Center),
                TextColor(Color::srgb(1.0, 0.85, 0.3)),
            ));
            spawn_button(p, "Main Menu", MenuAction::QuitToMenu);
        });
}

/// Dummies stay put and can't be hurt; what they'd have taken is counted.
/// After a rifleman's worth of damage one tips over (and, on our side for
/// the moment, stops being a target, so shooters move on to the next), then
/// pops back up a few seconds later, like the targets on a real range.
#[allow(clippy::type_complexity)]
fn keep_dummies(
    mut commands: Commands,
    time: Res<Time<Real>>,
    mut dummies: Query<(Entity, &mut Dummy, &mut Health, &mut Transform, &mut Weapon, &mut Faction, Has<Path>, Has<Fleeing>)>,
) {
    let dt = time.delta_secs();
    for (e, mut dummy, mut hp, mut t, mut weapon, mut faction, moving, fleeing) in &mut dummies {
        let lost = hp.max - hp.current;
        if lost > 0.0 {
            dummy.hurt += lost;
            dummy.taken += lost;
            hp.current = hp.max;
        }
        weapon.target = None;
        if dummy.down.is_none() && dummy.taken >= DUMMY_HP {
            dummy.down = Some(0.0);
            *faction = PLAYER_FACTION;
            commands.entity(e).insert(Npc);
        }
        if let Some(d) = dummy.down {
            let d = d + dt;
            if d >= DUMMY_DOWN {
                dummy.down = None;
                dummy.taken = 0.0;
                *faction = Faction::Blue;
                commands.entity(e).remove::<Npc>();
            } else {
                dummy.down = Some(d);
            }
        }
        // Over quickly, back up a bit slower.
        let (want, rate) = if dummy.down.is_some() { (1.0, 4.0) } else { (0.0, 2.5) };
        dummy.tilt += (want - dummy.tilt).clamp(-rate * dt, rate * dt);
        let k = dummy.tilt * dummy.tilt * (3.0 - 2.0 * dummy.tilt);
        t.rotation = Quat::from_rotation_y(PI) * Quat::from_rotation_x(k * DUMMY_FALL);
        t.translation.x = dummy.post.x;
        t.translation.z = dummy.post.z;
        if moving {
            commands.entity(e).remove::<Path>();
        }
        if fleeing {
            commands.entity(e).remove::<Fleeing>();
        }
    }
}

/// The commander on the red pad for a moment: back to the main menu.
fn leave_by_exit_pad(
    mut commands: Commands,
    time: Res<Time<Real>>,
    tut: Res<Tutorial>,
    heroes: Query<&Transform>,
    mut next: ResMut<NextState<AppState>>,
    mut held: Local<f32>,
    mut toast: ResMut<crate::crates::ToastRequest>,
) {
    let on = heroes.get(tut.hero).is_ok_and(|t| exit_pad().contains(t.translation));
    if !on {
        *held = 0.0;
        return;
    }
    if *held == 0.0 {
        toast.0 = Some("Leaving the training range...".into());
        say(&mut commands, tut.instructors[0], "Dismissed, Commander. Come back any time.", 3.0);
    }
    *held += time.delta_secs();
    if *held >= EXIT_HOLD {
        *held = 0.0;
        next.set(AppState::MainMenu);
    }
}

/// It's training: the commander can be knocked about but not killed.
fn protect_hero(tut: Res<Tutorial>, mut heroes: Query<&mut Health, Without<Dying>>) {
    if let Ok(mut hp) = heroes.get_mut(tut.hero) {
        if hp.current < HERO_FLOOR {
            hp.current = HERO_FLOOR;
        }
    }
}

/// Open gates swing their arms up.
fn lift_gates(time: Res<Time<Real>>, mut gates: Query<(&mut Gate, &mut Transform)>) {
    for (mut gate, mut t) in &mut gates {
        let target = if gate.open { 1.0 } else { 0.0 };
        if gate.lift != target {
            gate.lift = (gate.lift + (target - gate.lift).signum() * time.delta_secs() / 1.2).clamp(0.0, 1.0);
        }
        let k = gate.lift * gate.lift * (3.0 - 2.0 * gate.lift);
        t.rotation = Quat::from_rotation_z(k * 1.4);
    }
}

/// Now and then someone at the base lights a cigarette (two at most).
fn idle_smokers(
    mut commands: Commands,
    time: Res<Time>,
    mut rng: ResMut<GameRng>,
    idlers: Query<(Entity, Has<HandAction>), With<Idler>>,
) {
    let dt = time.delta_secs() / crate::speed::BASE_SPEED;
    let mut smoking = idlers.iter().filter(|(_, busy)| *busy).count();
    for (e, busy) in &idlers {
        if !busy && smoking < 2 && rng.0.chance(dt / 25.0) {
            commands.entity(e).insert(HandAction::new(HandKind::Cigarette));
            smoking += 1;
        }
    }
}

fn hurt_total(tut: &Tutorial, dummies: &Query<&Dummy>) -> f32 {
    tut.props.iter().filter_map(|e| dummies.get(*e).ok()).map(|d| d.hurt).sum()
}

// --- 1. Cigar and Shift routes ----------------------------------------------

#[allow(clippy::too_many_arguments)]
fn station_route(
    mut commands: Commands,
    mut tut: ResMut<Tutorial>,
    keys: Res<ButtonInput<KeyCode>>,
    shift: Res<ShiftRoute>,
    mut highlight: ResMut<HighlightAction>,
    mut heroes: Query<(&mut Health, &Transform, Option<&HandAction>, Option<&Path>, Option<&Waypoints>)>,
) {
    let me = tut.instructor();
    let Ok((mut hp, t, hand, path, waypoints)) = heroes.get_mut(tut.hero) else { return };
    let p = t.translation;
    match tut.step {
        0 => {
            tut.say("The drill sergeant wants a word. Walk over to him.");
            if tut.t > 1.5 && p.distance(mouth(0)) < 6.0 {
                hp.current = (hp.current - STAB).max(HERO_FLOOR);
                commands.entity(tut.hero).try_insert(crate::reactions::Flinch { left: crate::reactions::FLINCH_TIME, side: 1.0, push: Vec3::new(0.0, 0.0, 1.0) });
                say(&mut commands, me, "Keep your guard up, Commander!", 5.0);
                highlight.0 = Some(Action::Cigar);
                tut.step(1, "You've been stabbed! Press [C], or click the glowing Cigar button, to light your cigar. Each cigar heals half your health while you smoke, and you can keep walking. Open fire and he clamps it in his teeth: less healing.");
            }
        }
        1 => {
            if hand.is_some_and(|h| h.kind == HandKind::Cigar) {
                highlight.0 = None;
                tut.step(2, "That's it. Enjoy it.");
            }
        }
        2 => {
            if hand.is_none() {
                say(&mut commands, me, "Better. Now, on the range.", 4.0);
                tut.step(3, "The gate is open. Walk onto the green square just inside range 1.");
            }
        }
        3 => {
            if start_pad().contains(p) {
                say(&mut commands, me, "One order, there and back. Don't make me say it twice.", 5.0);
                tut.flag = false; // been to the far square
                tut.warned = false; // the route was a Shift route
                tut.step(4, "Hold [Shift] and right-click the far green square, then (still holding [Shift]) right-click this square. Let go of [Shift] and he runs the whole route on one order.");
            }
        }
        4 => {
            let queued = waypoints.is_some_and(|w| !w.0.is_empty());
            if queued {
                tut.warned = true;
            }
            // A plain right-click up the range: that's not what he was told.
            let laying = shift.active || shift_held(&keys);
            let single = !laying && !queued && !tut.flag && path.and_then(|p| p.0.back()).is_some_and(|dest| {
                (lane_x(0) as f32..(lane_x(0) + LANE_W) as f32).contains(&dest.x) && dest.z < GATE_Z as f32 - 6.0
            });
            if single {
                commands.entity(tut.hero).remove::<Path>();
                say(&mut commands, me, "As you were! That was one click. I want the WHOLE route in one order.", 5.0);
                tut.say("Hold [Shift] the whole time: right-click the far square, right-click the near square, then let go.");
                tut.step = 4;
            }
            if far_pad().contains(p) {
                tut.flag = true;
            }
            if tut.flag && start_pad().contains(p) && path.is_none() {
                if tut.warned {
                    say(&mut commands, me, "Textbook. That's how you move.", 4.0);
                    tut.pass("Well done. Next station: grenades, range 2.");
                } else {
                    say(&mut commands, me, "That was two orders, not one. Again!", 4.0);
                    tut.flag = false;
                    tut.say("Again: hold [Shift], right-click the far square, right-click this one, let go.");
                }
            }
        }
        _ => {}
    }
}

// --- 2. Grenades ------------------------------------------------------------

fn station_grenades(
    mut commands: Commands,
    mut tut: ResMut<Tutorial>,
    time: Res<Time>,
    mut pouch: ResMut<GrenadePouch>,
    mut highlight: ResMut<HighlightAction>,
    dummies: Query<&Dummy>,
    heroes: Query<&Transform>,
) {
    let me = tut.instructor();
    let Ok(t) = heroes.get(tut.hero) else { return };
    let p = t.translation;
    let hurt = hurt_total(&tut, &dummies);
    match tut.step {
        0 => {
            highlight.0 = Some(Action::Grenade);
            tut.mark = pouch.0 as f32;
            tut.step(1, "Bullets won't get through that wall. Walk up to it, press [G] (or the glowing Grenade button) and left-click past the wall to lob one over. Out of grenades? Stand on the yellow pad by the entrance to restock.");
            say(&mut commands, me, "Three dummies behind that wall. Hit every one.", 5.0);
        }
        _ => {
            if restock_pad().contains(p) && pouch.0 < MAX_GRENADES {
                pouch.0 = MAX_GRENADES;
                say(&mut commands, me, "Restocked. Back to it.", 3.0);
            }
            // A grenade's gone: did it hit anything?
            if (pouch.0 as f32) < tut.mark {
                tut.flag = true;
                tut.timer = 3.0 * crate::speed::BASE_SPEED;
                tut.count = hurt;
            }
            tut.mark = pouch.0 as f32;
            if tut.timer > 0.0 {
                tut.timer -= time.delta_secs();
                if tut.timer <= 0.0 && hurt <= tut.count {
                    say(&mut commands, me, "Missed! The blast is about five tiles across. Land it among them.", 5.0);
                }
            }
            let all_hit = tut.props.iter().all(|e| dummies.get(*e).is_ok_and(|d| d.hurt > 0.0));
            if tut.flag && all_hit {
                highlight.0 = None;
                say(&mut commands, me, "Boom. That's how you deal with a wall.", 4.0);
                tut.pass("All three hit. Next: taking cover, range 3.");
            }
        }
    }
}

// --- 3. Cover ---------------------------------------------------------------

fn station_cover(mut commands: Commands, mut tut: ResMut<Tutorial>, dummies: Query<&Dummy>, soldiers: Query<Has<InCover>>) {
    let me = tut.instructor();
    let Some(&rifleman) = tut.trainees.first() else { return };
    let Ok(in_cover) = soldiers.get(rifleman) else { return };
    let hurt = hurt_total(&tut, &dummies);
    match tut.step {
        0 => {
            say(&mut commands, me, "Out in the open, a rifleman's a target. Use the rock.", 5.0);
            tut.count = hurt;
            tut.step(1, "Select the rifleman (left-click him) and right-click right behind the boulder. Ordered next to cover, a soldier takes it and leans out to shoot: much harder to hit. Then let him fire at the dummy.");
        }
        1 => {
            if hurt > tut.count && !in_cover && !tut.warned {
                tut.warned = true;
                say(&mut commands, me, "He's shooting from the open! Get him behind that rock.", 5.0);
            }
            tut.count = hurt;
            if in_cover {
                tut.mark = hurt;
                tut.step(2, "Good, he's in cover. Now let him shoot.");
            }
        }
        _ => {
            if !in_cover {
                tut.step(1, "He's left cover. Back behind the boulder.");
            } else if hurt > tut.mark + 0.5 {
                say(&mut commands, me, "That's how you stay alive.", 4.0);
                tut.pass("Hits from cover. Next: clearing a path, range 4.");
            }
        }
    }
}

// --- 4. Trees ---------------------------------------------------------------

fn station_trees(mut commands: Commands, mut tut: ResMut<Tutorial>, heroes: Query<&Transform>) {
    let me = tut.instructor();
    let Ok(t) = heroes.get(tut.hero) else { return };
    if tut.step == 0 {
        say(&mut commands, me, "Something in your way? Shoot it down.", 4.0);
        tut.step(1, "Trees block range 4. With the commander selected, hold [Ctrl] and click a tree to shoot it down. Hold [Shift] as well to queue several. Then walk to the green square beyond.");
    } else if trees_goal().contains(t.translation) {
        say(&mut commands, me, "Clear as day.", 3.0);
        tut.pass("Path cleared. Next: digging in, range 5.");
    }
}

// --- 5. Sandbags and overwatch ---------------------------------------------

fn station_sandbags(
    mut commands: Commands,
    mut tut: ResMut<Tutorial>,
    mut highlight: ResMut<HighlightAction>,
    dummies: Query<&Dummy>,
    gunners: Query<(&Transform, Has<Emplacement>, Has<Overwatch>)>,
) {
    let me = tut.instructor();
    let Some(&gunner) = tut.trainees.first() else { return };
    let Ok((t, dug, watching)) = gunners.get(gunner) else { return };
    let hurt = hurt_total(&tut, &dummies);
    match tut.step {
        0 => {
            say(&mut commands, me, "A machine gun's best behind sandbags.", 4.0);
            tut.step(1, "Select the machine gunner and move him onto the green firing line.");
        }
        1 => {
            if firing_line().contains(t.translation) || dug {
                highlight.0 = Some(Action::Sandbags);
                tut.step(2, "Press [B] (or the glowing Sandbags button) to dig in behind a wall of sandbags.");
            }
        }
        2 => {
            // Laying the bags puts him straight onto overwatch.
            if dug && watching {
                highlight.0 = None;
                tut.mark = hurt;
                tut.step(4, "Dug in and on overwatch (he does that by himself behind his bags: holding the line, steadier and quicker on the trigger; [O] toggles it). Let him fire on the dummies.");
            }
        }
        _ => {
            if hurt > tut.mark + 0.5 {
                say(&mut commands, me, "Nobody's getting past that.", 4.0);
                tut.pass("Lane held. Next: the field medic, range 6.");
            }
        }
    }
}

// --- 6. Medic ---------------------------------------------------------------

fn station_medic(mut commands: Commands, mut tut: ResMut<Tutorial>, time: Res<Time>, soldiers: Query<&Health>) {
    let me = tut.instructor();
    let Some(&wounded) = tut.trainees.get(1) else { return };
    let Ok(hp) = soldiers.get(wounded) else { return };
    if tut.step == 0 {
        say(&mut commands, me, "Man down at the far end! Get the medic up there.", 5.0);
        say(&mut commands, wounded, "I'm hurt, Doc!", 4.0);
        tut.step(1, "A rifleman is wounded at the far end of range 6. Select the medic (white helmet) and move him up the range. Medics patch up anyone hurt nearby on their own.");
        return;
    }
    tut.timer += time.delta_secs();
    // He keeps calling till the medic's with him.
    tut.count += time.delta_secs();
    if tut.count > 10.0 * crate::speed::BASE_SPEED && hp.current < hp.max {
        tut.count = 0.0;
        say(&mut commands, wounded, "I'm hurt, Doc!", 3.0);
    }
    if hp.current >= hp.max - 0.01 {
        say(&mut commands, wounded, "Thanks, Doc!", 4.0);
        say(&mut commands, me, "Good as new.", 3.0);
        tut.pass("Patched up. Next: picking your men, range 7.");
    } else if tut.timer > 40.0 * crate::speed::BASE_SPEED && !tut.warned {
        tut.warned = true;
        tut.say("Get the medic close to the wounded man (within about 12 tiles) and he'll go to him. Healing takes a little while.");
    }
}

// --- 7. Selection -----------------------------------------------------------

fn station_selection(
    mut commands: Commands,
    mut tut: ResMut<Tutorial>,
    map: Res<MapData>,
    soldiers: Query<(&Transform, Has<Path>)>,
    hp: Query<&Health>,
) {
    let me = tut.instructor();
    if tut.trainees.len() < 4 {
        return;
    }
    if tut.step == 0 {
        tut.starts = tut.trainees.iter().filter_map(|e| soldiers.get(*e).ok()).map(|(t, _)| t.translation).collect();
        if tut.starts.len() < 4 {
            return;
        }
        say(&mut commands, me, "One of them's hurt. Send ONLY him to the aid post.", 5.0);
        tut.step(1, "Drag a box round all four riflemen. Their icons appear at the bottom: the wounded one has the short health bar. Double-click his icon to keep only him selected, then send him to the medic at the green aid post. The rest stay where they are.");
        return;
    }
    let wounded = tut.trainees[2];
    let Ok((wt, _)) = soldiers.get(wounded) else { return };
    // Anyone else who's wandered off is sent back (once he's stopped).
    let mut away = false;
    let mut strays = Vec::new();
    for (k, e) in tut.trainees.iter().enumerate() {
        if k == 2 {
            continue;
        }
        if let Ok((t, moving)) = soldiers.get(*e)
            && t.translation.distance(tut.starts[k]) > 4.0
        {
            away = true;
            if !moving {
                strays.push((*e, t.translation, tut.starts[k]));
            }
        }
    }
    if !strays.is_empty() {
        say(&mut commands, me, "As you were! Only the wounded man. Double-click HIS icon.", 5.0);
        for (e, from, home) in strays {
            if let Some(path) = plan_path(&map, from, home) {
                commands.entity(e).insert(path);
            }
        }
    }
    if !away && aid_post().contains(wt.translation) && !tut.flag {
        tut.flag = true;
        say(&mut commands, me, "Just him. Exactly right. Doc'll see to him.", 4.0);
        tut.say("Just him. Let the medic patch him up.");
    }
    let healed = hp.get(wounded).is_ok_and(|h| h.current >= h.max - 0.01);
    if tut.flag && healed {
        say(&mut commands, wounded, "Thanks, Doc!", 4.0);
        tut.pass("Picked out of the group and patched up. Next: supply crates, range 8.");
    }
}

// --- 8. Crates --------------------------------------------------------------

fn station_crates(mut commands: Commands, mut tut: ResMut<Tutorial>, opened: Res<CratesOpened>, mut heroes: Query<&mut Health>) {
    let me = tut.instructor();
    if tut.step == 0 {
        // Knocked about a bit, so the medkit has something to do.
        if let Ok(mut hp) = heroes.get_mut(tut.hero) {
            hp.current = hp.current.min(hp.max * 0.6);
        }
        tut.mark = opened.0 as f32;
        say(&mut commands, me, "Supplies get dropped in the field. Grab them.", 4.0);
        tut.step(1, "Walk the commander over each crate in range 8. Out in the field they hold a surprise; these three hold a medkit (heals everyone near), grenades, and a field promotion.");
        return;
    }
    if opened.0 as f32 >= tut.mark + 3.0 {
        say(&mut commands, me, "Never pass up a crate.", 3.0);
        tut.pass("All three opened. Next: the fog of war, range 9.");
    }
}

// --- 9. Fog -----------------------------------------------------------------

fn station_fog(mut commands: Commands, mut tut: ResMut<Tutorial>, soldiers: Query<Has<Dormant>, With<Unit>>) {
    let me = tut.instructor();
    if tut.step == 0 {
        say(&mut commands, me, "A squad went up there and we lost contact.", 5.0);
        tut.step(1, "Range 9 is in the fog of war: you only see what your soldiers can see. Take the commander up the range and find the lost squad. Found soldiers join you.");
        return;
    }
    let found = tut.trainees.iter().all(|e| soldiers.get(*e).is_ok_and(|dormant| !dormant)) && tut.trainees.iter().any(|e| soldiers.get(*e).is_ok());
    if found {
        say(&mut commands, me, "There they are. Bring them home.", 4.0);
        tut.pass("Squad found. Last of all: graduation, in the arena.");
    }
}

// --- 10. Graduation ---------------------------------------------------------

fn station_graduation(mut commands: Commands, mut tut: ResMut<Tutorial>, enemies: Query<Has<Fleeing>, (With<Unit>, Without<Dying>)>) {
    let me = tut.instructor();
    if tut.step == 0 {
        say(&mut commands, me, "Live rounds now. Good luck, Commander.", 5.0);
        tut.step(1, "Real enemies in the arena: take your soldiers in through the east gate. Use cover, grenades and the medic. Hurt them badly enough and they'll lose their nerve and run.");
        return;
    }
    // Anyone who's broken and run counts as beaten, even if he rallies
    // later. (The dead stop being units: corpses don't count.)
    let mut routed = std::mem::take(&mut tut.routed);
    for e in &tut.trainees {
        if enemies.get(*e).is_ok_and(|fleeing| fleeing) && !routed.contains(e) {
            routed.push(*e);
        }
    }
    let fighting = tut.trainees.iter().filter(|e| enemies.get(**e).is_ok() && !routed.contains(e)).count();
    tut.routed = routed;
    if fighting == 0 {
        say(&mut commands, me, "Outstanding!", 4.0);
        tut.pass("The arena is yours.");
    }
}

#[cfg(test)]
mod tests {
    use super::*;

    #[test]
    fn every_station_is_reachable_once_its_gate_opens() {
        let (mut map, layout) = generate_range(MAP_SIZE);
        // Open every gate.
        for s in 0..STATIONS {
            let (x0, x1) = gate_span(s);
            for x in x0..x1 {
                let i = map.idx(IVec2::new(x, GATE_Z));
                map.blocked[i] = false;
            }
        }
        let start = layout.hero_start;
        // The far end of each open range (the grenade and tree ranges stop
        // at their wall and trees), the pads, the arena.
        let mut goals = vec![far_pad().center, restock_pad().center, firing_line().center, aid_post().center];
        for s in [0, 2, 4, 5, 6, 7, 8] {
            goals.push(lane_pt(s, 3.5, 28.0));
        }
        goals.push(lane_pt(1, 3.5, 10.0));
        goals.push(lane_pt(3, 3.5, 10.0));
        goals.push(arena_pt(10.0, 20.0));
        goals.push(muster_spot(0));
        goals.push(exit_pad().center);
        for g in goals {
            let path = plan_path(&map, start, g).unwrap_or_else(|| panic!("no path to {g}"));
            let end = *path.0.back().unwrap();
            assert!(end.distance(g) < 1.5, "path to {g} ends at {end}");
        }
        // Shut gates keep you out.
        let (mut shut, _) = generate_range(MAP_SIZE);
        let i = shut.idx(IVec2::new(lane_x(2), GATE_Z));
        assert!(shut.blocked[i]);
        shut.blocked[i] = true;
        let inside = lane_pt(2, 3.5, 20.0);
        if let Some(p) = plan_path(&shut, start, inside) {
            assert!(p.0.back().unwrap().distance(inside) > 5.0, "walked into a shut range");
        }
    }

    #[test]
    fn the_cover_boulder_and_the_tree_row_block_their_ranges() {
        let (map, layout) = generate_range(MAP_SIZE);
        let rock = IVec2::new(lane_x(2) + 3, GATE_Z - 1 - COVER_ROCK_UP);
        assert!(map.boulders.contains_key(&rock));
        let row = GATE_Z - 1 - TREE_ROW_UP;
        for k in 0..LANE_W {
            assert!(map.blocked[map.idx(IVec2::new(lane_x(3) + k, row))]);
        }
        assert!(layout.trees.len() > 50, "only {} trees", layout.trees.len());
        // Nothing grows on a pad or in the way of a range.
        for pad in all_pads() {
            assert!(map.walkable(map.tile_of(pad.center)));
        }
    }
}

