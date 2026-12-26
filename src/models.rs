//! Orange Alarm articulated field units. Local forward is -Z.
//! Mesh sections follow the same joint hierarchy for movement, aiming and casualties.
// Stack elliptical cross-sections in local joint space. Separate vertices give
// each facet a hard normal, so silhouettes survive at tactical zoom.
fn profile(meshes: &mut Assets<Mesh>, n: usize, rings: &[(f32,f32,f32,f32)]) -> Handle<Mesh> {
    use bevy::asset::RenderAssetUsages;
    use bevy::mesh::PrimitiveTopology;
    let mut points = Vec::<[f32;3]>::new();
    let ring = |i: usize, j: usize| {
        let a = (j as f32 + 0.5) * std::f32::consts::TAU / n as f32;
        let (y,w,d,z) = rings[i];
        [w*a.cos(), y, z+d*a.sin()]
    };
    for j in 0..n {
        for i in 1..rings.len() {
            let (a,b,c,d)=(ring(i-1,j),ring(i,j),ring(i,j+1),ring(i-1,j+1));
            points.extend([a,b,c,a,c,d]);
        }
        let last=rings.len()-1;
        points.extend([[0.,rings[0].0,rings[0].3],ring(0,j),ring(0,j+1),
          [0.,rings[last].0,rings[last].3],ring(last,j+1),ring(last,j)]);
    }
    let mut mesh=Mesh::new(PrimitiveTopology::TriangleList,RenderAssetUsages::default());
    mesh.insert_attribute(Mesh::ATTRIBUTE_POSITION,points);
    mesh.compute_flat_normals();
    meshes.add(mesh)
}

use std::collections::HashMap;
use std::f32::consts::FRAC_PI_2;

use bevy::prelude::*;

use crate::combat::Weapon;
use crate::state::AppState;
use crate::units::{Faction, Path, Unit, UnitKind};

pub struct ModelsPlugin;

impl Plugin for ModelsPlugin {
    fn build(&self, app: &mut App) {
        app.add_systems(Update, (animate_soldiers, animate_deaths, animate_tracks).run_if(in_state(AppState::InGame)));
    }
}

#[derive(Clone, Copy, PartialEq, Eq, Debug)]
pub enum PartKind {
    /// Whole body above the ground: bobs while walking.
    Rig,
    /// Upper body, pivoting at the waist: breathes and turns.
    Torso,
    Head,
    LeftLeg,
    RightLeg,
    /// Lower legs, hinged at the knee (so they can kneel properly).
    LeftShin,
    RightShin,
    /// Upper arms, from the shoulder; the forearms hinge at the elbow.
    LeftArm,
    RightArm,
    LeftForearm,
    RightForearm,
    Gun,
}

/// A moving piece of a soldier, with the pose it was built in.
#[derive(Component)]
pub struct Part {
    pub kind: PartKind,
    pub owner: Entity,
    base: Transform,
}

/// Where the gun's muzzle is, in the unit's own (unscaled) space, standing
/// and aiming straight ahead (a fallback: shots really leave the `MuzzleTip`).
pub const MUZZLE_LOCAL: Vec3 = Vec3::new(0.09, 0.74, -0.70);

/// The end of a soldier's barrel: shots and muzzle flashes start here, so
/// they come out of the rifle wherever it's pointing.
#[derive(Component)]
pub struct MuzzleTip;

/// The unit's `MuzzleTip` entity.
#[derive(Component)]
pub struct MuzzlePoint(pub Entity);

/// Riflemen stand bladed: chest turned this far (radians) to the right of
/// where they face, rifle shoulder back, so both hands reach the rifle.
const BLADE: f32 = 0.35;
/// Where the rifle butt sits in the right shoulder, in the chest's space.
const POCKET: Vec3 = Vec3::new(0.10, 0.21, -0.06);
/// Upper arm and forearm lengths (the hero's are a little longer).
pub(crate) const ARM: f32 = 0.21;
pub(crate) const HERO_ARM: f32 = 0.235;
/// Most the upper body twists to aim at someone off to the side (radians):
/// a soldier on the move only fires within this of the way he's going.
pub const MAX_TWIST: f32 = 1.2;

/// Where the hands go on the rifle (gun space: butt at the origin, barrel
/// along -Z): the pistol grip, the fore-grip, and the magazine (for reloads).
/// Along the commander's rifle: the pistol grip, the magazine, the handguard.
const HERO_GRIP_Z: f32 = -0.17;
const HERO_MAG_Z: f32 = -0.26;
const HERO_FORE_Z: f32 = -0.385;

fn grips(hero: bool) -> (Vec3, Vec3, Vec3) {
    if hero {
        // Right hand round the pistol grip (below the receiver, not inside
        // it), left under the handguard, left on the magazine to reload.
        (Vec3::new(0.0, -0.115, HERO_GRIP_Z), Vec3::new(0.0, -0.085, HERO_FORE_Z + 0.015), Vec3::new(0.0, -0.15, HERO_MAG_Z))
    } else {
        (Vec3::new(0.0, -0.06, -0.12), Vec3::new(0.0, -0.04, -0.30), Vec3::new(0.0, -0.12, -0.25))
    }
}

struct Palette {
    armor: Handle<StandardMaterial>,
    under: Handle<StandardMaterial>,
    accent: Handle<StandardMaterial>,
    brass: Handle<StandardMaterial>,
    gun: Handle<StandardMaterial>,
    skin: Handle<StandardMaterial>,
    hair: Handle<StandardMaterial>,

    leather: Handle<StandardMaterial>,
}

fn palette(materials: &mut Assets<StandardMaterial>, faction: Faction, accent: Color) -> Palette {
    // Enemies wear darker, bluer steel so they read differently at a glance.
    let armor_color = match faction {
        Faction::Red => Color::srgb(0.43, 0.42, 0.21),
        Faction::Blue => Color::srgb(0.28, 0.31, 0.37),
        Faction::Green => Color::srgb(0.42, 0.47, 0.40),
    };
    let plain = |c: Color, rough: f32| StandardMaterial {
        base_color: c,
        perceptual_roughness: rough,
        ..default()
    };
    Palette {
        armor: materials.add(StandardMaterial {
            base_color: armor_color,
            metallic: 0.03,
            perceptual_roughness: 0.38,
            ..default()
        }),
        under: materials.add(plain(Color::srgb(0.25, 0.22, 0.14), 0.85)),
        accent: materials.add(StandardMaterial {
            base_color: accent,
            metallic: 0.3,
            perceptual_roughness: 0.5,
            ..default()
        }),
        brass: materials.add(plain(Color::srgb(0.94,0.68,0.25),0.38)),
        gun: materials.add(StandardMaterial {
            base_color: Color::srgb(0.07, 0.07, 0.08),
            metallic: 0.7,
            perceptual_roughness: 0.45,
            ..default()
        }),
        skin: materials.add(plain(Color::srgb(0.80, 0.62, 0.48), 0.8)),
        hair: materials.add(plain(Color::srgb(0.10, 0.07, 0.05), 0.9)),
        leather: materials.add(plain(Color::srgb(0.32, 0.21, 0.11), 0.8)),
    }
}

/// Spawn one plain (non-animated) piece of a model.
fn piece(
    commands: &mut Commands,
    parent: Entity,
    mesh: &Handle<Mesh>,
    mat: &Handle<StandardMaterial>,
    t: Transform,
) {
    commands.spawn((Mesh3d(mesh.clone()), MeshMaterial3d(mat.clone()), t, ChildOf(parent)));
}

/// Spawn an animated joint (no mesh of its own).
fn joint(commands: &mut Commands, parent: Entity, owner: Entity, kind: PartKind, t: Transform) -> Entity {
    commands
        .spawn((Part { kind, owner, base: t }, t, Visibility::default(), ChildOf(parent)))
        .id()
}

