//! Machine gunners.
//!
//! A gunner has more health than a rifleman and twice the rate of fire, but
//! walks slower, swings round slower, and has to change a 50-round belt
//! (4 seconds at 1x) when it runs dry. Firing on the move it sprays all over
//! the place; standing still it drops to one knee and braces the gun, and
//! once it's set up (under a second) it's as accurate as anyone. Behind cover
//! it stays set up with the gun up and ready, even with nothing to shoot.
//!
//! A gunner carries sandbags (the big pack): B (or the action bar) lays them
//! in a U round him, open behind, and he digs in behind them. One set each:
//! laying them again somewhere else picks up the old ones.

use bevy::prelude::*;

use crate::combat::Weapon;
use crate::cover::{CoverKind, InCover, Shifting};
use crate::crates::ToastRequest;
use crate::map::MapData;
use crate::speed::BASE_SPEED;
use crate::state::{AppState, not_paused};
use crate::units::{Faction, Path, Unit, UnitKind, plan_path};

pub struct GunnerPlugin;

impl Plugin for GunnerPlugin {
    fn build(&self, app: &mut App) {
        app.init_resource::<DeployRequests>().add_systems(
            Update,
            (deploy_where_sent, wait_for_room, deploy_sandbags, set_up_guns).chain().run_if(in_state(AppState::InGame)).run_if(not_paused),
        );
    }
}

/// How far a gunner has set up its gun: 0 (carrying it) .. 1 (kneeling,
/// braced and ready).
#[derive(Component, Default)]
pub struct GunSetup {
    pub amount: f32,
}

/// Getting down and braced takes this long (0.7 s at 1x)...
const SET_UP_TIME: f32 = 0.7 * BASE_SPEED;
/// ...picking the gun up to move off, this long.
const PACK_UP_TIME: f32 = 0.2 * BASE_SPEED;
/// With nothing to shoot and no cover, it stands back up over this long.
const STAND_DOWN_TIME: f32 = 2.0 * BASE_SPEED;
/// Hit chance multiplier firing on the move...
pub const MOVING_ACCURACY: f32 = 0.25;
/// ...and standing but not yet braced (rising to 1 once set up).
const UNBRACED_ACCURACY: f32 = 0.5;
/// Set up this far counts as down on one knee for the animation.
pub const KNEELING: f32 = 0.3;

impl GunSetup {
    /// How well it shoots right now (multiplies the hit chance).
    pub fn accuracy(&self, moving: bool) -> f32 {
        if moving {
            MOVING_ACCURACY
        } else {
            UNBRACED_ACCURACY + (1.0 - UNBRACED_ACCURACY) * self.amount
        }
    }
    pub fn kneeling(&self) -> bool {
        self.amount >= KNEELING
    }
}

/// Gunners asked to lay their sandbags this frame.
#[derive(Resource, Default)]
pub struct DeployRequests(pub Vec<Entity>);

/// A gunner's sandbags, where they're laid.
#[derive(Component)]
pub struct Emplacement {
    root: Entity,
    pub(crate) tiles: Vec<IVec2>,
}

/// The U: bags this far out from the gunner...
const BAG_RADIUS: f32 = 0.95;
/// ...round this far either side of the way he faces (110 degrees: the
/// sides come round level with him, and it's open behind).
const BAG_HALF_ARC: f32 = 1.92;

/// The tiles the bags would cover round `c` facing `face`, each with the
/// way it faces out (averaged along the arc). Not his own tile.
fn bag_tiles(map: &MapData, c: Vec3, face: Vec3) -> Vec<(IVec2, Vec3)> {
    let own = map.tile_of(c);
    let mut out: Vec<(IVec2, Vec3)> = Vec::new();
    for k in 0..=40 {
        let a = (k as f32 / 40.0 - 0.5) * 2.0 * BAG_HALF_ARC;
        let dir = Quat::from_rotation_y(-a) * face;
        let t = map.tile_of(c + dir * BAG_RADIUS);
        if t == own {
            continue;
        }
        match out.iter_mut().find(|(tt, _)| *tt == t) {
            Some((_, n)) => *n += dir,
            None => out.push((t, dir)),
        }
    }
    out.into_iter().map(|(t, n)| (t, n.normalize_or(face))).collect()
}

