//! The action bar: a row of buttons for each selected unit that has
//! special actions (the commander's grenade and cigar, the machine gunner's
//! sandbags), stacked one above the other when several are selected. Each
//! action also has its key: G grenade, C cigar, B sandbags.

use bevy::prelude::*;

use crate::grenade::GrenadePouch;
use crate::gunner::{DeployRequests, Emplacement};
use crate::handheld::{CIGAR_COOLDOWN, CigarCooldown, HandAction, HandKind};
use crate::selection::PLAYER_FACTION;
use crate::state::{AppState, SetupSet, in_game};
use crate::units::{Faction, Health, Selected, Unit, UnitKind};

pub struct ActionsPlugin;

impl Plugin for ActionsPlugin {
    fn build(&self, app: &mut App) {
        app.init_resource::<ActionRequests>()
            .init_resource::<HighlightAction>()
            .add_systems(OnEnter(AppState::InGame), |mut h: ResMut<HighlightAction>| h.0 = None)
            .add_systems(Update, pulse_highlight.run_if(in_state(AppState::InGame)))
            .add_systems(OnEnter(AppState::InGame), spawn_bar.in_set(SetupSet::Spawn))
            .add_systems(
                Update,
                (rebuild_bar, press_buttons, action_keys, label_buttons)
                    .chain()
                    .run_if(in_state(AppState::InGame))
                    .run_if(crate::state::not_paused),
            );
    }
}

/// Asked for from the bar, for systems elsewhere to pick up.
#[derive(Resource, Default)]
pub struct ActionRequests {
    /// The grenade button: start (or stop) aiming, like pressing G.
    pub grenade: bool,
}

#[derive(Clone, Copy, PartialEq, Eq, Debug)]
pub enum Action {
    Grenade,
    Cigar,
    Sandbags,
}

/// A button to draw the eye to (the tutorial's instructor is talking about it).
#[derive(Resource, Default)]
pub struct HighlightAction(pub Option<Action>);

/// The highlighted button's frame pulses gold; the rest stay red.
fn pulse_highlight(
    time: Res<Time<Real>>,
    highlight: Res<HighlightAction>,
    mut buttons: Query<(&ActionButton, &mut BorderColor, &mut Node)>,
) {
    let glow = 0.5 + 0.5 * (time.elapsed_secs() * 6.0).sin();
    for (button, mut border, mut node) in &mut buttons {
        let lit = highlight.0 == Some(button.action);
        let (color, width) = if lit {
            (Color::srgb(1.0, 0.85 + 0.15 * glow, 0.2 + 0.6 * glow), 3.0)
        } else {
            (Color::srgb(0.95, 0.25, 0.15), 1.0)
        };
        *border = BorderColor::all(color);
        if node.border.left != Val::Px(width) {
            node.border = UiRect::all(Val::Px(width));
        }
    }
}

/// What a unit of this kind can do (nothing: no bar).
pub fn actions_for(kind: UnitKind) -> &'static [Action] {
    match kind {
        UnitKind::Hero => &[Action::Grenade, Action::Cigar],
        UnitKind::Gunner => &[Action::Sandbags],
        _ => &[],
    }
}

/// Bars for this many units at most (the rest are left off).
const MAX_ROWS: usize = 8;

#[derive(Component)]
struct ActionBar {
    shown: Vec<Entity>,
}

#[derive(Component)]
struct ActionButton {
    unit: Entity,
    action: Action,
}

/// The bar filling up across a button while its action recharges.
#[derive(Component)]
struct CooldownFill {
    unit: Entity,
    action: Action,
}

#[derive(Component)]
struct ActionLabel {
    unit: Entity,
    action: Action,
}

const BUTTON: Color = Color::srgba(0.22, 0.10, 0.07, 0.92);
const BUTTON_HOVER: Color = Color::srgba(0.45, 0.18, 0.10, 0.95);
const BUTTON_PRESS: Color = Color::srgb(0.85, 0.35, 0.18);
/// Greyed out while recharging, with the recharge filling in over it.
const BUTTON_WAIT: Color = Color::srgba(0.16, 0.16, 0.16, 0.92);
const FILL: Color = Color::srgba(0.55, 0.42, 0.3, 0.55);

