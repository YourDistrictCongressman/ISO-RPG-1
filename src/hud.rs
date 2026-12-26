//! In-game panels above the minimap: an icon for each selected unit (with a
//! little health bar), the "Units selected" count, and the player's credits.

use bevy::prelude::*;
use bevy::window::PrimaryWindow;

use crate::camera::RtsCamera;
use crate::crates::Crate;
use crate::enemy::EnemyAi;
use crate::selection::PLAYER_FACTION;

use crate::crates::Credits;
use crate::minimap::{MINIMAP_H, MINIMAP_MARGIN, MINIMAP_W};
use crate::state::{AppState, SetupSet, in_game};
use crate::units::{Faction, Health, Selected, Unit, UnitKind, faction_color, unit_scale};

pub struct HudPlugin;

impl Plugin for HudPlugin {
    fn build(&self, app: &mut App) {
        app.init_resource::<PanelHeight>()
            .add_systems(OnEnter(AppState::InGame), spawn_panel.in_set(SetupSet::Spawn))
            .add_systems(OnEnter(AppState::InGame), spawn_enemy_counter.in_set(SetupSet::Spawn).run_if(crate::state::in_mission))
            .add_systems(
                Update,
                (update_selection_panel, click_icons, hover_icons, measure_panel, update_credits, hover_tooltip, add_health_bars, place_health_bars, update_enemy_counter).run_if(in_state(AppState::InGame)),
            );
    }
}

/// Top-right tally of the enemy: how many are still up, how many are down.
#[derive(Component)]
struct EnemyCounter;

fn spawn_enemy_counter(mut commands: Commands) {
    commands.spawn((
        Text::new(""),
        TextFont {
            font_size: 16.0,
            ..default()
        },
        TextColor(Color::srgb(1.0, 0.55, 0.45)),
        TextShadow::default(),
        Node {
            position_type: PositionType::Absolute,
            right: Val::Px(10.0),
            top: Val::Px(146.0),
            ..default()
        },
        EnemyCounter,
        in_game(),
    ));
}

fn update_enemy_counter(
    kills: Res<crate::combat::KillCount>,
    units: Query<&Faction, With<Unit>>,
    mut text: Single<&mut Text, With<EnemyCounter>>,
) {
    let alive = units.iter().filter(|f| **f != PLAYER_FACTION).count();
    let s = format!("Enemies: {alive} alive / {} killed", kills.0);
    if text.0 != s {
        text.0 = s;
    }
}

/// Most icons shown; beyond that the panel just says "+N".
const MAX_ICONS: usize = 40;

/// Current on-screen height of the selection panel, in logical pixels, so
/// clicks on it don't fall through to the battlefield.
#[derive(Resource, Default)]
pub struct PanelHeight(pub f32);

/// Bottom edge of the selection panel, measured up from the bottom of the window.
pub const PANEL_BOTTOM: f32 = MINIMAP_MARGIN + MINIMAP_H + 10.0;

#[derive(Component)]
struct SelectionPanel;

#[derive(Component)]
struct IconRow;

#[derive(Component)]
struct CountText;

#[derive(Component)]
struct CreditsText;

fn spawn_panel(mut commands: Commands) {
    commands
        .spawn((
            Node {
                position_type: PositionType::Absolute,
                left: Val::Px(MINIMAP_MARGIN - 4.0),
                bottom: Val::Px(PANEL_BOTTOM),
                width: Val::Px(MINIMAP_W + 8.0),
                flex_direction: FlexDirection::Column,
                row_gap: Val::Px(6.0),
                padding: UiRect::all(Val::Px(6.0)),
                ..default()
            },
            BackgroundColor(Color::srgba(0.05, 0.05, 0.06, 0.85)),
            SelectionPanel,
            in_game(),
        ))
        .with_children(|p| {
            p.spawn((
                Node {
                    flex_direction: FlexDirection::Row,
                    flex_wrap: FlexWrap::Wrap,
                    align_items: AlignItems::FlexEnd,
                    column_gap: Val::Px(4.0),
                    row_gap: Val::Px(4.0),
                    ..default()
                },
                IconRow,
            ));
            p.spawn((
                Text::new("Units selected: 0"),
                TextFont {
                    font_size: 16.0,
                    ..default()
                },
                TextColor(Color::srgb(0.85, 1.0, 0.85)),
                CountText,
            ));
        });

    // Name tag that follows the mouse over units and crates.
    commands.spawn((
        Text::new(""),
        TextFont {
            font_size: 14.0,
            ..default()
        },
        TextColor(Color::srgba(1.0, 1.0, 1.0, 0.95)),
        Node {
            position_type: PositionType::Absolute,
            padding: UiRect::axes(Val::Px(7.0), Val::Px(3.0)),
            ..default()
        },
        BackgroundColor(Color::srgba(0.0, 0.0, 0.0, 0.55)),
        Visibility::Hidden,
        GlobalZIndex(30),
        Tooltip,
        in_game(),
    ));

    commands.spawn((
        Text::new("Credits: 0"),
        TextFont {
            font_size: 18.0,
            ..default()
        },
        TextColor(Color::srgb(1.0, 0.85, 0.3)),
        Node {
            position_type: PositionType::Absolute,
            right: Val::Px(10.0),
            top: Val::Px(32.0),
            ..default()
        },
        // Shown only while crates can give credits (see update_credits).
        Visibility::Hidden,
        CreditsText,
        in_game(),
    ));
}

