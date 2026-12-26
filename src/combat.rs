//! Shooting: weapons, real projectiles that fly and can be dodged, hits and deaths.
//!
//! Shots are aimed at where the target is *now*, with no lead, and fly at
//! `PROJECTILE_SPEED`. Up close that is near enough instant, but a fast unit
//! at long range that keeps moving sideways will see the tracer miss.
//!
//! Player units fire on their own at any enemy they can see in range, while
//! moving or standing still. Enemy targeting is decided by the AI (enemy.rs).

use bevy::prelude::*;

use crate::audio::{Sfx, play_boom, play_cannon, play_death, play_grunt, play_pew, play_reload};
use crate::minimap::Engagements;
use crate::enemy::EnemyAi;
use crate::fog::{Dormant, Fog};
use crate::level::LevelOutcome;
use crate::map::MapData;
use crate::models::{Corpse, Dying, HeroFell, MUZZLE_LOCAL, TANK_MUZZLES};
use crate::selection::PLAYER_FACTION;
use crate::state::{AppState, in_game, not_paused};
use crate::units::{Faction, Health, Motion, Path, Selected, SelectionRing, Unit, UnitKind, unit_scale};
use crate::util::GameRng;

pub struct CombatPlugin;

impl Plugin for CombatPlugin {
    fn build(&self, app: &mut App) {
        app.init_resource::<CombatAssets>()
            .init_resource::<KillCount>()
            .init_resource::<Commotion>()
            .add_systems(OnEnter(AppState::InGame), |mut k: ResMut<KillCount>| k.0 = 0)
            .add_systems(
            Update,
            (
                tick_startled,
                player_targeting,
                enemy_vehicle_targeting,
                fire_weapons,
                move_projectiles,
                kill_units,
                fade_sparks,
                fade_flashes,
                show_projectiles_in_vision,
            )
                .chain()
                .after(crate::enemy::EnemySet)
                .run_if(in_state(AppState::InGame))
                .run_if(not_paused),
        );
    }
}

/// Tiles per second. Fast enough to look like a tracer round, slow enough that
/// a hero running across a long shot can get out of the way.
/// (16, then 32, now 64: quick like a real round, but still not instant.)
pub const PROJECTILE_SPEED: f32 = 64.0;
/// High ground: a shooter above its target reaches this many extra tiles
/// for each tile of height it has over it, up to `HIGH_GROUND_MAX` (from the
/// plateau top, 5 tiles up, that's +4). Shooting uphill gets nothing extra.
pub const HIGH_GROUND_PER_TILE: f32 = 0.8;
pub const HIGH_GROUND_MAX: f32 = 4.0;

/// Weapon (or sight) range against a target, with the high-ground bonus.
pub fn effective_range(range: f32, shooter_y: f32, target_y: f32) -> f32 {
    range + ((shooter_y - target_y).max(0.0) * HIGH_GROUND_PER_TILE).min(HIGH_GROUND_MAX)
}

/// Shooters lean out round cover this close to them: it doesn't block
/// their own shots.
pub const LEAN_OUT: f32 = 1.3;
/// How close a shot must pass a tree (or wreck) tile's centre to be stopped.
pub const COVER_RADIUS: f32 = 0.42;
/// Obstacles stop shots below this height above their ground.
const COVER_HEIGHT: f32 = 4.0;

/// What a straight shot from `from` to `to` would run into.
#[derive(Clone, Copy, PartialEq, Debug)]
pub enum Line {
    Clear,
    /// A tree or wreck on this tile is in the way (cover).
    Cover(IVec2),
    /// The ground or a cliff is in the way.
    Terrain,
}

/// Shots fired down off a ledge clear the ledge itself: ground at or above
/// this height doesn't stop them.
pub fn clears_ground_from(shooter_y: f32, target_y: f32) -> f32 {
    if shooter_y - target_y > 1.0 { shooter_y - 0.25 } else { f32::INFINITY }
}

/// The first obstacle along a->b (a 3D segment), and how far along it is
/// (flat distance from `a`). `origin` is where the shot started: obstacles
/// within `LEAN_OUT` of it are ignored.
pub fn first_obstacle(map: &MapData, a: Vec3, b: Vec3, origin: Vec3, clears: f32) -> Option<(Line, f32)> {
    first_obstacle_skipping(map, a, b, origin, clears, None)
}

/// Like `first_obstacle`, but cover tiles within `skip`'s radius of its
/// point don't count (a shot that gets past the target's cover).
pub fn first_obstacle_skipping(
    map: &MapData,
    a: Vec3,
    b: Vec3,
    origin: Vec3,
    clears: f32,
    skip: Option<(Vec3, f32)>,
) -> Option<(Line, f32)> {
    let len = flat_dist(a, b);
    let steps = (len / 0.15).ceil().max(1.0) as usize;
    for i in 1..=steps {
        let k = i as f32 / steps as f32;
        let p = a.lerp(b, k);
        let tile = map.tile_of(p);
        if !map.in_bounds(tile) {
            return None;
        }
        let ground = map.tile_height(tile);
        if p.y < ground && ground < clears {
            return Some((Line::Terrain, len * k));
        }
        let i = map.idx(tile);
        if map.blocked[i] && p.y - ground < COVER_HEIGHT && flat_dist(p, origin) > LEAN_OUT {
            let c = Vec3::new(tile.x as f32 + 0.5, 0.0, tile.y as f32 + 0.5);
            let skipped = skip.is_some_and(|(q, r)| flat_dist(c, q) <= r);
            if flat_dist(p, c) < COVER_RADIUS && !skipped {
                return Some((Line::Cover(tile), len * k));
            }
        }
    }
    None
}

/// Is a soldier at `target` (ground position) out of a rifle's reach from
/// `shooter`, behind something solid that isn't its own cover? Its own
/// cover is anything within `LINE_COVER_NEAR` of it: shots can get past
/// that (at the cover hit chance). Anything further out, a rock or tree or
/// wall between the two, stops every bullet, so there's no point shooting.
/// (Whatever's right by the shooter doesn't count: it leans out past it.)
pub fn hidden_behind(map: &MapData, shooter: Vec3, target: Vec3) -> bool {
    let up = Vec3::Y * crate::units::UNIT_CENTER_HEIGHT;
    matches!(line_of_fire(map, shooter + up, target + up), Line::Cover(t) if flat_dist(map.tile_center(t), target) >= LINE_COVER_NEAR)
}

/// Line of fire between two body centres.
pub fn line_of_fire(map: &MapData, from: Vec3, to: Vec3) -> Line {
    // Stop just short of the target: its own tile doesn't count.
    let end = from.lerp(to, 1.0 - (0.3 / flat_dist(from, to).max(0.3)));
    first_obstacle(map, from, end, from, clears_ground_from(from.y, to.y)).map_or(Line::Clear, |(l, _)| l)
}

/// Random aim error, in radians either way.
const AIM_SPREAD: f32 = 0.025;

#[derive(Component)]
pub struct Weapon {
    pub interval: f32,
    pub range: f32,
    pub damage: f32,
    /// Seconds since the last shot.
    pub since_shot: f32,
    pub target: Option<Entity>,
    /// Magazine size (None: never reloads), rounds left in it, and the
    /// seconds of reloading still to go.
    pub magazine: Option<u32>,
    pub rounds: u32,
    pub reloading: f32,
    /// How long a full reload takes (game seconds).
    pub reload_time: f32,
}


impl Weapon {
    /// Swapping magazines (and how far through, 0..1).
    pub fn reload_progress(&self) -> Option<f32> {
        (self.reloading > 0.0).then(|| 1.0 - self.reloading / self.reload_time)
    }
}

