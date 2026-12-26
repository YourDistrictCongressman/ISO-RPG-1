//! Units: components, spawning soldier models, and movement.

use std::collections::{HashMap, VecDeque};

use bevy::prelude::*;
use serde::{Deserialize, Serialize};

use crate::camera::RtsCamera;
use crate::combat::Weapon;
use crate::map::MapData;
use crate::models::build_soldier;
use crate::pathfinding::{find_path, nearest_walkable, segment_clear, segment_clear_of_bags, smooth};
use crate::state::{AppState, in_game};

pub struct UnitsPlugin;

impl Plugin for UnitsPlugin {
    fn build(&self, app: &mut App) {
        app.init_resource::<Bodies>().add_systems(
            Update,
            (snapshot_bodies, move_units, end_clamber, crate::crush::run_over, separate_units, drive_tracks, track_motion, sync_selection_rings, scale_rings_with_zoom)
                .chain()
                .run_if(in_state(AppState::InGame)),
        );
    }
}

/// Distance from `p` to the segment `a`-`b`.
fn point_to_segment(p: Vec2, a: Vec2, b: Vec2) -> f32 {
    let ab = b - a;
    let k = if ab.length_squared() > 1e-6 { ((p - a).dot(ab) / ab.length_squared()).clamp(0.0, 1.0) } else { 0.0 };
    p.distance(a + ab * k)
}

/// Plan a walkable route from `from` to `to`. Returns None if there is no way there.
pub fn plan_path(map: &MapData, from: Vec3, to: Vec3) -> Option<Path> {
    let start = map.tile_of(from);
    let wanted = map.tile_of(to);
    let goal = nearest_walkable(map, wanted, 6)?;
    let tiles = find_path(map, start, goal)?;
    let tiles = smooth(map, &tiles);
    let mut points: VecDeque<Vec3> = tiles.iter().skip(1).map(|t| map.tile_center(*t)).collect();
    // Finish on the exact clicked spot if it's on the goal tile and can be
    // walked to straight from the previous waypoint.
    if goal == wanted {
        let before = if points.len() >= 2 { points[points.len() - 2] } else { from };
        if segment_clear_of_bags(map, flat(before), flat(to)) {
            points.pop_back();
            points.push_back(Vec3::new(to.x, map.height_at(to.x, to.z), to.z));
        } else if points.is_empty() {
            points.push_back(map.tile_center(goal));
        }
    }
    if points.is_empty() {
        points.push_back(map.tile_center(goal));
    }
    // Smoothing checks lines between tile centres. If the unit stands off-centre
    // and the straight line from where it really is would clip a cliff or a
    // tree, step to the middle of its own tile first.
    // (Unless it's already partway along the line from its tile's middle to
    // that waypoint: sending it back to the middle there, every time a path
    // is replanned, had units rocking back and forth on the spot.)
    if let Some(&first) = points.front() {
        let centre = map.tile_center(start);
        let on_the_way = point_to_segment(flat(from), flat(centre), flat(first)) < 0.2;
        if !on_the_way && !segment_clear_of_bags(map, flat(from), flat(first)) {
            points.push_front(centre);
        }
    }
    Some(Path(points))
}

#[derive(Component, Clone, Copy, PartialEq, Eq, Debug, Hash, Serialize, Deserialize)]
pub enum Faction {
    Red,
    Blue,
    Green,
}

#[derive(Component, Clone, Copy, PartialEq, Eq, Debug, Serialize, Deserialize)]
pub enum UnitKind {
    Hero,
    Infantry,
    /// Enemy twin-barrel heavy tank ("Behemoth").
    Tank,
    /// Field medic: a rifleman who shoots less (and less well) but patches
    /// up nearby soldiers (see medic.rs).
    Medic,
    /// Machine gunner: tougher, slower, sprays a 50-round belt (then a long
    /// reload); hopeless on the move, deadly once set up (see gunner.rs).
    Gunner,
}

