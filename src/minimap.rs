//! Minimap in the bottom-left corner.
//!
//! Drawn in the same diamond orientation as the main view (north-east at the
//! top). Shows explored terrain, your units (bright red), other units you can
//! currently see, and the camera's view rectangle.
//!
//! Left click: select the unit under the cursor if there is one, otherwise
//! move the camera there. Right click: order the selection to move there.

use bevy::asset::RenderAssetUsages;
use bevy::image::ImageSampler;
use bevy::prelude::*;
use bevy::render::render_resource::{Extent3d, TextureDimension, TextureFormat};
use bevy::window::PrimaryWindow;

use crate::camera::RtsCamera;
use crate::crates::Crate;
use crate::fog::{Dormant, Fog};
use crate::hud::{PANEL_BOTTOM, PanelHeight};
use crate::map::{Ground, MapData};
use crate::selection::PLAYER_FACTION;
use crate::state::{AppState, SetupSet, in_game, not_paused};
use crate::units::{Faction, Path, Selected, Unit, plan_path};

pub struct MinimapPlugin;

impl Plugin for MinimapPlugin {
    fn build(&self, app: &mut App) {
        app.init_resource::<Engagements>()
            .add_systems(OnEnter(AppState::InGame), (spawn_minimap, clear_engagements).in_set(SetupSet::Spawn))
            .add_systems(Update, draw_engagements.run_if(in_state(AppState::InGame)))
            .add_systems(
                Update,
                (redraw_minimap, minimap_clicks.run_if(not_paused)).run_if(in_state(AppState::InGame)),
            );
    }
}

/// On-screen size of the minimap in pixels (2:1 diamond).
pub const MINIMAP_W: f32 = 320.0;
pub const MINIMAP_H: f32 = 160.0;
pub const MINIMAP_MARGIN: f32 = 10.0;
/// How close (in tiles) a click must be to a unit to select it.
const CLICK_PICK_TILES: f32 = 2.5;

#[derive(Resource)]
struct Minimap {
    image: Handle<Image>,
    /// Image size in pixels: (2 * map size) x (map size).
    w: usize,
    h: usize,
}

/// Is the mouse over the minimap or the selection panel above it?
/// (Clicks there shouldn't also hit the world.)
pub fn cursor_over_hud(window: &Window, panel: &PanelHeight) -> bool {
    let Some(c) = window.cursor_position() else {
        return false;
    };
    if minimap_uv(window, c).is_some() {
        return true;
    }
    let left = MINIMAP_MARGIN - 4.0;
    let bottom = window.height() - PANEL_BOTTOM;
    c.x >= left && c.x <= left + MINIMAP_W + 8.0 && c.y <= bottom && c.y >= bottom - panel.0
}

/// Cursor position as (0..1, 0..1) across the minimap's bounding box.
fn minimap_uv(window: &Window, cursor: Vec2) -> Option<Vec2> {
    let left = MINIMAP_MARGIN;
    let top = window.height() - MINIMAP_MARGIN - MINIMAP_H;
    let uv = Vec2::new((cursor.x - left) / MINIMAP_W, (cursor.y - top) / MINIMAP_H);
    (uv.x >= 0.0 && uv.x <= 1.0 && uv.y >= 0.0 && uv.y <= 1.0).then_some(uv)
}

/// Diamond projection: map (x, z) -> minimap pixel (u, v), and back.
/// North-east corner (s, 0) is top-centre, south-west (0, s) bottom-centre.
fn world_to_mini(x: f32, z: f32, s: f32) -> Vec2 {
    Vec2::new(x + z, (s - x + z) / 2.0)
}

fn mini_to_world(u: f32, v: f32, s: f32) -> Vec2 {
    Vec2::new((u + s - 2.0 * v) / 2.0, (u - s + 2.0 * v) / 2.0)
}

fn uv_to_world(uv: Vec2, s: f32) -> Vec2 {
    mini_to_world(uv.x * 2.0 * s, uv.y * s, s)
}