impl Weapon {
    pub fn new(kind: UnitKind) -> Self {
        Self {
            interval: kind.fire_interval(),
            range: kind.range(),
            damage: kind.damage(),
            since_shot: kind.fire_interval(),
            target: None,
            magazine: kind.magazine(),
            rounds: kind.magazine().unwrap_or(0),
            reloading: 0.0,
            reload_time: kind.reload_time(),
        }
    }
}

#[derive(Component)]
pub struct Projectile {
    velocity: Vec3,
    faction: Faction,
    damage: f32,
    shooter: Entity,
    /// Seconds left before it falls short and vanishes.
    life: f32,
    /// Aimed at a tree (Ctrl + click): which, and the point it hits.
    tree: Option<(Entity, Vec3)>,
    /// Shots fired down from high ground fly clear of the ledge they were
    /// fired from: ground this high or higher doesn't stop them.
    clears_ground_from: f32,
    /// Where it was fired from (cover right by the shooter doesn't block).
    origin: Vec3,
    /// Cover near this point (radius) doesn't stop it: a hit that found a
    /// gap round the target's tree, or a tank shell, which trees don't stop.
    pass_cover_near: Option<(Vec3, f32)>,
    /// A tank shell: bursts where it lands, nicking anyone close by.
    shell: bool,
    /// Flies over this unit (the tank a soldier it hit was crouched behind).
    skip_unit: Option<Entity>,
}

/// Hits from the side or behind do this much more damage...
pub const FLANK_BONUS: f32 = 1.25;
/// ...meaning from outside this half-angle of where the target faces (45°).
const FRONT_ARC: f32 = std::f32::consts::FRAC_PI_4;

/// Did a shot travelling along `velocity` hit this unit side-on or from behind?
pub fn flank_hit(target: &Transform, velocity: Vec3) -> bool {
    let facing = Vec3::new(target.forward().x, 0.0, target.forward().z).normalize_or_zero();
    let incoming = Vec3::new(-velocity.x, 0.0, -velocity.z).normalize_or_zero();
    if facing == Vec3::ZERO || incoming == Vec3::ZERO {
        return false;
    }
    facing.dot(incoming) < FRONT_ARC.cos()
}

/// A shell's burst hurts anyone (either side) this close to where it lands,
/// apart from whoever it hit directly...
pub const SHELL_SPLASH_RADIUS: f32 = 1.0;
/// ...by this much.
pub const SHELL_SPLASH_DAMAGE: f32 = 1.0;

/// Chance a shot is on target (see `fire_weapons`). Behind cover about half
/// get through; lying prone in the open, a bit more than half.
pub const HIT_EXPOSED: f32 = 0.9;
pub const HIT_IN_COVER: f32 = 0.5;
/// Behind sandbags (built for it): better than a tree.
pub const HIT_SANDBAG: f32 = 0.3;
/// Something solid on the line of fire only counts as the target's cover
/// within this many tiles of it.
const LINE_COVER_NEAR: f32 = 2.0;
/// Cover is full strength against fire within this angle of straight on
/// through it, fading to nothing at `COVER_EDGE` (fire from the side or
/// behind gets the open-ground chance).
const COVER_FULL: f32 = 25.0 * std::f32::consts::PI / 180.0;
const COVER_EDGE: f32 = 80.0 * std::f32::consts::PI / 180.0;

/// How well cover protects a target at `target` from a shot from `shooter`:
/// 1 when the cover (at `cover`, or facing `normal` for sandbags) is
/// squarely in the way, falling off with the angle, 0 side-on or behind.
pub fn cover_facing(target: Vec3, cover: Vec3, normal: Option<Vec3>, shooter: Vec3) -> f32 {
    let flat = |v: Vec3| Vec3::new(v.x, 0.0, v.z).normalize_or_zero();
    let n = normal.map_or_else(|| flat(cover - target), flat);
    let c = n.dot(flat(shooter - target));
    ((c - COVER_EDGE.cos()) / (COVER_FULL.cos() - COVER_EDGE.cos())).clamp(0.0, 1.0)
}
pub const HIT_PRONE: f32 = 0.6;
pub const HIT_VEHICLE: f32 = 0.95;
/// Tank shells against a prone soldier.
pub const SHELL_HIT_PRONE: f32 = 0.7;

/// A tank's turret: its yaw relative to the hull (radians). It turns on its
/// own to track the target while the hull drives wherever it's going.
#[derive(Component, Default)]
pub struct Turret {
    pub yaw: f32,
    /// How long the guns have been laid on the current target (game
    /// seconds), and which target that is.
    laid: f32,
    laid_on: Option<Entity>,
}

/// Once the turret is on target, the gunner takes this long to lay the
/// guns before the first shot (game seconds; 0.5 s at 1x). Staying on the
/// same target, follow-up salvos don't wait again.
const LAY_TIME: f32 = 0.5 * crate::speed::BASE_SPEED;

/// How fast a turret traverses (radians per game second): 25% slower than
/// the original 3.4.
const TURRET_RATE: f32 = 2.55;
/// The turret fires once it's within this angle of its aim.
const TURRET_ALIGNED: f32 = 0.1;
/// A medic's hit chances are this fraction of everyone else's.
const MEDIC_ACCURACY: f32 = 0.7;
/// A retreating tank fires at this fraction of its normal rate.
const RETREAT_FIRE_RATE: f32 = 0.5;

/// Wrap an angle into -PI..PI.
pub fn wrap_angle(a: f32) -> f32 {
    let mut a = a % std::f32::consts::TAU;
    if a > std::f32::consts::PI {
        a -= std::f32::consts::TAU;
    } else if a < -std::f32::consts::PI {
        a += std::f32::consts::TAU;
    }
    a
}

/// Pusher's advantage: hit by someone outside its field of view, a unit
/// takes a moment to work out where from before it can fire back.
const STARTLE_TIME: f32 = 0.25 * crate::speed::BASE_SPEED;
/// ...and won't be caught out like that again for a few seconds.
const STARTLE_IMMUNE: f32 = 3.0 * crate::speed::BASE_SPEED;

#[derive(Component)]
pub struct Startled {
    left: f32,
    calm: f32,
}

fn tick_startled(mut commands: Commands, time: Res<Time>, mut units: Query<(Entity, &mut Startled)>) {
    for (e, mut s) in &mut units {
        s.left -= time.delta_secs();
        s.calm -= time.delta_secs();
        if s.calm <= 0.0 {
            commands.entity(e).remove::<Startled>();
        }
    }
}

/// Someone is shooting at this unit: seconds since the last shot at it.
#[derive(Component)]
pub struct UnderFire(pub f32);

struct Shot {
    shooter: Entity,
    faction: Faction,
    damage: f32,
    muzzle: Vec3,
    reach: Vec3,
    shell: bool,
    tree: Option<(Entity, Vec3)>,
    pass_cover_near: Option<(Vec3, f32)>,
    skip_unit: Option<Entity>,
}

/// Shots fired this frame, so units nearby can hear the fighting:
/// (where, who fired).
#[derive(Resource, Default)]
pub struct Commotion(pub Vec<(Vec3, Faction)>);

/// Small flash where a shot hits.
#[derive(Component)]
struct Spark {
    age: f32,
}

/// A muzzle flash: a quick bright burst at the barrel, sized to the gun.
#[derive(Component)]
struct MuzzleFlash {
    age: f32,
    life: f32,
    size: f32,
}

/// Enemies the player's side has killed this mission.
#[derive(Resource, Default)]
pub struct KillCount(pub u32);

/// A Behemoth blowing up hurts everyone (either side) within this distance
/// of its centre: about a tile out from the hull.
pub const TANK_BLAST_REACH: f32 = 2.0;
pub const TANK_BLAST_DAMAGE: f32 = 2.0;

