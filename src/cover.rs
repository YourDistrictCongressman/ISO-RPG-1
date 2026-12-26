//! Cover, going prone, and moving about in a fight.
//!
//! Cover is anything solid: a tree or wreck (anything that blocks a tile),
//! a ledge or step of higher ground between the soldier and the enemy, or a
//! friendly tank that's parked (not driving). A rifleman (either side) who is fighting or being shot
//! at looks for cover within a few steps: a spot just behind it, on the far
//! side from the enemy. When it's shooting back, the spot also has to keep
//! the enemy in range. It runs there crouched, still shooting, then kneels
//! and holds, firing round the cover. One soldier per tree: once a tree is
//! taken, the next soldier heads for the next-nearest one.
//!
//! Behind cover, about half the shots aimed at it get through (combat.rs);
//! tank shells aren't stopped by trees, but soldiers take cover from tanks
//! anyway. With no cover nearby, a soldier under fire goes prone, which
//! makes it harder to hit.
//!
//! It leaves cover when the cover is gone (cut down or burnt), when the
//! enemy has worked round so the cover no longer sits between them, or when
//! the fight's over. Standing soldiers in a fight shift about a little every
//! few seconds. Your move orders always win.

use bevy::prelude::*;

use crate::combat::{Line, UnderFire, Weapon, effective_range, flat_dist, line_of_fire};
use std::collections::HashMap;

use crate::fog::Dormant;
use crate::map::MapData;
use crate::morale::{Fleeing, LastThreat};
use crate::speed::BASE_SPEED;
use crate::state::{AppState, not_paused};
use crate::trees::TreeOrder;
use crate::units::{Faction, Path, Unit, plan_path};

pub struct CoverPlugin;

impl Plugin for CoverPlugin {
    fn build(&self, app: &mut App) {
        app.add_systems(
            Update,
            (
                tick_under_fire,
                cover_at_destination,
                take_ordered_cover,
                seek_cover,
                reach_cover,
                keep_dug_in,
                hold_cover,
                prone,
                shuffle,
                end_maneuvers,
            )
                .chain()
                .after(crate::enemy::EnemySet)
                .run_if(in_state(AppState::InGame))
                .run_if(not_paused),
        )
        .add_systems(Update, draw_cover_icons.run_if(in_state(AppState::InGame)));
    }
}

/// How far (tiles) a rifleman will run for cover.
const SEARCH: i32 = 5;
/// How far behind cover (a tree's trunk, or a wreck's tile centre) they
/// kneel: as close in as the ground allows, between these.
const BEHIND_MIN: f32 = 0.5;
const BEHIND_MAX: f32 = 0.95;
/// Cover still counts if the enemy is within this angle of straight
/// through it (radians, about 55 degrees).
const COVER_ARC: f32 = 0.95;
/// Being shot at counts for this long after the last shot (game seconds).
const UNDER_FIRE_FOR: f32 = 3.0 * BASE_SPEED;

/// Running (crouched) to a cover spot.
#[derive(Component)]
pub struct SeekingCover {
    spot: Vec3,
    cover: CoverKind,
}

/// What a soldier is taking cover behind.
#[derive(Clone, Copy, PartialEq, Eq, Hash, Debug)]
pub enum CoverKind {
    /// A tree or wreck on this tile.
    Solid(IVec2),
    /// The face of higher ground on this tile (a step, a ledge, the cliff).
    Ledge(IVec2),
    /// A friendly tank, parked.
    Vehicle(Entity),
    /// Sandbags on this tile: only good against fire from the front.
    Sandbag(IVec2),
}

impl CoverKind {
    /// How many soldiers can shelter behind it at once.
    fn room(self) -> usize {
        match self {
            CoverKind::Vehicle(_) => 2,
            _ => 1,
        }
    }
}

/// Kneel this high behind a ledge: a shot at that height has to clear it.
const KNEEL_HEIGHT: f32 = 0.42;
/// How far behind a tank's centre a soldier crouches.
const BEHIND_VEHICLE: f32 = 1.5;
/// A ledge counts if the ground ahead is at least this much higher.
const MIN_LEDGE: f32 = 0.5;
/// Sandbags only count against an enemy within this angle of the way they
/// face (radians, about 60 degrees).
const SANDBAG_ARC: f32 = 1.05;
/// How far behind sandbags (from the bag tile's centre) a soldier kneels.
const BEHIND_SANDBAG: f32 = 0.8;
/// A move order looks for cover this close to where each unit is going.
const ORDER_COVER_REACH: f32 = 1.8;
/// Crouched shuffling speed round a tree (tiles per game second).
const SHIFT_SPEED: f32 = 1.6;
/// Shift round the trunk once the enemy is this far (radians) off the line
/// through it.
const SHIFT_AFTER: f32 = 0.35;

/// Kneeling behind cover.
#[derive(Component)]
pub struct InCover {
    pub cover: CoverKind,
    /// Where they kneel, tucked in behind it.
    pub spot: Vec3,
    /// Seconds with nobody to shoot and nobody shooting.
    idle: f32,
    /// Stay put even when it's quiet (dug in, or sent here by you).
    pub hold: bool,
    /// Which way to look while it's quiet.
    pub face: Option<Vec3>,
}

impl InCover {
    /// Settled in behind `cover`, kneeling at `spot`.
    pub fn new(cover: CoverKind, spot: Vec3) -> Self {
        Self { cover, spot, idle: 0.0, hold: false, face: None }
    }
    /// Settled in for good, looking towards `face` while it's quiet.
    pub fn holding(cover: CoverKind, spot: Vec3, face: Vec3) -> Self {
        Self { cover, spot, idle: 0.0, hold: true, face: Some(face) }
    }
}

/// Shuffling (crouched) round its cover to keep it between it and the
/// enemy: animates as walking.
#[derive(Component)]
pub struct Shifting;

/// An enemy soldier posted behind sandbags: holds there, facing `face`.
#[derive(Component)]
pub struct DugIn {
    pub spot: Vec3,
    pub face: Vec3,
    pub bags: IVec2,
}

/// Cover a unit was sent to by a move order: it takes it on arrival. (The
/// shield icon on the ground shows where.)
#[derive(Component)]
pub struct CoverTarget {
    pub spot: Vec3,
    pub cover: CoverKind,
    pub face: Vec3,
}

