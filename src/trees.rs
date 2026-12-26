//! Tall pine trees that turn see-through when a unit (or a crate) is behind
//! them, and that can be destroyed: shot down (Ctrl + click a tree with units
//! selected) or set alight by a grenade, burning for 10 seconds before they
//! fall. Fire also lingers on the ground where a grenade went off.

use bevy::prelude::*;

use crate::camera::screen_axes;
use crate::combat::flat_dist;
use crate::crates::Crate;
use crate::fog::RevealOnExplore;
use crate::level::LevelLayout;
use crate::map::MapData;
use crate::speed::BASE_SPEED;
use crate::state::{AppState, SetupSet, in_game, not_paused};
use crate::units::{Path, Unit, plan_path};

pub struct TreesPlugin;

impl Plugin for TreesPlugin {
    fn build(&self, app: &mut App) {
        app.init_resource::<FireStarts>()
            .init_resource::<TreeIndex>()
            .init_resource::<TreeDamage>()
            .add_systems(OnEnter(AppState::InGame), spawn_trees.in_set(SetupSet::Spawn))
            .add_systems(Update, fade_trees_hiding_units.run_if(in_state(AppState::InGame)))
            .add_systems(
                Update,
                (
                    follow_tree_orders,
                    damage_trees,
                    ignite_trees,
                    burn_trees,
                    fell_trees,
                    flicker_flames,
                )
                    .chain()
                    .run_if(in_state(AppState::InGame))
                    .run_if(not_paused),
            );
    }
}

/// Shots it takes to bring a tree down (a tank salvo does it in one).
pub const TREE_HP: f32 = 8.0;
/// A grenade sets alight every tree this close to where it lands.
pub const IGNITE_RADIUS: f32 = 2.5;
/// Seconds (real time at 1x) a tree burns before it falls.
const BURN_TIME: f32 = 10.0 * BASE_SPEED;
/// Seconds (real time at 1x) fire lingers on the ground after a grenade.
const GROUND_FIRE_TIME: f32 = 10.0 * BASE_SPEED;
const FALL_TIME: f32 = 0.9;

/// Places where a grenade went off this frame: nearby trees catch fire and
/// the ground burns for a while.
#[derive(Resource, Default)]
pub struct FireStarts(pub Vec<Vec3>);

/// Which tree stands on which tile, so shots that hit a blocked tile know
/// which tree they hit.
#[derive(Resource, Default)]
pub struct TreeIndex(pub std::collections::HashMap<IVec2, Entity>);

/// Shots that hit trees this frame: (tree, damage).
#[derive(Resource, Default)]
pub struct TreeDamage(pub Vec<(Entity, f32)>);

/// This unit has been ordered (Ctrl + click) to shoot down a tree.
#[derive(Component)]
pub struct TreeOrder {
    pub tree: Entity,
    replan: f32,
}

impl TreeOrder {
    pub fn new(tree: Entity) -> Self {
        Self { tree, replan: 0.0 }
    }
}

/// Point on a tree that shots aim at.
pub fn tree_aim_point(t: &GlobalTransform) -> Vec3 {
    t.translation() + Vec3::Y * 0.9
}

/// A flame on a burning tree or on the ground.
#[derive(Component)]
pub struct Flame {
    pub phase: f32,
    pub size: f32,
}

/// Fire burning on the ground after a grenade.
#[derive(Component)]
struct GroundFire {
    age: f32,
}

/// Height of a tree at scale 1, ground to tip.
const TREE_HEIGHT: f32 = 4.4;
const CANOPY_RADIUS: f32 = 0.9;
const FADED_ALPHA: f32 = 0.28;

#[derive(Component)]
pub struct Tree {
    scale: f32,
    faded: bool,
    pub hp: f32,
    /// Seconds it has been burning, if alight.
    burning: Option<f32>,
    /// Burnt black (partway through burning).
    charred: bool,
    /// Toppling: seconds in, and the axis it falls about.
    falling: Option<(f32, Vec3)>,
}

#[derive(Component, Clone, Copy)]
enum TreePart {
    Trunk,
    Leaves,
    /// Alternate canopy tiers, a lighter green.
    LeavesLight,
}