/// Rebuild the icons when the selection or anyone's health changes.
fn update_selection_panel(
    mut commands: Commands,
    selected: Query<(Entity, &Unit, &Faction, &Health), With<Selected>>,
    row: Single<Entity, With<IconRow>>,
    mut count: Single<&mut Text, With<CountText>>,
    mut last: Local<Vec<(Entity, i32)>>,
) {
    let mut units: Vec<(Entity, UnitKind, Faction, f32, f32)> = selected
        .iter()
        .map(|(e, u, f, h)| (e, u.kind, *f, h.current, h.max))
        .collect();
    // Grouped by type (commander first), then in a stable order.
    units.sort_by_key(|(e, kind, ..)| (icon_order(*kind), *e));
    let key: Vec<(Entity, i32)> = units.iter().map(|(e, _, _, hp, _)| (*e, (*hp * 10.0) as i32)).collect();
    if *last == key {
        return;
    }
    *last = key;

    count.0 = format!("Units selected: {}", units.len());
    commands.entity(*row).despawn_related::<Children>();
    commands.entity(*row).with_children(|p| {
        for &(e, kind, faction, hp, max) in units.iter().take(MAX_ICONS) {
            spawn_icon(p, e, kind, faction, hp / max.max(1.0));
        }
        if units.len() > MAX_ICONS {
            p.spawn((
                Text::new(format!("+{}", units.len() - MAX_ICONS)),
                TextFont {
                    font_size: 15.0,
                    ..default()
                },
                TextColor(Color::srgb(0.85, 1.0, 0.85)),
            ));
        }
    });
}

/// Which order the selection icons go in: commander, gunners, riflemen,
/// medics, tanks.
fn icon_order(kind: UnitKind) -> u8 {
    match kind {
        UnitKind::Hero => 0,
        UnitKind::Gunner => 1,
        UnitKind::Infantry => 2,
        UnitKind::Medic => 3,
        UnitKind::Tank => 4,
    }
}

/// A selection icon: which unit it stands for.
#[derive(Component)]
struct UnitIcon {
    unit: Entity,
    kind: UnitKind,
}

/// Two clicks on the same icon within this long (real seconds) is a double click.
const DOUBLE_CLICK: f32 = 0.35;

/// Click an icon: keep just the units of that type in the selection.
/// Double-click: just that one unit. Shift + click: drop that unit from the
/// selection.
fn click_icons(
    mut commands: Commands,
    time: Res<Time<Real>>,
    keys: Res<ButtonInput<KeyCode>>,
    icons: Query<(&Interaction, &UnitIcon), Changed<Interaction>>,
    selected: Query<(Entity, &Unit), With<Selected>>,
    mut last: Local<Option<(Entity, f32)>>,
) {
    let now = time.elapsed_secs();
    for (interaction, icon) in &icons {
        if *interaction != Interaction::Pressed {
            continue;
        }
        let double = last.is_some_and(|(u, at)| u == icon.unit && now - at < DOUBLE_CLICK);
        if keys.any_pressed([KeyCode::ShiftLeft, KeyCode::ShiftRight]) {
            commands.entity(icon.unit).remove::<Selected>();
            *last = None;
            continue;
        }
        for (e, unit) in &selected {
            let keep = if double { e == icon.unit } else { unit.kind == icon.kind };
            if !keep {
                commands.entity(e).remove::<Selected>();
            }
        }
        *last = if double { None } else { Some((icon.unit, now)) };
    }
}

/// Icon frames light up under the mouse.
fn icon_frame(kind: UnitKind, hovered: bool) -> Color {
    match (kind == UnitKind::Hero, hovered) {
        (true, false) => Color::srgb(1.0, 0.8, 0.25),
        (true, true) => Color::srgb(1.0, 0.95, 0.7),
        (false, false) => Color::srgb(0.35, 1.0, 0.35),
        (false, true) => Color::srgb(0.85, 1.0, 0.85),
    }
}