/// Tank shells fly this much faster than rifle rounds.
pub const SHELL_SPEED_FACTOR: f32 = 2.0;

#[derive(Resource)]
pub struct CombatAssets {
    tracer: Handle<Mesh>,
    tracer_red: Handle<StandardMaterial>,
    tracer_blue: Handle<StandardMaterial>,
    spark: Handle<Mesh>,
    spark_mat: Handle<StandardMaterial>,
    shell: Handle<Mesh>,
    flash: Handle<Mesh>,
    flash_mat: Handle<StandardMaterial>,
}

impl FromWorld for CombatAssets {
    fn from_world(world: &mut World) -> Self {
        let (tracer, spark, shell, flash) = {
            let mut meshes = world.resource_mut::<Assets<Mesh>>();
            (
                meshes.add(Capsule3d::new(0.035, 0.32)),
                meshes.add(Sphere::new(0.12)),
                meshes.add(Capsule3d::new(0.08, 0.6)),
                meshes.add(Sphere::new(0.5)),
            )
        };
        let mut mats = world.resource_mut::<Assets<StandardMaterial>>();
        let glow = |c: LinearRgba| StandardMaterial {
            base_color: Color::WHITE,
            emissive: c,
            unlit: true,
            ..default()
        };
        Self {
            tracer,
            tracer_red: mats.add(glow(LinearRgba::rgb(6.0, 3.2, 0.6))),
            tracer_blue: mats.add(glow(LinearRgba::rgb(0.6, 2.4, 6.0))),
            spark,
            spark_mat: mats.add(StandardMaterial {
                base_color: Color::srgba(1.0, 0.8, 0.4, 1.0),
                emissive: LinearRgba::rgb(5.0, 3.0, 0.8),
                alpha_mode: AlphaMode::Add,
                unlit: true,
                ..default()
            }),
            shell,
            flash,
            flash_mat: mats.add(StandardMaterial {
                base_color: Color::srgba(1.0, 0.85, 0.5, 1.0),
                emissive: LinearRgba::rgb(9.0, 5.5, 1.5),
                alpha_mode: AlphaMode::Add,
                unlit: true,
                ..default()
            }),
        }
    }
}

pub fn hostile(a: Faction, b: Faction) -> bool {
    a != b
}

/// Point a unit is aimed at / hit around.
pub fn body_center(t: &Transform, kind: UnitKind) -> Vec3 {
    t.translation + Vec3::Y * kind.center_height() * unit_scale(kind)
}

/// Turn a unit (around Y only) to face a point.
pub fn face_towards(t: &mut Transform, target: Vec3) {
    let d = Vec3::new(target.x - t.translation.x, 0.0, target.z - t.translation.z);
    if d.length_squared() > 1e-4 {
        let look = t.translation + d;
        t.look_at(look, Vec3::Y);
    }
}

/// Turn a unit (around Y only) towards a point by at most `max_step`
/// radians. Returns the angle still left to turn.
pub fn turn_towards(t: &mut Transform, target: Vec3, max_step: f32) -> f32 {
    let d = Vec3::new(target.x - t.translation.x, 0.0, target.z - t.translation.z);
    if d.length_squared() < 1e-4 {
        return 0.0;
    }
    // Forward is -Z: yaw of a direction (x, z) is atan2(-x, -z).
    let want = (-d.x).atan2(-d.z);
    let current = t.rotation.to_euler(EulerRot::YXZ).0;
    let mut diff = (want - current) % std::f32::consts::TAU;
    if diff > std::f32::consts::PI {
        diff -= std::f32::consts::TAU;
    } else if diff < -std::f32::consts::PI {
        diff += std::f32::consts::TAU;
    }
    let step = diff.clamp(-max_step, max_step);
    t.rotation = Quat::from_rotation_y(current + step);
    (diff - step).abs()
}

/// Player units pick the nearest enemy they can see that's within range.
fn player_targeting(
    fog: Res<Fog>,
    map: Res<MapData>,
    mut shooters: Query<
        (&Faction, &Transform, &mut Weapon, Option<&crate::attack::AttackOrder>),
        (With<Unit>, Without<Dormant>, Without<EnemyAi>),
    >,
    targets: Query<(Entity, &Faction, &Transform), (With<Unit>, Without<Dormant>)>,
) {
    for (faction, t, mut weapon, order) in &mut shooters {
        if *faction != PLAYER_FACTION {
            continue;
        }
        let me = t.translation;
        let best = targets
            .iter()
            .filter(|(_, f, tt)| hostile(*faction, **f) && fog.sees(tt.translation))
            .map(|(e, _, tt)| (e, tt.translation, flat_dist(me, tt.translation), effective_range(weapon.range, me.y, tt.translation.y)))
            .filter(|(_, _, d, reach)| *d <= *reach)
            // Can a shot get there? Not through a cliff; through cover only
            // if there's nothing better.
            .filter_map(|(e, tp, d, _)| {
                let up = Vec3::Y * crate::units::UNIT_CENTER_HEIGHT;
                match line_of_fire(&map, me + up, tp + up) {
                    Line::Terrain => None,
                    // Behind something that would stop every shot.
                    Line::Cover(c) if flat_dist(map.tile_center(c), tp) >= LINE_COVER_NEAR => None,
                    Line::Cover(_) => Some((e, d, true)),
                    Line::Clear => Some((e, d, false)),
                }
            })
            // An ordered target comes first; then clear shots; then the nearest.
            .min_by(|a, b| {
                let pa = order.is_some_and(|o| o.target == a.0);
                let pb = order.is_some_and(|o| o.target == b.0);
                pb.cmp(&pa).then(a.2.cmp(&b.2)).then(a.1.total_cmp(&b.1))
            })
            .map(|(e, _, _)| e);
        weapon.target = best;
    }
}

/// Enemy tanks' turrets look after themselves: whenever the AI hasn't given
/// the tank a target it can actually hit (it's retreating, patrolling,
/// driving, or its target got out of range), the turret takes the nearest
/// hostile in range that isn't behind a hill.
fn enemy_vehicle_targeting(
    map: Res<MapData>,
    mut tanks: Query<(&Unit, &Faction, &Transform, &mut Weapon, Has<crate::medic::MedicTask>), (With<EnemyAi>, Without<Dormant>)>,
    targets: Query<(Entity, &Faction, &Transform), (With<Unit>, Without<Dormant>)>,
) {
    let up = Vec3::Y * crate::units::UNIT_CENTER_HEIGHT;
    for (unit, faction, t, mut weapon, medic_busy) in &mut tanks {
        // (Also medics busy healing or falling back: the enemy AI leaves
        // them alone meanwhile, so they pick their own targets.)
        if !unit.kind.is_vehicle() && !medic_busy {
            continue;
        }
        let me = t.translation;
        let hittable = |tp: Vec3| {
            flat_dist(me, tp) <= effective_range(weapon.range, me.y, tp.y)
                && line_of_fire(&map, me + up, tp + up) != Line::Terrain
        };
        if weapon.target.and_then(|e| targets.get(e).ok()).is_some_and(|(_, _, tt)| hittable(tt.translation)) {
            continue;
        }
        weapon.target = targets
            .iter()
            .filter(|(_, f, tt)| hostile(*faction, **f) && hittable(tt.translation))
            .map(|(e, _, tt)| (e, flat_dist(me, tt.translation)))
            .min_by(|a, b| a.1.total_cmp(&b.1))
            .map(|(e, _)| e);
    }
}

pub fn flat_dist(a: Vec3, b: Vec3) -> f32 {
    Vec2::new(a.x - b.x, a.z - b.z).length()
}

