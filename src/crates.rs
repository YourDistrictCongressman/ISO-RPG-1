//! Supply crates, Red Alert style.
//!
//! One crate drops somewhere random when the mission loads, and another every
//! so often (up to a cap lying around), both set in Settings.
//! Walk any of your units over one to open it. Possible rewards:
//! reinforcements, grenades, a full heal for all your units, a look at the
//! map around the crate, or credits. How often each turns up (or whether it
//! does at all) is set in Settings, "Crate rewards": each gets a weight from
//! 0 (off) to 4 (common). By default reinforcements are the most common and
//! credits are off (no buildings yet, nothing to spend them on).

use bevy::prelude::*;

use crate::fog::{Dormant, Fog};
use crate::map::{Ground, MapData};
use crate::selection::PLAYER_FACTION;
use crate::state::{AppState, CrateReward, Settings, SetupSet, in_game, not_paused};
use crate::units::{Faction, Health, Unit, UnitKind, spawn_unit};
use crate::util::GameRng;

pub struct CratesPlugin;

impl Plugin for CratesPlugin {
    fn build(&self, app: &mut App) {
        app.init_resource::<Credits>()
            .init_resource::<CratesOpened>()
            .init_resource::<ToastRequest>()
            .init_resource::<CrateTimer>()
            .add_systems(OnEnter(AppState::InGame), reset_crates.in_set(SetupSet::Resources))
            .add_systems(OnEnter(AppState::InGame), spawn_toast.in_set(SetupSet::Spawn))
            .add_systems(OnEnter(AppState::InGame), spawn_first_crate.in_set(SetupSet::Spawn).run_if(crate::state::in_mission))
            .add_systems(
                Update,
                (crate_timer.run_if(crate::state::in_mission), pick_up_crates, animate_crates, show_crates)
                    .chain()
                    .run_if(in_state(AppState::InGame))
                    .run_if(not_paused),
            )
            .add_systems(Update, (show_toast_requests, fade_toast).chain().run_if(in_state(AppState::InGame)));
    }
}

/// How far a recon crate reveals the map, in tiles (was 20).
/// Units this close to a promotion crate when it's opened are promoted.
const PROMOTION_RADIUS: f32 = 3.0;
const RECON_RADIUS: f32 = 40.0;
/// How close (in tiles) a unit must come to open a crate.
const PICKUP_RADIUS: f32 = 0.75;

/// Money for buildings and units (spent on nothing yet).
#[derive(Resource, Default)]
pub struct Credits(pub u32);

/// Game seconds since the last drop. (Counting up, so a shorter interval
/// picked in Settings mid-mission applies at once.)
#[derive(Resource, Default)]
struct CrateTimer(f32);

#[derive(Component)]
pub struct Crate {
    ground: f32,
    phase: f32,
}

/// Ask for a message at the top of the screen (shown for a few seconds).
#[derive(Resource, Default)]
pub struct ToastRequest(pub Option<String>);

fn show_toast_requests(mut request: ResMut<ToastRequest>, mut toast: Single<(&mut Text, &mut TextColor, &mut Toast)>) {
    if let Some(message) = request.0.take() {
        let (text, color, t) = &mut *toast;
        text.0 = message;
        color.0 = color.0.with_alpha(1.0);
        t.left = 3.5;
    }
}

/// The message shown at the top of the screen when a crate opens.
#[derive(Component)]
struct Toast {
    left: f32,
}

fn reset_crates(mut credits: ResMut<Credits>, mut timer: ResMut<CrateTimer>, mut opened: ResMut<CratesOpened>) {
    credits.0 = 0;
    timer.0 = 0.0;
    opened.0 = 0;
}

fn spawn_first_crate(
    mut commands: Commands,
    mut meshes: ResMut<Assets<Mesh>>,
    mut materials: ResMut<Assets<StandardMaterial>>,
    map: Res<MapData>,
    mut rng: ResMut<GameRng>,
) {
    if let Some(p) = random_crate_spot(&map, &mut rng) {
        spawn_crate(&mut commands, &mut meshes, &mut materials, p);
    }
}

