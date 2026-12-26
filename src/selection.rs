//! Mouse input: click / box selection and right-click move orders.
//!
//! Multi-path (if on in the settings): hold Shift and right click several
//! spots to give the selected units a route of waypoints. Letting go of
//! Shift deselects them, so a stray click can't wipe the route.

use bevy::prelude::*;
use bevy::window::PrimaryWindow;

use crate::camera::RtsCamera;
use crate::fog::Dormant;
use crate::hud::PanelHeight;
use crate::minimap::cursor_over_hud;
use crate::map::MapData;
use crate::state::{AppState, SetupSet, in_game, not_paused};
use crate::units::{Faction, Path, Selected, UNIT_CENTER_HEIGHT, Unit, plan_path};
use std::collections::VecDeque;

pub struct SelectionPlugin;

impl Plugin for SelectionPlugin {
    fn build(&self, app: &mut App) {
        app.init_resource::<DragState>()
            .init_resource::<ShiftRoute>()
            .add_systems(OnEnter(AppState::InGame), spawn_selection_box.in_set(SetupSet::Spawn))
            .add_systems(
                Update,
                (select_units, order_move)
                    .in_set(SelectionSet)
                    .run_if(in_state(AppState::InGame))
                    .run_if(not_paused)
                    .run_if(not_aiming),
            )
            .add_systems(
                Update,
                (end_shift_route, follow_waypoints, draw_waypoints, draw_range_rings)
                    .after(SelectionSet)
                    .run_if(in_state(AppState::InGame))
                    .run_if(not_paused),
            );
    }
}

/// Orders still to carry out after the current one, in order (Shift +
/// right click on the ground or an enemy, Shift + Ctrl + click a tree).
#[derive(Component, Default)]
pub struct Waypoints(pub VecDeque<Step>);

/// One queued order.
#[derive(Clone, Copy, PartialEq, Debug)]
pub enum Step {
    /// Walk here.
    Move(Vec3),
    /// Go after this enemy until it's dead.
    Attack(Entity),
    /// Shoot this tree down.
    Tree(Entity),
}

/// A Shift route (moves, attacks, trees) is being laid down.
#[derive(Resource, Default)]
pub(crate) struct ShiftRoute {
    pub active: bool,
}

pub(crate) fn shift_held(keys: &ButtonInput<KeyCode>) -> bool {
    keys.pressed(KeyCode::ShiftLeft) || keys.pressed(KeyCode::ShiftRight)
}

/// Mouse selection and move orders. Other input that can take a click
/// first (like aiming a grenade) runs before this.
#[derive(SystemSet, Debug, Clone, PartialEq, Eq, Hash)]
pub struct SelectionSet;

/// Clicks belong to the grenade while one is being aimed (and on the frame it's thrown or cancelled).
fn not_aiming(aim: Res<crate::grenade::GrenadeAim>, attack: Res<crate::attack::AttackMode>) -> bool {
    !aim.blocks_clicks() && !attack.blocks_clicks()
}

/// Faction the player controls.
pub const PLAYER_FACTION: Faction = Faction::Red;
/// How far (in screen pixels) the mouse must move before a click becomes a drag.
const DRAG_THRESHOLD: f32 = 6.0;

#[derive(Resource, Default)]
struct DragState {
    start: Option<Vec2>,
}

#[derive(Component)]
struct SelectionBox;

fn spawn_selection_box(mut commands: Commands) {
    commands.spawn((
        Node {
            position_type: PositionType::Absolute,
            ..default()
        },
        BackgroundColor(Color::srgba(0.3, 1.0, 0.3, 0.15)),
        Visibility::Hidden,
        SelectionBox,
        in_game(),
    ));
}

/// Where the mouse cursor points on the ground, if anywhere.
pub fn cursor_ground_point(
    window: &Window,
    camera: &Camera,
    cam_transform: &GlobalTransform,
    map: &MapData,
) -> Option<Vec3> {
    let cursor = window.cursor_position()?;
    let ray = camera.viewport_to_world(cam_transform, cursor).ok()?;
    map.ray_hit(ray.origin, *ray.direction)
}