fn spawn_minimap(mut commands: Commands, map: Res<MapData>, mut images: ResMut<Assets<Image>>) {
    let (w, h) = (map.size * 2, map.size);
    let mut image = Image::new_fill(
        Extent3d {
            width: w as u32,
            height: h as u32,
            depth_or_array_layers: 1,
        },
        TextureDimension::D2,
        &[0, 0, 0, 0],
        TextureFormat::Rgba8UnormSrgb,
        RenderAssetUsages::default(),
    );
    image.sampler = ImageSampler::nearest();
    let handle = images.add(image);

    // Frame behind the minimap.
    commands
        .spawn((
            Node {
                position_type: PositionType::Absolute,
                left: Val::Px(MINIMAP_MARGIN - 4.0),
                bottom: Val::Px(MINIMAP_MARGIN - 4.0),
                width: Val::Px(MINIMAP_W + 8.0),
                height: Val::Px(MINIMAP_H + 8.0),
                padding: UiRect::all(Val::Px(4.0)),
                ..default()
            },
            BackgroundColor(Color::srgba(0.05, 0.05, 0.06, 0.85)),
            MinimapFrame,
            in_game(),
        ))
        .with_children(|p| {
            p.spawn((
                ImageNode::new(handle.clone()),
                Node {
                    width: Val::Px(MINIMAP_W),
                    height: Val::Px(MINIMAP_H),
                    ..default()
                },
            ));
        });
    commands.insert_resource(Minimap { image: handle, w, h });
}

fn ground_rgb(g: Ground) -> [f32; 3] {
    match g {
        Ground::Grass => [0.65, 0.48, 0.29],
        Ground::Forest => [0.37, 0.34, 0.18],
        Ground::Plateau => [0.55, 0.52, 0.36],
        Ground::Ramp => [0.50, 0.42, 0.30],
    }
}

fn redraw_minimap(
    time: Res<Time>,
    mut timer: Local<f32>,
    minimap: Res<Minimap>,
    mut images: ResMut<Assets<Image>>,
    map: Res<MapData>,
    fog: Res<Fog>,
    units: Query<(&Faction, &GlobalTransform, Has<Selected>, Has<Dormant>), With<Unit>>,
    camera: Single<(&RtsCamera, &Projection, &Camera)>,
    crates: Query<&GlobalTransform, With<Crate>>,
) {
    // A few updates a second is plenty.
    *timer -= time.delta_secs();
    if *timer > 0.0 {
        return;
    }
    *timer = 0.2;

    let Some(image) = images.get_mut(&minimap.image) else {
        return;
    };
    let Some(data) = image.data.as_mut() else {
        return;
    };
    let s = map.size_f();
    let (w, h) = (minimap.w, minimap.h);
    let put = |data: &mut Vec<u8>, u: i32, v: i32, rgb: [f32; 3]| {
        if u >= 0 && v >= 0 && (u as usize) < w && (v as usize) < h {
            let i = (v as usize * w + u as usize) * 4;
            data[i] = (rgb[0] * 255.0) as u8;
            data[i + 1] = (rgb[1] * 255.0) as u8;
            data[i + 2] = (rgb[2] * 255.0) as u8;
            data[i + 3] = 255;
        }
    };

    // Terrain, shaded by fog.
    for v in 0..h {
        for u in 0..w {
            let p = mini_to_world(u as f32 + 0.5, v as f32 + 0.5, s);
            let i = (v * w + u) * 4;
            if p.x < 0.0 || p.y < 0.0 || p.x >= s || p.y >= s {
                data[i..i + 4].copy_from_slice(&[0, 0, 0, 0]);
                continue;
            }
            let t = map.tile_of(Vec3::new(p.x, 0.0, p.y));
            let ti = map.idx(t);
            let shade = if fog.cheat || fog.visible[ti] {
                1.0
            } else if fog.explored[ti] {
                0.45
            } else {
                0.0
            };
            let mut rgb = ground_rgb(map.ground[ti]);
            if map.blocked[ti] && map.ground[ti] != Ground::Forest {
                rgb = [0.18, 0.32, 0.15]; // lone trees / wrecks
            }
            put(data, u as i32, v as i32, rgb.map(|c| c * shade));
        }
    }

    // Crates you've found, as gold squares.
    for t in &crates {
        let p = t.translation();
        if !fog.is_explored(p) {
            continue;
        }
        let m = world_to_mini(p.x, p.z, s);
        for du in -1..=1 {
            for dv in -1..=1 {
                put(data, m.x as i32 + du, m.y as i32 + dv, [1.0, 0.82, 0.2]);
            }
        }
    }

    // Units as small dots.
    for (faction, transform, selected, dormant) in &units {
        let p = transform.translation();
        let own = *faction == PLAYER_FACTION && !dormant;
        if !own && !fog.is_visible(p) {
            continue;
        }
        let rgb = match (own, selected, faction) {
            (true, true, _) => [1.0, 1.0, 1.0],
            (true, false, _) => [1.0, 0.15, 0.1],
            (false, _, Faction::Red) => [1.0, 0.15, 0.1],
            (false, _, Faction::Blue) => [0.2, 0.45, 1.0],
            (false, _, Faction::Green) => [0.2, 0.9, 0.3],
        };
        let m = world_to_mini(p.x, p.z, s);
        for (du, dv) in [(0, 0), (1, 0), (-1, 0), (0, 1), (0, -1)] {
            put(data, m.x as i32 + du, m.y as i32 + dv, rgb);
        }
    }

    // Camera view rectangle. On the minimap the view is an axis-aligned box:
    // the screen's width runs along the minimap's u axis and its height
    // (stretched by the camera tilt) along v.
    let (rts, projection, cam) = *camera;
    if let (Projection::Orthographic(o), Some(vp)) = (projection, cam.logical_viewport_size()) {
        let view_h = match o.scaling_mode {
            bevy::camera::ScalingMode::FixedVertical { viewport_height } => viewport_height,
            _ => rts.zoom,
        };
        let view_w = view_h * vp.x / vp.y;
        let mut half_u = view_w * std::f32::consts::SQRT_2 / 2.0;
        let mut half_v = view_h * 3f32.sqrt() / std::f32::consts::SQRT_2 / 2.0;
        // Turned a quarter (Q / E): the view's box lies the other way round.
        if rts.quarter_turns() % 2 == 1 {
            std::mem::swap(&mut half_u, &mut half_v);
        }
        let c = world_to_mini(rts.focus.x, rts.focus.z, s);
        let (u0, u1) = ((c.x - half_u) as i32, (c.x + half_u) as i32);
        let (v0, v1) = ((c.y - half_v) as i32, (c.y + half_v) as i32);
        let white = [0.95, 0.95, 0.95];
        for u in u0..=u1 {
            put(data, u, v0, white);
            put(data, u, v1, white);
        }
        for v in v0..=v1 {
            put(data, u0, v, white);
            put(data, u1, v, white);
        }
    }
}

