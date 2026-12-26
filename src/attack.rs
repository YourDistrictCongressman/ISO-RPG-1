//! Attack orders: pick an enemy for the selected units to go after.
//!
//! With units selected, hovering over an enemy you can see puts a red outline
//! round it with "ATTACK" above it; right click it to order the attack. Or
//! press T to start picking a target (the cursor says so), then left click
//! the enemy; right click or T again cancels.
//!
//! Units with an attack order close to their weapon range, stop, and shoot
//! that target until it dies, then go back to firing at whatever's nearest.
//! A move order cancels the attack.
//!
//! Ctrl + left click a tree to have the selected units shoot it down
//! (Red Alert style forced attack). Hold Ctrl to see which tree you'd hit.

use bevy::prelude::*;
use bevy::window::PrimaryWindow;

use crate::camera::RtsCamera;
use crate::combat::{flat_dist, hostile};
use crate::fog::Dormant;
use crate::grenade::GrenadeAim;
use crate::map::MapData;
use crate::minimap::cursor_over_hud;
use crate::hud::PanelHeight;
use crate::selection::{PLAYER_FACTION, SelectionSet};
use crate::state::{AppState, SetupSet, in_game, not_paused};
use crate::trees::{Tree, TreeOrder};
use crate::units::{Faction, Path, Selected, Unit, plan_path, unit_scale};

pub struct AttackPlugin;

impl Plugin for AttackPlugin {
    fn build(&self, app: &mut App) {
        app.init_resource::<AttackMode>()
            .add_systems(OnEnter(AppState::InGame), (spawn_marker, reset_mode).in_set(SetupSet::Spawn))
            .add_systems(
                Update,
                (attack_input.before(SelectionSet), follow_attack_orders)
                    .chain()
                    .run_if(in_state(AppState::InGame))
                    .run_if(not_paused),
            )
            .add_systems(Update, show_attack_marker.run_if(in_state(AppState::InGame)));
    }
}

/// How close (in screen pixels) the mouse must be to an enemy to target it.
const TARGET_RADIUS: f32 = 28.0;

/// This unit has been ordered to attack `target`.
#[derive(Component)]
pub struct AttackOrder {
    pub target: Entity,
    replan: f32,
}

impl AttackOrder {
    pub fn new(target: Entity) -> Self {
        Self { target, replan: 0.0 }
    }
}

#[derive(Resource, Default)]
pub struct AttackMode {
    /// Picking a target (after pressing T).
    pub active: bool,
    /// A click this frame was used to give or cancel an attack order.
    used_click: bool,
}

impl AttackMode {
    pub fn blocks_clicks(&self) -> bool {
        self.active || self.used_click
    }
}

#[derive(Component)]
struct TargetOutline;

#[derive(Component)]
struct TargetLabel;

#[derive(Component)]
struct PickHint;

fn reset_mode(mut mode: ResMut<AttackMode>) {
    *mode = AttackMode::default();
}

fn spawn_marker(mut commands: Commands) {
    let red = Color::srgb(1.0, 0.12, 0.08);
    // The red outline box, with "ATTACK" above it.
    commands
        .spawn((
            Node {
                position_type: PositionType::Absolute,
                border: UiRect::all(Val::Px(2.0)),
                ..default()
            },
            BorderColor::all(red),
            BackgroundColor(Color::srgba(1.0, 0.1, 0.05, 0.08)),
            Visibility::Hidden,
            GlobalZIndex(15),
            TargetOutline,
            in_game(),
        ))
        .with_children(|p| {
            p.spawn((
                Node {
                    position_type: PositionType::Absolute,
                    bottom: Val::Percent(100.0),
                    left: Val::Px(-30.0),
                    right: Val::Px(-30.0),
                    margin: UiRect::bottom(Val::Px(3.0)),
                    justify_content: JustifyContent::Center,
                    ..default()
                },
                TargetLabel,
            ))
            .with_children(|l| {
                l.spawn((
                    Text::new("[+] ATTACK"),
                    TextFont {
                        font_size: 15.0,
                        ..default()
                    },
                    TextColor(red),
                    TextShadow::default(),
                ));
            });
        });
    // Cursor hint while picking a target.
    commands.spawn((
        Text::new("[+] ATTACK: click an enemy (right click to cancel)"),
        TextFont {
            font_size: 15.0,
            ..default()
        },
        TextColor(red),
        TextShadow::default(),
        Node {
            position_type: PositionType::Absolute,
            ..default()
        },
        Visibility::Hidden,
        GlobalZIndex(31),
        PickHint,
        in_game(),
    ));
}

fn ctrl_held(keys: &ButtonInput<KeyCode>) -> bool {
    keys.pressed(KeyCode::ControlLeft) || keys.pressed(KeyCode::ControlRight)
}

