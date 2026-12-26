//! Little bits of atmosphere: dust kicked up by tank guns and shell bursts,
//! and burning tank wrecks (flames, then a long smoulder). Looks only: the
//! smoke doesn't block anyone's view.

use bevy::prelude::*;

use crate::fog::Fog;
use crate::speed::BASE_SPEED;
use crate::state::{AppState, in_game};
use crate::trees::Flame;

pub struct EffectsPlugin;

impl Plugin for EffectsPlugin {
    fn build(&self, app: &mut App) {
        app.init_resource::<EffectAssets>()
            .init_resource::<DustRequests>()
            .init_resource::<SmokeRequests>()
            .add_systems(
                Update,
                (spawn_dust, spawn_smoke, light_wrecks, burn_wrecks, drift_puffs).chain().run_if(in_state(AppState::InGame)),
            );
    }
}

/// Dust to kick up this frame: (where, how big).
#[derive(Resource, Default)]
pub struct DustRequests(pub Vec<(Vec3, f32)>);

/// Wisps of tobacco smoke to blow this frame: (where, how big; 1 is a
/// full exhaled puff, smaller a thin wisp off a lit tip).
#[derive(Resource, Default)]
pub struct SmokeRequests(pub Vec<(Vec3, f32)>);

/// A wreck on fire: flames for `left` more game seconds, then smoke for good.
#[derive(Component)]
pub struct Burning {
    pub left: f32,
    next_puff: f32,
}

impl Burning {
    /// Burns for this many real seconds (at 1x), then smoulders.
    pub fn for_secs(secs: f32) -> Self {
        Self { left: secs * BASE_SPEED, next_puff: 0.0 }
    }
}

/// The flames on a burning wreck (taken away when it burns out).
#[derive(Component)]
struct WreckFlame;

/// A puff of dust or smoke: rises, swells and fades.
#[derive(Component)]
struct Puff {
    age: f32,
    life: f32,
    rise: f32,
    grow: f32,
    size: f32,
    alpha: f32,
}

#[derive(Resource)]
struct EffectAssets {
    puff: Handle<Mesh>,
    flame_mesh: Handle<Mesh>,
    flame: Handle<StandardMaterial>,
}

impl FromWorld for EffectAssets {
    fn from_world(world: &mut World) -> Self {
        let mut meshes = world.resource_mut::<Assets<Mesh>>();
        let puff = meshes.add(Sphere::new(0.5).mesh().ico(1).unwrap());
        let flame_mesh = meshes.add(Cone { radius: 0.35, height: 1.0 });
        let mut materials = world.resource_mut::<Assets<StandardMaterial>>();
        let flame = materials.add(StandardMaterial {
            base_color: Color::srgba(1.0, 0.6, 0.15, 0.9),
            emissive: LinearRgba::rgb(8.0, 3.0, 0.4),
            alpha_mode: AlphaMode::Add,
            unlit: true,
            ..default()
        });
        Self { puff, flame_mesh, flame }
    }
}

fn puff_material(materials: &mut Assets<StandardMaterial>, rgb: (f32, f32, f32), alpha: f32) -> Handle<StandardMaterial> {
    materials.add(StandardMaterial {
        base_color: Color::srgba(rgb.0, rgb.1, rgb.2, alpha),
        alpha_mode: AlphaMode::Blend,
        perceptual_roughness: 1.0,
        unlit: true,
        ..default()
    })
}

/// Dust thrown up off the ground in a ring.
fn spawn_dust(
    mut commands: Commands,
    mut requests: ResMut<DustRequests>,
    assets: Res<EffectAssets>,
    mut materials: ResMut<Assets<StandardMaterial>>,
    fog: Res<Fog>,
    time: Res<Time>,
) {
    let t = time.elapsed_secs();
    for (k, (at, size)) in requests.0.drain(..).enumerate() {
        if !fog.is_explored(at) {
            continue;
        }
        let n = (5.0 + size * 4.0) as usize;
        for i in 0..n {
            let a = i as f32 / n as f32 * std::f32::consts::TAU + (t * 3.1 + k as f32).sin();
            let r = size * (0.3 + 0.5 * ((i as f32 * 1.7 + t).sin() * 0.5 + 0.5));
            let alpha = 0.45;
            commands.spawn((
                Mesh3d(assets.puff.clone()),
                MeshMaterial3d(puff_material(&mut materials, (0.58, 0.5, 0.38), alpha)),
                Transform::from_translation(at + Vec3::new(a.cos() * r, 0.15, a.sin() * r)).with_scale(Vec3::splat(0.3 * size)),
                Puff { age: 0.0, life: (1.1 + (i % 3) as f32 * 0.3) * BASE_SPEED, rise: 0.25, grow: 1.2 * size, size: 0.3 * size, alpha },
                in_game(),
            ));
        }
    }
}

