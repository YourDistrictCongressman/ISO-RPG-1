//! Red campaign, level 1: "Ambush".
//!
//! Layout: forest across the south-west third, open field in the middle,
//! a raised plateau in the north-east with natural ramps, and a helipad
//! on the plateau. The hero starts in a forest clearing among the wreckage
//! of an ambush. Reaching the helipad with the hero wins the level.

use std::f32::consts::{FRAC_PI_2, TAU};

use bevy::prelude::*;
use std::collections::HashMap;

use crate::map::{Ground, MAP_SIZE, MapData, PLATEAU_HEIGHT};
use crate::enemy::EnemyAi;
use crate::fog::{Dormant, RevealOnExplore};
use crate::models::{Corpse, FALLEN_TILT, build_soldier, fallen_pose};
use crate::units::{Faction, Selected, Unit, UnitKind, faction_color, spawn_unit};
use crate::menu::{MenuAction, spawn_button};
use crate::save::PendingLoad;
use crate::state::{AppState, CurrentLevel, Paused, SetupSet, in_game, mission_exists};
use crate::grenade::maybe_drop_grenade;
use crate::util::{GameRng, Rng, value_noise};

/// Change this to get a differently shaped (but similar) level.
pub const LEVEL1_SEED: u64 = 1987;
const RAMP_LENGTH: f32 = 14.0;
/// How close (in tiles) the hero must get to the helipad centre to win.
const HELIPAD_RADIUS: f32 = 2.0;

pub struct LevelPlugin;

impl Plugin for LevelPlugin {
    fn build(&self, app: &mut App) {
        app.init_resource::<LevelOutcome>()
            .add_systems(
                OnEnter(AppState::InGame),
                (
                    setup_level.in_set(SetupSet::Resources),
                    spawn_level.in_set(SetupSet::Spawn),
                )
                    .run_if(crate::state::in_mission),
            )
            .add_systems(Update, check_victory.run_if(in_state(AppState::InGame)).run_if(crate::state::in_mission))
            .add_systems(Update, check_defeat.run_if(in_state(AppState::InGame)));
    }
}

/// Build the map for the chosen mission. (Only Red mission 1 exists so far.)
fn setup_level(mut commands: Commands, current: Res<CurrentLevel>) {
    if !mission_exists(current.faction, current.index) {
        warn!("Mission {:?} {} isn't built yet; loading Red mission 1", current.faction, current.index + 1);
    }
    let (map, layout) = generate_level1(MAP_SIZE, LEVEL1_SEED);
    commands.insert_resource(map);
    commands.insert_resource(layout);
    commands.insert_resource(LevelOutcome::default());
}

/// Everything placed on the map, decided by the generator.
#[derive(Resource)]
pub struct LevelLayout {
    pub hero_start: Vec3,
    /// The road enemy reinforcements arrive by: where it comes in at the
    /// map edge, and where it ends on the plateau.
    pub road: (Vec3, Vec3),
    pub helipad: Vec3,
    /// (position on the ground, size scale)
    pub trees: Vec<(Vec3, f32)>,
    /// Boulders: (middle on the ground, size, turn).
    pub boulders: Vec<(Vec3, f32, f32)>,
    pub dead_red_infantry: Vec<(Vec3, f32)>,
    pub dead_blue_infantry: Vec<(Vec3, f32)>,
    pub tank_wreck: (Vec3, f32),
    /// Enemy Behemoth tanks on the plateau: (position, facing yaw).
    pub enemy_tanks: Vec<(Vec3, f32)>,
    /// Friendly squads hidden in the fog, each a list of soldier positions.
    pub squads: Vec<Vec<Vec3>>,
    /// Posts of the enemy soldiers guarding the helipad.
    pub enemy_posts: Vec<Vec3>,
    /// The lone soldier dug in behind sandbags at the foot of the cliff,
    /// between the two ramps: (position, facing yaw).
    pub outpost: (Vec3, f32),
    /// The fight that raged round the outpost: bodies (faction, position,
    /// yaw) and burnt-out tanks.
    pub battle_dead: Vec<(Faction, Vec3, f32)>,
    pub battle_wrecks: Vec<(Faction, Vec3, f32)>,
    /// Sandbag emplacements the enemy has dug in front of the helipad:
    /// crescents of bags (the middle of the arc's circle, the way it faces,
    /// its radius).
    pub emplacements: Vec<(Vec3, Vec3, f32)>,
    /// Which enemy posts are dug in behind them: (index into
    /// `enemy_posts`, facing, the bag tile in front of them).
    pub dug_in: Vec<(usize, Vec3, IVec2)>,
}

#[derive(Resource, Default)]
pub struct LevelOutcome {
    pub won: bool,
    /// The hero was killed.
    pub lost: bool,
}

#[derive(Component)]
struct VictoryBanner;

#[derive(Component)]
struct DefeatBanner;