/// A random open tile: walkable, not on a ramp, with open ground all round.
pub fn random_crate_spot(map: &MapData, rng: &mut GameRng) -> Option<Vec3> {
    let n = map.size as i32;
    for _ in 0..200 {
        let t = IVec2::new(rng.0.range(2.0, n as f32 - 2.0) as i32, rng.0.range(2.0, n as f32 - 2.0) as i32);
        if map.ground[map.idx(t)] == Ground::Ramp {
            continue;
        }
        let h = map.tile_height(t);
        let open = (-1..=1).all(|dz| {
            (-1..=1).all(|dx| {
                let nt = t + IVec2::new(dx, dz);
                map.walkable(nt) && (map.tile_height(nt) - h).abs() < 0.01
            })
        });
        if open {
            return Some(map.tile_center(t));
        }
    }
    None
}

pub fn spawn_crate(commands: &mut Commands, meshes: &mut Assets<Mesh>, materials: &mut Assets<StandardMaterial>, p: Vec3) -> Entity {
    let wood = materials.add(StandardMaterial {
        base_color: Color::srgb(0.55, 0.38, 0.18),
        perceptual_roughness: 0.9,
        ..default()
    });
    let metal = materials.add(StandardMaterial {
        base_color: Color::srgb(0.25, 0.25, 0.27),
        metallic: 0.8,
        perceptual_roughness: 0.4,
        ..default()
    });
    let glow = materials.add(StandardMaterial {
        base_color: Color::srgba(1.0, 0.85, 0.3, 0.35),
        emissive: LinearRgba::rgb(1.5, 1.1, 0.3),
        alpha_mode: AlphaMode::Blend,
        unlit: true,
        ..default()
    });
    let box_mesh = meshes.add(Cuboid::new(0.5, 0.5, 0.5));
    let band = meshes.add(Cuboid::new(0.52, 0.07, 0.52));
    let strap = meshes.add(Cuboid::new(0.07, 0.52, 0.52));
    let ring = meshes.add(Torus::new(0.45, 0.55));
    let root = commands
        .spawn((
            Transform::from_translation(p),
            Visibility::Hidden,
            Crate {
                ground: p.y,
                phase: p.x * 0.37,
            },
            Name::new("Crate"),
            in_game(),
        ))
        .id();
    // The box itself bobs and turns; the glow ring stays on the ground.
    let body = commands.spawn((Transform::from_xyz(0.0, 0.4, 0.0), Visibility::default(), CrateBody, ChildOf(root))).id();
    commands.spawn((Mesh3d(box_mesh), MeshMaterial3d(wood), Transform::IDENTITY, ChildOf(body)));
    for y in [-0.17, 0.17] {
        commands.spawn((Mesh3d(band.clone()), MeshMaterial3d(metal.clone()), Transform::from_xyz(0.0, y, 0.0), ChildOf(body)));
    }
    commands.spawn((Mesh3d(strap), MeshMaterial3d(metal), Transform::IDENTITY, ChildOf(body)));
    commands.spawn((Mesh3d(ring), MeshMaterial3d(glow), Transform::from_xyz(0.0, 0.03, 0.0), ChildOf(root)));
    root
}

#[derive(Component)]
struct CrateBody;

/// A crate whose contents are fixed (the tutorial's), instead of a roll.
#[derive(Component)]
pub struct CrateContents(pub CrateReward);

/// Crates opened (the tutorial counts them).
#[derive(Resource, Default)]
pub struct CratesOpened(pub u32);

fn crate_timer(
    mut commands: Commands,
    time: Res<Time>,
    mut timer: ResMut<CrateTimer>,
    mut meshes: ResMut<Assets<Mesh>>,
    mut materials: ResMut<Assets<StandardMaterial>>,
    map: Res<MapData>,
    mut rng: ResMut<GameRng>,
    crates: Query<(), With<Crate>>,
    settings: Res<crate::state::Settings>,
) {
    // The setting is in real seconds at 1x; the game clock runs at BASE_SPEED.
    let interval = settings.crate_interval as f32 * crate::speed::BASE_SPEED;
    timer.0 += time.delta_secs();
    if timer.0 < interval {
        return;
    }
    timer.0 = 0.0;
    if crates.iter().count() >= settings.max_crates as usize {
        return;
    }
    if let Some(p) = random_crate_spot(&map, &mut rng) {
        spawn_crate(&mut commands, &mut meshes, &mut materials, p);
        info!("A crate dropped at {:.0}, {:.0}", p.x, p.z);
    }
}