fn fire_weapons(
    mut commands: Commands,
    time: Res<Time>,
    assets: Res<CombatAssets>,
    mut rng: ResMut<GameRng>,
    sfx: Res<Sfx>,
    fog: Res<Fog>,
    mut engagements: ResMut<Engagements>,
    mut commotion: ResMut<Commotion>,
    mut shooters: Query<
        (
            Entity,
            &Unit,
            &Faction,
            &mut Transform,
            &mut Weapon,
            Has<Path>,
            Option<&crate::trees::TreeOrder>,
            Has<crate::cover::Prone>,
            Option<&crate::morale::Fleeing>,
            Option<&mut Turret>,
            (
                Option<&crate::veterancy::Veterancy>,
                Has<crate::stance::Overwatch>,
                Option<&Startled>,
                Option<&crate::models::MuzzlePoint>,
                Option<&crate::gunner::GunSetup>,
                Has<crate::units::Clambering>,
                Option<&crate::handheld::HandAction>,
                (Has<crate::reactions::Flinch>, Option<&crate::crush::Jolt>),
            ),
        ),
        Without<Dormant>,
    >,
    tips: Query<&GlobalTransform, With<crate::models::MuzzleTip>>,
    trees: Query<&GlobalTransform, With<crate::trees::Tree>>,
    map: Res<MapData>,
    cover_of: Query<&crate::cover::InCover>,
    mut dust: ResMut<crate::effects::DustRequests>,
    mut shot_fx: ResMut<crate::gunfx::ShotFx>,
) {
    let dt = time.delta_secs();
    let mut shots: Vec<Shot> = Vec::new();
    let mut shooter_ground: std::collections::HashMap<Entity, (f32, f32)> = std::collections::HashMap::new();
    let mut sounds = 0;
    let mut reloads = 0;

    // First pass: read target positions (can't borrow mutably and immutably at once).
    let centers: std::collections::HashMap<Entity, Vec3> = shooters
        .iter()
        .map(|(e, u, _, t, _, _, _, prone, _, _, _)| {
            // Prone bodies are low to the ground.
            let c = if prone { t.translation + Vec3::Y * 0.2 } else { body_center(&t, u.kind) };
            (e, c)
        })
        .collect();
    // Who's prone / a vehicle, for the hit chances.
    // (A machine gunner lying behind his gun on overwatch counts as prone.)
    let profile: std::collections::HashMap<Entity, (bool, bool)> = shooters
        .iter()
        .map(|(e, u, _, _, _, moving, _, prone, _, _, (_, watching, _, _, setup, _, _, _))| {
            let gun_prone = !moving && watching && setup.is_some_and(|s| s.kneeling()) && cover_of.get(e).is_err();
            (e, (prone || gun_prone, u.kind.is_vehicle()))
        })
        .collect();
    let target_pos: Vec<(Entity, Option<Vec3>)> = shooters
        .iter()
        .map(|(e, _, _, _, w, _, _, _, _, _, _)| (e, w.target.and_then(|t| centers.get(&t).copied())))
        .collect();

    for (e, unit, faction, mut t, mut weapon, moving, tree_order, prone, fleeing, mut turret, (vet, watching, startled, muzzle_point, setup, climbing, hands_full, (flinching, jolt))) in &mut shooters {
        let rank = vet.map_or(0, |v| v.rank);
        weapon.since_shot += dt;
        // Changing magazines: nothing else until it's done.
        if weapon.reloading > 0.0 {
            weapon.reloading -= dt;
            if weapon.reloading <= 0.0 {
                weapon.reloading = 0.0;
                weapon.rounds = weapon.magazine.unwrap_or(0);
            }
            continue;
        }
        if let Some(mag) = weapon.magazine {
            // Empty, or a lull in the fight with a part-used magazine: reload.
            let lull = weapon.target.is_none() && weapon.rounds < mag && weapon.since_shot > unit.kind.lull_before_reload();
            if weapon.rounds == 0 || lull {
                weapon.reloading = weapon.reload_time;
                if reloads < 3 && fog.is_visible(t.translation) {
                    reloads += 1;
                    play_reload(&mut commands, &sfx, rng.0.f32(), if lull { 0.12 } else { 0.2 });
                }
                continue;
            }
        }
        let tank = unit.kind.is_vehicle();
        // Caught from out of view: still working out where it came from.
        if startled.is_some_and(|s| s.left > 0.0) {
            continue;
        }
        // Climbing over sandbags, or a hand off the rifle (a smoke, the
        // radio): no shooting.
        // (The commander's cigar is no bar: he clamps it in his teeth.)
        let hands_full = hands_full.is_some_and(|a| a.kind != crate::handheld::HandKind::Cigar);
        if !tank && (climbing || hands_full) {
            continue;
        }
        // Soldiers running from a fight don't shoot (tanks can: the turret
        // keeps firing back while the hull drives away).
        if !tank && fleeing.is_some_and(|f| f.running()) {
            continue;
        }
        // A tree the player ordered shot comes first (like a forced attack).
        let tree = tree_order.and_then(|o| trees.get(o.tree).ok().map(|gt| (o.tree, crate::trees::tree_aim_point(gt))));
        let unit_aim = target_pos.iter().find(|(id, _)| *id == e).and_then(|(_, p)| *p);
        let Some(aim) = tree.map(|(_, p)| p).or(unit_aim) else {
            weapon.target = None;
            // Nothing to shoot: the turret swings back to face forward.
            if let Some(tur) = turret.as_mut() {
                tur.yaw -= tur.yaw.clamp(-TURRET_RATE * 0.5 * dt, TURRET_RATE * 0.5 * dt);
                tur.laid = 0.0;
                tur.laid_on = None;
            }
            continue;
        };
        let reach = effective_range(weapon.range, t.translation.y, aim.y);
        let in_range = flat_dist(t.translation, aim) <= reach * 1.05;
        if let Some(tur) = turret.as_mut() {
            // The turret tracks the target on its own, moving or not, and
            // fires once it's lined up.
            let d = aim - t.translation;
            let want = (-d.x).atan2(-d.z);
            let hull = t.rotation.to_euler(EulerRot::YXZ).0;
            let diff = wrap_angle(want - hull - tur.yaw);
            let step = diff.clamp(-TURRET_RATE * dt, TURRET_RATE * dt);
            tur.yaw = wrap_angle(tur.yaw + step);
            let on = tree.map(|(te, _)| te).or(weapon.target);
            if (diff - step).abs() > TURRET_ALIGNED || !in_range || on != tur.laid_on {
                tur.laid = 0.0;
                tur.laid_on = on;
                continue;
            }
            // Lined up: a moment to lay the guns before the first salvo.
            tur.laid += dt;
            if tur.laid < LAY_TIME {
                continue;
            }
        } else {
            if !in_range {
                continue;
            }
            // Standing still: turn to face the target, and only fire once
            // (nearly) facing it. Moving soldiers shoot on the run, but only
            // at someone they can twist round to aim at.
            if moving {
                let to = (aim - t.translation).with_y(0.0).normalize_or_zero();
                if to.dot(*t.forward()) < crate::models::MAX_TWIST.cos() {
                    continue;
                }
            } else {
                let ready = if watching { crate::stance::OVERWATCH_TURN } else { 1.0 };
                let left = turn_towards(&mut t, aim, unit.kind.turn_rate() * ready * dt);
                if left > 0.3 {
                    continue;
                }
            }
        }
        // A rifle can't shoot through a rock, a tree or a wall that's
        // between them (not the target's own cover: see hidden_behind). Hold
        // fire rather than pour rounds into it. (Shells go through.)
        if !tank && tree.is_none() && hidden_behind(&map, t.translation, aim - Vec3::Y * crate::units::UNIT_CENTER_HEIGHT) {
            continue;
        }
        // A retreating tank keeps firing back, but at half the rate.
        let interval = if tank && fleeing.is_some() { weapon.interval / RETREAT_FIRE_RATE } else { weapon.interval };
        if weapon.since_shot < interval {
            continue;
        }
        weapon.since_shot = 0.0;
        if weapon.magazine.is_some() {
            weapon.rounds = weapon.rounds.saturating_sub(1);
        }
        let scale = unit_scale(unit.kind);
        // Muzzle positions in the world, from the unit's facing. The tank
        // fires both barrels together.
        let muzzles: Vec<Vec3> = if tank {
            // Through the turret: rotate each barrel tip about the turret ring.
            let tur = Quat::from_rotation_y(turret.as_ref().map_or(0.0, |r| r.yaw));
            let pivot = crate::models::TURRET_PIVOT;
            TANK_MUZZLES.iter().map(|m| t.translation + t.rotation * (pivot + tur * (*m - pivot))).collect()
        } else if let Some(tip) = muzzle_point.and_then(|m| tips.get(m.0).ok()) {
            // Out of the end of the rifle, wherever the soldier's holding it.
            vec![tip.translation()]
        } else if prone {
            vec![t.translation + *t.forward() * 1.0 + Vec3::Y * 0.2]
        } else {
            vec![t.translation + t.rotation * (MUZZLE_LOCAL * scale)]
        };
        // The target knows it's being shot at (soldiers go for cover or
        // get down).
        let target = if tree.is_none() { weapon.target } else { None };
        if let Some(target) = target {
            commands.entity(target).insert(UnderFire(0.0));
        }
        let (target_prone, target_vehicle) = target.and_then(|t| profile.get(&t).copied()).unwrap_or((false, false));
        let seen = fog.is_explored(muzzles[0]);
        for &muzzle in &muzzles {
            let mut dir = (aim - muzzle).normalize_or_zero();
            if dir == Vec3::ZERO {
                continue;
            }
            // Is it on target? Roll against the target's profile: in the
            // open, behind cover, lying prone, or a big vehicle.
            let mut pass_cover_near = if tank { Some((aim, 1000.0)) } else { None };
            let mut skip_unit = None;
            if target.is_some() {
                // What's between the target and this shot: the cover it's
                // taken, or failing that anything solid right by it on the
                // line. How much that helps depends on the angle (cover_facing).
                let line = line_of_fire(&map, muzzle, aim);
                let covered = matches!(line, Line::Cover(t) if flat_dist(map.tile_center(t), aim) < LINE_COVER_NEAR);
                let shelter = target.and_then(|te| cover_of.get(te).ok()).map(|c| c.cover).or(match line {
                    Line::Cover(t) if covered => Some(if map.sandbags.contains_key(&t) {
                        crate::cover::CoverKind::Sandbag(t)
                    } else {
                        crate::cover::CoverKind::Solid(t)
                    }),
                    _ => None,
                });
                let vehicle_at = |v: Entity| centers.get(&v).copied();
                let (cover_chance, facing, hard) = match shelter {
                    // Ducked below a ledge, behind sandbags, or crouched behind
                    // one of their own tanks: even shells don't go through those.
                    Some(crate::cover::CoverKind::Ledge(t)) => (HIT_IN_COVER, cover_facing(aim, map.tile_center(t), None, muzzle), true),
                    Some(crate::cover::CoverKind::Sandbag(t)) => {
                        (HIT_SANDBAG, cover_facing(aim, map.tile_center(t), map.sandbags.get(&t).copied(), muzzle), true)
                    }
                    Some(crate::cover::CoverKind::Vehicle(v)) if v != e => {
                        (HIT_IN_COVER, vehicle_at(v).map_or(0.0, |vp| cover_facing(aim, vp, None, muzzle)), true)
                    }
                    // Trees and wrecks stop bullets, not shells.
                    Some(crate::cover::CoverKind::Solid(t)) if !tank => {
                        (HIT_IN_COVER, cover_facing(aim, map.tile_center(t), None, muzzle), false)
                    }
                    _ => (HIT_EXPOSED, 0.0, false),
                };
                let open = if target_prone { if tank { SHELL_HIT_PRONE } else { HIT_PRONE } } else { HIT_EXPOSED };
                let hard_cover = hard && facing > 0.5;
                let chance = if target_vehicle { HIT_VEHICLE } else { open + (cover_chance.min(open) - open) * facing };
                // Medics are no marksmen.
                let chance = if unit.kind == UnitKind::Medic { chance * MEDIC_ACCURACY } else { chance };
                // A machine gun only hits much once it's set up and braced.
                let chance = chance * setup.map_or(1.0, |s| s.accuracy(moving));
                // Just been hit: a moment of shaky aim.
                let chance = if flinching { chance * crate::reactions::FLINCH_AIM } else { chance };
                // A tank bouncing over something can't hold its aim.
                let chance = chance * jolt.map_or(1.0, |j| j.aim());
                // Veterans shoot straighter; so does anyone braced on overwatch.
                let chance = chance * crate::veterancy::aim_bonus(rank) * if watching { crate::stance::OVERWATCH_AIM } else { 1.0 };
                let chance = chance.min(0.98);
                if rng.0.chance(chance) {
                    // On target: finds the gap round any cover by the target.
                    if (covered || facing > 0.0) && !tank {
                        // (As far out as cover counts as theirs: a hit
                        // the roll says gets past their cover does.)
                        pass_cover_near = Some((aim, LINE_COVER_NEAR));
                    }
                    // ...over the top of the tank they're behind.
                    if let Some(crate::cover::CoverKind::Vehicle(v)) = shelter {
                        skip_unit = Some(v);
                    }
                } else if hard_cover {
                    // Into the ledge or the bags in front of them (a miss at
                    // someone behind a tank just goes into the tank).
                    if matches!(shelter, Some(crate::cover::CoverKind::Ledge(_) | crate::cover::CoverKind::Sandbag(_))) {
                        dir = (aim - Vec3::Y * 0.45 - muzzle).normalize_or(dir);
                    }
                } else if !covered || tank {
                    // A miss in the open: wide, high or low of the body.
                    let side = Vec3::new(-dir.z, 0.0, dir.x).normalize_or_zero();
                    let sign = if rng.0.chance(0.5) { 1.0 } else { -1.0 };
                    let off = side * sign * rng.0.range(0.4, 0.8) + Vec3::Y * rng.0.range(-0.2, 0.35);
                    dir = (aim + off - muzzle).normalize_or(dir);
                }
                // (A miss behind cover just goes into the cover.)
            }
            let spread = if target.is_some() { AIM_SPREAD * 0.3 } else { AIM_SPREAD } * crate::veterancy::steadiness(rank);
            let yaw_err = rng.0.range(-spread, spread);
            let pitch_err = rng.0.range(-spread, spread) * 0.5;
            dir = Quat::from_rotation_y(yaw_err) * dir;
            dir.y += pitch_err;
            let dir = dir.normalize();
            shooter_ground.insert(e, (t.translation.y, aim.y));
            shots.push(Shot {
                shooter: e,
                faction: *faction,
                damage: weapon.damage,
                muzzle,
                reach: dir * reach,
                shell: tank,
                tree,
                pass_cover_near,
                skip_unit,
            });
            // Flash sized to the gun: a big fireball for the tank, a small
            // burst for rifles (a little bigger for the commander's).
            // (Bigger than they were, to read at a glance; gunfx.rs adds a
            // star of flame round each one.)
            let size = match unit.kind {
                UnitKind::Tank => 1.6,
                UnitKind::Hero => 0.5,
                UnitKind::Infantry | UnitKind::Medic => 0.38,
                UnitKind::Gunner => 0.55,
            };
            shot_fx.0.push((muzzle, dir, t.rotation * Vec3::X, unit.kind, seen));
            let mut flash = commands.spawn((
                Mesh3d(assets.flash.clone()),
                MeshMaterial3d(assets.flash_mat.clone()),
                Transform::from_translation(muzzle + dir * size * 0.4)
                    .with_rotation(Quat::from_rotation_arc(Vec3::Z, dir))
                    .with_scale(Vec3::splat(size)),
                if seen { Visibility::Inherited } else { Visibility::Hidden },
                MuzzleFlash { age: 0.0, life: if tank { 0.28 } else { 0.08 }, size },
                in_game(),
            ));
            if tank && seen {
                flash.with_child(PointLight {
                    color: Color::srgb(1.0, 0.7, 0.35),
                    intensity: 400_000.0,
                    range: 9.0,
                    ..default()
                });
            }
        }
        // The big gun's blast kicks up the dust in front of the tank.
        if tank {
            let ahead = (aim - t.translation).with_y(0.0).normalize_or_zero();
            let p = t.translation + ahead * 2.2;
            dust.0.push((Vec3::new(p.x, map.height_at(p.x, p.z), p.z), 1.1));
        }
        if tree.is_none() {
            engagements.report(muzzles[0], time.elapsed_secs());
            commotion.0.push((t.translation, *faction));
        }
        // Only shots you can see make a sound, and only a few at once.
        if sounds < 4 && seen {
            sounds += 1;
            if tank {
                play_cannon(&mut commands, &sfx, rng.0.f32());
            } else {
                play_pew(&mut commands, &sfx, unit.kind, *faction, rng.0.f32(), 0.22);
            }
        }
    }

    for Shot { shooter, faction, damage, muzzle, reach, shell, tree, pass_cover_near, skip_unit } in shots {
        let dir = reach.normalize();
        let material = if faction == Faction::Blue {
            assets.tracer_blue.clone()
        } else {
            assets.tracer_red.clone()
        };
        let speed = if shell { PROJECTILE_SPEED * SHELL_SPEED_FACTOR } else { PROJECTILE_SPEED };
        let mesh = if shell { assets.shell.clone() } else { assets.tracer.clone() };
        // Firing down off a ledge: don't let the ledge itself eat the shot.
        let clears_ground_from = match shooter_ground.get(&shooter) {
            Some(&(me_y, aim_y)) => clears_ground_from(me_y, aim_y),
            None => f32::INFINITY,
        };
        commands.spawn((
            Mesh3d(mesh),
            MeshMaterial3d(material),
            Transform::from_translation(muzzle).with_rotation(Quat::from_rotation_arc(Vec3::Y, dir)),
            Visibility::Hidden,
            Projectile {
                velocity: dir * speed,
                faction,
                damage,
                shooter,
                // Carries a little past the weapon's range, then drops.
                life: reach.length() * 1.35 / speed,
                tree,
                clears_ground_from,
                origin: muzzle,
                pass_cover_near,
                shell,
                skip_unit,
            },
            in_game(),
        ));
    }
}