/// Is the mouse over an on-screen button (e.g. game speed)?
fn over_button(buttons: &Query<&Interaction, With<Button>>) -> bool {
    buttons.iter().any(|i| *i != Interaction::None)
}

fn select_units(
    mut commands: Commands,
    mouse: Res<ButtonInput<MouseButton>>,
    keys: Res<ButtonInput<KeyCode>>,
    window: Single<&Window, With<PrimaryWindow>>,
    camera: Single<(&Camera, &GlobalTransform), With<RtsCamera>>,
    mut drag: ResMut<DragState>,
    mut sel_box: Single<(&mut Node, &mut Visibility), With<SelectionBox>>,
    panel: Res<PanelHeight>,
    buttons: Query<&Interaction, With<Button>>,
    units: Query<(Entity, &GlobalTransform, &Faction, Has<Selected>), (With<Unit>, Without<Dormant>, Without<crate::units::Npc>)>,
    kinds: Query<&Unit>,
) {
    let Some(cursor) = window.cursor_position() else {
        return;
    };
    let (camera, cam_transform) = *camera;
    let (node, vis) = &mut *sel_box;

    if mouse.just_pressed(MouseButton::Left) && !cursor_over_hud(&window, &panel) && !over_button(&buttons) {
        drag.start = Some(cursor);
    }

    let Some(start) = drag.start else {
        return;
    };
    let dragging = start.distance(cursor) > DRAG_THRESHOLD;

    if mouse.pressed(MouseButton::Left) {
        if dragging {
            let min = start.min(cursor);
            let size = (start - cursor).abs();
            node.left = Val::Px(min.x);
            node.top = Val::Px(min.y);
            node.width = Val::Px(size.x);
            node.height = Val::Px(size.y);
            **vis = Visibility::Visible;
        }
        return;
    }

    // Mouse released: apply the selection.
    if mouse.just_released(MouseButton::Left) {
        drag.start = None;
        **vis = Visibility::Hidden;
        let additive = keys.pressed(KeyCode::ShiftLeft) || keys.pressed(KeyCode::ShiftRight);

        let screen_pos = |gt: &GlobalTransform| {
            camera
                .world_to_viewport(cam_transform, gt.translation() + Vec3::Y * UNIT_CENTER_HEIGHT)
                .ok()
        };

        let mut picked: Vec<Entity> = Vec::new();
        if dragging {
            let min = start.min(cursor);
            let max = start.max(cursor);
            for (e, gt, faction, _) in &units {
                if *faction != PLAYER_FACTION {
                    continue;
                }
                if let Some(p) = screen_pos(gt) {
                    if p.x >= min.x && p.x <= max.x && p.y >= min.y && p.y <= max.y {
                        picked.push(e);
                    }
                }
            }
        } else {
            // Single click: anywhere on a unit's body, feet to head. Each
            // unit is a screen-space capsule from its feet to the top of its
            // head, as wide as its body looks at the current zoom.
            let mut best: Option<(Entity, f32)> = None;
            for (e, gt, faction, _) in &units {
                if *faction != PLAYER_FACTION {
                    continue;
                }
                let kind = kinds.get(e).map(|u| u.kind).unwrap_or(crate::units::UnitKind::Infantry);
                let scale = crate::units::unit_scale(kind);
                let (height, width) = if kind.is_vehicle() { (1.5, 1.4) } else { (1.25 * scale, 0.32 * scale) };
                let feet = gt.translation();
                let (Ok(a), Ok(b)) = (
                    camera.world_to_viewport(cam_transform, feet),
                    camera.world_to_viewport(cam_transform, feet + Vec3::Y * height),
                ) else {
                    continue;
                };
                // Body width in pixels, from how tall the unit is on screen.
                let px_per_tile = a.distance(b) / height;
                let radius = (width * px_per_tile).max(10.0);
                let ab = b - a;
                let k = if ab.length_squared() < 1e-6 { 0.0 } else { ((cursor - a).dot(ab) / ab.length_squared()).clamp(0.0, 1.0) };
                let d = cursor.distance(a + ab * k);
                if d < radius && best.is_none_or(|(_, bd)| d < bd) {
                    best = Some((e, d));
                }
            }
            picked.extend(best.map(|(e, _)| e));
        }

        if !additive {
            for (e, _, _, selected) in &units {
                if selected && !picked.contains(&e) {
                    commands.entity(e).remove::<Selected>();
                }
            }
        }
        for e in picked {
            commands.entity(e).insert(Selected);
        }
    }
}