fn spawn_bar(mut commands: Commands) {
    commands.spawn((
        Node {
            position_type: PositionType::Absolute,
            left: Val::Px(0.0),
            right: Val::Px(0.0),
            bottom: Val::Px(12.0),
            flex_direction: FlexDirection::Column,
            align_items: AlignItems::Center,
            row_gap: Val::Px(4.0),
            ..default()
        },
        Pickable::IGNORE,
        ActionBar { shown: Vec::new() },
        in_game(),
    ));
}

/// When the selection changes, a fresh row for each selected unit with actions.
fn rebuild_bar(
    mut commands: Commands,
    selected: Query<(Entity, &Unit, &Faction), With<Selected>>,
    bar: Single<(Entity, &mut ActionBar)>,
) {
    let mut units: Vec<(Entity, UnitKind)> = selected
        .iter()
        .filter(|(_, u, f)| **f == PLAYER_FACTION && !actions_for(u.kind).is_empty())
        .map(|(e, u, _)| (e, u.kind))
        .collect();
    // The commander on top, then the rest in a steady order.
    units.sort_by_key(|(e, k)| (*k != UnitKind::Hero, e.index()));
    units.truncate(MAX_ROWS);
    let (root, mut bar) = bar.into_inner();
    let wanted: Vec<Entity> = units.iter().map(|u| u.0).collect();
    if wanted == bar.shown {
        return;
    }
    bar.shown = wanted;
    commands.entity(root).despawn_related::<Children>();
    commands.entity(root).with_children(|rows| {
        for (unit, kind) in units {
            rows.spawn((
                Node {
                    align_items: AlignItems::Center,
                    column_gap: Val::Px(6.0),
                    padding: UiRect::axes(Val::Px(8.0), Val::Px(4.0)),
                    border: UiRect::all(Val::Px(1.0)),
                    ..default()
                },
                BackgroundColor(Color::srgba(0.08, 0.05, 0.04, 0.85)),
                BorderColor::all(Color::srgb(0.95, 0.25, 0.15)),
            ))
            .with_children(|row| {
                row.spawn((
                    Text::new(crate::hud::display_name(kind, PLAYER_FACTION, false)),
                    TextFont { font_size: 14.0, ..default() },
                    TextColor(Color::srgb(0.95, 0.9, 0.85)),
                    Node { min_width: Val::Px(130.0), ..default() },
                ));
                for &action in actions_for(kind) {
                    row.spawn((
                        Button,
                        Node {
                            padding: UiRect::axes(Val::Px(10.0), Val::Px(5.0)),
                            border: UiRect::all(Val::Px(1.0)),
                            ..default()
                        },
                        BackgroundColor(BUTTON),
                        BorderColor::all(Color::srgb(0.95, 0.25, 0.15)),
                        ActionButton { unit, action },
                    ))
                    .with_children(|b| {
                        b.spawn((
                            Node {
                                position_type: PositionType::Absolute,
                                left: Val::Px(0.0),
                                top: Val::Px(0.0),
                                bottom: Val::Px(0.0),
                                width: Val::Percent(0.0),
                                ..default()
                            },
                            BackgroundColor(FILL),
                            Visibility::Hidden,
                            CooldownFill { unit, action },
                        ));
                        b.spawn((
                            Text::new(""),
                            TextFont { font_size: 14.0, ..default() },
                            TextColor(Color::srgb(1.0, 0.95, 0.9)),
                            ActionLabel { unit, action },
                        ));
                    });
                }
            });
        }
    });
}

#[allow(clippy::type_complexity)]
fn press_buttons(
    mut commands: Commands,
    mut buttons: Query<(&Interaction, &ActionButton, &mut BackgroundColor), (Changed<Interaction>, Without<CooldownFill>)>,
    mut requests: ResMut<ActionRequests>,
    mut deploy: ResMut<DeployRequests>,
    cutscene: Res<crate::story::Cutscene>,
    heroes: Query<(&Health, Has<HandAction>, Has<CigarCooldown>)>,
) {
    for (interaction, button, mut bg) in &mut buttons {
        bg.0 = match interaction {
            Interaction::Pressed => BUTTON_PRESS,
            Interaction::Hovered => BUTTON_HOVER,
            Interaction::None => BUTTON,
        };
        if *interaction != Interaction::Pressed || cutscene.active {
            continue;
        }
        act(&mut commands, button.unit, button.action, &mut requests, &mut deploy, &heroes);
    }
}