/// A fresh move order to `dest` (set by selection.rs): look for cover there.
#[derive(Component)]
pub struct MoveOrder {
    pub dest: Vec3,
}

/// Lying flat under fire with no cover to hand.
#[derive(Component)]
pub struct Prone {
    /// Seconds with nobody shooting at it.
    calm: f32,
}

/// Moving on its own account in a fight (into cover, or a sidestep):
/// attack-order and enemy-AI steering leave it alone until it arrives.
#[derive(Component)]
pub struct Maneuver;

/// Don't look for cover again for a moment (after failing or leaving it).
#[derive(Component)]
pub struct CoverCooldown(f32);

/// Seconds until the next sidestep in a fight.
#[derive(Component)]
pub struct ShuffleTimer(f32);

/// The best free cover spot near `me` against a threat at `threat`. With
/// `range`, the spot must keep the threat within it. `vehicles` are the
/// friendly tanks parked nearby (entity, position). Returns the spot, what
/// it's behind, and a route.
#[allow(clippy::too_many_arguments)]
pub fn find_cover(
    map: &MapData,
    me: Vec3,
    threat: Vec3,
    range: Option<f32>,
    jitter: f32,
    taken: &HashMap<CoverKind, usize>,
    trunk_at: &dyn Fn(IVec2) -> Option<Vec3>,
    vehicles: &[(Entity, Vec3)],
) -> Option<(Vec3, CoverKind, Path)> {
    let here = map.tile_of(me);
    let free = |k: CoverKind| taken.get(&k).copied().unwrap_or(0) < k.room();
    let up = Vec3::Y * crate::units::UNIT_CENTER_HEIGHT;
    // Close enough, in range if it matters, and not closer to the enemy.
    let usable = |spot: Vec3| -> bool {
        let d_threat = flat_dist(spot, threat);
        if d_threat < 1.5 {
            return false;
        }
        if let Some(range) = range {
            // In range, but no closer to the enemy than they already
            // are (give or take a tile), and not right up close.
            let now = flat_dist(me, threat);
            if d_threat > effective_range(range, spot.y, threat.y) * 0.9 || d_threat < (now - 1.0).min(range * 0.5) {
                return false;
            }
            // And able to pop up and fire back from there.
            if line_of_fire(map, spot + up, threat + up) == Line::Terrain {
                return false;
            }
        }
        true
    };
    let mut options: Vec<(f32, Vec3, CoverKind)> = Vec::new();
    for dz in -SEARCH..=SEARCH {
        for dx in -SEARCH..=SEARCH {
            let tile = here + IVec2::new(dx, dz);
            if !map.in_bounds(tile) {
                continue;
            }
            if let Some(&face) = map.sandbags.get(&tile) {
                // Sandbags: only from the front, kneeling right behind.
                let kind = CoverKind::Sandbag(tile);
                let c = map.tile_center(tile);
                let to_threat = Vec3::new(threat.x - c.x, 0.0, threat.z - c.z).normalize_or_zero();
                if !free(kind) || face.dot(to_threat) < SANDBAG_ARC.cos() {
                    continue;
                }
                let side = Vec3::new(-face.z, 0.0, face.x);
                let mut spot = c - face * BEHIND_SANDBAG + side * jitter * 0.3;
                if !map.walkable(map.tile_of(spot)) {
                    continue;
                }
                spot.y = map.height_at(spot.x, spot.z);
                if (spot.y - c.y).abs() > 0.6 || !usable(spot) {
                    continue;
                }
                // Dug-in sandbags are the best cover there is: count them closer.
                options.push((flat_dist(me, spot) - 1.0, spot, kind));
            } else if map.blocked[map.idx(tile)] {
                // A tree or wreck.
                let kind = CoverKind::Solid(tile);
                if !free(kind) {
                    continue;
                }
                // Hide behind the trunk itself (trees stand a little off their
                // tile's centre); a wreck, behind its tile.
                // (A boulder, like a tree: behind the middle of the rock.)
                let tree = trunk_at(tile).or_else(|| map.boulders.get(&tile).copied());
                let mut c = tree.unwrap_or(Vec3::new(tile.x as f32 + 0.5, 0.0, tile.y as f32 + 0.5));
                c.y = map.tile_height(tile);
                let away = Vec3::new(c.x - threat.x, 0.0, c.z - threat.z).normalize_or_zero();
                if away == Vec3::ZERO {
                    continue;
                }
                let side = Vec3::new(-away.z, 0.0, away.x);
                let jitter = if tree.is_some() { jitter * 0.3 } else { jitter };
                // Right in behind it: the closest spot on open ground, straight
                // on from the enemy through the cover.
                let Some(mut spot) = (0..=9)
                    .map(|k| c + away * (BEHIND_MIN + k as f32 * (BEHIND_MAX - BEHIND_MIN) / 9.0) + side * jitter)
                    .find(|p| map.walkable(map.tile_of(*p)))
                else {
                    continue;
                };
                spot.y = map.height_at(spot.x, spot.z);
                if (spot.y - c.y).abs() > 0.6 || !usable(spot) {
                    continue;
                }
                options.push((flat_dist(me, spot), spot, kind));
            } else {
                // Open ground: is there a rise between here and the enemy
                // to duck down behind?
                let c = map.tile_center(tile);
                let to_threat = Vec3::new(threat.x - c.x, 0.0, threat.z - c.z).normalize_or_zero();
                if to_threat == Vec3::ZERO {
                    continue;
                }
                let ledge = map.tile_of(c + to_threat * 0.75);
                if ledge == tile || !map.in_bounds(ledge) || map.tile_height(ledge) - c.y < MIN_LEDGE {
                    continue;
                }
                let kind = CoverKind::Ledge(ledge);
                if !free(kind) {
                    continue;
                }
                // Up against the face of it.
                let side = Vec3::new(-to_threat.z, 0.0, to_threat.x);
                let spot = c + to_threat * 0.3 + side * jitter * 0.5;
                if map.tile_of(spot) != tile {
                    continue;
                }
                // It has to actually hide a kneeling soldier from the enemy.
                if line_of_fire(map, threat + up, spot + Vec3::Y * KNEEL_HEIGHT) != Line::Terrain || !usable(spot) {
                    continue;
                }
                options.push((flat_dist(me, spot), spot, kind));
            }
        }
    }
    // Parked friendly tanks: crouch behind the hull, two to a tank.
    for &(ve, vp) in vehicles {
        let kind = CoverKind::Vehicle(ve);
        let used = taken.get(&kind).copied().unwrap_or(0);
        if used >= kind.room() || flat_dist(me, vp) > SEARCH as f32 + 1.0 {
            continue;
        }
        let away = Vec3::new(vp.x - threat.x, 0.0, vp.z - threat.z).normalize_or_zero();
        if away == Vec3::ZERO {
            continue;
        }
        let side = Vec3::new(-away.z, 0.0, away.x);
        let mut spot = vp + away * BEHIND_VEHICLE + side * if used == 0 { -0.4 } else { 0.4 };
        spot.y = map.height_at(spot.x, spot.z);
        if !map.walkable(map.tile_of(spot)) || (spot.y - vp.y).abs() > 0.6 || !usable(spot) {
            continue;
        }
        options.push((flat_dist(me, spot), spot, kind));
    }
    options.sort_by(|a, b| a.0.total_cmp(&b.0));
    for (d, spot, kind) in options.into_iter().take(5) {
        if d > SEARCH as f32 + 1.0 {
            break;
        }
        if let Some(path) = plan_path(map, me, spot) {
            return Some((spot, kind, path));
        }
    }
    None
}

