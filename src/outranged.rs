//! Outranged: being shot at by someone you can't shoot back at.
//!
//! Soldiers don't just stand there and die. When a unit takes fire, or sees
//! a comrade right next to it get hit, from an enemy beyond its own reach,
//! it waits a moment (about 2.5 s at 1x, half that when the man beside it
//! was killed) and then does something about it, together with the other
//! outranged units round it:
//!
//! - **Charge!** if the gap is short enough and they feel up to it. How
//!   confident a unit feels comes from how many friends are close by and how
//!   healthy they are, against how strong the enemy is round the shooter. The
//!   healthiest go first; each one charging (veterans and elites count for
//!   more) makes the rest more likely to follow. A unit's own health matters
//!   most: under 10% it never charges, at 10-40% it's half as likely.
//! - **Fall back** otherwise, to cover out of the enemy's reach (even at full
//!   health), using the same retreat as wounded units.
//!
//! Your orders win: units with a move, attack, overwatch or other order of
//! yours carry on. Both sides do this.

use std::collections::HashSet;

use bevy::prelude::*;

use crate::attack::AttackOrder;
use crate::combat::{Weapon, effective_range, flat_dist, hostile};
use crate::enemy::{AiState, EnemyAi};
use crate::fog::{Dormant, Fog};
use crate::map::MapData;
use crate::models::Dying;
use crate::morale::{Fleeing, Investigating};
use crate::selection::{PLAYER_FACTION, Waypoints};
use crate::speed::BASE_SPEED;
use crate::state::{AppState, not_paused};
use crate::units::{Faction, Health, Path, Unit, UnitKind, plan_path};
use crate::util::GameRng;
use crate::veterancy::Veterancy;

pub struct OutrangedPlugin;

impl Plugin for OutrangedPlugin {
    fn build(&self, app: &mut App) {
        app.init_resource::<Hits>().add_systems(
            Update,
            (notice_outranged, react_to_outranged, update_charging)
                .chain()
                .run_if(in_state(AppState::InGame))
                .run_if(not_paused),
        );
    }
}

/// Time to take it in before reacting...
const REACT_DELAY: f32 = 2.5 * BASE_SPEED;
/// ...less when the man next to you just went down.
const PANIC_DELAY: f32 = 1.2 * BASE_SPEED;
/// A squadmate hit this close is "right next to you".
const NEIGHBOUR: f32 = 2.5;
/// Outranged units this close decide together.
const SQUAD_LINK: f32 = 3.0;
/// Friends (round the unit) and enemies (round the shooter) counted this far.
const CONFIDENCE_RADIUS: f32 = 6.0;
/// No charging across more open ground than this (beyond your own reach).
const CHARGE_GAP: f32 = 5.0;
/// Confidence at which a charge is a coin flip, and the spread round it.
const CHARGE_EVEN: f32 = 1.2;
const CHARGE_SPREAD: f32 = 0.5;
/// How much each comrade already charging adds to the odds.
const FOLLOW_BONUS: f32 = 0.08;
/// Never charge under this share of health; half as likely under the next.
const NEVER_BELOW: f32 = 0.1;
const HESITANT_BELOW: f32 = 0.4;
/// Give up a charge that hasn't got there in this long.
const CHARGE_TIME: f32 = 10.0 * BASE_SPEED;

/// Someone was hurt this frame (pushed by combat.rs).
pub struct Hit {
    pub victim: Entity,
    pub at: Vec3,
    pub faction: Faction,
    pub shooter: Entity,
    pub killed: bool,
}

#[derive(Resource, Default)]
pub struct Hits(pub Vec<Hit>);

/// Being hit by `threat`, which is out of reach: deciding what to do.
#[derive(Component)]
pub struct Outranged {
    threat: Entity,
    wait: f32,
    /// An enemy on overwatch whose neighbour was just killed by it: reacts
    /// even if it has someone else to shoot.
    forced: bool,
}

/// Running at an enemy to get it within reach.
#[derive(Component)]
pub struct Charging {
    threat: Entity,
    left: f32,
    replan: f32,
}

