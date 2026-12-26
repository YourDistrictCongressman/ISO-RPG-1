//! Big, easy-to-read gunfire and hits, in the spirit of the old isometric
//! games where you could tell at a glance who was shooting and who got hit:
//!
//! - Each shot's muzzle flash gets spikes of flame bursting out round it
//!   (a star, turned differently every shot), and the commander's and
//!   machine gunner's light up the ground round them for an instant.
//! - Spent brass flips out of the right side of the gun, bounces and lies
//!   there a moment.
//! - A soldier who's hit throws out a spray of blood the way the shot was
//!   going (a bigger one for the shot that kills).
//!
//! - A soldier killed by a blast (grenade, tank shell, a tank blowing up)
//!   is blown apart: head, arms, legs and gun tear off and fly, spinning,
//!   each trailing a stream of blood, bounce and lie where they land; the
//!   torso is thrown too. A burst of blood and pools on the ground.
//!
//! (The recoil, the knock-back and the bodies thrown back by the killing
//! shot are in models.rs.)

use bevy::prelude::*;

use crate::fog::Fog;
use crate::outranged::Hits;
use crate::state::{AppState, in_game, not_paused};
use crate::models::{Corpse, Dying, HeroFell, Part, PartKind};
use crate::units::{Drive, UnitKind};
use crate::util::GameRng;

pub struct GunFxPlugin;

impl Plugin for GunFxPlugin {
    fn build(&self, app: &mut App) {
        app.init_resource::<ShotFx>().init_resource::<GunFxAssets>().add_systems(
            Update,
            (spawn_shot_fx, spray_blood, (fade_spikes, fade_lights, move_bits))
                .chain()
                .after(crate::combat::move_projectiles)
                .before(crate::outranged::notice_outranged)
                .run_if(in_state(AppState::InGame))
                .run_if(not_paused),
        )
        .add_systems(
            Update,
            (tick_blasted, blow_apart, fly_gibs, fade_stains)
                .chain()
                .after(crate::combat::kill_units)
                .run_if(in_state(AppState::InGame))
                .run_if(not_paused),
        );
    }
}

/// Just caught in a blast (from there): if this kills him, he's blown apart.
#[derive(Component)]
pub struct Blasted {
    from: Vec3,
    left: f32,
}

impl Blasted {
    pub fn from(at: Vec3) -> Self {
        Self { from: at, left: 0.3 * crate::speed::BASE_SPEED }
    }
}

/// A piece of a soldier flying through the air (or lying where it landed).
#[derive(Component)]
struct Gib {
    vel: Vec3,
    spin: Vec3,
    age: f32,
    trail: f32,
    resting: bool,
    /// Lies along its length when it comes to rest: limbs and bodies are
    /// built along Y, the rifle along Z (so it lies on its side, not stood
    /// on its butt).
    along_z: bool,
}

/// A pool of blood on the ground.
#[derive(Component)]
struct Stain {
    age: f32,
}

/// Pieces lie this long (game seconds) before sinking away...
const GIB_LIFE: f32 = 60.0 * crate::speed::BASE_SPEED;
/// ...and the blood a little longer.
const STAIN_LIFE: f32 = 75.0 * crate::speed::BASE_SPEED;
/// A drop of blood off each flying piece this often (game seconds).
const TRAIL_EVERY: f32 = 0.03;

fn tick_blasted(mut commands: Commands, time: Res<Time>, mut blasted: Query<(Entity, &mut Blasted), Without<Dying>>) {
    for (e, mut b) in &mut blasted {
        b.left -= time.delta_secs();
        if b.left <= 0.0 {
            commands.entity(e).try_remove::<Blasted>();
        }
    }
}

