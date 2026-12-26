//! Game speed: 0.25x, 0.5x, 1x, 2x, 3x or 4x.
//!
//! "1x" already runs the game clock at `BASE_SPEED` (twice the original
//! pace, which played better); the button multiplies on top of that.
//!
//! Scales the game clock (`Time<Virtual>`), which everything in the game runs
//! on: movement, projectiles, fire rates, AI timers, animations, crate drops.
//! The camera and menus run on real time, so they feel the same at any speed.
//! Click (or drag along) the slider in the top-right corner to jump to a
//! speed, or press - / = to step down / up.

use bevy::prelude::*;

use crate::state::{AppState, SetupSet, in_game};

pub struct SpeedPlugin;

impl Plugin for SpeedPlugin {
    fn build(&self, app: &mut App) {
        app.add_systems(OnEnter(AppState::InGame), spawn_speed_button.in_set(SetupSet::Spawn))
            .add_systems(OnExit(AppState::InGame), reset_speed)
            .add_systems(Update, (speed_input, update_label, paint_notches).chain().run_if(in_state(AppState::InGame)));
    }
}

pub const SPEEDS: [f32; 6] = [0.25, 0.5, 1.0, 2.0, 3.0, 4.0];
/// How fast "1x" runs the game clock (was 2, the first speed-up; then
/// brought back to 75% of that). Timers that should feel the same in
/// real seconds (crate drops, pursuit, minimap alerts) are scaled by this.
pub const BASE_SPEED: f32 = 1.5;
const DEFAULT: usize = 2;

#[derive(Component)]
struct SpeedButton;

#[derive(Component)]
struct SpeedLabel;

/// Which entry of `SPEEDS` is in use.
#[derive(Resource)]
pub struct GameSpeed(pub usize);

/// One stop on the speed slider.
#[derive(Component)]
struct SpeedNotch(usize);

const NOTCH_OFF: Color = Color::srgba(0.30, 0.07, 0.06, 0.9);
const NOTCH_HOVER: Color = Color::srgba(0.55, 0.15, 0.10, 0.95);
const NOTCH_ON: Color = Color::srgb(0.95, 0.35, 0.2);

fn spawn_speed_button(mut commands: Commands, mut time: ResMut<Time<Virtual>>) {
    commands.insert_resource(GameSpeed(DEFAULT));
    time.set_relative_speed(SPEEDS[DEFAULT] * BASE_SPEED);
    // A slider: the speed, and a stop for each setting to click (or drag
    // across) straight to.
    commands
        .spawn((
            Node {
                position_type: PositionType::Absolute,
                right: Val::Px(10.0),
                top: Val::Px(58.0),
                padding: UiRect::axes(Val::Px(8.0), Val::Px(5.0)),
                flex_direction: FlexDirection::Column,
                align_items: AlignItems::Center,
                row_gap: Val::Px(4.0),
                border: UiRect::all(Val::Px(1.0)),
                ..default()
            },
            BackgroundColor(Color::srgba(0.12, 0.04, 0.04, 0.85)),
            BorderColor::all(Color::srgb(0.95, 0.25, 0.15)),
            SpeedButton,
            in_game(),
        ))
        .with_children(|p| {
            p.spawn((
                Text::new("Speed: 1x"),
                TextFont {
                    font_size: 15.0,
                    ..default()
                },
                TextColor(Color::srgb(0.95, 0.92, 0.88)),
                SpeedLabel,
            ));
            p.spawn(Node { column_gap: Val::Px(3.0), ..default() }).with_children(|row| {
                for (i, s) in SPEEDS.iter().enumerate() {
                    row.spawn(Node {
                        flex_direction: FlexDirection::Column,
                        align_items: AlignItems::Center,
                        row_gap: Val::Px(2.0),
                        ..default()
                    })
                    .with_children(|stop| {
                        stop.spawn((
                            Button,
                            Node {
                                width: Val::Px(20.0),
                                height: Val::Px(12.0),
                                border: UiRect::all(Val::Px(1.0)),
                                ..default()
                            },
                            BackgroundColor(if i == DEFAULT { NOTCH_ON } else { NOTCH_OFF }),
                            BorderColor::all(Color::srgb(0.95, 0.25, 0.15)),
                            SpeedNotch(i),
                        ));
                        stop.spawn((
                            Text::new(if *s < 1.0 { format!("{s}") } else { format!("{s:.0}") }),
                            TextFont {
                                font_size: 10.0,
                                ..default()
                            },
                            TextColor(Color::srgb(0.85, 0.8, 0.75)),
                        ));
                    });
                }
            });
        });
}

fn reset_speed(mut time: ResMut<Time<Virtual>>) {
    time.set_relative_speed(1.0);
}

fn speed_input(
    keys: Res<ButtonInput<KeyCode>>,
    mouse: Res<ButtonInput<MouseButton>>,
    mut speed: ResMut<GameSpeed>,
    mut time: ResMut<Time<Virtual>>,
    notches: Query<(&Interaction, &SpeedNotch)>,
) {
    let mut index = speed.0;
    // Click a stop, or hold the button and drag along them.
    for (interaction, notch) in &notches {
        let dragging = *interaction == Interaction::Hovered && mouse.pressed(MouseButton::Left);
        if *interaction == Interaction::Pressed || dragging {
            index = notch.0;
        }
    }
    if keys.just_pressed(KeyCode::Equal) || keys.just_pressed(KeyCode::NumpadAdd) {
        index = (index + 1).min(SPEEDS.len() - 1);
    }
    if keys.just_pressed(KeyCode::Minus) || keys.just_pressed(KeyCode::NumpadSubtract) {
        index = index.saturating_sub(1);
    }
    if index != speed.0 {
        speed.0 = index;
        time.set_relative_speed(SPEEDS[index] * BASE_SPEED);
    }
}

/// Light up the stop in use (and the one under the mouse).
fn paint_notches(speed: Res<GameSpeed>, mut notches: Query<(&Interaction, &SpeedNotch, &mut BackgroundColor)>) {
    for (interaction, notch, mut bg) in &mut notches {
        let want = if notch.0 == speed.0 {
            NOTCH_ON
        } else if *interaction == Interaction::Hovered {
            NOTCH_HOVER
        } else {
            NOTCH_OFF
        };
        if bg.0 != want {
            bg.0 = want;
        }
    }
}

fn update_label(speed: Res<GameSpeed>, mut label: Single<&mut Text, With<SpeedLabel>>) {
    if speed.is_changed() {
        let s = SPEEDS[speed.0];
        label.0 = if s < 1.0 { format!("Speed: {s}x") } else { format!("Speed: {s:.0}x") };
    }
}