/// Shared materials, so thousands of trees stay cheap to draw.
#[derive(Resource)]
struct TreeMaterials {
    trunk: Handle<StandardMaterial>,
    leaves: Handle<StandardMaterial>,
    trunk_faded: Handle<StandardMaterial>,
    leaves_faded: Handle<StandardMaterial>,
    leaves_light: Handle<StandardMaterial>,
    leaves_light_faded: Handle<StandardMaterial>,
    charred: Handle<StandardMaterial>,
    charred_faded: Handle<StandardMaterial>,
    flame: Handle<StandardMaterial>,
    flame_mesh: Handle<Mesh>,
    stump: Handle<Mesh>,
}

fn spawn_trees(
    mut commands: Commands,
    mut meshes: ResMut<Assets<Mesh>>,
    mut materials: ResMut<Assets<StandardMaterial>>,
    layout: Res<LevelLayout>,
    mut index: ResMut<TreeIndex>,
) {
    index.0.clear();
    let trunk_color = Color::srgb(0.32, 0.22, 0.14);
    let leaf_color = Color::srgb(0.22, 0.29, 0.16);
    let light_leaf_color = Color::srgb(0.34, 0.40, 0.19);
    let faded = |c: Color| StandardMaterial {
        base_color: c.with_alpha(FADED_ALPHA),
        alpha_mode: AlphaMode::Blend,
        perceptual_roughness: 0.9,
        ..default()
    };
    let mats = TreeMaterials {
        trunk: materials.add(StandardMaterial {
            base_color: trunk_color,
            perceptual_roughness: 0.9,
            ..default()
        }),
        leaves: materials.add(StandardMaterial {
            base_color: leaf_color,
            perceptual_roughness: 0.9,
            ..default()
        }),
        trunk_faded: materials.add(faded(trunk_color)),
        leaves_faded: materials.add(faded(leaf_color)),
        leaves_light: materials.add(StandardMaterial {
            base_color: light_leaf_color,
            perceptual_roughness: 0.9,
            ..default()
        }),
        leaves_light_faded: materials.add(faded(light_leaf_color)),
        charred: materials.add(StandardMaterial {
            base_color: Color::srgb(0.06, 0.05, 0.05),
            perceptual_roughness: 1.0,
            ..default()
        }),
        charred_faded: materials.add(faded(Color::srgb(0.06, 0.05, 0.05))),
        flame: materials.add(StandardMaterial {
            base_color: Color::srgba(1.0, 0.6, 0.15, 0.9),
            emissive: LinearRgba::rgb(8.0, 3.0, 0.4),
            alpha_mode: AlphaMode::Add,
            unlit: true,
            ..default()
        }),
        flame_mesh: meshes.add(Cone { radius: 0.35, height: 1.0 }),
        stump: meshes.add(Cylinder::new(0.14, 0.25)),
    };

    // A conifer: a flared foot, the trunk, and five tiers of boughs
    // narrowing to a spike, alternating dark and light green. The tiers are
    // faceted (few sides) and each turned and nudged a little differently, so
    // the outline is ragged like real branches.
    let trunk_mesh = meshes.add(Cylinder::new(0.11, 1.6));
    let flare = meshes.add(Cone { radius: 0.22, height: 0.4 });
    // (radius, height, centre height)
    const TIERS: [(f32, f32, f32); 5] = [(0.95, 1.1, 1.55), (0.82, 1.0, 2.15), (0.68, 0.9, 2.7), (0.52, 0.8, 3.2), (0.34, 0.7, 3.65)];
    let tier_meshes: Vec<Handle<Mesh>> = TIERS
        .iter()
        .enumerate()
        .map(|(i, &(r, h, _))| meshes.add(Cone { radius: r, height: h }.mesh().resolution(if i % 2 == 0 { 9 } else { 11 })))
        .collect();
    let spike = meshes.add(Cone { radius: 0.12, height: 0.55 }.mesh().resolution(6));

    for &(pos, scale) in &layout.trees {
        // Small random-looking turn so the forest isn't too uniform.
        let yaw = (pos.x * 12.9898 + pos.z * 78.233).sin() * 3.0;
        let tile = IVec2::new(pos.x.floor() as i32, pos.z.floor() as i32);
        let vary = |k: u32| crate::util::hash2(pos.x as i32 * 7 + k as i32, pos.z as i32 * 13, 4321 + k) - 0.5;
        let id = commands
            .spawn((
                Tree {
                    scale,
                    faded: false,
                    hp: TREE_HP,
                    burning: None,
                    charred: false,
                    falling: None,
                },
                Transform::from_translation(pos)
                    .with_rotation(Quat::from_rotation_y(yaw))
                    .with_scale(Vec3::splat(scale)),
                Visibility::Hidden,
                RevealOnExplore,
                in_game(),
            ))
            .with_children(|p| {
                p.spawn((
                    Mesh3d(trunk_mesh.clone()),
                    MeshMaterial3d(mats.trunk.clone()),
                    Transform::from_xyz(0.0, 0.8, 0.0),
                    TreePart::Trunk,
                ));
                p.spawn((
                    Mesh3d(flare.clone()),
                    MeshMaterial3d(mats.trunk.clone()),
                    Transform::from_xyz(0.0, 0.2, 0.0),
                    TreePart::Trunk,
                ));
                for (i, &(_, _, y)) in TIERS.iter().enumerate() {
                    let k = i as u32;
                    let wide = 1.0 + vary(k) * 0.16;
                    p.spawn((
                        Mesh3d(tier_meshes[i].clone()),
                        MeshMaterial3d(if i % 2 == 0 { mats.leaves.clone() } else { mats.leaves_light.clone() }),
                        Transform::from_xyz(vary(k + 10) * 0.08, y + vary(k + 20) * 0.06, vary(k + 30) * 0.08)
                            .with_rotation(Quat::from_rotation_y(i as f32 * 0.7 + vary(k + 40)) * Quat::from_rotation_z(vary(k + 50) * 0.08))
                            .with_scale(Vec3::new(wide * (1.0 + vary(k + 60) * 0.1), 1.0, wide)),
                        if i % 2 == 0 { TreePart::Leaves } else { TreePart::LeavesLight },
                    ));
                }
                p.spawn((
                    Mesh3d(spike.clone()),
                    MeshMaterial3d(mats.leaves_light.clone()),
                    Transform::from_xyz(0.0, 4.15, 0.0),
                    TreePart::LeavesLight,
                ));
            })
            .id();
        index.0.insert(tile, id);
    }
    commands.insert_resource(mats);
}