#[allow(clippy::too_many_arguments, clippy::type_complexity)]
fn order_move(
    mut commands: Commands,
    mouse: Res<ButtonInput<MouseButton>>,
    keys: Res<ButtonInput<KeyCode>>,
    settings: Res<crate::state::Settings>,
    mut route: ResMut<ShiftRoute>,
    map: Res<MapData>,
    window: Single<&Window, With<PrimaryWindow>>,
    camera: Single<(&Camera, &GlobalTransform), With<RtsCamera>>,
    mut selected: Query<(Entity, &Unit, &Transform, Option<&mut Waypoints>), With<Selected>>,
    panel: Res<PanelHeight>,
    buttons: Query<&Interaction, With<Button>>,
) {
    if !mouse.just_pressed(MouseButton::Right) || cursor_over_hud(&window, &panel) || over_button(&buttons) {
        return;
    }
    let (camera, cam_transform) = *camera;
    let Some(target) = cursor_ground_point(&window, camera, cam_transform, &map) else {
        return;
    };
    let queueing = settings.multi_path && shift_held(&keys);
    // Adding a waypoint to a route already started this Shift hold.
    let append = queueing && route.active;
    if queueing {
        route.active = true;
    }

    let group: Vec<(Entity, Vec3, bool)> = selected.iter().map(|(e, u, t, _)| (e, t.translation, u.kind.is_vehicle())).collect();
    for (e, dest) in formation(&map, &group, target) {
        let Ok((_, _, t, waypoints)) = selected.get_mut(e) else { continue };
        if append {
            match waypoints {
                Some(mut w) => w.0.push_back(Step::Move(dest)),
                None => {
                    commands.entity(e).insert(Waypoints(VecDeque::from([Step::Move(dest)])));
                }
            }
            continue;
        }
        // A move order cancels any attack order (and any old route).
        commands.entity(e).remove::<(
            crate::attack::AttackOrder,
            crate::trees::TreeOrder,
            crate::morale::Fleeing,
            crate::morale::Investigating,
            Waypoints,
        )>();
        commands.entity(e).remove::<(
            crate::cover::SeekingCover,
            crate::cover::InCover,
            crate::cover::Prone,
            crate::cover::Maneuver,
            crate::medic::MedicTask,
            crate::stance::Overwatch,
            crate::outranged::Charging,
            crate::outranged::Outranged,
            crate::cover::CoverTarget,
        )>();
        if queueing {
            commands.entity(e).insert(Waypoints::default());
        }
        match plan_path(&map, t.translation, dest) {
            Some(path) => {
                // (cover.rs checks for cover right by the destination.)
                commands.entity(e).insert((path, crate::cover::MoveOrder { dest }));
            }
            None => {
                commands.entity(e).remove::<Path>();
            }
        }
    }
}

/// Room for each soldier in a group's formation, and for each tank.
const SOLDIER_SPACING: f32 = 0.85;
const TANK_SPACING: f32 = 2.8;