/// The visible tree closest to the mouse (aiming at its lower canopy).
fn tree_under_cursor(
    window: &Window,
    camera: &Camera,
    cam_t: &GlobalTransform,
    trees: &Query<(Entity, &GlobalTransform, &InheritedVisibility, &Tree)>,
) -> Option<(Entity, Vec3, f32)> {
    let cursor = window.cursor_position()?;
    let mut best: Option<(Entity, Vec3, f32, f32)> = None;
    for (e, gt, shown, tree) in trees {
        if !shown.get() || tree.hp <= 0.0 {
            continue;
        }
        let scale = gt.compute_transform().scale.y;
        let Ok(p) = camera.world_to_viewport(cam_t, gt.translation() + Vec3::Y * 1.6 * scale) else { continue };
        let d = p.distance(cursor);
        if d < TARGET_RADIUS * 1.4 && best.is_none_or(|b| d < b.3) {
            best = Some((e, gt.translation(), scale, d));
        }
    }
    best.map(|(e, p, s, _)| (e, p, s))
}

/// Outline-box size used for tanks (soldiers use their model scale).
const TANK_BOX_SCALE: f32 = 1.6;

/// The visible enemy closest to the mouse, if it's close enough.
fn enemy_under_cursor(
    window: &Window,
    camera: &Camera,
    cam_t: &GlobalTransform,
    enemies: &Query<(Entity, &Unit, &Faction, &GlobalTransform, &InheritedVisibility), Without<Dormant>>,
) -> Option<(Entity, Vec3, f32)> {
    let cursor = window.cursor_position()?;
    let mut best: Option<(Entity, Vec3, f32, f32)> = None;
    for (e, unit, faction, gt, shown) in enemies {
        if !hostile(PLAYER_FACTION, *faction) || !shown.get() {
            continue;
        }
        let scale = unit_scale(unit.kind);
        let center = gt.translation() + Vec3::Y * unit.kind.center_height() * scale;
        let Ok(p) = camera.world_to_viewport(cam_t, center) else { continue };
        let d = p.distance(cursor);
        // Tanks are big: easier to click, and their box is taller.
        let (reach, scale) = if unit.kind.is_vehicle() { (TARGET_RADIUS * 2.0, TANK_BOX_SCALE) } else { (TARGET_RADIUS, scale) };
        if d < reach && best.is_none_or(|b| d < b.3) {
            best = Some((e, gt.translation(), scale, d));
        }
    }
    best.map(|(e, p, s, _)| (e, p, s))
}