pub fn generate_level1(size: usize, seed: u64) -> (MapData, LevelLayout) {
    let s = size as f32;
    let seed32 = seed as u32;
    let mut rng = Rng::new(seed);
    let mut map = MapData::new(size);
    let n = size as i32;
    let tiles = || (0..n).flat_map(move |z| (0..n).map(move |x| IVec2::new(x, z)));
    let center = |t: IVec2| Vec2::new(t.x as f32 + 0.5, t.y as f32 + 0.5);

    // --- Plateau in the north-east (x high, z low), with a wobbly natural edge.
    let ne = Vec2::new(s, 0.0);
    let plateau_r = s * 0.44;
    let (ph1, ph2) = (rng.range(0.0, TAU), rng.range(0.0, TAU));
    for t in tiles() {
        let d = center(t) - ne;
        let angle = d.y.atan2(d.x);
        let r = plateau_r * (1.0 + 0.10 * (3.0 * angle + ph1).sin() + 0.05 * (7.0 * angle + ph2).sin())
            + (value_noise(t.x as f32 * 0.15, t.y as f32 * 0.15, seed32 + 1) - 0.5) * 5.0;
        if d.length() < r {
            let i = map.idx(t);
            map.heights[i] = PLATEAU_HEIGHT;
            map.ground[i] = Ground::Plateau;
        }
    }

    // --- Ramps: rough, uneven "stairs" cut down from the plateau edge.
    // One faces the field to the south-west; the other faces west or south.
    let sw_dir = Vec2::new(-1.0, 1.0).normalize();
    let second = if rng.chance(0.5) {
        Vec2::new(-1.0, 0.25)
    } else {
        Vec2::new(-0.25, 1.0)
    }
    .normalize();
    let ramp_dirs = [
        Vec2::from_angle(rng.range(-0.25, 0.25)).rotate(sw_dir),
        Vec2::from_angle(rng.range(-0.15, 0.15)).rotate(second),
    ];
    for (k, dir) in ramp_dirs.into_iter().enumerate() {
        // March out from the corner until we step off the plateau.
        let mut p = ne + dir * 2.0;
        while p.x > 0.0 && p.y < s {
            let t = IVec2::new(p.x as i32, p.y as i32);
            if !map.in_bounds(t) || map.ground[map.idx(t)] != Ground::Plateau {
                break;
            }
            p += dir * 0.5;
        }
        let perp = Vec2::new(-dir.y, dir.x);
        let seed_k = seed32 + 10 + k as u32 * 17;
        for t in tiles() {
            let v = center(t) - p;
            let along = v.dot(dir);
            let across = v.dot(perp);
            // Jitter both the slope and the width so it looks like rock, not concrete.
            let along_n = along + (value_noise(t.x as f32 * 0.45, t.y as f32 * 0.45, seed_k) - 0.5) * 1.8;
            let half_width = 3.0 + (value_noise(along * 0.25, k as f32 * 9.0, seed_k + 1) - 0.5) * 3.0;
            if along_n <= -1.5 || along_n >= RAMP_LENGTH || across.abs() >= half_width {
                continue;
            }
            let frac = (along_n + 1.5) / (RAMP_LENGTH + 1.5);
            let h = ((PLATEAU_HEIGHT * (1.0 - frac)) / 0.5).round() * 0.5;
            let i = map.idx(t);
            map.heights[i] = if map.ground[i] == Ground::Plateau {
                map.heights[i].min(h)
            } else {
                map.heights[i].max(h)
            };
            if map.heights[i] > 0.0 && map.heights[i] < PLATEAU_HEIGHT {
                map.ground[i] = Ground::Ramp;
            }
        }
    }

    // --- Forest over roughly the south-west third (x low, z high).
    let sw = Vec2::new(0.0, s);
    let forest_r = s * 0.62;
    for t in tiles() {
        let i = map.idx(t);
        if map.ground[i] != Ground::Grass {
            continue;
        }
        let edge = (value_noise(t.x as f32 * 0.07, t.y as f32 * 0.07, seed32 + 3) - 0.5) * s * 0.18;
        if center(t).distance(sw) < forest_r + edge {
            map.ground[i] = Ground::Forest;
        }
    }

    // --- Key spots.
    let ambush = Vec2::new(s * 0.14, s * 0.86);
    // The helipad sits well back on the plateau; the guard post is in front
    // of it, towards the ramps, where the helipad used to be.
    let old_helipad = Vec2::new(s - 14.0, 14.0);
    let helipad = Vec2::new(s - 9.0, 9.0);
    let towards_ramps = Vec2::new(-1.0, 1.0).normalize();
    let guard_center = helipad + towards_ramps * 6.5;
    let guard_side = Vec2::new(towards_ramps.y, -towards_ramps.x);
    // Guard line: two sandbag emplacements, two men behind each. (Index
    // order matters: the guards come first, then each platoon front rank
    // then back rank; enemy medics are placed by index.)
    let mut enemy_posts_2d: Vec<Vec2> = Vec::new();
    // (middle of the arc, radius, the posts behind it)
    let mut emplacements_2d: Vec<(Vec2, f32, Vec<usize>)> = Vec::new();
    for g in [-1.0, 1.0] {
        let c = guard_center + guard_side * g * 1.3;
        let first = enemy_posts_2d.len();
        enemy_posts_2d.push(c - guard_side * 0.65);
        enemy_posts_2d.push(c + guard_side * 0.65);
        emplacements_2d.push((c, 1.05, vec![first, first + 1]));
    }
    // Two platoons of six, one either side of the guard post and a little
    // forward of it, each in two ranks of three facing the ramps. The two
    // ends of the front rank are dug in behind an emplacement; the middle
    // man stands a step back between them.
    for flank in [-1.0, 1.0] {
        let platoon = guard_center + guard_side * flank * 10.0 + towards_ramps * 3.0;
        let front = platoon + towards_ramps * 0.55;
        let first = enemy_posts_2d.len();
        enemy_posts_2d.push(front - guard_side * 0.6);
        enemy_posts_2d.push(platoon);
        enemy_posts_2d.push(front + guard_side * 0.6);
        emplacements_2d.push((front, 1.0, vec![first, first + 2]));
        for file in 0..3 {
            let p = platoon + guard_side * (file as f32 - 1.0) * 1.1 - towards_ramps * 0.55
                + Vec2::new(rng.range(-0.15, 0.15), rng.range(-0.15, 0.15));
            enemy_posts_2d.push(p);
        }
    }
    let clearing_r = 6.0;

    // --- The sandbags: each emplacement a crescent of bags curving round in
    // front of its men, facing the ramps. The tiles the bags sit on are
    // blocked (cover, and in the way), except the men's own; each bag tile
    // faces outwards from the middle of its arc (directional cover).
    let face2 = towards_ramps;
    let mut dug_in_2d: Vec<(usize, IVec2)> = Vec::new();
    for (c, r, posts) in &emplacements_2d {
        let post_tiles: Vec<IVec2> = enemy_posts_2d.iter().map(|q| IVec2::new(q.x as i32, q.y as i32)).collect();
        let mut normals: HashMap<IVec2, Vec2> = HashMap::new();
        for k in 0..=40 {
            let a = (k as f32 / 40.0 - 0.5) * 2.0 * CRESCENT_HALF_ARC;
            let dir = Vec2::from_angle(a).rotate(face2);
            let p = *c + dir * *r;
            let t = IVec2::new(p.x as i32, p.y as i32);
            if map.in_bounds(t) && !post_tiles.contains(&t) && map.ground[map.idx(t)] == Ground::Plateau {
                *normals.entry(t).or_insert(Vec2::ZERO) += dir;
            }
        }
        for (t, n) in &normals {
            let i = map.idx(*t);
            map.blocked[i] = true;
            let n = n.normalize_or(face2);
            map.sandbags.insert(*t, Vec3::new(n.x, 0.0, n.y));
        }
        // Each man's bag tile: the one most squarely in front of him.
        for &pi in posts {
            let me = enemy_posts_2d[pi];
            let best = normals
                .keys()
                .copied()
                .max_by(|a, b| {
                    let score = |t: &IVec2| (Vec2::new(t.x as f32 + 0.5, t.y as f32 + 0.5) - me).normalize_or_zero().dot(face2);
                    score(a).total_cmp(&score(b))
                });
            if let Some(t) = best {
                dug_in_2d.push((pi, t));
            }
        }
    }

    // --- Two enemy Behemoths on the plateau, one at each far end: the
    // screen-left end runs along the north map edge, the screen-right end
    // along the east edge. Both keep 4 clear tiles from the map boundary
    // (beyond the tank's own half-length) and sit on solid plateau.
    let solid = |map: &MapData, c: Vec2, r: i32| -> bool {
        (-r..=r).all(|dz| {
            (-r..=r).all(|dx| {
                let t = IVec2::new(c.x as i32 + dx, c.y as i32 + dz);
                map.in_bounds(t) && map.ground[map.idx(t)] == Ground::Plateau
            })
        })
    };
    let edge_gap = 4.0 + 1.5;
    let left_tank = (0..n)
        .map(|x| Vec2::new(x as f32 + 0.5, edge_gap + 0.5))
        .find(|&c| solid(&map, c, 3))
        .map(|c| c + Vec2::new(1.0, 0.0))
        .unwrap_or(Vec2::new(s * 0.6, edge_gap + 0.5));
    let right_tank = (0..n)
        .rev()
        .map(|z| Vec2::new(s - edge_gap - 0.5, z as f32 + 0.5))
        .find(|&c| solid(&map, c, 3))
        .map(|c| c - Vec2::new(0.0, 1.0))
        .unwrap_or(Vec2::new(s - edge_gap - 0.5, s * 0.4));
    // Both face down towards the ramps (south-west).
    let tank_yaw = |_: Vec2| (-towards_ramps.x).atan2(-towards_ramps.y);
    let enemy_tank_spots = [left_tank, right_tank];

    // --- Ambush scene around the hero: two fallen comrades, a burnt-out tank,
    // and the five Blue soldiers the hero took down.
    let to3 = |p: Vec2| Vec3::new(p.x, 0.0, p.y);
    let dead_red_infantry = vec![
        (to3(ambush + Vec2::new(1.6, 0.9)), rng.range(0.0, TAU)),
        (to3(ambush + Vec2::new(-1.3, 1.7)), rng.range(0.0, TAU)),
    ];
    let tank_pos = ambush + Vec2::new(-2.8, -1.6);
    let tank_wreck = (to3(tank_pos), rng.range(0.3, 0.9));
    let mut dead_blue_infantry: Vec<(Vec3, f32)> = Vec::new();
    // Twenty of them: a near ring the hero cut down up close, and more
    // strewn further out, mostly towards the north-east where the attack
    // came from.
    let mut tries = 0;
    while dead_blue_infantry.len() < 20 && tries < 400 {
        tries += 1;
        let i = dead_blue_infantry.len();
        let near = i < 8;
        let angle = -FRAC_PI_2 * 0.5 + rng.range(-1.6, 1.6) + if near { 0.0 } else { rng.range(-0.6, 0.6) };
        let dist = if near { rng.range(3.0, 5.0) } else { rng.range(4.5, 9.0) };
        let p = ambush + Vec2::from_angle(angle) * dist;
        let t = IVec2::new(p.x as i32, p.y as i32);
        let clear_of_wreck = p.distance(tank_pos) > 2.2;
        let apart = dead_blue_infantry.iter().all(|(q, _)| Vec2::new(q.x, q.z).distance(p) > 0.9);
        if map.in_bounds(t) && clear_of_wreck && apart {
            dead_blue_infantry.push((to3(p), rng.range(0.0, TAU)));
        }
    }
    // The wreck blocks movement.
    for dz in -1..=1 {
        for dx in -1..=1 {
            let t = IVec2::new(tank_pos.x as i32 + dx, tank_pos.y as i32 + dz);
            if map.in_bounds(t) {
                let i = map.idx(t);
                map.blocked[i] = true;
            }
        }
    }

    // --- The outpost: a soldier dug in behind sandbags at the foot of the
    // cliff, halfway between the two ramps, in the middle of the wreckage of
    // a lost battle for the landing zone. (Its own random numbers, so the
    // rest of the map comes out as it always has.)
    let mut orng = Rng::new(seed ^ 0x5A4D_BA65);
    let bisector = (ramp_dirs[0] + ramp_dirs[1]).normalize();
    let mut edge = ne + bisector * 2.0;
    while map.in_bounds(IVec2::new(edge.x as i32, edge.y as i32))
        && map.heights[map.idx(IVec2::new(edge.x as i32, edge.y as i32))] > 0.0
    {
        edge += bisector * 0.5;
    }
    let flat_ground = |map: &MapData, c: Vec2| -> bool {
        let t = IVec2::new(c.x as i32, c.y as i32);
        map.in_bounds(t) && {
            let i = map.idx(t);
            map.heights[i] == 0.0 && map.ground[i] != Ground::Ramp && !map.blocked[i]
        }
    };
    // A few tiles out from the cliff, on open flat ground.
    let outpost_2d = (0..40)
        .map(|k| {
            let c = edge + bisector * (4.0 + k as f32 * 0.5);
            Vec2::new(c.x.floor() + 0.5, c.y.floor() + 0.5)
        })
        .find(|&c| (-1..=1).all(|dz| (-1..=1).all(|dx| flat_ground(&map, c + Vec2::new(dx as f32, dz as f32)))))
        .unwrap_or(edge + bisector * 5.0);
    // He faces up at the cliff, where the enemy is.
    let to_cliff = -bisector;
    let outpost_yaw = (-to_cliff.x).atan2(-to_cliff.y);
    // The sandbags fill the tile in front of him: cover, and in the way.
    let bag_tile = IVec2::new((outpost_2d.x + to_cliff.x).floor() as i32, (outpost_2d.y + to_cliff.y).floor() as i32);
    let mut battle_wrecks: Vec<(Faction, Vec3, f32)> = Vec::new();
    for (faction, side) in [(Faction::Red, 1.0), (Faction::Blue, -1.0)] {
        // One either side of him; try spots until one has room.
        let spot = (0..60).find_map(|_| {
            let angle = side * orng.range(0.9, 2.4);
            let p = outpost_2d + Vec2::from_angle(angle).rotate(to_cliff) * orng.range(4.0, 8.0);
            let p = Vec2::new(p.x.floor() + 0.5, p.y.floor() + 0.5);
            (-1..=1)
                .all(|dz| (-1..=1).all(|dx| flat_ground(&map, p + Vec2::new(dx as f32, dz as f32))))
                .then_some(p)
        });
        if let Some(p) = spot {
            battle_wrecks.push((faction, to3(p), orng.range(0.0, TAU)));
            for dz in -1..=1 {
                for dx in -1..=1 {
                    let i = map.idx(IVec2::new(p.x as i32 + dx, p.y as i32 + dz));
                    map.blocked[i] = true;
                }
            }
        }
    }
    if map.in_bounds(bag_tile) {
        let i = map.idx(bag_tile);
        map.blocked[i] = true;
        map.sandbags.insert(bag_tile, Vec3::new(to_cliff.x, 0.0, to_cliff.y).normalize_or_zero());
    }
    // A dozen or so bodies, both sides, strewn between the outpost and the cliff.
    let mut battle_dead: Vec<(Faction, Vec3, f32)> = Vec::new();
    let mut tries = 0;
    while battle_dead.len() < 13 && tries < 600 {
        tries += 1;
        let faction = if battle_dead.len() % 2 == 0 { Faction::Blue } else { Faction::Red };
        let angle = orng.range(-2.0, 2.0);
        let dist = orng.range(1.8, 8.0);
        let p = outpost_2d + Vec2::from_angle(angle).rotate(to_cliff) * dist;
        let apart = battle_dead.iter().all(|(_, q, _)| Vec2::new(q.x, q.z).distance(p) > 1.0);
        if flat_ground(&map, p) && apart {
            battle_dead.push((faction, to3(p), orng.range(0.0, TAU)));
        }
    }

    // --- Three pockets of three friendly riflemen and a medic (the last
    // of each list), waiting to be found:
    // one deeper in the forest, one in the open field, one out east.
    let pocket_centers = [
        Vec2::new(s * 0.30, s * 0.62) + Vec2::new(rng.range(-3.0, 3.0), rng.range(-3.0, 3.0)),
        Vec2::new(s * 0.52, s * 0.52) + Vec2::new(rng.range(-4.0, 4.0), rng.range(-4.0, 4.0)),
        Vec2::new(s * 0.80, s * 0.72) + Vec2::new(rng.range(-4.0, 4.0), rng.range(-4.0, 4.0)),
    ];
    let squads: Vec<Vec<Vec3>> = pocket_centers
        .iter()
        .map(|&c| {
            let turn = rng.range(0.0, TAU);
            (0..4)
                .map(|k| {
                    let p = c + Vec2::from_angle(turn + k as f32 * TAU / 4.0) * 0.55;
                    to3(p)
                })
                .collect()
        })
        .collect();

    // --- Trees.
    let mut trees = Vec::new();
    for t in tiles() {
        let i = map.idx(t);
        let c = center(t);
        if map.blocked[i]
            || c.distance(ambush) < clearing_r
            || c.distance(old_helipad) < 5.0
            || c.distance(outpost_2d) < 8.0
            || pocket_centers.iter().any(|p| c.distance(*p) < 3.0)
        {
            continue;
        }
        let density = match map.ground[i] {
            // About a third thinner than it used to be, so squads can get through.
            Ground::Forest => 0.12 + value_noise(t.x as f32 * 0.12, t.y as f32 * 0.12, seed32 + 5) * 0.15,
            Ground::Grass => 0.008,
            Ground::Plateau => 0.013,
            Ground::Ramp => 0.0,
        };
        // Rolled before the newer exclusions below, so the rest of the
        // forest comes out exactly as it did before they were added.
        let grow = rng.chance(density);
        if grow
            && (c.distance(helipad) < 5.0
                || enemy_posts_2d.iter().any(|p| c.distance(*p) < 2.0)
                || enemy_tank_spots.iter().any(|p| c.distance(*p) < 3.5))
        {
            continue;
        }
        if grow {
            let jitter = Vec2::new(rng.range(-0.2, 0.2), rng.range(-0.2, 0.2));
            let pos = Vec3::new(c.x + jitter.x, map.heights[i], c.y + jitter.y);
            trees.push((pos, rng.range(0.8, 1.3)));
            map.blocked[i] = true;
        }
    }

    // --- Boulders: lone rocks (now and then a pair) out in the open, on the
    // plateau and the plains, for cover. Never on or beside the ramps, or
    // where anyone starts. (Their own random numbers, so everything else
    // comes out as before.)
    let mut brng = Rng::new(seed ^ 0xB0_1DE5);
    let mut boulders: Vec<(Vec3, f32, f32)> = Vec::new();
    let near_ramp = |map: &MapData, t: IVec2| {
        (-1..=1).any(|dz| {
            (-1..=1).any(|dx| {
                let n = t + IVec2::new(dx, dz);
                map.in_bounds(n) && map.ground[map.idx(n)] == Ground::Ramp
            })
        })
    };
    let squad_spots: Vec<Vec2> = squads.iter().flatten().map(|p| Vec2::new(p.x, p.z)).collect();
    // --- A road coming in off the east edge onto the plateau (the top
    // right of the screen), where enemy reinforcements turn up: the first
    // straight run of solid plateau a little south of the helipad.
    let road_len = 17;
    let road_z = (28..46)
        .find(|&z| {
            (n - road_len - 3..n).all(|x| {
                (-1..=1).all(|dz| {
                    let t = IVec2::new(x, z + dz);
                    map.in_bounds(t) && map.ground[map.idx(t)] == Ground::Plateau
                })
            })
        })
        .unwrap_or(30);
    let road_edge = Vec2::new(s - 0.5, road_z as f32 + 0.5);
    let road_end = Vec2::new(s - road_len as f32 - 0.5, road_z as f32 + 0.5);
    let on_road = |c: Vec2| c.x > road_end.x - 4.0 && (c.y - road_edge.y).abs() < 3.0;
    for t in tiles() {
        let i = map.idx(t);
        let c = center(t);
        let chance = match map.ground[i] {
            Ground::Grass => 0.007,
            Ground::Plateau => 0.022,
            Ground::Forest => 0.006,
            Ground::Ramp => 0.0,
        };
        if !brng.chance(chance) {
            continue;
        }
        let clear = !map.blocked[i]
            && !near_ramp(&map, t)
            && c.distance(ambush) > clearing_r
            && c.distance(helipad) > 5.0
            && c.distance(outpost_2d) > 3.0
            && enemy_posts_2d.iter().all(|p| c.distance(*p) > 2.5)
            && enemy_tank_spots.iter().all(|p| c.distance(*p) > 4.0)
            && squad_spots.iter().all(|p| c.distance(*p) > 2.0)
            && !on_road(c);
        if !clear {
            continue;
        }
        // Mostly flat ground only (not perched on a step).
        let h = map.heights[i];
        if (-1..=1).any(|dz| (-1..=1).any(|dx| {
            let n = t + IVec2::new(dx, dz);
            map.in_bounds(n) && (map.heights[map.idx(n)] - h).abs() > 0.3
        })) {
            continue;
        }
        let size = brng.range(0.75, 1.15);
        let mid = Vec3::new(c.x + brng.range(-0.1, 0.1), h, c.y + brng.range(-0.1, 0.1));
        boulders.push((mid, size, brng.range(0.0, TAU)));
        map.blocked[i] = true;
        map.boulders.insert(t, mid);
    }

    let height_of = |p: Vec2, map: &MapData| map.height_at(p.x, p.y);
    let layout = LevelLayout {
        hero_start: Vec3::new(ambush.x, height_of(ambush, &map), ambush.y),
        road: (
            Vec3::new(road_edge.x, height_of(road_edge, &map), road_edge.y),
            Vec3::new(road_end.x, height_of(road_end, &map), road_end.y),
        ),
        helipad: Vec3::new(helipad.x, height_of(helipad, &map), helipad.y),
        trees,
        boulders,
        dead_red_infantry,
        dead_blue_infantry,
        tank_wreck,
        enemy_tanks: enemy_tank_spots
            .iter()
            .map(|&p| (Vec3::new(p.x, height_of(p, &map), p.y), tank_yaw(p)))
            .collect(),
        squads,
        enemy_posts: enemy_posts_2d
            .iter()
            .map(|p| Vec3::new(p.x, height_of(*p, &map), p.y))
            .collect(),
        outpost: (to3(outpost_2d), outpost_yaw),
        battle_dead,
        battle_wrecks,
        emplacements: emplacements_2d
            .iter()
            .map(|(c, r, _)| (Vec3::new(c.x, height_of(*c, &map), c.y), Vec3::new(face2.x, 0.0, face2.y), *r))
            .collect(),
        dug_in: dug_in_2d.iter().map(|&(pi, t)| (pi, Vec3::new(face2.x, 0.0, face2.y), t)).collect(),
    };
    (map, layout)
}

