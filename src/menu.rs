//! Menus: main menu, campaign level select, settings, load game, and the
//! in-game pause menu (Esc).

use bevy::prelude::*;

use crate::level::LevelOutcome;
use crate::save::{PendingLoad, SaveMessage, SaveRequest, read_slot, slot_summary, SAVE_SLOTS};
use crate::state::{
    AppState, CurrentLevel, LEVELS_PER_CAMPAIGN, Paused, Progress, Settings, faction_playable,
    in_game, mission_exists, mission_name,
};
use crate::units::Faction;

pub struct MenuPlugin;

impl Plugin for MenuPlugin {
    fn build(&self, app: &mut App) {
        app.add_systems(OnEnter(AppState::MainMenu), spawn_main_menu)
            .add_systems(OnEnter(AppState::LevelSelect), spawn_level_select)
            .add_systems(OnEnter(AppState::Settings), spawn_settings)
            .add_systems(OnEnter(AppState::LoadMenu), spawn_load_menu)
            .add_systems(
                Update,
                (
                    button_colors,
                    handle_buttons,
                    update_setting_labels,
                    update_save_message,
                    toggle_pause.run_if(in_state(AppState::InGame)),
                ),
            );
    }
}

/// What a button does when clicked.
#[derive(Component, Clone, Copy, PartialEq, Debug)]
pub enum MenuAction {
    Campaign,
    OpenLoadMenu,
    OpenSettings,
    Quit,
    BackToMainMenu,
    StartMission(Faction, usize),
    /// The training range: from the first station, or carrying on.
    StartTutorial { from_start: bool },
    LoadSlot(usize),
    SaveSlot(usize),
    ToggleLowGraphics,
    ToggleEdgeScroll,
    ScrollSpeed(i32),
    ToggleFps,
    ToggleForceAttack,
    ToggleMultiPath,
    ToggleAutoReveal,
    ToggleAutoDiscover,
    /// Crate drops: seconds between them, and the most on the map.
    CrateInterval(i8),
    MaxCrates(i8),
    /// Raise or lower a crate reward's weight (0 = off .. 4).
    CrateWeight(crate::state::CrateReward, i8),
    Resume,
    /// Open settings from the pause menu, and go back to it.
    PauseSettings,
    PauseBack,
    Restart,
    QuitToMenu,
    FinishMission,
    /// Greyed out, does nothing (e.g. "coming soon").
    Disabled,
}

const BUTTON: Color = Color::srgb(0.23, 0.16, 0.12);
const BUTTON_HOVER: Color = Color::srgb(0.72, 0.23, 0.06);
const BUTTON_PRESS: Color = Color::srgb(0.65, 0.18, 0.12);
const BUTTON_DISABLED: Color = Color::srgb(0.16, 0.16, 0.17);
const TEXT: Color = Color::srgb(0.95, 0.92, 0.88);
const TEXT_DIM: Color = Color::srgb(0.5, 0.5, 0.52);
const ACCENT: Color = Color::srgb(1.0, 0.40, 0.09);

/// Labels that show a setting's current value.
#[derive(Component, Clone, Copy)]
enum SettingLabel {
    Graphics,
    EdgeScroll,
    ScrollSpeed,
    Fps,
    ForceAttack,
    MultiPath,
    AutoReveal,
    AutoDiscover,
    CrateInterval,
    MaxCrates,
    Crate(crate::state::CrateReward),
}

/// The pause menu overlay.
#[derive(Component)]
struct PauseMenu;

/// The settings panel shown over a paused mission.
#[derive(Component)]
struct PauseSettingsPanel;

/// Text showing the result of the last save.
#[derive(Component)]
struct SaveMessageText;

// ------------------------------------------------------------- building blocks

/// A standard menu button.
pub fn spawn_button(p: &mut ChildSpawnerCommands, label: &str, action: MenuAction) {
    spawn_button_sized(p, label, action, 340.0);
}