/// Where the cover itself is (for checking it's still between us and them).
fn anchor_of(kind: CoverKind, vehicles: &impl Fn(Entity) -> Option<Vec3>) -> Option<Vec3> {
    match kind {
        CoverKind::Solid(t) | CoverKind::Ledge(t) | CoverKind::Sandbag(t) => Some(Vec3::new(t.x as f32 + 0.5, 0.0, t.y as f32 + 0.5)),
        CoverKind::Vehicle(e) => vehicles(e),
    }
}

/// Is the cover (at `c`) still between `me` and the threat?
fn covers(me: Vec3, c: Vec3, threat: Vec3) -> bool {
    let to_cover = Vec3::new(c.x - me.x, 0.0, c.z - me.z).normalize_or_zero();
    let to_threat = Vec3::new(threat.x - me.x, 0.0, threat.z - me.z).normalize_or_zero();
    to_cover.dot(to_threat) > COVER_ARC.cos()
}

fn tick_under_fire(mut commands: Commands, time: Res<Time>, mut units: Query<(Entity, &mut UnderFire)>) {
    for (e, mut f) in &mut units {
        f.0 += time.delta_secs();
        if f.0 > UNDER_FIRE_FOR {
            commands.entity(e).remove::<UnderFire>();
        }
    }
}

/// Where the danger is: the unit's own target, or failing that (being shot
/// at from out of range, say by a tank) where it was last shot from.
/// The flag says whether it's shooting back.
fn threat_of(
    weapon: &Weapon,
    under_fire: bool,
    last: Option<&LastThreat>,
    position_of: impl Fn(Entity) -> Option<Vec3>,
) -> Option<(Vec3, bool)> {
    if let Some(p) = weapon.target.and_then(position_of) {
        return Some((p, true));
    }
    if under_fire {
        return last.map(|l| (l.from, false));
    }
    None
}

#[allow(clippy::type_complexity)]
fn seek_cover(
    mut commands: Commands,
    time: Res<Time>,
    map: Res<MapData>,
    mut units: Query<
        (Entity, &Unit, &Faction, &Transform, &Weapon, Has<Path>, Has<UnderFire>, Option<&LastThreat>, Option<&mut CoverCooldown>),
        (
            Without<SeekingCover>,
            Without<InCover>,
            Without<Fleeing>,
            Without<Dormant>,
            Without<TreeOrder>,
            Without<Maneuver>,
            Without<crate::selection::Waypoints>,
            Without<crate::stance::Overwatch>,
            Without<crate::outranged::Charging>,
        ),
    >,
    claimed: Query<(Option<&SeekingCover>, Option<&InCover>), Or<(With<SeekingCover>, With<InCover>)>>,
    targets: Query<&Transform, With<Unit>>,
    tree_index: Res<crate::trees::TreeIndex>,
    trees: Query<&GlobalTransform, With<crate::trees::Tree>>,
    fleet: Query<(Entity, &Unit, &Faction, &Transform, Has<Path>), Without<Dormant>>,
) {
    let dt = time.delta_secs();
    // One soldier per tree (two per tank).
    let mut taken: HashMap<CoverKind, usize> = HashMap::new();
    for (s, c) in &claimed {
        if let Some(k) = s.map(|s| s.cover).or(c.map(|c| c.cover)) {
            *taken.entry(k).or_default() += 1;
        }
    }
    for (e, unit, faction, t, weapon, moving, under_fire, last, cooldown) in &mut units {
        if !unit.kind.is_rifleman() {
            continue;
        }
        if let Some(mut c) = cooldown {
            c.0 -= dt;
            if c.0 > 0.0 {
                continue;
            }
            commands.entity(e).remove::<CoverCooldown>();
        }
        // Only once they're standing (not on a move you gave them).
        if moving {
            continue;
        }
        let Some((threat, shooting)) = threat_of(weapon, under_fire, last, |te| targets.get(te).ok().map(|t| t.translation)) else {
            continue;
        };
        let jitter = ((e.to_bits() % 7) as f32 / 6.0 - 0.5) * 0.4;
        let range = shooting.then_some(weapon.range);
        let trunk_at = |tile: IVec2| tree_index.0.get(&tile).and_then(|&te| trees.get(te).ok()).map(|gt| gt.translation());
        // Our own tanks, standing still.
        let vehicles: Vec<(Entity, Vec3)> = fleet
            .iter()
            .filter(|(_, u, f, _, driving)| u.kind.is_vehicle() && **f == *faction && !driving)
            .map(|(ve, _, _, vt, _)| (ve, vt.translation))
            .collect();
        match find_cover(&map, t.translation, threat, range, jitter, &taken, &trunk_at, &vehicles) {
            Some((spot, cover, path)) => {
                *taken.entry(cover).or_default() += 1;
                if flat_dist(spot, t.translation) < 0.35 {
                    commands.entity(e).insert(InCover::new(cover, spot));
                } else {
                    info!("{e} running for cover at {spot}");
                    commands.entity(e).remove::<Prone>().insert((path, SeekingCover { spot, cover }, Maneuver));
                }
            }
            None => {
                commands.entity(e).insert(CoverCooldown(2.0 * BASE_SPEED));
            }
        }
    }
}