fn spawn_level(
    mut commands: Commands,
    mut meshes: ResMut<Assets<Mesh>>,
    mut materials: ResMut<Assets<StandardMaterial>>,
    map: Res<MapData>,
    layout: Res<LevelLayout>,
    loading: Option<Res<PendingLoad>>,
    mut rng: ResMut<GameRng>,
) {
    // When loading a save, the units come from the save file instead.
    if loading.is_none() {
        spawn_starting_units(&mut commands, &mut meshes, &mut materials, &map, &layout, &mut rng);
    }

    let bodies = layout
        .dead_red_infantry
        .iter()
        .map(|b| (Faction::Red, *b))
        .chain(layout.dead_blue_infantry.iter().map(|b| (Faction::Blue, *b)));
    for (faction, (pos, yaw)) in bodies {
        let pos = Vec3::new(pos.x, map.height_at(pos.x, pos.z), pos.z);
        spawn_corpse(&mut commands, &mut meshes, &mut materials, faction, pos, yaw);
        maybe_drop_grenade(&mut commands, &mut meshes, &mut materials, &mut rng, body_center(pos, yaw, 1.0));
    }
    // The battle at the outpost.
    for &(faction, pos, yaw) in &layout.battle_dead {
        let pos = Vec3::new(pos.x, map.height_at(pos.x, pos.z), pos.z);
        spawn_corpse(&mut commands, &mut meshes, &mut materials, faction, pos, yaw);
    }
    for &(faction, pos, yaw) in &layout.battle_wrecks {
        let pos = Vec3::new(pos.x, map.height_at(pos.x, pos.z), pos.z);
        let wreck = crate::models::spawn_tank_wreck(
            &mut commands,
            &mut meshes,
            &mut materials,
            pos,
            yaw,
            crate::units::faction_color(faction),
        );
        // The fight here was recent: still burning.
        commands.entity(wreck).insert((Visibility::Hidden, RevealOnExplore, in_game(), crate::effects::Burning::for_secs(240.0)));
    }
    let (outpost, outpost_yaw) = layout.outpost;
    let outpost_face = Quat::from_rotation_y(outpost_yaw) * Vec3::NEG_Z;
    spawn_crescent(&mut commands, &mut meshes, &mut materials, &map, outpost, outpost_face, 0.95, 0.85);
    for &(c, face, r) in &layout.emplacements {
        spawn_crescent(&mut commands, &mut meshes, &mut materials, &map, c, face, r, CRESCENT_HALF_ARC);
    }
    let (tank_pos, tank_yaw) = layout.tank_wreck;
    let wreck = crate::models::spawn_tank_wreck(
        &mut commands,
        &mut meshes,
        &mut materials,
        tank_pos,
        tank_yaw,
        crate::units::faction_color(Faction::Red),
    );
    // The ambush was a while ago: just smouldering.
    commands.entity(wreck).insert((Visibility::Hidden, RevealOnExplore, in_game(), crate::effects::Burning::for_secs(0.0)));
    spawn_helipad(&mut commands, &mut meshes, &mut materials, layout.helipad);
    spawn_boulders(&mut commands, &mut meshes, &mut materials, &layout.boulders);
    spawn_road(&mut commands, &mut meshes, &mut materials, layout.road);

    // Hidden until the level is won.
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
            Visibility::Hidden,
            VictoryBanner,
            in_game(),
        ))
        .with_children(|p| {
            p.spawn((
                Text::new("MISSION COMPLETE\nThe hero reached the extraction point."),
                TextFont {
                    font_size: 42.0,
                    ..default()
                },
                TextLayout::new_with_justify(Justify::Center),
                TextColor(Color::srgb(1.0, 0.85, 0.3)),
            ));
            spawn_button(p, "Continue", MenuAction::FinishMission);
        });

    // Hidden unless the hero falls.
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
            Visibility::Hidden,
            DefeatBanner,
            in_game(),
        ))
        .with_children(|p| {
            p.spawn((
                Text::new("MISSION FAILED\nThe hero has fallen."),
                TextFont {
                    font_size: 42.0,
                    ..default()
                },
                TextLayout::new_with_justify(Justify::Center),
                TextColor(Color::srgb(1.0, 0.3, 0.2)),
            ));
            spawn_button(p, "Restart Mission", MenuAction::Restart);
            spawn_button(p, "Quit to Menu", MenuAction::QuitToMenu);
        });
}

