//! How units behave around a fight, beyond just shooting:
//!
//! - **Fleeing.** A unit that drops below 30% health runs away from where it
//!   was last hit from. If it makes it, it holds that spot for 10 seconds
//!   (real time at 1x), then goes back to what it was doing: enemies resume
//!   their AI, your units pick up their last move or attack order. A unit
//!   only flees once until it's healed back above the line. Any order you
//!   give a fleeing unit takes over straight away.
//! - **Hearing the fight.** Shots fired within 80% of a unit's sight range
//!   draw it in: idle units of yours walk over and join in (they stop to
//!   fight as soon as they have a target), and enemies go to investigate.

use bevy::prelude::*;

use crate::attack::AttackOrder;
use crate::combat::{Commotion, Weapon, flat_dist};
use crate::enemy::{AiState, EnemyAi};
use crate::fog::Dormant;
use crate::map::MapData;
use crate::selection::PLAYER_FACTION;
use crate::speed::BASE_SPEED;
use crate::state::{AppState, not_paused};
use crate::trees::TreeOrder;
use crate::units::{Faction, Health, Path, Unit, plan_path};

pub struct MoralePlugin;

impl Plugin for MoralePlugin {
    fn build(&self, app: &mut App) {
        app.add_systems(
            Update,
            (start_fleeing, update_fleeing, respond_to_commotion, update_investigating)
                .chain()
                .run_if(in_state(AppState::InGame))
                .run_if(not_paused),
        );
    }
}

/// Below this share of their health, units run.
pub const FLEE_BELOW: f32 = 0.3;
/// Your units on overwatch only break below this.
pub const OVERRUN_BELOW: f32 = 0.05;
/// How far they try to get from the threat, in tiles.
const FLEE_DISTANCE: f32 = 8.0;
/// Longest they keep running before stopping wherever they are.
const FLEE_RUN_MAX: f32 = 8.0 * BASE_SPEED;
/// How long they hold their new spot (10 real seconds at 1x).
const HOLD_TIME: f32 = 10.0 * BASE_SPEED;
/// Fighting this close (as a share of a unit's sight) draws it in.
pub const HEARING: f32 = 0.8;

/// Where this unit was last hurt from.
#[derive(Component)]
pub struct LastThreat {
    pub from: Vec3,
}

#[derive(Clone, Copy, PartialEq, Debug)]
enum FleePhase {
    Run,
    Hold,
}

/// Running from a fight, then lying low for a bit.
#[derive(Component)]
pub struct Fleeing {
    phase: FleePhase,
    timer: f32,
    /// What a player unit was doing before: where it was going, and what
    /// it had been ordered to attack.
    resume_goal: Option<Vec3>,
    resume_attack: Option<Entity>,
    /// Cover found along the way to fall back to: dig in there.
    cover: Option<(crate::cover::CoverKind, Vec3)>,
}

impl Fleeing {
    /// Still running away (soldiers don't shoot while running).
    pub fn running(&self) -> bool {
        self.phase == FleePhase::Run
    }
}

/// Has fled already; won't again until healed above the line.
#[derive(Component)]
pub struct Shaken;

/// One of your units walking over to a fight it heard.
#[derive(Component)]
pub struct Investigating;

/// A spot about `FLEE_DISTANCE` away from `threat` that can be reached,
/// trying straight away first, then angling off.
pub fn flee_spot(map: &MapData, me: Vec3, threat: Vec3) -> Option<(Vec3, Path)> {
    let away = Vec3::new(me.x - threat.x, 0.0, me.z - threat.z).normalize_or(Vec3::X);
    for angle in [0.0f32, 0.5, -0.5, 1.0, -1.0, 1.6, -1.6, 2.2, -2.2] {
        let dir = Quat::from_rotation_y(angle) * away;
        let mut goal = map.clamp(me + dir * FLEE_DISTANCE);
        goal.y = map.height_at(goal.x, goal.z);
        if !map.walkable(map.tile_of(goal)) {
            continue;
        }
        if let Some(path) = plan_path(map, me, goal) {
            return Some((goal, path));
        }
    }
    None
}