/// Build the soldier model as children of `owner`.
pub fn build_soldier(
    commands: &mut Commands,
    meshes: &mut Assets<Mesh>,
    materials: &mut Assets<StandardMaterial>,
    owner: Entity,
    kind: UnitKind,
    faction: Faction,
    accent: Color,
) {
    let hero = kind == UnitKind::Hero;
    let pal = palette(materials, faction, accent);
    let mut cube = |w: f32, h: f32, d: f32| meshes.add(Cuboid::new(w, h, d));

    let heavy = kind == UnitKind::Gunner;
    let chest_w = if hero {0.36} else {0.32};
    let gun_mag = cube(0.045,0.12,0.06);
    let gun_sight = cube(0.03,0.035,0.10);
    let pelvis = cube(0.29,0.11,0.18);
    let collar = cube(0.18,0.07,0.16);
    let pack = cube(0.25,0.24,0.12);
    let strap = cube(0.037,0.31,0.029);
    let pouch = cube(0.076,0.085,0.057);
    let buckle = cube(0.046,0.029,0.014);
    let barrel = meshes.add(Cylinder::new(0.024,0.22).mesh().resolution(10));
    let thigh = profile(meshes,8,&[(-0.24,0.064,0.07,0.),(-0.17,0.08,0.083,-0.014),(-0.05,0.086,0.098,0.),(0.03,0.072,0.076,0.)]);
    let leg = profile(meshes,8,&[(-0.17,0.051,0.056,0.),(-0.09,0.077,0.078,0.),(-0.068,0.071,0.061,0.),(0.02,0.064,0.074,0.)]);
    let boot = profile(meshes,8,&[(-0.24,0.081,0.126,-0.04),(-0.21,0.083,0.13,-0.04),(-0.177,0.078,0.119,-0.042),(-0.146,0.065,0.074,0.),(-0.09,0.069,0.072,0.)]);
    let w=if heavy {0.236} else if hero {0.213} else {0.185};
    let chest=profile(meshes,8,&[(-0.025,0.156,0.106,0.),(0.09,0.149,0.1,0.),(0.246,w,0.129,0.),(0.303,w,0.115,0.),(0.353,0.089,0.09,0.)]);
    let pad=profile(meshes,8,&[(-0.036,0.094,0.116,0.),(0.018,0.09,0.115,0.),(0.064,0.054,0.084,0.)]);
    let glove = meshes.add(Sphere::new(0.049).mesh().ico(1).unwrap());

    let rig = joint(commands, owner, owner, PartKind::Rig, Transform::IDENTITY);

    // --- Legs, pivoting at the hips.
    for (side, kind, shin_kind) in [(-1.0, PartKind::LeftLeg, PartKind::LeftShin), (1.0, PartKind::RightLeg, PartKind::RightShin)] {
        let hip = joint(commands, rig, owner, kind, Transform::from_xyz(side * 0.085, 0.46, 0.0));
        piece(commands, hip,&thigh,&pal.armor,Transform::IDENTITY);
        piece(commands, hip,&pouch,&pal.under,Transform::from_xyz(side*0.061,-0.117,0.0));
        let knee_joint = joint(commands, hip, owner, shin_kind, Transform::from_xyz(0.0,-0.22,0.0));
        piece(commands,knee_joint,&leg,&pal.armor,Transform::IDENTITY);
        piece(commands,knee_joint,&boot,&pal.leather,Transform::IDENTITY);
    }
    piece(commands,rig,&pelvis,&pal.under,Transform::from_xyz(0.,0.48,0.));

    // --- Torso, pivoting at the waist.
    let torso = joint(
        commands,
        rig,
        owner,
        PartKind::Torso,
        Transform::from_xyz(0.0, 0.52, 0.0).with_rotation(Quat::from_rotation_y(-BLADE)),
    );
    piece(commands,torso,&chest,&pal.armor,Transform::IDENTITY);
    piece(commands,torso,&collar,if hero {&pal.accent} else {&pal.under},Transform::from_xyz(0.,0.345,0.));
    for side in [-1.,1.] {
        piece(commands,torso,&strap,&pal.leather,Transform::from_xyz(side*0.094,0.185,-0.105).with_rotation(Quat::from_rotation_z(-side*0.13)));
        piece(commands,torso,&buckle,&pal.brass,Transform::from_xyz(side*0.095,0.22,-0.124));
        piece(commands,torso,&pouch,&pal.leather,Transform::from_xyz(side*0.089,0.04,-0.106));
        piece(commands,torso,&pad,&pal.accent,Transform::from_xyz(side*w,0.284,0.));
    }
    let medic = kind == UnitKind::Medic;
    let medic_mats = medic.then(|| {
        (
            materials.add(StandardMaterial {
                base_color: Color::srgb(0.93, 0.93, 0.90),
                perceptual_roughness: 0.7,
                ..default()
            }),
            materials.add(StandardMaterial {
                base_color: Color::srgb(0.85, 0.05, 0.05),
                emissive: LinearRgba::rgb(0.25, 0.0, 0.0),
                perceptual_roughness: 0.6,
                ..default()
            }),
        )
    });
    if let Some((white, red)) = &medic_mats {
        // A big white medic's pack with a red cross on the back, and a
        // cross patch on the chest.
        let big_pack = meshes.add(Cuboid::new(0.30, 0.32, 0.17));
        piece(commands, torso, &big_pack, white, Transform::from_xyz(0.0, 0.19, 0.185));
        red_cross(commands, meshes, torso, white, red, Transform::from_xyz(0.0, 0.21, 0.272), 0.16);
        red_cross(
            commands,
            meshes,
            torso,
            white,
            red,
            Transform::from_xyz(-0.07, 0.24, -0.108).with_rotation(Quat::from_rotation_y(std::f32::consts::PI)),
            0.09,
        );
    } else if kind == UnitKind::Gunner {
        // A big pack (where the sandbags come from), a rolled bag strapped
        // on top, and an ammo can below.
        let big_pack = meshes.add(Cuboid::new(0.34, 0.36, 0.24));
        piece(commands, torso, &big_pack, &pal.under, Transform::from_xyz(0.0, 0.18, 0.22));
        let roll = meshes.add(Capsule3d::new(0.06, 0.24));
        piece(
            commands,
            torso,
            &roll,
            &pal.accent,
            Transform::from_xyz(0.0, 0.40, 0.21).with_rotation(Quat::from_rotation_z(FRAC_PI_2)),
        );
        let ammo_can = meshes.add(Cuboid::new(0.10, 0.12, 0.08));
        piece(commands, torso, &ammo_can, &pal.armor, Transform::from_xyz(0.0, 0.02, 0.31));
    } else if hero {
        piece(commands, torso, &pack, &pal.under, Transform::from_xyz(0.0, 0.18, 0.16));
    } else {
        // Riflemen travel light: a small pack.
        piece(commands, torso, &pack, &pal.under, Transform::from_xyz(0.0, 0.20, 0.14).with_scale(Vec3::new(0.7, 0.6, 0.6)));
    }
    if heavy {
        let round=meshes.add(Cylinder::new(0.012,0.082).mesh().resolution(10));
        for i in 0..13 {
            let f=i as f32/12.;
            piece(commands,torso,&round,&pal.brass,Transform::from_xyz(-0.147+f*0.294,0.07+f*0.25,-0.143).with_rotation(Quat::from_rotation_z(-0.72)));
        }
    }
    // --- Head.
    // (Turned back to look where the body faces.)
    let neck = joint(
        commands,
        torso,
        owner,
        PartKind::Head,
        Transform::from_xyz(0.0, 0.36, 0.0).with_rotation(Quat::from_rotation_y(BLADE)),
    );
    let face=profile(meshes,8,&[(0.016,0.071,0.071,-0.033),(0.052,0.102,0.102,-0.014),(0.126,0.112,0.11,0.),(0.19,0.092,0.095,0.)]);
    piece(commands,neck,&face,&pal.skin,Transform::IDENTITY);
    let brow=meshes.add(Cuboid::new(0.057,0.016,0.02));
    let nose=meshes.add(Cuboid::new(0.03,0.039,0.034));
    piece(commands,neck,&nose,&pal.skin,Transform::from_xyz(0.,0.085,-0.105));
    for side in [-1.,1.] {
        piece(commands,neck,&brow,&pal.hair,Transform::from_xyz(side*0.044,0.109,-0.103).with_rotation(Quat::from_rotation_z(side*0.19)));
    }
    if hero {
        let brim=profile(meshes,16,&[(0.133,0.212,0.207,0.),(0.155,0.217,0.213,0.)]);
        let crown=profile(meshes,10,&[(0.144,0.134,0.148,0.),(0.21,0.125,0.129,0.),(0.263,0.098,0.118,0.)]);
        let ribbon=meshes.add(Cylinder::new(0.137,0.029).mesh().resolution(10));
        piece(commands,neck,&brim,&pal.leather,Transform::IDENTITY);
        piece(commands,neck,&crown,&pal.under,Transform::IDENTITY);
        piece(commands,neck,&ribbon,&pal.accent,Transform::from_xyz(0.,0.174,0.).with_scale(Vec3::new(1.,1.,1.1)));
        piece(commands,neck,&buckle,&pal.brass,Transform::from_xyz(0.,0.18,-0.153));
        for side in [-1.,1.] {
            piece(commands,neck,&brow,&pal.hair,Transform::from_xyz(side*0.03,0.058,-0.113).with_rotation(Quat::from_rotation_z(-side*0.32)).with_scale(Vec3::splat(1.35)));
        }
    } else {
        let shell=profile(meshes,12,&[(0.117,0.149,0.165,0.),(0.14,0.145,0.162,0.),(0.206,0.117,0.127,0.),(0.245,0.066,0.077,0.)]);
        let paint=medic_mats.as_ref().map(|m| &m.0).unwrap_or(&pal.armor);
        piece(commands,neck,&shell,paint,Transform::IDENTITY);
        if let Some((white,red))=&medic_mats {
            red_cross(commands,meshes,neck,white,red,Transform::from_xyz(0.,0.247,0.).with_rotation(Quat::from_rotation_x(-FRAC_PI_2)),0.135);
        } else {
            let stripe=profile(meshes,12,&[(0.116,0.15,0.166,0.),(0.146,0.146,0.164,0.)]);
            piece(commands,neck,&stripe,&pal.accent,Transform::IDENTITY);
            let top=meshes.add(Cuboid::new(0.063,0.015,0.157));
            piece(commands,neck,&top,&pal.accent,Transform::from_xyz(0.,0.242,0.));
        }
    }

    // --- Arms: upper arm from the shoulder, forearm from the elbow. Each
    // frame they're bent to put the hands on the rifle (animate_soldiers).
    let arm_len = if hero { HERO_ARM } else { ARM };
    let r=if heavy {0.079} else {0.059};
    let upper_arm=profile(meshes,8,&[(-arm_len,0.049,0.049,0.),(-arm_len*0.68,r,r,0.),(-0.07,r+0.009,r+0.012,0.),(0.025,r,r,0.)]);
    let forearm=profile(meshes,8,&[(-arm_len,0.037,0.036,0.),(-0.074,r,r,0.),(0.02,0.048,0.048,0.)]);
    for (side, kind, fore_kind) in [(-1.0, PartKind::LeftArm, PartKind::LeftForearm), (1.0, PartKind::RightArm, PartKind::RightForearm)] {
        let shoulder = joint(
            commands,
            torso,
            owner,
            kind,
            Transform::from_xyz(side * (chest_w / 2.0 + 0.02), 0.27, 0.0).with_rotation(Quat::from_rotation_x(0.9)),
        );
        piece(commands,shoulder,&upper_arm,if heavy {&pal.skin} else {&pal.armor},Transform::IDENTITY);
        if let Some((white, red)) = &medic_mats {
            // White armbands with a red stripe on both arms.
            let armband = meshes.add(Cuboid::new(0.095, 0.06, 0.10));
            let stripe = meshes.add(Cuboid::new(0.097, 0.018, 0.102));
            piece(commands, shoulder, &armband, white, Transform::from_xyz(0.0, -arm_len * 0.55, 0.0));
            piece(commands, shoulder, &stripe, red, Transform::from_xyz(0.0, -arm_len * 0.55, 0.0));
        }
        let elbow = joint(commands, shoulder, owner, fore_kind, Transform::from_xyz(0.0, -arm_len, 0.0).with_rotation(Quat::from_rotation_x(0.6)));
        piece(commands,elbow,&forearm,&pal.skin,Transform::IDENTITY);
        piece(commands,elbow,&glove,if heavy {&pal.leather} else {&pal.skin},Transform::from_xyz(0.,-arm_len,0.));
    }

    // --- Rifle: butt in the right shoulder, pointing where the body faces.
    let gun = joint(
        commands,
        torso,
        owner,
        PartKind::Gun,
        Transform::from_translation(POCKET).with_rotation(Quat::from_rotation_y(BLADE)),
    );
    let tip_z = if kind == UnitKind::Gunner {
        machine_gun(commands, meshes, materials, gun, &pal)
    } else if medic {
        // The pistol is held forward of the shared weapon pivot.
        let slide=meshes.add(Cuboid::new(0.034,0.04,0.155));
        let handle=meshes.add(Cuboid::new(0.034,0.086,0.046));
        piece(commands,gun,&slide,&pal.gun,Transform::from_xyz(0.,0.004,-0.29));
        piece(commands,gun,&handle,&pal.leather,Transform::from_xyz(0.,-0.049,-0.237).with_rotation(Quat::from_rotation_x(-0.22)));
        -0.368
    } else if !hero {
        carbine(commands, meshes, materials, gun, &pal)
    } else {
        // The commander's assault rifle: a stock in the shoulder, then the
        // receiver with a pistol grip under it (his right hand), the
        // magazine ahead of that, and a handguard (his left hand) before the
        // barrel. (Was one long box, with his hand on the back of it.)
        let gun_len = 0.50;
        let stock = meshes.add(Cuboid::new(0.05, 0.095, 0.13));
        let receiver = meshes.add(Cuboid::new(0.065, 0.085, gun_len - 0.12));
        let pistol = meshes.add(Cuboid::new(0.034, 0.10, 0.045));
        let guard = meshes.add(Cuboid::new(0.012, 0.012, 0.06));
        let handguard = meshes.add(Cuboid::new(0.06, 0.07, 0.13));
        piece(commands, gun, &stock, &pal.gun, Transform::from_xyz(0.0, -0.012, -0.065));
        piece(commands, gun, &receiver, &pal.gun, Transform::from_xyz(0.0, 0.0, -0.12 - (gun_len - 0.12) / 2.0));
        piece(commands, gun, &pistol, &pal.gun, Transform::from_xyz(0.0, -0.085, HERO_GRIP_Z).with_rotation(Quat::from_rotation_x(0.3)));
        piece(commands, gun, &guard, &pal.gun, Transform::from_xyz(0.0, -0.06, HERO_GRIP_Z - 0.045));
        piece(commands, gun, &gun_mag, &pal.gun, Transform::from_xyz(0.0, -0.09, HERO_MAG_Z));
        piece(commands, gun, &handguard, &pal.under, Transform::from_xyz(0.0, -0.005, HERO_FORE_Z));
        piece(
            commands,
            gun,
            &barrel,
            &pal.gun,
            Transform::from_xyz(0.0, 0.01, -gun_len - 0.11).with_rotation(Quat::from_rotation_x(FRAC_PI_2)),
        );
        piece(commands, gun, &gun_sight, &pal.accent, Transform::from_xyz(0.0, 0.06, -0.24));
        -gun_len - 0.22
    };
    let tip = commands
        .spawn((Transform::from_xyz(0.0, 0.01, tip_z), Visibility::default(), MuzzleTip, ChildOf(gun)))
        .id();
    commands.entity(owner).insert(MuzzlePoint(tip));
}