/// What the soldier at the outpost says when you find him.
pub const OUTPOST_LINE: &str = "The LZ is up there but the Blues have captured the area!";

/// The hero (selected) and the dormant friendly squads, as the level begins.
fn spawn_starting_units(
    commands: &mut Commands,
    meshes: &mut Assets<Mesh>,
    materials: &mut Assets<StandardMaterial>,
    map: &MapData,
    layout: &LevelLayout,
    rng: &mut GameRng,
) {
    let hero = spawn_unit(
        commands,
        meshes,
        materials,
        map,
        UnitKind::Hero,
        Faction::Red,
        layout.hero_start.x,
        layout.hero_start.z,
    );
    commands.entity(hero).insert(Selected);

    // Friendly squads start "dormant": hidden in the fog and not yet under
    // the player's command until one of them is spotted.
    for (squad_id, members) in layout.squads.iter().enumerate() {
        for (k, &pos) in members.iter().enumerate() {
            // The last of each squad is its field medic.
            let kind = if k + 1 == members.len() && members.len() > 1 { UnitKind::Medic } else { UnitKind::Infantry };
            let e = spawn_unit(
                commands,
                meshes,
                materials,
                map,
                kind,
                Faction::Red,
                pos.x,
                pos.z,
            );
            commands.entity(e).insert((Dormant { squad: squad_id }, Visibility::Hidden));
        }
    }

    // A fourth squad, somewhere different every game: a Behemoth, three
    // riflemen and a medic, waiting in the fog to be found.
    let spot = random_squad_spot(map, layout, &mut rng.0);
    let squad_id = layout.squads.len();
    let tank = spawn_unit(commands, meshes, materials, map, UnitKind::Tank, Faction::Red, spot.x, spot.y);
    let yaw = rng.0.range(0.0, TAU);
    let y = map.height_at(spot.x, spot.y);
    commands.entity(tank).insert((
        Dormant { squad: squad_id },
        Visibility::Hidden,
        Transform::from_xyz(spot.x, y, spot.y).with_rotation(Quat::from_rotation_y(yaw)),
    ));
    for k in 0..3 {
        // In a little arc behind the tank.
        let a = yaw + (k as f32 - 1.0) * 0.6;
        let p = spot + Vec2::new(a.sin(), a.cos()) * 2.3;
        let e = spawn_unit(commands, meshes, materials, map, UnitKind::Infantry, Faction::Red, p.x, p.y);
        commands.entity(e).insert((Dormant { squad: squad_id }, Visibility::Hidden));
    }
    let behind = spot + Vec2::new(yaw.sin(), yaw.cos()) * 3.4;
    let medic = spawn_unit(commands, meshes, materials, map, UnitKind::Medic, Faction::Red, behind.x, behind.y);
    commands.entity(medic).insert((Dormant { squad: squad_id }, Visibility::Hidden));

    // The machine gunner dug in at the outpost, waiting to be found. He has news.
    let (pos, yaw) = layout.outpost;
    let y = map.height_at(pos.x, pos.z);
    let lookout = spawn_unit(commands, meshes, materials, map, UnitKind::Gunner, Faction::Red, pos.x, pos.z);
    commands.entity(lookout).insert((
        Dormant { squad: squad_id + 1 },
        Visibility::Hidden,
        Transform::from_xyz(pos.x, y, pos.z).with_rotation(Quat::from_rotation_y(yaw)),
        crate::fog::FoundLine(OUTPOST_LINE),
        // Wounded in the fight for the LZ.
        crate::units::Health { current: UnitKind::Gunner.max_hp() * 0.5, max: UnitKind::Gunner.max_hp() },
    ));

    // The enemy guards in front of the helipad, facing the ramps.
    for (i, &post) in layout.enemy_posts.iter().enumerate() {
        // Two of those behind the sandbags are machine gunners: one at each
        // of the guard line's emplacements (the first of each pair).
        let slot = layout.dug_in.iter().position(|(pi, _, _)| *pi == i);
        let kind = if slot.is_some_and(|s| ENEMY_GUNNER_SLOTS.contains(&s)) { UnitKind::Gunner } else { UnitKind::Infantry };
        let e = spawn_enemy(commands, meshes, materials, map, kind, post, post);
        // Dug in behind the sandbags: kneeling, on overwatch, facing the ramps.
        if let Some(&(_, face, bags)) = layout.dug_in.iter().find(|(pi, _, _)| *pi == i) {
            let yaw = (-face.x).atan2(-face.z);
            commands.entity(e).insert((
                Transform::from_translation(post).with_rotation(Quat::from_rotation_y(yaw)),
                crate::cover::DugIn { spot: post, face, bags },
                crate::stance::Overwatch,
                crate::cover::InCover::holding(crate::cover::CoverKind::Sandbag(bags), post, face),
            ));
        }
    }
    // A medic for each enemy group: the guard line (the first four posts)
    // and each platoon of six, a step behind the middle of its back rank.
    let away_from_ramps = Vec3::new(1.0, 0.0, -1.0).normalize();
    let posts = &layout.enemy_posts;
    let mut medic_spots = Vec::new();
    if posts.len() >= 4 {
        medic_spots.push(posts[..4].iter().copied().sum::<Vec3>() / 4.0 + away_from_ramps * 1.4);
    }
    for back_middle in [8, 14] {
        if let Some(&p) = posts.get(back_middle) {
            medic_spots.push(p + away_from_ramps * 1.1);
        }
    }
    for spot in medic_spots {
        let spot = Vec3::new(spot.x, map.height_at(spot.x, spot.z), spot.z);
        spawn_enemy(commands, meshes, materials, map, UnitKind::Medic, spot, spot);
    }
    for &(pos, yaw) in &layout.enemy_tanks {
        let e = spawn_enemy(commands, meshes, materials, map, UnitKind::Tank, pos, pos);
        commands
            .entity(e)
            .insert(Transform::from_translation(pos).with_rotation(Quat::from_rotation_y(yaw)));
    }
}