/// Killed by a blast: torn apart. (Out of sight, he just falls.)
#[allow(clippy::too_many_arguments, clippy::type_complexity)]
fn blow_apart(
    mut commands: Commands,
    mut rng: ResMut<GameRng>,
    assets: Res<GunFxAssets>,
    fog: Res<Fog>,
    map: Res<crate::map::MapData>,
    mut fell: ResMut<HeroFell>,
    dead: Query<(Entity, &Dying, &Blasted, &GlobalTransform), (Added<Dying>, Without<crate::crush::Crushed>)>,
    parts: Query<(Entity, &Part, &GlobalTransform)>,
) {
    for (e, dying, blast, gt) in &dead {
        let center = gt.translation();
        if !fog.is_visible(center) {
            continue;
        }
        if dying.hero {
            fell.0 = true;
        }
        let random_flat = |rng: &mut GameRng| {
            let a = rng.0.range(0.0, std::f32::consts::TAU);
            Vec3::new(a.cos(), 0.0, a.sin())
        };
        let away = (center - blast.from).with_y(0.0).normalize_or(random_flat(&mut rng));
        let spin = |rng: &mut GameRng, s: f32| Vec3::new(rng.0.range(-s, s), rng.0.range(-s, s), rng.0.range(-s, s));
        // The torso (what's left on the body) is thrown too.
        let torso_spin = spin(&mut rng, 6.0);
        commands
            .entity(e)
            .try_remove::<(Dying, Corpse, Blasted)>()
            .try_insert((
                Gib { vel: away * rng.0.range(2.0, 3.5) + Vec3::Y * rng.0.range(3.0, 4.5), spin: torso_spin, age: 0.0, trail: 0.0, resting: false, along_z: false },
                Name::new("Remains"),
            ));
        for (pe, part, pgt) in &parts {
            if part.owner != e {
                continue;
            }
            commands.entity(pe).try_remove::<Part>();
            if !matches!(part.kind, PartKind::Head | PartKind::LeftArm | PartKind::RightArm | PartKind::LeftLeg | PartKind::RightLeg | PartKind::Gun) {
                continue;
            }
            // Off it comes, flying away from the blast (and up), spinning.
            let out = (pgt.translation() - center).with_y(0.0).normalize_or(random_flat(&mut rng));
            let dir = (away * 1.2 + out + random_flat(&mut rng) * 0.4).normalize_or(away);
            let up = if part.kind == PartKind::Head { rng.0.range(6.0, 9.0) } else { rng.0.range(4.0, 7.5) };
            let s = spin(&mut rng, 16.0);
            commands.entity(pe).try_remove::<ChildOf>().try_insert((
                pgt.compute_transform(),
                Visibility::Inherited,
                Gib { vel: dir * rng.0.range(3.0, 6.5) + Vec3::Y * up, spin: s, age: 0.0, trail: 0.0, resting: false, along_z: part.kind == PartKind::Gun },
                in_game(),
            ));
        }
        // A burst of blood...
        let chest = center + Vec3::Y * 0.8;
        for _ in 0..26 {
            let vel = Vec3::new(rng.0.range(-1.0, 1.0), rng.0.range(0.2, 1.4), rng.0.range(-1.0, 1.0)) * rng.0.range(2.0, 5.0) + away * 1.5;
            let size = rng.0.range(0.8, 1.8);
            commands.spawn((
                Mesh3d(assets.drop.clone()),
                MeshMaterial3d(assets.blood.clone()),
                Transform::from_translation(chest).with_scale(Vec3::splat(size)),
                Bit { vel, age: 0.0, life: rng.0.range(0.6, 1.1), spin: Vec3::ZERO, bounces: false, size },
                in_game(),
            ));
        }
        // ...and pools of it where he stood.
        for k in 0..4 {
            let off = if k == 0 { Vec3::ZERO } else { random_flat(&mut rng) * rng.0.range(0.4, 1.4) + away * 0.5 };
            let p = center + off;
            let ground = map.height_at(p.x, p.z) + 0.012 + k as f32 * 0.002;
            let r = if k == 0 { rng.0.range(0.5, 0.7) } else { rng.0.range(0.15, 0.35) };
            commands.spawn((
                Mesh3d(assets.pool.clone()),
                MeshMaterial3d(assets.blood.clone()),
                Transform::from_xyz(p.x, ground, p.z).with_scale(Vec3::new(r, 1.0, r * rng.0.range(0.7, 1.3))),
                Stain { age: 0.0 },
                in_game(),
            ));
        }
    }
}

