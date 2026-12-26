//! Orange Alarm
//!
//! Compass convention used everywhere in the code:
//!   +X = east, -Z = north. The map spans x in [0, size) and z in [0, size),
//!   so the north-east corner is (size, 0) and the south-west corner is (0, size).
//!   The camera looks from the south-west, so north-east is at the top of the screen.
//!
//! Screens (see state.rs): main menu -> level select / settings / load game,
//! and the game itself, with a pause menu on Esc.

mod attack;
mod audio;
mod camera;
mod combat;
mod cover;
mod crates;
mod healfx;
mod crush;
mod debug;
mod effects;
mod enemy;
mod fog;
mod grenade;
mod gunfx;
mod hud;
mod level;
mod map;
mod gunner;
mod handheld;
mod reinforce;
mod actions;
mod reactions;
mod medic;
mod menu;
mod minimap;
mod models;
mod outranged;
mod morale;
mod pathfinding;
mod save;
mod selection;
mod speed;
mod stance;
mod state;
mod story;
mod trees;
mod tutorial;
mod units;
mod util;
mod veterancy;

use bevy::prelude::*;

use state::{AppState, SetupSet, Settings, in_game};

fn main() {
    App::new()
        .insert_resource(ClearColor(Color::srgb(0.02, 0.02, 0.03)))
        .add_plugins(DefaultPlugins.set(WindowPlugin {
            primary_window: Some(Window {
                title: "Orange Alarm".into(),
                ..default()
            }),
            ..default()
        }))
        .add_plugins((
            state::StatePlugin,
            menu::MenuPlugin,
            save::SavePlugin,
            level::LevelPlugin,
            fog::FogPlugin,
            map::MapPlugin,
            minimap::MinimapPlugin,
            trees::TreesPlugin,
            camera::CameraPlugin,
            units::UnitsPlugin,
            selection::SelectionPlugin,
            debug::DebugPlugin,
        ))
        .add_plugins((
            models::ModelsPlugin,
            combat::CombatPlugin,
            enemy::EnemyPlugin,
            crates::CratesPlugin,
            hud::HudPlugin,
            audio::SfxPlugin,
            speed::SpeedPlugin,
            story::StoryPlugin,
            grenade::GrenadePlugin,
            attack::AttackPlugin,
            morale::MoralePlugin,
            medic::MedicPlugin,
            stance::StancePlugin,
            effects::EffectsPlugin,
            cover::CoverPlugin,
        ))
        .add_plugins((veterancy::VeterancyPlugin, outranged::OutrangedPlugin, gunner::GunnerPlugin, handheld::HandheldPlugin, reinforce::ReinforcePlugin, actions::ActionsPlugin))
        .add_plugins(reactions::ReactionsPlugin)
        .add_plugins(crush::CrushPlugin)
        .add_plugins(healfx::HealFxPlugin)
        .add_plugins(tutorial::TutorialPlugin)
        .add_plugins(gunfx::GunFxPlugin)
        .init_resource::<util::GameRng>()
        .init_resource::<models::HeroFell>()
        .add_systems(
            OnEnter(AppState::InGame),
            (setup_lights, setup_hud.run_if(state::in_mission)).in_set(SetupSet::Spawn),
        )
        .add_systems(Update, fade_objective.run_if(in_state(AppState::InGame)).run_if(state::not_paused))
        .run();
}

fn setup_lights(mut commands: Commands, settings: Res<Settings>) {
    // Sun, casting shadows.
    commands.spawn((
        DirectionalLight {
            illuminance: 11_000.0, color: Color::srgb(1.,0.86,0.66),
            shadows_enabled: !settings.low_graphics,
            ..default()
        },
        Transform::from_xyz(-30.0, 60.0, 20.0).looking_at(Vec3::ZERO, Vec3::Y),
        camera::Sun,
        in_game(),
    ));
    // Soft fill light from the other side so shadows aren't pitch black.
    commands.spawn((
        DirectionalLight {
            illuminance: 2_800.0, color: Color::srgb(0.66,0.77,1.),
            shadows_enabled: false,
            ..default()
        },
        Transform::from_xyz(40.0, 30.0, -30.0).looking_at(Vec3::ZERO, Vec3::Y),
        in_game(),
    ));
}