#[allow(clippy::too_many_arguments)]
fn attack_input(
    mut commands: Commands,
    keys: Res<ButtonInput<KeyCode>>,
    mouse: Res<ButtonInput<MouseButton>>,
    mut mode: ResMut<AttackMode>,
    aim: Res<GrenadeAim>,
    panel: Res<PanelHeight>,
    window: Single<&Window, With<PrimaryWindow>>,
    camera: Single<(&Camera, &GlobalTransform), With<RtsCamera>>,
    enemies: Query<(Entity, &Unit, &Faction, &GlobalTransform, &InheritedVisibility), Without<Dormant>>,
    selected: Query<(Entity, &Faction), (With<Unit>, With<Selected>)>,
    trees: Query<(Entity, &GlobalTransform, &InheritedVisibility, &Tree)>,
    settings: Res<crate::state::Settings>,
    mut route: ResMut<crate::selection::ShiftRoute>,
    mut queues: Query<&mut crate::selection::Waypoints>,
    mut toast: ResMut<crate::crates::ToastRequest>,
) {
    mode.used_click = false;
    // Shift: add this to the end of each unit's queue of orders (after
    // the first order of a new Shift route, which starts straight away).
    let queueing = settings.multi_path && crate::selection::shift_held(&keys);
    let append = queueing && route.active;
    let mut queue = |commands: &mut Commands, step: crate::selection::Step| {
        for (e, f) in &selected {
            if *f != PLAYER_FACTION {
                continue;
            }
            match queues.get_mut(e) {
                Ok(mut q) => q.0.push_back(step),
                Err(_) => {
                    commands.entity(e).insert(crate::selection::Waypoints(std::collections::VecDeque::from([step])));
                }
            }
        }
    };
    let have_units = selected.iter().any(|(_, f)| *f == PLAYER_FACTION);
    if !have_units || aim.active {
        mode.active = false;
        return;
    }
    if keys.just_pressed(KeyCode::KeyT) {
        mode.active = !mode.active;
    }
    let over_hud = cursor_over_hud(&window, &panel);
    let (camera, cam_t) = *camera;
    let target = if over_hud {
        None
    } else {
        enemy_under_cursor(&window, camera, cam_t, &enemies).map(|(e, _, _)| e)
    };

    let order = |commands: &mut Commands, target: Entity| {
        for (e, f) in &selected {
            if *f == PLAYER_FACTION {
                commands
                    .entity(e)
                    .remove::<(TreeOrder, crate::morale::Fleeing, crate::morale::Investigating, crate::selection::Waypoints, crate::medic::MedicTask, crate::stance::Overwatch, crate::outranged::Charging, crate::outranged::Outranged)>()
                    .insert(AttackOrder::new(target));
                if queueing {
                    commands.entity(e).insert(crate::selection::Waypoints::default());
                }
            }
        }
    };
    // An attack: queued on with Shift, or given now.
    let mut attack = |commands: &mut Commands, route: &mut crate::selection::ShiftRoute, target: Entity| {
        if append {
            queue(commands, crate::selection::Step::Attack(target));
        } else {
            order(commands, target);
        }
        if queueing {
            route.active = true;
        }
    };

    // Ctrl + left click a tree: shoot it down. While queueing with Shift,
    // Ctrl is optional (Shift + left click a tree), unless one of your own
    // units is right under the cursor (that click adds it to the selection).
    let own_unit_under = || {
        window.cursor_position().is_some_and(|c| {
            enemies.iter().any(|(_, u, f, gt, shown)| {
                *f == PLAYER_FACTION
                    && shown.get()
                    && camera
                        .world_to_viewport(cam_t, gt.translation() + Vec3::Y * u.kind.center_height() * unit_scale(u.kind))
                        .is_ok_and(|p| p.distance(c) < TARGET_RADIUS)
            })
        })
    };
    let tree_click = settings.force_attack && (ctrl_held(&keys) || (queueing && !own_unit_under()));
    if tree_click && mouse.just_pressed(MouseButton::Left) && !over_hud && !mode.active {
        if let Some((tree, _, _)) = tree_under_cursor(&window, camera, cam_t, &trees) {
            info!("Tree order: {tree:?} (queued: {append})");
            if append {
                queue(&mut commands, crate::selection::Step::Tree(tree));
                toast.0 = Some("Tree added to the queue".into());
            } else {
                for (e, f) in &selected {
                    if *f == PLAYER_FACTION {
                        commands
                            .entity(e)
                            .remove::<(AttackOrder, Path, crate::morale::Fleeing, crate::morale::Investigating, crate::selection::Waypoints, crate::medic::MedicTask, crate::stance::Overwatch, crate::outranged::Charging, crate::outranged::Outranged)>()
                            .insert(TreeOrder::new(tree));
                        if queueing {
                            commands.entity(e).insert(crate::selection::Waypoints::default());
                        }
                    }
                }
            }
            if queueing {
                route.active = true;
            }
            mode.used_click = true;
            return;
        }
    }

    if mode.active {
        if mouse.just_pressed(MouseButton::Right) {
            mode.active = false;
            mode.used_click = true;
        } else if mouse.just_pressed(MouseButton::Left) && !over_hud {
            mode.used_click = true;
            if let Some(t) = target {
                attack(&mut commands, &mut route, t);
                mode.active = false;
            }
        }
    } else if mouse.just_pressed(MouseButton::Right) && !over_hud {
        if let Some(t) = target {
            // Right click on an enemy: attack it instead of moving there.
            attack(&mut commands, &mut route, t);
            mode.used_click = true;
        }
    }
}

/// Units with an attack order chase their target to weapon range, then stand
/// and shoot. (combat.rs makes them fire at it.)
fn follow_attack_orders(
    mut commands: Commands,
    time: Res<Time>,
    map: Res<MapData>,
    mut units: Query<(Entity, &Unit, &mut Transform, &mut AttackOrder, Has<Path>, Has<crate::cover::Maneuver>)>,
    targets: Query<&Transform, (With<Unit>, Without<AttackOrder>)>,
) {
    let dt = time.delta_secs();
    for (e, unit, mut t, mut order, moving, seeking) in &mut units {
        if seeking {
            // Getting into cover near the target first (cover.rs).
            continue;
        }
        // Target dead or gone: order done.
        let Ok(target) = targets.get(order.target) else {
            commands.entity(e).remove::<AttackOrder>();
            continue;
        };
        order.replan -= dt;
        let goal = target.translation;
        let d = flat_dist(t.translation, goal);
        // In range, with a shot (not a rock or tree between them that would
        // stop every bullet): stop and shoot. Otherwise close in.
        let shot = unit.kind.is_vehicle() || !crate::combat::hidden_behind(&map, t.translation, goal);
        if d <= crate::combat::effective_range(unit.kind.range(), t.translation.y, goal.y) * 0.9 && shot {
            if moving {
                commands.entity(e).remove::<Path>();
            }
            crate::combat::turn_towards(&mut t, goal, unit.kind.turn_rate() * dt);
        } else if order.replan <= 0.0 {
            order.replan = 0.5;
            match plan_path(&map, t.translation, goal) {
                Some(path) => {
                    commands.entity(e).insert(path);
                }
                None => {
                    commands.entity(e).remove::<AttackOrder>();
                }
            }
        }
    }
}