#[allow(clippy::too_many_arguments)]
fn pick_up_crates(
    mut commands: Commands,
    mut meshes: ResMut<Assets<Mesh>>,
    mut materials: ResMut<Assets<StandardMaterial>>,
    map: Res<MapData>,
    mut fog: ResMut<Fog>,
    mut rng: ResMut<GameRng>,
    mut credits: ResMut<Credits>,
    mut pouch: ResMut<crate::grenade::GrenadePouch>,
    crates: Query<(Entity, &Transform, Option<&CrateContents>), With<Crate>>,
    mut opened_count: ResMut<CratesOpened>,
    mut units: Query<
        (Entity, &Unit, &Faction, &Transform, &mut Health, Option<&mut crate::veterancy::Veterancy>, Option<&Children>),
        (With<Unit>, Without<Dormant>, Without<Crate>),
    >,
    badges: Query<(), With<crate::veterancy::Badge>>,
    mut toast: Single<(&mut Text, &mut TextColor, &mut Toast)>,
    settings: Res<Settings>,
) {
    for (ce, ct, fixed) in &crates {
        let p = ct.translation;
        let opened = units.iter().any(|(_, _, f, t, ..)| {
            *f == PLAYER_FACTION && Vec2::new(t.translation.x - p.x, t.translation.z - p.z).length() < PICKUP_RADIUS
        });
        if !opened {
            continue;
        }
        commands.entity(ce).despawn();
        let roll = rng.0.f32();
        // Weighted by the settings. Nothing that would be wasted: no
        // grenades for a full pouch, no medkit when nobody's hurt, no
        // promotion when everyone close enough to get one is already elite.
        let pouch_full = pouch.0 >= crate::grenade::MAX_GRENADES;
        let mut anyone_hurt = false;
        let mut anyone_promotable = false;
        for (_, _, f, t, hp, vet, _) in &units {
            if *f != PLAYER_FACTION {
                continue;
            }
            anyone_hurt |= hp.current < hp.max;
            let close = Vec2::new(t.translation.x - p.x, t.translation.z - p.z).length() < PROMOTION_RADIUS;
            anyone_promotable |= close && vet.is_some_and(|v| crate::veterancy::can_promote(&v));
        }
        let skip = wasted_rewards(pouch_full, anyone_hurt, anyone_promotable);
        let reward = fixed.map(|f| f.0).or_else(|| settings.crate_weights.pick(roll, &skip));
        opened_count.0 += 1;
        let message = if reward.is_none() {
            "Crate: empty".to_string()
        } else if reward == Some(CrateReward::Credits) {
            let amount = [500, 1000, 1000, 2000][(rng.0.f32() * 4.0) as usize % 4];
            credits.0 += amount;
            format!("Crate: +{amount} credits")
        } else if reward == Some(CrateReward::Grenades) {
            let before = pouch.0;
            pouch.0 = (pouch.0 + 2).min(crate::grenade::MAX_GRENADES);
            format!("Crate: +{} grenades ({}/{})", pouch.0 - before, pouch.0, crate::grenade::MAX_GRENADES)
        } else if reward == Some(CrateReward::Reinforcements) {
            let count = if rng.0.chance(0.5) { 2 } else { 3 };
            let rolls: Vec<f32> = (0..2 + count).map(|_| rng.0.f32()).collect();
            let squad = reinforcement_squad(count, &rolls);
            let n = squad.len();
            for (k, kind) in squad.iter().enumerate() {
                let a = k as f32 * std::f32::consts::TAU / n as f32;
                let spread = if n == 1 { 0.0 } else if squad.contains(&UnitKind::Tank) { 1.5 } else { 0.5 };
                let q = map.clamp(p + Vec3::new(a.cos(), 0.0, a.sin()) * spread);
                spawn_unit(&mut commands, &mut meshes, &mut materials, &map, *kind, PLAYER_FACTION, q.x, q.z);
            }
            format!("Crate: {} join you!", describe_squad(&squad))
        } else if reward == Some(CrateReward::Heal) {
            for (_, _, f, _, mut hp, ..) in &mut units {
                if *f == PLAYER_FACTION {
                    hp.current = hp.max;
                }
            }
            "Crate: medkit! All units healed".to_string()
        } else if reward == Some(CrateReward::Promotion) {
            // Whoever opened it and the soldiers right round them.
            let mut promoted = 0;
            for (e, unit, f, t, _, vet, children) in &mut units {
                let close = Vec2::new(t.translation.x - p.x, t.translation.z - p.z).length() < PROMOTION_RADIUS;
                let (true, true, Some(mut vet)) = (*f == PLAYER_FACTION, close, vet) else { continue };
                let Some(rank) = crate::veterancy::promote(&mut vet) else { continue };
                for c in children.into_iter().flat_map(|c| c.iter()) {
                    if badges.contains(c) {
                        commands.entity(c).despawn();
                    }
                }
                crate::veterancy::spawn_badge(&mut commands, &mut meshes, &mut materials, e, unit.kind, rank);
                promoted += 1;
            }
            match promoted {
                0 => "Crate: promotion! (Everyone here is already elite)".to_string(),
                1 => "Crate: field promotion! 1 unit promoted".to_string(),
                n => format!("Crate: field promotion! {n} units promoted"),
            }
        } else {
            fog.reveal_circle(p, RECON_RADIUS, false);
            "Crate: recon map! The area around you is revealed".to_string()
        };
        info!("{message}");
        let (text, color, t) = &mut *toast;
        text.0 = message;
        color.0 = color.0.with_alpha(1.0);
        t.left = 3.5;
    }
}