/// A tree hides a unit if the unit stands "behind" it as seen from the camera:
/// further along the view direction, within the tree's on-screen silhouette.
fn fade_trees_hiding_units(
    mats: Res<TreeMaterials>,
    units: Query<&GlobalTransform, Or<(With<Unit>, With<Crate>)>>,
    mut trees: Query<(&mut Tree, &Transform, &Children)>,
    mut parts: Query<(&TreePart, &mut MeshMaterial3d<StandardMaterial>)>,
    camera: Single<&crate::camera::RtsCamera>,
) {
    let (view_dir, right) = screen_axes(camera.angle);
    // Units and crates both: a crate behind a tree would otherwise be lost.
    let unit_positions: Vec<Vec3> = units.iter().map(|t| t.translation()).collect();

    for (mut tree, transform, children) in &mut trees {
        // With the isometric camera, a tree of height H covers about H * 1.41
        // tiles of ground behind it on screen.
        let reach = TREE_HEIGHT * tree.scale * 1.41 + 0.5;
        let width = CANOPY_RADIUS * tree.scale + 0.35;
        let hides = unit_positions.iter().any(|&u| {
            let v = u - transform.translation;
            let behind = v.dot(view_dir) + (u.y - transform.translation.y) * 1.41;
            behind > -0.3 && behind < reach && v.dot(right).abs() < width
        });
        if hides == tree.faded {
            continue;
        }
        tree.faded = hides;
        set_tree_materials(&mats, &tree, children, &mut parts);
    }
}

fn set_tree_materials(
    mats: &TreeMaterials,
    tree: &Tree,
    children: &Children,
    parts: &mut Query<(&TreePart, &mut MeshMaterial3d<StandardMaterial>)>,
) {
    for child in children.iter() {
        if let Ok((part, mut material)) = parts.get_mut(child) {
            material.0 = match (part, tree.faded, tree.charred) {
                (_, false, true) => mats.charred.clone(),
                (_, true, true) => mats.charred_faded.clone(),
                (TreePart::Trunk, false, _) => mats.trunk.clone(),
                (TreePart::Trunk, true, _) => mats.trunk_faded.clone(),
                (TreePart::Leaves, false, _) => mats.leaves.clone(),
                (TreePart::Leaves, true, _) => mats.leaves_faded.clone(),
                (TreePart::LeavesLight, false, _) => mats.leaves_light.clone(),
                (TreePart::LeavesLight, true, _) => mats.leaves_light_faded.clone(),
            };
        }
    }
}

