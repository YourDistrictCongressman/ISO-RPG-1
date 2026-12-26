//! The commander's grenades.
//!
//! Press G to aim (the commander must be alive and have a grenade). While
//! aiming, the throw arc, the blast radius and the damage it would do are
//! drawn on the battlefield; left click throws, right click or G again
//! cancels. A grenade lands after a lob a few tiles high and deals
//! `GRENADE_DAMAGE` to everyone within `BLAST_RADIUS` tiles: friendly fire
//! included, so mind your own squad (and the commander).
//!
//! The commander carries up to `MAX_GRENADES`. More come from crates, and
//! from dead soldiers: each body has a 1 in 3 chance of a grenade floating
//! above it, picked up when any of your units walks over it.

use std::f32::consts::FRAC_PI_2;

use bevy::prelude::*;
use bevy::window::PrimaryWindow;

use crate::audio::{Sfx, play_boom, play_grunt};
use crate::minimap::Engagements;
use crate::camera::RtsCamera;
use crate::combat::{flat_dist, hostile};
use crate::crates::ToastRequest;
use crate::enemy::EnemyAi;
use crate::fog::{Dormant, Fog};
use crate::map::MapData;
use crate::selection::{PLAYER_FACTION, SelectionSet, cursor_ground_point};
use crate::state::{AppState, SetupSet, in_game, not_paused};
use crate::units::{Faction, Health, Unit, UnitKind};
use crate::util::GameRng;

pub struct GrenadePlugin;

impl Plugin for GrenadePlugin {
    fn build(&self, app: &mut App) {
        app.init_resource::<GrenadePouch>()
            .init_resource::<GrenadeAim>()
            .init_resource::<GrenadeAssets>()
            .init_resource::<Explosions>()
            .add_systems(OnEnter(AppState::InGame), reset_pouch.in_set(SetupSet::Resources))
            .add_systems(OnEnter(AppState::InGame), spawn_counter.in_set(SetupSet::Spawn))
            .add_systems(
                Update,
                (aim_and_throw.before(SelectionSet), fly_grenades, show_requested_explosions, fade_blasts, pick_up_grenades, bob_pickups)
                    .chain()
                    .run_if(in_state(AppState::InGame))
                    .run_if(not_paused),
            )
            .add_systems(Update, (update_counter, show_pickups).run_if(in_state(AppState::InGame)));
    }
}

pub const MAX_GRENADES: u32 = 5;
/// Grenades the commander starts a mission with.
pub const START_GRENADES: u32 = 1;
pub const GRENADE_DAMAGE: f32 = 3.0;
pub const BLAST_RADIUS: f32 = 5.0;
/// Farthest throw, in tiles (shown as a circle round the commander while aiming).
pub const THROW_RANGE: f32 = 10.0;
/// Grenades hurt your own units too.
pub const FRIENDLY_FIRE: bool = true;
/// Gravity for the lob, tiles per second squared (a bit above real, so throws feel snappy).
const GRAVITY: f32 = 16.0;
/// Chance a dead soldier leaves a grenade.
pub const DROP_CHANCE: f32 = 1.0 / 3.0;
const PICKUP_RADIUS: f32 = 0.8;
/// Units above or below the blast by more than this (cliffs) are sheltered.
const BLAST_HEIGHT: f32 = 2.5;

/// Grenades the commander is carrying.
#[derive(Resource, Default)]
pub struct GrenadePouch(pub u32);

#[derive(Resource, Default)]
pub struct GrenadeAim {
    pub active: bool,
    /// A click this frame threw or cancelled the grenade; don't let it
    /// also select or move units.
    used_click: bool,
}

impl GrenadeAim {
    pub fn blocks_clicks(&self) -> bool {
        self.active || self.used_click
    }
}

#[derive(Component)]
struct ThrownGrenade {
    from: Vec3,
    to: Vec3,
    apex: f32,
    t: f32,
    duration: f32,
}

#[derive(Component)]
struct Blast {
    age: f32,
    kind: BlastPart,
    /// How far the shockwave spreads, in tiles.
    radius: f32,
}