impl UnitKind {
    pub fn max_hp(self) -> f32 {
        match self {
            // Doubled so fights last a while.
            UnitKind::Hero => 50.0,
            UnitKind::Infantry | UnitKind::Medic => 10.0,
            UnitKind::Tank => 80.0,
            // 50% more than a rifleman.
            UnitKind::Gunner => 15.0,
        }
    }
    /// Attack range in tiles.
    pub fn range(self) -> f32 {
        match self {
            UnitKind::Hero => 7.0,
            // Was 4: fights were happening too close up for rifles.
            UnitKind::Infantry => 6.0,
            UnitKind::Medic => 4.5,
            UnitKind::Gunner => 7.0,
            // +25% (was 8): the big gun reaches further than a rifle.
            UnitKind::Tank => 10.0,
        }
    }
    /// How far the unit sees through the fog, in tiles: always a margin past
    /// its attack range, so it spots enemies before they're close enough to
    /// shoot, plus a general widening so the fog feels less closed in.
    pub fn vision(self) -> f32 {
        self.range() + VISION_PAST_RANGE + VISION_BONUS
    }
    /// How far your units clear the fog of war: twice their vision, so you
    /// see the enemy well before you're in a firefight with them. (Weapon
    /// ranges, and how far units hear a fight, don't change.)
    pub fn fog_radius(self) -> f32 {
        self.vision() * FOG_SIGHT_FACTOR
    }
    /// How fast it turns, in radians per (game) second. Soldiers pivot
    /// quickly; the tank swings its whole hull round slowly.
    pub fn turn_rate(self) -> f32 {
        match self {
            UnitKind::Hero | UnitKind::Infantry | UnitKind::Medic => 9.0,
            // Swinging the heavy gun round takes longer.
            UnitKind::Gunner => 6.0,
            UnitKind::Tank => 2.2,
        }
    }
    /// Movement speed in tiles per second.
    pub fn speed(self) -> f32 {
        match self {
            UnitKind::Hero => 3.2,
            UnitKind::Infantry | UnitKind::Medic => 2.6,
            // Weighed down by the gun and ammo.
            UnitKind::Gunner => 1.9,
            // The commander's pace once it's rolling (it takes a while to
            // get there: see `TANK_ACCEL`).
            UnitKind::Tank => 3.2,
        }
    }
    /// Seconds between shots: infantry fire once a second, the hero twice,
    /// the tank a twin-barrel salvo every 3 seconds.
    pub fn fire_interval(self) -> f32 {
        match self {
            // Tripled from 0.5 (a trial: 9 shots a second at 1x).
            UnitKind::Hero => 0.5 / 3.0,
            // Three times as fast as it was (1 s), at half the damage.
            UnitKind::Infantry => 1.0 / 3.0,
            // Half the rifleman's rate.
            UnitKind::Medic => 2.0 / 3.0,
            // Twice the rifleman's rate.
            UnitKind::Gunner => 1.0 / 6.0,
            // 25% faster than the original 3 s.
            UnitKind::Tank => 2.4,
        }
    }
    /// Hit points each shot (each shell, for the tank) takes off.
    pub fn damage(self) -> f32 {
        match self {
            // 75% more than the original 3 (5.25, rounded).
            UnitKind::Tank => 5.0,
            // Riflemen and medics fire three times as fast, for half as much.
            UnitKind::Infantry | UnitKind::Medic => 0.5,
            // Tripled (was 0.4): up with the commander.
            UnitKind::Gunner => 1.2,
            UnitKind::Hero => 1.0,
        }
    }
    /// Rounds in a magazine (None: no reloading, e.g. the tank).
    pub fn magazine(self) -> Option<u32> {
        match self {
            UnitKind::Infantry => Some(15),
            UnitKind::Medic => Some(7),
            UnitKind::Gunner | UnitKind::Hero => Some(50),
            _ => None,
        }
    }
    /// How long a reload takes, in game seconds (0.6 real seconds at 1x for
    /// a rifle; 4 for a fresh belt in the machine gun).
    pub fn reload_time(self) -> f32 {
        let real = match self {
            UnitKind::Gunner => 4.0,
            // An old hand: quick about it.
            UnitKind::Hero => 2.0,
            _ => 0.6,
        };
        real * crate::speed::BASE_SPEED
    }
    /// With nobody to shoot for this long (game seconds), a part-used
    /// magazine gets topped up: 1.5 s at 1x, everyone alike.
    pub fn lull_before_reload(self) -> f32 {
        1.5 * crate::speed::BASE_SPEED
    }
    /// A foot soldier who takes cover (riflemen, medics and gunners).
    pub fn is_rifleman(self) -> bool {
        matches!(self, UnitKind::Infantry | UnitKind::Medic | UnitKind::Gunner)
    }
    /// Is this a vehicle (no limbs, leaves a wreck)?
    pub fn is_vehicle(self) -> bool {
        self == UnitKind::Tank
    }
    /// Height of the body's middle above the ground (aim point), before scale.
    pub fn center_height(self) -> f32 {
        match self {
            UnitKind::Tank => 0.7,
            _ => UNIT_CENTER_HEIGHT,
        }
    }
    /// Radius of the body for projectile hits, before scale.
    pub fn hit_radius(self) -> f32 {
        match self {
            UnitKind::Tank => 1.0,
            _ => UNIT_HIT_RADIUS,
        }
    }
    /// Personal space for the push-apart, before scale.
    pub fn personal_space(self) -> f32 {
        match self {
            UnitKind::Tank => 1.2,
            _ => PERSONAL_SPACE,
        }
    }
}

/// Sight reaches this many tiles past a unit's attack range...
pub const VISION_PAST_RANGE: f32 = 2.0;
/// ...plus this much more all round.
pub const VISION_BONUS: f32 = 2.0;
/// Fog clearing distance, as a multiple of vision.
pub const FOG_SIGHT_FACTOR: f32 = 2.0;

#[derive(Component)]
pub struct Unit {
    pub kind: UnitKind,
}

#[derive(Component)]
pub struct Health {
    pub current: f32,
    pub max: f32,
}

/// Scenery people (tutorial instructors, soldiers idling round the base):
/// on your side, but not yours to select or order.
#[derive(Component)]
pub struct Npc;

/// Marks units in the player's current selection.
#[derive(Component)]
pub struct Selected;

/// The waypoints a unit is walking along, nearest first.
#[derive(Component)]
pub struct Path(pub VecDeque<Vec3>);

/// How a unit has been moving lately (world units per second), so others can
/// tell which way it went.
#[derive(Component, Default)]
pub struct Motion {
    prev: Option<Vec3>,
    pub velocity: Vec3,
}

/// The ring under a unit that shows it is selected.
#[derive(Component)]
pub struct SelectionRing;

/// Height of a unit's body centre above the ground, used for screen picking
/// and as the spot shots aim for.
pub const UNIT_CENTER_HEIGHT: f32 = 0.6;
/// Radius of a unit's body for projectile hits, before the unit's scale.
pub const UNIT_HIT_RADIUS: f32 = 0.22;