fn reach_cover(
    mut commands: Commands,
    units: Query<(Entity, &Faction, &Transform, &SeekingCover, Has<Path>), With<Unit>>,
) {
    for (e, faction, t, seek, moving) in &units {
        if moving {
            continue;
        }
        commands.entity(e).remove::<(SeekingCover, Maneuver)>();
        if flat_dist(t.translation, seek.spot) < 0.5 {
            commands.entity(e).insert(InCover::new(seek.cover, seek.spot));
            if *faction == crate::selection::PLAYER_FACTION {
                crate::story::say(&mut commands, e, "Taking cover!", 2.0);
            }
        } else {
            // Got moved somewhere else on the way.
            commands.entity(e).insert(CoverCooldown(1.0 * BASE_SPEED));
        }
    }
}

#[allow(clippy::type_complexity, clippy::too_many_arguments)]
fn hold_cover(
    mut commands: Commands,
    time: Res<Time>,
    map: Res<MapData>,
    mut units: Query<
        (Entity, &Unit, &mut Transform, &mut InCover, &Weapon, Has<Path>, Has<UnderFire>, Option<&LastThreat>, Has<Shifting>),
        With<Unit>,
    >,
    // (GlobalTransform: the soldiers' own Transforms are being changed here.)
    targets: Query<&GlobalTransform, With<Unit>>,
    tanks: Query<(&GlobalTransform, Has<Path>), With<crate::combat::Turret>>,
    tree_index: Res<crate::trees::TreeIndex>,
    trees: Query<&GlobalTransform, With<crate::trees::Tree>>,
    bystanders: Query<(Entity, &GlobalTransform), (With<Unit>, Without<InCover>, Without<Path>, Without<Dormant>)>,
) {
    let dt = time.delta_secs();
    // Where everyone else will be standing: the others' cover spots, and
    // anyone just standing about. (true: in cover too.)
    let mut taken: Vec<(Entity, Vec3, bool)> = units.iter().map(|(e, _, _, c, ..)| (e, c.spot, true)).collect();
    taken.extend(bystanders.iter().map(|(e, g)| (e, g.translation(), false)));
    for (e, unit, mut t, mut cover, weapon, moving, under_fire, last, shifting) in &mut units {
        let threat = threat_of(weapon, under_fire, last, |te| targets.get(te).ok().map(|g| g.translation())).map(|(p, _)| p);
        // A tree or boulder covers from every side: keep it between us and
        // the enemy by shuffling round it as they move (or a new one turns up).
        let trunk = match cover.cover {
            CoverKind::Solid(tile) => tree_index
                .0
                .get(&tile)
                .and_then(|&te| trees.get(te).ok())
                .map(|g| g.translation())
                .or_else(|| map.boulders.get(&tile).copied()),
            _ => None,
        };
        let mut wrapped = false;
        if let (Some(c), Some(p), false) = (trunk, threat, moving) {
            let away = Vec3::new(c.x - p.x, 0.0, c.z - p.z).normalize_or_zero();
            let now = Vec3::new(cover.spot.x - c.x, 0.0, cover.spot.z - c.z);
            let r = now.length().clamp(BEHIND_MIN, BEHIND_MAX);
            let off_line = now.normalize_or_zero().dot(away).clamp(-1.0, 1.0).acos();
            if away != Vec3::ZERO && off_line > SHIFT_AFTER {
                // The closest spot behind the trunk from this side that's open ground.
                let want = (0..=6)
                    .map(|k| c + away * (r + k as f32 * 0.08).min(BEHIND_MAX))
                    .find(|q| map.walkable(map.tile_of(*q)));
                if let Some(mut q) = want {
                    q.y = map.height_at(q.x, q.z);
                    cover.spot = q;
                }
            }
            wrapped = true;
        }
        if !moving {
            // Two can't kneel on one spot: the push-apart shoves them off it,
            // this pulls them back, and they shuffle round each other for
            // good. Shift over a little instead.
            let threat_dir = threat.map(|p| Vec3::new(p.x - cover.spot.x, 0.0, p.z - cover.spot.z));
            cover.spot = make_room(&map, e, cover.spot, threat_dir, &taken);
            // Stay tucked in on the spot (the push-apart between soldiers
            // mustn't nudge them out into the open), going round a trunk
            // rather than through it...
            let off = Vec3::new(cover.spot.x - t.translation.x, 0.0, cover.spot.z - t.translation.z);
            let far = off.length() > 0.12;
            let step = if far { SHIFT_SPEED } else { 1.5 } * dt;
            match trunk.filter(|_| far) {
                Some(c) => {
                    let from = Vec3::new(t.translation.x - c.x, 0.0, t.translation.z - c.z);
                    let to = Vec3::new(cover.spot.x - c.x, 0.0, cover.spot.z - c.z);
                    let r = from.length().max(0.3);
                    let a0 = from.z.atan2(from.x);
                    let a1 = to.z.atan2(to.x);
                    let da = crate::combat::wrap_angle(a1 - a0);
                    let a = a0 + da.clamp(-step / r, step / r);
                    let r = r + (to.length() - r).clamp(-step, step);
                    let p = c + Vec3::new(a.cos(), 0.0, a.sin()) * r;
                    t.translation.x = p.x;
                    t.translation.z = p.z;
                    t.translation.y = map.height_at(p.x, p.z);
                }
                None => {
                    if off.length() > 0.001 {
                        t.translation += off.normalize() * step.min(off.length());
                    }
                }
            }
            // Crouched shuffle: shows as walking.
            if far && !shifting {
                commands.entity(e).insert(Shifting);
            } else if !far && shifting {
                commands.entity(e).remove::<Shifting>();
            }
            // ...and face the danger, with the cover between (or the way
            // they were told to watch, while it's quiet).
            if let Some(p) = threat.or(cover.face.map(|f| t.translation + f * 5.0)) {
                crate::combat::turn_towards(&mut t, p, unit.kind.turn_rate() * dt);
            }
        } else if shifting {
            commands.entity(e).remove::<Shifting>();
        }
        // A parked tank that drives off (or is destroyed) is no cover any more.
        let parked = |ve: Entity| tanks.get(ve).ok().filter(|(_, driving)| !driving).map(|(g, _)| g.translation());
        let anchor = anchor_of(cover.cover, &parked);
        let gone = match cover.cover {
            CoverKind::Solid(tile) | CoverKind::Sandbag(tile) => !map.in_bounds(tile) || !map.blocked[map.idx(tile)],
            CoverKind::Ledge(_) => false,
            CoverKind::Vehicle(_) => anchor.is_none_or(|a| flat_dist(a, cover.spot) > BEHIND_VEHICLE + 0.8),
        };
        if threat.is_none() {
            cover.idle += dt;
        } else {
            cover.idle = 0.0;
        }
        // Worked round the side: sandbags face one way; anything else has to
        // sit between us and them (a tree we just go round).
        let flanked = !gone
            && !wrapped
            && match (cover.cover, threat) {
                (CoverKind::Sandbag(tile), Some(p)) => {
                    let face = map.sandbags.get(&tile).copied().unwrap_or(Vec3::Z);
                    let to = Vec3::new(p.x - t.translation.x, 0.0, p.z - t.translation.z).normalize_or_zero();
                    face.dot(to) < (SANDBAG_ARC + 0.2).cos()
                }
                _ => threat.zip(anchor).is_some_and(|(p, a)| !covers(t.translation, a, p)),
            };
        let quiet = cover.idle > 4.0 * BASE_SPEED && !cover.hold;
        // Moved off (an order), cover destroyed, flanked, or all quiet.
        if moving || gone || flanked || quiet {
            commands.entity(e).remove::<(InCover, Shifting)>();
            if !moving {
                commands.entity(e).insert(CoverCooldown(if flanked { 0.3 } else { 2.0 } * BASE_SPEED));
            }
        }
    }
}