fn fly_gibs(
    mut commands: Commands,
    time: Res<Time>,
    map: Res<crate::map::MapData>,
    assets: Res<GunFxAssets>,
    mut rng: ResMut<GameRng>,
    mut gibs: Query<(Entity, &mut Gib, &mut Transform)>,
) {
    let dt = time.delta_secs().min(0.05);
    for (e, mut g, mut t) in &mut gibs {
        g.age += dt;
        if g.age >= GIB_LIFE {
            commands.entity(e).despawn();
            continue;
        }
        if g.resting {
            // Sinking away at the very end.
            if g.age > GIB_LIFE - 2.0 {
                t.translation.y -= dt * 0.15;
            }
            continue;
        }
        g.vel.y -= GRAVITY * dt;
        t.translation += g.vel * dt;
        let s = g.spin * dt;
        t.rotation = Quat::from_euler(EulerRot::XYZ, s.x, s.y, s.z) * t.rotation;
        // A stream of blood behind it.
        g.trail += dt;
        while g.trail >= TRAIL_EVERY {
            g.trail -= TRAIL_EVERY;
            let size = rng.0.range(0.7, 1.3);
            commands.spawn((
                Mesh3d(assets.drop.clone()),
                MeshMaterial3d(assets.blood.clone()),
                Transform::from_translation(t.translation).with_scale(Vec3::splat(size)),
                Bit { vel: g.vel * 0.15 + Vec3::Y * 0.3, age: 0.0, life: rng.0.range(0.5, 0.9), spin: Vec3::ZERO, bounces: false, size },
                in_game(),
            ));
        }
        let ground = map.height_at(t.translation.x, t.translation.z) + 0.06;
        if t.translation.y <= ground && g.vel.y < 0.0 {
            t.translation.y = ground;
            if g.vel.y < -2.5 {
                // Thud and bounce.
                g.vel = Vec3::new(g.vel.x * 0.45, -g.vel.y * 0.3, g.vel.z * 0.45);
                g.spin *= 0.5;
            } else {
                // Come to rest lying on the ground.
                g.resting = true;
                g.vel = Vec3::ZERO;
                let yaw = t.rotation.to_euler(EulerRot::YXZ).0;
                t.rotation = Quat::from_rotation_y(yaw) * rest_tilt(g.along_z);
            }
        }
    }
}

/// How a gib lies flat (after its yaw): tipped over if it's built along Y,
/// rolled onto its side if it's built along Z.
fn rest_tilt(along_z: bool) -> Quat {
    if along_z {
        Quat::from_rotation_z(std::f32::consts::FRAC_PI_2)
    } else {
        Quat::from_rotation_x(std::f32::consts::FRAC_PI_2)
    }
}

fn fade_stains(mut commands: Commands, time: Res<Time>, mut stains: Query<(Entity, &mut Stain)>) {
    for (e, mut s) in &mut stains {
        s.age += time.delta_secs();
        if s.age >= STAIN_LIFE {
            commands.entity(e).despawn();
        }
    }
}

/// Shots fired this frame (filled by combat.rs): where the muzzle was, the
/// way it fired, the shooter's right, what fired it, and whether the
/// player can see it.
#[derive(Resource, Default)]
pub struct ShotFx(pub Vec<(Vec3, Vec3, Vec3, UnitKind, bool)>);

#[derive(Resource)]
struct GunFxAssets {
    ball: Handle<Mesh>,
    flame: Handle<StandardMaterial>,
    casing: Handle<Mesh>,
    brass: Handle<StandardMaterial>,
    drop: Handle<Mesh>,
    blood: Handle<StandardMaterial>,
    pool: Handle<Mesh>,
}