pub fn faction_color(f: Faction) -> Color {
    match f {
        Faction::Red => Color::srgb(0.80, 0.12, 0.10),
        Faction::Blue => Color::srgb(0.12, 0.30, 0.85),
        Faction::Green => Color::srgb(0.15, 0.65, 0.20),
    }
}

/// Model size: the hero is a bit bigger than regular infantry.
pub fn unit_scale(kind: UnitKind) -> f32 {
    if kind == UnitKind::Hero { 1.35 } else { 1.0 }
}

/// Spawn a soldier: armoured trooper model, health, weapon, selection ring.
pub fn spawn_unit(
    commands: &mut Commands,
    meshes: &mut Assets<Mesh>,
    materials: &mut Assets<StandardMaterial>,
    map: &MapData,
    kind: UnitKind,
    faction: Faction,
    x: f32,
    z: f32,
) -> Entity {
    let scale = unit_scale(kind);
    let ring = materials.add(StandardMaterial {
        base_color: Color::srgb(0.35, 1.0, 0.35),
        emissive: LinearRgba::rgb(0.4, 2.5, 0.4),
        unlit: true,
        ..default()
    });

    let y = map.height_at(x, z);
    let e = commands
        .spawn((
            Unit { kind },
            faction,
            Health {
                current: kind.max_hp(),
                max: kind.max_hp(),
            },
            Weapon::new(kind),
            crate::veterancy::Veterancy::default(),
            Motion::default(),
            Transform::from_xyz(x, y, z).with_scale(Vec3::splat(scale)),
            Visibility::default(),
            Name::new(format!("{faction:?} {kind:?}")),
            in_game(),
        ))
        .id();
    if kind.is_vehicle() {
        crate::models::build_tank(commands, meshes, materials, e, faction_color(faction));
        commands.entity(e).insert((crate::combat::Turret::default(), Drive::default()));
    } else {
        build_soldier(commands, meshes, materials, e, kind, faction, faction_color(faction));
        commands.entity(e).insert(crate::models::IdleBrain::new(e));
        if kind == UnitKind::Medic {
            commands.entity(e).insert(crate::medic::Medic::default());
        }
        if kind == UnitKind::Gunner {
            commands.entity(e).insert(crate::gunner::GunSetup::default());
        }
    }
    // A thick, wide halo so selected units read well even zoomed right out.
    // (Its size also grows with the zoom, see `scale_rings_with_zoom`.)
    commands.spawn((
        Mesh3d(meshes.add(if kind.is_vehicle() { Torus::new(1.35, 1.55) } else { Torus::new(0.42, 0.58) })),
        MeshMaterial3d(ring),
        Transform::from_xyz(0.0, 0.04, 0.0),
        Visibility::Hidden,
        SelectionRing,
        ChildOf(e),
    ));
    e
}

/// x/z of a world point, for the 2D tile checks.
fn flat(p: Vec3) -> Vec2 {
    Vec2::new(p.x, p.z)
}

/// Longest move made in one go: short enough that every tile crossing is checked.
const MAX_SUBSTEP: f32 = 0.2;

/// Climbing over sandbags: slow going, and no shooting (see combat.rs). How
/// high up the bags it is (0..1), for the animation.
#[derive(Component, Clone, Copy)]
pub struct Clambering(pub f32);

/// A tank's drive: how hard it's driving (eases up to speed and back down),
/// how far each track has run (for the track animation), and how far the
/// hull is pitched by pulling away or braking.
#[derive(Component, Default)]
pub struct Drive {
    pub throttle: f32,
    pub left: f32,
    pub right: f32,
    pub pitch: f32,
    speed: f32,
    prev: Option<(Vec3, f32)>,
}

/// Off the line to full speed in this long (game seconds; 2.5 s at 1x)...
const TANK_ACCEL: f32 = 2.5 * crate::speed::BASE_SPEED;
/// ...and stopping in this long.
const TANK_BRAKE: f32 = 0.5 * crate::speed::BASE_SPEED;
/// Facing further off the way it needs to go than this, a tank stops and
/// turns on the spot before driving.
const TANK_PIVOT: f32 = 0.5;
/// Half the distance between a tank's tracks.
const TRACK_HALF_GAP: f32 = 0.72;

/// Pace over sandbags, as a fraction of walking speed (tanks just slow down).
const CLAMBER_SPEED: f32 = 0.35;
const TANK_OVER_BAGS: f32 = 0.6;
/// How high a soldier climbs going over the bags.
const BAG_CLIMB: f32 = 0.32;

/// Everyone's position at the start of the frame, for soldiers on the move
/// to steer round: (who, where, personal-space radius, which way they're
/// walking (zero standing still), a vehicle?).
#[derive(Resource, Default)]
pub struct Bodies(Vec<(Entity, Vec2, f32, Vec2, bool)>);

fn snapshot_bodies(
    mut bodies: ResMut<Bodies>,
    units: Query<(Entity, &Unit, &Transform, Option<&Path>), Without<crate::fog::Dormant>>,
) {
    bodies.0.clear();
    for (e, u, t, path) in &units {
        let p = flat(t.translation);
        let heading = path.and_then(|p| p.0.front()).map_or(Vec2::ZERO, |n| (flat(*n) - p).normalize_or_zero());
        bodies.0.push((e, p, u.kind.personal_space() * unit_scale(u.kind), heading, u.kind.is_vehicle()));
    }
}

/// Soldiers look this far (tiles, beyond touching) ahead for someone in the way...
const AVOID_LOOK: f32 = 1.2;
/// ...and keep this gap behind someone walking the same way, easing off
/// within this much more of it.
const FOLLOW_GAP: f32 = 0.15;
const FOLLOW_EASE: f32 = 0.5;

