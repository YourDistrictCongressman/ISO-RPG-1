//! Enemy soldier AI.
//!
//! Each enemy has a home post and a small patrol loop around it. It walks the
//! loop, stopping at each point to stand and look around for a few seconds.
//!
//! Sight is a cone in front of the soldier (`FOV_DEGREES` wide, `SIGHT_RANGE`
//! deep) plus a small all-round awareness circle. When it sees a player unit
//! it attacks: closes to weapon range, then stands and fires, and warns its
//! nearby comrades. When the target leaves its sight it pursues for
//! `PURSUE_SECONDS`, heading in the direction the target was last seen moving,
//! then gives up and walks back to its post and its patrol.
//! An enemy that is shot turns towards the shooter and goes looking for them.

use std::f32::consts::TAU;

use bevy::prelude::*;

use crate::combat::{Weapon, effective_range, flat_dist, hostile};
use crate::fog::Dormant;
use crate::map::MapData;
use crate::state::{AppState, not_paused};
use crate::units::{Faction, Motion, Path, Unit, plan_path};
use crate::util::{GameRng, Rng};

pub struct EnemyPlugin;

/// The AI decides targets before weapons fire.
#[derive(SystemSet, Debug, Clone, PartialEq, Eq, Hash)]
pub struct EnemySet;

impl Plugin for EnemyPlugin {
    fn build(&self, app: &mut App) {
        app.add_systems(
            Update,
            enemy_ai
                .in_set(EnemySet)
                .run_if(in_state(AppState::InGame))
                .run_if(not_paused),
        );
    }
}

/// Counterattacks: healthy enemies (at least this share of their health)...
const COUNTER_HEALTH: f32 = 0.6;
/// ...that are at least as many as the side running, counted this far
/// round each...
const COUNTER_RADIUS: f32 = 10.0;
/// ...keep after a fleeing target this much further than usual.
const COUNTER_SIGHT: f32 = 1.8;

/// How far enemies see, in tiles.
pub const SIGHT_RANGE: f32 = 7.0;
/// Width of the sight cone.
pub const FOV_DEGREES: f32 = 140.0;
/// They notice anyone this close, whichever way they're facing.
const AWARENESS: f32 = 1.8;
/// (30 real seconds at 1x: the game clock runs at `BASE_SPEED`.)
pub const PURSUE_SECONDS: f32 = 30.0 * crate::speed::BASE_SPEED;
/// Comrades within this many tiles are warned when one spots you.
const SHOUT_RANGE: f32 = 8.0;
const PATROL_POINTS: usize = 3;

#[derive(Clone, Copy, Debug)]
pub enum AiState {
    /// Standing at a patrol point, turning to look in `yaw`'s direction.
    Idle { wait: f32, yaw: f32 },
    Patrol,
    Attack { target: Entity, last_pos: Vec3, last_dir: Vec3 },
    Pursue { left: f32 },
    Return,
}

#[derive(Component)]
pub struct EnemyAi {
    pub home: Vec3,
    patrol: Vec<Vec3>,
    patrol_index: usize,
    pub state: AiState,
    /// Set when shot or warned: a spot to go and check out.
    pub alert: Option<Vec3>,
    /// Countdown until the AI may plan a new route (pathfinding isn't free).
    replan: f32,
}

impl EnemyAi {
    pub fn new(map: &MapData, home: Vec3) -> Self {
        Self {
            home,
            patrol: patrol_loop(map, home),
            patrol_index: 0,
            state: AiState::Idle { wait: 1.0, yaw: f32::NAN },
            alert: None,
            replan: 0.0,
        }
    }
}

/// A few points around the post, on ground at the same level that a soldier
/// can walk to, visited in order.
pub fn patrol_loop(map: &MapData, home: Vec3) -> Vec<Vec3> {
    let mut rng = Rng::new((home.x * 131.0 + home.z * 7919.0) as u64);
    let start = rng.range(0.0, TAU);
    let mut points = vec![home];
    for k in 0..PATROL_POINTS {
        let angle = start + k as f32 * TAU / PATROL_POINTS as f32 + rng.range(-0.4, 0.4);
        // Try a few distances, nearest last, until one is good ground.
        for dist in [4.0, 3.0, 2.0] {
            let p = home + Vec3::new(angle.cos(), 0.0, angle.sin()) * dist;
            let p = map.clamp(p);
            let t = map.tile_of(p);
            if map.walkable(t) && (map.tile_height(t) - home.y).abs() < 0.3 {
                points.push(Vec3::new(p.x, map.tile_height(t), p.z));
                break;
            }
        }
    }
    points
}