/// Can the bags go down round tile `own` facing `face`, as far as the
/// ground goes (in bounds, open, level; his old bags don't count)?
fn ground_fits(map: &MapData, own: IVec2, face: Vec3, old: &[IVec2]) -> bool {
    if !map.walkable(own) && !old.contains(&own) {
        return false;
    }
    let c = map.tile_center(own);
    bag_tiles(map, c, face).iter().all(|(tile, _)| {
        map.in_bounds(*tile) && (map.walkable(*tile) || old.contains(tile)) && (map.tile_height(*tile) - c.y).abs() < 0.01
    })
}

/// No room where he is: the nearest tile next to him where the bags fit
/// facing the same way (straight neighbours first).
fn nearby_spot(map: &MapData, own: IVec2, face: Vec3, old: &[IVec2]) -> Option<IVec2> {
    let mut around: Vec<IVec2> = (-1..=1).flat_map(|dz| (-1..=1).map(move |dx| IVec2::new(dx, dz))).filter(|d| *d != IVec2::ZERO).collect();
    // Straight neighbours first, then the one most ahead of him.
    around.sort_by(|a, b| {
        let ka = (a.x.abs() + a.y.abs(), -(a.x as f32 * face.x + a.y as f32 * face.z));
        let kb = (b.x.abs() + b.y.abs(), -(b.x as f32 * face.x + b.y as f32 * face.z));
        ka.0.cmp(&kb.0).then(ka.1.total_cmp(&kb.1))
    });
    around.into_iter().map(|d| own + d).find(|t| map.in_bounds(*t) && ground_fits(map, *t, face, old))
}

/// Walking one tile over to lay his bags there, facing this way.
#[derive(Component)]
pub struct DeployAt {
    tile: IVec2,
    face: Vec3,
}

/// Waiting (game seconds left) for friends to step out of the way of his bags.
#[derive(Component)]
pub struct AwaitingRoom {
    left: f32,
}

/// Give friends this long to get out of the way before giving up.
const ROOM_WAIT: f32 = 3.0 * BASE_SPEED;

/// Arrived at the tile he was sent to: face the way he meant to, and lay them.
fn deploy_where_sent(
    mut commands: Commands,
    map: Res<MapData>,
    mut requests: ResMut<DeployRequests>,
    mut gunners: Query<(Entity, &mut Transform, &DeployAt), Without<Path>>,
) {
    for (e, mut t, at) in &mut gunners {
        commands.entity(e).remove::<DeployAt>();
        // Ordered somewhere else meanwhile: forget it.
        if map.tile_of(t.translation) != at.tile {
            continue;
        }
        t.rotation = Quat::from_rotation_y((-at.face.x).atan2(-at.face.z));
        requests.0.push(e);
    }
}

/// Keep trying while friends clear the tiles; give up after a while (or if
/// he's ordered off).
fn wait_for_room(
    mut commands: Commands,
    time: Res<Time>,
    mut requests: ResMut<DeployRequests>,
    mut toast: ResMut<ToastRequest>,
    mut gunners: Query<(Entity, &mut AwaitingRoom, Has<Path>)>,
) {
    for (e, mut wait, walking) in &mut gunners {
        wait.left -= time.delta_secs();
        if walking {
            commands.entity(e).remove::<AwaitingRoom>();
        } else if wait.left <= 0.0 {
            commands.entity(e).remove::<AwaitingRoom>();
            toast.0 = Some("No room for sandbags here".into());
        } else if !requests.0.contains(&e) {
            requests.0.push(e);
        }
    }
}

/// Somewhere for a friend standing where the bags go to step to: the
/// nearest open tile that's clear of the bags, the gunner and everyone else.
fn step_aside(map: &MapData, from: IVec2, keep_clear: &[IVec2], taken: &[IVec2]) -> Option<IVec2> {
    let mut best: Option<(i32, IVec2)> = None;
    for dz in -3..=3 {
        for dx in -3..=3 {
            let t = from + IVec2::new(dx, dz);
            if !map.walkable(t) || keep_clear.contains(&t) || taken.contains(&t) {
                continue;
            }
            let d = dx * dx + dz * dz;
            if best.is_none_or(|(bd, _)| d < bd) {
                best = Some((d, t));
            }
        }
    }
    best.map(|(_, t)| t)
}