/// How a soldier walking `dir` from `me` (radius `r`) gets round the others:
/// a sideways nudge to add to its direction (round anyone standing or
/// coming the other way, passing on the side they're already off to, or to
/// the right if dead ahead, so two meeting head on both step the same way)
/// and how much to slow down (to fall in behind someone going the same way
/// rather than walk through them).
pub fn avoidance(me: Entity, at: Vec2, r: f32, dir: Vec2, bodies: &[(Entity, Vec2, f32, Vec2, bool)]) -> (Vec2, f32) {
    let right = Vec2::new(-dir.y, dir.x);
    let mut steer = Vec2::ZERO;
    let mut pace = 1.0f32;
    for &(other, p, ro, heading, _) in bodies {
        if other == me {
            continue;
        }
        let rel = p - at;
        let along = rel.dot(dir);
        let touch = r + ro;
        if along <= 0.0 || along > touch + AVOID_LOOK {
            continue;
        }
        let across = rel.dot(right);
        if across.abs() >= touch {
            continue;
        }
        let gap = (rel.length() - touch).max(0.0);
        let near = 1.0 - (gap / AVOID_LOOK).min(1.0);
        if heading.dot(dir) > 0.5 {
            // Going our way: fall in behind.
            pace = pace.min(((gap - FOLLOW_GAP) / FOLLOW_EASE).clamp(0.25, 1.0));
        } else {
            // Standing, crossing or coming at us: round them.
            let side = if across.abs() < 0.05 { 1.0 } else { -across.signum() };
            steer += right * side * near * (1.0 - across.abs() / touch) * 3.0;
        }
    }
    // Never more than 45 degrees off the way: always making ground, so two
    // dodging each other can't end up circling round and round.
    (steer.clamp_length_max(MAX_STEER), pace)
}

/// The most a soldier bends off his way to weave round someone (1: 45 degrees).
const MAX_STEER: f32 = 1.0;
/// Within this far of where he's going, a soldier who stops getting any
/// closer (someone's standing on his spot, or two want the same spot and
/// keep shoving each other round it) stops where he is...
const ARRIVE_NEAR: f32 = 2.0;
/// ...after this long (game seconds; 0.8 s at 1x) without getting closer.
const ARRIVE_STALL: f32 = 0.8 * crate::speed::BASE_SPEED;

/// Near the end of a walk, how long since `me` last got any closer; true
/// once he should give up and stand where he is.
fn stalled(log: &mut HashMap<Entity, (f32, f32)>, me: Entity, to_end: f32, dt: f32) -> bool {
    if to_end >= ARRIVE_NEAR {
        log.remove(&me);
        return false;
    }
    let (best, stall) = log.entry(me).or_insert((to_end, 0.0));
    if to_end < *best - 0.05 {
        *best = to_end;
        *stall = 0.0;
    } else {
        *stall += dt;
    }
    if *stall >= ARRIVE_STALL {
        log.remove(&me);
        return true;
    }
    false
}

/// Tanks don't weave (they'd have to slide sideways); they give way to one
/// another instead. How hard `me` (a tank at `at` driving `dir`) eases off:
/// falling in behind a tank ahead going the same way, and, where two tanks'
/// ways cross or meet head on, one of them (always the same one of the
/// pair) waiting while the other goes by, rather than both pushing.
pub fn tank_give_way(me: Entity, at: Vec2, r: f32, dir: Vec2, bodies: &[(Entity, Vec2, f32, Vec2, bool)]) -> f32 {
    let mut pace = 1.0f32;
    for &(other, p, ro, heading, vehicle) in bodies {
        if other == me || !vehicle {
            continue;
        }
        let rel = p - at;
        let along = rel.dot(dir);
        let touch = r + ro;
        if along <= 0.0 || along > touch + TANK_LOOK || rel.perp_dot(dir).abs() >= touch {
            continue;
        }
        let gap = (rel.length() - touch).max(0.0);
        if heading.dot(dir) > 0.5 {
            pace = pace.min(((gap - FOLLOW_GAP) / TANK_LOOK).clamp(0.0, 1.0));
        } else if heading != Vec2::ZERO && me.to_bits() > other.to_bits() {
            pace = pace.min(0.1);
        }
    }
    pace
}

/// Tanks look this far ahead (tiles beyond touching) for another tank.
const TANK_LOOK: f32 = 1.2;