/// How much a unit counts in a fight.
fn weight(kind: UnitKind) -> f32 {
    match kind {
        UnitKind::Infantry => 1.0,
        UnitKind::Medic => 0.7,
        UnitKind::Gunner => 1.5,
        UnitKind::Hero => 2.0,
        UnitKind::Tank => 4.0,
    }
}

/// Veterans and elites are worth more, and their example counts for more.
fn rank_factor(rank: u8) -> f32 {
    1.0 + 0.25 * rank as f32
}

/// Chance that one unit joins the charge: from how confident the group is,
/// how many (and how seasoned) are already charging, and above all its own
/// health.
pub fn charge_chance(confidence: f32, already_charging: f32, health: f32) -> f32 {
    if health < NEVER_BELOW {
        return 0.0;
    }
    let base = 0.5 + (confidence - CHARGE_EVEN) / (2.0 * CHARGE_SPREAD);
    let p = (base + FOLLOW_BONUS * already_charging).clamp(0.0, 1.0);
    if health < HESITANT_BELOW { p * 0.5 } else { p }
}

type Ordered = Or<(
    With<AttackOrder>,
    With<Waypoints>,
    With<crate::trees::TreeOrder>,
    With<crate::medic::MedicTask>,
    With<crate::stance::Overwatch>,
)>;

/// Is this unit following an order of the player's (so leave it be)?
fn under_orders(
    faction: Faction,
    e: Entity,
    moving: bool,
    ordered: &Query<(), Ordered>,
    self_directed: &Query<(), Or<(With<crate::cover::SeekingCover>, With<Investigating>)>>,
) -> bool {
    if faction != PLAYER_FACTION {
        // Enemies run themselves (a medic at work is checked separately).
        return false;
    }
    ordered.contains(e) || (moving && !self_directed.contains(e))
}

/// Being hit, or seeing the man next to you hit, by someone out of reach.
#[allow(clippy::type_complexity, clippy::too_many_arguments)]
pub(crate) fn notice_outranged(
    mut commands: Commands,
    mut hits: ResMut<Hits>,
    mut rng: ResMut<GameRng>,
    units: Query<
        (Entity, &Faction, &Transform, &Weapon, &Health, Option<&Outranged>, Has<Path>, Has<crate::stance::Overwatch>),
        (With<Unit>, Without<Dormant>, Without<Fleeing>, Without<Charging>, Without<Dying>),
    >,
    shooters: Query<&Transform, (With<Unit>, Without<Dying>)>,
    ordered: Query<(), Ordered>,
    self_directed: Query<(), Or<(With<crate::cover::SeekingCover>, With<Investigating>)>>,
    busy_medics: Query<(), With<crate::medic::MedicTask>>,
) {
    if hits.0.is_empty() {
        return;
    }
    let hits = std::mem::take(&mut hits.0);
    let mut noticed: std::collections::HashMap<Entity, (Entity, f32, bool)> = Default::default();
    for hit in &hits {
        let Ok(st) = shooters.get(hit.shooter) else { continue };
        let from = st.translation;
        for (e, faction, t, weapon, hp, _, moving, watching) in &units {
            if *faction != hit.faction || hp.current <= 0.0 {
                continue;
            }
            let me = t.translation;
            let mine = e == hit.victim;
            if (mine && hit.killed) || (!mine && flat_dist(me, hit.at) > NEIGHBOUR) {
                continue;
            }
            // Can reach the shooter: fine.
            if flat_dist(me, from) <= effective_range(weapon.range, me.y, from.y) {
                continue;
            }
            // Enemies dug in on overwatch hold their ground while they've
            // someone to shoot, until the man beside them is blown away by
            // something they can't answer. (Yours hold regardless: your order.)
            let forced = watching && *faction != PLAYER_FACTION && hit.killed && !mine;
            if weapon.target.is_some() && !forced {
                continue;
            }
            if under_orders(*faction, e, moving, &ordered, &self_directed) || busy_medics.contains(e) {
                continue;
            }
            let wait = if hit.killed && !mine { PANIC_DELAY } else { REACT_DELAY } + rng.0.range(0.0, 0.5 * BASE_SPEED);
            let entry = noticed.entry(e).or_insert((hit.shooter, wait, forced));
            if wait < entry.1 {
                *entry = (hit.shooter, wait, forced || entry.2);
            }
            entry.2 |= forced;
        }
    }
    for (e, (threat, wait, forced)) in noticed {
        let Ok((_, _, _, _, _, existing, _, _)) = units.get(e) else { continue };
        // Already counting down: a fresh scare can only hurry it.
        let wait = existing.map_or(wait, |o| o.wait.min(wait));
        let threat = existing.map_or(threat, |o| if o.wait <= wait { o.threat } else { threat });
        let forced = forced || existing.is_some_and(|o| o.forced);
        commands.entity(e).insert(Outranged { threat, wait, forced });
    }
}