/// Muzzle flashes swell for an instant, then shrink away.
fn fade_flashes(mut commands: Commands, time: Res<Time>, mut flashes: Query<(Entity, &mut MuzzleFlash, &mut Transform)>) {
    for (e, mut f, mut t) in &mut flashes {
        f.age += time.delta_secs();
        let k = f.age / f.life;
        if k >= 1.0 {
            commands.entity(e).despawn();
            continue;
        }
        let swell = if k < 0.25 { 0.6 + k * 1.6 } else { (1.0 - k) / 0.75 };
        t.scale = Vec3::new(f.size * 0.8, f.size * 0.8, f.size * 1.6) * swell;
    }
}

/// Distance from point p to the segment a-b.
fn segment_distance(a: Vec3, b: Vec3, p: Vec3) -> f32 {
    let ab = b - a;
    let len2 = ab.length_squared();
    if len2 < 1e-8 {
        return a.distance(p);
    }
    let t = ((p - a).dot(ab) / len2).clamp(0.0, 1.0);
    (a + ab * t).distance(p)
}

pub(crate) fn move_projectiles(
    mut commands: Commands,
    time: Res<Time>,
    map: Res<MapData>,
    assets: Res<CombatAssets>,
    sfx: Res<Sfx>,
    fog: Res<Fog>,
    mut rng: ResMut<GameRng>,
    mut engagements: ResMut<Engagements>,
    mut projectiles: Query<(Entity, &mut Projectile, &mut Transform), Without<Unit>>,
    mut units: Query<(Entity, &Unit, &Faction, &Transform, &mut Health, Option<&mut EnemyAi>), Without<Dormant>>,
    shooters: Query<&Transform, (With<Unit>, Without<Projectile>)>,
    mut tree_hits: ResMut<crate::trees::TreeDamage>,
    tree_index: Res<crate::trees::TreeIndex>,
    mut dust: ResMut<crate::effects::DustRequests>,
    mut hits: ResMut<crate::outranged::Hits>,
    aware: Query<(&Weapon, Has<Startled>)>,
) {
    let dt = time.delta_secs();
    let mut grunts = 0;
    // Where shells burst this frame: (point, who fired, who it hit directly).
    let mut bursts: Vec<(Vec3, Vec3, Option<Entity>, Entity)> = Vec::new();
    for (pe, mut proj, mut pt) in &mut projectiles {
        let from = pt.translation;
        let to = from + proj.velocity * dt;
        proj.life -= dt;

        // The first enemy body along this frame's flight wins.
        let mut hit: Option<(Entity, f32)> = None;
        for (ue, unit, faction, ut, _, _) in &units {
            if !hostile(proj.faction, *faction) || Some(ue) == proj.skip_unit {
                continue;
            }
            let scale = unit_scale(unit.kind);
            let center = body_center(ut, unit.kind);
            // Treat the body as a vertical capsule: check the flat distance,
            // and that the shot is roughly at body height.
            let flat_from = Vec3::new(from.x, 0.0, from.z);
            let flat_to = Vec3::new(to.x, 0.0, to.z);
            let flat_c = Vec3::new(center.x, 0.0, center.z);
            let d = segment_distance(flat_from, flat_to, flat_c);
            if d > unit.kind.hit_radius() * scale {
                continue;
            }
            // Height of the shot where it passes the body (matters for steep
            // shots down from high ground).
            let ab = flat_to - flat_from;
            let k = if ab.length_squared() < 1e-8 { 0.5 } else { ((flat_c - flat_from).dot(ab) / ab.length_squared()).clamp(0.0, 1.0) };
            let shot_y = from.y + (to.y - from.y) * k;
            if (shot_y - center.y).abs() > 0.75 * scale {
                continue;
            }
            let along = (flat_c - flat_from).length();
            if hit.is_none_or(|(_, best)| along < best) {
                hit = Some((ue, along));
            }
        }

        // Trees and wrecks in the way stop the shot (unless a body is hit
        // first). Shots into a tree chip away at it.
        if let Some((line, along)) =
            first_obstacle_skipping(&map, from, to, proj.origin, proj.clears_ground_from, proj.pass_cover_near)
        {
            let aimed_tree = proj.tree.map(|(t, _)| t);
            if let Line::Cover(tile) = line {
                let tree = tree_index.0.get(&tile).copied();
                if hit.is_none_or(|(_, unit_along)| along < unit_along) && (aimed_tree.is_none() || tree != aimed_tree) {
                    if let Some(tree) = tree {
                        tree_hits.0.push((tree, proj.damage));
                    }
                    let p = from.lerp(to, (along / flat_dist(from, to).max(1e-4)).min(1.0));
                    spawn_spark(&mut commands, &assets, p);
                    if proj.shell {
                        bursts.push((p, proj.origin, None, proj.shooter));
                    }
                    commands.entity(pe).despawn();
                    continue;
                }
            }
        }
        let ground = map.height_at(to.x, to.z);
        // A shot aimed at a tree hits it on arrival.
        if hit.is_none() {
            if let Some((tree, p)) = proj.tree {
                let flat = |v: Vec3| Vec3::new(v.x, 0.0, v.z);
                if segment_distance(flat(from), flat(to), flat(p)) < 0.35 {
                    tree_hits.0.push((tree, proj.damage));
                    spawn_spark(&mut commands, &assets, p);
                    commands.entity(pe).despawn();
                    continue;
                }
            }
        }
        if let Some((target, _)) = hit {
            if let Ok((_, unit, faction, ut, mut hp, ai)) = units.get_mut(target) {
                // Hit side-on or from behind: more damage.
                let flanked = flank_hit(ut, proj.velocity);
                hp.current -= proj.damage * if flanked { FLANK_BONUS } else { 1.0 };
                // A tank shell straight into a soldier: blown apart.
                if proj.shell {
                    let back = ut.translation - proj.velocity.with_y(0.0).normalize_or_zero();
                    commands.entity(target).try_insert(crate::gunfx::Blasted::from(back));
                }
                hits.0.push(crate::outranged::Hit {
                    victim: target,
                    at: ut.translation,
                    faction: *faction,
                    shooter: proj.shooter,
                    killed: hp.current <= 0.0,
                });
                // An enemy that gets shot turns to look for whoever did it.
                let from_pos = shooters.get(proj.shooter).map(|t| t.translation).unwrap_or(from);
                if let Some(mut ai) = ai {
                    ai.alert = Some(from_pos);
                }
                // Hit from outside its field of view by someone it wasn't
                // already fighting: a moment to find them.
                let unseen = !crate::enemy::can_see(ut.translation, *ut.forward(), from_pos, f32::MAX);
                if unseen && aware.get(target).is_ok_and(|(w, startled)| !startled && w.target != Some(proj.shooter)) {
                    commands.entity(target).insert(Startled { left: STARTLE_TIME, calm: STARTLE_IMMUNE });
                }
                commands
                    .entity(target)
                    .insert((crate::morale::LastThreat { from: from_pos }, crate::veterancy::LastHitBy(proj.shooter)));
                let at = body_center(ut, unit.kind);
                spawn_spark(&mut commands, &assets, at);
                if proj.shell {
                    bursts.push((at, from_pos, Some(target), proj.shooter));
                }
                engagements.report(at, time.elapsed_secs());
                if grunts < 2 && fog.is_explored(at) && !unit.kind.is_vehicle() {
                    grunts += 1;
                    play_grunt(&mut commands, &sfx, unit.kind == UnitKind::Hero, rng.0.f32());
                }
            }
            commands.entity(pe).despawn();
        } else if proj.life <= 0.0 || (to.y < ground && ground < proj.clears_ground_from) {
            // Fell short, or ran into the ground / a cliff face.
            if to.y < ground {
                spawn_spark(&mut commands, &assets, Vec3::new(to.x, ground + 0.05, to.z));
            }
            if proj.shell {
                bursts.push((Vec3::new(to.x, ground.max(to.y), to.z), proj.origin, None, proj.shooter));
            }
            commands.entity(pe).despawn();
        } else {
            pt.translation = to;
        }
    }

    // Shell bursts: a little splash damage round where each one landed.
    for (at, fired_from, direct, shooter) in bursts {
        spawn_spark(&mut commands, &assets, at + Vec3::Y * 0.2);
        dust.0.push((Vec3::new(at.x, map.height_at(at.x, at.z), at.z), 0.8));
        for (ue, unit, faction, ut, mut hp, ai) in &mut units {
            if Some(ue) == direct {
                continue;
            }
            let c = body_center(ut, unit.kind);
            let reach = SHELL_SPLASH_RADIUS + if unit.kind.is_vehicle() { unit.kind.hit_radius() } else { 0.0 };
            if flat_dist(c, at) > reach || (c.y - at.y).abs() > 1.5 {
                continue;
            }
            hp.current -= SHELL_SPLASH_DAMAGE;
            hits.0.push(crate::outranged::Hit { victim: ue, at: ut.translation, faction: *faction, shooter, killed: hp.current <= 0.0 });
            if let Some(mut ai) = ai {
                ai.alert = Some(fired_from);
            }
            commands.entity(ue).try_insert((crate::morale::LastThreat { from: fired_from }, UnderFire(0.0), crate::gunfx::Blasted::from(at)));
        }
    }
}