/// Pale smoke drifting up off cigarettes, cigars and exhaled breath.
fn spawn_smoke(
    mut commands: Commands,
    mut requests: ResMut<SmokeRequests>,
    assets: Res<EffectAssets>,
    mut materials: ResMut<Assets<StandardMaterial>>,
    fog: Res<Fog>,
    time: Res<Time>,
) {
    let t = time.elapsed_secs();
    for (k, (at, size)) in requests.0.drain(..).enumerate() {
        if !fog.is_visible(at) {
            continue;
        }
        let n = if size >= 0.5 { 3 } else { 1 };
        for i in 0..n {
            let wobble = (t * 7.3 + k as f32 * 1.7 + i as f32 * 2.1).sin();
            let start = 0.05 + 0.04 * size;
            let alpha = 0.35 + 0.1 * size;
            commands.spawn((
                Mesh3d(assets.puff.clone()),
                MeshMaterial3d(puff_material(&mut materials, (0.86, 0.86, 0.84), alpha)),
                Transform::from_translation(at + Vec3::new(wobble * 0.03, i as f32 * 0.04, (wobble * 1.3).cos() * 0.03))
                    .with_scale(Vec3::splat(start)),
                Puff { age: 0.0, life: (1.2 + 0.5 * size + i as f32 * 0.2) * BASE_SPEED, rise: 0.35, grow: 0.25 + 0.35 * size, size: start, alpha },
                in_game(),
            ));
        }
    }
}

/// A freshly burning wreck gets its flames.
fn light_wrecks(mut commands: Commands, assets: Res<EffectAssets>, wrecks: Query<(Entity, &Transform, &Burning), Added<Burning>>) {
    for (e, t, burn) in &wrecks {
        if burn.left <= 0.0 {
            continue;
        }
        let spots = [Vec3::new(0.0, 0.9, 0.1), Vec3::new(0.35, 0.7, -0.4), Vec3::new(-0.4, 0.6, 0.35), Vec3::new(0.1, 1.2, 0.0)];
        for (i, spot) in spots.iter().enumerate() {
            let size = 0.8 - i as f32 * 0.1;
            commands.spawn((
                Mesh3d(assets.flame_mesh.clone()),
                MeshMaterial3d(assets.flame.clone()),
                Transform::from_translation(*spot).with_scale(Vec3::splat(size)),
                Flame { phase: i as f32 * 1.9 + t.translation.x, size },
                WreckFlame,
                ChildOf(e),
            ));
        }
        commands.spawn((
            PointLight { color: Color::srgb(1.0, 0.55, 0.2), intensity: 120_000.0, range: 6.0, ..default() },
            Transform::from_xyz(0.0, 1.5, 0.0),
            Flame { phase: t.translation.z, size: 0.0 },
            WreckFlame,
            ChildOf(e),
        ));
    }
}

/// Burning wrecks pour out black smoke; burnt-out ones smoulder thin grey.
fn burn_wrecks(
    mut commands: Commands,
    time: Res<Time>,
    assets: Res<EffectAssets>,
    mut materials: ResMut<Assets<StandardMaterial>>,
    mut wrecks: Query<(Entity, &mut Burning, &Children)>,
    flames: Query<(), With<WreckFlame>>,
) {
    let dt = time.delta_secs();
    for (e, mut burn, children) in &mut wrecks {
        let was_burning = burn.left > 0.0;
        burn.left -= dt;
        if was_burning && burn.left <= 0.0 {
            for c in children.iter() {
                if flames.contains(c) {
                    commands.entity(c).despawn();
                }
            }
        }
        burn.next_puff -= dt;
        if burn.next_puff > 0.0 {
            continue;
        }
        let burning = burn.left > 0.0;
        burn.next_puff = if burning { 0.2 } else { 0.7 } * BASE_SPEED;
        let (rgb, alpha, size) = if burning { ((0.12, 0.11, 0.1), 0.55, 0.7) } else { ((0.45, 0.44, 0.42), 0.3, 0.5) };
        let jitter = (time.elapsed_secs() * 7.3).sin() * 0.3;
        // A child of the wreck, so it's hidden in the fog along with it.
        commands.spawn((
            Mesh3d(assets.puff.clone()),
            MeshMaterial3d(puff_material(&mut materials, rgb, alpha)),
            Transform::from_xyz(jitter, 1.3, -jitter * 0.5).with_scale(Vec3::splat(size)),
            Puff { age: 0.0, life: 3.2 * BASE_SPEED, rise: 1.0, grow: 1.4, size, alpha },
            ChildOf(e),
        ));
    }
}

fn drift_puffs(
    mut commands: Commands,
    time: Res<Time>,
    mut materials: ResMut<Assets<StandardMaterial>>,
    mut puffs: Query<(Entity, &mut Puff, &mut Transform, &MeshMaterial3d<StandardMaterial>)>,
) {
    let dt = time.delta_secs();
    for (e, mut p, mut t, mat) in &mut puffs {
        p.age += dt;
        let k = p.age / p.life;
        if k >= 1.0 {
            commands.entity(e).despawn();
            continue;
        }
        t.translation.y += p.rise * dt / BASE_SPEED;
        // A little drift on the breeze.
        t.translation.x += 0.15 * dt / BASE_SPEED;
        t.scale = Vec3::splat(p.size + p.grow * k);
        if let Some(m) = materials.get_mut(&mat.0) {
            m.base_color.set_alpha(p.alpha * (1.0 - k) * (1.0 - k));
        }
    }
}