/// Room each kneeling soldier needs: a bit more than two personal spaces,
/// so the push-apart leaves soldiers on neighbouring spots alone.
const SPOT_GAP: f32 = 0.65;

/// `spot`, moved over (sideways to the threat where there is one) until it's
/// `SPOT_GAP` clear of where the others will be: their own cover spots (of
/// a pair on top of each other, only the later one gives way, so they don't
/// both move) and anyone standing about.
pub(crate) fn make_room(map: &MapData, me: Entity, spot: Vec3, threat_dir: Option<Vec3>, taken: &[(Entity, Vec3, bool)]) -> Vec3 {
    let mut spot = spot;
    for _ in 0..3 {
        let Some(&(other, at, _)) = taken
            .iter()
            .filter(|(o, _, in_cover)| *o != me && (!in_cover || o.index_u32() < me.index_u32()))
            .find(|(_, at, _)| flat_dist(*at, spot) < SPOT_GAP - 0.01)
        else {
            return spot;
        };
        let away = Vec3::new(spot.x - at.x, 0.0, spot.z - at.z);
        // Sideways, along the cover, on whichever side we're already off to.
        let side = match threat_dir.map(|d| d.normalize_or_zero()).filter(|d| *d != Vec3::ZERO) {
            Some(d) => {
                let s = Vec3::new(-d.z, 0.0, d.x);
                let sign = if away.dot(s).abs() > 1e-3 { away.dot(s).signum() } else if me.index_u32() > other.index_u32() { 1.0 } else { -1.0 };
                s * sign
            }
            None => away.normalize_or(Vec3::X),
        };
        let mut moved = None;
        for dir in [side, -side] {
            let mut q = at + dir * SPOT_GAP + (spot - at).dot(dir.cross(Vec3::Y)) * dir.cross(Vec3::Y);
            q.y = map.height_at(q.x, q.z);
            if map.walkable(map.tile_of(q)) && (q.y - spot.y).abs() < 0.3 {
                moved = Some(q);
                break;
            }
        }
        match moved {
            Some(q) => spot = q,
            None => return spot,
        }
    }
    spot
}

/// Enemy soldiers posted behind sandbags: back in behind them (on
/// overwatch) whenever they're on their spot and the enemy isn't round the
/// side.
#[allow(clippy::type_complexity)]
fn keep_dug_in(
    mut commands: Commands,
    map: Res<MapData>,
    units: Query<
        (Entity, &Transform, &DugIn, &Weapon, Has<InCover>, Has<crate::stance::Overwatch>, Option<&LastThreat>),
        (Without<Path>, Without<Fleeing>, Without<Dormant>),
    >,
    targets: Query<&Transform, With<Unit>>,
) {
    for (e, t, dug, weapon, in_cover, watching, last) in &units {
        if flat_dist(t.translation, dug.spot) > 0.6 {
            continue;
        }
        if !watching {
            commands.entity(e).insert(crate::stance::Overwatch);
        }
        if in_cover || !map.in_bounds(dug.bags) || !map.blocked[map.idx(dug.bags)] {
            continue;
        }
        let threat = weapon.target.and_then(|te| targets.get(te).ok().map(|t| t.translation)).or(last.map(|l| l.from));
        let in_front = threat.is_none_or(|p| {
            let to = Vec3::new(p.x - t.translation.x, 0.0, p.z - t.translation.z).normalize_or_zero();
            dug.face.dot(to) > SANDBAG_ARC.cos()
        });
        if in_front {
            commands.entity(e).insert(InCover::holding(CoverKind::Sandbag(dug.bags), dug.spot, dug.face));
        }
    }
}