#[allow(clippy::too_many_arguments)]
fn deploy_sandbags(
    mut commands: Commands,
    mut meshes: ResMut<Assets<Mesh>>,
    mut materials: ResMut<Assets<StandardMaterial>>,
    mut map: ResMut<MapData>,
    mut requests: ResMut<DeployRequests>,
    mut toast: ResMut<ToastRequest>,
    mut dust: ResMut<crate::effects::DustRequests>,
    mut units: Query<(Entity, &Unit, &mut Transform, Option<&Emplacement>, &Faction, Has<Path>)>,
    waiting: Query<(), With<AwaitingRoom>>,
) {
    let mut requests_now = std::mem::take(&mut requests.0);
    requests_now.dedup();
    for gunner in requests_now {
        let others: Vec<(Entity, IVec2, Faction, bool)> =
            units.iter().map(|(e, _, t, _, f, moving)| (e, map.tile_of(t.translation), *f, moving)).collect();
        let Ok((_, unit, mut t, old, faction, _)) = units.get_mut(gunner) else { continue };
        if unit.kind != UnitKind::Gunner {
            continue;
        }
        let faction = *faction;
        // Down in the middle of his tile, facing the way he was.
        let own = map.tile_of(t.translation);
        let c = map.tile_center(own);
        let face = t.forward().with_y(0.0).normalize_or(Vec3::NEG_Z);
        let tiles = bag_tiles(&map, c, face);
        let old_tiles: Vec<IVec2> = old.map_or(Vec::new(), |o| o.tiles.clone());
        if !ground_fits(&map, own, face, &old_tiles) {
            // Something in the way: one tile over, facing the same way?
            match nearby_spot(&map, own, face, &old_tiles).and_then(|spot| plan_path(&map, c, map.tile_center(spot)).map(|p| (spot, p))) {
                Some((spot, path)) => {
                    toast.0 = Some("Can't set up here: moving over a tile".into());
                    commands.entity(gunner).insert((path, DeployAt { tile: spot, face }));
                }
                None => toast.0 = Some("No room for sandbags here".into()),
            }
            continue;
        }
        // Anyone standing where the bags go? Friends step aside (then he
        // lays them); an enemy there means no.
        let in_way: Vec<(Entity, IVec2, Faction, bool)> =
            others.iter().filter(|(e, ot, _, _)| *e != gunner && tiles.iter().any(|(tile, _)| tile == ot)).copied().collect();
        if !in_way.is_empty() {
            if in_way.iter().any(|(_, _, f, _)| crate::combat::hostile(faction, *f)) {
                toast.0 = Some("No room for sandbags here".into());
                commands.entity(gunner).remove::<AwaitingRoom>();
                continue;
            }
            let mut keep_clear: Vec<IVec2> = tiles.iter().map(|(tile, _)| *tile).collect();
            keep_clear.push(own);
            let mut taken: Vec<IVec2> = others.iter().filter(|(e, _, _, _)| *e != gunner).map(|(_, ot, _, _)| *ot).collect();
            for (e, ot, _, moving) in in_way {
                if moving {
                    continue;
                }
                if let Some(spot) = step_aside(&map, ot, &keep_clear, &taken)
                    && let Some(path) = plan_path(&map, map.tile_center(ot), map.tile_center(spot))
                {
                    taken.push(spot);
                    // (Out of any cover he was holding there, or he'd go back.)
                    commands.entity(e).remove::<InCover>().insert(path);
                }
            }
            if waiting.get(gunner).is_err() {
                commands.entity(gunner).insert(AwaitingRoom { left: ROOM_WAIT });
            }
            continue;
        }
        commands.entity(gunner).remove::<AwaitingRoom>();
        // Pick up the old ones.
        if let Some(old) = old {
            for tile in &old.tiles {
                let i = map.idx(*tile);
                map.blocked[i] = false;
                map.sandbags.remove(tile);
            }
            commands.entity(old.root).despawn();
        }
        for (tile, normal) in &tiles {
            let i = map.idx(*tile);
            map.blocked[i] = true;
            map.sandbags.insert(*tile, *normal);
        }
        let root = crate::level::spawn_crescent(&mut commands, &mut meshes, &mut materials, &map, c, face, BAG_RADIUS, BAG_HALF_ARC);
        commands.entity(root).insert(Visibility::Inherited);
        t.translation = c;
        let front = map.tile_of(c + face * BAG_RADIUS);
        // Dug in behind them, and straight onto overwatch.
        commands.entity(gunner).remove::<Path>().insert((
            crate::stance::Overwatch,
            InCover::holding(CoverKind::Sandbag(front), c, face),
            Emplacement { root, tiles: tiles.iter().map(|(tile, _)| *tile).collect() },
        ));
        dust.0.push((c + face * BAG_RADIUS, 0.6));
        crate::story::say(&mut commands, gunner, "Overwatch!", 1.6);
    }
}