fn hover_icons(mut icons: Query<(&Interaction, &UnitIcon, &mut BorderColor), Changed<Interaction>>) {
    for (interaction, icon, mut border) in &mut icons {
        *border = BorderColor::all(icon_frame(icon.kind, *interaction != Interaction::None));
    }
}

/// A little soldier portrait: helmet (or the hero's red bandana) over a body
/// in faction colours, and a health bar along the bottom. Clickable (see
/// `click_icons`).
fn spawn_icon(p: &mut ChildSpawnerCommands, unit: Entity, kind: UnitKind, faction: Faction, health: f32) {
    let hero = kind == UnitKind::Hero;
    let tank = kind == UnitKind::Tank;
    let (w, h) = if hero {
        (32.0, 38.0)
    } else if tank {
        (40.0, 30.0)
    } else if kind == UnitKind::Gunner {
        (28.0, 32.0)
    } else {
        (24.0, 30.0)
    };
    let frame = icon_frame(kind, false);
    let bar = if health > 0.6 {
        Color::srgb(0.3, 0.95, 0.3)
    } else if health > 0.3 {
        Color::srgb(0.95, 0.8, 0.2)
    } else {
        Color::srgb(0.95, 0.25, 0.2)
    };
    p.spawn((
        Node {
            width: Val::Px(w),
            height: Val::Px(h),
            flex_direction: FlexDirection::Column,
            align_items: AlignItems::Center,
            justify_content: JustifyContent::FlexEnd,
            border: UiRect::all(Val::Px(2.0)),
            ..default()
        },
        BackgroundColor(Color::srgb(0.12, 0.13, 0.15)),
        BorderColor::all(frame),
        Button,
        UnitIcon { unit, kind },
    ))
    .with_children(|icon| {
        if tank {
            // Turret with twin barrels, over a wide hull on tracks.
            icon.spawn((
                Node {
                    width: Val::Px(w * 0.45),
                    height: Val::Px(h * 0.2),
                    border: UiRect::left(Val::Px(w * 0.12)),
                    ..default()
                },
                BackgroundColor(Color::srgb(0.5, 0.52, 0.5)),
                BorderColor::all(Color::srgb(0.15, 0.15, 0.15)),
            ));
            icon.spawn((
                Node {
                    width: Val::Px(w * 0.85),
                    height: Val::Px(h * 0.3),
                    border: UiRect { top: Val::Px(3.0), bottom: Val::Px(3.0), ..default() },
                    ..default()
                },
                BackgroundColor(Color::srgb(0.4, 0.42, 0.4)),
                BorderColor {
                    top: faction_color(faction),
                    bottom: Color::srgb(0.08, 0.08, 0.08),
                    ..BorderColor::all(Color::NONE)
                },
            ));
        }
        let head = w * 0.38;
        if !tank {
            // Head: steel helmet, or skin with a red bandana for the hero.
            icon.spawn((
                Node {
                    width: Val::Px(head),
                    height: Val::Px(head),
                    margin: UiRect::bottom(Val::Px(1.0)),
                    border: UiRect::top(Val::Px(if hero { head * 0.35 } else { 0.0 })),
                    ..default()
                },
                BackgroundColor(if hero {
                    Color::srgb(0.8, 0.62, 0.48)
                } else if kind == UnitKind::Medic {
                    // The medic's white helmet.
                    Color::srgb(0.92, 0.92, 0.9)
                } else {
                    Color::srgb(0.55, 0.57, 0.6)
                }),
                BorderColor::all(Color::srgb(0.8, 0.04, 0.04)),
            ));
            // Body: armour with a faction stripe.
            icon.spawn((
                Node {
                    // The gunner: broad, under his big pack.
                    width: Val::Px(w * if kind == UnitKind::Gunner { 0.9 } else { 0.7 }),
                    height: Val::Px(h * 0.32),
                    border: UiRect::top(Val::Px(3.0)),
                    ..default()
                },
                BackgroundColor(Color::srgb(0.45, 0.47, 0.5)),
                BorderColor::all(faction_color(faction)),
            ));
            if kind == UnitKind::Gunner {
                // The machine gun across his front: a black barrel sticking
                // out past the body, with a brass ammo belt hanging off it.
                icon.spawn((
                    Node {
                        position_type: PositionType::Absolute,
                        left: Val::Px(1.0),
                        bottom: Val::Px(h * 0.3),
                        width: Val::Px(w - 4.0),
                        height: Val::Px(3.0),
                        ..default()
                    },
                    BackgroundColor(Color::srgb(0.06, 0.06, 0.07)),
                ));
                icon.spawn((
                    Node {
                        position_type: PositionType::Absolute,
                        left: Val::Px(w * 0.45),
                        bottom: Val::Px(h * 0.3 - 5.0),
                        width: Val::Px(3.0),
                        height: Val::Px(5.0),
                        ..default()
                    },
                    BackgroundColor(Color::srgb(0.85, 0.65, 0.2)),
                ));
            }
        }
        // Health bar: green, then yellow, then red as it runs down.
        icon.spawn((
            Node {
                width: Val::Percent(100.0),
                height: Val::Px(5.0),
                margin: UiRect::top(Val::Px(2.0)),
                border: UiRect::all(Val::Px(1.0)),
                ..default()
            },
            BackgroundColor(Color::srgb(0.25, 0.04, 0.04)),
            BorderColor::all(Color::srgb(0.02, 0.02, 0.02)),
        ))
        .with_children(|b| {
            b.spawn((
                Node {
                    width: Val::Percent(health.clamp(0.0, 1.0) * 100.0),
                    height: Val::Percent(100.0),
                    ..default()
                },
                BackgroundColor(bar),
            ));
        });
    });
}