/// A move order (any soldier, the commander too): if there's cover right by where a unit's going, it goes to
/// that instead, and takes it when it gets there. Faces the nearest enemy
/// you can see, or else the way it was heading.
#[allow(clippy::type_complexity, clippy::too_many_arguments)]
fn cover_at_destination(
    mut commands: Commands,
    map: Res<MapData>,
    fog: Res<crate::fog::Fog>,
    orders: Query<(Entity, &Unit, &Faction, &Transform, &MoveOrder, Has<crate::selection::Waypoints>)>,
    claimed: Query<(Option<&SeekingCover>, Option<&InCover>, Option<&CoverTarget>), Or<(With<SeekingCover>, With<InCover>, With<CoverTarget>)>>,
    fleet: Query<(Entity, &Unit, &Faction, &Transform, Has<Path>), Without<Dormant>>,
    tree_index: Res<crate::trees::TreeIndex>,
    trees: Query<&GlobalTransform, With<crate::trees::Tree>>,
) {
    if orders.is_empty() {
        return;
    }
    let mut taken: HashMap<CoverKind, usize> = HashMap::new();
    for (s, c, o) in &claimed {
        if let Some(k) = s.map(|s| s.cover).or(c.map(|c| c.cover)).or(o.map(|o| o.cover)) {
            *taken.entry(k).or_default() += 1;
        }
    }
    let trunk_at = |tile: IVec2| tree_index.0.get(&tile).and_then(|&te| trees.get(te).ok()).map(|gt| gt.translation());
    for (e, unit, faction, t, order, queued) in &orders {
        commands.entity(e).remove::<(MoveOrder, CoverTarget)>();
        if unit.kind.is_vehicle() || queued {
            continue;
        }
        let dest = order.dest;
        let heading = Vec3::new(dest.x - t.translation.x, 0.0, dest.z - t.translation.z).normalize_or(Vec3::NEG_Z);
        // The enemy you can see nearest where they're going, or straight on.
        let threat = fleet
            .iter()
            .filter(|(_, _, f, ft, _)| crate::combat::hostile(*faction, **f) && fog.sees(ft.translation))
            .map(|(_, _, _, ft, _)| ft.translation)
            .filter(|p| flat_dist(*p, dest) < 16.0)
            .min_by(|a, b| flat_dist(*a, dest).total_cmp(&flat_dist(*b, dest)))
            .unwrap_or(dest + heading * 8.0);
        let vehicles: Vec<(Entity, Vec3)> = fleet
            .iter()
            .filter(|(ve, u, f, _, driving)| u.kind.is_vehicle() && **f == *faction && !driving && *ve != e)
            .map(|(ve, _, _, vt, _)| (ve, vt.translation))
            .collect();
        let Some((spot, cover, _)) = find_cover(&map, dest, threat, None, 0.0, &taken, &trunk_at, &vehicles) else {
            continue;
        };
        if flat_dist(spot, dest) > ORDER_COVER_REACH {
            continue;
        }
        let Some(path) = plan_path(&map, t.translation, spot) else { continue };
        *taken.entry(cover).or_default() += 1;
        let face = Vec3::new(threat.x - spot.x, 0.0, threat.z - spot.z).normalize_or(heading);
        commands.entity(e).insert((path, CoverTarget { spot, cover, face }));
    }
}

/// Arrived at the cover a move order picked: take it (and hold it).
fn take_ordered_cover(mut commands: Commands, units: Query<(Entity, &Transform, &CoverTarget), (Without<Path>, With<Unit>)>) {
    for (e, t, target) in &units {
        commands.entity(e).remove::<CoverTarget>();
        if flat_dist(t.translation, target.spot) < 0.5 {
            commands.entity(e).insert(InCover::holding(target.cover, target.spot, target.face));
        }
    }
}

/// Shield icons on the ground: where your units are heading into cover,
/// and under your selected units that are in cover.
#[allow(clippy::type_complexity)]
fn draw_cover_icons(
    mut gizmos: Gizmos,
    heading: Query<(&Faction, &CoverTarget)>,
    holding: Query<(&Faction, &Transform, &InCover), With<crate::units::Selected>>,
) {
    let mut shield = |at: Vec3, face: Vec3, color: Color, size: f32| {
        let f = Vec3::new(face.x, 0.0, face.z).normalize_or(Vec3::NEG_Z);
        let side = Vec3::new(-f.z, 0.0, f.x);
        let base = at + Vec3::Y * 0.06;
        let outline = [(-0.5, 0.45), (0.0, 0.6), (0.5, 0.45), (0.45, -0.1), (0.0, -0.6), (-0.45, -0.1), (-0.5, 0.45)];
        for scale in [1.0, 0.86] {
            let pts = outline.iter().map(|&(x, y)| base + (side * x + f * y) * size * scale);
            gizmos.linestrip(pts, color);
        }
    };
    for (faction, target) in &heading {
        if *faction == crate::selection::PLAYER_FACTION {
            shield(target.spot, target.face, Color::srgba(0.45, 1.0, 0.55, 0.9), 0.55);
        }
    }
    for (faction, t, cover) in &holding {
        if *faction == crate::selection::PLAYER_FACTION {
            let face = cover.face.unwrap_or(*t.forward());
            shield(t.translation, face, Color::srgba(0.45, 1.0, 0.55, 0.5), 0.4);
        }
    }
}

/// Under fire in the open with no cover found: hit the dirt. Up again when
/// moving, or once it's been quiet for a few seconds.
#[allow(clippy::type_complexity)]
fn prone(
    mut commands: Commands,
    time: Res<Time>,
    mut units: Query<
        (Entity, &Unit, Has<Path>, Has<UnderFire>, Has<CoverCooldown>, Option<&mut Prone>),
        (Without<InCover>, Without<SeekingCover>, Without<Dormant>, Without<Fleeing>),
    >,
) {
    let dt = time.delta_secs();
    for (e, unit, moving, under_fire, no_cover, prone) in &mut units {
        if !unit.kind.is_rifleman() {
            continue;
        }
        match prone {
            Some(mut p) => {
                p.calm = if under_fire { 0.0 } else { p.calm + dt };
                if moving || p.calm > 4.0 * BASE_SPEED {
                    commands.entity(e).remove::<Prone>();
                }
            }
            None => {
                if under_fire && no_cover && !moving {
                    commands.entity(e).insert(Prone { calm: 0.0 });
                }
            }
        }
    }
}