fn set_up_guns(
    time: Res<Time>,
    mut gunners: Query<(&mut GunSetup, &Weapon, Has<Path>, Has<InCover>, Has<Shifting>, Has<crate::stance::Overwatch>)>,
) {
    let dt = time.delta_secs();
    for (mut setup, weapon, walking, in_cover, shifting, watching) in &mut gunners {
        let step = if walking || shifting {
            -dt / PACK_UP_TIME
        } else if weapon.target.is_some() || in_cover || watching {
            dt / SET_UP_TIME
        } else {
            -dt / STAND_DOWN_TIME
        };
        let amount = (setup.amount + step).clamp(0.0, 1.0);
        if amount != setup.amount {
            setup.amount = amount;
        }
    }
}

#[cfg(test)]
mod tests {
    use super::*;
    use crate::units::UnitKind;

    #[test]
    fn gunner_trades_mobility_for_firepower() {
        let (g, r) = (UnitKind::Gunner, UnitKind::Infantry);
        assert!(g.max_hp() > r.max_hp());
        assert!(g.speed() < r.speed());
        assert!(g.fire_interval() < r.fire_interval());
        assert_eq!(g.magazine(), Some(50));
        assert!(g.reload_time() > r.reload_time() * 4.0);
        assert!(g.is_rifleman() && !g.is_vehicle());
    }

    #[test]
    fn sandbags_make_a_u_open_behind() {
        let map = MapData::new(10);
        let c = map.tile_center(IVec2::new(5, 5));
        let tiles: Vec<IVec2> = bag_tiles(&map, c, Vec3::NEG_Z).into_iter().map(|(t, _)| t).collect();
        // Front three and both sides; nothing behind (+Z).
        for t in [IVec2::new(4, 4), IVec2::new(5, 4), IVec2::new(6, 4), IVec2::new(4, 5), IVec2::new(6, 5)] {
            assert!(tiles.contains(&t), "{t} missing from {tiles:?}");
        }
        assert!(tiles.iter().all(|t| t.y <= 5), "{tiles:?}");
        assert_eq!(tiles.len(), 5);
    }

    #[test]
    fn gunner_only_shoots_straight_once_set_up() {
        let mut s = GunSetup::default();
        assert_eq!(s.accuracy(true), MOVING_ACCURACY);
        assert!(s.accuracy(false) < 1.0);
        s.amount = 1.0;
        assert_eq!(s.accuracy(false), 1.0);
        assert_eq!(s.accuracy(true), MOVING_ACCURACY);
    }
}

#[cfg(test)]
mod pathing {
    use super::*;
    use crate::units::plan_path;