#[allow(clippy::type_complexity)]
fn start_fleeing(
    mut commands: Commands,
    map: Res<MapData>,
    units: Query<
        (
            Entity,
            &Faction,
            &Health,
            &Transform,
            Option<&LastThreat>,
            Option<&Path>,
            Option<&AttackOrder>,
            Has<Shaken>,
            Has<crate::stance::Overwatch>,
        ),
        (With<Unit>, Without<Fleeing>, Without<Dormant>),
    >,
) {
    for (e, faction, hp, t, threat, path, order, shaken, watching) in &units {
        // Your units on overwatch hold the line (that was the order) until
        // they're all but dead; then a last, desperate run.
        let held = watching && *faction == PLAYER_FACTION;
        let line = if held { OVERRUN_BELOW } else { FLEE_BELOW };
        // ("5% or less" for the held line.)
        let low = hp.current > 0.0 && if held { hp.current <= hp.max * line } else { hp.current < hp.max * line };
        if !low {
            if shaken {
                commands.entity(e).remove::<Shaken>();
            }
            continue;
        }
        let (Some(threat), false) = (threat, shaken) else {
            continue;
        };
        let shout = (*faction == PLAYER_FACTION).then_some(if held { "Overrun!" } else { "Falling back!" });
        fall_back(&mut commands, &map, e, t.translation, threat.from, path, order, true, shout);
    }
}

/// Run from `threat` towards cover about `FLEE_DISTANCE` away (or just away,
/// if there's none), hold there for a bit, then carry on with whatever the
/// unit was doing. `shaken` marks a unit that's fled from wounds (it won't
/// again until healed). False if there's nowhere to go.
#[allow(clippy::too_many_arguments)]
pub fn fall_back(
    commands: &mut Commands,
    map: &MapData,
    e: Entity,
    me: Vec3,
    threat: Vec3,
    path: Option<&Path>,
    order: Option<&AttackOrder>,
    shaken: bool,
    shout: Option<&str>,
) -> bool {
    let Some((goal, mut route)) = flee_spot(map, me, threat) else {
        return false;
    };
    // Fall back to cover if there's any round where we're heading (and
    // it's still well away from the enemy).
    let mut cover = None;
    let none = std::collections::HashMap::new();
    if let Some((spot, kind, _)) = crate::cover::find_cover(map, goal, threat, None, 0.0, &none, &|_| None, &[]) {
        let far_enough = flat_dist(spot, threat) >= flat_dist(goal, threat) - 2.5;
        if let Some(path) = plan_path(map, me, spot).filter(|_| far_enough) {
            route = path;
            cover = Some((kind, spot));
        }
    }
    let mut ec = commands.entity(e);
    ec.remove::<(
        AttackOrder,
        TreeOrder,
        Investigating,
        crate::cover::SeekingCover,
        crate::cover::InCover,
        crate::cover::Prone,
        crate::cover::Maneuver,
        crate::stance::Overwatch,
        crate::outranged::Charging,
        crate::outranged::Outranged,
    )>()
    .insert((
        route,
        Fleeing {
            phase: FleePhase::Run,
            timer: 0.0,
            resume_goal: path.and_then(|p| p.0.back().copied()),
            resume_attack: order.map(|o| o.target),
            cover,
        },
    ));
    if shaken {
        ec.insert(Shaken);
    }
    if let Some(line) = shout {
        crate::story::say(commands, e, line, 2.5);
    }
    true
}

#[allow(clippy::type_complexity)]
fn update_fleeing(
    mut commands: Commands,
    time: Res<Time>,
    map: Res<MapData>,
    mut units: Query<
        (Entity, &Unit, &Faction, &mut Transform, &mut Fleeing, &mut Weapon, Option<&LastThreat>, Has<EnemyAi>, Has<Path>),
        With<Unit>,
    >,
    targets: Query<(Entity, &Faction, &Transform), (With<Unit>, Without<Dormant>, Without<Fleeing>)>,
    alive: Query<(), With<Unit>>,
) {
    let dt = time.delta_secs();
    for (e, unit, faction, mut t, mut flee, mut weapon, threat, is_ai, moving) in &mut units {
        flee.timer += dt;
        match flee.phase {
            FleePhase::Run => {
                if !moving || flee.timer > FLEE_RUN_MAX {
                    commands.entity(e).remove::<Path>();
                    flee.phase = FleePhase::Hold;
                    flee.timer = 0.0;
                    // Made it to cover: get down behind it.
                    if let Some((kind, spot)) = flee.cover.filter(|(_, s)| flat_dist(*s, t.translation) < 0.7) {
                        commands.entity(e).insert(crate::cover::InCover::new(kind, spot));
                    }
                }
            }
            FleePhase::Hold => {
                // Dug in, expecting to be followed: enemies pick a target
                // themselves (your units already do, in combat.rs); with
                // nobody in range, face the way the danger came from.
                if is_ai {
                    let me = t.translation;
                    let up = Vec3::Y * 0.6;
                    weapon.target = targets
                        .iter()
                        .filter(|(_, f, _)| crate::combat::hostile(*faction, **f))
                        .map(|(te, _, tt)| (te, tt.translation, flat_dist(me, tt.translation)))
                        .filter(|(_, tp, d)| {
                            *d <= crate::combat::effective_range(weapon.range, me.y, tp.y)
                                && crate::combat::line_of_fire(&map, me + up, *tp + up) != crate::combat::Line::Terrain
                                && (unit.kind.is_vehicle() || !crate::combat::hidden_behind(&map, me, *tp))
                        })
                        .min_by(|a, b| a.2.total_cmp(&b.2))
                        .map(|(te, _, _)| te);
                }
                if weapon.target.is_none() {
                    if let Some(threat) = threat {
                        crate::combat::turn_towards(&mut t, threat.from, unit.kind.turn_rate() * dt);
                    }
                }
                if flee.timer < HOLD_TIME {
                    continue;
                }
                // Back to what it was doing.
                commands.entity(e).remove::<Fleeing>();
                if let Some(target) = flee.resume_attack.filter(|t| alive.contains(*t)) {
                    commands.entity(e).insert(AttackOrder::new(target));
                } else if let Some(goal) = flee.resume_goal {
                    if let Some(path) = plan_path(&map, t.translation, goal) {
                        commands.entity(e).insert(path);
                    }
                }
            }
        }
    }
}