fn animate_crates(
    time: Res<Time>,
    crates: Query<(&Crate, &Children)>,
    mut bodies: Query<&mut Transform, With<CrateBody>>,
) {
    let t = time.elapsed_secs();
    for (c, children) in &crates {
        let _ = c.ground;
        for child in children.iter() {
            if let Ok(mut tf) = bodies.get_mut(child) {
                tf.translation.y = 0.4 + (t * 2.0 + c.phase).sin() * 0.06;
                tf.rotation = Quat::from_rotation_y(t * 0.8 + c.phase);
            }
        }
    }
}

/// Crates show up once their spot has been explored.
fn show_crates(fog: Res<Fog>, mut crates: Query<(&Transform, &mut Visibility), With<Crate>>) {
    for (t, mut vis) in &mut crates {
        let want = if fog.is_explored(t.translation) {
            Visibility::Inherited
        } else {
            Visibility::Hidden
        };
        if *vis != want {
            *vis = want;
        }
    }
}

fn spawn_toast(mut commands: Commands) {
    commands.spawn((
        Text::new(""),
        TextFont {
            font_size: 24.0,
            ..default()
        },
        TextColor(Color::srgba(1.0, 0.85, 0.3, 0.0)),
        TextLayout::new_with_justify(Justify::Center),
        Node {
            position_type: PositionType::Absolute,
            width: Val::Percent(100.0),
            top: Val::Percent(18.0),
            justify_content: JustifyContent::Center,
            ..default()
        },
        Toast { left: 0.0 },
        in_game(),
    ));
}

fn fade_toast(time: Res<Time<Real>>, mut toast: Single<(&mut TextColor, &mut Toast)>) {
    let (color, t) = &mut *toast;
    if t.left <= 0.0 {
        return;
    }
    t.left -= time.delta_secs();
    color.0 = color.0.with_alpha(t.left.clamp(0.0, 1.0));
}