fn spawn_button_sized(p: &mut ChildSpawnerCommands, label: &str, action: MenuAction, width: f32) {
    let disabled = action == MenuAction::Disabled;
    p.spawn((
        Button,
        Node {
            width: Val::Px(width),
            height: Val::Px(44.0),
            justify_content: JustifyContent::Center,
            align_items: AlignItems::Center,
            ..default()
        },
        BackgroundColor(if disabled { BUTTON_DISABLED } else { BUTTON }),
        action,
    ))
    .with_children(|b| {
        b.spawn((
            Text::new(label),
            TextFont {
                font_size: 20.0,
                ..default()
            },
            TextColor(if disabled { TEXT_DIM } else { TEXT }),
        ));
    });
}

fn title(p: &mut ChildSpawnerCommands, text: &str, size: f32, color: Color) {
    p.spawn((
        Text::new(text),
        TextFont {
            font_size: size,
            ..default()
        },
        TextColor(color),
        TextLayout::new_with_justify(Justify::Center),
    ));
}

/// A full-screen menu screen with its own camera, cleaned up when we leave `state`.
fn screen(commands: &mut Commands, state: AppState, build: impl FnOnce(&mut ChildSpawnerCommands)) {
    commands.spawn((Camera2d, DespawnOnExit(state)));
    commands
        .spawn((
            Node {
                width: Val::Percent(100.0),
                height: Val::Percent(100.0),
                flex_direction: FlexDirection::Column,
                justify_content: JustifyContent::Center,
                align_items: AlignItems::Center,
                row_gap: Val::Px(12.0),
                ..default()
            },
            BackgroundColor(Color::srgb(0.06, 0.05, 0.05)),
            DespawnOnExit(state),
        ))
        .with_children(build);
}

// ------------------------------------------------------------------ screens

fn spawn_main_menu(mut commands: Commands, assets: Res<AssetServer>) {
    commands.spawn((Camera2d, DespawnOnExit(AppState::MainMenu)));
    commands.spawn((
        Node { width: Val::Percent(100.), height: Val::Percent(100.),
            align_items: AlignItems::Center, overflow: Overflow::clip(), ..default() },
        BackgroundColor(Color::srgb(0.063,0.068,0.071)),
        DespawnOnExit(AppState::MainMenu),
    )).with_children(|root| {
        root.spawn(Node {
            width: Val::Percent(33.), min_width: Val::Px(300.), height:Val::Percent(100.),
            flex_shrink:0., flex_direction:FlexDirection::Column,
            justify_content:JustifyContent::Center, align_items:AlignItems::Center,
            row_gap:Val::Px(10.), ..default()
        }).with_children(|p| {
            title(p,"R E D    C A M P A I G N",14.,Color::srgb(0.89,0.74,0.48));
            title(p,"ORANGE",60.,ACCENT);
            title(p,"ALARM",60.,TEXT);
            p.spawn(Node {height:Val::Px(16.),..default()});
            for (label,action) in [
                ("Field training", MenuAction::StartTutorial {from_start:true}),
                ("01    Ambush", MenuAction::StartMission(Faction::Red,0)),
                ("Campaign", MenuAction::Campaign),
                ("Load game",MenuAction::OpenLoadMenu),
                ("Settings",MenuAction::OpenSettings),
                ("Quit",MenuAction::Quit),
            ] { spawn_button_sized(p,label,action,258.); }
        });
        root.spawn((Node {flex_grow:1.,height:Val::Percent(100.),overflow:Overflow::clip(),
            justify_content:JustifyContent::Center,align_items:AlignItems::Center,..default()},
            BackgroundColor(Color::srgb(0.063,0.068,0.071)))).with_children(|panel| {
            panel.spawn((ImageNode::new(assets.load("roster.png")),
                Node {height:Val::Percent(100.),aspect_ratio:Some(1.5),flex_shrink:0.,..default()}));
        });
    });
}