/// Which of the dug-in enemies (by order in `LevelLayout::dug_in`) carry
/// machine guns: the first man at each of the guard line's two emplacements.
const ENEMY_GUNNER_SLOTS: [usize; 2] = [0, 2];

/// Half the angle a sandbag crescent spans (radians, about 75 degrees).
const CRESCENT_HALF_ARC: f32 = 1.3;

/// A crescent of sandbags curving round in front of `c` (facing `face`, at
/// `radius`, spanning `half_arc` either side): three courses of filled
/// bags, flattened and lying along the curve, each course staggered over the
/// joins below, set back a little, and a bag shorter at each end. Slightly
/// different shades of sacking, each bag a little askew.
#[allow(clippy::too_many_arguments)]
pub fn spawn_crescent(
    commands: &mut Commands,
    meshes: &mut Assets<Mesh>,
    materials: &mut Assets<StandardMaterial>,
    map: &MapData,
    c: Vec3,
    face: Vec3,
    radius: f32,
    half_arc: f32,
) -> Entity {
    let bag = meshes.add(Capsule3d::new(0.12, 0.2));
    let shades: Vec<Handle<StandardMaterial>> = [(0.62, 0.55, 0.38), (0.56, 0.5, 0.35), (0.66, 0.6, 0.43), (0.5, 0.46, 0.33)]
        .iter()
        .map(|&(r, g, b)| {
            materials.add(StandardMaterial {
                base_color: Color::srgb(r, g, b),
                perceptual_roughness: 0.97,
                ..default()
            })
        })
        .collect();
    let ground = map.height_at(c.x, c.z);
    let yaw = (-face.x).atan2(-face.z);
    let root = commands
        .spawn((
            Transform::from_xyz(c.x, ground, c.z).with_rotation(Quat::from_rotation_y(yaw)),
            Visibility::Hidden,
            RevealOnExplore,
            in_game(),
            Name::new("Sandbags"),
        ))
        .id();
    // A filled bag is about 0.44 long; laid with a little overlap.
    const SPACING: f32 = 0.38;
    const THICK: f32 = 0.14;
    let mut n = 0u32;
    for course in 0..3 {
        let r = radius - course as f32 * 0.04;
        // Each course a bag shorter at either end, offset half a bag.
        let span = (half_arc - course as f32 * (SPACING * 0.5) / r).max(0.2);
        let count = ((2.0 * span * r) / SPACING).floor().max(1.0) as i32;
        for k in 0..=count {
            n += 1;
            let jitter = crate::util::hash2(n as i32, course, 77) - 0.5;
            let a = -span + (k as f32 / count.max(1) as f32) * 2.0 * span;
            // Model forward is -Z: the arc curves round in front.
            let p = Vec3::new(a.sin() * r, THICK * 0.5 + course as f32 * THICK * 0.92, -a.cos() * r);
            commands.spawn((
                Mesh3d(bag.clone()),
                MeshMaterial3d(shades[(n as usize * 7 + course as usize) % shades.len()].clone()),
                // Lying along the curve, flattened by the weight on top,
                // wider than tall, slightly askew.
                Transform::from_translation(p)
                    .with_rotation(
                        Quat::from_rotation_y(-a + jitter * 0.12)
                            * Quat::from_rotation_z(FRAC_PI_2)
                            * Quat::from_rotation_y(jitter * 0.1),
                    )
                    .with_scale(Vec3::new(0.62, 1.0, 1.35)),
                ChildOf(root),
                crate::crush::BagPiece,
            ));
        }
    }
    root
}