fn spawn_spark(commands: &mut Commands, assets: &CombatAssets, at: Vec3) {
    commands.spawn((
        Mesh3d(assets.spark.clone()),
        MeshMaterial3d(assets.spark_mat.clone()),
        Transform::from_translation(at).with_scale(Vec3::splat(0.6)),
        Spark { age: 0.0 },
        in_game(),
    ));
}

fn fade_sparks(mut commands: Commands, time: Res<Time>, mut sparks: Query<(Entity, &mut Spark, &mut Transform)>) {
    for (e, mut s, mut t) in &mut sparks {
        s.age += time.delta_secs();
        let k = s.age / 0.15;
        if k >= 1.0 {
            commands.entity(e).despawn();
        } else {
            t.scale = Vec3::splat(0.6 + k * 0.8) * (1.0 - k);
        }
    }
}

/// Units at 0 hit points fall where they stand: the live model plays a short
/// fall and stays as the body. If it's the hero, the mission fails once he's down.
#[allow(clippy::type_complexity)]
pub(crate) fn kill_units(
    mut commands: Commands,
    mut meshes: ResMut<Assets<Mesh>>,
    mut materials: ResMut<Assets<StandardMaterial>>,
    mut outcome: ResMut<LevelOutcome>,
    mut fell: ResMut<HeroFell>,
    sfx: Res<Sfx>,
    fog: Res<Fog>,
    map: Res<MapData>,
    mut rng: ResMut<GameRng>,
    mut kills: ResMut<KillCount>,
    mut explosions: ResMut<crate::grenade::Explosions>,
    mut units: Query<(Entity, &Unit, &Faction, &mut Health, &Transform, &Children, Option<&mut EnemyAi>, Option<&crate::veterancy::LastHitBy>)>,
    rings: Query<(), With<SelectionRing>>,
    mut veterans: Query<(&Unit, &Faction, &mut crate::veterancy::Veterancy, &Children), Without<Dying>>,
    badges: Query<(), With<crate::veterancy::Badge>>,
    crushed: Query<(), With<crate::crush::Crushed>>,
) {
    let mut blasts: Vec<Vec3> = Vec::new();
    if fell.0 {
        fell.0 = false;
        if !outcome.won {
            outcome.lost = true;
        }
    }
    // (killer, a tank kill: worth a whole promotion)
    let mut credits: Vec<(Entity, bool)> = Vec::new();
    for (e, unit, faction, hp, t, children, _, hit_by) in &units {
        if hp.current > 0.0 {
            continue;
        }
        if let Some(killer) = hit_by.map(|h| h.0).filter(|k| *k != e) {
            credits.push((killer, unit.kind.is_vehicle()));
        }
        // Thrown back the way the killing shot was going.
        let thrown = hit_by
            .map(|h| h.0)
            .filter(|k| *k != e)
            .and_then(|k| units.get(k).ok())
            .map_or(Vec3::ZERO, |(_, _, _, _, kt, _, _, _)| (t.translation - kt.translation).with_y(0.0).normalize_or_zero());
        if *faction != PLAYER_FACTION {
            kills.0 += 1;
        }
        let yaw = t.rotation.to_euler(EulerRot::YXZ).0;
        if unit.kind.is_vehicle() {
            // Tanks don't fall: they blow up and leave a burnt-out wreck.
            let ground = Vec3::new(t.translation.x, map.height_at(t.translation.x, t.translation.z), t.translation.z);
            commands.entity(e).despawn();
            let wreck = crate::models::spawn_tank_wreck(
                &mut commands,
                &mut meshes,
                &mut materials,
                ground,
                yaw,
                crate::units::faction_color(*faction),
            );
            commands
                .entity(wreck)
                .insert((Visibility::Hidden, crate::fog::RevealOnExplore, in_game(), crate::effects::Burning::for_secs(45.0)));
            explosions.0.push((ground, TANK_BLAST_REACH));
            if fog.is_explored(ground) {
                play_boom(&mut commands, &sfx);
            }
            blasts.push(ground);
            info!("{faction:?} tank destroyed");
            continue;
        }
        for child in children.iter() {
            if rings.contains(child) {
                commands.entity(child).despawn();
            }
        }
        let hero = unit.kind == UnitKind::Hero && *faction == PLAYER_FACTION;
        // Run over: no time to yell (the squish was the sound).
        if (fog.is_explored(t.translation) || hero) && !crushed.contains(e) {
            play_death(&mut commands, &sfx, unit.kind == UnitKind::Hero, rng.0.f32());
        }
        // No longer a unit: nothing targets, selects or moves it from here on.
        commands
            .entity(e)
            .remove::<(Unit, Health, Weapon, EnemyAi, Path, Selected, Motion, Dormant, crate::veterancy::Veterancy)>()
            .remove::<(
                crate::morale::Fleeing,
                crate::morale::Investigating,
                crate::morale::Shaken,
                crate::trees::TreeOrder,
                crate::attack::AttackOrder,
            )>()
            .insert((
                Dying {
                    t: 0.0,
                    yaw,
                    ground: map.height_at(t.translation.x, t.translation.z),
                    scale: unit_scale(unit.kind),
                    twist: if rng.0.chance(0.5) { 1.0 } else { -1.0 },
                    hero,
                    thrown,
                    slid: 0.0,
                },
                Corpse {
                    seed: rng.0.range(0.0, 100.0),
                },
                Visibility::Inherited,
                Name::new(format!("Dead {faction:?} {:?}", unit.kind)),
            ));
        let ground = Vec3::new(t.translation.x, map.height_at(t.translation.x, t.translation.z), t.translation.z);
        crate::grenade::maybe_drop_grenade(
            &mut commands,
            &mut meshes,
            &mut materials,
            &mut rng,
            crate::level::body_center(ground, yaw, unit_scale(unit.kind)),
        );
        // The dead don't wear their chevrons.
        for c in children.iter() {
            if badges.contains(c) {
                commands.entity(c).despawn();
            }
        }
        info!("{faction:?} {:?} killed", unit.kind);
    }
    // Kills to whoever made them: enough, and they're promoted.
    for (killer, tank) in credits {
        let Ok((kunit, kfaction, mut vet, kchildren)) = veterans.get_mut(killer) else {
            continue;
        };
        // Knocking out a tank earns a full rank on the spot.
        let promoted = if tank {
            vet.kills += 1;
            crate::veterancy::promote(&mut vet)
        } else {
            crate::veterancy::credit_kill(&mut vet)
        };
        if let Some(rank) = promoted {
            for c in kchildren.iter() {
                if badges.contains(c) {
                    commands.entity(c).despawn();
                }
            }
            crate::veterancy::spawn_badge(&mut commands, &mut meshes, &mut materials, killer, kunit.kind, rank);
            if *kfaction == PLAYER_FACTION {
                crate::story::say(&mut commands, killer, &format!("Promoted: {}!", crate::veterancy::rank_name(rank)), 2.2);
            }
        }
    }
    // Exploding tanks hurt whoever is close, friend or foe. (Anyone this
    // kills goes down next frame.)
    for at in blasts {
        for (ue, _, _, mut hp, t, _, ai, _) in &mut units {
            if hp.current > 0.0 && flat_dist(t.translation, at) <= TANK_BLAST_REACH && (t.translation.y - at.y).abs() < 1.5 {
                hp.current -= TANK_BLAST_DAMAGE;
                commands.entity(ue).try_insert((crate::morale::LastThreat { from: at }, crate::gunfx::Blasted::from(at)));
                if let Some(mut ai) = ai {
                    ai.alert = Some(at);
                }
            }
        }
    }
}