fn spawn_level_select(mut commands: Commands, progress: Res<Progress>) {
    screen(&mut commands, AppState::LevelSelect, |p| {
        title(p, "CAMPAIGN", 48.0, ACCENT);
        // Faction choice. Only Red is playable for now.
        p.spawn(Node {
            column_gap: Val::Px(12.0),
            margin: UiRect::bottom(Val::Px(10.0)),
            ..default()
        })
        .with_children(|row| {
            for (faction, name) in [
                (Faction::Red, "Red"),
                (Faction::Blue, "Blue (coming soon)"),
                (Faction::Green, "Green (coming soon)"),
            ] {
                // Tabs are informational for now: Red is shown, the others aren't built.
                spawn_faction_tab(row, name, faction_playable(faction), MenuAction::Disabled);
            }
        });

        let faction = Faction::Red;
        for i in 0..LEVELS_PER_CAMPAIGN {
            let built = mission_exists(faction, i);
            let unlocked = progress.is_unlocked(faction, i);
            let done = progress.is_completed(faction, i);
            let mut label = format!("{}. {}", i + 1, mission_name(faction, i));
            if done {
                label.push_str("  (complete)");
            } else if !built {
                label.push_str("  (coming soon)");
            } else if !unlocked {
                label.push_str("  (locked)");
            }
            let action = if built && unlocked {
                MenuAction::StartMission(faction, i)
            } else {
                MenuAction::Disabled
            };
            spawn_button_sized(p, &label, action, 420.0);
        }
        p.spawn(Node {
            height: Val::Px(10.0),
            ..default()
        });
        spawn_button(p, "Back", MenuAction::BackToMainMenu);
    });
}

fn spawn_faction_tab(p: &mut ChildSpawnerCommands, label: &str, active: bool, action: MenuAction) {
    p.spawn((
        Button,
        Node {
            padding: UiRect::axes(Val::Px(18.0), Val::Px(8.0)),
            ..default()
        },
        BackgroundColor(if active { BUTTON_PRESS } else { BUTTON_DISABLED }),
        action,
    ))
    .with_children(|b| {
        b.spawn((
            Text::new(label),
            TextFont {
                font_size: 18.0,
                ..default()
            },
            TextColor(if active { TEXT } else { TEXT_DIM }),
        ));
    });
}

fn spawn_settings(mut commands: Commands) {
    screen(&mut commands, AppState::Settings, |p| {
        title(p, "SETTINGS", 48.0, ACCENT);
        settings_columns(p);
        p.spawn(Node {
            height: Val::Px(10.0),
            ..default()
        });
        spawn_button(p, "Back", MenuAction::BackToMainMenu);
    });
}

/// The settings themselves, shared by the main-menu screen and the pause menu.
fn settings_columns(p: &mut ChildSpawnerCommands) {
    // Three columns: general settings, crate rewards, and controls.
    p.spawn(Node {
        column_gap: Val::Px(36.0),
        align_items: AlignItems::FlexStart,
        ..default()
    })
    .with_children(|cols| {
        cols.spawn(Node {
            flex_direction: FlexDirection::Column,
            align_items: AlignItems::Center,
            row_gap: Val::Px(12.0),
            ..default()
        })
        .with_children(|p| {
            setting_button(p, SettingLabel::Graphics, MenuAction::ToggleLowGraphics);
            setting_button(p, SettingLabel::EdgeScroll, MenuAction::ToggleEdgeScroll);
            stepper(p, SettingLabel::ScrollSpeed, MenuAction::ScrollSpeed(-1), MenuAction::ScrollSpeed(1), 224.0);
            setting_button(p, SettingLabel::Fps, MenuAction::ToggleFps);
            setting_button(p, SettingLabel::ForceAttack, MenuAction::ToggleForceAttack);
            setting_button(p, SettingLabel::MultiPath, MenuAction::ToggleMultiPath);
            setting_button(p, SettingLabel::AutoReveal, MenuAction::ToggleAutoReveal);
            setting_button(p, SettingLabel::AutoDiscover, MenuAction::ToggleAutoDiscover);
            title(
                p,
                "Low graphics turns off shadows and anti-aliasing.",
                15.0,
                TEXT_DIM,
            );
        });
        cols.spawn(Node {
            flex_direction: FlexDirection::Column,
            align_items: AlignItems::Center,
            row_gap: Val::Px(12.0),
            ..default()
        })
        .with_children(|p| {
            title(p, "CRATE DROPS", 24.0, ACCENT);
            stepper(p, SettingLabel::CrateInterval, MenuAction::CrateInterval(-1), MenuAction::CrateInterval(1), 300.0);
            stepper(p, SettingLabel::MaxCrates, MenuAction::MaxCrates(-1), MenuAction::MaxCrates(1), 300.0);
            title(p, "CRATE REWARDS", 24.0, ACCENT);
            for r in crate::state::CrateReward::ALL {
                stepper(p, SettingLabel::Crate(r), MenuAction::CrateWeight(r, -1), MenuAction::CrateWeight(r, 1), 300.0);
            }
            title(
                p,
                "Drop times are at 1x game speed.\n0 = off, 1 = rare ... 4 = common.\nEach reward's chance is its share of the total,\nshown in brackets.",
                15.0,
                TEXT_DIM,
            );
        });
        // Controls: a reference card (not rebindable yet).
        cols.spawn(Node {
            flex_direction: FlexDirection::Column,
            align_items: AlignItems::FlexStart,
            row_gap: Val::Px(5.0),
            ..default()
        })
        .with_children(|p| {
            title(p, "CONTROLS", 24.0, ACCENT);
            for (action, input) in CONTROLS {
                p.spawn(Node {
                    column_gap: Val::Px(12.0),
                    ..default()
                })
                .with_children(|row| {
                    row.spawn((
                        Node { width: Val::Px(110.0), ..default() },
                        Text::new(*action),
                        TextFont { font_size: 15.0, ..default() },
                        TextColor(ACCENT),
                    ));
                    row.spawn((
                        Node { max_width: Val::Px(230.0), ..default() },
                        Text::new(*input),
                        TextFont { font_size: 15.0, ..default() },
                        TextColor(TEXT_DIM),
                    ));
                });
            }
        });
    });
}