#[allow(clippy::too_many_arguments, clippy::type_complexity)]
fn show_attack_marker(
    mode: Res<AttackMode>,
    aim: Res<GrenadeAim>,
    panel: Res<PanelHeight>,
    window: Single<&Window, With<PrimaryWindow>>,
    camera: Single<(&Camera, &GlobalTransform), With<RtsCamera>>,
    enemies: Query<(Entity, &Unit, &Faction, &GlobalTransform, &InheritedVisibility), Without<Dormant>>,
    selected: Query<&Faction, (With<Unit>, With<Selected>)>,
    orders: Query<(&GlobalTransform, &AttackOrder), With<Selected>>,
    keys: Res<ButtonInput<KeyCode>>,
    trees: Query<(Entity, &GlobalTransform, &InheritedVisibility, &Tree)>,
    all: Query<&GlobalTransform, With<Unit>>,
    settings: Res<crate::state::Settings>,
    mut outline: Single<(&mut Node, &mut Visibility), (With<TargetOutline>, Without<PickHint>)>,
    mut hint: Single<(&mut Node, &mut Visibility), (With<PickHint>, Without<TargetOutline>)>,
    mut gizmos: Gizmos,
) {
    let (camera, cam_t) = *camera;
    let have_units = selected.iter().any(|f| *f == PLAYER_FACTION);
    let over_hud = cursor_over_hud(&window, &panel);

    // Current targets of the selected units: a red ring on the ground and a
    // thin line from each attacker.
    let red = Color::srgb(1.0, 0.15, 0.1);
    for (gt, order) in &orders {
        if let Ok(tt) = all.get(order.target) {
            let at = tt.translation() + Vec3::Y * 0.06;
            gizmos.circle(Isometry3d::new(at, Quat::from_rotation_x(std::f32::consts::FRAC_PI_2)), 0.5, red);
            gizmos.line(gt.translation() + Vec3::Y * 0.1, at, red.with_alpha(0.35));
        }
    }

    // Outline the enemy under the mouse (or, holding Ctrl, the tree).
    let can_pick = have_units && !aim.active && !over_hud;
    let queueing = settings.multi_path && crate::selection::shift_held(&keys);
    let tree_hover = if can_pick && settings.force_attack && (ctrl_held(&keys) || queueing) {
        tree_under_cursor(&window, camera, cam_t, &trees)
    } else {
        None
    };
    let hovered = if tree_hover.is_some() {
        None
    } else if can_pick {
        enemy_under_cursor(&window, camera, cam_t, &enemies)
    } else {
        None
    };
    // (feet, height in tiles, box width / height)
    let boxed = match (tree_hover, hovered) {
        (Some((_, feet, scale)), _) => Some((feet, 4.4 * scale, 0.45)),
        (None, Some((_, feet, scale))) => Some((feet, 1.15 * scale, if scale >= TANK_BOX_SCALE { 1.5 } else { 0.7 })),
        _ => None,
    };
    let (node, vis) = &mut *outline;
    match boxed.and_then(|(feet, height, aspect)| {
        let top = camera.world_to_viewport(cam_t, feet + Vec3::Y * height).ok()?;
        let bottom = camera.world_to_viewport(cam_t, feet).ok()?;
        Some((top, bottom, aspect))
    }) {
        Some((top, bottom, aspect)) => {
            let h = (bottom.y - top.y).abs() + 12.0;
            let w = h * aspect;
            let cx = (top.x + bottom.x) / 2.0;
            node.left = Val::Px(cx - w / 2.0);
            node.top = Val::Px(top.y.min(bottom.y) - 6.0);
            node.width = Val::Px(w);
            node.height = Val::Px(h);
            **vis = Visibility::Inherited;
        }
        None => **vis = Visibility::Hidden,
    }

    // Picking-a-target hint by the cursor.
    let (hnode, hvis) = &mut *hint;
    match window.cursor_position().filter(|_| mode.active && hovered.is_none()) {
        Some(c) => {
            hnode.left = Val::Px(c.x + 16.0);
            hnode.top = Val::Px(c.y + 14.0);
            **hvis = Visibility::Inherited;
        }
        None => **hvis = Visibility::Hidden,
    }
}