/// Standing soldiers in a fight shift their footing every few seconds: a
/// short sidestep, staying in range.
#[allow(clippy::type_complexity)]
fn shuffle(
    mut commands: Commands,
    time: Res<Time>,
    map: Res<MapData>,
    mut units: Query<
        (Entity, &Unit, &Transform, &Weapon, Has<Path>, Option<&mut ShuffleTimer>),
        (
            Without<InCover>,
            Without<SeekingCover>,
            Without<Prone>,
            Without<Maneuver>,
            Without<Fleeing>,
            Without<Dormant>,
            Without<TreeOrder>,
            Without<crate::stance::Overwatch>,
            Without<crate::outranged::Charging>,
        ),
    >,
    targets: Query<&Transform, With<Unit>>,
) {
    let dt = time.delta_secs();
    for (e, unit, t, weapon, moving, timer) in &mut units {
        if unit.kind.is_vehicle() || moving {
            continue;
        }
        let Some(target) = weapon.target.and_then(|t| targets.get(t).ok()).map(|t| t.translation) else {
            continue;
        };
        // A different rhythm per soldier.
        let seed = (e.to_bits() % 1000) as f32;
        let wait = (3.0 + (seed * 0.618 + t.translation.x * 3.1).fract() * 3.0) * BASE_SPEED;
        let Some(mut timer) = timer else {
            commands.entity(e).insert(ShuffleTimer(wait));
            continue;
        };
        timer.0 -= dt;
        if timer.0 > 0.0 {
            continue;
        }
        timer.0 = wait;
        let to = Vec3::new(target.x - t.translation.x, 0.0, target.z - t.translation.z).normalize_or_zero();
        let side = Vec3::new(-to.z, 0.0, to.x);
        let sign = if (seed + t.translation.z * 7.0).sin() > 0.0 { 1.0 } else { -1.0 };
        let dist = 0.5 + (seed * 0.37 + t.translation.x).fract() * 0.5;
        let mut spot = map.clamp(t.translation + side * sign * dist + to * ((seed * 0.21).fract() - 0.5) * 0.4);
        spot.y = map.height_at(spot.x, spot.z);
        let reach = effective_range(weapon.range, spot.y, target.y) * 0.95;
        if !map.walkable(map.tile_of(spot)) || flat_dist(spot, target) > reach {
            continue;
        }
        if let Some(path) = plan_path(&map, t.translation, spot) {
            commands.entity(e).insert((path, Maneuver));
        }
    }
}

/// A sidestep is over once the unit stops.
fn end_maneuvers(mut commands: Commands, units: Query<Entity, (With<Maneuver>, Without<Path>, Without<SeekingCover>)>) {
    for e in &units {
        commands.entity(e).remove::<Maneuver>();
    }
}

#[cfg(test)]
mod tests {
    use super::*;

    /// Two soldiers in cover, a push-apart between them (as in
    /// units::separate_units) and each tucked back onto its spot (as in
    /// hold_cover). Returns how many of the last 2 seconds either was still
    /// shuffling (more than 0.12 off its spot).
    fn shuffle_time(make_way: bool) -> f32 {
        let map = MapData::new(32);
        let es = [Entity::from_raw_u32(3).unwrap(), Entity::from_raw_u32(7).unwrap()];
        // Both told the same spot, behind something, the enemy to the north.
        let threat = Vec3::new(16.5, 0.0, 4.0);
        let mut spots = [Vec3::new(16.5, 0.0, 16.5); 2];
        let mut pos = [Vec3::new(16.3, 0.0, 16.6), Vec3::new(16.8, 0.0, 16.4)];
        let (dt, r) = (1.0 / 60.0, crate::units::PERSONAL_SPACE);
        let mut shuffling = 0.0;
        for frame in 0..(60 * 10) {
            if make_way {
                let taken: Vec<(Entity, Vec3, bool)> = (0..2).map(|i| (es[i], spots[i], true)).collect();
                for i in 0..2 {
                    spots[i] = make_room(&map, es[i], spots[i], Some(threat - spots[i]), &taken);
                }
            }
            let mut far = false;
            for i in 0..2 {
                let off = (spots[i] - pos[i]).with_y(0.0);
                far |= off.length() > 0.12;
                let step = if off.length() > 0.12 { SHIFT_SPEED } else { 1.5 } * dt;
                pos[i] += off.normalize_or_zero() * step.min(off.length());
            }
            let d = (pos[0] - pos[1]).with_y(0.0);
            if d.length() < 2.0 * r {
                let push = d.normalize_or(Vec3::X) * (2.0 * r - d.length()) * 0.5 * (dt * crate::units::PUSH_RATE).min(1.0);
                pos[0] += push;
                pos[1] -= push;
            }
            if frame >= 60 * 8 && far {
                shuffling += dt;
            }
        }
        shuffling
    }

    /// The do-si-do: two soldiers given one cover spot shuffled round each
    /// other for ever. Now the second one shifts over and both settle.
    #[test]
    fn two_soldiers_on_one_cover_spot_settle_instead_of_shuffling() {
        assert!(shuffle_time(false) > 1.9, "the old way should reproduce the shuffle");
        assert_eq!(shuffle_time(true), 0.0);
    }

    #[test]
    fn making_room_moves_only_the_later_soldier_sideways() {
        let map = MapData::new(32);
        let (a, b) = (Entity::from_raw_u32(3).unwrap(), Entity::from_raw_u32(7).unwrap());
        let spot = Vec3::new(16.5, 0.0, 16.5);
        let threat = Some(Vec3::NEG_Z);
        let taken = [(a, spot, true), (b, spot, true)];
        assert_eq!(make_room(&map, a, spot, threat, &taken), spot);
        let moved = make_room(&map, b, spot, threat, &taken);
        assert!(flat_dist(moved, spot) >= SPOT_GAP - 0.02, "{moved}");
        // Along the cover, not out in front of it or back behind.
        assert!((moved.z - spot.z).abs() < 1e-3, "{moved}");
        // Someone just standing on the spot: give way to them too.
        let idle = [(a, spot + Vec3::X * 0.1, false)];
        assert!(flat_dist(make_room(&map, b, spot, threat, &idle), spot + Vec3::X * 0.1) >= SPOT_GAP - 0.02);
    }