/// Where each unit of a group goes for a move order: a loose block of
/// soldiers centred on the target, square-ish and turned to face the way
/// the group is heading, with any tanks in a wider block behind them. Slots
/// on a tree, a rock, a ledge or off the map move to the nearest open spot.
/// Units keep their places: the front of the group takes the front row,
/// the left of it the left of each row, so nobody crosses over getting there.
fn formation(map: &MapData, group: &[(Entity, Vec3, bool)], target: Vec3) -> Vec<(Entity, Vec3)> {
    if group.is_empty() {
        return Vec::new();
    }
    let centroid = group.iter().map(|g| g.1).sum::<Vec3>() / group.len() as f32;
    let fwd = Vec3::new(target.x - centroid.x, 0.0, target.z - centroid.z).normalize_or(Vec3::NEG_Z);
    let right = Vec3::new(-fwd.z, 0.0, fwd.x);
    let block = |n: usize, spacing: f32, centre: Vec3| -> Vec<Vec3> {
        let cols = (n as f32).sqrt().ceil().max(1.0) as usize;
        let rows = n.div_ceil(cols);
        (0..n)
            .map(|i| {
                let (row, col) = (i / cols, i % cols);
                // The last row may be short: centre what's in it.
                let in_row = if row == rows - 1 { n - row * cols } else { cols };
                let x = (col as f32 - (in_row - 1) as f32 / 2.0) * spacing;
                let z = (row as f32 - (rows - 1) as f32 / 2.0) * spacing;
                centre + right * x - fwd * z
            })
            .collect()
    };
    let soldiers: Vec<&(Entity, Vec3, bool)> = group.iter().filter(|g| !g.2).collect();
    let tanks: Vec<&(Entity, Vec3, bool)> = group.iter().filter(|g| g.2).collect();
    let depth = |n: usize, spacing: f32| {
        let cols = (n as f32).sqrt().ceil().max(1.0) as usize;
        (n.div_ceil(cols).max(1) - 1) as f32 * spacing
    };
    let tank_centre = if soldiers.is_empty() {
        target
    } else {
        target - fwd * (depth(soldiers.len(), SOLDIER_SPACING) / 2.0 + TANK_SPACING * 0.8 + depth(tanks.len(), TANK_SPACING) / 2.0)
    };
    let mut out = Vec::with_capacity(group.len());
    let mut taken: Vec<(Vec3, f32)> = Vec::new();
    for (members, spacing, centre) in [(&tanks, TANK_SPACING, tank_centre), (&soldiers, SOLDIER_SPACING, target)] {
        if members.is_empty() {
            continue;
        }
        let slots: Vec<Vec3> = block(members.len(), spacing, centre)
            .into_iter()
            .map(|slot| {
                let spot = open_spot(map, slot, target, spacing, &taken);
                taken.push((spot, spacing));
                spot
            })
            .collect();
        out.extend(assign(members, &slots, fwd, right));
    }
    out
}

/// `want` if a unit can stand there (open ground, about the target's height,
/// clear of the other slots), or else the nearest spot that will do.
fn open_spot(map: &MapData, want: Vec3, target: Vec3, spacing: f32, taken: &[(Vec3, f32)]) -> Vec3 {
    let ok = |p: Vec3| {
        let tile = map.tile_of(p);
        map.walkable(tile)
            && map.clamp(p) == p
            && (map.height_at(p.x, p.z) - target.y).abs() <= 1.0
            && taken.iter().all(|(q, s)| flat(*q).distance(flat(p)) >= (s.max(spacing)) * 0.9)
    };
    let fix = |p: Vec3| Vec3::new(p.x, map.height_at(p.x, p.z), p.z);
    if ok(want) {
        return fix(want);
    }
    // Rings round the slot, a little further out each time.
    for ring in 1..=12 {
        let r = ring as f32 * 0.45;
        let steps = 8 * ring;
        for k in 0..steps {
            let a = k as f32 / steps as f32 * std::f32::consts::TAU;
            let p = want + Vec3::new(a.cos() * r, 0.0, a.sin() * r);
            if ok(p) {
                return fix(p);
            }
        }
    }
    fix(map.clamp(target))
}

/// Pair units with slots (made row by row, front first, left to right):
/// the front-most units fill the front row, each row left to right.
fn assign(members: &[&(Entity, Vec3, bool)], slots: &[Vec3], fwd: Vec3, right: Vec3) -> Vec<(Entity, Vec3)> {
    let cols = (members.len() as f32).sqrt().ceil().max(1.0) as usize;
    let mut order: Vec<&(Entity, Vec3, bool)> = members.to_vec();
    order.sort_by(|a, b| b.1.dot(fwd).total_cmp(&a.1.dot(fwd)).then(a.0.cmp(&b.0)));
    for row in order.chunks_mut(cols) {
        row.sort_by(|a, b| a.1.dot(right).total_cmp(&b.1.dot(right)).then(a.0.cmp(&b.0)));
    }
    order.iter().zip(slots).map(|(m, s)| (m.0, *s)).collect()
}

fn flat(p: Vec3) -> Vec2 {
    Vec2::new(p.x, p.z)
}