fn show_projectiles_in_vision(fog: Res<Fog>, mut q: Query<(&Transform, &mut Visibility), With<Projectile>>) {
    for (t, mut vis) in &mut q {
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

#[cfg(test)]
mod tests {
    use super::*;

    #[test]
    fn cover_only_counts_when_it_is_in_the_way() {
        let me = Vec3::ZERO;
        let tree = Vec3::new(0.0, 0.0, -0.7);
        // Straight through the tree: full cover.
        assert_eq!(cover_facing(me, tree, None, Vec3::new(0.0, 0.0, -10.0)), 1.0);
        // From the side or behind: none.
        assert_eq!(cover_facing(me, tree, None, Vec3::new(10.0, 0.0, 0.0)), 0.0);
        assert_eq!(cover_facing(me, tree, None, Vec3::new(0.0, 0.0, 10.0)), 0.0);
        // At 45 degrees: some.
        let half = cover_facing(me, tree, None, Vec3::new(7.0, 0.0, -7.0));
        assert!(half > 0.2 && half < 0.9, "{half}");
        // Sandbags go by the way they face, not where the tile is.
        assert_eq!(cover_facing(me, Vec3::new(0.7, 0.0, 0.0), Some(Vec3::NEG_Z), Vec3::new(0.0, 0.0, -10.0)), 1.0);
    }

    #[test]
    fn high_ground_only_helps_the_shooter_above() {
        assert_eq!(effective_range(8.0, 5.0, 0.0), 12.0, "plateau top: +4");
        assert_eq!(effective_range(8.0, 0.0, 5.0), 8.0, "shooting uphill: no change");
        assert!((effective_range(4.0, 1.0, 0.0) - 4.8).abs() < 1e-5);
    }
}

#[cfg(test)]
mod hidden_tests {
    use super::*;

    /// A soldier lying two tiles behind a rock (not in cover behind it) is
    /// out of reach: every bullet would hit the rock, so nobody shoots. One
    /// right behind it is in cover and can be hit (at the cover chance).
    #[test]
    fn a_rock_between_hides_whoever_is_well_behind_it() {
        let mut map = MapData::new(30);
        let rock = IVec2::new(15, 15);
        let i = map.idx(rock);
        map.blocked[i] = true;
        let shooter = Vec3::new(15.5, 0.0, 21.5);
        // Two and a half tiles beyond the rock: hidden.
        assert!(hidden_behind(&map, shooter, Vec3::new(15.5, 0.0, 13.0)));
        // Tucked in right behind it: the rock is its cover, shots can get by.
        assert!(!hidden_behind(&map, shooter, Vec3::new(15.5, 0.0, 14.3)));
        // Off to the side of the rock: a clear shot.
        assert!(!hidden_behind(&map, shooter, Vec3::new(18.5, 0.0, 13.0)));
        // The shooter's own rock, right in front of it, doesn't count.
        assert!(!hidden_behind(&map, Vec3::new(15.5, 0.0, 16.3), Vec3::new(15.5, 0.0, 10.0)));
    }
}
