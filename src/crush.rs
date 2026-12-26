//! Tanks run things over.
//!
//! A tank on the move crushes enemy riflemen and medics it drives over (never
//! its own side's: friendly soldiers step aside instead, see `make_way`), and
//! the sandbags under its tracks: only the bags it actually drives across, so
//! what's left of a wall still gives some cover. Gunners and the commander are
//! too big to squash (for now).
//!
//! Going over something jolts the tank: it slows, bounces on its suspension
//! and its gunner's aim goes off for a moment.

use std::collections::{HashMap, VecDeque};

use bevy::prelude::*;

use crate::audio::Sfx;
use crate::combat::hostile;
use crate::cover::InCover;
use crate::fog::{Dormant, Fog};
use crate::gunner::Emplacement;
use crate::map::MapData;
use crate::pathfinding::segment_clear;
use crate::speed::BASE_SPEED;
use crate::state::{AppState, not_paused};
use crate::units::{Clambering, Faction, Health, Path, Unit, UnitKind};

pub struct CrushPlugin;

impl Plugin for CrushPlugin {
    fn build(&self, app: &mut App) {
        app.add_systems(Update, (settle_jolts, make_way).run_if(in_state(AppState::InGame)).run_if(not_paused));
    }
}

/// A soldier a tank ran over (stays on the body: it lies flattened).
#[derive(Component)]
pub struct Crushed;

/// One bag of a sandbag wall (see `level::spawn_crescent`).
#[derive(Component)]
pub struct BagPiece;

/// A tank that has just gone over something: how long ago (game seconds),
/// how big a bump (1 for a body, less for a few bags) and which side the
/// tracks rode up on (+1 right, -1 left).
#[derive(Component, Clone, Copy)]
pub struct Jolt {
    pub t: f32,
    pub size: f32,
    pub side: f32,
}

/// Slowed to this fraction of its pace right after the bump...
const JOLT_SLOW: f32 = 0.35;
/// ...picking back up over this long (game seconds; 0.8 s at 1x).
const JOLT_SLOW_TIME: f32 = 0.8 * BASE_SPEED;
/// Aim thrown off: hit chance multiplied by this...
pub const JOLT_AIM: f32 = 0.4;
/// ...for this long.
const JOLT_AIM_TIME: f32 = 0.7 * BASE_SPEED;
/// Bouncing settles within this long.
const JOLT_TIME: f32 = 1.6 * BASE_SPEED;

impl Jolt {
    /// Pace multiplier.
    pub fn slow(&self) -> f32 {
        let k = (self.t / JOLT_SLOW_TIME).clamp(0.0, 1.0);
        let dip = 1.0 - JOLT_SLOW;
        1.0 - dip * self.size.min(1.0) * (1.0 - k * k)
    }

    /// Hit chance multiplier.
    pub fn aim(&self) -> f32 {
        if self.t < JOLT_AIM_TIME * self.size.clamp(0.5, 1.0) { JOLT_AIM } else { 1.0 }
    }

    /// The hull on its springs: (pitch, roll) in radians. The nose kicks up
    /// as the front wheels ride over, drops as they come down, and rings out.
    pub fn sway(&self) -> (f32, f32) {
        let s = self.t / BASE_SPEED;
        let ring = (-s * 4.5).exp() * (s * 15.0).sin();
        (0.07 * self.size * ring, 0.05 * self.size * self.side * ring)
    }
}

/// Is `p` under a tank at `at` facing `forward`, within `half_w` either side
/// of its middle and `half_l` fore and aft?
pub fn under_tracks(at: Vec3, forward: Vec3, p: Vec3, half_w: f32, half_l: f32) -> bool {
    let fwd = Vec2::new(forward.x, forward.z).normalize_or_zero();
    let rel = Vec2::new(p.x - at.x, p.z - at.z);
    let along = rel.dot(fwd);
    let across = rel.perp_dot(fwd);
    along.abs() <= half_l && across.abs() <= half_w && (p.y - at.y).abs() < 1.0
}

/// Riflemen and medics get squashed; gunners and the commander don't.
pub fn crushable(kind: UnitKind) -> bool {
    matches!(kind, UnitKind::Infantry | UnitKind::Medic)
}

/// The tank's footprint for bodies (about its tracks' outer edges)...
const BODY_HALF_W: f32 = 0.85;
const BODY_HALF_L: f32 = 1.2;
/// ...and for bags: just under the hull, so a tank going past a wall doesn't
/// flatten it.
const BAG_HALF_W: f32 = 0.5;
const BAG_HALF_L: f32 = 1.1;