/// The wait is over: charge or fall back, as a group.
#[allow(clippy::type_complexity, clippy::too_many_arguments)]
fn react_to_outranged(
    mut commands: Commands,
    time: Res<Time>,
    map: Res<MapData>,
    fog: Res<Fog>,
    mut rng: ResMut<GameRng>,
    mut units: Query<
        (Entity, &Faction, &Transform, &mut Weapon, &mut Outranged, Option<&Path>, Option<&AttackOrder>),
        (Without<Fleeing>, Without<Charging>, Without<Dormant>),
    >,
    everyone: Query<
        (&Unit, &Faction, &Transform, &Health, Option<&Veterancy>, Has<Fleeing>),
        (Without<Dormant>, Without<Dying>),
    >,
) {
    let dt = time.delta_secs();
    let mut ready: Vec<Entity> = Vec::new();
    for (e, _, t, weapon, mut out, _, _) in &mut units {
        let Ok((_, _, tt, ..)) = everyone.get(out.threat) else {
            commands.entity(e).remove::<Outranged>();
            continue;
        };
        let me = t.translation;
        let tp = tt.translation;
        // Found someone to shoot, or the threat came within reach: over.
        if (weapon.target.is_some() && !out.forced) || flat_dist(me, tp) <= effective_range(weapon.range, me.y, tp.y) {
            commands.entity(e).remove::<Outranged>();
            continue;
        }
        out.wait -= dt;
        if out.wait <= 0.0 {
            ready.push(e);
        }
    }

    let mut decided: HashSet<Entity> = HashSet::new();
    for leader in ready {
        if decided.contains(&leader) {
            continue;
        }
        let Ok((_, faction, lt, _, out, ..)) = units.get(leader) else { continue };
        let (faction, at, threat) = (*faction, lt.translation, out.threat);
        let Ok((_, _, tt, ..)) = everyone.get(threat) else { continue };
        let tp = tt.translation;

        // The group: outranged friends right round the one deciding.
        let mut group: Vec<(Entity, Vec3, f32, f32, u8)> = units
            .iter()
            .filter(|(e, f, t, ..)| **f == faction && !decided.contains(e) && flat_dist(t.translation, at) <= SQUAD_LINK)
            .filter_map(|(e, _, t, w, ..)| {
                let (_, _, _, hp, vet, _) = everyone.get(e).ok()?;
                let gap = flat_dist(t.translation, tp) - effective_range(w.range, t.translation.y, tp.y);
                Some((e, t.translation, hp.current / hp.max, gap, vet.map_or(0, |v| v.rank)))
            })
            .collect();
        // Healthiest lead the way.
        group.sort_by(|a, b| b.2.total_cmp(&a.2));

        // Confidence: our strength here (by health and rank) against theirs.
        let ours: f32 = everyone
            .iter()
            .filter(|(_, f, t, _, _, fleeing)| **f == faction && !fleeing && flat_dist(t.translation, at) <= CONFIDENCE_RADIUS)
            .map(|(u, _, _, hp, vet, _)| weight(u.kind) * (hp.current / hp.max) * rank_factor(vet.map_or(0, |v| v.rank)))
            .sum();
        let theirs: f32 = everyone
            .iter()
            .filter(|(_, f, t, ..)| hostile(faction, **f) && flat_dist(t.translation, tp) <= CONFIDENCE_RADIUS)
            .map(|(u, _, _, hp, vet, _)| weight(u.kind) * (0.3 + 0.7 * hp.current / hp.max) * rank_factor(vet.map_or(0, |v| v.rank)))
            .sum::<f32>()
            .max(0.5);
        let confidence = ours / theirs;

        let mut charging = 0.0;
        let mut shouted = false;
        let mut fell_back_shout = false;
        for (e, me, health, gap, rank) in group {
            decided.insert(e);
            let Ok((_, _, t, mut weapon, _, path, order)) = units.get_mut(e) else { continue };
            commands.entity(e).remove::<Outranged>();
            let charge = gap <= CHARGE_GAP && rng.0.chance(charge_chance(confidence, charging, health));
            if charge {
                charging += rank_factor(rank);
                weapon.target = None;
                commands
                    .entity(e)
                    .remove::<(
                        crate::cover::InCover,
                        crate::cover::Prone,
                        crate::cover::SeekingCover,
                        crate::cover::Maneuver,
                        crate::stance::Overwatch,
                        Investigating,
                    )>()
                    .insert(Charging { threat, left: CHARGE_TIME, replan: 0.0 });
                if let Some(route) = plan_path(&map, me, tp) {
                    commands.entity(e).insert(route);
                }
                if !shouted && (faction == PLAYER_FACTION || fog.sees(me)) {
                    shouted = true;
                    crate::story::say(&mut commands, e, "Charge!", 2.0);
                }
            } else {
                let shout = !fell_back_shout && faction == PLAYER_FACTION;
                let line = shout.then_some("Falling back!");
                if crate::morale::fall_back(&mut commands, &map, e, t.translation, tp, path, order, false, line) {
                    fell_back_shout |= shout;
                }
            }
        }
    }
}