/// The machine gun, built on its joint (butt at the origin, pointing -Z):
/// a long, heavy receiver, a barrel in a perforated cooling jacket, an ammo
/// box hung off the left side, a carrying handle and a folded bipod.
/// Returns where the muzzle is (z).
fn machine_gun(commands: &mut Commands, meshes: &mut Assets<Mesh>, materials: &mut Assets<StandardMaterial>, gun: Entity, pal: &Palette) -> f32 {
    let len = 0.46;
    let body = meshes.add(Cuboid::new(0.08, 0.10, len));
    let stock = meshes.add(Cuboid::new(0.06, 0.12, 0.08));
    let jacket = meshes.add(Cylinder::new(0.034, 0.22).mesh().resolution(10));
    let barrel = meshes.add(Cylinder::new(0.02, 0.36).mesh().resolution(10));
    let vent = meshes.add(Cylinder::new(0.04,0.014).mesh().resolution(10));
    let ammo_box = meshes.add(Cuboid::new(0.07, 0.11, 0.12));
    let handle = meshes.add(Cuboid::new(0.025, 0.025, 0.12));
    let post = meshes.add(Cuboid::new(0.02, 0.05, 0.02));
    let leg = meshes.add(Cylinder::new(0.009, 0.20).mesh().resolution(10));
    let sight = meshes.add(Cuboid::new(0.025, 0.04, 0.03));
    let along = Quat::from_rotation_x(FRAC_PI_2);
    piece(commands, gun, &stock, &pal.gun, Transform::from_xyz(0.0, -0.01, -0.04));
    piece(commands, gun, &body, &pal.gun, Transform::from_xyz(0.0, 0.0, -len / 2.0));
    piece(commands, gun, &jacket, &pal.gun, Transform::from_xyz(0.0, 0.01, -len - 0.10).with_rotation(along));
    // Rings round the jacket to read as cooling holes.
    for k in 0..3 {
        piece(commands, gun, &vent, &pal.under, Transform::from_xyz(0.0, 0.01, -len - 0.03 - 0.065 * k as f32).with_rotation(along));
    }
    piece(commands, gun, &barrel, &pal.gun, Transform::from_xyz(0.0, 0.01, -len - 0.20).with_rotation(along));
    piece(commands, gun, &ammo_box, &pal.armor, Transform::from_xyz(-0.075, -0.04, -0.20));
    piece(commands, gun, &handle, &pal.gun, Transform::from_xyz(0.0, 0.10, -0.26));
    for z in [-0.21, -0.31] {
        piece(commands, gun, &post, &pal.gun, Transform::from_xyz(0.0, 0.07, z));
    }
    piece(commands, gun, &sight, &pal.accent, Transform::from_xyz(0.0, 0.065, -0.08));
    // Bipod legs folded back along the underside of the jacket.
    for side in [-1.0, 1.0] {
        piece(
            commands,
            gun,
            &leg,
            &pal.gun,
            Transform::from_xyz(side * 0.03, -0.035, -len - 0.07).with_rotation(Quat::from_rotation_x(FRAC_PI_2 - 0.12)),
        );
    }
    // Pistol grip and trigger guard under the receiver, a slanted butt
    // plate, a flash hider on the muzzle, and the belt feeding brass rounds
    // from the box up into the side of the receiver.
    let brass = materials.add(StandardMaterial {
        base_color: Color::srgb(0.78, 0.6, 0.25),
        metallic: 0.03,
        perceptual_roughness: 0.4,
        ..default()
    });
    let grip = meshes.add(Cuboid::new(0.035, 0.09, 0.045));
    let guard = meshes.add(Cuboid::new(0.012, 0.012, 0.07));
    let plate = meshes.add(Cuboid::new(0.065, 0.14, 0.02));
    let hider = meshes.add(Cone { radius: 0.03, height: 0.06 });
    let round = meshes.add(Cylinder::new(0.008, 0.05).mesh().resolution(10));
    let cover_line = meshes.add(Cuboid::new(0.082, 0.006, 0.006));
    piece(commands, gun, &grip, &pal.gun, Transform::from_xyz(0.0, -0.085, -0.13).with_rotation(Quat::from_rotation_x(0.3)));
    piece(commands, gun, &guard, &pal.gun, Transform::from_xyz(0.0, -0.065, -0.17));
    piece(commands, gun, &plate, &pal.gun, Transform::from_xyz(0.0, -0.01, 0.005).with_rotation(Quat::from_rotation_x(-0.15)));
    piece(commands, gun, &hider, &pal.gun, Transform::from_xyz(0.0, 0.01, -len - 0.40).with_rotation(Quat::from_rotation_x(-FRAC_PI_2)));
    for z in [-0.12, -0.30] {
        piece(commands, gun, &cover_line, &pal.under, Transform::from_xyz(0.0, 0.052, z));
    }
    for k in 0..6 {
        let f = k as f32 / 5.0;
        piece(
            commands,
            gun,
            &round,
            &brass,
            Transform::from_xyz(-0.075 + 0.035 * f, 0.03 + 0.012 * (f * std::f32::consts::PI).sin(), -0.17 - 0.018 * k as f32),
        );
    }
    -len - 0.43
}

/// The rifleman's carbine, built on its joint (butt at the origin,
/// pointing -Z): a short, light rifle with a one-piece wooden stock, a
/// small 15-round magazine, a steel receiver and short barrel, sights,
/// a barrel band and a sling. Returns where the muzzle is (z).
fn carbine(commands: &mut Commands, meshes: &mut Assets<Mesh>, materials: &mut Assets<StandardMaterial>, gun: Entity, pal: &Palette) -> f32 {
    let wood = materials.add(StandardMaterial { base_color: Color::srgb(0.45, 0.27, 0.13), perceptual_roughness: 0.6, ..default() });
    let strap = materials.add(StandardMaterial { base_color: Color::srgb(0.32, 0.3, 0.2), perceptual_roughness: 0.9, ..default() });
    let mut cube = |w: f32, h: f32, d: f32| meshes.add(Cuboid::new(w, h, d));
    let butt = cube(0.05, 0.10, 0.17);
    let butt_plate = cube(0.052, 0.105, 0.012);
    let wrist = cube(0.044, 0.06, 0.09);
    let fore = cube(0.048, 0.05, 0.22);
    let receiver = cube(0.044, 0.05, 0.16);
    let band = cube(0.056, 0.064, 0.018);
    let mag = cube(0.03, 0.085, 0.045);
    let guard = cube(0.012, 0.012, 0.06);
    let rear_sight = cube(0.025, 0.03, 0.025);
    let front_sight = cube(0.008, 0.025, 0.012);
    let sling = cube(0.012, 0.006, 0.36);
    let barrel = meshes.add(Cylinder::new(0.012, 0.21).mesh().resolution(10));
    // Wooden stock: butt dropping a little below the line, the wrist, and the
    // forestock running up under the barrel.
    piece(commands, gun, &butt, &wood, Transform::from_xyz(0.0, -0.025, -0.085).with_rotation(Quat::from_rotation_x(0.08)));
    piece(commands, gun, &butt_plate, &pal.gun, Transform::from_xyz(0.0, -0.03, -0.002));
    piece(commands, gun, &wrist, &wood, Transform::from_xyz(0.0, -0.015, -0.2));
    piece(commands, gun, &fore, &wood, Transform::from_xyz(0.0, -0.005, -0.34));
    // Steel on top: the receiver, the barrel band, the barrel.
    piece(commands, gun, &receiver, &pal.gun, Transform::from_xyz(0.0, 0.035, -0.26));
    piece(commands, gun, &band, &pal.gun, Transform::from_xyz(0.0, 0.0, -0.42));
    piece(commands, gun, &barrel, &pal.gun, Transform::from_xyz(0.0, 0.02, -0.53).with_rotation(Quat::from_rotation_x(FRAC_PI_2)));
    piece(commands, gun, &front_sight, &pal.gun, Transform::from_xyz(0.0, 0.04, -0.62));
    piece(commands, gun, &rear_sight, &pal.accent, Transform::from_xyz(0.0, 0.07, -0.2));
    // The short, slightly forward-raked 15-round magazine and trigger guard.
    piece(commands, gun, &mag, &pal.gun, Transform::from_xyz(0.0, -0.07, -0.25).with_rotation(Quat::from_rotation_x(0.15)));
    piece(commands, gun, &guard, &pal.gun, Transform::from_xyz(0.0, -0.045, -0.18));
    // Sling along the left side, butt to barrel band.
    piece(commands, gun, &sling, &strap, Transform::from_xyz(-0.03, -0.05, -0.24).with_rotation(Quat::from_rotation_x(0.08)));
    -0.64
}

/// A red cross on a white square patch, facing +Z of `t` (its back side).
fn red_cross(
    commands: &mut Commands,
    meshes: &mut Assets<Mesh>,
    parent: Entity,
    white: &Handle<StandardMaterial>,
    red: &Handle<StandardMaterial>,
    t: Transform,
    size: f32,
) {
    let patch = meshes.add(Cuboid::new(size, size, 0.008));
    let bar_v = meshes.add(Cuboid::new(size * 0.28, size * 0.8, 0.012));
    let bar_h = meshes.add(Cuboid::new(size * 0.8, size * 0.28, 0.012));
    let holder = commands.spawn((t, Visibility::default(), ChildOf(parent))).id();
    piece(commands, holder, &patch, white, Transform::IDENTITY);
    piece(commands, holder, &bar_v, red, Transform::from_xyz(0.0, 0.0, 0.004));
    piece(commands, holder, &bar_h, red, Transform::from_xyz(0.0, 0.0, 0.004));
}

/// How far a fallen soldier tips over (just short of flat, so the pack props him up).
pub const FALLEN_TILT: f32 = 1.45;
/// Lift so the back and pack rest on the ground instead of sinking into it.
const FALLEN_LIFT: f32 = 0.14;
/// Seconds a death fall takes.
const FALL_TIME: f32 = 0.55;
/// Run over by a tank: down this fast (game seconds)...
const CRUSH_TIME: f32 = 0.12;
/// ...and squashed to this fraction of a body's thickness.
const CRUSHED_THICKNESS: f32 = 0.3;

/// The rotation and height offset of a soldier lying on its back, facing `yaw`.
pub fn fallen_pose(yaw: f32) -> (Quat, f32) {
    (Quat::from_rotation_y(yaw) * Quat::from_rotation_x(FALLEN_TILT), FALLEN_LIFT)
}

/// A soldier that has just been killed, partway through falling over.
#[derive(Component)]
pub struct Dying {
    pub t: f32,
    pub yaw: f32,
    pub ground: f32,
    pub scale: f32,
    /// Knees buckle to this side (+1 / -1) so not every body falls the same.
    pub twist: f32,
    /// Set when it's the hero: the mission fails once he's down.
    pub hero: bool,
    /// Which way the killing shot threw him (flat; zero: just drops).
    pub thrown: Vec3,
    /// How far through being thrown back (0..1).
    pub slid: f32,
}

/// A body is thrown back this far (tiles) by the shot that kills it.
pub const THROWN_BACK: f32 = 0.55;

/// A body (falling or fallen). `seed` picks how it lies, so bodies differ.
#[derive(Component)]
pub struct Corpse {
    pub seed: f32,
}

impl Corpse {
    /// Which side the body crumples towards (+1 / -1), and a 0..1 variation.
    fn style(&self) -> (f32, f32) {
        let side = if (self.seed * 7.31).sin() > 0.0 { 1.0 } else { -1.0 };
        let vary = ((self.seed * 3.17).sin() + 1.0) / 2.0;
        (side, vary)
    }
}

/// The crumpled pose of each moving part of a dead soldier (lying on its
/// back): one arm flung up past the head, the other thrown out wide, a leg
/// drawn up and splayed, head lolled to one side, rifle dropped beside it.
fn crumpled(kind: PartKind, base: Transform, side_bias: f32, vary: f32) -> Transform {
    let s = side_bias;
    let mut out = base;
    match kind {
        PartKind::Rig => out.rotation = Quat::from_rotation_z(0.18 * s),
        PartKind::Torso => out.rotation = Quat::from_rotation_y(0.3 * s) * Quat::from_rotation_z(-0.12 * s),
        PartKind::Head => out.rotation = Quat::from_rotation_y(1.0 * s + vary * 0.3) * Quat::from_rotation_x(-0.35),
        PartKind::LeftLeg | PartKind::RightLeg => {
            let side = if kind == PartKind::LeftLeg { -1.0 } else { 1.0 };
            let drawn_up = if side == s { 0.55 + vary * 0.3 } else { -0.1 };
            out.rotation = Quat::from_rotation_z(side * (0.3 + 0.25 * vary)) * Quat::from_rotation_x(drawn_up);
        }
        PartKind::LeftShin | PartKind::RightShin => {
            // The drawn-up leg bends at the knee.
            let side = if kind == PartKind::LeftShin { -1.0 } else { 1.0 };
            out.rotation = Quat::from_rotation_x(if side == s { -0.9 - vary * 0.4 } else { -0.1 });
        }
        PartKind::LeftArm | PartKind::RightArm => {
            let side = if kind == PartKind::LeftArm { -1.0 } else { 1.0 };
            out.rotation = if side == s {
                // Flung up past the head.
                Quat::from_rotation_x(2.5 + vary * 0.3) * Quat::from_rotation_z(-side * 0.45)
            } else {
                // Thrown out to the side.
                Quat::from_rotation_z(side * (1.2 + vary * 0.3)) * Quat::from_rotation_x(0.25)
            };
        }
        PartKind::LeftForearm | PartKind::RightForearm => out.rotation = Quat::from_rotation_x(0.35 + vary * 0.4),
        PartKind::Gun => {
            out.translation = Vec3::new(0.42 * -s, -0.08, 0.2);
            out.rotation = Quat::from_rotation_y(1.1 * s) * Quat::from_rotation_z(1.45);
        }
    }
    out
}

/// Raised by the death animation when the hero hits the ground.
#[derive(Resource, Default)]
pub struct HeroFell(pub bool);

