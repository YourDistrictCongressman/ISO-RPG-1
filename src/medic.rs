//! Field medics.
//!
//! Every squad has one. A medic carries a rifle (half the rifleman's rate of
//! fire, and a poorer shot) and a medkit: every 5 seconds it can patch up a
//! wounded soldier near it for 30% of their health. Tanks are left to the
//! engineers.
//!
//! What a medic does, most important first:
//! 1. Medkit ready and someone nearby hurt: go to them and heal them.
//! 2. In a fight with a friend close by: keep behind that friend (away from
//!    the enemy), take cover there when it can (cover.rs), and fire back.
//! 3. Otherwise: whatever it was doing (your orders, or the enemy AI).
//!
//! Your own orders come first: a medic walking somewhere you sent it, or
//! with an attack order or a waypoint route, doesn't wander off to help.

use bevy::prelude::*;

use crate::combat::{UnderFire, Weapon, flat_dist};
use crate::cover::{InCover, Maneuver, Prone, SeekingCover};
use crate::fog::Dormant;
use crate::map::MapData;
use crate::morale::{Fleeing, LastThreat};
use crate::selection::PLAYER_FACTION;
use crate::speed::BASE_SPEED;
use crate::state::{AppState, not_paused};
use crate::units::{Faction, Health, Path, Unit, UnitKind, plan_path};

pub struct MedicPlugin;

impl Plugin for MedicPlugin {
    fn build(&self, app: &mut App) {
        app.add_systems(
            Update,
            medic_ai
                .after(crate::enemy::EnemySet)
                .run_if(in_state(AppState::InGame))
                .run_if(not_paused),
        );
    }
}

/// Game seconds between heals (5 real seconds at 1x).
pub const HEAL_COOLDOWN: f32 = 5.0 * BASE_SPEED;
/// Share of the patient's full health each heal gives back.
pub const HEAL_SHARE: f32 = 0.3;
/// How close the medic must be to treat someone, in tiles.
const HEAL_REACH: f32 = 1.1;
/// How far a medic looks for wounded, in tiles.
const HEAL_SEARCH: f32 = 12.0;
/// How far a medic looks for a friend to shelter behind, in tiles.
const SHELTER_SEARCH: f32 = 8.0;
/// How far behind the friend (away from the enemy) the medic keeps.
const BEHIND: f32 = 2.0;

/// The medkit.
#[derive(Component, Default)]
pub struct Medic {
    /// Game seconds until it can heal again.
    pub cooldown: f32,
}

/// What a medic is busy with, overriding its usual behaviour (and the enemy
/// AI) while it lasts.
#[derive(Component, Clone, Copy)]
pub enum MedicTask {
    /// On the way to treat this soldier.
    Heal { patient: Entity, replan: f32 },
    /// Keeping behind a friend in a fight.
    FallBack { replan: f32 },
}

/// How much one heal gives a soldier with this much full health.
pub fn heal_amount(max_hp: f32) -> f32 {
    (max_hp * HEAL_SHARE).round().max(1.0)
}