/// Explosions other systems want shown (e.g. a tank blowing up): where, and
/// how big (blast radius in tiles). Drawn by this plugin.
#[derive(Resource, Default)]
pub struct Explosions(pub Vec<(Vec3, f32)>);

#[derive(Clone, Copy, PartialEq)]
enum BlastPart {
    Fireball,
    Shockwave,
    Flash,
}

/// A grenade lying over a body, waiting to be picked up.
#[derive(Component)]
pub struct GrenadePickup {
    base_y: f32,
    phase: f32,
}

#[derive(Component)]
struct GrenadeCounter;

#[derive(Resource)]
struct GrenadeAssets {
    body: Handle<Mesh>,
    olive: Handle<StandardMaterial>,
    glow: Handle<StandardMaterial>,
    fireball: Handle<Mesh>,
    ring: Handle<Mesh>,
}

impl FromWorld for GrenadeAssets {
    fn from_world(world: &mut World) -> Self {
        let (body, fireball, ring) = {
            let mut meshes = world.resource_mut::<Assets<Mesh>>();
            (
                meshes.add(Sphere::new(0.09)),
                meshes.add(Sphere::new(1.0)),
                meshes.add(Torus::new(0.9, 1.0)),
            )
        };
        let mut mats = world.resource_mut::<Assets<StandardMaterial>>();
        Self {
            body,
            fireball,
            ring,
            olive: mats.add(StandardMaterial {
                base_color: Color::srgb(0.28, 0.33, 0.16),
                perceptual_roughness: 0.6,
                ..default()
            }),
            glow: mats.add(StandardMaterial {
                base_color: Color::srgba(1.0, 0.85, 0.3, 0.5),
                emissive: LinearRgba::rgb(1.6, 1.2, 0.3),
                alpha_mode: AlphaMode::Blend,
                unlit: true,
                ..default()
            }),
        }
    }
}

fn reset_pouch(mut pouch: ResMut<GrenadePouch>, mut aim: ResMut<GrenadeAim>) {
    pouch.0 = START_GRENADES;
    *aim = GrenadeAim::default();
}

/// Where a grenade would land: the clicked spot, pulled in to throwing range.
fn landing_spot(map: &MapData, hero: Vec3, cursor: Vec3) -> Vec3 {
    let d = Vec2::new(cursor.x - hero.x, cursor.z - hero.z);
    let p = if d.length() > THROW_RANGE {
        Vec2::new(hero.x, hero.z) + d.normalize() * THROW_RANGE
    } else {
        Vec2::new(cursor.x, cursor.z)
    };
    let p = map.clamp(Vec3::new(p.x, 0.0, p.y));
    Vec3::new(p.x, map.height_at(p.x, p.z), p.z)
}

/// Point along the throw at `k` (0..1): straight across, with a parabola on top.
fn arc_point(from: Vec3, to: Vec3, apex: f32, k: f32) -> Vec3 {
    let base = from.lerp(to, k);
    base + Vec3::Y * apex * 4.0 * k * (1.0 - k)
}

/// How high the lob goes (above the straight line) and how long it takes:
/// a few tiles up, more for longer throws, timed by gravity.
fn throw_shape(from: Vec3, to: Vec3) -> (f32, f32) {
    let dist = flat_dist(from, to);
    let apex = 1.8 + dist * 0.2;
    // Up and back down under gravity: t = 2 * sqrt(2h / g).
    let duration = 2.0 * (2.0 * apex / GRAVITY).sqrt();
    (apex, duration)
}

/// Would a blast hurt a unit of this faction?
fn caught(f: Faction) -> bool {
    FRIENDLY_FIRE || hostile(PLAYER_FACTION, f)
}

/// Units a blast at `at` would catch: (position, faction, health left after the hit).
fn blast_victims(at: Vec3, units: &[(Vec3, Faction, f32)]) -> Vec<(Vec3, Faction, f32)> {
    units
        .iter()
        .filter(|(p, f, _)| caught(*f) && flat_dist(*p, at) <= BLAST_RADIUS && (p.y - at.y).abs() <= BLAST_HEIGHT)
        .map(|(p, f, hp)| (*p, *f, hp - GRENADE_DAMAGE))
        .collect()
}