/// The controls list in Settings: (action, input).
const CONTROLS: &[(&str, &str)] = &[
    ("Move camera", "WASD, arrow keys, screen edge"),
    ("Rotate view", "Q / E (quarter turns)"),
    ("Zoom", "Mouse wheel"),
    ("Select", "Left click, drag a box; Shift adds"),
    ("Selection icons", "Click: just that type; double-click: just that unit; Shift+click: drop it"),
    ("Move", "Right click"),
    ("Order queue", "Hold Shift: right click stops or enemies, Ctrl+click trees"),
    ("Attack", "Right click an enemy, or T then click"),
    ("Shoot a tree", "Hold Ctrl, left click the tree"),
    ("Overwatch", "O (again to stand down)"),
    ("Grenade", "G, left click to throw (commander)"),
    ("Cigar", "C (commander: heals half his health, keeps walking)"),
    ("Sandbags", "B (machine gunner)"),
    ("Game speed", "- / =, or the top-right slider"),
    ("Minimap", "Click: jump; drag: scroll; right click: move"),
    ("Menu", "Esc"),
    ("Screenshot", "F12"),
];

/// A "-  label  +" row.
fn stepper(p: &mut ChildSpawnerCommands, label: SettingLabel, down: MenuAction, up: MenuAction, width: f32) {
    p.spawn(Node {
        column_gap: Val::Px(8.0),
        align_items: AlignItems::Center,
        ..default()
    })
    .with_children(|row| {
        spawn_button_sized(row, "-", down, 50.0);
        row.spawn(Node {
            width: Val::Px(width),
            justify_content: JustifyContent::Center,
            ..default()
        })
        .with_children(|c| {
            c.spawn((
                Text::new(""),
                TextFont {
                    font_size: 20.0,
                    ..default()
                },
                TextColor(TEXT),
                TextLayout::new_with_no_wrap(),
                label,
            ));
        });
        spawn_button_sized(row, "+", up, 50.0);
    });
}

fn setting_button(p: &mut ChildSpawnerCommands, label: SettingLabel, action: MenuAction) {
    p.spawn((
        Button,
        Node {
            width: Val::Px(340.0),
            height: Val::Px(44.0),
            justify_content: JustifyContent::Center,
            align_items: AlignItems::Center,
            ..default()
        },
        BackgroundColor(BUTTON),
        action,
    ))
    .with_children(|b| {
        b.spawn((
            Text::new(""),
            TextFont {
                font_size: 20.0,
                ..default()
            },
            TextColor(TEXT),
            label,
        ));
    });
}