/// How far an enemy of this kind sees. Tanks see a little past their long gun.
pub fn sight(kind: crate::units::UnitKind) -> f32 {
    SIGHT_RANGE.max(kind.range() + 1.0)
}

/// Can a soldier at `me`, facing `forward`, see `p`?
pub fn can_see(me: Vec3, forward: Vec3, p: Vec3, range: f32) -> bool {
    let to = Vec3::new(p.x - me.x, 0.0, p.z - me.z);
    let d = to.length();
    if d > range {
        return false;
    }
    if d < AWARENESS {
        return true;
    }
    let f = Vec3::new(forward.x, 0.0, forward.z).normalize_or_zero();
    f.dot(to / d) >= (FOV_DEGREES.to_radians() / 2.0).cos()
}

#[allow(clippy::type_complexity)]
fn enemy_ai(
    mut commands: Commands,
    time: Res<Time>,
    map: Res<MapData>,
    mut rng: ResMut<GameRng>,
    mut enemies: Query<
        (
            Entity,
            &Unit,
            &Faction,
            &mut Transform,
            &mut Weapon,
            &mut EnemyAi,
            Has<Path>,
            Has<crate::cover::Maneuver>,
            &crate::units::Health,
            Has<crate::stance::Overwatch>,
            Has<crate::handheld::HandAction>,
        ),
        (Without<crate::morale::Fleeing>, Without<crate::medic::MedicTask>, Without<crate::outranged::Charging>),
    >,
    targets: Query<(Entity, &Faction, &Transform, &Motion), (With<Unit>, Without<Dormant>, Without<EnemyAi>)>,
    running: Query<(), (With<crate::morale::Fleeing>, With<Unit>)>,
) {
    let dt = time.delta_secs();
    let mut shouts: Vec<(Vec3, Vec3)> = Vec::new();
    // Who's about, for weighing up a chase: (position, faction).
    let enemy_spots: Vec<(Vec3, Faction)> = enemies.iter().map(|q| (q.3.translation, *q.2)).collect();
    let their_spots: Vec<(Vec3, Faction)> = targets.iter().map(|(_, f, t, _)| (t.translation, *f)).collect();

    for (e, unit, faction, mut t, mut weapon, mut ai, moving, seeking, hp, watching, smoking) in &mut enemies {
        let _ = e;
        ai.replan -= dt;
        let me = t.translation;
        let forward = *t.forward();
        // Tanks see a little past their long gun.
        let sight = sight(unit.kind);

        // Nearest hostile unit in sight.
        let seen = targets
            .iter()
            .filter(|(_, f, tt, _)| {
                // From high ground they see (and shoot) further down.
                hostile(*faction, **f)
                    && can_see(me, forward, tt.translation, effective_range(sight, me.y, tt.translation.y))
                    // No seeing through a hillside.
                    && crate::combat::line_of_fire(&map, me + Vec3::Y * 0.6, tt.translation + Vec3::Y * 0.6)
                        != crate::combat::Line::Terrain
            })
            .map(|(te, _, tt, m)| (te, tt.translation, m.velocity, flat_dist(me, tt.translation)))
            .min_by(|a, b| a.3.total_cmp(&b.3));

        // On overwatch (dug in behind sandbags): hold the spot, fire at
        // the nearest enemy in reach, warn the others about anyone seen.
        if watching {
            ai.alert = None;
            if let Some((_, tp, _, _)) = seen {
                shouts.push((me, tp));
            }
            let up = Vec3::Y * 0.6;
            weapon.target = targets
                .iter()
                .filter(|(_, f, tt, _)| {
                    hostile(*faction, **f)
                        && flat_dist(me, tt.translation) <= effective_range(weapon.range, me.y, tt.translation.y)
                        && crate::combat::line_of_fire(&map, me + up, tt.translation + up) != crate::combat::Line::Terrain
                        && (unit.kind.is_vehicle() || !crate::combat::hidden_behind(&map, me, tt.translation))
                })
                .min_by(|a, b| flat_dist(me, a.2.translation).total_cmp(&flat_dist(me, b.2.translation)))
                .map(|(te, ..)| te);
            continue;
        }

        let attacking = matches!(ai.state, AiState::Attack { .. });
        if !attacking {
            if let Some((te, tp, tv, _)) = seen {
                ai.state = AiState::Attack {
                    target: te,
                    last_pos: tp,
                    last_dir: tv.normalize_or_zero(),
                };
                ai.replan = 0.0;
                ai.alert = None;
                shouts.push((me, tp));
            } else if let Some(spot) = ai.alert.take() {
                // Shot at or warned: face that way and go and look.
                crate::combat::turn_towards(&mut t, spot, unit.kind.turn_rate() * dt);
                let dir = Vec3::new(spot.x - me.x, 0.0, spot.z - me.z).normalize_or_zero();
                start_pursuit(&mut commands, &map, e, unit, me, spot, dir, &mut ai);
            }
        }

        match ai.state {
            AiState::Attack { target, mut last_pos, mut last_dir } => {
                // Keep tracking the target while it's in sight (a bit more
                // forgiving than first spotting it).
                // Counterattack: a target running away gets chased much
                // further, as long as we're in good shape and at least as
                // many as them round here.
                let chase = running.contains(target) && hp.current >= hp.max * COUNTER_HEALTH && {
                    let near = |spots: &[(Vec3, Faction)], at: Vec3, side: &dyn Fn(Faction) -> bool| {
                        spots.iter().filter(|(p, f)| side(*f) && flat_dist(*p, at) <= COUNTER_RADIUS).count()
                    };
                    let tp = targets.get(target).map(|q| q.2.translation).unwrap_or(me);
                    let us = near(&enemy_spots, me, &|f| f == *faction);
                    let them = near(&their_spots, tp, &|f| hostile(*faction, f));
                    us >= them
                };
                let keep_up = if chase { COUNTER_SIGHT } else { 1.15 };
                let still = targets
                    .get(target)
                    .ok()
                    .filter(|(_, _, tt, _)| can_see(me, forward, tt.translation, effective_range(sight, me.y, tt.translation.y) * keep_up));
                match still {
                    Some((_, _, tt, m)) => {
                        last_pos = tt.translation;
                        if m.velocity.length() > 0.3 {
                            last_dir = m.velocity.normalize();
                        }
                        ai.state = AiState::Attack { target, last_pos, last_dir };
                        weapon.target = Some(target);
                        let d = flat_dist(me, last_pos);
                        if seeking {
                            // Dashing for cover (cover.rs steers); keep shooting.
                        } else if d <= effective_range(weapon.range, me.y, last_pos.y) * 0.95
                            && (unit.kind.is_vehicle() || !crate::combat::hidden_behind(&map, me, last_pos))
                        {
                            // In range, with a shot: stop and shoot. (Out of
                            // range, or with a rock in the way: close in.)
                            if moving {
                                commands.entity(e).remove::<Path>();
                            }
                            crate::combat::turn_towards(&mut t, last_pos, unit.kind.turn_rate() * dt);
                        } else if ai.replan <= 0.0 {
                            // Close in.
                            ai.replan = 0.5;
                            if let Some(path) = plan_path(&map, me, last_pos) {
                                commands.entity(e).insert(path);
                            }
                        }
                    }
                    None if targets.get(target).is_err() => {
                        // Target is dead: head back to the post (and pick a
                        // new target next frame if anyone else is in sight).
                        weapon.target = None;
                        ai.state = AiState::Return;
                        ai.replan = 0.0;
                    }
                    None => {
                        // Lost them: chase the way they were heading.
                        weapon.target = None;
                        start_pursuit(&mut commands, &map, e, unit, me, last_pos, last_dir, &mut ai);
                    }
                }
            }
            AiState::Pursue { left } => {
                weapon.target = None;
                let left = left - dt;
                ai.state = AiState::Pursue { left };
                if left <= 0.0 {
                    ai.state = AiState::Return;
                    ai.replan = 0.0;
                } else if !moving {
                    // Reached the end of the chase early: stand and scan.
                    let yaw = (time.elapsed_secs() * 0.8 + me.x).sin() * 1.4;
                    let goal = base_yaw(&t) + yaw * dt;
                    turn_towards_yaw(&mut t, goal, 1.0);
                }
            }
            AiState::Return => {
                weapon.target = None;
                if flat_dist(me, ai.home) < 0.6 {
                    let yaw = rng.0.range(0.0, TAU);
                    ai.state = AiState::Idle { wait: rng.0.range(2.0, 4.0), yaw };
                } else if !moving && ai.replan <= 0.0 {
                    ai.replan = 1.0;
                    match plan_path(&map, me, ai.home) {
                        Some(path) => {
                            commands.entity(e).insert(path);
                        }
                        // Can't find a way home: make this the new home.
                        None => ai.home = me,
                    }
                }
            }
            AiState::Idle { wait, yaw } => {
                weapon.target = None;
                // Finishing a smoke before moving on.
                let wait = if smoking { wait.max(0.5) } else { wait - dt };
                if !yaw.is_nan() {
                    turn_towards_yaw(&mut t, yaw, dt * 1.5);
                }
                if wait <= 0.0 {
                    // On to the next patrol point.
                    ai.patrol_index = (ai.patrol_index + 1) % ai.patrol.len().max(1);
                    if let Some(&next) = ai.patrol.get(ai.patrol_index) {
                        if let Some(path) = plan_path(&map, me, next) {
                            commands.entity(e).insert(path);
                        }
                    }
                    ai.state = AiState::Patrol;
                    ai.replan = 0.3;
                } else {
                    ai.state = AiState::Idle { wait, yaw };
                }
            }
            AiState::Patrol => {
                weapon.target = None;
                // `replan` keeps us from mistaking "path not attached yet" for "arrived".
                if !moving && ai.replan <= 0.0 {
                    let yaw = rng.0.range(0.0, TAU);
                    ai.state = AiState::Idle { wait: rng.0.range(2.0, 5.0), yaw };
                }
            }
        }
    }

    // Warn comrades near anyone who spotted a target.
    if !shouts.is_empty() {
        for (_, _, _, t, _, mut ai, _, _, _, _, _) in &mut enemies {
            if matches!(ai.state, AiState::Attack { .. }) {
                continue;
            }
            if let Some((_, spot)) = shouts.iter().find(|(from, _)| flat_dist(*from, t.translation) < SHOUT_RANGE) {
                ai.alert = Some(*spot);
            }
        }
    }
}