fn move_units(
    mut commands: Commands,
    time: Res<Time>,
    map: Res<MapData>,
    bodies: Res<Bodies>,
    mut units: Query<(Entity, &Unit, &mut Transform, &mut Path, Option<&Clambering>, Option<&mut Drive>, Option<&crate::crush::Jolt>)>,
    mut progress: Local<HashMap<Entity, (f32, f32)>>,
) {
    // (Forget anyone who's stopped walking.)
    progress.retain(|e, _| units.contains(*e));
    for (entity, unit, mut transform, mut path, clamber, drive, jolt) in &mut units {
        // On or right at the bags: climbing over them.
        let pos = transform.translation;
        let ahead = path.0.front().map_or(Vec3::ZERO, |n| Vec3::new(n.x - pos.x, 0.0, n.z - pos.z).normalize_or_zero());
        let bag_tile = map.tile_of(pos);
        let on_bags = map.is_sandbag(bag_tile) || map.is_sandbag(map.tile_of(pos + ahead * 0.3));
        let slow = if !on_bags {
            1.0
        } else if unit.kind.is_vehicle() {
            TANK_OVER_BAGS
        } else {
            CLAMBER_SPEED
        };
        let mut budget = unit.kind.speed() * slow * time.delta_secs();
        // Just gone over something: it takes a moment to pick back up.
        budget *= jolt.map_or(1.0, |j| j.slow());
        // Soldiers weave round each other instead of walking through. (Not
        // for the last stretch: arriving, the push-apart sorts them out, and
        // steering there would just circle a spot someone's standing on.)
        let to_end = path.0.back().map_or(0.0, |&end| flat(end).distance(flat(pos)));
        // Not getting any closer to the end, though nearly there: that'll do.
        if !unit.kind.is_vehicle() && !clamber.is_some() && stalled(&mut progress, entity, to_end, time.delta_secs()) {
            commands.entity(entity).remove::<Path>();
            continue;
        }
        let steer = if unit.kind.is_vehicle() {
            if ahead != Vec3::ZERO {
                let r = unit.kind.personal_space() * unit_scale(unit.kind);
                budget *= tank_give_way(entity, flat(pos), r, flat(ahead).normalize_or_zero(), &bodies.0);
            }
            None
        } else if to_end < 1.0 || ahead == Vec3::ZERO {
            None
        } else {
            let r = unit.kind.personal_space() * unit_scale(unit.kind);
            let (steer, pace) = avoidance(entity, flat(pos), r, flat(ahead).normalize_or_zero(), &bodies.0);
            budget *= pace;
            (steer != Vec2::ZERO).then_some(Vec3::new(steer.x, 0.0, steer.y))
        };
        // Tanks steer like tanks: turn on the spot to face the way, then
        // drive forward along it, easing up to speed and slowing to stop.
        let tank = drive.is_some();
        if let Some(mut drive) = drive {
            let dt = time.delta_secs();
            let off = match path.0.front() {
                Some(&next) if flat(next).distance(flat(pos)) > 0.05 => {
                    crate::combat::turn_towards(&mut transform, next, unit.kind.turn_rate() * dt)
                }
                _ => 0.0,
            };
            let to_end = path.0.back().map_or(0.0, |&end| flat(end).distance(flat(pos)));
            let mut want = if off > TANK_PIVOT { 0.0 } else { off.cos().powi(2) };
            // Slowing down for the last stretch.
            want *= (to_end / 1.2).clamp(0.25, 1.0);
            let rate = if want > drive.throttle { dt / TANK_ACCEL } else { dt / TANK_BRAKE };
            drive.throttle += (want - drive.throttle).clamp(-rate, rate);
            budget *= drive.throttle;
        }
        let mut replanned = false;
        // Walk along the waypoints, possibly passing several in one frame
        // (at high game speed), in small steps.
        while budget > 0.0 {
            let Some(&next) = path.0.front() else {
                commands.entity(entity).remove::<Path>();
                break;
            };
            let pos = transform.translation;
            let to = Vec3::new(next.x - pos.x, 0.0, next.z - pos.z);
            let dist = to.length();
            let stride = budget.min(MAX_SUBSTEP);
            let arrive = dist <= stride.max(0.01);
            // Weaving round someone, as long as that's open ground.
            let mut way = to / dist.max(1e-4);
            if let Some(s) = steer {
                let bent = (way + s).normalize_or(way);
                let probe = pos + bent * 0.35;
                if map.walkable(map.tile_of(probe)) && segment_clear(&map, flat(pos), flat(probe)) {
                    way = bent;
                }
            }
            let dest = if arrive {
                Vec3::new(next.x, pos.y, next.z)
            } else {
                pos + way * stride
            };
            // Never step off a cliff or up onto a ledge: height changes only
            // happen one legal step at a time, the way pathfinding planned.
            if map.tile_of(dest) != map.tile_of(pos) && !segment_clear(&map, flat(pos), flat(dest)) {
                let goal = path.0.back().copied();
                match goal.filter(|_| !replanned).and_then(|g| plan_path(&map, pos, g)) {
                    Some(new_path) => {
                        *path = new_path;
                        replanned = true;
                        continue;
                    }
                    None => {
                        commands.entity(entity).remove::<Path>();
                        break;
                    }
                }
            }
            transform.translation.x = dest.x;
            transform.translation.z = dest.z;
            if arrive {
                budget -= dist;
                path.0.pop_front();
            } else {
                budget -= stride;
                // Turn (smoothly) to face the direction of travel. (Tanks
                // have already turned, above.)
                if !tank {
                    let target = transform.translation + way;
                    crate::combat::turn_towards(&mut transform, target, unit.kind.turn_rate() * time.delta_secs());
                }
            }
        }
        transform.translation.y = map.height_at(transform.translation.x, transform.translation.z);
        if unit.kind.is_vehicle() {
            continue;
        }
        // Up over the top in the middle of the bag tile.
        let here = map.tile_of(transform.translation);
        let lift = if map.is_sandbag(here) {
            let d = flat(transform.translation).distance(flat(map.tile_center(here)));
            let k = (1.0 - d / 0.72).clamp(0.0, 1.0);
            k * k * (3.0 - 2.0 * k)
        } else {
            0.0
        };
        transform.translation.y += lift * BAG_CLIMB;
        if on_bags {
            if clamber.is_none_or(|c| (c.0 - lift).abs() > 0.01) {
                commands.entity(entity).insert(Clambering(lift));
            }
        } else if clamber.is_some() {
            commands.entity(entity).remove::<Clambering>();
        }
    }
}