#[allow(clippy::too_many_arguments)]
fn aim_and_throw(
    mut commands: Commands,
    keys: Res<ButtonInput<KeyCode>>,
    mouse: Res<ButtonInput<MouseButton>>,
    map: Res<MapData>,
    fog: Res<Fog>,
    assets: Res<GrenadeAssets>,
    mut pouch: ResMut<GrenadePouch>,
    mut aim: ResMut<GrenadeAim>,
    mut toast: ResMut<ToastRequest>,
    window: Single<&Window, With<PrimaryWindow>>,
    camera: Single<(&Camera, &GlobalTransform), With<RtsCamera>>,
    mut units: Query<(&Unit, &Faction, &mut Transform, &Health), Without<Dormant>>,
    mut gizmos: Gizmos,
    mut requests: ResMut<crate::actions::ActionRequests>,
    buttons: Query<&Interaction, With<Button>>,
) {
    aim.used_click = false;
    let from_bar = std::mem::take(&mut requests.grenade);
    // Only enemies you can actually see are shown as targets.
    let seen: Vec<(Vec3, Faction, f32)> = units
        .iter()
        .filter(|(_, _, t, _)| fog.is_visible(t.translation))
        .map(|(_, f, t, h)| (t.translation, *f, h.current))
        .collect();
    let hero = units
        .iter_mut()
        .find(|(u, f, _, _)| u.kind == UnitKind::Hero && **f == PLAYER_FACTION);
    let Some((_, _, mut hero_t, _)) = hero else {
        aim.active = false;
        return;
    };

    if keys.just_pressed(KeyCode::KeyG) || from_bar {
        if aim.active {
            aim.active = false;
        } else if pouch.0 == 0 {
            toast.0 = Some("No grenades left".into());
        } else {
            aim.active = true;
        }
    }
    // (The click on the bar's button isn't a throw.)
    if !aim.active || from_bar {
        return;
    }
    if mouse.just_pressed(MouseButton::Right) {
        aim.active = false;
        aim.used_click = true;
        return;
    }

    let (camera, cam_t) = *camera;
    let Some(cursor) = cursor_ground_point(&window, camera, cam_t, &map) else {
        return;
    };
    let from = hero_t.translation + Vec3::Y * 1.0;
    let to = landing_spot(&map, hero_t.translation, cursor);
    let (apex, duration) = throw_shape(from, to);

    // --- Preview: the arc, the blast ring, and who it would hit.
    let arc_color = Color::srgb(1.0, 0.85, 0.3);
    let points: Vec<Vec3> = (0..=24).map(|i| arc_point(from, to, apex, i as f32 / 24.0)).collect();
    gizmos.linestrip(points, arc_color);
    let flat = |p: Vec3, r: f32, c: Color, g: &mut Gizmos| {
        g.circle(Isometry3d::new(p + Vec3::Y * 0.06, Quat::from_rotation_x(FRAC_PI_2)), r, c);
    };
    // Throwing range round the commander.
    flat(hero_t.translation, THROW_RANGE, Color::srgba(0.75, 0.95, 0.55, 0.6), &mut gizmos);
    flat(to, BLAST_RADIUS, Color::srgb(1.0, 0.45, 0.15), &mut gizmos);
    flat(to, BLAST_RADIUS - 0.08, Color::srgba(1.0, 0.45, 0.15, 0.5), &mut gizmos);
    flat(to, 0.3, arc_color, &mut gizmos);
    for (p, f, left) in blast_victims(to, &seen) {
        // Enemies: red ring would die, orange would survive.
        // Your own units: yellow, or magenta if the blast would kill them.
        let friendly = !hostile(PLAYER_FACTION, f);
        let c = match (friendly, left <= 0.0) {
            (false, true) => Color::srgb(1.0, 0.15, 0.1),
            (false, false) => Color::srgb(1.0, 0.6, 0.1),
            (true, false) => Color::srgb(1.0, 1.0, 0.2),
            (true, true) => Color::srgb(1.0, 0.2, 1.0),
        };
        flat(p, 0.45, c, &mut gizmos);
        flat(p, 0.38, c, &mut gizmos);
        // A vertical damage bar over the head: tall = big hit.
        let top = p + Vec3::Y * 1.3;
        gizmos.line(top, top + Vec3::Y * 0.12 * GRENADE_DAMAGE, c);
    }

    let on_button = buttons.iter().any(|i| *i != Interaction::None);
    if mouse.just_pressed(MouseButton::Left) && !on_button {
        aim.active = false;
        aim.used_click = true;
        pouch.0 -= 1;
        crate::combat::face_towards(&mut hero_t, to);
        commands.spawn((
            Mesh3d(assets.body.clone()),
            MeshMaterial3d(assets.olive.clone()),
            Transform::from_translation(from),
            ThrownGrenade {
                from,
                to,
                apex,
                t: 0.0,
                duration,
            },
            in_game(),
        ));
    }
}