/// Tanks on the move flatten the enemy infantry and the sandbags under
/// them. (In the units' movement chain: after moving, before units push
/// apart.)
#[allow(clippy::type_complexity)]
pub(crate) fn run_over(
    mut commands: Commands,
    time: Res<Time>,
    mut map: ResMut<MapData>,
    sfx: Res<Sfx>,
    fog: Res<Fog>,
    mut dust: ResMut<crate::effects::DustRequests>,
    mut last_sand: Local<HashMap<Entity, f32>>,
    tanks: Query<(Entity, &Unit, &Faction, &Transform, Option<&Jolt>), With<Path>>,
    mut victims: Query<(Entity, &Unit, &Faction, &Transform, &mut Health)>,
    bags: Query<(Entity, &GlobalTransform), With<BagPiece>>,
    mut emplacements: Query<&mut Emplacement>,
) {
    if time.delta_secs() <= 0.0 {
        return;
    }
    let now = time.elapsed_secs();
    for (tank, unit, faction, t, jolt) in &tanks {
        if !unit.kind.is_vehicle() {
            continue;
        }
        let at = t.translation;
        let fwd = t.forward().as_vec3();
        let right = t.right().as_vec3();
        let mut bump: Option<(f32, f32)> = None;
        let hit = |size: f32, p: Vec3, bump: &mut Option<(f32, f32)>| {
            let side = if (p - at).dot(right) >= 0.0 { 1.0 } else { -1.0 };
            if bump.is_none_or(|(s, _)| s < size) {
                *bump = Some((size, side));
            }
        };
        // Soldiers: enemy riflemen and medics, standing or on the move.
        let mut squash = |e: Entity, u: &Unit, f: &Faction, vt: &Transform, hp: &mut Health, bump: &mut Option<(f32, f32)>| {
            if hp.current <= 0.0 || !crushable(u.kind) || !hostile(*faction, *f) {
                return;
            }
            if !under_tracks(at, fwd, vt.translation, BODY_HALF_W, BODY_HALF_L) {
                return;
            }
            hp.current = 0.0;
            commands.entity(e).insert((Crushed, crate::veterancy::LastHitBy(tank)));
            if fog.is_explored(vt.translation) {
                crate::audio::play_squish(&mut commands, &sfx, (e.to_bits() % 97) as f32 / 97.0);
            }
            info!("{faction:?} tank ran over a {f:?} {:?}", u.kind);
            hit(1.0, vt.translation, bump);
        };
        for (e, u, f, vt, mut hp) in &mut victims {
            if e != tank {
                squash(e, u, f, vt, &mut hp, &mut bump);
            }
        }
        // Sandbags: just the bags under the hull.
        let mut flattened = 0;
        let mut where_bags = Vec3::ZERO;
        for (b, g) in &bags {
            let p = g.translation();
            if under_tracks(at, fwd, p, BAG_HALF_W, BAG_HALF_L) {
                commands.entity(b).despawn();
                flattened += 1;
                where_bags += p;
            }
        }
        // And the tiles: no longer in the way, and no longer cover.
        let here = map.tile_of(at);
        for dx in -2..=2 {
            for dz in -2..=2 {
                let tile = here + IVec2::new(dx, dz);
                if !map.is_sandbag(tile) {
                    continue;
                }
                let c = map.tile_center(tile);
                let c = Vec3::new(c.x, at.y, c.z);
                if under_tracks(at, fwd, c, BAG_HALF_W + 0.1, BAG_HALF_L - 0.1) {
                    flatten_tile(&mut map, tile);
                    for mut emp in &mut emplacements {
                        emp.tiles.retain(|t| *t != tile);
                    }
                    flattened += 1;
                    where_bags += c;
                }
            }
        }
        if flattened > 0 {
            let p = where_bags / flattened as f32;
            hit(0.6, p, &mut bump);
            let ground = Vec3::new(p.x, map.height_at(p.x, p.z), p.z);
            dust.0.push((ground, 0.5));
            // One crunch at a time, not one per bag.
            let quiet = last_sand.get(&tank).is_none_or(|&when| now - when > 0.35 * BASE_SPEED);
            if quiet && fog.is_explored(p) {
                crate::audio::play_sand(&mut commands, &sfx, (now * 7.3).fract());
                last_sand.insert(tank, now);
            }
        }
        if let Some((size, side)) = bump {
            // A fresh, bigger bump takes over; a little one doesn't cut a big one short.
            let keep = jolt.is_some_and(|j| j.t < 0.2 * BASE_SPEED && j.size > size);
            if !keep {
                commands.entity(tank).insert(Jolt { t: 0.0, size, side });
            }
        }
    }
    last_sand.retain(|e, _| tanks.contains(*e));
}

/// Sandbags gone from a tile: open ground again.
pub fn flatten_tile(map: &mut MapData, tile: IVec2) {
    if map.sandbags.remove(&tile).is_some() && map.in_bounds(tile) {
        let i = map.idx(tile);
        map.blocked[i] = false;
    }
}

fn settle_jolts(mut commands: Commands, time: Res<Time>, mut tanks: Query<(Entity, &mut Jolt)>) {
    for (e, mut j) in &mut tanks {
        j.t += time.delta_secs();
        if j.t > JOLT_TIME {
            commands.entity(e).remove::<Jolt>();
        }
    }
}

/// A soldier stepping out of a friendly tank's way: don't ask again for a
/// moment (game seconds left).
#[derive(Component)]
pub struct MakingWay(f32);