impl FromWorld for GunFxAssets {
    fn from_world(world: &mut World) -> Self {
        let (ball, casing, drop, pool) = {
            let mut meshes = world.resource_mut::<Assets<Mesh>>();
            (meshes.add(Sphere::new(0.5)), meshes.add(Cylinder::new(0.018, 0.07)), meshes.add(Sphere::new(0.05)), meshes.add(Cylinder::new(1.0, 0.01)))
        };
        let mut mats = world.resource_mut::<Assets<StandardMaterial>>();
        Self {
            ball,
            flame: mats.add(StandardMaterial {
                base_color: Color::srgba(1.0, 0.8, 0.4, 1.0),
                emissive: LinearRgba::rgb(10.0, 5.0, 1.2),
                alpha_mode: AlphaMode::Add,
                unlit: true,
                ..default()
            }),
            casing,
            brass: mats.add(StandardMaterial {
                base_color: Color::srgb(0.85, 0.65, 0.25),
                metallic: 0.8,
                perceptual_roughness: 0.35,
                emissive: LinearRgba::rgb(0.15, 0.1, 0.02),
                ..default()
            }),
            drop,
            blood: mats.add(StandardMaterial {
                base_color: Color::srgb(0.55, 0.02, 0.02),
                perceptual_roughness: 0.6,
                ..default()
            }),
            pool,
        }
    }
}

/// A spike of the muzzle flash star.
#[derive(Component)]
struct Spike {
    age: f32,
    life: f32,
    len: f32,
    width: f32,
}

/// The flash lighting the ground round the gun.
#[derive(Component)]
struct FlashLight {
    age: f32,
}

/// A spent case or a drop of blood: flies, falls, lands, goes.
#[derive(Component)]
struct Bit {
    vel: Vec3,
    age: f32,
    life: f32,
    spin: Vec3,
    /// Bounces (brass) or splats (blood).
    bounces: bool,
    size: f32,
}

/// Flash spikes last this long (game seconds)...
const SPIKE_LIFE: f32 = 0.08;
/// ...and the flash lights this long.
const LIGHT_LIFE: f32 = 0.07;
/// Never more of those at once (they cost the most to draw).
const MAX_LIGHTS: usize = 4;
const GRAVITY: f32 = 14.0;

/// How long, and how wide, each gun's flash spikes are (model units).
fn spike_size(kind: UnitKind) -> (f32, f32) {
    match kind {
        UnitKind::Tank => (2.2, 0.35),
        UnitKind::Gunner => (0.95, 0.12),
        UnitKind::Hero => (0.8, 0.11),
        UnitKind::Infantry | UnitKind::Medic => (0.6, 0.09),
    }
}

