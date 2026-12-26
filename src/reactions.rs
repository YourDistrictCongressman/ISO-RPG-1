//! How soldiers react to being shot at and hit: a flinch (and a moment of
//! poor aim) on each hit, a "Taking fire!" when a group first comes under
//! fire, and an "I'm hit!" from a soldier who has taken three hits. The
//! callouts are rationed so a firefight doesn't bury the screen in text:
//! at most one "Taking fire!" per six soldiers in a group, and one "I'm hit!"
//! per group at a time.

use bevy::prelude::*;

use crate::combat::UnderFire;
use crate::fog::{Dormant, Fog};
use crate::outranged::Hits;
use crate::speed::BASE_SPEED;
use crate::state::{AppState, not_paused};
use crate::units::{Faction, Unit};
use crate::selection::PLAYER_FACTION;

pub struct ReactionsPlugin;

impl Plugin for ReactionsPlugin {
    fn build(&self, app: &mut App) {
        app.init_resource::<Callouts>().add_systems(
            Update,
            (react_to_hits, taking_fire, tick_flinches)
                .chain()
                .after(crate::combat::move_projectiles)
                .before(crate::outranged::notice_outranged)
                .run_if(in_state(AppState::InGame))
                .run_if(not_paused),
        );
    }
}

/// Just been hit: jerks back for a moment, and shoots worse while it lasts.
#[derive(Component)]
pub struct Flinch {
    /// Real seconds (at 1x) left.
    pub left: f32,
    /// Which way the shoulders twist (+1 / -1).
    pub side: f32,
    /// Which way the shot was going (flat world direction; zero if unknown):
    /// the body's knocked back that way.
    pub push: Vec3,
}

/// How long a flinch lasts (real seconds at 1x)...
pub const FLINCH_TIME: f32 = 0.3;
/// ...and the hit chance while it does.
pub const FLINCH_AIM: f32 = 0.6;

impl Flinch {
    /// How far through the jerk (0..1, sharp at the start, easing off).
    pub fn amount(&self) -> f32 {
        let k = (self.left / FLINCH_TIME).clamp(0.0, 1.0);
        let into = ((1.0 - k) / 0.2).min(1.0);
        into * k.powf(0.7)
    }
}

/// Hits taken so far.
#[derive(Component, Default)]
struct HitsTaken(u32);

/// Hits before a soldier calls out "I'm hit!".
const HITS_TO_SHOUT: u32 = 3;

#[derive(Clone, Copy, PartialEq, Eq)]
enum Callout {
    TakingFire,
    Hit,
}

impl Callout {
    fn text(self) -> &'static str {
        match self {
            Callout::TakingFire => "Taking fire!",
            Callout::Hit => "I'm hit!",
        }
    }
    /// Real seconds before the same group says it again.
    fn quiet_for(self) -> f32 {
        match self {
            Callout::TakingFire => 12.0,
            Callout::Hit => 8.0,
        }
    }
}

/// Soldiers this close count as one group.
const GROUP: f32 = 6.0;
/// "Taking fire!": one voice for every this many soldiers in the group.
const PER_VOICES: usize = 6;

/// Recent callouts: where, when (real seconds), whose side, what.
#[derive(Resource, Default)]
struct Callouts(Vec<(Vec3, f32, Faction, Callout)>);

/// Say it if the group hasn't had its share of this callout lately.
#[allow(clippy::too_many_arguments)]
fn call_out(
    commands: &mut Commands,
    log: &mut Callouts,
    fog: &Fog,
    now: f32,
    who: Entity,
    at: Vec3,
    faction: Faction,
    group: usize,
    what: Callout,
) {
    // The other side's shouts only where you can see them.
    if faction != PLAYER_FACTION && !fog.is_visible(at) {
        return;
    }
    log.0.retain(|c| now - c.1 < 20.0);
    let allowed = match what {
        Callout::TakingFire => group.div_ceil(PER_VOICES).max(1),
        Callout::Hit => 1,
    };
    let recent = log
        .0
        .iter()
        .filter(|c| c.3 == what && c.2 == faction && now - c.1 < what.quiet_for() && c.0.with_y(0.0).distance(at.with_y(0.0)) < GROUP)
        .count();
    if recent >= allowed {
        return;
    }
    log.0.push((at, now, faction, what));
    crate::story::say(commands, who, what.text(), 1.8);
}