fn act(
    commands: &mut Commands,
    unit: Entity,
    action: Action,
    requests: &mut ActionRequests,
    deploy: &mut DeployRequests,
    heroes: &Query<(&Health, Has<HandAction>, Has<CigarCooldown>)>,
) {
    match action {
        Action::Grenade => requests.grenade = true,
        Action::Cigar => {
            let Ok((hp, busy, cooling)) = heroes.get(unit) else { return };
            if busy || cooling || hp.current <= 0.0 {
                return;
            }
            // He lights up on the move if he's walking.
            commands.entity(unit).insert(HandAction::cigar(hp.current, hp.max));
        }
        Action::Sandbags => deploy.0.push(unit),
    }
}

/// C: the commander's cigar. B: sandbags for every selected gunner.
fn action_keys(
    mut commands: Commands,
    keys: Res<ButtonInput<KeyCode>>,
    selected: Query<(Entity, &Unit, &Faction), With<Selected>>,
    mut requests: ResMut<ActionRequests>,
    mut deploy: ResMut<DeployRequests>,
    heroes: Query<(&Health, Has<HandAction>, Has<CigarCooldown>)>,
) {
    for (key, action) in [(KeyCode::KeyC, Action::Cigar), (KeyCode::KeyB, Action::Sandbags)] {
        if !keys.just_pressed(key) {
            continue;
        }
        for (e, unit, faction) in &selected {
            if *faction == PLAYER_FACTION && actions_for(unit.kind).contains(&action) {
                act(&mut commands, e, action, &mut requests, &mut deploy, &heroes);
            }
        }
    }
}

#[allow(clippy::type_complexity)]
fn label_buttons(
    pouch: Res<GrenadePouch>,
    aim: Res<crate::grenade::GrenadeAim>,
    doing: Query<&HandAction>,
    placed: Query<(), With<Emplacement>>,
    cooling: Query<&CigarCooldown>,
    mut labels: Query<(&ActionLabel, &mut Text)>,
    mut fills: Query<(&CooldownFill, &mut Node, &mut Visibility)>,
    mut buttons: Query<(&ActionButton, &Interaction, &mut BackgroundColor), Without<CooldownFill>>,
) {
    // How far through recharging (0..1), if it is.
    let recharge = |unit: Entity, action: Action| -> Option<(f32, f32)> {
        match action {
            Action::Cigar => cooling.get(unit).ok().map(|c| (1.0 - c.left / CIGAR_COOLDOWN, c.left)),
            _ => None,
        }
    };
    for (fill, mut node, mut vis) in &mut fills {
        let (want_vis, width) = match recharge(fill.unit, fill.action) {
            Some((k, _)) => (Visibility::Inherited, Val::Percent(k.clamp(0.0, 1.0) * 100.0)),
            None => (Visibility::Hidden, Val::Percent(0.0)),
        };
        if *vis != want_vis {
            *vis = want_vis;
        }
        if node.width != width {
            node.width = width;
        }
    }
    for (button, interaction, mut bg) in &mut buttons {
        let want = if recharge(button.unit, button.action).is_some() {
            BUTTON_WAIT
        } else {
            match interaction {
                Interaction::Pressed => BUTTON_PRESS,
                Interaction::Hovered => BUTTON_HOVER,
                Interaction::None => BUTTON,
            }
        };
        if bg.0 != want {
            bg.0 = want;
        }
    }
    for (label, mut text) in &mut labels {
        let s = match label.action {
            Action::Cigar if recharge(label.unit, label.action).is_some() => {
                let left = recharge(label.unit, label.action).map_or(0.0, |r| r.1);
                format!("Cigar (C): {}s", left.ceil() as u32)
            }
            Action::Grenade if aim.active => "Grenade (G): aiming".to_string(),
            Action::Grenade => format!("Grenade (G) x{}", pouch.0),
            Action::Cigar if doing.get(label.unit).is_ok_and(|a| a.kind == HandKind::Cigar) => "Cigar (C): smoking".to_string(),
            Action::Cigar => "Cigar (C)".to_string(),
            Action::Sandbags if placed.contains(label.unit) => "Move sandbags (B)".to_string(),
            Action::Sandbags => "Sandbags (B)".to_string(),
        };
        if text.0 != s {
            text.0 = s;
        }
    }
}