/// Units ordered to shoot a tree walk up to weapon range of it and stand
/// facing it. (combat.rs does the shooting.)
fn follow_tree_orders(
    mut commands: Commands,
    time: Res<Time>,
    map: Res<MapData>,
    mut units: Query<(Entity, &Unit, &mut Transform, &mut TreeOrder, Has<Path>), Without<Tree>>,
    trees: Query<(&Transform, &Tree), Without<Unit>>,
) {
    let dt = time.delta_secs();
    for (e, unit, mut t, mut order, moving) in &mut units {
        let Some(tree_pos) = trees.get(order.tree).ok().filter(|(_, tr)| tr.hp > 0.0).map(|(tt, _)| tt.translation) else {
            commands.entity(e).remove::<TreeOrder>();
            continue;
        };
        order.replan -= dt;
        let d = flat_dist(t.translation, tree_pos);
        if d <= unit.kind.range() * 0.9 {
            if moving {
                commands.entity(e).remove::<Path>();
            }
            crate::combat::turn_towards(&mut t, tree_pos, unit.kind.turn_rate() * dt);
        } else if !moving && order.replan <= 0.0 {
            // (Trees don't move: once there's a route, stick to it.)
            order.replan = 0.5;
            // The tree's own tile is blocked: head for the near side of it.
            let side = (t.translation - tree_pos).with_y(0.0).normalize_or(Vec3::X);
            let goal = tree_pos + side * 1.2;
            match plan_path(&map, t.translation, goal) {
                Some(path) => {
                    commands.entity(e).insert(path);
                }
                None => {
                    commands.entity(e).remove::<TreeOrder>();
                }
            }
        }
    }
}

fn damage_trees(mut hits: ResMut<TreeDamage>, mut trees: Query<&mut Tree>) {
    for (e, dmg) in hits.0.drain(..) {
        if let Ok(mut tree) = trees.get_mut(e) {
            tree.hp -= dmg;
        }
    }
}

/// Grenade blasts set nearby trees alight and leave the ground burning.
fn ignite_trees(
    mut commands: Commands,
    mut starts: ResMut<FireStarts>,
    mats: Option<Res<TreeMaterials>>,
    mut trees: Query<(Entity, &Transform, &mut Tree)>,
) {
    let Some(mats) = mats else {
        starts.0.clear();
        return;
    };
    for at in starts.0.drain(..) {
        for (e, t, mut tree) in &mut trees {
            if tree.burning.is_some() || tree.falling.is_some() || flat_dist(t.translation, at) > IGNITE_RADIUS {
                continue;
            }
            tree.burning = Some(0.0);
            // Flames up the trunk and through the branches (tree-local space).
            let spots = [
                Vec3::new(0.0, 1.0, 0.0),
                Vec3::new(0.4, 1.8, 0.1),
                Vec3::new(-0.35, 2.1, -0.2),
                Vec3::new(0.1, 2.9, 0.3),
                Vec3::new(-0.1, 3.6, -0.05),
            ];
            commands.entity(e).with_children(|p| {
                for (i, spot) in spots.iter().enumerate() {
                    let size = 0.9 - i as f32 * 0.08;
                    p.spawn((
                        Mesh3d(mats.flame_mesh.clone()),
                        MeshMaterial3d(mats.flame.clone()),
                        Transform::from_translation(*spot).with_scale(Vec3::splat(size)),
                        Flame { phase: i as f32 * 1.7 + t.translation.x, size },
                    ));
                }
                p.spawn((
                    PointLight {
                        color: Color::srgb(1.0, 0.55, 0.2),
                        intensity: 150_000.0,
                        range: 6.0,
                        ..default()
                    },
                    Transform::from_xyz(0.0, 2.2, 0.0),
                    Flame { phase: t.translation.z, size: 0.0 },
                ));
            });
        }
        // Patches of fire scattered round the blast.
        let root = commands
            .spawn((
                Transform::from_translation(at),
                Visibility::default(),
                GroundFire { age: 0.0 },
                in_game(),
            ))
            .id();
        for k in 0..9 {
            let a = k as f32 * 2.399 + at.x;
            let r = if k == 0 { 0.0 } else { 0.6 + (k as f32 * 0.37).fract() * 1.4 };
            let size = 0.45 + ((k * 7) % 5) as f32 * 0.08;
            commands.spawn((
                Mesh3d(mats.flame_mesh.clone()),
                MeshMaterial3d(mats.flame.clone()),
                Transform::from_xyz(a.cos() * r, 0.25, a.sin() * r).with_scale(Vec3::splat(size)),
                Flame { phase: a, size },
                ChildOf(root),
            ));
        }
        commands.spawn((
            PointLight {
                color: Color::srgb(1.0, 0.55, 0.2),
                intensity: 200_000.0,
                range: 7.0,
                ..default()
            },
            Transform::from_xyz(0.0, 1.0, 0.0),
            Flame { phase: at.z, size: 0.0 },
            ChildOf(root),
        ));
    }
}