fn spawn_load_menu(mut commands: Commands) {
    screen(&mut commands, AppState::LoadMenu, |p| {
        title(p, "LOAD GAME", 48.0, ACCENT);
        for slot in 1..=SAVE_SLOTS {
            let action = if read_slot(slot).is_some() {
                MenuAction::LoadSlot(slot)
            } else {
                MenuAction::Disabled
            };
            spawn_button_sized(p, &slot_summary(slot), action, 520.0);
        }
        p.spawn(Node {
            height: Val::Px(10.0),
            ..default()
        });
        spawn_button(p, "Back", MenuAction::BackToMainMenu);
    });
}

fn spawn_pause_menu(commands: &mut Commands, tutorial: bool) {
    commands
        .spawn((
            Node {
                position_type: PositionType::Absolute,
                width: Val::Percent(100.0),
                height: Val::Percent(100.0),
                flex_direction: FlexDirection::Column,
                justify_content: JustifyContent::Center,
                align_items: AlignItems::Center,
                row_gap: Val::Px(10.0),
                ..default()
            },
            BackgroundColor(Color::srgba(0.0, 0.0, 0.0, 0.65)),
            // Draw above the game HUD.
            GlobalZIndex(10),
            PauseMenu,
            in_game(),
        ))
        .with_children(|p| {
            title(p, "PAUSED", 48.0, ACCENT);
            spawn_button(p, "Resume", MenuAction::Resume);
            // (No saving on the training range: it keeps its own place.)
            if !tutorial {
            p.spawn(Node {
                column_gap: Val::Px(8.0),
                ..default()
            })
            .with_children(|row| {
                for slot in 1..=SAVE_SLOTS {
                    spawn_button_sized(row, &format!("Save {slot}"), MenuAction::SaveSlot(slot), 108.0);
                }
            });
            p.spawn(Node {
                column_gap: Val::Px(8.0),
                ..default()
            })
            .with_children(|row| {
                for slot in 1..=SAVE_SLOTS {
                    let action = if read_slot(slot).is_some() {
                        MenuAction::LoadSlot(slot)
                    } else {
                        MenuAction::Disabled
                    };
                    spawn_button_sized(row, &format!("Load {slot}"), action, 108.0);
                }
            });
            p.spawn((
                Text::new(""),
                TextFont {
                    font_size: 16.0,
                    ..default()
                },
                TextColor(Color::srgb(1.0, 0.85, 0.3)),
                SaveMessageText,
            ));
            }
            spawn_button(p, "Settings", MenuAction::PauseSettings);
            spawn_button(p, if tutorial { "Restart Tutorial" } else { "Restart Mission" }, MenuAction::Restart);
            spawn_button(p, "Quit to Main Menu", MenuAction::QuitToMenu);
        });
}

/// Settings over a paused mission. Every change applies at once.
fn spawn_pause_settings(commands: &mut Commands) {
    commands
        .spawn((
            Node {
                position_type: PositionType::Absolute,
                width: Val::Percent(100.0),
                height: Val::Percent(100.0),
                flex_direction: FlexDirection::Column,
                justify_content: JustifyContent::Center,
                align_items: AlignItems::Center,
                row_gap: Val::Px(12.0),
                ..default()
            },
            BackgroundColor(Color::srgba(0.0, 0.0, 0.0, 0.8)),
            GlobalZIndex(10),
            PauseMenu,
            PauseSettingsPanel,
            in_game(),
        ))
        .with_children(|p| {
            title(p, "SETTINGS", 48.0, ACCENT);
            settings_columns(p);
            p.spawn(Node {
                height: Val::Px(10.0),
                ..default()
            });
            spawn_button(p, "Back", MenuAction::PauseBack);
        });
}

// ------------------------------------------------------------------ behaviour

fn button_colors(
    mut buttons: Query<(&Interaction, &MenuAction, &mut BackgroundColor), (Changed<Interaction>, With<Button>)>,
) {
    for (interaction, action, mut bg) in &mut buttons {
        if *action == MenuAction::Disabled {
            continue;
        }
        bg.0 = match interaction {
            Interaction::Pressed => BUTTON_PRESS,
            Interaction::Hovered => BUTTON_HOVER,
            Interaction::None => BUTTON,
        };
    }
}

fn set_paused(paused: &mut Paused, time: &mut Time<Virtual>, on: bool) {
    paused.0 = on;
    if on {
        time.pause();
    } else {
        time.unpause();
    }
}