/// How long the mission objective stays up (real seconds), and how long
/// it takes to fade out at the end.
const OBJECTIVE_SECONDS: f32 = 15.0;
const OBJECTIVE_FADE: f32 = 1.0;

/// The objective banner at the top of the screen at the start of a mission.
#[derive(Component)]
struct ObjectiveBanner {
    left: f32,
}

#[derive(Component)]
struct ObjectiveText;

/// Room left free down the right of the screen for the counters column.
const OBJECTIVE_CLEAR_RIGHT: f32 = 290.0;

const BANNER_BG: Color = Color::srgba(0.06, 0.07, 0.09, 0.92);
const BANNER_EDGE: Color = Color::srgb(0.85, 0.68, 0.25);

fn setup_hud(mut commands: Commands) {
    // A strip across the top, stopping short of the counters, speed slider
    // and countdown down the right-hand side, so the banner sits centred in
    // the clear space (its text wraps on a narrow window) and never covers them.
    commands
        .spawn((
            Node {
                position_type: PositionType::Absolute,
                left: Val::Px(20.0),
                right: Val::Px(OBJECTIVE_CLEAR_RIGHT),
                top: Val::Px(70.0),
                justify_content: JustifyContent::Center,
                ..default()
            },
            in_game(),
        ))
        .with_children(|strip| {
            strip
                .spawn((
                    Node {
                        padding: UiRect::axes(Val::Px(28.0), Val::Px(16.0)),
                        border: UiRect::all(Val::Px(2.0)),
                        flex_direction: FlexDirection::Column,
                        align_items: AlignItems::Center,
                        row_gap: Val::Px(6.0),
                        ..default()
                    },
                    BackgroundColor(BANNER_BG),
                    BorderColor::all(BANNER_EDGE),
                    ObjectiveBanner { left: OBJECTIVE_SECONDS },
                ))
                .with_children(|b| {
                    for (text, size, color) in [
                        ("OBJECTIVE", 18.0, BANNER_EDGE),
                        ("Get the commander to the helipad on the north-east plateau. It's guarded.", 24.0, Color::WHITE),
                    ] {
                        b.spawn((
                            Text::new(text),
                            TextFont { font_size: size, ..default() },
                            TextColor(color),
                            TextLayout::new_with_justify(Justify::Center),
                            ObjectiveText,
                        ));
                    }
                });
        });
}

/// Count the banner down on real time (readable at any game speed; held
/// while paused), fade it, then take it away.
fn fade_objective(
    mut commands: Commands,
    time: Res<Time<Real>>,
    cutscene: Res<story::Cutscene>,
    mut banner: Query<(Entity, &mut ObjectiveBanner, &mut BackgroundColor, &mut BorderColor, &Children, &mut Visibility)>,
    mut texts: Query<&mut TextColor, With<ObjectiveText>>,
) {
    for (e, mut b, mut bg, mut edge, children, mut vis) in &mut banner {
        // Held back until the opening scene is over.
        let want = if cutscene.active { Visibility::Hidden } else { Visibility::Inherited };
        if *vis != want {
            *vis = want;
        }
        if cutscene.active {
            continue;
        }
        b.left -= time.delta_secs();
        if b.left <= 0.0 {
            commands.entity(e).despawn();
            continue;
        }
        let a = (b.left / OBJECTIVE_FADE).min(1.0);
        bg.0 = BANNER_BG.with_alpha(BANNER_BG.alpha() * a);
        *edge = BorderColor::all(BANNER_EDGE.with_alpha(a));
        for c in children.iter() {
            if let Ok(mut tc) = texts.get_mut(c) {
                tc.0 = tc.0.with_alpha(a);
            }
        }
    }
}



#[cfg(test)]
mod export;