fn minimap_clicks(
    mut commands: Commands,
    mouse: Res<ButtonInput<MouseButton>>,
    keys: Res<ButtonInput<KeyCode>>,
    window: Single<&Window, With<PrimaryWindow>>,
    map: Res<MapData>,
    mut camera: Single<&mut RtsCamera>,
    units: Query<(Entity, &Faction, &Transform, Has<Selected>), (With<Unit>, Without<Dormant>, Without<crate::units::Npc>)>,
    mut pressed_here: Local<bool>,
) {
    let left = mouse.just_pressed(MouseButton::Left);
    let right = mouse.just_pressed(MouseButton::Right);
    if !mouse.pressed(MouseButton::Left) {
        *pressed_here = false;
    }
    // Holding the left button and dragging scrolls the camera around the map
    // (only if the press started on the minimap).
    let drag = *pressed_here && !left;
    if !(left || right || drag) {
        return;
    }
    let Some(cursor) = window.cursor_position() else {
        return;
    };
    let Some(uv) = minimap_uv(&window, cursor) else {
        return;
    };
    if left {
        *pressed_here = true;
    }
    let s = map.size_f();
    let p = uv_to_world(uv, s);
    if p.x < 0.0 || p.y < 0.0 || p.x >= s || p.y >= s {
        return;
    }
    let target = Vec3::new(p.x, map.height_at(p.x, p.y), p.y);

    if left {
        // Clicked right on one of your units? Select it.
        let picked = units
            .iter()
            .filter(|(_, f, _, _)| **f == PLAYER_FACTION)
            .map(|(e, _, t, _)| (e, Vec2::new(t.translation.x, t.translation.z).distance(p)))
            .filter(|(_, d)| *d < CLICK_PICK_TILES)
            .min_by(|a, b| a.1.total_cmp(&b.1));
        if let Some((e, _)) = picked {
            let additive = keys.pressed(KeyCode::ShiftLeft) || keys.pressed(KeyCode::ShiftRight);
            if !additive {
                for (other, _, _, selected) in &units {
                    if selected && other != e {
                        commands.entity(other).remove::<Selected>();
                    }
                }
            }
            commands.entity(e).insert(Selected);
            return;
        }
    }
    if left || drag {
        camera.focus = Vec3::new(p.x, 0.0, p.y);
    }
    if right {
        for (e, _, t, selected) in &units {
            if selected {
                commands.entity(e).remove::<(crate::attack::AttackOrder, crate::trees::TreeOrder, crate::morale::Fleeing, crate::morale::Investigating, crate::selection::Waypoints)>();
                match plan_path(&map, t.translation, target) {
                    Some(path) => commands.entity(e).insert(path),
                    None => commands.entity(e).remove::<Path>(),
                };
            }
        }
    }
}