/// How far each of a tank's tracks has run since last frame (driving
/// forward runs both; turning runs one forward and the other back), and the
/// hull's pitch from speeding up or slowing down. A tank standing still
/// doesn't move its tracks.
fn drive_tracks(time: Res<Time>, mut tanks: Query<(&Transform, &mut Drive, Has<Path>)>) {
    let dt = time.delta_secs();
    if dt <= 0.0 {
        return;
    }
    for (t, mut drive, moving) in &mut tanks {
        let pos = t.translation;
        let yaw = t.rotation.to_euler(EulerRot::YXZ).0;
        let (fwd, turn) = match drive.prev {
            Some((p, y)) => {
                let forward = t.forward().with_y(0.0).normalize_or_zero();
                let d = (pos - p).with_y(0.0);
                (d.dot(forward), crate::combat::wrap_angle(yaw - y))
            }
            None => (0.0, 0.0),
        };
        drive.prev = Some((pos, yaw));
        // Turning left (yaw up) runs the right track forward, the left back.
        drive.left += fwd - turn * TRACK_HALF_GAP;
        drive.right += fwd + turn * TRACK_HALF_GAP;
        let speed = fwd / dt;
        let accel = (speed - drive.speed) / dt;
        drive.speed += (speed - drive.speed) * (dt * 8.0).min(1.0);
        // Nose up pulling away, down braking, settling back level.
        let want = (accel * 0.03).clamp(-0.05, 0.05);
        drive.pitch += (want - drive.pitch) * (dt * 5.0).min(1.0);
        if !moving {
            drive.throttle = 0.0;
        }
    }
}

/// Stopped (or ordered to stop) partway over: no longer climbing.
fn end_clamber(mut commands: Commands, map: Res<MapData>, mut units: Query<(Entity, &mut Transform), (With<Clambering>, Without<Path>)>) {
    for (e, mut t) in &mut units {
        commands.entity(e).remove::<Clambering>();
        t.translation.y = map.height_at(t.translation.x, t.translation.z);
    }
}

/// Each soldier's personal space (radius, before scale). Bodies may overlap a
/// little in tight spots, but anything closer gets pushed apart.
pub(crate) const PERSONAL_SPACE: f32 = 0.3;
/// How hard units push apart (fraction of the overlap fixed per 1/10 s).
pub(crate) const PUSH_RATE: f32 = 10.0;

/// A gentle push between units that end up too close together. Units never
/// get pushed onto a ledge, off a cliff, or into a tree.
fn separate_units(
    time: Res<Time>,
    map: Res<MapData>,
    mut units: Query<(Entity, &Unit, &Faction, &mut Transform, Has<Path>), Without<crate::fog::Dormant>>,
) {
    let dt = time.delta_secs();
    if dt <= 0.0 {
        return;
    }
    let bodies: Vec<(Entity, Vec2, f32, bool)> = units
        .iter()
        .map(|(e, u, _, t, moving)| (e, flat(t.translation), u.kind.personal_space() * unit_scale(u.kind), moving))
        .collect();
    let kinds: Vec<(UnitKind, Faction)> = units.iter().map(|(_, u, f, _, _)| (u.kind, *f)).collect();
    let mut push: Vec<Vec2> = vec![Vec2::ZERO; bodies.len()];
    for i in 0..bodies.len() {
        for j in (i + 1)..bodies.len() {
            let (ei, pi, ri, mi) = bodies[i];
            let (ej, pj, rj, mj) = bodies[j];
            let want = ri + rj;
            let d = pi - pj;
            let dist = d.length();
            if dist >= want {
                continue;
            }
            // Exactly on top of each other: split along a direction that's
            // stable for this pair.
            let dir = if dist > 1e-4 {
                d / dist
            } else {
                Vec2::from_angle((ei.to_bits() ^ ej.to_bits()) as f32 * 0.618)
            };
            let overlap = want - dist;
            let ((ki, fi), (kj, fj)) = (kinds[i], kinds[j]);
            // A tank on the move doesn't shove enemy riflemen aside: it runs
            // them over (see crush.rs).
            let crushing = |tank: UnitKind, moving: bool, ft: Faction, foot: UnitKind, ff: Faction| {
                tank.is_vehicle() && moving && crate::crush::crushable(foot) && crate::combat::hostile(ft, ff)
            };
            if crushing(ki, mi, fi, kj, fj) || crushing(kj, mj, fj, ki, fi) {
                continue;
            }
            // A unit on the move shoulders through; one standing still gives
            // way more. Soldiers get out of a tank's way, not the other way round.
            let (wi, wj) = match (ki.is_vehicle(), kj.is_vehicle(), mi, mj) {
                (true, false, _, _) => (0.05, 0.95),
                (false, true, _, _) => (0.95, 0.05),
                (_, _, true, false) => (0.25, 0.75),
                (_, _, false, true) => (0.75, 0.25),
                _ => (0.5, 0.5),
            };
            push[i] += dir * overlap * wi;
            push[j] -= dir * overlap * wj;
        }
    }
    let k = (dt * PUSH_RATE).min(1.0);
    let index: std::collections::HashMap<Entity, usize> =
        bodies.iter().enumerate().map(|(i, b)| (b.0, i)).collect();
    for (e, _, _, mut t, _) in &mut units {
        let Some(&i) = index.get(&e) else { continue };
        let p = push[i] * k;
        if p.length_squared() < 1e-8 {
            continue;
        }
        let from = flat(t.translation);
        let to = from + p;
        let tile_to = map.tile_of(Vec3::new(to.x, 0.0, to.y));
        if map.walkable(tile_to) && segment_clear(&map, from, to) {
            t.translation.x = to.x;
            t.translation.z = to.y;
            t.translation.y = map.height_at(to.x, to.y);
        }
    }
}