/// Letting go of Shift after laying a route deselects the units.
fn end_shift_route(
    mut commands: Commands,
    keys: Res<ButtonInput<KeyCode>>,
    mut route: ResMut<ShiftRoute>,
    selected: Query<Entity, With<Selected>>,
) {
    if route.active && !shift_held(&keys) {
        route.active = false;
        for e in &selected {
            commands.entity(e).remove::<Selected>();
        }
    }
}

/// Units with a route start the next order when they finish the current
/// one: the next leg, the next enemy, the next tree. (Fleeing comes first;
/// the route waits.) Orders whose target is already gone are skipped.
#[allow(clippy::type_complexity)]
fn follow_waypoints(
    mut commands: Commands,
    map: Res<MapData>,
    alive: Query<(), With<Unit>>,
    trees: Query<(), With<crate::trees::Tree>>,
    mut units: Query<
        (Entity, &Transform, &mut Waypoints),
        (
            With<Unit>,
            Without<Path>,
            Without<crate::attack::AttackOrder>,
            Without<crate::trees::TreeOrder>,
            Without<crate::morale::Fleeing>,
        ),
    >,
) {
    for (e, t, mut w) in &mut units {
        loop {
            let Some(next) = w.0.pop_front() else {
                commands.entity(e).remove::<Waypoints>();
                break;
            };
            match next {
                Step::Move(to) => {
                    if let Some(path) = plan_path(&map, t.translation, to) {
                        commands.entity(e).insert(path);
                    }
                }
                Step::Attack(target) if alive.contains(target) => {
                    commands.entity(e).insert(crate::attack::AttackOrder::new(target));
                }
                Step::Tree(tree) if trees.contains(tree) => {
                    commands.entity(e).insert(crate::trees::TreeOrder::new(tree));
                }
                // Already dead / felled: on to the next.
                _ => continue,
            }
            break;
        }
    }
}

/// Show what each of your units is doing: for selected units, a line along
/// the current move to a ring at its destination, then on through any
/// queued waypoints (routes show even when not selected); a red line and
/// ring for a tree being shot. (Attack targets are drawn in attack.rs.)
#[allow(clippy::type_complexity)]
/// Each selected unit's firing range, as a faint ring on the ground: anyone
/// inside it can be shot at. It reaches further downhill from high ground.
fn draw_range_rings(
    mut gizmos: Gizmos,
    map: Res<MapData>,
    units: Query<(&Transform, &Faction, &crate::combat::Weapon), (With<Unit>, With<Selected>)>,
) {
    let color = Color::srgba(1.0, 0.78, 0.25, 0.45);
    for (t, faction, weapon) in &units {
        if *faction != PLAYER_FACTION {
            continue;
        }
        let points = range_ring(&map, t.translation, weapon.range, 72);
        for pair in points.windows(2) {
            gizmos.line(pair[0], pair[1], color);
        }
    }
}

/// Points round a unit at `me` marking how far its weapon reaches, following
/// the ground (first and last point the same).
pub fn range_ring(map: &MapData, me: Vec3, range: f32, segments: usize) -> Vec<Vec3> {
    (0..=segments)
        .map(|i| {
            let a = i as f32 / segments as f32 * std::f32::consts::TAU;
            let dir = Vec3::new(a.cos(), 0.0, a.sin());
            // The reach depends on the height of the ground out there, and
            // where "out there" is depends on the reach: settle it in a few steps.
            let mut r = range;
            for _ in 0..3 {
                let p = me + dir * r;
                r = crate::combat::effective_range(range, me.y, map.height_at(p.x, p.z));
            }
            let p = me + dir * r;
            Vec3::new(p.x, map.height_at(p.x, p.z) + 0.1, p.z)
        })
        .collect()
}