#[allow(clippy::too_many_arguments)]
fn fly_grenades(
    mut commands: Commands,
    time: Res<Time>,
    assets: Res<GrenadeAssets>,
    sfx: Res<Sfx>,
    mut engagements: ResMut<Engagements>,
    mut grenades: Query<(Entity, &mut ThrownGrenade, &mut Transform), Without<Unit>>,
    mut units: Query<(Entity, &Unit, &Faction, &Transform, &mut Health, Option<&mut EnemyAi>), Without<Dormant>>,
    mut fires: ResMut<crate::trees::FireStarts>,
    heroes: Query<(&Unit, &Transform), Without<ThrownGrenade>>,
) {
    for (e, mut g, mut t) in &mut grenades {
        g.t += time.delta_secs();
        let k = (g.t / g.duration).min(1.0);
        t.translation = arc_point(g.from, g.to, g.apex, k);
        t.rotate_x(time.delta_secs() * 9.0);
        if k < 1.0 {
            continue;
        }
        // --- Boom.
        let at = g.to;
        engagements.report(at, time.elapsed_secs());
        let (mut hit_any, mut hit_hero) = (false, false);
        let thrower = heroes
            .iter()
            .find(|(u, _)| u.kind == UnitKind::Hero)
            .map(|(_, ht)| ht.translation)
            .unwrap_or(g.from);
        // Trees nearby catch fire, and the ground burns for a while.
        fires.0.push(at);
        for (ue, u, f, ut, mut hp, ai) in &mut units {
            let p = ut.translation;
            if caught(*f) && flat_dist(p, at) <= BLAST_RADIUS && (p.y - at.y).abs() <= BLAST_HEIGHT {
                hp.current -= GRENADE_DAMAGE;
                hit_any = true;
                hit_hero |= u.kind == UnitKind::Hero;
                commands.entity(ue).try_insert((crate::morale::LastThreat { from: at }, crate::gunfx::Blasted::from(at)));
                if let Some(mut ai) = ai {
                    ai.alert = Some(thrower);
                }
            }
        }
        if hit_any {
            play_grunt(&mut commands, &sfx, false, 0.5);
        }
        if hit_hero {
            play_grunt(&mut commands, &sfx, true, 0.5);
        }
        commands.entity(e).despawn();
        play_boom(&mut commands, &sfx);
        spawn_blast_fx(&mut commands, &assets, at, BLAST_RADIUS);
    }
}

/// Fireball, shockwave ring and a flash of light at `at`.
fn spawn_blast_fx(commands: &mut Commands, assets: &GrenadeAssets, at: Vec3, radius: f32) {
    let glow_fire = assets.glow.clone();
    commands.spawn((
        Mesh3d(assets.fireball.clone()),
        MeshMaterial3d(glow_fire.clone()),
        Transform::from_translation(at + Vec3::Y * 0.3).with_scale(Vec3::splat(0.2)),
        Blast { age: 0.0, kind: BlastPart::Fireball, radius },
        in_game(),
    ));
    commands.spawn((
        Mesh3d(assets.ring.clone()),
        MeshMaterial3d(glow_fire),
        Transform::from_translation(at + Vec3::Y * 0.08).with_scale(Vec3::splat(0.2)),
        Blast { age: 0.0, kind: BlastPart::Shockwave, radius },
        in_game(),
    ));
    commands.spawn((
        PointLight {
            color: Color::srgb(1.0, 0.65, 0.3),
            intensity: 4_000_000.0,
            range: 14.0,
            shadows_enabled: false,
            ..default()
        },
        Transform::from_translation(at + Vec3::Y * 1.5),
        Blast { age: 0.0, kind: BlastPart::Flash, radius },
        in_game(),
    ));
}