fn track_motion(time: Res<Time>, mut units: Query<(&Transform, &mut Motion)>) {
    let dt = time.delta_secs();
    if dt <= 0.0 {
        return;
    }
    for (t, mut m) in &mut units {
        let now = Vec3::new(t.translation.x, 0.0, t.translation.z);
        if let Some(prev) = m.prev {
            let v = (now - prev) / dt;
            // Smooth a little so one odd frame doesn't flip the direction.
            m.velocity = m.velocity.lerp(v, (dt * 10.0).min(1.0));
        }
        m.prev = Some(now);
    }
}

fn sync_selection_rings(
    units: Query<(Has<Selected>, &Children), With<Unit>>,
    mut rings: Query<&mut Visibility, With<SelectionRing>>,
) {
    for (selected, children) in &units {
        for child in children.iter() {
            if let Ok(mut vis) = rings.get_mut(child) {
                let want = if selected {
                    Visibility::Inherited
                } else {
                    Visibility::Hidden
                };
                if *vis != want {
                    *vis = want;
                }
            }
        }
    }
}

/// Grow the halos as the camera zooms out so they stay easy to spot.
fn scale_rings_with_zoom(camera: Option<Single<&RtsCamera>>, mut rings: Query<&mut Transform, With<SelectionRing>>) {
    let Some(camera) = camera else {
        return;
    };
    let f = (camera.zoom / 20.0).clamp(1.0, 2.4);
    let want = Vec3::new(f, 1.0 + (f - 1.0) * 0.5, f);
    for mut t in &mut rings {
        if t.scale != want {
            t.scale = want;
        }
    }
}

#[cfg(test)]
mod tests {
    use super::*;

    fn body(i: u32, at: Vec2, heading: Vec2) -> (Entity, Vec2, f32, Vec2, bool) {
        (Entity::from_raw_u32(i).unwrap(), at, PERSONAL_SPACE, heading, false)
    }

    #[test]
    fn soldiers_step_round_someone_in_the_way_and_queue_behind_someone_walking() {
        let me = Entity::from_raw_u32(99).unwrap();
        let dir = Vec2::new(0.0, -1.0);
        // Someone standing just ahead and a little to the left: go right.
        let (steer, pace) = avoidance(me, Vec2::ZERO, PERSONAL_SPACE, dir, &[body(1, Vec2::new(-0.2, -0.8), Vec2::ZERO)]);
        assert!(steer.x > 0.0 && pace == 1.0, "{steer} {pace}");
        // Dead ahead: everyone picks their own right, so two meeting head on pass.
        let (a, _) = avoidance(me, Vec2::ZERO, PERSONAL_SPACE, dir, &[body(1, Vec2::new(0.0, -0.8), -dir)]);
        let (b, _) = avoidance(me, Vec2::new(0.0, -0.8), PERSONAL_SPACE, -dir, &[body(1, Vec2::ZERO, dir)]);
        let right_a = Vec2::new(-dir.y, dir.x);
        assert!(a.dot(right_a) > 0.0 && b.dot(-right_a) > 0.0, "{a} {b}");
        // Someone ahead walking the same way: slow down, don't swerve.
        let (steer, pace) = avoidance(me, Vec2::ZERO, PERSONAL_SPACE, dir, &[body(1, Vec2::new(0.0, -0.7), dir)]);
        assert!(steer == Vec2::ZERO && pace < 0.5, "{steer} {pace}");
        // Behind us, or well off to the side: ignored.
        let (steer, pace) = avoidance(me, Vec2::ZERO, PERSONAL_SPACE, dir, &[body(1, Vec2::new(0.0, 0.7), Vec2::ZERO), body(2, Vec2::new(1.5, -0.7), Vec2::ZERO)]);
        assert!(steer == Vec2::ZERO && pace == 1.0);
    }

    #[test]
    fn tanks_queue_and_take_turns_instead_of_pushing() {
        let tank = |i: u32, at: Vec2, heading: Vec2| (Entity::from_raw_u32(i).unwrap(), at, 1.2, heading, true);
        let dir = Vec2::new(0.0, -1.0);
        let r = 1.2;
        // A tank right ahead going the same way: wait behind it.
        let me = Entity::from_raw_u32(5).unwrap();
        assert!(tank_give_way(me, Vec2::ZERO, r, dir, &[tank(1, Vec2::new(0.0, -2.5), dir)]) < 0.2);
        // Two meeting head on: exactly one of them waits.
        let a = tank_give_way(Entity::from_raw_u32(1).unwrap(), Vec2::ZERO, r, dir, &[tank(2, Vec2::new(0.3, -3.0), -dir)]);
        let b = tank_give_way(Entity::from_raw_u32(2).unwrap(), Vec2::new(0.3, -3.0), r, -dir, &[tank(1, Vec2::ZERO, dir)]);
        assert!((a < 0.5) != (b < 0.5), "{a} {b}");
        // Soldiers don't hold a tank up (they get out of its way).
        let soldier = (Entity::from_raw_u32(3).unwrap(), Vec2::new(0.0, -1.0), PERSONAL_SPACE, Vec2::ZERO, false);
        assert_eq!(tank_give_way(me, Vec2::ZERO, r, dir, &[soldier]), 1.0);
    }