#[allow(clippy::type_complexity)]
fn medic_ai(
    mut commands: Commands,
    time: Res<Time>,
    map: Res<MapData>,
    mut medics: Query<
        (
            Entity,
            &Faction,
            &Transform,
            &Weapon,
            &mut Medic,
            Option<&mut MedicTask>,
            Has<Path>,
            Has<UnderFire>,
            Option<&LastThreat>,
            (Has<Fleeing>, Has<SeekingCover>, Has<InCover>, Has<crate::enemy::EnemyAi>),
            (
                Has<crate::attack::AttackOrder>,
                Has<crate::trees::TreeOrder>,
                Has<crate::selection::Waypoints>,
                Has<crate::stance::Overwatch>,
            ),
        ),
        Without<Dormant>,
    >,
    mut soldiers: Query<(Entity, &Unit, &Faction, &Transform, &mut Health), Without<Dormant>>,
) {
    let dt = time.delta_secs();
    for (e, faction, t, weapon, mut medic, task, moving, under_fire, threat, flags, orders) in &mut medics {
        let (fleeing, seeking_cover, in_cover, is_ai) = flags;
        let (attack_order, tree_order, waypoints, watching) = orders;
        medic.cooldown = (medic.cooldown - dt).max(0.0);
        let me = t.translation;

        // Running away, or under your direct orders: no medic business.
        let ordered = attack_order || tree_order || waypoints || watching || (moving && task.is_none() && !is_ai);
        if fleeing || ordered {
            if task.is_some() {
                commands.entity(e).remove::<MedicTask>();
            }
            continue;
        }

        // 1. Heal: the worst hurt (by share of health) soldier nearby.
        if medic.cooldown <= 0.0 {
            let current = match task.as_deref() {
                Some(MedicTask::Heal { patient, .. }) => Some(*patient),
                _ => None,
            };
            let patient = soldiers
                .iter()
                .filter(|(pe, u, f, pt, h)| {
                    **f == *faction
                        && !u.kind.is_vehicle()
                        && h.current > 0.0
                        && h.current < h.max
                        && *pe != e
                        && flat_dist(me, pt.translation) <= HEAL_SEARCH
                })
                .map(|(pe, _, _, pt, h)| {
                    // Stick with the patient we're already going to.
                    let share = if Some(pe) == current { -1.0 } else { h.current / h.max };
                    (pe, pt.translation, share, flat_dist(me, pt.translation))
                })
                .min_by(|a, b| a.2.total_cmp(&b.2).then(a.3.total_cmp(&b.3)));
            if let Some((pe, ppos, _, d)) = patient {
                if d <= HEAL_REACH {
                    // Patch them up.
                    if let Ok((_, _, pf, _, mut h)) = soldiers.get_mut(pe) {
                        let amount = heal_amount(h.max).min(h.max - h.current);
                        h.current += amount;
                        medic.cooldown = HEAL_COOLDOWN;
                        if *pf == PLAYER_FACTION {
                            crate::story::say(&mut commands, pe, &format!("+{} HP", amount.round()), 1.8);
                        }
                    }
                    commands.entity(e).remove::<(MedicTask, Path)>();
                    continue;
                }
                // On the way: re-aim at the patient now and then (they move).
                let mut replan = match task.as_deref() {
                    Some(MedicTask::Heal { patient, replan }) if *patient == pe => *replan,
                    _ => 0.0,
                } - dt;
                if replan <= 0.0 || !moving {
                    replan = 0.4;
                    if let Some(path) = plan_path(&map, me, ppos) {
                        commands.entity(e).insert(path);
                    }
                    commands.entity(e).remove::<(SeekingCover, InCover, Prone, Maneuver)>();
                }
                commands.entity(e).insert(MedicTask::Heal { patient: pe, replan });
                continue;
            }
        }
        if matches!(task.as_deref(), Some(MedicTask::Heal { .. })) {
            // Nobody to heal any more.
            commands.entity(e).remove::<(MedicTask, Path)>();
        }

        // 2. In a fight: keep behind the nearest friend.
        let enemy_at = weapon
            .target
            .and_then(|te| soldiers.get(te).ok().map(|(_, _, _, tt, _)| tt.translation))
            .or_else(|| under_fire.then(|| threat.map(|l| l.from)).flatten());
        let Some(enemy_at) = enemy_at else {
            if matches!(task.as_deref(), Some(MedicTask::FallBack { .. })) {
                commands.entity(e).remove::<MedicTask>();
            }
            continue;
        };
        let friend = soldiers
            .iter()
            .filter(|(fe, u, f, ft, _)| {
                *fe != e && **f == *faction && u.kind != UnitKind::Medic && flat_dist(me, ft.translation) <= SHELTER_SEARCH
            })
            .map(|(_, _, _, ft, _)| (ft.translation, flat_dist(me, ft.translation)))
            .min_by(|a, b| a.1.total_cmp(&b.1))
            .map(|(p, _)| p);
        let Some(friend) = friend else {
            if matches!(task.as_deref(), Some(MedicTask::FallBack { .. })) {
                commands.entity(e).remove::<MedicTask>();
            }
            continue;
        };
        let mut replan = match task.as_deref() {
            Some(MedicTask::FallBack { replan }) => *replan,
            _ => 0.0,
        } - dt;
        // Already behind them (or settled into cover)? Then just hold and shoot.
        let behind = flat_dist(me, enemy_at) >= flat_dist(friend, enemy_at) + 1.0 && flat_dist(me, friend) <= BEHIND * 2.0;
        if !behind && !seeking_cover && !in_cover && replan <= 0.0 {
            replan = 1.0;
            let away = Vec3::new(friend.x - enemy_at.x, 0.0, friend.z - enemy_at.z).normalize_or_zero();
            let spot = friend + away * BEHIND;
            if let Some(path) = plan_path(&map, me, spot) {
                commands.entity(e).insert(path);
            }
            commands.entity(e).remove::<Prone>();
        }
        commands.entity(e).insert(MedicTask::FallBack { replan });
    }
}

#[cfg(test)]
mod tests {
    use super::*;

    #[test]
    fn heals_thirty_percent() {
        assert_eq!(heal_amount(10.0), 3.0);
        assert_eq!(heal_amount(50.0), 15.0);
        assert_eq!(heal_amount(1.0), 1.0);
    }

    #[test]
    fn medics_are_slower_shots() {
        assert_eq!(UnitKind::Medic.fire_interval(), UnitKind::Infantry.fire_interval() * 2.0);
        assert!(!UnitKind::Medic.is_vehicle());
    }
}