// ------------------------------------------------------------ engagements

/// The minimap's backing panel (engagement frames are drawn on top of it).
#[derive(Component)]
struct MinimapFrame;

/// Shots within this many tiles of a zone's centre count towards that zone.
const ZONE_MERGE: f32 = 10.0;
/// A zone stays bright this long after the last shot...
const ZONE_HOLD: f32 = 7.0 * crate::speed::BASE_SPEED;
/// ...then fades out, gone at 10 seconds.
const ZONE_GONE: f32 = 10.0 * crate::speed::BASE_SPEED;
/// On-screen size of a zone frame, in pixels.
const ZONE_PX: f32 = 24.0;

struct Zone {
    center: Vec2,
    /// Game time of the most recent shot or hit here.
    last: f32,
    started: f32,
    node: Option<Entity>,
}

/// Places where fighting is going on, flagged on the minimap.
#[derive(Resource, Default)]
pub struct Engagements {
    zones: Vec<Zone>,
}

impl Engagements {
    /// Note a shot fired or a hit taken at `p` at game time `now`.
    pub fn report(&mut self, p: Vec3, now: f32) {
        let p = Vec2::new(p.x, p.z);
        if let Some(z) = self.zones.iter_mut().find(|z| z.center.distance(p) < ZONE_MERGE) {
            z.last = now;
            // Drift a little towards the action so the frame follows a moving fight.
            z.center = z.center.lerp(p, 0.1);
        } else {
            self.zones.push(Zone {
                center: p,
                last: now,
                started: now,
                node: None,
            });
        }
    }
}

fn clear_engagements(mut engagements: ResMut<Engagements>) {
    engagements.zones.clear();
}

/// Pulsing red frames over each zone, fading out 10 s after its last shot.
fn draw_engagements(
    mut commands: Commands,
    time: Res<Time>,
    map: Res<MapData>,
    mut engagements: ResMut<Engagements>,
    frame: Single<Entity, With<MinimapFrame>>,
    mut nodes: Query<(&mut Node, &mut BorderColor, &mut BackgroundColor), Without<MinimapFrame>>,
) {
    let now = time.elapsed_secs();
    let s = map.size_f();
    let px = MINIMAP_W / (2.0 * s);
    engagements.zones.retain_mut(|z| {
        let since = now - z.last;
        if since >= ZONE_GONE {
            if let Some(n) = z.node {
                commands.entity(n).despawn();
            }
            return false;
        }
        let node = *z.node.get_or_insert_with(|| {
            commands
                .spawn((
                    Node {
                        position_type: PositionType::Absolute,
                        border: UiRect::all(Val::Px(2.0)),
                        ..default()
                    },
                    BorderColor::all(Color::NONE),
                    BackgroundColor(Color::NONE),
                    ChildOf(*frame),
                ))
                .id()
        });
        let Ok((mut n, mut border, mut bg)) = nodes.get_mut(node) else {
            return true;
        };
        let fade = if since < ZONE_HOLD {
            1.0
        } else {
            1.0 - (since - ZONE_HOLD) / (ZONE_GONE - ZONE_HOLD)
        };
        // Throb while shots are still flying, settle once it goes quiet.
        let active = (1.0 - since / (2.0 * crate::speed::BASE_SPEED)).clamp(0.0, 1.0);
        let pulse = ((now - z.started) * 6.0 / crate::speed::BASE_SPEED).sin() * 0.5 + 0.5;
        let size = ZONE_PX + pulse * 6.0 * active + (1.0 - (now - z.started).min(0.6) / 0.6) * 20.0;
        let m = world_to_mini(z.center.x, z.center.y, s) * px;
        n.left = Val::Px(4.0 + m.x - size / 2.0);
        n.top = Val::Px(4.0 + m.y - size / 2.0);
        n.width = Val::Px(size);
        n.height = Val::Px(size);
        let a = fade * (0.65 + 0.35 * pulse * active.max(0.3));
        *border = BorderColor::all(Color::srgba(1.0, 0.2, 0.1, a));
        bg.0 = Color::srgba(1.0, 0.25, 0.1, 0.12 * fade);
        true
    });
}