/// Units hear shots fired near them and come to see.
#[allow(clippy::type_complexity)]
fn respond_to_commotion(
    mut commands: Commands,
    map: Res<MapData>,
    mut commotion: ResMut<Commotion>,
    mut listeners: Query<
        (
            Entity,
            &Unit,
            &Faction,
            &Transform,
            &Weapon,
            Option<&mut EnemyAi>,
            Has<Path>,
            Has<AttackOrder>,
            Has<TreeOrder>,
            Has<Investigating>,
        ),
        (Without<Dormant>, Without<Fleeing>, Without<crate::stance::Overwatch>),
    >,
) {
    if commotion.0.is_empty() {
        return;
    }
    let shots = std::mem::take(&mut commotion.0);
    for (e, unit, faction, t, weapon, ai, moving, ordered, chopping, investigating) in &mut listeners {
        if weapon.target.is_some() {
            continue;
        }
        let me = t.translation;
        match ai {
            Some(mut ai) => {
                if matches!(ai.state, AiState::Attack { .. }) || ai.alert.is_some() {
                    continue;
                }
                let reach = crate::enemy::sight(unit.kind) * HEARING;
                if let Some((p, _)) = nearest(&shots, me, reach) {
                    ai.alert = Some(p);
                }
            }
            None => {
                if *faction != PLAYER_FACTION || moving || ordered || chopping || investigating {
                    continue;
                }
                let reach = unit.kind.vision() * HEARING;
                let Some((p, _)) = nearest(&shots, me, reach) else { continue };
                if let Some(path) = plan_path(&map, me, p) {
                    commands.entity(e).insert((path, Investigating));
                }
            }
        }
    }
}

/// Nearest shot within `reach` (but not right on top of the listener, which
/// would be its own).
fn nearest(shots: &[(Vec3, Faction)], me: Vec3, reach: f32) -> Option<(Vec3, f32)> {
    shots
        .iter()
        .map(|(p, _)| (*p, flat_dist(*p, me)))
        .filter(|(_, d)| *d > 0.5 && *d <= reach)
        .min_by(|a, b| a.1.total_cmp(&b.1))
}

/// Units walking to a fight stop and join in once they have someone to shoot.
fn update_investigating(mut commands: Commands, units: Query<(Entity, &Weapon, Has<Path>), (With<Investigating>, With<Unit>)>) {
    for (e, weapon, moving) in &units {
        if weapon.target.is_some() {
            commands.entity(e).remove::<(Path, Investigating)>();
        } else if !moving {
            commands.entity(e).remove::<Investigating>();
        }
    }
}

#[cfg(test)]
mod tests {
    use super::*;

    #[test]
    fn flee_spot_heads_away_from_the_threat() {
        let map = MapData::new(32);
        let me = Vec3::new(16.0, 0.0, 16.0);
        let threat = Vec3::new(12.0, 0.0, 16.0);
        let (goal, _) = flee_spot(&map, me, threat).expect("open ground");
        assert!(goal.x > me.x + 5.0, "should run east, got {goal}");
    }
}