/// Charging: keep running at the enemy until it's within reach.
#[allow(clippy::type_complexity)]
fn update_charging(
    mut commands: Commands,
    time: Res<Time>,
    map: Res<MapData>,
    mut units: Query<
        (Entity, &Faction, &Transform, &Weapon, &mut Charging, Option<&mut EnemyAi>, Has<Path>),
        Without<Fleeing>,
    >,
    targets: Query<&Transform, (With<Unit>, Without<Dying>)>,
) {
    let dt = time.delta_secs();
    for (e, faction, t, weapon, mut charge, ai, moving) in &mut units {
        charge.left -= dt;
        charge.replan -= dt;
        let me = t.translation;
        let Ok(tt) = targets.get(charge.threat) else {
            commands.entity(e).remove::<(Charging, Path)>();
            continue;
        };
        let tp = tt.translation;
        let arrived = flat_dist(me, tp) <= effective_range(weapon.range, me.y, tp.y) * 0.9;
        // Your units stop as soon as they've anyone to shoot.
        let engaged = *faction == PLAYER_FACTION && weapon.target.is_some();
        if arrived || engaged || charge.left <= 0.0 {
            commands.entity(e).remove::<(Charging, Path)>();
            if let Some(mut ai) = ai {
                ai.state = AiState::Attack { target: charge.threat, last_pos: tp, last_dir: Vec3::ZERO };
            }
            continue;
        }
        if !moving || charge.replan <= 0.0 {
            charge.replan = 1.0 * BASE_SPEED;
            if let Some(route) = plan_path(&map, me, tp) {
                commands.entity(e).insert(route);
            }
        }
    }
}

#[cfg(test)]
mod tests {
    use super::*;

    #[test]
    fn health_comes_first() {
        // Badly hurt: never, however confident.
        assert_eq!(charge_chance(5.0, 10.0, 0.05), 0.0);
        // Wounded: half as likely as when healthy.
        let healthy = charge_chance(1.2, 0.0, 1.0);
        assert!((charge_chance(1.2, 0.0, 0.3) - healthy * 0.5).abs() < 1e-6);
        // Outmatched and alone: fall back, even at full health.
        assert_eq!(charge_chance(0.5, 0.0, 1.0), 0.0);
        // Others going makes it likelier.
        assert!(charge_chance(1.0, 3.0, 1.0) > charge_chance(1.0, 0.0, 1.0));
    }
}
