//! Overwatch: press O with units selected to have them hold where they are,
//! down on one knee, rifles ready, and fire on the first enemy that comes
//! into range. They don't wander off to join fights, chase cover or shuffle
//! about meanwhile. Any move or attack order (or O again) stands them down.
//!
//! (One day: deploying behind sandbags with a machine gun, for more range
//! and firepower at the cost of moving at all.)

use bevy::prelude::*;

use crate::combat::Weapon;
use crate::fog::Dormant;
use crate::map::MapData;
use crate::selection::PLAYER_FACTION;
use crate::state::{AppState, not_paused};
use crate::units::{Faction, Path, Selected, Unit};

pub struct StancePlugin;

impl Plugin for StancePlugin {
    fn build(&self, app: &mut App) {
        app.add_systems(
            Update,
            (toggle_overwatch.run_if(not_paused), draw_overwatch).run_if(in_state(AppState::InGame)),
        );
    }
}

/// Holding position, ready to fire.
#[derive(Component)]
pub struct Overwatch;

/// Steady and braced: this much better chance to hit.
pub const OVERWATCH_AIM: f32 = 1.1;
/// They're ready: turning onto a target this much faster.
pub const OVERWATCH_TURN: f32 = 1.6;

fn toggle_overwatch(
    mut commands: Commands,
    keys: Res<ButtonInput<KeyCode>>,
    mut selected: Query<(Entity, &Unit, &Faction, Has<Overwatch>, Option<&mut crate::cover::InCover>), (With<Selected>, Without<Dormant>)>,
) {
    if !keys.just_pressed(KeyCode::KeyO) {
        return;
    }
    let mine: Vec<(Entity, crate::units::UnitKind, bool)> = selected
        .iter()
        .filter(|(_, _, f, ..)| **f == PLAYER_FACTION)
        .map(|(e, u, _, on, _)| (e, u.kind, on))
        .collect();
    if mine.is_empty() {
        return;
    }
    // All on watch already: stand them down. Otherwise put them all on it.
    let all_on = mine.iter().all(|(_, _, on)| *on);
    for (i, &(e, kind, _)) in mine.iter().enumerate() {
        if all_on {
            commands.entity(e).remove::<Overwatch>();
        } else {
            commands.entity(e).remove::<(
                Path,
                crate::selection::Waypoints,
                crate::attack::AttackOrder,
                crate::trees::TreeOrder,
                crate::cover::SeekingCover,
                crate::cover::Maneuver,
                crate::cover::Prone,
                crate::medic::MedicTask,
                crate::outranged::Charging,
                crate::outranged::Outranged,
            )>();
            commands.entity(e).insert(Overwatch);
            // Already in cover: dig in there (keep it until moved).
            if let Ok((.., Some(mut cover))) = selected.get_mut(e) {
                cover.hold = true;
            }
            // One voice is enough.
            if i == 0 && !kind.is_vehicle() {
                crate::story::say(&mut commands, e, "Overwatch!", 1.6);
            }
        }
    }
}

/// A dashed ring at each watching unit's range, so you can see what it covers.
fn draw_overwatch(
    mut gizmos: Gizmos,
    map: Res<MapData>,
    units: Query<(&Transform, &Faction, &Weapon), (With<Unit>, With<Overwatch>)>,
) {
    const SEGMENTS: usize = 64;
    let color = Color::srgba(0.45, 0.85, 1.0, 0.5);
    for (t, faction, weapon) in &units {
        if *faction != PLAYER_FACTION {
            continue;
        }
        let points = crate::selection::range_ring(&map, t.translation, weapon.range, SEGMENTS);
        for (i, pair) in points.windows(2).enumerate() {
            if i % 2 == 0 {
                gizmos.line(pair[0], pair[1], color);
            }
        }
    }
}