fn animate_deaths(
    mut commands: Commands,
    time: Res<Time>,
    mut dying: Query<(Entity, &mut Dying, &mut Transform, Has<crate::crush::Crushed>)>,
    mut fell: ResMut<HeroFell>,
    mut meshes: ResMut<Assets<Mesh>>,
    mut materials: ResMut<Assets<StandardMaterial>>,
) {
    for (e, mut d, mut t, crushed) in &mut dying {
        d.t += time.delta_secs();
        // Run over: knocked flat in an instant, and squashed.
        let k = (d.t / if crushed { CRUSH_TIME } else { FALL_TIME }).min(1.0);
        // Slumps slowly, then drops: like gravity taking over.
        let eased = k * k;
        let (lying, lift) = fallen_pose(d.yaw);
        let upright = Quat::from_rotation_y(d.yaw);
        let buckle = Quat::from_rotation_z(d.twist * 0.25 * (k * std::f32::consts::PI).sin());
        t.rotation = upright.slerp(lying, eased) * buckle;
        // Thrown back hard at first, skidding to a stop as it lands.
        if !crushed && d.thrown != Vec3::ZERO {
            let s = 1.0 - (1.0 - k) * (1.0 - k);
            let step = (s - d.slid) * THROWN_BACK * d.scale;
            let next = t.translation + d.thrown * step;
            t.translation.x = next.x;
            t.translation.z = next.z;
            d.slid = s;
        }
        t.translation.y = d.ground + lift * d.scale * eased;
        if crushed {
            // Lying down, the body's thickness is along its own Z.
            let squash = 1.0 - (1.0 - CRUSHED_THICKNESS) * eased;
            t.scale = Vec3::new(d.scale * (1.0 + 0.15 * eased), d.scale, d.scale * squash);
            t.translation.y = d.ground + lift * d.scale * eased * squash;
        }
        if k >= 1.0 {
            commands.entity(e).remove::<Dying>();
            crate::level::spawn_blood(&mut commands, &mut meshes, &mut materials, e);
            if d.hero {
                fell.0 = true;
            }
        }
    }
}

/// A soldier's gun kicks and settles over this long (game seconds)...
const RECOIL_TIME: f32 = 0.16;
/// ...straight back into the shoulder this far (model units)...
const GUN_KICK: f32 = 0.13;
/// ...with the muzzle climbing this much (radians)...
const MUZZLE_CLIMB: f32 = 0.3;
/// ...and the shoulders rocking back this much. (All times `Pose::kick`.)
const TORSO_KICK: f32 = 0.09;
/// Hit: knocked back this far (model units) and tipped this much (radians).
const HIT_KNOCK: f32 = 0.16;
const HIT_TIP: f32 = 0.22;

/// Per-unit state the animation needs.
struct Pose {
    medic: bool,
    moving: bool,
    seed: f32,
    speed: f32,
    /// 1 right after a shot, fading to 0.
    recoil: f32,
    /// A bigger idle action under way: which, how far through (0..1), and
    /// which side it favours (+1 / -1).
    action: Option<(IdleAction, f32, f32)>,
    vehicle: bool,
    /// A tank's turret yaw relative to the hull.
    turret: f32,
    crouch: f32,
    prone: f32,
    kneel: f32,
    peek: f32,
    /// Changing magazines: 0 (not) .. 1 (mid-swap) .. 0.
    reload: f32,
    /// Rifle up and aimed (1) or held low (0), eased.
    aim: f32,
    /// Where the target is, relative to the way the body faces (radians):
    /// left/right (twist, clamped to `MAX_TWIST`) and up/down.
    aim_yaw: f32,
    aim_pitch: f32,
    hero: bool,
    /// A machine gunner down on one knee with the gun braced and up (no
    /// ducking down behind the cover, no leaning out round it).
    ready: bool,
    /// The left hand busy (handheld.rs): how far off the rifle, how far up
    /// to the lips, and whether it's at the ear (the radio).
    hand: Option<(f32, f32, bool)>,
    /// Climbing over sandbags: how far into the climb (eased 0..1).
    clamber: f32,
    /// Game seconds since the last shot (rocks a tank on its suspension).
    fired: f32,
    /// Just hit: how hard it's jerking back (0..1), and which way it twists.
    flinch: (f32, f32),
    /// Which way the hit knocked it, in its own space (flat, unit length).
    knock: Vec3,
    /// How hard the gun kicks (a machine gun more than a rifle).
    kick: f32,
    /// Badly hurt, hand to the chest (eased 0..1).
    clutch: f32,
    /// A tank's nose up (pulling away) or down (braking), radians.
    drive_pitch: f32,
    /// A tank bouncing after running something over: (pitch, roll), radians.
    sway: (f32, f32),
}

#[derive(Clone, Copy, PartialEq, Debug)]
pub enum IdleAction {
    /// Arms up over the head, leaning back.
    Stretch,
    /// A slow look left and right, upper body following.
    LookAround,
    /// Weight onto one leg, hip dropped, the other leg eased out.
    ShiftWeight,
    /// Rifle tipped up and turned to look it over.
    CheckRifle,
}

impl IdleAction {
    /// How long it takes, in seconds of calm (real) time.
    fn duration(self) -> f32 {
        match self {
            IdleAction::Stretch => 2.2,
            IdleAction::LookAround => 3.0,
            IdleAction::ShiftWeight => 2.4,
            IdleAction::CheckRifle => 2.0,
        }
    }
}

/// Drives a soldier's idle behaviour: after standing still for a bit, every
/// few seconds (random) it does something more noticeable than breathing.
#[derive(Component)]
pub struct IdleBrain {
    /// Seconds standing still (calm time).
    still: f32,
    /// Seconds until the next idle action may start.
    wait: f32,
    action: Option<(IdleAction, f32, f32)>,
    rng: u32,
    /// Eased stance amounts, 0..1: crouched (running for cover / kneeling
    /// behind it) and lying prone.
    crouch: f32,
    prone: f32,
    /// Kneeling behind cover (as opposed to running crouched).
    kneel: f32,
    /// Leaning out round the cover to shoot.
    peek: f32,
    /// Rifle raised to aim (vs held low).
    aim: f32,
    /// Climbing over sandbags.
    clamber: f32,
    /// Badly hurt: a hand pressed to the chest.
    clutch: f32,
}

/// Standing still this long before the first idle action.
const IDLE_COOLDOWN: f32 = 2.0;

impl IdleBrain {
    pub fn new(e: Entity) -> Self {
        let mut b = Self {
            still: 0.0,
            wait: 0.0,
            action: None,
            rng: (e.to_bits() as u32).wrapping_mul(2_654_435_761) | 1,
            crouch: 0.0,
            prone: 0.0,
            kneel: 0.0,
            peek: 0.0,
            aim: 0.0,
            clamber: 0.0,
            clutch: 0.0,
        };
        b.wait = b.rand_range(1.0, 5.0);
        b
    }

    fn rand(&mut self) -> f32 {
        self.rng ^= self.rng << 13;
        self.rng ^= self.rng >> 17;
        self.rng ^= self.rng << 5;
        self.rng as f32 / u32::MAX as f32
    }

    fn rand_range(&mut self, lo: f32, hi: f32) -> f32 {
        lo + (hi - lo) * self.rand()
    }

    /// Advance by `dt` calm seconds. Returns the action in progress, if any.
    fn tick(&mut self, dt: f32, busy: bool) -> Option<(IdleAction, f32, f32)> {
        if busy {
            self.still = 0.0;
            self.action = None;
            return None;
        }
        self.still += dt;
        if let Some((a, t, side)) = self.action {
            let t = t + dt;
            if t >= a.duration() {
                self.action = None;
                self.wait = self.rand_range(3.0, 8.0);
            } else {
                self.action = Some((a, t, side));
            }
        } else if self.still > IDLE_COOLDOWN {
            self.wait -= dt;
            if self.wait <= 0.0 {
                let a = match (self.rand() * 4.0) as u32 {
                    0 => IdleAction::Stretch,
                    1 => IdleAction::LookAround,
                    2 => IdleAction::ShiftWeight,
                    _ => IdleAction::CheckRifle,
                };
                let side = if self.rand() > 0.5 { 1.0 } else { -1.0 };
                self.action = Some((a, 0.0, side));
            }
        }
        self.action.map(|(a, t, side)| (a, t / a.duration(), side))
    }
}

/// Where each part goes at the height of an idle action (`prog` 0..1 lets
/// look-arounds sweep). None: the part isn't involved.
/// Stretching: the free (left) hand reaches up overhead, out of reach so
/// the arm goes straight; the right hand keeps hold of the rifle up by the
/// ear. Both in the chest's own space.
const STRETCH_LEFT: Vec3 = Vec3::new(-0.13, 0.78, 0.02);
const STRETCH_RIGHT: Vec3 = Vec3::new(0.25, 0.5, -0.05);
/// How far the rifle tips muzzle-up while stretching (radians).
const STRETCH_GUN_PITCH: f32 = 1.3;

/// Ease in over the first quarter of an idle action, hold, ease out over
/// the last quarter.
fn idle_env(prog: f32) -> f32 {
    smooth01((prog / 0.25).min((1.0 - prog) / 0.25))
}

fn idle_target(action: IdleAction, part: PartKind, base: Transform, prog: f32, s: f32, hero: bool) -> Option<Transform> {
    let mut t = base;
    let side_of = |k: PartKind| if matches!(k, PartKind::LeftArm | PartKind::LeftLeg) { -1.0 } else { 1.0 };
    match (action, part) {
        (IdleAction::Stretch, PartKind::Torso) => t.rotation = base.rotation * Quat::from_rotation_x(0.16),
        (IdleAction::Stretch, PartKind::Head) => t.rotation = base.rotation * Quat::from_rotation_x(0.4),
        (IdleAction::Stretch, PartKind::Rig) => t.translation.y = 0.025,
        // (The arms follow the hands: the left reaches for `STRETCH_LEFT`.)
        (IdleAction::Stretch, PartKind::Gun) => {
            // Still gripped in the right hand, raised muzzle-up beside the
            // head: that arm only gets as high as the ear.
            t.rotation = Quat::from_rotation_y(BLADE) * Quat::from_rotation_x(STRETCH_GUN_PITCH);
            t.translation = STRETCH_RIGHT - t.rotation * grips(hero).0;
        }
        (IdleAction::LookAround, PartKind::Head) => {
            let sweep = (prog * std::f32::consts::TAU).sin() * s;
            t.rotation = base.rotation * Quat::from_rotation_y(sweep * 1.1);
        }
        (IdleAction::LookAround, PartKind::Torso) => {
            let sweep = (prog * std::f32::consts::TAU).sin() * s;
            t.rotation = base.rotation * Quat::from_rotation_y(sweep * 0.45);
        }
        (IdleAction::ShiftWeight, PartKind::Rig) => {
            t.rotation = Quat::from_rotation_z(0.09 * s);
            t.translation.x = -0.03 * s;
        }
        (IdleAction::ShiftWeight, PartKind::LeftLeg | PartKind::RightLeg) => {
            // The free leg eases out to the side.
            let side = side_of(part);
            if side == s {
                t.rotation = Quat::from_rotation_z(side * 0.25) * Quat::from_rotation_x(0.12);
            } else {
                t.rotation = Quat::from_rotation_z(-0.09 * s);
            }
        }
        (IdleAction::ShiftWeight, PartKind::Torso) => {
            t.rotation = Quat::from_rotation_z(-0.08 * s) * Quat::from_rotation_y(0.15 * s) * base.rotation
        }
        (IdleAction::ShiftWeight, PartKind::Head) => t.rotation = base.rotation * Quat::from_rotation_z(0.1 * s) * Quat::from_rotation_y(-0.3 * s),
        // (The hands follow the rifle on their own.)
        (IdleAction::CheckRifle, PartKind::Gun) => {
            t.translation = base.translation + Vec3::new(-0.10, 0.08, -0.04);
            t.rotation = base.rotation * Quat::from_rotation_y(0.4 * s) * Quat::from_rotation_z(0.7 * s) * Quat::from_rotation_x(0.35);
        }
        (IdleAction::CheckRifle, PartKind::Head) => t.rotation = base.rotation * Quat::from_rotation_y(0.25 * s) * Quat::from_rotation_x(-0.45),
        (IdleAction::CheckRifle, PartKind::Torso) => t.rotation = base.rotation * Quat::from_rotation_x(-0.1),
        _ => return None,
    }
    Some(t)
}