/// Looking this far ahead of a moving tank (tiles)...
const LOOK_AHEAD: f32 = 3.2;
/// ...for anyone within this far of its line...
const LANE: f32 = 1.5;
/// ...who steps this far off it.
const STEP_ASIDE: f32 = 2.0;

/// Friendly soldiers standing in a tank's way step aside to let it through.
#[allow(clippy::type_complexity)]
fn make_way(
    mut commands: Commands,
    time: Res<Time>,
    map: Res<MapData>,
    tanks: Query<(&Unit, &Faction, &Transform), With<Path>>,
    mut standing: Query<
        (Entity, &Unit, &Faction, &Transform, Option<&mut MakingWay>),
        (Without<Path>, Without<InCover>, Without<Clambering>, Without<Dormant>),
    >,
) {
    let dt = time.delta_secs();
    let movers: Vec<(Faction, Vec3, Vec3, Vec3)> = tanks
        .iter()
        .filter(|(u, _, _)| u.kind.is_vehicle())
        .map(|(_, f, t)| (*f, t.translation, t.forward().as_vec3(), t.right().as_vec3()))
        .collect();
    for (e, unit, faction, t, waiting) in &mut standing {
        if let Some(mut w) = waiting {
            w.0 -= dt;
            if w.0 > 0.0 {
                continue;
            }
            commands.entity(e).remove::<MakingWay>();
        }
        if unit.kind.is_vehicle() {
            continue;
        }
        let p = t.translation;
        for &(f, at, fwd, right) in &movers {
            if f != *faction || (p.y - at.y).abs() > 1.0 {
                continue;
            }
            let rel = Vec2::new(p.x - at.x, p.z - at.z);
            let fwd2 = Vec2::new(fwd.x, fwd.z).normalize_or_zero();
            let right2 = Vec2::new(right.x, right.z).normalize_or_zero();
            let along = rel.dot(fwd2);
            let across = rel.dot(right2);
            if along < -0.6 || along > LOOK_AHEAD || across.abs() > LANE {
                continue;
            }
            // Off to whichever side they're already on (and failing that, the other).
            let first = if across.abs() > 0.05 { across.signum() } else if e.to_bits() % 2 == 0 { 1.0 } else { -1.0 };
            let from = Vec2::new(p.x, p.z);
            let spot = [first, -first].into_iter().find_map(|side| {
                let to = Vec2::new(at.x, at.z) + fwd2 * along.max(0.0) + right2 * side * STEP_ASIDE;
                let tile = map.tile_of(Vec3::new(to.x, 0.0, to.y));
                (map.walkable(tile) && segment_clear(&map, from, to)).then_some(to)
            });
            if let Some(to) = spot {
                let dest = Vec3::new(to.x, map.height_at(to.x, to.y), to.y);
                commands.entity(e).insert((Path(VecDeque::from([dest])), MakingWay(1.2 * BASE_SPEED)));
            }
            break;
        }
    }
}

#[cfg(test)]
mod tests {
    use super::*;

    #[test]
    fn only_what_is_under_the_hull_gets_run_over() {
        let at = Vec3::new(10.0, 0.0, 10.0);
        let fwd = Vec3::NEG_Z;
        assert!(under_tracks(at, fwd, Vec3::new(10.5, 0.0, 9.0), BODY_HALF_W, BODY_HALF_L));
        assert!(!under_tracks(at, fwd, Vec3::new(11.2, 0.0, 10.0), BODY_HALF_W, BODY_HALF_L));
        // Bags beside the tank are left alone.
        assert!(!under_tracks(at, fwd, Vec3::new(10.8, 0.0, 10.0), BAG_HALF_W, BAG_HALF_L));
        // Something up on a ledge isn't under it.
        assert!(!under_tracks(at, fwd, Vec3::new(10.0, 2.0, 10.0), BODY_HALF_W, BODY_HALF_L));
        assert!(crushable(UnitKind::Infantry) && crushable(UnitKind::Medic));
        assert!(!crushable(UnitKind::Gunner) && !crushable(UnitKind::Hero) && !crushable(UnitKind::Tank));
    }

    #[test]
    fn a_jolt_slows_and_spoils_aim_then_wears_off() {
        let fresh = Jolt { t: 0.0, size: 1.0, side: 1.0 };
        assert!(fresh.slow() < 0.5 && fresh.aim() < 1.0);
        let later = Jolt { t: JOLT_TIME, ..fresh };
        assert!((later.slow() - 1.0).abs() < 1e-4 && later.aim() == 1.0);
        let (pitch, roll) = Jolt { t: 0.1 * BASE_SPEED, ..fresh }.sway();
        assert!(pitch > 0.0 && roll > 0.0);
    }

    #[test]
    fn a_flattened_tile_is_open_ground() {
        let mut map = MapData::new(8);
        let tile = IVec2::new(3, 3);
        let i = map.idx(tile);
        map.blocked[i] = true;
        map.sandbags.insert(tile, Vec3::Z);
        flatten_tile(&mut map, tile);
        assert!(map.walkable(tile) && !map.is_sandbag(tile));
    }
}