    /// Walk a unit at `speed` towards `goal`, replanning every half second
    /// the way orders do (`goal_of` picks the goal from where it is now).
    /// Returns how long it took to get within `reach`, or None.
    fn walk(map: &MapData, mut pos: Vec3, target: Vec3, reach: f32, speed: f32, goal_of: impl Fn(Vec3) -> Vec3) -> Option<f32> {
        let mut path: Option<std::collections::VecDeque<Vec3>> = None;
        let mut replan = 0.0f32;
        let dt = 1.0 / 60.0;
        for frame in 0..(60 * 30) {
            if Vec2::new(pos.x - target.x, pos.z - target.z).length() <= reach {
                return Some(frame as f32 * dt);
            }
            replan -= dt;
            if replan <= 0.0 {
                replan = 0.5;
                path = plan_path(map, pos, goal_of(pos)).map(|p| p.0);
            }
            let mut budget = speed * dt;
            while let Some(p) = path.as_mut() {
                let Some(&next) = p.front() else { break };
                let to = Vec3::new(next.x - pos.x, 0.0, next.z - pos.z);
                let dist = to.length();
                if dist <= budget {
                    pos.x = next.x;
                    pos.z = next.z;
                    budget -= dist;
                    p.pop_front();
                } else {
                    pos += to / dist * budget;
                    break;
                }
            }
        }
        None
    }

    /// A gunner dug in behind his U of sandbags, told to shoot a tree out of
    /// range in any direction, walks out the open back and round, without
    /// rocking back and forth in the U. (He used to: every replan sent him
    /// back to the middle of his tile.)
    #[test]
    fn blocked_in_front_he_sets_up_one_tile_over_facing_the_same_way() {
        let mut map = MapData::new(20);
        let own = IVec2::new(10, 10);
        // A tree right in front of him (north).
        let tree = IVec2::new(10, 9);
        let i = map.idx(tree);
        map.blocked[i] = true;
        assert!(!ground_fits(&map, own, Vec3::NEG_Z, &[]));
        let spot = nearby_spot(&map, own, Vec3::NEG_Z, &[]).expect("a tile over should do");
        assert!((spot - own).abs().max_element() == 1, "{spot} isn't next to him");
        assert!(ground_fits(&map, spot, Vec3::NEG_Z, &[]));
        assert!(!bag_tiles(&map, map.tile_center(spot), Vec3::NEG_Z).iter().any(|(t, _)| *t == tree));
        // Hemmed in all round: nowhere.
        let mut boxed = MapData::new(20);
        for dz in -2..=2 {
            for dx in -2..=2 {
                if dx != 0 || dz != 0 {
                    let i = boxed.idx(own + IVec2::new(dx, dz));
                    boxed.blocked[i] = true;
                }
            }
        }
        assert!(nearby_spot(&boxed, own, Vec3::NEG_Z, &[]).is_none());
    }

    #[test]
    fn friends_in_the_way_step_clear_of_the_bags() {
        let map = MapData::new(20);
        let own = IVec2::new(10, 10);
        let bags: Vec<IVec2> = bag_tiles(&map, map.tile_center(own), Vec3::NEG_Z).iter().map(|(t, _)| *t).collect();
        let mut keep_clear = bags.clone();
        keep_clear.push(own);
        let mut taken = Vec::new();
        for &friend in &bags {
            let spot = step_aside(&map, friend, &keep_clear, &taken).expect("somewhere to go");
            assert!(!keep_clear.contains(&spot) && !taken.contains(&spot));
            assert!((spot - friend).abs().max_element() <= 2);
            taken.push(spot);
        }
    }

    #[test]
    fn a_dug_in_gunner_walks_out_of_his_sandbags() {
        let mut map = MapData::new(40);
        let c = map.tile_center(IVec2::new(20, 20));
        for (t, n) in bag_tiles(&map, c, Vec3::NEG_Z) {
            let i = map.idx(t);
            map.blocked[i] = true;
            map.sandbags.insert(t, n);
        }
        let range = UnitKind::Gunner.range() * 0.9;
        for k in 0..16 {
            let a = k as f32 / 16.0 * std::f32::consts::TAU;
            let tree = c + Vec3::new(a.sin(), 0.0, -a.cos()) * 10.0;
            let took = walk(&map, c, tree, range, UnitKind::Gunner.speed(), |pos| {
                let side = (pos - tree).with_y(0.0).normalize_or(Vec3::X);
                tree + side * 1.2
            });
            assert!(took.is_some_and(|s| s < 8.0), "tree at {a:.2} rad: {took:?}");
        }
    }
}