fn draw_waypoints(
    mut gizmos: Gizmos,
    targets: Query<&GlobalTransform, With<Unit>>,
    units: Query<
        (&Transform, &Faction, Option<&Waypoints>, Option<&Path>, Has<Selected>, Option<&crate::trees::TreeOrder>),
        (With<Unit>, Without<crate::cover::Maneuver>),
    >,
    trees: Query<&GlobalTransform, With<crate::trees::Tree>>,
) {
    let color = Color::srgba(0.4, 1.0, 0.4, 0.75);
    let red = Color::srgb(1.0, 0.15, 0.1);
    let flat = Quat::from_rotation_x(std::f32::consts::FRAC_PI_2);
    let lift = Vec3::Y * 0.08;
    for (t, faction, w, path, selected, tree) in &units {
        if *faction != PLAYER_FACTION {
            continue;
        }
        let has_route = w.is_some_and(|w| !w.0.is_empty());
        if !selected && !has_route {
            continue;
        }
        let mut prev = t.translation + lift;
        // The current leg, along the planned path, ringed at its end.
        if let Some(path) = path.filter(|p| !p.0.is_empty()) {
            for &p in &path.0 {
                let p = p + lift;
                gizmos.line(prev, p, color);
                prev = p;
            }
            gizmos.circle(Isometry3d::new(prev, flat), 0.35, color);
        }
        if let Some(w) = w {
            for step in &w.0 {
                // Moves in green; queued attacks and trees in red, ringed.
                let (p, c, r) = match *step {
                    Step::Move(p) => (p, color, 0.25),
                    Step::Attack(target) => match targets.get(target) {
                        Ok(g) => (g.translation(), red, 0.55),
                        Err(_) => continue,
                    },
                    Step::Tree(tree) => match trees.get(tree) {
                        Ok(g) => (g.translation(), red, 0.6),
                        Err(_) => continue,
                    },
                };
                let p = p + lift;
                gizmos.line(prev, p, c.with_alpha(0.6));
                gizmos.circle(Isometry3d::new(p, flat), r, c);
                prev = p;
            }
        }
        if let Some(tt) = tree.and_then(|o| trees.get(o.tree).ok()) {
            let at = tt.translation() + Vec3::Y * 0.06;
            gizmos.circle(Isometry3d::new(at, flat), 0.6, red);
            gizmos.line(t.translation + Vec3::Y * 0.1, at, red.with_alpha(0.35));
        }
    }
}

#[cfg(test)]
mod tests {
    use super::*;

    #[test]
    fn a_group_forms_up_on_open_ground_facing_its_way_with_tanks_behind() {
        let mut map = MapData::new(40);
        // A tree right where a slot would go.
        let target = Vec3::new(20.5, 0.0, 10.5);
        let i = map.idx(IVec2::new(20, 10));
        map.blocked[i] = true;
        let e = |i: u32| Entity::from_raw_u32(i).unwrap();
        let mut group: Vec<(Entity, Vec3, bool)> = (0..9).map(|k| (e(k), Vec3::new(18.0 + (k % 3) as f32, 0.0, 30.0 + (k / 3) as f32), false)).collect();
        group.push((e(50), Vec3::new(20.0, 0.0, 34.0), true));
        group.push((e(51), Vec3::new(22.0, 0.0, 34.0), true));
        let slots = formation(&map, &group, target);
        assert_eq!(slots.len(), group.len());
        for (k, (a, pa)) in slots.iter().enumerate() {
            assert!(map.walkable(map.tile_of(*pa)), "{pa} isn't open ground");
            for (b, pb) in &slots[k + 1..] {
                let tank = |x: &Entity| x.index_u32() >= 50;
                let min = if tank(a) || tank(b) { TANK_SPACING * 0.9 } else { SOLDIER_SPACING * 0.9 };
                assert!(flat(*pa).distance(flat(*pb)) >= min - 1e-3, "{pa} and {pb} too close");
            }
        }
        // Heading north (-Z): the tanks are behind (south of) the soldiers.
        let tank_z = slots.iter().filter(|(x, _)| x.index_u32() >= 50).map(|(_, p)| p.z).fold(f32::MIN, f32::max);
        let soldier_z = slots.iter().filter(|(x, _)| x.index_u32() < 50).map(|(_, p)| p.z).fold(f32::MIN, f32::max);
        assert!(tank_z > soldier_z, "tanks at z {tank_z}, soldiers up to {soldier_z}");
        // The soldier furthest west takes a western slot (no crossing over).
        let west = slots.iter().find(|(x, _)| *x == e(0)).unwrap().1;
        let east = slots.iter().find(|(x, _)| *x == e(2)).unwrap().1;
        assert!(west.x < east.x);
    }
}