fn spawn_shot_fx(
    mut commands: Commands,
    mut fx: ResMut<ShotFx>,
    assets: Res<GunFxAssets>,
    mut rng: ResMut<GameRng>,
    lights: Query<(), With<FlashLight>>,
) {
    let mut lit = lights.iter().count();
    for (muzzle, dir, right, kind, seen) in fx.0.drain(..) {
        if !seen {
            continue;
        }
        let (len, width) = spike_size(kind);
        // A star of flame: one long spike straight out, and three or four
        // shorter ones bursting out round it, turned differently each shot.
        let up = right.cross(dir).normalize_or(Vec3::Y);
        let side = dir.cross(up).normalize_or(right);
        let roll = rng.0.range(0.0, std::f32::consts::TAU);
        let n = if kind == UnitKind::Tank { 5 } else { 4 };
        let mut spikes = vec![(dir, len * rng.0.range(0.9, 1.2))];
        for k in 0..n {
            let a = roll + k as f32 * std::f32::consts::TAU / n as f32;
            let out = (up * a.sin() + side * a.cos()).normalize_or(up);
            // Most of the way out sideways, a little forward.
            let d = (dir * 0.55 + out).normalize_or(out);
            spikes.push((d, len * rng.0.range(0.45, 0.7)));
        }
        for (d, l) in spikes {
            commands.spawn((
                Mesh3d(assets.ball.clone()),
                MeshMaterial3d(assets.flame.clone()),
                Transform::from_translation(muzzle + d * l * 0.5)
                    .with_rotation(Quat::from_rotation_arc(Vec3::Z, d))
                    .with_scale(Vec3::new(width, width, l)),
                Spike { age: 0.0, life: SPIKE_LIFE * if kind == UnitKind::Tank { 2.5 } else { 1.0 }, len: l, width },
                in_game(),
            ));
        }
        // The heavy guns light up their surroundings.
        if matches!(kind, UnitKind::Gunner | UnitKind::Hero) && lit < MAX_LIGHTS {
            lit += 1;
            commands.spawn((
                PointLight {
                    color: Color::srgb(1.0, 0.75, 0.4),
                    intensity: 90_000.0,
                    range: 4.5,
                    ..default()
                },
                Transform::from_translation(muzzle + dir * 0.3),
                FlashLight { age: 0.0 },
                in_game(),
            ));
        }
        // Spent brass flips out to the right.
        if kind != UnitKind::Tank {
            let vel = right * rng.0.range(1.6, 2.6) + Vec3::Y * rng.0.range(2.0, 3.2) - dir * rng.0.range(0.0, 0.6);
            commands.spawn((
                Mesh3d(assets.casing.clone()),
                MeshMaterial3d(assets.brass.clone()),
                Transform::from_translation(muzzle - dir * 0.35).with_rotation(Quat::from_rotation_arc(Vec3::Y, right)),
                Bit {
                    vel,
                    age: 0.0,
                    life: 1.0,
                    spin: Vec3::new(rng.0.range(-20.0, 20.0), rng.0.range(-8.0, 8.0), rng.0.range(-20.0, 20.0)),
                    bounces: true,
                    size: 1.0,
                },
                in_game(),
            ));
        }
    }
}

/// Blood sprays out of whoever's hit, the way the shot was going.
fn spray_blood(
    mut commands: Commands,
    hits: Res<Hits>,
    assets: Res<GunFxAssets>,
    fog: Res<Fog>,
    mut rng: ResMut<GameRng>,
    bodies: Query<(&GlobalTransform, Has<Drive>)>,
) {
    for hit in &hits.0 {
        let Ok((victim, vehicle)) = bodies.get(hit.victim) else { continue };
        if vehicle || !fog.is_visible(hit.at) {
            continue;
        }
        let at = victim.translation();
        let push = bodies
            .get(hit.shooter)
            .map_or(Vec3::ZERO, |(s, _)| (at - s.translation()).with_y(0.0).normalize_or_zero());
        let chest = at + Vec3::Y * 0.95;
        let (count, speed) = if hit.killed { (10, 3.6) } else { (6, 2.6) };
        for _ in 0..count {
            let scatter = Vec3::new(rng.0.range(-1.0, 1.0), rng.0.range(-0.2, 1.0), rng.0.range(-1.0, 1.0));
            let vel = push * speed * rng.0.range(0.5, 1.2) + scatter * 1.3 + Vec3::Y * 1.2;
            let size = rng.0.range(0.6, 1.4);
            commands.spawn((
                Mesh3d(assets.drop.clone()),
                MeshMaterial3d(assets.blood.clone()),
                Transform::from_translation(chest + push * 0.15).with_scale(Vec3::splat(size)),
                Bit { vel, age: 0.0, life: rng.0.range(0.4, 0.7), spin: Vec3::ZERO, bounces: false, size },
                in_game(),
            ));
        }
    }
}