fn measure_panel(panel: Single<&ComputedNode, With<SelectionPanel>>, mut height: ResMut<PanelHeight>) {
    let h = panel.size().y * panel.inverse_scale_factor();
    if height.0 != h {
        height.0 = h;
    }
}

fn update_credits(
    credits: Res<Credits>,
    settings: Res<crate::state::Settings>,
    mut text: Single<(&mut Text, &mut Visibility), With<CreditsText>>,
) {
    let (text, vis) = &mut *text;
    let want = if settings.crate_weights.credits > 0 { Visibility::Inherited } else { Visibility::Hidden };
    if **vis != want {
        **vis = want;
    }
    if credits.is_changed() {
        text.0 = format!("Credits: {}", credits.0);
    }
}

#[derive(Component)]
struct Tooltip;

/// How close (in screen pixels) the mouse must be to a unit to show its name.
const HOVER_RADIUS: f32 = 26.0;

/// What a unit is called on its name tag.
pub fn display_name(kind: UnitKind, faction: Faction, enemy: bool) -> &'static str {
    match (kind, enemy || faction != PLAYER_FACTION) {
        (UnitKind::Hero, false) => "Commander",
        (UnitKind::Hero, true) => "Enemy Commander",
        (UnitKind::Infantry, false) => "Rifleman",
        (UnitKind::Infantry, true) => "Enemy Rifleman",
        (UnitKind::Tank, false) => "Behemoth Heavy Tank",
        (UnitKind::Tank, true) => "Enemy Behemoth Tank",
        (UnitKind::Medic, false) => "Field Medic",
        (UnitKind::Medic, true) => "Enemy Field Medic",
        (UnitKind::Gunner, false) => "Machine Gunner",
        (UnitKind::Gunner, true) => "Enemy Machine Gunner",
    }
}

#[allow(clippy::type_complexity)]
fn hover_tooltip(
    window: Single<&Window, With<PrimaryWindow>>,
    camera: Single<(&Camera, &GlobalTransform), With<RtsCamera>>,
    units: Query<(&Unit, &Faction, &Health, &GlobalTransform, &InheritedVisibility, Has<EnemyAi>)>,
    crates: Query<(&GlobalTransform, &InheritedVisibility), With<Crate>>,
    mut tip: Single<(&mut Text, &mut Node, &mut Visibility), With<Tooltip>>,
) {
    let (text, node, vis) = &mut *tip;
    let Some(cursor) = window.cursor_position() else {
        **vis = Visibility::Hidden;
        return;
    };
    let (camera, cam_t) = *camera;
    let on_screen = |p: Vec3| camera.world_to_viewport(cam_t, p).ok();

    // The nearest visible unit (or crate) under the mouse.
    let mut best: Option<(f32, String)> = None;
    for (unit, faction, hp, gt, shown, enemy) in &units {
        if !shown.get() {
            continue;
        }
        let center = gt.translation() + Vec3::Y * unit.kind.center_height() * unit_scale(unit.kind);
        if let Some(p) = on_screen(center) {
            let d = p.distance(cursor);
            if d < HOVER_RADIUS && best.as_ref().is_none_or(|(bd, _)| d < *bd) {
                let name = display_name(unit.kind, *faction, enemy);
                best = Some((d, format!("{name}  {}/{}", hp.current.max(0.0).ceil(), hp.max)));
            }
        }
    }
    for (gt, shown) in &crates {
        if !shown.get() {
            continue;
        }
        if let Some(p) = on_screen(gt.translation() + Vec3::Y * 0.4) {
            let d = p.distance(cursor);
            if d < HOVER_RADIUS && best.as_ref().is_none_or(|(bd, _)| d < *bd) {
                best = Some((d, "Supply crate".to_string()));
            }
        }
    }

    match best {
        Some((_, label)) => {
            if text.0 != label {
                text.0 = label;
            }
            node.left = Val::Px(cursor.x + 16.0);
            node.top = Val::Px(cursor.y + 14.0);
            **vis = Visibility::Inherited;
        }
        None => **vis = Visibility::Hidden,
    }
}