/// Soldiers of `faction` within `GROUP` of `at`.
fn group_size(soldiers: &[(Vec3, Faction)], at: Vec3, faction: Faction) -> usize {
    soldiers.iter().filter(|(p, f)| *f == faction && p.with_y(0.0).distance(at.with_y(0.0)) < GROUP).count()
}

#[allow(clippy::type_complexity)]
fn react_to_hits(
    mut commands: Commands,
    time: Res<Time>,
    fog: Res<Fog>,
    hits: Res<Hits>,
    mut log: ResMut<Callouts>,
    mut units: Query<(&Unit, &Faction, &Transform, Option<&mut HitsTaken>), Without<Dormant>>,
    shooters: Query<&GlobalTransform>,
) {
    if hits.0.is_empty() {
        return;
    }
    let now = time.elapsed_secs() / BASE_SPEED;
    let soldiers: Vec<(Vec3, Faction)> =
        units.iter().filter(|u| !u.0.kind.is_vehicle()).map(|(_, f, t, _)| (t.translation, *f)).collect();
    for (k, hit) in hits.0.iter().enumerate() {
        if hit.killed {
            continue;
        }
        let Ok((unit, faction, t, taken)) = units.get_mut(hit.victim) else { continue };
        if unit.kind.is_vehicle() {
            continue;
        }
        let side = if (hit.victim.to_bits() as u32).wrapping_add(k as u32) % 2 == 0 { 1.0 } else { -1.0 };
        let count = taken.map_or(1, |mut h| {
            h.0 += 1;
            h.0
        });
        let push = shooters.get(hit.shooter).map_or(Vec3::ZERO, |s| (t.translation - s.translation()).with_y(0.0).normalize_or_zero());
        let mut e = commands.entity(hit.victim);
        e.insert(Flinch { left: FLINCH_TIME, side, push });
        if count == 1 {
            e.insert(HitsTaken(1));
        }
        if count == HITS_TO_SHOUT {
            let (at, faction) = (t.translation, *faction);
            call_out(&mut commands, &mut log, &fog, now, hit.victim, at, faction, group_size(&soldiers, at, faction), Callout::Hit);
        }
    }
}

/// The first shots at a group: someone shouts it.
fn taking_fire(
    mut commands: Commands,
    time: Res<Time>,
    fog: Res<Fog>,
    mut log: ResMut<Callouts>,
    shot_at: Query<(Entity, &Unit, &Faction, &Transform), (Added<UnderFire>, Without<Dormant>)>,
    all: Query<(&Unit, &Faction, &Transform), Without<Dormant>>,
) {
    if shot_at.is_empty() {
        return;
    }
    let now = time.elapsed_secs() / BASE_SPEED;
    let soldiers: Vec<(Vec3, Faction)> =
        all.iter().filter(|u| !u.0.kind.is_vehicle()).map(|(_, f, t)| (t.translation, *f)).collect();
    for (e, unit, faction, t) in &shot_at {
        if unit.kind.is_vehicle() {
            continue;
        }
        let group = group_size(&soldiers, t.translation, *faction);
        call_out(&mut commands, &mut log, &fog, now, e, t.translation, *faction, group, Callout::TakingFire);
    }
}

fn tick_flinches(mut commands: Commands, time: Res<Time>, mut flinches: Query<(Entity, &mut Flinch)>) {
    let dt = time.delta_secs() / BASE_SPEED;
    for (e, mut f) in &mut flinches {
        f.left -= dt;
        if f.left <= 0.0 {
            commands.entity(e).remove::<Flinch>();
        }
    }
}

#[cfg(test)]
mod tests {
    use super::*;

    #[test]
    fn flinch_snaps_back_then_eases_off() {
        let at = |left: f32| Flinch { left, side: 1.0, push: Vec3::ZERO }.amount();
        assert_eq!(at(FLINCH_TIME), 0.0);
        assert!(at(FLINCH_TIME * 0.8) > 0.7);
        assert!(at(FLINCH_TIME * 0.2) < at(FLINCH_TIME * 0.6));
        assert_eq!(at(0.0), 0.0);
    }

    #[test]
    fn one_taking_fire_per_six_soldiers() {
        assert_eq!(5usize.div_ceil(PER_VOICES).max(1), 1);
        assert_eq!(7usize.div_ceil(PER_VOICES), 2);
    }
}