/// Somewhere open off the plateau for the random fourth squad: room for a
/// tank, well away from the start, the other squads and the enemy.
pub fn random_squad_spot(map: &MapData, layout: &LevelLayout, rng: &mut crate::util::Rng) -> Vec2 {
    let s = map.size as f32;
    let start = Vec2::new(layout.hero_start.x, layout.hero_start.z);
    let others: Vec<Vec2> = layout.squads.iter().filter_map(|m| m.first()).map(|p| Vec2::new(p.x, p.z)).collect();
    let helipad = Vec2::new(layout.helipad.x, layout.helipad.z);
    let open = |c: Vec2| -> bool {
        (-3..=3).all(|dz| {
            (-3..=3).all(|dx| {
                let t = IVec2::new(c.x as i32 + dx, c.y as i32 + dz);
                map.in_bounds(t) && {
                    let i = map.idx(t);
                    !map.blocked[i] && map.heights[i] == 0.0
                }
            })
        })
    };
    let mut best = None;
    for attempt in 0..2000 {
        let c = Vec2::new(rng.range(8.0, s - 8.0), rng.range(8.0, s - 8.0));
        let c = Vec2::new(c.x.floor() + 0.5, c.y.floor() + 0.5);
        // Relax the spacing rules if the map is crowded.
        let slack = if attempt > 1500 { 0.5 } else { 1.0 };
        if c.distance(start) > 28.0 * slack
            && others.iter().all(|o| c.distance(*o) > 14.0 * slack)
            && c.distance(helipad) > 40.0 * slack
            && open(c)
        {
            best = Some(c);
            break;
        }
    }
    best.unwrap_or(Vec2::new(s * 0.5, s * 0.75))
}

/// An enemy unit at `pos`, guarding `home`.
pub fn spawn_enemy(
    commands: &mut Commands,
    meshes: &mut Assets<Mesh>,
    materials: &mut Assets<StandardMaterial>,
    map: &MapData,
    kind: UnitKind,
    pos: Vec3,
    home: Vec3,
) -> Entity {
    let e = spawn_unit(commands, meshes, materials, map, kind, Faction::Blue, pos.x, pos.z);
    let y = map.height_at(pos.x, pos.z);
    commands.entity(e).insert((
        EnemyAi::new(map, home),
        Visibility::Hidden,
        Transform::from_xyz(pos.x, y, pos.z).looking_at(Vec3::new(pos.x - 1.0, y, pos.z + 1.0), Vec3::Y),
    ));
    e
}

/// A fallen soldier lying on the ground.
pub fn spawn_corpse(
    commands: &mut Commands,
    meshes: &mut Assets<Mesh>,
    materials: &mut Assets<StandardMaterial>,
    faction: Faction,
    pos: Vec3,
    yaw: f32,
) -> Entity {
    let (rotation, lift) = fallen_pose(yaw);
    let e = commands
        .spawn((
            Transform::from_translation(pos + Vec3::Y * lift).with_rotation(rotation),
            Visibility::Hidden,
            RevealOnExplore,
            Corpse { seed: yaw * 13.7 + pos.x },
            in_game(),
            Name::new(format!("Dead {faction:?} infantry")),
        ))
        .id();
    build_soldier(commands, meshes, materials, e, UnitKind::Infantry, faction, faction_color(faction));
    spawn_blood(commands, meshes, materials, e);
    e
}

/// Middle of a body lying on its back at `feet`, facing `yaw`.
pub fn body_center(feet: Vec3, yaw: f32, scale: f32) -> Vec3 {
    feet + Quat::from_rotation_y(yaw) * Vec3::new(0.0, 0.0, 0.45 * scale)
}

