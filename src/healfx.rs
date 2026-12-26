//! A big green "+" that floats up off a unit and fades whenever it's healed
//! (a medic's patch-up, the commander's cigar, a medkit crate). Works off
//! health going up, so any kind of healing shows without each one asking.

use std::collections::HashMap;

use bevy::prelude::*;

use crate::camera::RtsCamera;
use crate::fog::Fog;
use crate::state::{AppState, in_game};
use crate::units::{Health, Unit, UnitKind, unit_scale};

pub struct HealFxPlugin;

impl Plugin for HealFxPlugin {
    fn build(&self, app: &mut App) {
        app.add_systems(Update, (watch_heals, float_pluses).chain().run_if(in_state(AppState::InGame)));
    }
}

/// One plus, rising from `from` (world) over its life.
#[derive(Component)]
struct HealPlus {
    from: Vec3,
    age: f32,
}

/// The dark copy behind the plus.
#[derive(Component)]
struct PlusShadow;

/// How long a plus lasts (real seconds) and how far it rises (tiles).
const PLUS_LIFE: f32 = 1.3;
const PLUS_RISE: f32 = 1.1;
/// Slow healing (the cigar) shows a plus each time this much has come back.
const SLOW_HEAL_STEP: f32 = 2.5;

/// Should a heal of `gained` this frame (with `pending` built up from slow
/// healing before it) show a plus? Returns (show, new pending).
pub fn plus_for(gained: f32, pending: f32) -> (bool, f32) {
    if gained <= 0.0 {
        return (false, pending);
    }
    // A chunk at once (a medic, a medkit): show it now.
    if gained >= 0.5 {
        return (true, 0.0);
    }
    let pending = pending + gained;
    if pending >= SLOW_HEAL_STEP { (true, 0.0) } else { (false, pending) }
}

fn watch_heals(
    mut commands: Commands,
    fog: Option<Res<Fog>>,
    units: Query<(Entity, &Unit, &Health, &Transform)>,
    mut seen: Local<HashMap<Entity, (f32, f32)>>,
) {
    let mut alive = Vec::with_capacity(seen.len());
    for (e, unit, hp, t) in &units {
        alive.push(e);
        let Some(&(last, pending)) = seen.get(&e) else {
            seen.insert(e, (hp.current, 0.0));
            continue;
        };
        let (show, pending) = plus_for(hp.current - last, pending);
        seen.insert(e, (hp.current, pending));
        if show && fog.as_ref().is_none_or(|f| f.is_visible(t.translation)) {
            let head = if unit.kind == UnitKind::Tank { 1.8 } else { 1.45 * unit_scale(unit.kind) };
            spawn_plus(&mut commands, t.translation + Vec3::Y * head);
        }
    }
    seen.retain(|e, _| alive.contains(e));
}

fn spawn_plus(commands: &mut Commands, from: Vec3) {
    commands
        .spawn((
            Node {
                position_type: PositionType::Absolute,
                ..default()
            },
            Visibility::Hidden,
            GlobalZIndex(15),
            Pickable::IGNORE,
            HealPlus { from, age: 0.0 },
            in_game(),
        ))
        .with_children(|p| {
            // A dark copy just behind, for an outline against grass.
            p.spawn((
                Text::new("+"),
                TextFont { font_size: 50.0, ..default() },
                TextColor(Color::srgba(0.0, 0.15, 0.0, 0.8)),
                Node { position_type: PositionType::Absolute, left: Val::Px(2.0), top: Val::Px(2.0), ..default() },
                PlusShadow,
            ));
            p.spawn((
                Text::new("+"),
                TextFont { font_size: 50.0, ..default() },
                TextColor(Color::srgb(0.25, 1.0, 0.3)),
            ));
        });
}

fn float_pluses(
    mut commands: Commands,
    time: Res<Time<Real>>,
    camera: Option<Single<(&Camera, &GlobalTransform), With<RtsCamera>>>,
    mut pluses: Query<(Entity, &mut HealPlus, &mut Node, &mut Visibility, &Children)>,
    mut texts: Query<(&mut TextColor, Has<PlusShadow>)>,
) {
    let dt = time.delta_secs();
    for (e, mut plus, mut node, mut vis, children) in &mut pluses {
        plus.age += dt;
        let k = plus.age / PLUS_LIFE;
        if k >= 1.0 {
            commands.entity(e).despawn();
            continue;
        }
        let Some((cam, cam_t)) = camera.as_deref().map(|c| (c.0, c.1)) else { continue };
        let at = plus.from + Vec3::Y * PLUS_RISE * (1.0 - (1.0 - k) * (1.0 - k));
        let Ok(screen) = cam.world_to_viewport(cam_t, at) else {
            *vis = Visibility::Hidden;
            continue;
        };
        node.left = Val::Px(screen.x - 15.0);
        node.top = Val::Px(screen.y - 30.0);
        *vis = Visibility::Visible;
        // Fades out over the second half.
        let alpha = (2.0 - 2.0 * k).min(1.0);
        for c in children.iter() {
            if let Ok((mut color, shadow)) = texts.get_mut(c) {
                color.0 = color.0.with_alpha(alpha * if shadow { 0.8 } else { 1.0 });
            }
        }
    }
}

#[cfg(test)]
mod tests {
    use super::*;

    #[test]
    fn a_plus_for_each_heal_and_every_few_points_of_slow_healing() {
        // A medic's +3 shows at once.
        assert_eq!(plus_for(3.0, 0.0), (true, 0.0));
        // Damage, or nothing, shows nothing.
        assert!(!plus_for(-1.0, 0.0).0 && !plus_for(0.0, 0.0).0);
        // The cigar trickles: a plus every 2.5 points.
        let mut pending = 0.0;
        let mut shown = 0;
        for _ in 0..100 {
            let (show, p) = plus_for(0.125, pending);
            pending = p;
            shown += show as i32;
        }
        assert_eq!(shown, 5);
    }
}