/// Walk cycle, idle breathing / looking around, and gun recoil.
fn animate_soldiers(
    time: Res<Time>,
    mut units: Query<(
        Entity,
        &Unit,
        Has<Path>,
        Option<&Weapon>,
        Option<&mut IdleBrain>,
        Has<crate::cover::SeekingCover>,
        Has<crate::cover::InCover>,
        Has<crate::cover::Prone>,
        Option<&crate::combat::Turret>,
        (
            Has<crate::stance::Overwatch>,
            Has<crate::cover::Shifting>,
            Option<&crate::gunner::GunSetup>,
            Option<&crate::handheld::HandAction>,
            Has<crate::units::Clambering>,
            Option<&crate::reactions::Flinch>,
            (Option<&crate::units::Drive>, Option<&crate::crush::Jolt>, Option<&crate::units::Health>),
        ),
        &GlobalTransform,
    )>,
    positions: Query<&GlobalTransform, With<Unit>>,
    dead: Query<(Entity, &Corpse, Option<&Dying>)>,
    mut parts: Query<(&Part, &mut Transform)>,
) {
    // Bodies: how they crumple, and how far through the fall (0..1).
    let bodies: HashMap<Entity, (f32, f32, f32)> = dead
        .iter()
        .map(|(e, c, d)| {
            let k = d.map_or(1.0, |d| (d.t / FALL_TIME).clamp(0.0, 1.0));
            // Limbs go slack a little ahead of the body hitting the ground.
            let k = (k * 1.3).min(1.0);
            let k = k * k * (3.0 - 2.0 * k);
            let (side, vary) = c.style();
            (e, (side, vary, k))
        })
        .collect();
    let t = time.elapsed_secs();
    let calm_dt = time.delta_secs() / crate::speed::BASE_SPEED;
    let poses: HashMap<Entity, Pose> = units
        .iter_mut()
        .map(|(e, unit, moving, weapon, brain, seeking, in_cover, prone, turret, (overwatch, shifting, setup, hand_action, climbing, flinch, (drive, jolt, health)), gt)| {
            // Shuffling round cover walks (crouched).
            let moving = moving || (shifting && in_cover);
            // Down on one knee behind cover, or keeping watch.
            let behind_cover = in_cover;
            let in_cover = in_cover || overwatch;
            // A machine gunner kneels to fire once it's stopped, and stays
            // set up, gun ready, behind cover. On overwatch out in the open
            // he lies down behind the gun instead.
            let ready = !moving && setup.is_some_and(|s| s.kneeling());
            let gun_prone = ready && overwatch && !behind_cover;
            let prone = prone || gun_prone;
            // (A cigar clenched in his teeth leaves both hands on the gun.)
            let hand = hand_action.filter(|a| !a.clenched()).map(|a| {
                let (off, up) = a.hand();
                (off, up, a.kind == crate::handheld::HandKind::Radio)
            });
            let recoil_time = if unit.kind.is_vehicle() { 0.35 } else { RECOIL_TIME };
            let recoil = weapon.map_or(0.0, |w| (1.0 - w.since_shot / recoil_time).clamp(0.0, 1.0));
            // Snaps back hard, eases home: easy to read at a glance.
            let recoil = if unit.kind.is_vehicle() { recoil } else { recoil * recoil * (2.0 - recoil) };
            // In a fight (or walking), no stretching.
            let busy = moving || weapon.is_some_and(|w| w.target.is_some() || w.since_shot < 2.0);
            let busy = busy || seeking || in_cover || prone || hand.is_some() || climbing;
            let firing = weapon.is_some_and(|w| w.since_shot < 0.9);
            // Rifle up while there's someone to shoot (and just after firing).
            let want_aim = if climbing || hand.is_some() {
                0.0
            } else if ready || weapon.is_some_and(|w| w.target.is_some() || w.since_shot < 1.5) { 1.0 } else { 0.0 };
            // Which way the target is from where the body faces.
            let target_at = weapon.and_then(|w| w.target).and_then(|te| positions.get(te).ok()).map(|g| g.translation());
            let (aim_yaw, aim_pitch) = target_at.map_or((0.0, 0.0), |tp| {
                let local = gt.compute_transform().rotation.inverse() * (tp - gt.translation());
                let flat = Vec2::new(local.x, local.z).length().max(0.1);
                ((-local.x).atan2(-local.z).clamp(-MAX_TWIST, MAX_TWIST), (local.y - 0.1).atan2(flat).clamp(-0.6, 0.6))
            });
            // Under a quarter health: a hand to the chest, hunched over it
            // (not while shooting, smoking, climbing or lying down).
            let hurt = health.is_some_and(|h| h.current > 0.0 && h.current < h.max * WOUNDED_SHARE);
            let want_clutch = if hurt && !unit.kind.is_vehicle() && hand.is_none() && !climbing && !prone && !weapon.is_some_and(|w| w.since_shot < 0.8) {
                1.0
            } else {
                0.0
            };
            let (action, crouch, lie, kneel, peek, aim, clamber, clutch) = match brain {
                Some(mut b) => {
                    let a = b.tick(calm_dt, busy);
                    // Ease into and out of stances (about a quarter second).
                    let k = (calm_dt * 5.0).min(1.0);
                    let want_c = if seeking || in_cover || ready { 1.0 } else { 0.0 };
                    let want_p = if prone { 1.0 } else { 0.0 };
                    let want_k = if ((in_cover && !moving) || ready) && !gun_prone { 1.0 } else { 0.0 };
                    let want_peek = if in_cover && firing && !ready { 1.0 } else { 0.0 };
                    b.clamber += (if climbing { 1.0 } else { 0.0 } - b.clamber) * (calm_dt * 8.0).min(1.0);
                    b.crouch += (want_c - b.crouch) * k;
                    // Going prone (or getting up) takes a steady half second
                    // or so, played through in stages (see the stance poses).
                    let step = calm_dt / PRONE_TIME;
                    b.prone += (want_p - b.prone).clamp(-step, step);
                    b.kneel += (want_k - b.kneel) * k;
                    b.peek += (want_peek - b.peek) * (calm_dt * 8.0).min(1.0);
                    b.aim += (want_aim - b.aim) * (calm_dt * 6.0).min(1.0);
                    b.clutch += (want_clutch - b.clutch) * (calm_dt * 6.0).min(1.0);
                    (a, b.crouch, b.prone, b.kneel, b.peek, b.aim, b.clamber, b.clutch)
                }
                None => (None, 0.0, 0.0, 0.0, 0.0, want_aim, 0.0, 0.0),
            };
            let pose = Pose {
                moving,
                seed: (e.to_bits() % 977) as f32 * 0.731,
                speed: unit.kind.speed(),
                recoil,
                action,
                vehicle: unit.kind.is_vehicle(),
                turret: turret.map_or(0.0, |t| t.yaw),
                crouch,
                prone: lie,
                kneel,
                peek,
                reload: weapon
                    .and_then(|w| w.reload_progress())
                    .map_or(0.0, |k| (k * std::f32::consts::PI).sin().powf(0.6)),
                aim,
                aim_yaw,
                aim_pitch,
                hero: unit.kind == UnitKind::Hero,
                medic: unit.kind == UnitKind::Medic,
                ready: ready && !gun_prone,
                hand,
                clamber,
                fired: weapon.map_or(f32::MAX, |w| w.since_shot),
                flinch: flinch.map_or((0.0, 1.0), |f| (f.amount(), f.side)),
                knock: flinch.map_or(Vec3::ZERO, |f| {
                    let local = gt.compute_transform().rotation.inverse() * f.push;
                    Vec3::new(local.x, 0.0, local.z).normalize_or_zero()
                }),
                clutch,
                kick: match unit.kind {
                    UnitKind::Gunner => 1.6,
                    UnitKind::Hero => 1.2,
                    _ => 1.0,
                },
                drive_pitch: drive.map_or(0.0, |d| d.pitch),
                sway: jolt.map_or((0.0, 0.0), |j| j.sway()),
            };
            (e, pose)
        })
        .collect();

    // Each live soldier's body and chest orientation (for aiming the rifle).
    let mut frames: HashMap<Entity, (Quat, Quat)> = HashMap::new();
    for (part, mut tf) in &mut parts {
        if let Some(&(side, vary, k)) = bodies.get(&part.owner) {
            let limp = crumpled(part.kind, part.base, side, vary);
            let out = Transform {
                translation: part.base.translation.lerp(limp.translation, k),
                rotation: part.base.rotation.slerp(limp.rotation, k),
                scale: Vec3::ONE,
            };
            if *tf != out {
                *tf = out;
            }
            continue;
        }
        let Some(p) = poses.get(&part.owner) else {
            continue;
        };
        // The rifle and the arms holding it come after the body (below).
        let held = matches!(part.kind, PartKind::LeftArm | PartKind::RightArm | PartKind::LeftForearm | PartKind::RightForearm);
        if held || (part.kind == PartKind::Gun && !p.vehicle) {
            continue;
        }
        let base = part.base;
        // Steps per second scale with walking speed.
        let step = t * p.speed * 2.3 + p.seed;
        let walk = step.sin();
        // Idle motion keeps a natural pace even though the game clock runs fast.
        let calm = t / crate::speed::BASE_SPEED;
        let breathe = (calm * 1.6 + p.seed).sin();
        // A slow wander used to look around and shift weight when standing.
        let wander = (calm * 0.45 + p.seed).sin() * 0.6 + (calm * 0.23 + p.seed * 1.7).sin() * 0.4;
        let mut out = base;
        match part.kind {
            PartKind::Rig if p.vehicle => {
                // The hull rocks back on its suspension when the guns fire,
                // then settles with a couple of dying bounces.
                let s = p.fired / crate::speed::BASE_SPEED;
                let rock = if s < 1.5 { 0.06 * (-s * 4.0).exp() * (s * 13.0).cos() } else { 0.0 };
                let axis = Quat::from_rotation_y(p.turret) * Vec3::X;
                // Going over a body or a wall: the nose (and the side that rode
                // over) kicks up, drops and rings out on the springs.
                let (sway_pitch, sway_roll) = p.sway;
                out.rotation = base.rotation
                    * Quat::from_rotation_x(p.drive_pitch + sway_pitch)
                    * Quat::from_rotation_z(sway_roll)
                    * Quat::from_axis_angle(axis, rock);
            }
            PartKind::Torso if p.vehicle => {
                // The chassis: shoved back along the ground by the shot (only
                // the part along the hull: tracks don't slide sideways).
                out.translation = base.translation + Vec3::Z * tank_kick(p.fired) * p.turret.cos();
            }
            PartKind::Rig => {
                out.translation.y = if p.moving {
                    (walk.abs()) * 0.035
                } else {
                    -0.006 + breathe * 0.006
                };
                // Lean into the walk.
                out.rotation = if p.moving {
                    Quat::from_rotation_x(-0.08)
                } else {
                    Quat::from_rotation_z(wander * 0.03)
                };
            }
            PartKind::Torso => {
                // Turns from the hips towards whoever it's shooting at.
                let sway = if p.moving { walk * 0.08 } else { wander * 0.10 * (1.0 - p.aim) };
                let twist = sway + p.aim_yaw * p.aim * 0.85;
                out.rotation = base.rotation * Quat::from_rotation_y(twist) * Quat::from_rotation_x(p.recoil * -0.06);
                out.scale = Vec3::new(1.0 + breathe * 0.01, 1.0 + breathe * 0.025, 1.0 + breathe * 0.035);
            }
            PartKind::Head => {
                // Idle soldiers scan their surroundings.
                let look = if p.moving { walk * 0.05 } else { wander * 0.7 };
                out.rotation = base.rotation * Quat::from_rotation_y(look) * Quat::from_rotation_x(breathe * 0.03);
            }
            PartKind::LeftLeg | PartKind::RightLeg => {
                let sign = if part.kind == PartKind::LeftLeg { 1.0 } else { -1.0 };
                let swing = if p.moving { walk * 0.55 * sign } else { 0.0 };
                out.rotation = base.rotation * Quat::from_rotation_x(swing);
            }
            PartKind::LeftShin | PartKind::RightShin => {
                // The knee bends as the leg swings back and comes through.
                let sign = if part.kind == PartKind::LeftShin { 1.0 } else { -1.0 };
                let bend = if p.moving { 0.15 + (0.55 * (-walk * sign).max(0.0)) } else { 0.0 };
                out.rotation = base.rotation * Quat::from_rotation_x(-bend);
            }
            PartKind::Gun if p.vehicle => {
                // The turret turns on its own, and kicks back hard along its
                // barrels when it fires.
                let turn = Quat::from_rotation_y(p.turret);
                out.translation = base.translation + turn * Vec3::new(0.0, 0.0, p.recoil * 0.22);
                out.rotation = base.rotation * turn * Quat::from_rotation_x(p.recoil * 0.04);
            }
            _ => {}
        }
        // Stances on top: a crouched run, kneeling behind cover (leaning out
        // round it to fire), or lying prone.
        let (c, pr_raw) = (p.crouch, p.prone);
        // Going prone in stages: down onto the knees first, then forward onto
        // the hands and belly as the legs straighten out behind (getting up
        // runs it backwards).
        let drop = smooth01(pr_raw / 0.4);
        let pr = smooth01((pr_raw - 0.3) / 0.7);
        // Kneeling replaces the running crouch; which side they peek out of
        // is fixed per soldier.
        let (kn, peek) = (p.kneel.max(drop * (1.0 - pr)), p.peek);
        let run = c * (1.0 - kn);
        let side = if p.seed.sin() > 0.0 { 1.0 } else { -1.0 };
        if c > 0.001 || pr_raw > 0.001 {
            match part.kind {
                PartKind::Rig => {
                    // Kneeling: down onto the back knee.
                    out.translation.y -= 0.12 * run + 0.19 * kn;
                    // Tucked in tight behind the trunk, sliding out to fire.
                    out.translation.x += side * 0.2 * peek * kn;
                    out.rotation = Quat::from_rotation_x(-0.25 * run - 0.08 * kn) * out.rotation;
                    // Prone: the body tips forward from the knees onto the
                    // ground, and slides back as the legs go out behind, so it
                    // ends up lying over the spot it was standing on.
                    out.rotation = Quat::from_rotation_x(-1.42 * pr) * out.rotation;
                    out.translation.y += (0.12 - out.translation.y) * pr;
                    out.translation.z += 0.48 * pr;
                }
                PartKind::Torso => {
                    // Hunched while hidden; leaning sideways out round the
                    // cover while shooting.
                    let braced = if p.ready { 0.0 } else { 1.0 };
                    let hunch = -0.2 * run - 0.3 * kn * (1.0 - peek) * braced;
                    let lean = side * -0.28 * peek * kn;
                    out.rotation = Quat::from_rotation_z(lean) * Quat::from_rotation_x(hunch) * out.rotation;
                }
                PartKind::LeftLeg | PartKind::RightLeg => {
                    // Running crouched: thighs forward, knees bent. Kneeling:
                    // the left thigh level, foot planted in front; the right
                    // thigh down to the knee on the ground.
                    let kneel_bend = if part.kind == PartKind::LeftLeg { 1.45 } else { -0.2 };
                    let bend = 0.4 * run + kneel_bend * kn;
                    // Lying down: legs straight back and a little apart.
                    let leg_side = if part.kind == PartKind::LeftLeg { -1.0 } else { 1.0 };
                    let splay = Quat::from_rotation_z(leg_side * -0.14 * pr);
                    out.rotation = base.rotation.slerp(out.rotation, 1.0 - pr.max(kn)) * splay * Quat::from_rotation_x(bend * (1.0 - pr));
                }
                PartKind::LeftShin | PartKind::RightShin => {
                    // Front shin straight down; back shin along the ground behind.
                    let kneel_bend = if part.kind == PartKind::LeftShin { -1.45 } else { -1.3 };
                    let bend = -0.7 * run + kneel_bend * kn;
                    out.rotation = base.rotation.slerp(out.rotation, 1.0 - pr.max(kn)) * Quat::from_rotation_x(bend * (1.0 - pr));
                }
                PartKind::Head => {
                    // Head down behind cover until it's time to look out.
                    let duck = if p.ready { 0.0 } else { 0.35 * kn * (1.0 - peek) };
                    out.rotation = Quat::from_rotation_z(side * 0.2 * peek * kn)
                        * Quat::from_rotation_x(1.15 * pr - duck)
                        * out.rotation;
                }
                _ => {}
            }
        }
        // Hit: the shoulders jerk back and twist, the head snaps back.
        // Knocked back the way the shot was going: the whole body jolts a
        // step back and tips away from it, then recovers.
        let (fl, fside) = p.flinch;
        if fl > 0.001 {
            // Tip away from the shot: about the axis across the push.
            let tip = Quat::from_axis_angle(Vec3::Y.cross(p.knock).normalize_or(Vec3::X), HIT_TIP * fl);
            match part.kind {
                PartKind::Rig => {
                    out.translation += p.knock * HIT_KNOCK * fl;
                    out.rotation = tip * out.rotation;
                }
                PartKind::Torso => out.rotation = Quat::from_rotation_y(fside * 0.45 * fl) * Quat::from_rotation_x(0.4 * fl) * out.rotation,
                PartKind::Head => out.rotation = Quat::from_rotation_x(0.55 * fl) * Quat::from_rotation_z(fside * 0.2 * fl) * out.rotation,
                PartKind::LeftArm | PartKind::RightArm => out.rotation = out.rotation * Quat::from_rotation_z(fside * 0.15 * fl),
                _ => {}
            }
        }
        // Badly hurt: hunched over the wound, head down, the hand pressed to it.
        let cl_w = p.clutch;
        if cl_w > 0.001 {
            match part.kind {
                PartKind::Torso => out.rotation = Quat::from_rotation_x(-0.28 * cl_w) * Quat::from_rotation_z(0.08 * cl_w) * out.rotation,
                PartKind::Head => out.rotation = Quat::from_rotation_x(-0.3 * cl_w) * out.rotation,
                _ => {}
            }
        }
        // Firing: the shoulders rock back with every shot (a machine gunner
        // shudders with the gun).
        if p.recoil > 0.001 && !p.vehicle && part.kind == PartKind::Torso {
            let shudder = if p.kick > 1.4 { (p.seed * 3.0 + p.fired * 90.0).sin() * 0.05 } else { 0.0 };
            out.rotation = Quat::from_rotation_z(shudder * p.recoil) * Quat::from_rotation_x(TORSO_KICK * p.kick * p.recoil) * out.rotation;
        }
        // Clambering over sandbags: leaning in, one knee up high over the
        // top, the other leg pushing off behind.
        let cl = p.clamber;
        if cl > 0.001 {
            match part.kind {
                PartKind::Rig => out.rotation = Quat::from_rotation_x(-0.3 * cl) * out.rotation,
                PartKind::Torso => out.rotation = Quat::from_rotation_x(-0.35 * cl) * out.rotation,
                PartKind::LeftLeg => out.rotation = out.rotation * Quat::from_rotation_x(1.3 * cl),
                PartKind::LeftShin => out.rotation = out.rotation * Quat::from_rotation_x(-1.4 * cl),
                PartKind::RightLeg => out.rotation = out.rotation * Quat::from_rotation_x(-0.45 * cl),
                PartKind::RightShin => out.rotation = out.rotation * Quat::from_rotation_x(-0.6 * cl),
                _ => {}
            }
        }
        // Swapping magazines: rifle tipped up and rolled over, the left hand
        // down to the magazine well, eyes on it.
        let r = p.reload;
        if r > 0.001 {
            match part.kind {
                PartKind::Gun => {
                    out.translation.y -= 0.05 * r;
                    out.rotation = out.rotation * Quat::from_rotation_z(0.7 * r) * Quat::from_rotation_x(0.45 * r);
                }
                PartKind::Head => out.rotation = out.rotation * Quat::from_rotation_x(-0.4 * r),
                _ => {}
            }
        }
        // Blend a bigger idle action over the top: ease in, hold, ease out.
        if let Some((action, prog, side)) = p.action {
            if let Some(target) = idle_target(action, part.kind, base, prog, side, p.hero) {
                let env = ((prog / 0.25).min(1.0)).min(((1.0 - prog) / 0.25).min(1.0)).max(0.0);
                let env = env * env * (3.0 - 2.0 * env);
                out.translation = out.translation.lerp(target.translation, env);
                out.rotation = out.rotation.slerp(target.rotation, env);
            }
        }
        match part.kind {
            PartKind::Rig => frames.entry(part.owner).or_insert((Quat::IDENTITY, Quat::IDENTITY)).0 = out.rotation,
            PartKind::Torso => frames.entry(part.owner).or_insert((Quat::IDENTITY, Quat::IDENTITY)).1 = out.rotation,
            _ => {}
        }
        if *tf != out {
            *tf = out;
        }
    }

    // The rifle: butt in the shoulder, pointing where the soldier means it
    // to (at the target, or held low), whatever the body is doing:
    // walking, crouched, kneeling, leaning out, lying prone.
    let mut guns: HashMap<Entity, Transform> = HashMap::new();
    for (part, mut tf) in &mut parts {
        if part.kind != PartKind::Gun || bodies.contains_key(&part.owner) {
            continue;
        }
        let (Some(p), Some(&(rig, torso))) = (poses.get(&part.owner), frames.get(&part.owner)) else {
            continue;
        };
        if p.vehicle {
            continue;
        }
        let base = part.base;
        // Held low when there's nothing to shoot (lower still crouched
        // down out of sight behind cover).
        let hidden = if p.ready { 0.0 } else { p.kneel * (1.0 - p.peek) };
        let low = (1.0 - p.aim) * if p.moving { 0.35 } else { 0.6 } + hidden * 0.25 * p.aim;
        let pitch = p.aim_pitch * p.aim - low + p.recoil * MUZZLE_CLIMB * p.kick;
        let want = Quat::from_rotation_y(p.aim_yaw * p.aim) * Quat::from_rotation_x(pitch);
        let mut out = base;
        out.rotation = (rig * torso).inverse() * want;
        // Kicks straight back into the shoulder.
        out.translation = base.translation + out.rotation * Vec3::new(0.0, 0.0, GUN_KICK * p.kick * p.recoil);
        // Changing magazines: tipped up and rolled over to get at the well.
        let r = p.reload;
        if r > 0.001 {
            out.translation.y -= 0.04 * r;
            out.rotation = out.rotation * Quat::from_rotation_z(0.6 * r) * Quat::from_rotation_x(0.35 * r);
        }
        if let Some((action, prog, side)) = p.action {
            if let Some(target) = idle_target(action, part.kind, base, prog, side, p.hero) {
                let env = ((prog / 0.25).min(1.0)).min(((1.0 - prog) / 0.25).min(1.0)).max(0.0);
                let env = env * env * (3.0 - 2.0 * env);
                out.translation = out.translation.lerp(target.translation, env);
                out.rotation = out.rotation.slerp(target.rotation, env);
            }
        }
        guns.insert(part.owner, out);
        if *tf != out {
            *tf = out;
        }
    }

    // The arms: bent at the elbow to put the right hand on the pistol grip
    // and the left on the fore-grip (on the magazine while reloading).
    for (part, mut tf) in &mut parts {
        let side = match part.kind {
            PartKind::LeftArm | PartKind::LeftForearm => -1.0,
            PartKind::RightArm | PartKind::RightForearm => 1.0,
            _ => continue,
        };
        if bodies.contains_key(&part.owner) {
            continue;
        }
        let (Some(p), Some(gun)) = (poses.get(&part.owner), guns.get(&part.owner)) else {
            continue;
        };
        let (grip, fore, mag) = if p.medic {
            (Vec3::new(0.016,-0.05,-0.237),Vec3::new(-0.035,-0.061,-0.25),Vec3::new(0.,-0.116,-0.236))
        } else {grips(p.hero)};
        let hand = if side > 0.0 { grip } else { fore.lerp(mag, p.reload) };
        let len = if p.hero { HERO_ARM } else { ARM };
        let chest_w = if p.hero { 0.36 } else { 0.32 };
        let shoulder = Vec3::new(side * (chest_w / 2.0 + 0.02), 0.27, 0.0);
        let mut target = gun.transform_point(hand);
        // The left hand off the rifle: up to the lips (cigar, cigarette) or
        // the ear (radio handset).
        if let (true, Some((off, up, radio))) = (side < 0.0, p.hand) {
            let near = if radio { HAND_EAR } else { HAND_CHEST.lerp(HAND_LIPS, up) };
            target = target.lerp(near, off);
        }
        // Badly hurt: the left hand pressed to the chest.
        if side < 0.0 && p.clutch > 0.001 {
            target = target.lerp(HAND_WOUND, p.clutch);
        }
        // Stretching: the left hand lets go and reaches up overhead (the
        // right stays on the rifle, which is raised: see `idle_target`).
        if let (true, Some((IdleAction::Stretch, prog, _))) = (side < 0.0, p.action) {
            target = target.lerp(STRETCH_LEFT, idle_env(prog));
        }
        let (upper, lower) = arm_ik(shoulder, target, len, side);
        let mut out = part.base;
        out.rotation = if matches!(part.kind, PartKind::LeftArm | PartKind::RightArm) { upper } else { lower };
        if *tf != out {
            *tf = out;
        }
    }
}

