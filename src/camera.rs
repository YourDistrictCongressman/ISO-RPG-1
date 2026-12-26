//! Isometric RTS camera: orthographic, WASD / edge scroll, wheel zoom, and
//! Q / E to turn the view round in 90° steps.

use bevy::camera::ScalingMode;
use bevy::input::mouse::AccumulatedMouseScroll;
use bevy::prelude::*;
use bevy::render::view::NoIndirectDrawing;
use bevy::window::PrimaryWindow;

use crate::level::LevelLayout;
use crate::state::{AppState, SetupSet, Settings, in_game};
use crate::map::MapData;

pub struct CameraPlugin;

impl Plugin for CameraPlugin {
    fn build(&self, app: &mut App) {
        app.add_systems(OnEnter(AppState::InGame), spawn_camera.in_set(SetupSet::Spawn))
            .add_systems(
                Update,
                (rotate_camera, move_camera, zoom_camera, apply_graphics).chain().run_if(in_state(AppState::InGame)),
            );
    }
}

/// Direction from the focus point to the camera. (-1, 1, 1) gives a true
/// isometric view from the south-west.
const CAMERA_OFFSET: Vec3 = Vec3::new(-60.0, 60.0, 60.0);
const MIN_ZOOM: f32 = 8.0;
const MAX_ZOOM: f32 = 60.0;
const EDGE_SCROLL_PX: f32 = 8.0;

#[derive(Component)]
pub struct RtsCamera {
    /// Point on the ground the camera is centred on.
    pub focus: Vec3,
    /// Visible world height of the view, in tiles.
    pub zoom: f32,
    /// Quarter turns of the view (Q / E), and the angle it's easing to it.
    pub quarter: i32,
    pub angle: f32,
}

impl RtsCamera {
    /// Where the camera sits relative to the point it looks at.
    pub fn offset(&self) -> Vec3 {
        Quat::from_rotation_y(self.angle) * CAMERA_OFFSET
    }
    /// The view's quarter turns, 0..4.
    pub fn quarter_turns(&self) -> i32 {
        self.quarter.rem_euclid(4)
    }
}

/// How fast the view turns (radians per real second).
const TURN_SPEED: f32 = 7.0;

fn rotate_camera(keys: Res<ButtonInput<KeyCode>>, time: Res<Time<Real>>, mut cam: Single<&mut RtsCamera>) {
    if keys.just_pressed(KeyCode::KeyQ) {
        cam.quarter -= 1;
    }
    if keys.just_pressed(KeyCode::KeyE) {
        cam.quarter += 1;
    }
    let goal = cam.quarter as f32 * std::f32::consts::FRAC_PI_2;
    let step = TURN_SPEED * time.delta_secs();
    let d = goal - cam.angle;
    cam.angle = if d.abs() <= step { goal } else { cam.angle + d.signum() * step };
}

/// The shadow-casting sun, so the graphics setting can switch its shadows.
#[derive(Component)]
pub struct Sun;

/// Apply the graphics setting as soon as it changes, even mid-mission.
fn apply_graphics(
    mut commands: Commands,
    settings: Res<Settings>,
    cams: Query<Entity, With<RtsCamera>>,
    mut suns: Query<&mut DirectionalLight, With<Sun>>,
) {
    if !settings.is_changed() {
        return;
    }
    for cam in &cams {
        commands.entity(cam).insert(if settings.low_graphics { Msaa::Off } else { Msaa::default() });
    }
    for mut sun in &mut suns {
        if sun.shadows_enabled == settings.low_graphics {
            sun.shadows_enabled = !settings.low_graphics;
        }
    }
}

/// On-screen "up" and "right" directions projected onto the ground, for a
/// view turned by `angle` (0: looking north-east).
pub fn screen_axes(angle: f32) -> (Vec3, Vec3) {
    let turn = Quat::from_rotation_y(angle);
    let up = turn * Vec3::new(1.0, 0.0, -1.0).normalize(); // towards north-east
    let right = turn * Vec3::new(1.0, 0.0, 1.0).normalize(); // towards south-east
    (up, right)
}