/// Show explosions asked for by other systems.
fn show_requested_explosions(mut commands: Commands, assets: Res<GrenadeAssets>, mut requests: ResMut<Explosions>) {
    for (at, radius) in requests.0.drain(..) {
        spawn_blast_fx(&mut commands, &assets, at, radius);
    }
}

fn fade_blasts(
    mut commands: Commands,
    time: Res<Time>,
    mut blasts: Query<(Entity, &mut Blast, &mut Transform, Option<&mut PointLight>)>,
) {
    for (e, mut b, mut t, light) in &mut blasts {
        b.age += time.delta_secs();
        let (life, k) = match b.kind {
            BlastPart::Fireball => (0.45, b.age / 0.45),
            BlastPart::Shockwave => (0.6, b.age / 0.6),
            BlastPart::Flash => (0.35, b.age / 0.35),
        };
        if b.age >= life {
            commands.entity(e).despawn();
            continue;
        }
        let ease = 1.0 - (1.0 - k).powi(3);
        match b.kind {
            // Puffs up to about 1.6 tiles then shrinks away.
            BlastPart::Fireball => t.scale = Vec3::splat(0.2 + 1.6 * ease * if b.radius < BLAST_RADIUS { 1.3 } else { 1.0 }) * (1.0 - k * k),
            // Sweeps out to the edge of the blast radius.
            BlastPart::Shockwave => t.scale = Vec3::new(b.radius * ease, 1.0, b.radius * ease).max(Vec3::splat(0.2)),
            BlastPart::Flash => {
                if let Some(mut l) = light {
                    l.intensity = 4_000_000.0 * (1.0 - k).powi(2);
                }
            }
        }
    }
}

/// Maybe leave a grenade floating over a body at `body`.
pub fn maybe_drop_grenade(
    commands: &mut Commands,
    meshes: &mut Assets<Mesh>,
    materials: &mut Assets<StandardMaterial>,
    rng: &mut GameRng,
    body: Vec3,
) {
    if !rng.0.chance(DROP_CHANCE) {
        return;
    }
    spawn_pickup(commands, meshes, materials, body);
}

fn spawn_pickup(commands: &mut Commands, meshes: &mut Assets<Mesh>, materials: &mut Assets<StandardMaterial>, at: Vec3) {
    let body = meshes.add(Sphere::new(0.12));
    let lever = meshes.add(Cuboid::new(0.04, 0.13, 0.05));
    let ring = meshes.add(Torus::new(0.22, 0.27));
    let olive = materials.add(StandardMaterial {
        base_color: Color::srgb(0.30, 0.36, 0.17),
        perceptual_roughness: 0.6,
        ..default()
    });
    let metal = materials.add(StandardMaterial {
        base_color: Color::srgb(0.6, 0.6, 0.62),
        metallic: 0.9,
        perceptual_roughness: 0.3,
        ..default()
    });
    let glow = materials.add(StandardMaterial {
        base_color: Color::srgba(0.6, 1.0, 0.4, 0.6),
        emissive: LinearRgba::rgb(0.6, 1.8, 0.4),
        alpha_mode: AlphaMode::Blend,
        unlit: true,
        ..default()
    });
    let base_y = at.y + 0.75;
    let root = commands
        .spawn((
            Transform::from_xyz(at.x, base_y, at.z),
            Visibility::Hidden,
            GrenadePickup { base_y, phase: at.x * 0.7 + at.z },
            Name::new("Grenade"),
            in_game(),
        ))
        .id();
    commands.spawn((Mesh3d(body), MeshMaterial3d(olive), Transform::IDENTITY, ChildOf(root)));
    commands.spawn((Mesh3d(lever), MeshMaterial3d(metal), Transform::from_xyz(0.05, 0.12, 0.0).with_rotation(Quat::from_rotation_z(-0.3)), ChildOf(root)));
    commands.spawn((Mesh3d(ring), MeshMaterial3d(glow), Transform::IDENTITY, ChildOf(root)));
}