// ------------------------------------------------------------ health bars

/// A health bar floating over a unit (a screen-space UI bar, so it stays the
/// same readable size at any zoom). Shown for selected units and for anyone
/// who has taken damage, while they're in sight.
#[derive(Component)]
struct HealthBar {
    owner: Entity,
}

#[derive(Component)]
struct HealthFill;

/// Marks units that already have a bar.
#[derive(Component)]
struct HasHealthBar;

fn bar_width(kind: UnitKind) -> f32 {
    match kind {
        UnitKind::Hero => 40.0,
        UnitKind::Tank => 56.0,
        UnitKind::Infantry | UnitKind::Medic => 28.0,
        UnitKind::Gunner => 32.0,
    }
}

fn add_health_bars(mut commands: Commands, units: Query<(Entity, &Unit), (With<Health>, Without<HasHealthBar>)>) {
    for (e, unit) in &units {
        let w = bar_width(unit.kind);
        commands.entity(e).insert(HasHealthBar);
        commands
            .spawn((
                Node {
                    position_type: PositionType::Absolute,
                    width: Val::Px(w),
                    height: Val::Px(5.0),
                    border: UiRect::all(Val::Px(1.0)),
                    ..default()
                },
                // Red is the health that's gone.
                BackgroundColor(Color::srgb(0.75, 0.08, 0.06)),
                BorderColor::all(Color::srgba(0.0, 0.0, 0.0, 0.8)),
                Visibility::Hidden,
                // Under the HUD panels and tooltips.
                GlobalZIndex(-1),
                HealthBar { owner: e },
                in_game(),
            ))
            .with_children(|p| {
                p.spawn((
                    Node {
                        width: Val::Percent(100.0),
                        height: Val::Percent(100.0),
                        ..default()
                    },
                    BackgroundColor(Color::srgb(0.2, 0.85, 0.2)),
                    HealthFill,
                ));
            });
    }
}

#[allow(clippy::type_complexity)]
fn place_health_bars(
    mut commands: Commands,
    camera: Single<(&Camera, &GlobalTransform), With<RtsCamera>>,
    units: Query<(&Unit, &Health, &GlobalTransform, &InheritedVisibility, Has<Selected>)>,
    mut bars: Query<(Entity, &HealthBar, &mut Node, &mut Visibility, &Children), Without<HealthFill>>,
    mut fills: Query<&mut Node, (With<HealthFill>, Without<HealthBar>)>,
) {
    let (camera, cam_t) = *camera;
    for (e, bar, mut node, mut vis, children) in &mut bars {
        // The unit died (or left the level): the bar goes with it.
        let Ok((unit, hp, gt, shown, selected)) = units.get(bar.owner) else {
            commands.entity(e).despawn();
            continue;
        };
        let damaged = hp.current < hp.max;
        let want_shown = shown.get() && (selected || damaged);
        let top = if unit.kind.is_vehicle() { 1.7 } else { 1.25 };
        let head = gt.translation() + Vec3::Y * top * unit_scale(unit.kind);
        let screen = camera.world_to_viewport(cam_t, head).ok();
        let (Some(screen), true) = (screen, want_shown) else {
            if *vis != Visibility::Hidden {
                *vis = Visibility::Hidden;
            }
            continue;
        };
        let w = bar_width(unit.kind);
        node.left = Val::Px(screen.x - w / 2.0);
        node.top = Val::Px(screen.y - 3.0);
        if *vis != Visibility::Inherited {
            *vis = Visibility::Inherited;
        }
        let frac = (hp.current.max(0.0) / hp.max.max(1.0)) * 100.0;
        for child in children.iter() {
            if let Ok(mut fill) = fills.get_mut(child) {
                fill.width = Val::Percent(frac);
            }
        }
    }
}