fn spawn_camera(mut commands: Commands, layout: Res<LevelLayout>, settings: Res<Settings>) {
    // Start centred on the hero.
    let focus = Vec3::new(layout.hero_start.x, 0.0, layout.hero_start.z);
    let zoom = 24.0;
    let cam = commands.spawn((
        Camera3d::default(),
        Projection::from(OrthographicProjection {
            scaling_mode: ScalingMode::FixedVertical {
                viewport_height: zoom,
            },
            ..OrthographicProjection::default_3d()
        }),
        Transform::from_translation(focus + CAMERA_OFFSET).looking_at(focus, Vec3::Y),
        RtsCamera { focus, zoom, quarter: 0, angle: 0.0 },
        // Indirect (GPU-driven) drawing crashes on Windows' software renderer,
        // which is what runs on a headless/RDP machine. Plain drawing is plenty here.
        NoIndirectDrawing,
        in_game(),
    )).id();
    if settings.low_graphics {
        commands.entity(cam).insert(Msaa::Off);
    }
}

fn move_camera(
    keys: Res<ButtonInput<KeyCode>>,
    // Real time, so the camera still scrolls while the game is paused.
    time: Res<Time<Real>>,
    settings: Res<Settings>,
    map: Res<MapData>,
    window: Single<&Window, With<PrimaryWindow>>,
    mut cam: Single<(&mut Transform, &mut RtsCamera)>,
) {
    let (up, right) = screen_axes(cam.1.angle);
    let mut dir = Vec3::ZERO;
    if keys.pressed(KeyCode::KeyW) || keys.pressed(KeyCode::ArrowUp) {
        dir += up;
    }
    if keys.pressed(KeyCode::KeyS) || keys.pressed(KeyCode::ArrowDown) {
        dir -= up;
    }
    if keys.pressed(KeyCode::KeyD) || keys.pressed(KeyCode::ArrowRight) {
        dir += right;
    }
    if keys.pressed(KeyCode::KeyA) || keys.pressed(KeyCode::ArrowLeft) {
        dir -= right;
    }

    // Edge scrolling, like the classics.
    if let Some(p) = window.cursor_position().filter(|_| settings.edge_scroll) {
        let (w, h) = (window.width(), window.height());
        if p.x <= EDGE_SCROLL_PX {
            dir -= right;
        }
        if p.x >= w - EDGE_SCROLL_PX {
            dir += right;
        }
        if p.y <= EDGE_SCROLL_PX {
            dir += up;
        }
        if p.y >= h - EDGE_SCROLL_PX {
            dir -= up;
        }
    }

    let (transform, rts) = &mut *cam;
    if dir != Vec3::ZERO {
        // Pan faster when zoomed out.
        let speed = rts.zoom * 1.2 * settings.scroll_speed;
        rts.focus += dir.normalize() * speed * time.delta_secs();
        rts.focus = map.clamp(rts.focus);
    }
    *transform.as_mut() = Transform::from_translation(rts.focus + rts.offset()).looking_at(rts.focus, Vec3::Y);
}

fn zoom_camera(
    scroll: Res<AccumulatedMouseScroll>,
    mut cam: Single<(&mut Projection, &mut RtsCamera)>,
) {
    if scroll.delta.y == 0.0 {
        return;
    }
    let (projection, rts) = &mut *cam;
    rts.zoom = (rts.zoom * (1.0 - scroll.delta.y.signum() * 0.1)).clamp(MIN_ZOOM, MAX_ZOOM);
    if let Projection::Orthographic(ortho) = projection.as_mut() {
        ortho.scaling_mode = ScalingMode::FixedVertical {
            viewport_height: rts.zoom,
        };
    }
}