/// Who a reinforcements crate brings: `count` riflemen, except that 1 in 10
/// times it's a Behemoth instead; otherwise 1 in 4 times two of the
/// riflemen come as a single machine gunner, and each rifleman left has a
/// 1 in 4 chance of being a medic. `rolls` are random numbers in 0..1
/// (at least `count + 2` of them).
/// Rewards a crate mustn't give right now because they'd do nothing.
fn wasted_rewards(pouch_full: bool, anyone_hurt: bool, anyone_promotable: bool) -> Vec<CrateReward> {
    let mut skip = Vec::new();
    if pouch_full {
        skip.push(CrateReward::Grenades);
    }
    if !anyone_hurt {
        skip.push(CrateReward::Heal);
    }
    if !anyone_promotable {
        skip.push(CrateReward::Promotion);
    }
    skip
}

pub fn reinforcement_squad(count: usize, rolls: &[f32]) -> Vec<UnitKind> {
    if rolls[0] < 0.1 {
        return vec![UnitKind::Tank];
    }
    let mut squad = Vec::new();
    let mut riflemen = count;
    if riflemen >= 2 && rolls[1] < 0.25 {
        squad.push(UnitKind::Gunner);
        riflemen -= 2;
    }
    for k in 0..riflemen {
        squad.push(if rolls[2 + k] < 0.25 { UnitKind::Medic } else { UnitKind::Infantry });
    }
    squad
}

/// "a rifleman and a machine gunner", "3 riflemen", "a Behemoth tank"...
fn describe_squad(squad: &[UnitKind]) -> String {
    let mut parts = Vec::new();
    for (kind, one, many) in [
        (UnitKind::Tank, "a Behemoth tank", "Behemoth tanks"),
        (UnitKind::Gunner, "a machine gunner", "machine gunners"),
        (UnitKind::Infantry, "a rifleman", "riflemen"),
        (UnitKind::Medic, "a field medic", "field medics"),
    ] {
        match squad.iter().filter(|k| **k == kind).count() {
            0 => {}
            1 => parts.push(one.to_string()),
            n => parts.push(format!("{n} {many}")),
        }
    }
    match parts.len() {
        0 => "nobody".into(),
        1 => parts.remove(0),
        _ => {
            let last = parts.pop().unwrap();
            format!("{} and {last}", parts.join(", "))
        }
    }
}

#[cfg(test)]
mod tests {
    use super::*;

    #[test]
    fn crates_never_give_a_wasted_reward() {
        let weights = crate::state::Settings::default().crate_weights;
        let skip = wasted_rewards(true, false, false);
        for k in 0..200 {
            let r = weights.pick(k as f32 / 200.0, &skip);
            assert!(!matches!(r, Some(CrateReward::Heal | CrateReward::Promotion | CrateReward::Grenades)), "{r:?}");
        }
        assert!(wasted_rewards(false, true, true).is_empty());
    }

    #[test]
    fn crate_reinforcements_vary() {
        assert_eq!(reinforcement_squad(3, &[0.05, 0.9, 0.9, 0.9, 0.9]), vec![UnitKind::Tank]);
        assert_eq!(reinforcement_squad(3, &[0.5, 0.1, 0.9, 0.9, 0.9]), vec![UnitKind::Gunner, UnitKind::Infantry]);
        assert_eq!(reinforcement_squad(2, &[0.5, 0.9, 0.1, 0.9]), vec![UnitKind::Medic, UnitKind::Infantry]);
        assert_eq!(describe_squad(&[UnitKind::Gunner, UnitKind::Infantry]), "a machine gunner and a rifleman");
        assert_eq!(describe_squad(&[UnitKind::Infantry; 3]), "3 riflemen");
    }
    use crate::level::generate_level1;
    use crate::map::MAP_SIZE;

    #[test]
    fn crates_land_on_open_ground() {
        let (map, _) = generate_level1(MAP_SIZE, 1987);
        let mut rng = GameRng::default();
        for _ in 0..50 {
            let p = random_crate_spot(&map, &mut rng).expect("no spot for a crate");
            assert!(map.walkable(map.tile_of(p)));
        }
    }
}