#[allow(clippy::too_many_arguments)]
fn handle_buttons(
    mut commands: Commands,
    buttons: Query<(&Interaction, &MenuAction), (Changed<Interaction>, With<Button>)>,
    mut next: ResMut<NextState<AppState>>,
    mut current: ResMut<CurrentLevel>,
    mut settings: ResMut<Settings>,
    mut progress: ResMut<Progress>,
    mut paused: ResMut<Paused>,
    mut time: ResMut<Time<Virtual>>,
    mut save_request: ResMut<SaveRequest>,
    pause_menu: Query<Entity, With<PauseMenu>>,
    mut exit: MessageWriter<AppExit>,
) {
    for (interaction, action) in &buttons {
        if *interaction != Interaction::Pressed {
            continue;
        }
        match *action {
            MenuAction::Campaign => next.set(AppState::LevelSelect),
            MenuAction::OpenLoadMenu => next.set(AppState::LoadMenu),
            MenuAction::OpenSettings => next.set(AppState::Settings),
            MenuAction::Quit => {
                exit.write(AppExit::Success);
            }
            MenuAction::BackToMainMenu | MenuAction::QuitToMenu => next.set(AppState::MainMenu),
            MenuAction::StartMission(faction, index) => {
                *current = CurrentLevel { faction, index, tutorial: false };
                commands.remove_resource::<PendingLoad>();
                next.set(AppState::Loading);
            }
            MenuAction::StartTutorial { from_start } => {
                if from_start {
                    progress.tutorial_station = 0;
                    progress.save();
                }
                *current = CurrentLevel { faction: Faction::Red, index: 0, tutorial: true };
                commands.remove_resource::<PendingLoad>();
                next.set(AppState::Loading);
            }
            MenuAction::Restart => {
                commands.remove_resource::<PendingLoad>();
                next.set(AppState::Loading);
            }
            MenuAction::LoadSlot(slot) => {
                if let Some(save) = read_slot(slot) {
                    *current = save.level;
                    commands.insert_resource(PendingLoad(save));
                    next.set(AppState::Loading);
                }
            }
            MenuAction::SaveSlot(slot) => save_request.0 = Some(slot),
            MenuAction::ToggleLowGraphics => {
                settings.low_graphics = !settings.low_graphics;
                settings.save();
            }
            MenuAction::ToggleEdgeScroll => {
                settings.edge_scroll = !settings.edge_scroll;
                settings.save();
            }
            MenuAction::ScrollSpeed(step) => {
                settings.scroll_speed = (settings.scroll_speed + step as f32 * 0.25).clamp(0.25, 3.0);
                settings.save();
            }
            MenuAction::ToggleFps => {
                settings.show_fps = !settings.show_fps;
                settings.save();
            }
            MenuAction::ToggleForceAttack => {
                settings.force_attack = !settings.force_attack;
                settings.save();
            }
            MenuAction::ToggleMultiPath => {
                settings.multi_path = !settings.multi_path;
                settings.save();
            }
            MenuAction::ToggleAutoDiscover => {
                settings.auto_discover = !settings.auto_discover;
                settings.save();
            }
            MenuAction::ToggleAutoReveal => {
                settings.auto_reveal = !settings.auto_reveal;
                settings.save();
            }
            MenuAction::CrateInterval(step) => {
                use crate::state::{CRATE_INTERVAL_RANGE as R, CRATE_INTERVAL_STEP};
                let v = settings.crate_interval as i64 + step as i64 * CRATE_INTERVAL_STEP as i64;
                settings.crate_interval = v.clamp(R.0 as i64, R.1 as i64) as u32;
                settings.save();
            }
            MenuAction::MaxCrates(step) => {
                use crate::state::MAX_CRATES_RANGE as R;
                settings.max_crates = (settings.max_crates as i64 + step as i64).clamp(R.0 as i64, R.1 as i64) as u32;
                settings.save();
            }
            MenuAction::CrateWeight(reward, step) => {
                let w = settings.crate_weights.get(reward) as i8 + step;
                settings.crate_weights.set(reward, w.clamp(0, crate::state::MAX_CRATE_WEIGHT as i8) as u8);
                settings.save();
            }
            MenuAction::Resume => {
                for e in &pause_menu {
                    commands.entity(e).despawn();
                }
                set_paused(&mut paused, &mut time, false);
            }
            MenuAction::PauseSettings | MenuAction::PauseBack => {
                for e in &pause_menu {
                    commands.entity(e).despawn();
                }
                if *action == MenuAction::PauseSettings {
                    spawn_pause_settings(&mut commands);
                } else {
                    spawn_pause_menu(&mut commands, current.tutorial);
                }
            }
            MenuAction::FinishMission => {
                progress.complete(current.faction, current.index);
                next.set(AppState::LevelSelect);
            }
            MenuAction::Disabled => {}
        }
    }
}