/// A dark pool under a body. Added as a child of the (tilted) body, so it
/// is counter-rotated to lie flat on the ground.
/// Blood on the ground under a body lying on its back: an uneven pool
/// under the torso and a spatter of drops and smears round it.
pub fn spawn_blood(commands: &mut Commands, meshes: &mut Assets<Mesh>, materials: &mut Assets<StandardMaterial>, body: Entity) {
    let pool = materials.add(StandardMaterial {
        base_color: Color::srgb(0.36, 0.015, 0.015),
        perceptual_roughness: 0.35,
        ..default()
    });
    let spatter = materials.add(StandardMaterial {
        base_color: Color::srgb(0.55, 0.03, 0.025),
        perceptual_roughness: 0.6,
        ..default()
    });
    let disc = meshes.add(Cylinder::new(0.5, 0.004));
    let mut rng = Rng::new(body.to_bits() ^ 0xB100D);
    // In the body's tilted frame, "down to the ground" is along local +Z/-Y:
    // work in a flat frame (x across, z along the body) and tip it over.
    let flat = Quat::from_rotation_x(-FALLEN_TILT);
    // Ground level under the body, just above the grass. Each blob a hair
    // higher than the last so they don't flicker where they overlap.
    let ground = -0.13;
    let mut layer = 0.0;
    let mut blob = |commands: &mut Commands, mat: &Handle<StandardMaterial>, x: f32, z: f32, w: f32, l: f32, spin: f32| {
        layer += 0.0015;
        commands.spawn((
            Mesh3d(disc.clone()),
            MeshMaterial3d(mat.clone()),
            Transform::from_rotation(flat * Quat::from_rotation_y(spin))
                .with_translation(flat * Vec3::new(x, ground + layer, z))
                .with_scale(Vec3::new(w, 1.0, l)),
            ChildOf(body),
        ));
    };
    // The pool: a few overlapping lobes under the chest, not one neat oval.
    for _ in 0..4 {
        let (x, z) = (rng.range(-0.18, 0.18), rng.range(0.25, 0.7));
        blob(commands, &pool, x, z, rng.range(0.35, 0.6), rng.range(0.4, 0.8), rng.range(0.0, TAU));
    }
    // Spatter: drops and streaks thrown out round it.
    for _ in 0..9 {
        let a = rng.range(0.0, TAU);
        let r = rng.range(0.35, 1.0);
        let (x, z) = (a.cos() * r, 0.45 + a.sin() * r);
        let size = rng.range(0.04, 0.12);
        // Streaks point away from the body.
        let streak = if rng.chance(0.4) { rng.range(2.0, 3.5) } else { 1.0 };
        blob(commands, &spatter, x, z, size, size * streak, -a + FRAC_PI_2);
    }
}

/// Boulders: a big weathered rock (a squashed, faceted ball) with a smaller
/// one leaning on it, in a few shades of grey.
/// A dirt track with wheel ruts from the map edge to a turning patch at its end.
fn spawn_road(commands: &mut Commands, meshes: &mut Assets<Mesh>, materials: &mut Assets<StandardMaterial>, (edge, end): (Vec3, Vec3)) {
    let dirt = materials.add(StandardMaterial { base_color: Color::srgb(0.47, 0.38, 0.27), perceptual_roughness: 1.0, ..default() });
    let rut = materials.add(StandardMaterial { base_color: Color::srgb(0.33, 0.26, 0.18), perceptual_roughness: 1.0, ..default() });
    let len = edge.distance(end) + 0.5;
    let mid = (edge + end) / 2.0;
    let yaw = (-(edge.x - end.x)).atan2(-(edge.z - end.z));
    let root = commands
        .spawn((
            Transform::from_xyz(mid.x, end.y, mid.z).with_rotation(Quat::from_rotation_y(yaw)),
            Visibility::Hidden,
            RevealOnExplore,
            in_game(),
            Name::new("Road"),
        ))
        .id();
    commands.spawn((Mesh3d(meshes.add(Cuboid::new(2.4, 0.02, len))), MeshMaterial3d(dirt.clone()), Transform::from_xyz(0.0, 0.012, 0.0), ChildOf(root)));
    for x in [-0.55, 0.55] {
        commands.spawn((Mesh3d(meshes.add(Cuboid::new(0.28, 0.02, len))), MeshMaterial3d(rut.clone()), Transform::from_xyz(x, 0.02, 0.0), ChildOf(root)));
    }
    // The turning patch at the end (the end is forward, -Z, of the middle).
    commands.spawn((
        Mesh3d(meshes.add(Cylinder::new(2.3, 0.02))),
        MeshMaterial3d(dirt),
        Transform::from_xyz(0.0, 0.011, -len / 2.0),
        ChildOf(root),
    ));
}

pub fn spawn_boulders(
    commands: &mut Commands,
    meshes: &mut Assets<Mesh>,
    materials: &mut Assets<StandardMaterial>,
    boulders: &[(Vec3, f32, f32)],
) {
    let rock = meshes.add(Sphere::new(0.45).mesh().ico(1).unwrap());
    let shades: Vec<Handle<StandardMaterial>> = [(0.42, 0.41, 0.39), (0.36, 0.35, 0.34), (0.47, 0.45, 0.41)]
        .iter()
        .map(|&(r, g, b)| {
            materials.add(StandardMaterial {
                base_color: Color::srgb(r, g, b),
                perceptual_roughness: 0.95,
                ..default()
            })
        })
        .collect();
    for (k, &(mid, size, yaw)) in boulders.iter().enumerate() {
        let shade = &shades[k % shades.len()];
        let other = &shades[(k + 1) % shades.len()];
        commands
            .spawn((
                Transform::from_translation(mid).with_rotation(Quat::from_rotation_y(yaw)).with_scale(Vec3::splat(size)),
                Visibility::Hidden,
                RevealOnExplore,
                in_game(),
                Name::new("Boulder"),
            ))
            .with_children(|p| {
                // Sunk into the ground a little, broader than tall.
                p.spawn((
                    Mesh3d(rock.clone()),
                    MeshMaterial3d(shade.clone()),
                    Transform::from_xyz(0.0, 0.2, 0.0)
                        .with_rotation(Quat::from_rotation_x(0.3) * Quat::from_rotation_z(0.2))
                        .with_scale(Vec3::new(1.05, 0.78, 0.9)),
                ));
                p.spawn((
                    Mesh3d(rock.clone()),
                    MeshMaterial3d(other.clone()),
                    Transform::from_xyz(0.3, 0.08, 0.18)
                        .with_rotation(Quat::from_rotation_y(1.1) * Quat::from_rotation_x(-0.4))
                        .with_scale(Vec3::new(0.5, 0.38, 0.45)),
                ));
            });
    }
}

fn spawn_helipad(
    commands: &mut Commands,
    meshes: &mut Assets<Mesh>,
    materials: &mut Assets<StandardMaterial>,
    pos: Vec3,
) {
    let pad = materials.add(StandardMaterial {
        base_color: Color::srgb(0.35, 0.36, 0.38),
        perceptual_roughness: 0.8,
        ..default()
    });
    let paint = materials.add(StandardMaterial {
        base_color: Color::srgb(1.0, 0.85, 0.2),
        emissive: LinearRgba::rgb(0.6, 0.45, 0.05),
        ..default()
    });
    commands
        .spawn((
            Transform::from_translation(pos),
            Visibility::Hidden,
            RevealOnExplore,
            in_game(),
            Name::new("Helipad"),
        ))
        .with_children(|p| {
            p.spawn((
                Mesh3d(meshes.add(Cylinder::new(2.4, 0.12))),
                MeshMaterial3d(pad),
                Transform::from_xyz(0.0, 0.06, 0.0),
            ));
            p.spawn((
                Mesh3d(meshes.add(Torus::new(2.05, 2.2))),
                MeshMaterial3d(paint.clone()),
                Transform::from_xyz(0.0, 0.13, 0.0),
            ));
            // The "H".
            for (x, z, w, d) in [(-0.5, 0.0, 0.18, 1.5), (0.5, 0.0, 0.18, 1.5), (0.0, 0.0, 1.0, 0.18)] {
                p.spawn((
                    Mesh3d(meshes.add(Cuboid::new(w, 0.02, d))),
                    MeshMaterial3d(paint.clone()),
                    Transform::from_xyz(x, 0.13, z),
                ));
            }
        });
}

fn check_victory(
    mut outcome: ResMut<LevelOutcome>,
    layout: Res<LevelLayout>,
    heroes: Query<(&Unit, &Transform)>,
    mut banner: Single<&mut Visibility, With<VictoryBanner>>,
    mut paused: ResMut<Paused>,
    mut time: ResMut<Time<Virtual>>,
) {
    if outcome.won {
        return;
    }
    let pad = Vec2::new(layout.helipad.x, layout.helipad.z);
    for (unit, transform) in &heroes {
        let p = Vec2::new(transform.translation.x, transform.translation.z);
        if unit.kind == UnitKind::Hero && p.distance(pad) < HELIPAD_RADIUS && !outcome.lost {
            outcome.won = true;
            **banner = Visibility::Visible;
            // Freeze the battlefield behind the banner.
            paused.0 = true;
            time.pause();
        }
    }
}