/// Burning trees char and, after `BURN_TIME`, come down. Ground fires die out.
fn burn_trees(
    mut commands: Commands,
    time: Res<Time>,
    mats: Option<Res<TreeMaterials>>,
    mut trees: Query<(&mut Tree, &Children)>,
    mut parts: Query<(&TreePart, &mut MeshMaterial3d<StandardMaterial>)>,
    mut ground: Query<(Entity, &mut GroundFire, &mut Transform)>,
) {
    let dt = time.delta_secs();
    let Some(mats) = mats else { return };
    for (mut tree, children) in &mut trees {
        let Some(burnt) = tree.burning else { continue };
        let burnt = burnt + dt;
        tree.burning = Some(burnt);
        if !tree.charred && burnt > BURN_TIME * 0.4 {
            tree.charred = true;
            set_tree_materials(&mats, &tree, children, &mut parts);
        }
        if burnt >= BURN_TIME {
            tree.hp = 0.0;
        }
    }
    for (e, mut fire, mut t) in &mut ground {
        fire.age += dt;
        let left = 1.0 - fire.age / GROUND_FIRE_TIME;
        if left <= 0.0 {
            commands.entity(e).despawn();
        } else {
            // Dies down over the last few seconds.
            t.scale = Vec3::splat((left * 4.0).min(1.0));
        }
    }
}

/// Trees at 0 hit points topple over, free their tile, and leave a stump.
fn fell_trees(
    mut commands: Commands,
    time: Res<Time>,
    mut map: ResMut<MapData>,
    mats: Option<Res<TreeMaterials>>,
    mut index: ResMut<TreeIndex>,
    mut trees: Query<(Entity, &mut Tree, &mut Transform)>,
) {
    let Some(mats) = mats else { return };
    for (e, mut tree, mut t) in &mut trees {
        match tree.falling {
            None if tree.hp <= 0.0 => {
                // Fall in a direction picked from the position (looks random).
                let a = (t.translation.x * 7.31 + t.translation.z * 3.17).sin() * std::f32::consts::PI;
                let axis = Vec3::new(a.cos(), 0.0, a.sin());
                tree.falling = Some((0.0, axis));
                let tile = map.tile_of(t.translation);
                if map.in_bounds(tile) {
                    let i = map.idx(tile);
                    map.blocked[i] = false;
                }
                index.0.remove(&tile);
                let stump_mat = if tree.charred { mats.charred.clone() } else { mats.trunk.clone() };
                commands.spawn((
                    Mesh3d(mats.stump.clone()),
                    MeshMaterial3d(stump_mat),
                    Transform::from_translation(t.translation + Vec3::Y * 0.12 * tree.scale)
                        .with_scale(Vec3::splat(tree.scale)),
                    in_game(),
                ));
            }
            Some((k, axis)) => {
                let k = k + time.delta_secs();
                tree.falling = Some((k, axis));
                let f = (k / FALL_TIME).min(1.0);
                // Slow to start, then crashing down.
                let angle = 1.5 * f * f;
                let yaw = t.rotation.to_euler(EulerRot::YXZ).0;
                t.rotation = Quat::from_axis_angle(axis, angle) * Quat::from_rotation_y(yaw);
                if k >= FALL_TIME + 0.4 {
                    commands.entity(e).despawn();
                }
            }
            None => {}
        }
    }
}

fn flicker_flames(time: Res<Time>, mut flames: Query<(&Flame, &mut Transform, Option<&mut PointLight>)>) {
    let calm = time.elapsed_secs() / BASE_SPEED;
    for (f, mut t, light) in &mut flames {
        let w = (calm * 11.0 + f.phase).sin() * 0.5 + (calm * 17.0 + f.phase * 1.3).sin() * 0.5;
        if let Some(mut l) = light {
            l.intensity = 150_000.0 * (1.0 + w * 0.3);
        } else {
            t.scale = Vec3::new(f.size * (1.0 - w * 0.1), f.size * (1.0 + w * 0.25), f.size * (1.0 - w * 0.1));
        }
    }
}