/// Where the left hand goes, in the chest's own space (which is turned
/// `BLADE` off the way the body faces): in front of the lips, in front of
/// the chest, and up at the left ear.
const HAND_LIPS: Vec3 = Vec3::new(-0.05, 0.43, -0.14);
const HAND_CHEST: Vec3 = Vec3::new(-0.07, 0.27, -0.19);
/// Pressed flat to the chest, over the wound.
const HAND_WOUND: Vec3 = Vec3::new(0.02, 0.24, -0.15);

/// Below this share of full health a soldier clutches his chest.
pub const WOUNDED_SHARE: f32 = 0.25;
const HAND_EAR: Vec3 = Vec3::new(-0.14, 0.45, -0.01);

/// Seconds (real, at 1x) to get all the way down prone, or back up.
const PRONE_TIME: f32 = 0.6;

/// Smoothstep on 0..1 (clamped).
fn smooth01(k: f32) -> f32 {
    let k = k.clamp(0.0, 1.0);
    k * k * (3.0 - 2.0 * k)
}

/// Two-bone arm: the shoulder and elbow rotations (each relative to its
/// parent; the arm hangs along -Y) that put the hand at `hand`, with the
/// elbow bending down and out to the `side` (+1 right, -1 left). Out of reach,
/// the arm points straight at it.
fn arm_ik(shoulder: Vec3, hand: Vec3, len: f32, side: f32) -> (Quat, Quat) {
    let to = hand - shoulder;
    let dir = to.normalize_or(Vec3::NEG_Z);
    let d = to.length().clamp(0.05, 2.0 * len - 0.002);
    // Equal-length bones: the upper arm is off the shoulder-hand line by this.
    let a = (d / (2.0 * len)).clamp(-1.0, 1.0).acos();
    // The trigger arm's elbow kicks out to the side; the support arm's
    // tucks down under the rifle.
    let pole = if side > 0.0 { Vec3::new(0.85, -0.8, 0.3) } else { Vec3::new(-0.3, -1.0, 0.15) }.normalize();
    let perp = (pole - dir * pole.dot(dir)).normalize_or(Vec3::NEG_Y);
    let upper = dir * a.cos() + perp * a.sin();
    let elbow = shoulder + upper * len;
    let fore = (shoulder + dir * d - elbow).normalize_or(upper);
    let r_upper = Quat::from_rotation_arc(Vec3::NEG_Y, upper);
    let r_fore = Quat::from_rotation_arc(Vec3::NEG_Y, r_upper.inverse() * fore);
    (r_upper, r_fore)
}