fn check_defeat(
    outcome: Res<LevelOutcome>,
    mut banner: Single<&mut Visibility, With<DefeatBanner>>,
    mut paused: ResMut<Paused>,
    mut time: ResMut<Time<Virtual>>,
    mut shown: Local<bool>,
) {
    if !outcome.lost {
        *shown = false;
        return;
    }
    if !*shown {
        *shown = true;
        **banner = Visibility::Visible;
        paused.0 = true;
        time.pause();
    }
}

#[cfg(test)]
mod tests {
    use super::*;
    use crate::units::plan_path;

    #[test]
    fn boulders_scattered_for_cover() {
        let (map, layout) = generate_level1(MAP_SIZE, LEVEL1_SEED);
        assert!(layout.boulders.len() >= 15, "only {} boulders", layout.boulders.len());
        for (t, _) in &map.boulders {
            assert!(map.blocked[map.idx(*t)]);
            assert_ne!(map.ground[map.idx(*t)], Ground::Ramp);
        }
        println!("{} boulders", layout.boulders.len());
    }

    #[test]
    fn enemies_dig_in_behind_sandbag_crescents() {
        let (map, layout) = generate_level1(MAP_SIZE, LEVEL1_SEED);
        assert_eq!(layout.emplacements.len(), 4);
        assert!((4..=8).contains(&layout.dug_in.len()), "{} dug in", layout.dug_in.len());
        for &(pi, face, bags) in &layout.dug_in {
            let me = layout.enemy_posts[pi];
            assert!(map.walkable(map.tile_of(me)), "post {pi} is on a bag tile");
            assert!(map.sandbags.contains_key(&bags) && map.blocked[map.idx(bags)]);
            // The bags are in front of him.
            let to = (map.tile_center(bags) - me).with_y(0.0).normalize();
            assert!(to.dot(face) > 0.3, "bags for post {pi} aren't in front");
        }
    }

    #[test]
    fn hero_can_reach_helipad() {
        let (map, layout) = generate_level1(MAP_SIZE, LEVEL1_SEED);
        let path = plan_path(&map, layout.hero_start, layout.helipad)
            .expect("no walkable route from the ambush to the helipad");
        let end = *path.0.back().unwrap();
        assert!(Vec2::new(end.x, end.z).distance(Vec2::new(layout.helipad.x, layout.helipad.z)) < HELIPAD_RADIUS);
        assert!((end.y - PLATEAU_HEIGHT).abs() < 0.01, "route should end on top of the plateau");
    }

    #[test]
    fn planned_routes_never_jump_a_cliff() {
        use crate::pathfinding::segment_clear;
        let (map, layout) = generate_level1(MAP_SIZE, LEVEL1_SEED);
        let mut rng = Rng::new(7);
        let mut checked = 0;
        for _ in 0..60 {
            let a = Vec3::new(rng.range(1.0, 127.0), 0.0, rng.range(1.0, 127.0));
            let b = Vec3::new(rng.range(1.0, 127.0), 0.0, rng.range(1.0, 127.0));
            let starts = [a, layout.hero_start, layout.enemy_posts[0]];
            for from in starts {
                if !map.walkable(map.tile_of(from)) {
                    continue;
                }
                let Some(path) = plan_path(&map, from, b) else { continue };
                let mut prev = Vec2::new(from.x, from.z);
                for p in &path.0 {
                    let next = Vec2::new(p.x, p.z);
                    assert!(segment_clear(&map, prev, next), "route jumps a cliff between {prev} and {next}");
                    prev = next;
                }
                checked += 1;
            }
        }
        assert!(checked > 50);
    }

    #[test]
    fn enemies_guard_the_plateau() {
        let (map, layout) = generate_level1(MAP_SIZE, LEVEL1_SEED);
        assert_eq!(layout.enemy_posts.len(), 4 + 2 * 6);
        for &post in &layout.enemy_posts {
            assert!((post.y - PLATEAU_HEIGHT).abs() < 0.01, "enemy post off the plateau: {post}");
            assert!(map.walkable(map.tile_of(post)), "enemy post on a blocked tile: {post}");
            let patrol = crate::enemy::patrol_loop(&map, post);
            assert!(patrol.len() >= 3, "patrol too short at {post}");
            for w in patrol.windows(2) {
                assert!(plan_path(&map, w[0], w[1]).is_some(), "patrol leg unreachable");
            }
        }
        assert!(plan_path(&map, layout.hero_start, layout.enemy_posts[0]).is_some());
    }

    #[test]
    fn enemy_tanks_sit_at_the_plateau_ends() {
        let (map, layout) = generate_level1(MAP_SIZE, LEVEL1_SEED);
        assert_eq!(layout.enemy_tanks.len(), 2);
        let s = MAP_SIZE as f32;
        for &(pos, _) in &layout.enemy_tanks {
            println!("enemy tank at {pos}");
            assert!((pos.y - PLATEAU_HEIGHT).abs() < 0.01, "tank off the plateau: {pos}");
            // At least 4 clear tiles between the hull and the map edge.
            let edge = pos.x.min(pos.z).min(s - pos.x).min(s - pos.z);
            assert!(edge >= 4.0 + 1.2, "tank too close to the map edge: {pos}");
            assert!(map.walkable(map.tile_of(pos)), "tank on a blocked tile: {pos}");
            assert!(plan_path(&map, layout.hero_start, pos).is_some(), "tank unreachable: {pos}");
        }
        // One along the north edge (screen left), one along the east edge (screen right).
        let (l, r) = (layout.enemy_tanks[0].0, layout.enemy_tanks[1].0);
        assert!(l.z < 8.0 && l.x < s - 20.0, "left tank {l}");
        assert!(r.x > s - 8.0 && r.z > 20.0, "right tank {r}");
    }

    #[test]
    fn random_squad_spot_is_open_and_reachable() {
        let (map, layout) = generate_level1(MAP_SIZE, LEVEL1_SEED);
        for seed in 1..40u64 {
            let mut rng = crate::util::Rng::new(seed * 7919);
            let spot = random_squad_spot(&map, &layout, &mut rng);
            let p = Vec3::new(spot.x, 0.0, spot.y);
            assert!(map.walkable(map.tile_of(p)), "blocked spot {spot}");
            assert!(spot.distance(Vec2::new(layout.hero_start.x, layout.hero_start.z)) > 14.0);
            assert!(plan_path(&map, layout.hero_start, p).is_some(), "unreachable spot {spot}");
        }
    }

    #[test]
    fn outpost_sits_below_the_cliff_amid_a_battle() {
        let (map, layout) = generate_level1(MAP_SIZE, LEVEL1_SEED);
        let (pos, _) = layout.outpost;
        eprintln!("outpost at {pos}, {} bodies, {} wrecks", layout.battle_dead.len(), layout.battle_wrecks.len());
        assert_eq!(map.height_at(pos.x, pos.z), 0.0);
        assert!(map.walkable(map.tile_of(pos)));
        assert!(plan_path(&map, layout.hero_start, pos).is_some(), "can't reach the outpost");
        assert!(layout.battle_dead.len() >= 10);
        assert_eq!(layout.battle_wrecks.len(), 2);
        // Close to the cliff: plateau within a few tiles.
        let near_cliff = (-8..=8).any(|dz| {
            (-8..=8).any(|dx| map.height_at(pos.x + dx as f32, pos.z + dz as f32) == crate::map::PLATEAU_HEIGHT)
        });
        assert!(near_cliff);
    }

    #[test]
    fn ambush_has_twenty_enemy_bodies() {
        let (_, layout) = generate_level1(MAP_SIZE, LEVEL1_SEED);
        assert_eq!(layout.dead_blue_infantry.len(), 20);
    }
}