fn fade_spikes(mut commands: Commands, time: Res<Time>, mut spikes: Query<(Entity, &mut Spike, &mut Transform)>) {
    for (e, mut s, mut t) in &mut spikes {
        s.age += time.delta_secs();
        let k = s.age / s.life;
        if k >= 1.0 {
            commands.entity(e).despawn();
            continue;
        }
        // Bursts out to full length at once, then thins and shrinks away.
        let thin = 1.0 - k;
        let grow = (k / 0.2).min(1.0);
        let fwd = t.rotation * Vec3::Z;
        let base = t.translation - fwd * t.scale.z * 0.5;
        let len = s.len * (0.6 + 0.4 * grow) * (1.0 - 0.5 * k);
        t.scale = Vec3::new(s.width * thin, s.width * thin, len);
        t.translation = base + fwd * len * 0.5;
    }
}

fn fade_lights(mut commands: Commands, time: Res<Time>, mut lights: Query<(Entity, &mut FlashLight, &mut PointLight)>) {
    for (e, mut l, mut light) in &mut lights {
        l.age += time.delta_secs();
        if l.age >= LIGHT_LIFE {
            commands.entity(e).despawn();
            continue;
        }
        light.intensity = 90_000.0 * (1.0 - l.age / LIGHT_LIFE);
    }
}

fn move_bits(mut commands: Commands, time: Res<Time>, map: Res<crate::map::MapData>, mut bits: Query<(Entity, &mut Bit, &mut Transform)>) {
    let dt = time.delta_secs().min(0.05);
    for (e, mut b, mut t) in &mut bits {
        b.age += dt;
        if b.age >= b.life {
            commands.entity(e).despawn();
            continue;
        }
        let ground = map.height_at(t.translation.x, t.translation.z) + 0.02;
        let landed = t.translation.y <= ground && b.vel.length_squared() < 0.01;
        if !landed {
            b.vel.y -= GRAVITY * dt;
            t.translation += b.vel * dt;
            if b.spin != Vec3::ZERO {
                t.rotation = Quat::from_euler(EulerRot::XYZ, b.spin.x * dt, b.spin.y * dt, b.spin.z * dt) * t.rotation;
            }
            if t.translation.y < ground {
                t.translation.y = ground;
                if b.bounces && b.vel.y < -1.0 {
                    // Brass: a tinny little bounce.
                    b.vel = Vec3::new(b.vel.x * 0.4, -b.vel.y * 0.3, b.vel.z * 0.4);
                    b.spin *= 0.5;
                } else {
                    // Blood: splats flat on the ground.
                    b.vel = Vec3::ZERO;
                    b.spin = Vec3::ZERO;
                    if !b.bounces {
                        t.scale = Vec3::new(b.size * 1.8, b.size * 0.15, b.size * 1.8);
                    }
                }
            }
        }
        // Fading away over the last third (shrinking: no see-through needed).
        let k = b.age / b.life;
        if k > 0.66 {
            let s = (1.0 - (k - 0.66) / 0.34).max(0.0);
            if b.bounces {
                t.scale = Vec3::splat(s);
            } else if t.translation.y <= ground + 0.001 {
                t.scale = Vec3::new(b.size * 1.8 * s, b.size * 0.15, b.size * 1.8 * s);
            } else {
                t.scale = Vec3::splat(b.size * s);
            }
        }
    }
}

#[cfg(test)]
mod tests {
    #[test]
    fn dropped_rifles_and_limbs_lie_flat() {
        for yaw in [0.0f32, 1.0, -2.5] {
            let gun = Quat::from_rotation_y(yaw) * super::rest_tilt(true);
            assert!((gun * Vec3::NEG_Z).y.abs() < 1e-4, "barrel flat on the ground");
            let limb = Quat::from_rotation_y(yaw) * super::rest_tilt(false);
            assert!((limb * Vec3::NEG_Y).y.abs() < 1e-4, "limb flat on the ground");
        }
    }

    use super::*;

    #[test]
    fn bigger_guns_flash_bigger() {
        let rifle = spike_size(UnitKind::Infantry);
        let gunner = spike_size(UnitKind::Gunner);
        let tank = spike_size(UnitKind::Tank);
        assert!(rifle.0 < gunner.0 && gunner.0 < tank.0);
        assert!(spike_size(UnitKind::Hero).0 > rifle.0);
    }
}
