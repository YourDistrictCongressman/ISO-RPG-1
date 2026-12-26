//! Veterancy: soldiers and tanks that survive and score kills get better.
//! 3 kills makes a veteran (one gold chevron over the head), 7 an elite (two).
//! Each rank aims a little better: a higher chance to hit and a steadier
//! aim. Both sides earn it.

use bevy::prelude::*;

use crate::camera::RtsCamera;
use crate::state::{AppState, in_game};
use crate::units::{Unit, unit_scale};

pub struct VeterancyPlugin;

impl Plugin for VeterancyPlugin {
    fn build(&self, app: &mut App) {
        app.add_systems(Update, face_camera.run_if(in_state(AppState::InGame)));
    }
}

/// Kills scored and rank earned (0 rookie, 1 veteran, 2 elite).
#[derive(Component, Default)]
pub struct Veterancy {
    pub kills: u32,
    pub rank: u8,
}

/// Who last hurt a unit (gets the credit if it dies).
#[derive(Component)]
pub struct LastHitBy(pub Entity);

/// The chevrons over a unit's head.
#[derive(Component)]
pub struct Badge;

/// Kills needed for each rank.
const RANKS: [u32; 2] = [3, 7];

pub fn rank_for(kills: u32) -> u8 {
    RANKS.iter().filter(|&&k| kills >= k).count() as u8
}

/// Hit chance multiplier for a rank.
pub fn aim_bonus(rank: u8) -> f32 {
    1.0 + 0.08 * rank as f32
}

/// Aim wobble multiplier for a rank.
pub fn steadiness(rank: u8) -> f32 {
    1.0 - 0.2 * rank as f32
}

pub fn rank_name(rank: u8) -> &'static str {
    match rank {
        0 => "Rookie",
        1 => "Veteran",
        _ => "Elite",
    }
}

/// Credit a kill. Returns the new rank if that was a promotion.
pub fn credit_kill(vet: &mut Veterancy) -> Option<u8> {
    vet.kills += 1;
    let rank = rank_for(vet.kills);
    (rank > vet.rank).then(|| {
        vet.rank = rank;
        rank
    })
}

/// Promote one rank (a crate's field promotion), counting the unit as
/// having the kills for it. None if it's already elite.
/// Is there a rank above this one?
pub fn can_promote(vet: &Veterancy) -> bool {
    (vet.rank as usize) < RANKS.len()
}

pub fn promote(vet: &mut Veterancy) -> Option<u8> {
    let rank = (vet.rank as usize) + 1;
    let kills = *RANKS.get(rank - 1)?;
    vet.rank = rank as u8;
    vet.kills = vet.kills.max(kills);
    Some(vet.rank)
}

/// (Re)build the chevrons over a unit for its rank.
pub fn spawn_badge(
    commands: &mut Commands,
    meshes: &mut Assets<Mesh>,
    materials: &mut Assets<StandardMaterial>,
    unit: Entity,
    kind: crate::units::UnitKind,
    rank: u8,
) {
    if rank == 0 {
        return;
    }
    let gold = materials.add(StandardMaterial {
        base_color: Color::srgb(1.0, 0.8, 0.2),
        emissive: LinearRgba::rgb(1.6, 1.1, 0.2),
        unlit: true,
        ..default()
    });
    let bar = meshes.add(Cuboid::new(0.22, 0.05, 0.02));
    // Above the head (above the turret for a tank), undoing the unit's scale.
    let height = if kind.is_vehicle() { 2.1 } else { 1.45 };
    let scale = 1.0 / unit_scale(kind);
    let badge = commands
        .spawn((
            Transform::from_xyz(0.0, height * scale, 0.0).with_scale(Vec3::splat(scale)),
            Visibility::default(),
            Badge,
            in_game(),
            ChildOf(unit),
        ))
        .id();
    // One chevron (a "V" pointing up) per rank, stacked.
    for r in 0..rank {
        let y = r as f32 * 0.11;
        for side in [-1.0f32, 1.0] {
            commands.spawn((
                Mesh3d(bar.clone()),
                MeshMaterial3d(gold.clone()),
                Transform::from_xyz(side * 0.085, y, 0.0).with_rotation(Quat::from_rotation_z(-side * 0.55)),
                ChildOf(badge),
            ));
        }
    }
}

/// Chevrons always face the camera, however the unit (or view) turns.
fn face_camera(
    cam: Single<&Transform, (With<RtsCamera>, Without<Badge>)>,
    units: Query<&Transform, (With<Unit>, Without<Badge>)>,
    mut badges: Query<(&ChildOf, &mut Transform), With<Badge>>,
) {
    for (parent, mut t) in &mut badges {
        if let Ok(ut) = units.get(parent.parent()) {
            t.rotation = ut.rotation.inverse() * cam.rotation;
        }
    }
}

#[cfg(test)]
mod tests {
    use super::*;

    #[test]
    fn crates_promote_up_to_elite() {
        let mut v = Veterancy::default();
        assert_eq!(promote(&mut v), Some(1));
        assert_eq!(v.kills, 3);
        assert_eq!(promote(&mut v), Some(2));
        assert_eq!(promote(&mut v), None);
        assert_eq!(credit_kill(&mut v), None);
    }

    #[test]
    fn ranks_come_with_kills() {
        let mut v = Veterancy::default();
        assert_eq!(credit_kill(&mut v), None);
        assert_eq!(credit_kill(&mut v), None);
        assert_eq!(credit_kill(&mut v), Some(1));
        for _ in 0..3 {
            assert_eq!(credit_kill(&mut v), None);
        }
        assert_eq!(credit_kill(&mut v), Some(2));
        assert_eq!(credit_kill(&mut v), None);
        assert_eq!(v.rank, 2);
    }
}