    /// Two soldiers sent to the same spot (formation slots that ended up on
    /// one tile of a stepped slope) used to circle each other for ever,
    /// each shoving the other off it. Now the one who stops getting closer
    /// stops.
    #[test]
    fn two_soldiers_sent_to_one_spot_stop_instead_of_circling() {
        let goal = Vec2::new(0.0, 0.0);
        let mut units = [(Vec2::new(-1.5, 0.3), true), (Vec2::new(1.4, -0.2), true)];
        let ents = [Entity::from_raw_u32(1).unwrap(), Entity::from_raw_u32(2).unwrap()];
        let mut log = HashMap::new();
        let speed = UnitKind::Infantry.speed();
        let dt = 1.0 / 60.0;
        let r = PERSONAL_SPACE;
        let mut stopped_at = None;
        for frame in 0..(60 * 10) {
            for (i, (p, walking)) in units.iter_mut().enumerate() {
                if !*walking {
                    continue;
                }
                let to = goal - *p;
                let d = to.length();
                if d < 0.02 || stalled(&mut log, ents[i], d, dt) {
                    *walking = false;
                    continue;
                }
                *p += to / d * (speed * dt).min(d);
            }
            let d = units[0].0 - units[1].0;
            let dist = d.length();
            if dist < 2.0 * r && dist > 1e-4 {
                let push = d / dist * (2.0 * r - dist) * 0.5 * (dt * PUSH_RATE).min(1.0);
                units[0].0 += push;
                units[1].0 -= push;
            }
            if units.iter().all(|u| !u.1) {
                stopped_at = Some(frame);
                break;
            }
        }
        let frame = stopped_at.expect("still circling after 10 s");
        assert!(frame < 60 * 4, "took {frame} frames to settle");
        assert!(units.iter().all(|u| u.0.distance(goal) < 0.6));
    }

    #[test]
    fn weaving_never_bends_more_than_45_degrees() {
        let me = Entity::from_raw_u32(9).unwrap();
        let dir = Vec2::new(0.0, -1.0);
        let crowd: Vec<_> = (0..4).map(|k| body(k, Vec2::new(0.05 * k as f32, -0.6 - 0.1 * k as f32), Vec2::ZERO)).collect();
        let (steer, _) = avoidance(me, Vec2::ZERO, PERSONAL_SPACE, dir, &crowd);
        assert!(steer.length() <= MAX_STEER + 1e-4);
        assert!((dir + steer).normalize().dot(dir) >= std::f32::consts::FRAC_1_SQRT_2 - 1e-4);
    }

    /// Two squads of 8 swap places, walking straight through each other.
    /// With the weaving (and the push-apart as a backstop) they mostly keep
    /// out of each other's way, and everyone gets there.
    #[test]
    fn two_squads_pass_through_each_other_without_piling_up() {
        let mut units: Vec<(Vec2, Vec2)> = Vec::new();
        for k in 0..8 {
            let x = (k % 4) as f32 * 0.85;
            let z = (k / 4) as f32 * 0.85;
            units.push((Vec2::new(x, z), Vec2::new(x, z - 8.0)));
            units.push((Vec2::new(x + 0.4, z - 8.0), Vec2::new(x + 0.4, z)));
        }
        let speed = UnitKind::Infantry.speed();
        let dt = 1.0 / 60.0;
        let r = PERSONAL_SPACE;
        let mut worst = f32::MAX;
        let mut overlap = 0.0f32;
        for frame in 0..(60 * 20) {
            let bodies: Vec<_> = units
                .iter()
                .enumerate()
                .map(|(i, (p, goal))| {
                    let heading = if p.distance(*goal) > 0.05 { (*goal - *p).normalize() } else { Vec2::ZERO };
                    body(i as u32, *p, heading)
                })
                .collect();
            for (i, (p, goal)) in units.iter_mut().enumerate() {
                let to = *goal - *p;
                let d = to.length();
                if d < 0.02 {
                    continue;
                }
                let dir = to / d;
                let (steer, pace) = if d < 1.0 { (Vec2::ZERO, 1.0) } else { avoidance(bodies[i].0, *p, r, dir, &bodies) };
                let way = (dir + steer).normalize_or(dir);
                let step = (speed * pace * dt).min(d);
                *p += if d <= step { to } else { way * step };
            }
            // The push-apart (as in separate_units, everyone equal).
            let snapshot: Vec<Vec2> = units.iter().map(|u| u.0).collect();
            for i in 0..units.len() {
                let mut push = Vec2::ZERO;
                for j in 0..units.len() {
                    let d = snapshot[i] - snapshot[j];
                    let dist = d.length();
                    if i != j && dist < 2.0 * r && dist > 1e-4 {
                        push += d / dist * (2.0 * r - dist) * 0.5;
                    }
                }
                units[i].0 += push * (dt * PUSH_RATE).min(1.0);
            }
            if frame > 30 {
                for i in 0..units.len() {
                    for j in (i + 1)..units.len() {
                        let d = units[i].0.distance(units[j].0);
                        worst = worst.min(d);
                        overlap += (2.0 * r - d).max(0.0) * dt;
                    }
                }
            }
        }
        // Bodies are 0.22 across the middle: never closer than that.
        println!("closest {worst:.2}, overlap {overlap:.3}");
        assert!(worst > 0.3, "two soldiers came within {worst:.2}");
        // (Walking straight through each other with only the push-apart
        // gives about 0.45 here; the weaving cuts that to about 0.14.)
        assert!(overlap < 0.25, "too much overlap: {overlap:.3}");
        for (p, goal) in &units {
            assert!(p.distance(*goal) < 0.7, "{p} stuck short of {goal}");
        }
    }
}