fn update_setting_labels(settings: Res<Settings>, mut labels: Query<(&SettingLabel, &mut Text)>) {
    for (label, mut text) in &mut labels {
        let on_off = |b: bool| if b { "On" } else { "Off" };
        let s = match label {
            SettingLabel::Graphics => format!(
                "Graphics: {}",
                if settings.low_graphics { "Low" } else { "High" }
            ),
            SettingLabel::EdgeScroll => format!("Edge scrolling: {}", on_off(settings.edge_scroll)),
            SettingLabel::ScrollSpeed => format!("Scroll speed: {:.2}x", settings.scroll_speed),
            SettingLabel::Fps => format!("Show FPS: {}", on_off(settings.show_fps)),
            SettingLabel::ForceAttack => format!("Force attack (Ctrl + click): {}", on_off(settings.force_attack)),
            SettingLabel::MultiPath => format!("Multi-path (Shift + right click): {}", on_off(settings.multi_path)),
            SettingLabel::AutoDiscover => format!("Auto-discover squads (cheat): {}", on_off(settings.auto_discover)),
            SettingLabel::AutoReveal => format!("Auto-reveal map (cheat): {}", on_off(settings.auto_reveal)),
            SettingLabel::CrateInterval => {
                let s = settings.crate_interval;
                if s % 60 == 0 {
                    format!("New crate every {} min", s / 60)
                } else if s > 60 {
                    format!("New crate every {}m {}s", s / 60, s % 60)
                } else {
                    format!("New crate every {s}s")
                }
            }
            SettingLabel::MaxCrates => format!("Most crates on the map: {}", settings.max_crates),
            &SettingLabel::Crate(r) => {
                let w = settings.crate_weights.get(r);
                if w == 0 {
                    format!("{}: off", r.name())
                } else {
                    format!("{}: {} ({:.0}%)", r.name(), w, settings.crate_weights.chance(r) * 100.0)
                }
            }
        };
        if text.0 != s {
            text.0 = s;
        }
    }
}

fn update_save_message(message: Res<SaveMessage>, mut texts: Query<&mut Text, With<SaveMessageText>>) {
    if !message.is_changed() {
        return;
    }
    for mut text in &mut texts {
        text.0 = message.0.clone().unwrap_or_default();
    }
}

fn toggle_pause(
    mut commands: Commands,
    keys: Res<ButtonInput<KeyCode>>,
    mut paused: ResMut<Paused>,
    mut time: ResMut<Time<Virtual>>,
    pause_menu: Query<Entity, With<PauseMenu>>,
    settings_panel: Query<(), With<PauseSettingsPanel>>,
    mut message: ResMut<SaveMessage>,
    outcome: Option<Res<LevelOutcome>>,
    current: Res<CurrentLevel>,
) {
    // After victory the game stays frozen behind the banner.
    if !keys.just_pressed(KeyCode::Escape) || outcome.is_some_and(|o| o.won) {
        return;
    }
    if pause_menu.is_empty() {
        // (If the mission is already won, the game stays frozen either way.)
        message.0 = None;
        spawn_pause_menu(&mut commands, current.tutorial);
        set_paused(&mut paused, &mut time, true);
    } else if !settings_panel.is_empty() {
        // Esc in the settings panel goes back to the pause menu.
        for e in &pause_menu {
            commands.entity(e).despawn();
        }
        spawn_pause_menu(&mut commands, current.tutorial);
    } else {
        for e in &pause_menu {
            commands.entity(e).despawn();
        }
        set_paused(&mut paused, &mut time, false);
    }
}