fn bob_pickups(time: Res<Time>, mut pickups: Query<(&GrenadePickup, &mut Transform)>) {
    let t = time.elapsed_secs();
    for (p, mut tf) in &mut pickups {
        tf.translation.y = p.base_y + (t * 2.2 + p.phase).sin() * 0.08;
        tf.rotation = Quat::from_rotation_y(t * 1.5 + p.phase);
    }
}

fn show_pickups(fog: Res<Fog>, mut pickups: Query<(&Transform, &mut Visibility), With<GrenadePickup>>) {
    for (t, mut vis) in &mut pickups {
        let want = if fog.is_explored(t.translation) {
            Visibility::Inherited
        } else {
            Visibility::Hidden
        };
        if *vis != want {
            *vis = want;
        }
    }
}

fn pick_up_grenades(
    mut commands: Commands,
    mut pouch: ResMut<GrenadePouch>,
    mut toast: ResMut<ToastRequest>,
    pickups: Query<(Entity, &Transform), With<GrenadePickup>>,
    units: Query<(&Faction, &Transform), (With<Unit>, Without<Dormant>, Without<GrenadePickup>)>,
) {
    for (e, t) in &pickups {
        if pouch.0 >= MAX_GRENADES {
            return;
        }
        let p = t.translation;
        let near = units.iter().any(|(f, ut)| *f == PLAYER_FACTION && flat_dist(ut.translation, p) < PICKUP_RADIUS);
        if near {
            pouch.0 += 1;
            toast.0 = Some(format!("Picked up a grenade ({}/{MAX_GRENADES})", pouch.0));
            commands.entity(e).despawn();
        }
    }
}

fn spawn_counter(mut commands: Commands) {
    commands.spawn((
        Text::new(""),
        TextFont {
            font_size: 16.0,
            ..default()
        },
        TextColor(Color::srgb(0.75, 0.95, 0.55)),
        Node {
            position_type: PositionType::Absolute,
            right: Val::Px(10.0),
            top: Val::Px(122.0),
            ..default()
        },
        GrenadeCounter,
        in_game(),
    ));
}

fn update_counter(
    pouch: Res<GrenadePouch>,
    aim: Res<GrenadeAim>,
    mut text: Single<&mut Text, With<GrenadeCounter>>,
) {
    let s = if aim.active {
        format!("Grenades: {}/{MAX_GRENADES}  AIMING: left click throw, right click cancel", pouch.0)
    } else {
        format!("Grenades: {}/{MAX_GRENADES}  (G)", pouch.0)
    };
    if text.0 != s {
        text.0 = s;
    }
}

#[cfg(test)]
mod tests {
    use super::*;

    #[test]
    fn blast_hits_everyone_in_radius_only() {
        let at = Vec3::new(10.0, 0.0, 10.0);
        let units = vec![
            (Vec3::new(12.0, 0.0, 10.0), Faction::Blue, 5.0),  // in range
            (Vec3::new(16.0, 0.0, 10.0), Faction::Blue, 5.0),  // too far
            (Vec3::new(10.0, 5.0, 11.0), Faction::Blue, 5.0),  // up a cliff
            (Vec3::new(10.5, 0.0, 10.0), Faction::Red, 5.0),   // friendly, in range
            (Vec3::new(9.0, 0.0, 14.0), Faction::Blue, 2.0),   // in range, dies
        ];
        let hit = blast_victims(at, &units);
        assert_eq!(hit.len(), if FRIENDLY_FIRE { 3 } else { 2 });
        assert!(hit.iter().any(|(_, _, left)| *left <= 0.0));
    }

    #[test]
    fn throw_is_capped_at_range() {
        let map = MapData::new(64);
        let to = landing_spot(&map, Vec3::new(10.0, 0.0, 10.0), Vec3::new(40.0, 0.0, 10.0));
        assert!((flat_dist(Vec3::new(10.0, 0.0, 10.0), to) - THROW_RANGE).abs() < 0.01);
    }
}