    #[test]
    fn sandbags_only_cover_from_the_front() {
        let mut map = MapData::new(32);
        let bags = IVec2::new(16, 16);
        let i = map.idx(bags);
        map.blocked[i] = true;
        map.sandbags.insert(bags, Vec3::NEG_Z);
        let me = Vec3::new(16.5, 0.0, 18.5);
        // Enemy to the north (in front of the bags): kneel south of them.
        let (spot, kind, _) = find_cover(&map, me, Vec3::new(16.5, 0.0, 6.0), None, 0.0, &HashMap::new(), &|_| None, &[]).expect("bags");
        assert_eq!(kind, CoverKind::Sandbag(bags));
        assert!(spot.z > 16.5, "{spot}");
        // Enemy to the south (behind the bags): no good.
        assert!(find_cover(&map, me, Vec3::new(16.5, 0.0, 28.0), None, 0.0, &HashMap::new(), &|_| None, &[]).is_none());
    }

    #[test]
    fn cover_spot_is_behind_the_tree_from_the_enemy() {
        let mut map = MapData::new(32);
        let tree = IVec2::new(16, 16);
        let i = map.idx(tree);
        map.blocked[i] = true;
        let me = Vec3::new(14.5, 0.0, 16.5);
        // Enemy to the east: the spot should be on the west side of the tree.
        let threat = Vec3::new(19.0, 0.0, 16.5);
        let none = HashMap::new();
        let (spot, tile, _) = find_cover(&map, me, threat, Some(4.0), 0.0, &none, &|_| None, &[]).expect("cover");
        assert_eq!(tile, CoverKind::Solid(tree));
        assert!(spot.x < 16.5, "spot {spot} should be west of the tree");
        // And a shot from the enemy at the spot runs into the tree.
        let up = Vec3::Y * 0.6;
        assert_eq!(crate::combat::line_of_fire(&map, threat + up, spot + up), crate::combat::Line::Cover(tree));
        // While the hidden soldier's own shot out is clear (leaning out).
        assert_eq!(crate::combat::line_of_fire(&map, spot + up, threat + up), crate::combat::Line::Clear);
    }

    #[test]
    fn kneels_snug_behind_the_trunk_itself() {
        let mut map = MapData::new(32);
        let tile = IVec2::new(16, 16);
        let i = map.idx(tile);
        map.blocked[i] = true;
        // The trunk stands off its tile's centre, towards the west edge.
        let trunk = Vec3::new(16.32, 0.0, 16.55);
        let me = Vec3::new(12.5, 0.0, 16.5);
        let threat = Vec3::new(22.0, 0.0, 16.5);
        let (spot, _, _) = find_cover(&map, me, threat, None, 0.0, &HashMap::new(), &|t| (t == tile).then_some(trunk), &[])
            .expect("cover");
        let d = flat_dist(spot, trunk);
        assert!(d <= 0.6, "spot {spot} is {d} from the trunk");
        // Straight behind it from the enemy.
        let a = (trunk - threat).with_y(0.0).normalize();
        let b = (spot - trunk).with_y(0.0).normalize();
        assert!(a.dot(b) > 0.99);
    }

    #[test]
    fn ducks_down_below_a_ledge() {
        // Open ground with a raised step (one tile up) running north-south
        // at x = 16..: the enemy is up there to the east.
        let mut map = MapData::new(32);
        for z in 0..32 {
            for x in 16..32 {
                let i = map.idx(IVec2::new(x, z));
                map.heights[i] = 1.0;
            }
        }
        let me = Vec3::new(12.5, 0.0, 16.5);
        let threat = Vec3::new(21.5, 1.0, 16.5);
        let (spot, cover, _) = find_cover(&map, me, threat, None, 0.0, &HashMap::new(), &|_| None, &[]).expect("ledge");
        assert!(matches!(cover, CoverKind::Ledge(_)), "got {cover:?}");
        assert_eq!(map.tile_of(spot).x, 15, "should be right up against the step, at {spot}");
        let up = Vec3::Y * 0.6;
        assert_eq!(line_of_fire(&map, threat + up, spot + Vec3::Y * KNEEL_HEIGHT), Line::Terrain);
    }

    #[test]
    fn shelters_behind_a_parked_friendly_tank() {
        let map = MapData::new(32);
        let me = Vec3::new(14.5, 0.0, 16.5);
        let tank = (Entity::from_raw_u32(7).unwrap(), Vec3::new(16.5, 0.0, 16.5));
        let threat = Vec3::new(20.0, 0.0, 16.5);
        let (spot, cover, _) =
            find_cover(&map, me, threat, Some(6.0), 0.0, &HashMap::new(), &|_| None, &[tank]).expect("tank cover");
        assert_eq!(cover, CoverKind::Vehicle(tank.0));
        // On the far side of the tank from the enemy.
        assert!(spot.x < tank.1.x - 1.0, "spot {spot}");
        // Room for two, not three.
        let mut taken = HashMap::new();
        taken.insert(cover, 2);
        assert!(find_cover(&map, me, threat, Some(6.0), 0.0, &taken, &|_| None, &[tank]).is_none());
    }

    #[test]
    fn one_soldier_per_tree() {
        let mut map = MapData::new(32);
        for t in [IVec2::new(16, 16), IVec2::new(16, 19)] {
            let i = map.idx(t);
            map.blocked[i] = true;
        }
        let me = Vec3::new(14.5, 0.0, 16.5);
        let threat = Vec3::new(19.0, 0.0, 17.5);
        let mut taken = HashMap::new();
        let (_, first, _) = find_cover(&map, me, threat, None, 0.0, &taken, &|_| None, &[]).expect("first tree");
        taken.insert(first, 1);
        let (_, second, _) = find_cover(&map, me, threat, None, 0.0, &taken, &|_| None, &[]).expect("second tree");
        assert_ne!(first, second);
    }

    #[test]
    fn far_cover_is_ok_when_not_shooting_back() {
        // A tank out of rifle range: any cover will do, range doesn't matter.
        let mut map = MapData::new(32);
        let i = map.idx(IVec2::new(12, 16));
        map.blocked[i] = true;
        let me = Vec3::new(14.5, 0.0, 16.5);
        let tank = Vec3::new(22.5, 0.0, 16.5);
        assert!(find_cover(&map, me, tank, Some(4.0), 0.0, &HashMap::new(), &|_| None, &[]).is_none());
        assert!(find_cover(&map, me, tank, None, 0.0, &HashMap::new(), &|_| None, &[]).is_some());
    }
}