#[allow(clippy::too_many_arguments)]
fn start_pursuit(
    commands: &mut Commands,
    map: &MapData,
    e: Entity,
    unit: &Unit,
    me: Vec3,
    last_pos: Vec3,
    dir: Vec3,
    ai: &mut EnemyAi,
) {
    ai.state = AiState::Pursue { left: PURSUE_SECONDS };
    // Head for where they were, then on in the direction they were going,
    // as far as we could get in the pursuit time.
    let far = map.clamp(last_pos + dir * unit.kind.speed() * PURSUE_SECONDS * 0.5);
    let path = plan_path(map, me, far).or_else(|| plan_path(map, me, last_pos));
    match path {
        Some(p) => {
            commands.entity(e).insert(p);
        }
        None => {
            commands.entity(e).remove::<Path>();
        }
    }
}

fn base_yaw(t: &Transform) -> f32 {
    t.rotation.to_euler(EulerRot::YXZ).0
}

/// Rotate around Y towards `yaw`, by at most `max_step` radians.
fn turn_towards_yaw(t: &mut Transform, yaw: f32, max_step: f32) {
    let current = base_yaw(t);
    let mut diff = (yaw - current) % TAU;
    if diff > std::f32::consts::PI {
        diff -= TAU;
    } else if diff < -std::f32::consts::PI {
        diff += TAU;
    }
    let step = diff.clamp(-max_step, max_step);
    t.rotation = Quat::from_rotation_y(current + step);
}

#[cfg(test)]
mod tests {
    use super::*;

    #[test]
    fn sight_cone() {
        let me = Vec3::ZERO;
        let fwd = Vec3::NEG_Z;
        assert!(can_see(me, fwd, Vec3::new(0.0, 0.0, -5.0), SIGHT_RANGE));
        assert!(!can_see(me, fwd, Vec3::new(0.0, 0.0, 5.0), SIGHT_RANGE), "behind");
        assert!(can_see(me, fwd, Vec3::new(0.0, 0.0, 1.0), SIGHT_RANGE), "close behind is noticed");
        assert!(!can_see(me, fwd, Vec3::new(0.0, 0.0, -8.0), SIGHT_RANGE), "too far");
    }
}