// ---------------------------------------------------------------------------
// Behemoth heavy tank (our own design): low angular hull on wide tracks, a
// wedge turret set back, and two long barrels side by side with muzzle brakes.

/// Where the two barrels end, in the tank's local space (forward is -Z).
pub const TANK_MUZZLES: [Vec3; 2] = [Vec3::new(-0.17, 1.02, -2.25), Vec3::new(0.17, 1.02, -2.25)];

/// Turret pivot height; the turret and barrels hang off a Gun joint here.
const TURRET_Y: f32 = 0.92;
/// Where the turret turns about, in the tank's local space.
pub const TURRET_PIVOT: Vec3 = Vec3::new(0.0, TURRET_Y, 0.15);

struct TankLook {
    hull: Handle<StandardMaterial>,
    dark: Handle<StandardMaterial>,
    track: Handle<StandardMaterial>,
    accent: Handle<StandardMaterial>,
    glow: Handle<StandardMaterial>,
}

fn tank_look(materials: &mut Assets<StandardMaterial>, accent: Color, wrecked: bool) -> TankLook {
    let m = |c: Color, metal: f32, rough: f32| StandardMaterial {
        base_color: c,
        metallic: metal,
        perceptual_roughness: rough,
        ..default()
    };
    if wrecked {
        let charred = materials.add(m(Color::srgb(0.13, 0.08, 0.07), 0.2, 1.0));
        let soot = materials.add(m(Color::srgb(0.05, 0.05, 0.05), 0.0, 1.0));
        let ember = materials.add(StandardMaterial {
            base_color: Color::srgb(0.3, 0.1, 0.02),
            emissive: LinearRgba::rgb(1.2, 0.35, 0.05),
            ..default()
        });
        let faded = materials.add(m(accent.mix(&Color::srgb(0.1, 0.08, 0.07), 0.75), 0.1, 1.0));
        return TankLook { hull: charred, dark: soot.clone(), track: soot, accent: faded, glow: ember };
    }
    TankLook {
        hull: materials.add(m(Color::srgb(0.48, 0.44, 0.24), 0.28, 0.55)),
        dark: materials.add(m(Color::srgb(0.13, 0.13, 0.13), 0.6, 0.5)),
        track: materials.add(m(Color::srgb(0.07, 0.07, 0.07), 0.3, 0.9)),
        accent: materials.add(m(accent, 0.3, 0.5)),
        glow: materials.add(StandardMaterial {
            base_color: Color::srgb(0.2, 0.9, 1.0),
            emissive: LinearRgba::rgb(0.3, 1.6, 2.0),
            ..default()
        }),
    }
}

/// Shared geometry for the live tank and its wreck.
fn tank_body(
    commands: &mut Commands,
    meshes: &mut Assets<Mesh>,
    look: &TankLook,
    root: Entity,
    owner: Option<Entity>,
    wrecked: bool,
) {
    let hull_low = meshes.add(Cuboid::new(1.25, 0.38, 2.5));
    let hull_top = meshes.add(Cuboid::new(1.15, 0.20, 1.9));
    let glacis = meshes.add(Cuboid::new(1.15, 0.08, 0.62));
    let rear = meshes.add(Cuboid::new(1.1, 0.30, 0.25));
    let skirt = meshes.add(Cuboid::new(0.06, 0.14, 2.3));
    let stripe = meshes.add(Cuboid::new(1.17, 0.05, 0.5));
    let turret_body = profile(meshes,8,&[(-0.17,0.68,0.646,0.),(-0.08,0.751,0.69,0.),(0.102,0.719,0.67,0.),(0.183,0.615,0.59,0.)]);
    let turret_cheek = meshes.add(Cuboid::new(0.1, 0.221, 0.51));
    let fender=meshes.add(Cuboid::new(0.36,0.072,0.39));
    let bore=meshes.add(Cuboid::new(0.101,0.084,0.011));
    let vent=meshes.add(Cuboid::new(0.158,0.069,0.019));
    let turret_bustle = meshes.add(Cuboid::new(0.8, 0.26, 0.45));
    let hatch = meshes.add(Cylinder::new(0.17, 0.08).mesh().resolution(10));
    let mantlet = meshes.add(Cuboid::new(0.6, 0.30, 0.22));
    let barrel = meshes.add(Cylinder::new(0.055, 1.45).mesh().resolution(10));
    let sleeve = meshes.add(Cylinder::new(0.08, 0.45).mesh().resolution(10));
    let brake = meshes.add(Cuboid::new(0.15, 0.12, 0.2));
    let smoke = meshes.add(Cylinder::new(0.04, 0.16).mesh().resolution(10));
    let sensor = meshes.add(Cuboid::new(0.12, 0.08, 0.06));
    let antenna = meshes.add(Cylinder::new(0.01, 0.8).mesh().resolution(10));

    let put = |commands: &mut Commands, parent: Entity, mesh: &Handle<Mesh>, mat: &Handle<StandardMaterial>, t: Transform| {
        piece(commands, parent, mesh, mat, t);
    };

    // Wrecks sit lower, slumped onto broken running gear.
    let sag = if wrecked { -0.08 } else { 0.0 };
    // Running gear: a track of separate links looped round a drive sprocket
    // at the front, an idler at the back and six road wheels, with return
    // rollers along the top; side skirts over the upper run.
    let gear = TrackGear::new(meshes);
    // The whole tank, tracks and all, on a chassis joint (live tanks) that
    // shoves back along the ground when the guns fire, the tracks rolling
    // with it; the hull rocks on its suspension above the wheels.
    let root = match owner {
        Some(o) => joint(commands, root, o, PartKind::Torso, Transform::IDENTITY),
        None => root,
    };
    let mut skirts = Vec::new();
    for (i, side) in [-1.0f32, 1.0].into_iter().enumerate() {
        let x = side * 0.72;
        // On the wreck, the left track has come off and lies beside the hull.
        let t = if wrecked && i == 0 {
            Transform::from_xyz(x - 0.55, 0.12, 0.35).with_rotation(Quat::from_rotation_z(1.35) * Quat::from_rotation_y(0.12))
        } else {
            Transform::from_xyz(x, sag, 0.0)
        };
        let run = commands.spawn((t, Visibility::default(), ChildOf(root))).id();
        track_run(commands, &gear, look, run, side, owner.filter(|_| !wrecked));
        if !(wrecked && i == 0) {
            skirts.push(Transform::from_xyz(x + side * 0.2, 0.5 + sag, -0.05));
        }
    }
    // The hull (and the turret on it) sits on the suspension: a joint of
    // its own on the live tank so it can rock when the guns fire.
    let root = match owner {
        Some(o) => joint(commands, root, o, PartKind::Rig, Transform::IDENTITY),
        None => root,
    };
    // Hull, with the side skirts bolted to it.
    for t in skirts {
        put(commands, root, &skirt, &look.hull, t);
    }
    for side in [-1.,1.] {
        if !wrecked {
            for end in [-1.,1.] {
                put(commands,root,&fender,&look.accent,Transform::from_xyz(side*0.72,0.688,end*1.074).with_rotation(Quat::from_rotation_x(end*0.22)));
            }
        }
    }
    put(commands, root, &hull_low, &look.hull, Transform::from_xyz(0.0, 0.5 + sag, 0.0));
    put(commands, root, &hull_top, &look.hull, Transform::from_xyz(0.0, 0.78 + sag, 0.2));
    put(commands, root, &glacis, &look.hull,
        // Sloping down to the nose (not tipped up).
        Transform::from_xyz(0.0, 0.72 + sag, -1.15).with_rotation(Quat::from_rotation_x(-0.45)));
    put(commands, root, &rear, &look.dark, Transform::from_xyz(0.0, 0.62 + sag, 1.3));
    put(commands, root, &stripe, &look.accent, Transform::from_xyz(0.0, 0.89 + sag, 0.95));

    // Turret: a Gun joint so it can kick back when firing. On the wreck it's
    // blown loose, sitting crooked off the ring.
    let turret_t = if wrecked {
        Transform::from_xyz(0.35, TURRET_Y + 0.02, 0.45)
            .with_rotation(Quat::from_rotation_y(0.8) * Quat::from_rotation_x(0.22) * Quat::from_rotation_z(-0.18))
    } else {
        Transform::from_xyz(0.0, TURRET_Y, 0.15)
    };
    let turret = match owner {
        Some(o) => joint(commands, root, o, PartKind::Gun, turret_t),
        None => commands.spawn((turret_t, Visibility::default(), ChildOf(root))).id(),
    };
    put(commands, turret, &turret_body, &look.hull, Transform::from_xyz(0.0, 0.17, 0.0));
    for side in [-1.0f32, 1.0] {
        put(commands, turret, &turret_cheek, &look.accent,
            Transform::from_xyz(side*0.657,0.145,0.01));
        // Smoke launchers, three a side.
        for k in 0..3 {
            put(commands, turret, &smoke, &look.dark,
                Transform::from_xyz(side * (0.59 - k as f32 * 0.047), 0.32, 0.245 + k as f32 * 0.101)
                    .with_rotation(Quat::from_rotation_x(-0.9) * Quat::from_rotation_z(side * -0.4)));
        }
    }
    put(commands, turret, &turret_bustle, &look.dark, Transform::from_xyz(0.0, 0.16, 0.75));
    put(commands, turret, &hatch, &look.dark, Transform::from_xyz(0.22, 0.37, 0.2));
    put(commands, turret, &sensor, &look.glow, Transform::from_xyz(-0.3, 0.37, -0.25));
    if !wrecked {
        put(commands, turret, &antenna, &look.dark, Transform::from_xyz(-0.35, 0.75, 0.75));
    }
    put(commands, turret, &mantlet, &look.dark, Transform::from_xyz(0.0, 0.12, -0.62));
    // Twin barrels: muzzles at TANK_MUZZLES when the turret sits at rest.
    let barrel_y = TANK_MUZZLES[0].y - TURRET_Y;
    for (i, m) in TANK_MUZZLES.iter().enumerate() {
        let len = 1.45;
        let tip = m.z - 0.15; // turret is offset +0.15 on z
        let mut t = Transform::from_xyz(m.x, barrel_y, tip + len / 2.0)
            .with_rotation(Quat::from_rotation_x(std::f32::consts::FRAC_PI_2));
        if wrecked && i == 1 {
            // One barrel snapped and drooping.
            t = Transform::from_xyz(m.x + 0.05, barrel_y - 0.25, tip + len / 2.0 + 0.25)
                .with_rotation(Quat::from_rotation_x(std::f32::consts::FRAC_PI_2 - 0.45) * Quat::from_rotation_z(0.15));
        }
        put(commands, turret, &barrel, &look.dark, t);
        put(commands, turret, &sleeve, &look.hull,
            Transform::from_xyz(m.x, barrel_y, -0.85).with_rotation(Quat::from_rotation_x(std::f32::consts::FRAC_PI_2)));
        if !(wrecked && i == 1) {
            put(commands,turret,&bore,&look.track,Transform::from_xyz(m.x,barrel_y,tip-0.021));
            for k in 0..3 {
                put(commands,turret,&vent,&look.track,Transform::from_xyz(m.x,barrel_y,tip+0.025+0.051*k as f32));
            }
            put(commands, turret, &brake, &look.dark, Transform::from_xyz(m.x, barrel_y, tip + 0.08));
        }
    }
}

/// Meshes for the tracks and wheels.
struct TrackGear {
    link: Handle<Mesh>,
    cleat: Handle<Mesh>,
    road_wheel: Handle<Mesh>,
    hub: Handle<Mesh>,
    sprocket: Handle<Mesh>,
    tooth: Handle<Mesh>,
    idler: Handle<Mesh>,
    roller: Handle<Mesh>,
    bolt: Handle<Mesh>,
}

