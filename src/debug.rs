//! Developer helpers.
//!
//! - F12 saves a screenshot to `screenshots/`.
//! - Setting the environment variable RTS_AUTOSHOT=<path> saves a screenshot
//!   after a few seconds, prints the frame rate, and quits (used for testing).
//! - RTS_AUTOSTART=1 skips the main menu and starts mission 1 (for testing).
//! - The frame rate is shown in the top-right corner (toggle in Settings).

use bevy::diagnostic::{DiagnosticsStore, FrameTimeDiagnosticsPlugin};
use bevy::prelude::*;
use bevy::render::view::screenshot::{Screenshot, save_to_disk};

use crate::camera::RtsCamera;
use crate::state::{AppState, Settings};

pub struct DebugPlugin;

impl Plugin for DebugPlugin {
    fn build(&self, app: &mut App) {
        app.add_plugins(FrameTimeDiagnosticsPlugin::default())
            .add_systems(Startup, (spawn_fps_text, autostart))
            .add_systems(Update, (update_fps_text, screenshot_key, auto_screenshot));
    }
}

#[derive(Component)]
struct FpsText;

fn spawn_fps_text(mut commands: Commands) {
    commands.spawn((
        Text::new("FPS: --"),
        TextFont {
            font_size: 15.0,
            ..default()
        },
        TextColor(Color::srgba(1.0, 1.0, 0.6, 0.9)),
        Node {
            position_type: PositionType::Absolute,
            right: Val::Px(10.0),
            top: Val::Px(10.0),
            ..default()
        },
        FpsText,
        GlobalZIndex(100),
    ));
}

fn autostart(mut commands: Commands, mut next: ResMut<NextState<AppState>>) {
    // RTS_AUTOLOAD=<slot>: load that save straight away (testing).
    if let Some(save) = std::env::var("RTS_AUTOLOAD").ok().and_then(|s| s.parse().ok()).and_then(crate::save::read_slot) {
        commands.insert_resource(save.level);
        commands.insert_resource(crate::save::PendingLoad(save));
        next.set(AppState::Loading);
    } else if std::env::var("OA_TUTORIAL").is_ok() {
        commands.insert_resource(crate::state::CurrentLevel { faction: crate::units::Faction::Red, index: 0, tutorial: true });
        next.set(AppState::Loading);
    } else if let Ok(screen) = std::env::var("RTS_SCREEN") {
        // RTS_SCREEN=levels|settings|load: open that menu screen (testing).
        match screen.as_str() {
            "levels" => next.set(AppState::LevelSelect),
            "settings" => next.set(AppState::Settings),
            "load" => next.set(AppState::LoadMenu),
            _ => {}
        }
    } else if std::env::var("RTS_AUTOSTART").is_ok() {
        next.set(AppState::Loading);
    }
}

fn current_fps(diagnostics: &DiagnosticsStore) -> Option<f64> {
    diagnostics
        .get(&FrameTimeDiagnosticsPlugin::FPS)
        .and_then(|d| d.smoothed())
}

fn update_fps_text(
    diagnostics: Res<DiagnosticsStore>,
    settings: Res<Settings>,
    mut text: Single<(&mut Text, &mut Visibility), With<FpsText>>,
) {
    let (text, vis) = &mut *text;
    **vis = if settings.show_fps { Visibility::Inherited } else { Visibility::Hidden };
    if let Some(fps) = current_fps(&diagnostics) {
        text.0 = format!("FPS: {fps:.0}");
    }
}

fn screenshot_key(mut commands: Commands, keys: Res<ButtonInput<KeyCode>>) {
    if keys.just_pressed(KeyCode::F12) {
        let stamp = std::time::SystemTime::now()
            .duration_since(std::time::UNIX_EPOCH)
            .map(|d| d.as_secs())
            .unwrap_or(0);
        let path = format!("screenshots/shot-{stamp}.png");
        let _ = std::fs::create_dir_all("screenshots");
        commands
            .spawn(Screenshot::primary_window())
            .observe(save_to_disk(path));
    }
}

fn auto_screenshot(
    mut commands: Commands,
    time: Res<Time>,
    diagnostics: Res<DiagnosticsStore>,
    mut state: Local<u8>,
    mut exit: MessageWriter<AppExit>,
    mut camera: Option<Single<(&mut RtsCamera, &mut Projection)>>,
    mut units: Query<(&crate::units::Unit, &mut Transform)>,
    mut save_request: Option<ResMut<crate::save::SaveRequest>>,
) {
    let Ok(path) = std::env::var("RTS_AUTOSHOT") else {
        return;
    };
    let t = time.elapsed_secs();
    // Optional camera override for test shots: RTS_SHOT_VIEW="x,z,zoom".
    if let Ok(view) = std::env::var("RTS_SHOT_VIEW") {
        let v: Vec<f32> = view.split(',').filter_map(|s| s.trim().parse().ok()).collect();
        if let ([x, z, zoom], Some(cam)) = (v.as_slice(), camera.as_mut()) {
            cam.0.focus = Vec3::new(*x, 0.0, *z);
            cam.0.zoom = *zoom;
            if let Projection::Orthographic(o) = cam.1.as_mut() {
                o.scaling_mode = bevy::camera::ScalingMode::FixedVertical { viewport_height: *zoom };
            }
        }
    }
    // Optional hero teleport for test shots: RTS_SHOT_HERO="x,z".
    if let Ok(pos) = std::env::var("RTS_SHOT_HERO") {
        let v: Vec<f32> = pos.split(',').filter_map(|s| s.trim().parse().ok()).collect();
        if let [x, z] = v.as_slice() {
            if t > 2.0 && *state == 0 {
                for (unit, mut tf) in &mut units {
                    if unit.kind == crate::units::UnitKind::Hero {
                        tf.translation.x = *x;
                        tf.translation.z = *z;
                    }
                }
            }
        }
    }
    // RTS_TEST_SAVE=<slot>: save into that slot just before the screenshot.
    if *state == 0 && t > 7.0 && t < 7.5 {
        if let Some(slot) = std::env::var("RTS_TEST_SAVE").ok().and_then(|s| s.parse().ok()) {
            if let Some(req) = save_request.as_mut() {
                req.0 = Some(slot);
            }
        }
    }
    if *state == 0 && t > 8.0 {
        *state = 1;
        commands
            .spawn(Screenshot::primary_window())
            .observe(save_to_disk(path));
        println!("AUTOSHOT fps={:?}", current_fps(&diagnostics));
    } else if *state == 1 && t > 11.0 {
        *state = 2;
        exit.write(AppExit::Success);
    }
}