impl TrackGear {
    fn new(meshes: &mut Assets<Mesh>) -> Self {
        Self {
            link: meshes.add(Cuboid::new(0.34, 0.045, TRACK_LINK - 0.025)),
            cleat: meshes.add(Cuboid::new(0.34, 0.03, 0.035)),
            road_wheel: meshes.add(Cylinder::new(0.17, 0.12).mesh().resolution(10)),
            hub: meshes.add(Cylinder::new(0.07, 0.14).mesh().resolution(10)),
            sprocket: meshes.add(Cylinder::new(0.15, 0.1).mesh().resolution(10)),
            tooth: meshes.add(Cuboid::new(0.06, 0.07, 0.05)),
            idler: meshes.add(Cylinder::new(0.15, 0.1).mesh().resolution(10)),
            roller: meshes.add(Cylinder::new(0.05, 0.1).mesh().resolution(10)),
            bolt: meshes.add(Cuboid::new(0.02, 0.025, 0.025)),
        }
    }
}

/// Spacing of the track links along the loop.
const TRACK_LINK: f32 = 0.12;

/// The loop a track runs round, side-on as (z, y): along the ground, up
/// round the idler at the back, along the top, down round the sprocket.
const TRACK_LOOP: [(f32, f32); 7] = [
    (-1.05, 0.025),
    (1.05, 0.025),
    (1.32, 0.17),
    (1.36, 0.3),
    (1.2, 0.42),
    (-1.24, 0.42),
    (-1.36, 0.25),
];

/// The loop's length, and the point `s` along it (wrapping): where it is
/// (z, y), which way the track runs there, and which way is outwards.
fn track_point(s: f32) -> (Vec2, Vec2, Vec2) {
    let pts: Vec<Vec2> = TRACK_LOOP.iter().map(|&(z, y)| Vec2::new(z, y)).collect();
    let middle = Vec2::new(0.0, 0.22);
    let per = track_perimeter();
    let mut s = s.rem_euclid(per);
    for k in 0..pts.len() {
        let (a, b) = (pts[k], pts[(k + 1) % pts.len()]);
        let len = a.distance(b);
        if s <= len || k == pts.len() - 1 {
            let dir = (b - a) / len;
            let mut out = Vec2::new(-dir.y, dir.x);
            if out.dot((a + b) / 2.0 - middle) < 0.0 {
                out = -out;
            }
            return (a + dir * s.min(len), dir, out);
        }
        s -= len;
    }
    (pts[0], Vec2::X, Vec2::NEG_Y)
}

fn track_perimeter() -> f32 {
    let n = TRACK_LOOP.len();
    (0..n)
        .map(|k| {
            let (a, b) = (TRACK_LOOP[k], TRACK_LOOP[(k + 1) % n]);
            Vec2::new(a.0 - b.0, a.1 - b.1).length()
        })
        .sum()
}

/// Where a track link sits at `s` along the loop (in the track's space).
fn link_transform(s: f32) -> Transform {
    let (p, dir, out) = track_point(s);
    let p = p + out * 0.022;
    Transform::from_xyz(0.0, p.y, p.x).with_rotation(Quat::from_rotation_x((-dir.y).atan2(dir.x)))
}

/// A link of a live tank's track: rolls round the loop as that side drives.
#[derive(Component)]
pub struct TrackLink {
    owner: Entity,
    side: f32,
    s0: f32,
}

/// A wheel (road wheel, sprocket, idler, roller) of a live tank: spins as
/// its side's track runs.
#[derive(Component)]
pub struct TrackWheel {
    owner: Entity,
    side: f32,
    radius: f32,
}

/// Track links laid round `TRACK_LOOP`, and the wheels inside, on `run`
/// (the middle of the track; `side` is which side of the tank). On a live
/// tank (`owner`) they're set up to move.
fn track_run(commands: &mut Commands, gear: &TrackGear, look: &TankLook, run: Entity, side: f32, owner: Option<Entity>) {
    let per = track_perimeter();
    let n = (per / TRACK_LINK).round() as usize;
    for k in 0..n {
        let s0 = k as f32 * per / n as f32;
        let link = commands
            .spawn((Mesh3d(gear.link.clone()), MeshMaterial3d(look.track.clone()), link_transform(s0), ChildOf(run)))
            .id();
        // A raised cleat across every other link (outwards is the link's -Y).
        if k % 2 == 0 {
            piece(commands, link, &gear.cleat, &look.dark, Transform::from_xyz(0.0, -0.03, 0.0));
        }
        if let Some(owner) = owner {
            commands.entity(link).insert(TrackLink { owner, side, s0 });
        }
    }
    let axle = Quat::from_rotation_z(std::f32::consts::FRAC_PI_2);
    // A wheel hub on its axle; bolts on the hub so you can see it turn.
    let wheel = |commands: &mut Commands, mesh: &Handle<Mesh>, mat: &Handle<StandardMaterial>, y: f32, z: f32, radius: f32, hub: bool| {
        let holder = commands.spawn((Transform::from_xyz(0.0, y, z), Visibility::default(), ChildOf(run))).id();
        piece(commands, holder, mesh, mat, Transform::from_rotation(axle));
        if hub {
            piece(commands, holder, &gear.hub, &look.hull, Transform::from_xyz(side * 0.01, 0.0, 0.0).with_rotation(axle));
            for b in 0..3 {
                let a = b as f32 / 3.0 * std::f32::consts::TAU;
                piece(commands, holder, &gear.bolt, &look.dark, Transform::from_xyz(side * 0.085, a.sin() * 0.04, a.cos() * 0.04));
            }
        }
        if let Some(owner) = owner {
            commands.entity(holder).insert(TrackWheel { owner, side, radius });
        }
        holder
    };
    for k in 0..6 {
        let z = -0.92 + k as f32 * 0.37;
        wheel(commands, &gear.road_wheel, &look.dark, 0.215, z, 0.19, true);
    }
    // Drive sprocket at the front, with teeth round it.
    let sprocket = wheel(commands, &gear.sprocket, &look.hull, 0.26, -1.22, 0.17, false);
    for k in 0..9 {
        let a = k as f32 / 9.0 * std::f32::consts::TAU;
        piece(
            commands,
            sprocket,
            &gear.tooth,
            &look.dark,
            Transform::from_xyz(0.0, a.sin() * 0.16, a.cos() * 0.16).with_rotation(Quat::from_rotation_x(-a)),
        );
    }
    wheel(commands, &gear.idler, &look.dark, 0.25, 1.22, 0.17, true);
    for z in [-0.6, 0.0, 0.6] {
        wheel(commands, &gear.roller, &look.dark, 0.375, z, 0.05, false);
    }
}

/// How far a tank gets shoved back by firing (tiles), `fired` game seconds
/// after the shot: a sharp shove, then it rolls back into place.
pub fn tank_kick(fired: f32) -> f32 {
    let s = fired / crate::speed::BASE_SPEED;
    if s < 1.2 { 0.09 * (-s * 3.5).exp() * (s * 40.0).min(1.0) } else { 0.0 }
}

/// Roll each live tank's tracks and spin its wheels by how far each side
/// has driven, plus the shove back when it fires (nothing moves while the
/// tank stands still).
fn animate_tracks(
    drives: Query<(&crate::units::Drive, Option<&Weapon>, Option<&crate::combat::Turret>)>,
    mut links: Query<(&TrackLink, &mut Transform), Without<TrackWheel>>,
    mut wheels: Query<(&TrackWheel, &mut Transform), Without<TrackLink>>,
) {
    let run_of = |owner: Entity, side: f32| {
        drives.get(owner).ok().map(|(d, w, tur)| {
            // Shoved back (+Z) runs the tracks backwards.
            let kick = w.map_or(0.0, |w| tank_kick(w.since_shot)) * tur.map_or(1.0, |t| t.yaw.cos());
            (if side < 0.0 { d.left } else { d.right }) - kick
        })
    };
    for (link, mut t) in &mut links {
        let Some(run) = run_of(link.owner, link.side) else { continue };
        let want = link_transform(link.s0 + run);
        if *t != want {
            *t = want;
        }
    }
    for (wheel, mut t) in &mut wheels {
        let Some(run) = run_of(wheel.owner, wheel.side) else { continue };
        // Rolling forward: the bottom of the wheel goes back (+Z).
        let want = Quat::from_rotation_x(-run / wheel.radius);
        if t.rotation != want {
            t.rotation = want;
        }
    }
}

/// Build the live Behemoth as children of `owner`.
pub fn build_tank(
    commands: &mut Commands,
    meshes: &mut Assets<Mesh>,
    materials: &mut Assets<StandardMaterial>,
    owner: Entity,
    accent: Color,
) {
    let look = tank_look(materials, accent, false);
    let root = commands.spawn((Transform::IDENTITY, Visibility::default(), ChildOf(owner))).id();
    tank_body(commands, meshes, &look, root, Some(owner), false);
}

/// A burnt-out Behemoth: blackened, turret blown askew, one barrel snapped,
/// a track thrown, embers still glowing. Returns the wreck entity (no
/// visibility rules attached; the caller adds those).
pub fn spawn_tank_wreck(
    commands: &mut Commands,
    meshes: &mut Assets<Mesh>,
    materials: &mut Assets<StandardMaterial>,
    pos: Vec3,
    yaw: f32,
    accent: Color,
) -> Entity {
    let look = tank_look(materials, accent, true);
    let root = commands
        .spawn((
            Transform::from_translation(pos).with_rotation(Quat::from_rotation_y(yaw) * Quat::from_rotation_z(0.05)),
            Visibility::default(),
            Name::new("Tank wreck"),
        ))
        .id();
    tank_body(commands, meshes, &look, root, None, true);
    root
}

#[cfg(test)]
mod tests {
    #[test]
    fn stretching_keeps_the_rifle_in_the_right_hand_and_that_hand_lower() {
        for hero in [false, true] {
            let gun = idle_target(IdleAction::Stretch, PartKind::Gun, Transform::default(), 0.5, 1.0, hero).unwrap();
            // The pistol grip is right where the right hand goes...
            assert!((gun.transform_point(grips(hero).0) - STRETCH_RIGHT).length() < 1e-4);
            // ...the muzzle points up, and the free hand reaches higher.
            assert!((gun.rotation * Vec3::NEG_Z).y > 0.9);
            assert!(STRETCH_LEFT.y > STRETCH_RIGHT.y + 0.2);
            // The right hand is in reach with the elbow bent; the left arm goes straight up.
            let len = if hero { HERO_ARM } else { ARM };
            let w = if hero { 0.36 } else { 0.32 } / 2.0 + 0.02;
            assert!((STRETCH_RIGHT - Vec3::new(w, 0.27, 0.0)).length() < 2.0 * len * 0.8);
            assert!((STRETCH_LEFT - Vec3::new(-w, 0.27, 0.0)).length() > 2.0 * len);
            // Arms are worked out from the hands, each on its own side.
            let (up, _) = arm_ik(Vec3::new(-w, 0.27, 0.0), STRETCH_LEFT, len, -1.0);
            assert!((up * Vec3::NEG_Y).y > 0.9);
        }
    }

    use super::*;

    /// Where the hand ends up for a given pair of joint rotations.
    fn hand_of(shoulder: Vec3, upper: Quat, lower: Quat, len: f32) -> Vec3 {
        shoulder + upper * (Vec3::NEG_Y * len) + upper * lower * (Vec3::NEG_Y * len)
    }

    #[test]
    fn tracks_loop_round_and_lie_flat_on_the_ground() {
        let per = track_perimeter();
        assert!(per > 5.0 && per < 7.0, "{per}");
        // Wraps round seamlessly.
        assert!(link_transform(0.3).translation.distance(link_transform(0.3 + per).translation) < 1e-4);
        // The bottom run is on the ground, running backwards (+Z).
        let (p, dir, out) = track_point(0.5);
        assert!(p.y < 0.05 && dir.x > 0.99 && out.y < -0.99);
        // The shove back from a shot fades away.
        assert!(tank_kick(0.1) > 0.05 && tank_kick(1.3 * crate::speed::BASE_SPEED) == 0.0);
    }

    #[test]
    fn hands_reach_the_rifle_in_the_basic_hold() {
        let gun = Transform::from_translation(POCKET).with_rotation(Quat::from_rotation_y(BLADE));
        for hero in [false, true] {
            let (grip, fore, mag) = grips(hero);
            let len = if hero { HERO_ARM } else { ARM };
            let chest_w = if hero { 0.36 } else { 0.32 };
            for (side, hand) in [(1.0, grip), (-1.0, fore), (-1.0, mag)] {
                let shoulder = Vec3::new(side * (chest_w / 2.0 + 0.02), 0.27, 0.0);
                let target = gun.transform_point(hand);
                let (u, l) = arm_ik(shoulder, target, len, side);
                let got = hand_of(shoulder, u, l, len);
                assert!(got.distance(target) < 0.01, "hero {hero} side {side}: hand at {got}, grip at {target}");
                // Elbow out to its own side, and below the shoulder.
                let elbow = shoulder + u * (Vec3::NEG_Y * len);
                assert!(elbow.y < shoulder.y, "elbow up");
            }
        }
    }
}



