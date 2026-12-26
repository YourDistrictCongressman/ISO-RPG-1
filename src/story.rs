//! Mission storytelling: the ambush intro and speech bubbles.
//!
//! A fresh mission (not a loaded save) opens on the tail end of the ambush:
//! a few wounded Reds still trading fire with a few wounded Blues among the
//! dead, and the commander running up into it. One of the Reds shouts
//! "Ambush!"; the Reds fall one by one, the commander finishes off the last
//! Blues (he isn't hurt in the scene), and then you take over and he says
//! what to do next. Until then your mouse clicks and order keys do nothing
//! (the camera still moves). Speech bubbles float above whoever is talking and follow
//! them around; they run on real time so they're readable at any game speed.

use bevy::prelude::*;

use crate::camera::RtsCamera;
use crate::speed::BASE_SPEED;
use crate::map::MapData;
use crate::save::PendingLoad;
use crate::state::{AppState, SetupSet, in_game};
use crate::units::{Faction, Health, Unit, UnitKind, spawn_unit};

pub struct StoryPlugin;

impl Plugin for StoryPlugin {
    fn build(&self, app: &mut App) {
        app.init_resource::<Contact>()
            .add_systems(
                OnEnter(AppState::InGame),
                (start_intro.in_set(SetupSet::Spawn).run_if(crate::state::in_mission), |mut c: ResMut<Contact>| c.last_seen = None),
            )
            .init_resource::<Cutscene>()
            .add_systems(
                Update,
                (run_intro, place_speech).chain().run_if(in_state(AppState::InGame)),
            )
            .add_systems(
                Update,
                script_ambush
                    .after(crate::combat::move_projectiles)
                    .before(crate::combat::kill_units)
                    .run_if(in_state(AppState::InGame))
                    .run_if(crate::state::not_paused)
                    .run_if(crate::state::in_mission),
            )
            .add_systems(PreUpdate, block_orders.after(bevy::input::InputSystems).run_if(in_state(AppState::InGame)))
            .add_systems(
                Update,
                call_contact.run_if(in_state(AppState::InGame)).run_if(crate::state::not_paused).run_if(crate::state::in_mission),
            );
    }
}

pub const INTRO_LINE: &str = "I need to find my squadmates...";
pub const FOUND_BY_HERO: &str = "There you are commander!";
pub const FOUND_BY_SQUAD: &str = "Let's squad up!";
pub const ENEMY_SPOTTED: &str = "Enemy spotted!";
/// No "Enemy spotted!" again until there's been no enemy in sight for this
/// long (real seconds).
const CONTACT_COOLDOWN: f32 = 30.0;

/// When an enemy was last in your units' sight (real seconds).
#[derive(Resource, Default)]
pub struct Contact {
    last_seen: Option<f32>,
}

/// The first enemy your units see after a lull: the nearest of your units
/// calls it out.
#[allow(clippy::type_complexity)]
fn call_contact(
    mut commands: Commands,
    time: Res<Time<Real>>,
    fog: Res<crate::fog::Fog>,
    mut contact: ResMut<Contact>,
    units: Query<(Entity, &Faction, &Transform), (With<Unit>, Without<crate::fog::Dormant>, Without<crate::models::Dying>)>,
) {
    let player = crate::selection::PLAYER_FACTION;
    let seen = units
        .iter()
        .filter(|(_, f, t)| crate::combat::hostile(player, **f) && fog.sees(t.translation))
        .map(|(_, _, t)| t.translation)
        .collect::<Vec<_>>();
    if seen.is_empty() {
        return;
    }
    let now = time.elapsed_secs();
    let lull = contact.last_seen.is_none_or(|t| now - t > CONTACT_COOLDOWN);
    contact.last_seen = Some(now);
    if !lull {
        return;
    }
    // Whoever's closest to any of them.
    let spotter = units
        .iter()
        .filter(|(_, f, _)| **f == player)
        .map(|(e, _, t)| (e, seen.iter().map(|p| crate::combat::flat_dist(*p, t.translation)).fold(f32::MAX, f32::min)))
        .min_by(|a, b| a.1.total_cmp(&b.1));
    if let Some((e, _)) = spotter {
        say(&mut commands, e, ENEMY_SPOTTED, 2.5);
    }
}

/// The opening scene is playing: you can look but not give orders.
#[derive(Resource, Default)]
pub struct Cutscene {
    pub active: bool,
}

/// The opening ambush scene (times in game seconds; 1x runs at `BASE_SPEED`).
#[derive(Component)]
struct Intro {
    t: f32,
    staged: bool,
    shouted: bool,
    /// When the last Blue fell (the scene is over).
    done_at: Option<f32>,
    spoke: bool,
}

/// One of the Reds still fighting when the commander arrives: goes down at
/// `falls_at` (if the Blues haven't got him already), not before.
#[derive(Component)]
struct DoomedRed {
    falls_at: f32,
}

/// One of the Blues still fighting. Only `early` can be killed before the
/// last Red falls; the rest are the commander's to finish.
#[derive(Component)]
struct LastBlue {
    early: bool,
}

/// "Ambush!" this far in (game seconds).
const SHOUT_AT: f32 = 0.35 * BASE_SPEED;
/// When each of the three Reds goes down.
const RED_FALLS: [f32; 3] = [1.2 * BASE_SPEED, 2.1 * BASE_SPEED, 3.0 * BASE_SPEED];
/// The commander starts this far back from the fight, running in.
const RUN_IN: f32 = 13.0;
/// Give up waiting and hand over after this long, whatever's happened.
const SCENE_MAX: f32 = 20.0 * BASE_SPEED;
/// Pause between the last Blue falling and the commander speaking.
const LINE_DELAY: f32 = 1.0 * BASE_SPEED;

/// A speech bubble above `anchor`.
#[derive(Component)]
pub struct Speech {
    anchor: Entity,
    left: f32,
}

fn start_intro(mut commands: Commands, loading: Option<Res<PendingLoad>>, mut cutscene: ResMut<Cutscene>) {
    // Loading a save drops you straight back in.
    cutscene.active = loading.is_none();
    if loading.is_some() {
        return;
    }
    commands.spawn((Intro { t: 0.0, staged: false, shouted: false, done_at: None, spoke: false }, in_game()));
}

/// A walkable spot at or near `p`.
fn open_spot(map: &MapData, p: Vec3) -> Vec3 {
    let p = map.clamp(p);
    for r in 0..4 {
        for dz in -r..=r {
            for dx in -r..=r {
                let q = p + Vec3::new(dx as f32, 0.0, dz as f32);
                if map.walkable(map.tile_of(q)) {
                    return Vec3::new(q.x, map.height_at(q.x, q.z), q.z);
                }
            }
        }
    }
    p
}

/// Turn to face `p`.
fn facing(from: Vec3, p: Vec3) -> Quat {
    Quat::from_rotation_y((-(p.x - from.x)).atan2(-(p.z - from.z)))
}

#[allow(clippy::too_many_arguments, clippy::type_complexity)]
fn run_intro(
    mut commands: Commands,
    time: Res<Time>,
    mut meshes: ResMut<Assets<Mesh>>,
    mut materials: ResMut<Assets<StandardMaterial>>,
    map: Res<MapData>,
    layout: Res<crate::level::LevelLayout>,
    mut cutscene: ResMut<Cutscene>,
    mut intro: Query<(Entity, &mut Intro)>,
    mut heroes: Query<(Entity, &Unit, &Faction, &mut Transform)>,
    reds: Query<(Entity, &DoomedRed), With<Unit>>,
    blues: Query<(), (With<LastBlue>, With<Unit>)>,
) {
    let Ok((ie, mut intro)) = intro.single_mut() else {
        return;
    };
    // The first frames of a level can be slow while everything is built.
    intro.t += time.delta_secs().min(BASE_SPEED / 30.0);
    let t = intro.t;
    let ambush = layout.hero_start;
    // Where the attack came from (the Blue dead lie that way).
    let ne = Vec3::new(1.0, 0.0, -1.0).normalize();

    if !intro.staged {
        intro.staged = true;
        // The commander, running in from the south-west.
        let stand = open_spot(&map, ambush - ne * 0.8);
        if let Some((hero, _, _, mut ht)) = heroes.iter_mut().find(|(_, u, f, _)| u.kind == UnitKind::Hero && **f == Faction::Red) {
            let from = open_spot(&map, ambush - ne * RUN_IN);
            ht.translation = from;
            ht.rotation = facing(from, stand);
            if let Some(path) = crate::units::plan_path(&map, from, stand) {
                commands.entity(hero).insert(path);
            }
        }
        // The last of the Reds, wounded, round the wreck...
        let foes_at = ambush + ne * 5.5;
        let side = Vec3::new(ne.z, 0.0, -ne.x);
        for (k, (off, hp)) in [(-1.3, 2.5), (0.2, 2.0), (1.5, 2.8)].into_iter().enumerate() {
            let p = open_spot(&map, ambush + side * off + ne * 0.6);
            let e = spawn_unit(&mut commands, &mut meshes, &mut materials, &map, UnitKind::Infantry, Faction::Red, p.x, p.z);
            commands.entity(e).insert((
                Transform::from_translation(p).with_rotation(facing(p, foes_at)).with_scale(Vec3::splat(crate::units::unit_scale(UnitKind::Infantry))),
                Health { current: hp, max: UnitKind::Infantry.max_hp() },
                crate::morale::Shaken,
                DoomedRed { falls_at: RED_FALLS[k] },
            ));
        }
        // ...and the last of the Blues, wounded too.
        for (k, (off, hp)) in [(-1.8, 2.5), (-0.6, 2.0), (0.7, 2.5), (1.9, 2.0)].into_iter().enumerate() {
            let p = open_spot(&map, foes_at + side * off + ne * (k % 2) as f32 * 0.6);
            let e = crate::level::spawn_enemy(&mut commands, &mut meshes, &mut materials, &map, UnitKind::Infantry, p, p);
            commands.entity(e).insert((
                Transform::from_translation(p).with_rotation(facing(p, ambush)).with_scale(Vec3::splat(crate::units::unit_scale(UnitKind::Infantry))),
                Health { current: hp, max: UnitKind::Infantry.max_hp() },
                crate::morale::Shaken,
                LastBlue { early: k == 1 },
            ));
        }
        return;
    }

    if !intro.shouted && t >= SHOUT_AT {
        intro.shouted = true;
        if let Some((e, _)) = reds.iter().next() {
            say(&mut commands, e, "Ambush!", 2.0);
        }
    }

    // Over once the last Blue is down (or it's dragged on too long).
    if intro.done_at.is_none() && ((blues.is_empty() && reds.is_empty()) || t > SCENE_MAX) {
        intro.done_at = Some(t);
        cutscene.active = false;
    }
    if let Some(done) = intro.done_at {
        if !intro.spoke && t >= done + LINE_DELAY {
            intro.spoke = true;
            if let Some((hero, ..)) = heroes.iter().find(|(_, u, f, _)| u.kind == UnitKind::Hero && **f == Faction::Red) {
                say(&mut commands, hero, INTRO_LINE, 4.5);
            }
            commands.entity(ie).despawn();
        }
    }
}

/// Keeps the scene on script: the Reds fall on cue and not before, the
/// Blues hold on until the last Red is down (then the commander can finish
/// them), and the commander comes through unhurt. (Runs between the shots
/// landing and the dead being taken away.)
#[allow(clippy::type_complexity)]
fn script_ambush(
    cutscene: Res<Cutscene>,
    intro: Query<&Intro>,
    mut units: Query<(&Unit, &Faction, &mut Health, Option<&DoomedRed>, Option<&LastBlue>)>,
) {
    if !cutscene.active {
        return;
    }
    let Ok(intro) = intro.single() else { return };
    let t = intro.t;
    let reds_left = units.iter().any(|(_, _, hp, red, _)| red.is_some() && hp.current > 0.0);
    for (unit, faction, mut hp, red, blue) in &mut units {
        if unit.kind == UnitKind::Hero && *faction == Faction::Red {
            hp.current = hp.max;
        } else if let Some(red) = red {
            if hp.current > 0.0 {
                hp.current = if t >= red.falls_at { 0.0 } else { hp.current.max(0.5) };
            }
        } else if let Some(blue) = blue {
            if hp.current > 0.0 && !blue.early && reds_left {
                hp.current = hp.current.max(0.5);
            }
        }
    }
}

/// During the opening scene: no clicking (select, move, attack, minimap)
/// and no order keys. The camera keys and the menu still work.
fn block_orders(cutscene: Res<Cutscene>, mut mouse: ResMut<ButtonInput<MouseButton>>, mut keys: ResMut<ButtonInput<KeyCode>>) {
    if !cutscene.active {
        return;
    }
    mouse.reset_all();
    for k in [KeyCode::KeyT, KeyCode::KeyG, KeyCode::KeyO, KeyCode::KeyC, KeyCode::KeyB, KeyCode::ControlLeft, KeyCode::ControlRight, KeyCode::ShiftLeft, KeyCode::ShiftRight] {
        keys.reset(k);
    }
}

/// Show `text` in a bubble above `anchor` for `seconds`.
pub fn say(commands: &mut Commands, anchor: Entity, text: &str, seconds: f32) {
    commands
        .spawn((
            Node {
                position_type: PositionType::Absolute,
                padding: UiRect::axes(Val::Px(10.0), Val::Px(6.0)),
                border: UiRect::all(Val::Px(2.0)),
                ..default()
            },
            BackgroundColor(Color::srgba(0.96, 0.95, 0.90, 0.92)),
            BorderColor::all(Color::srgb(0.15, 0.15, 0.17)),
            // Hidden until placed, so it doesn't flash in the corner.
            Visibility::Hidden,
            GlobalZIndex(20),
            Speech { anchor, left: seconds },
            in_game(),
        ))
        .with_children(|p| {
            p.spawn((
                Text::new(text),
                TextFont {
                    font_size: 17.0,
                    ..default()
                },
                TextColor(Color::srgb(0.08, 0.08, 0.1)),
            ));
        });
}

/// Keep each bubble above its speaker's head; remove it when time's up.
fn place_speech(
    level: Res<crate::state::CurrentLevel>,
    mut commands: Commands,
    time: Res<Time<Real>>,
    camera: Single<(&Camera, &GlobalTransform), With<RtsCamera>>,
    anchors: Query<&GlobalTransform>,
    mut bubbles: Query<(Entity, &mut Speech, &mut Node, &mut Visibility, &ComputedNode)>,
) {
    let (camera, cam_t) = *camera;
    for (e, mut speech, mut node, mut vis, computed) in &mut bubbles {
        speech.left -= time.delta_secs();
        let Ok(anchor) = anchors.get(speech.anchor) else {
            commands.entity(e).despawn();
            continue;
        };
        if speech.left <= 0.0 {
            commands.entity(e).despawn();
            continue;
        }
        let head = anchor.translation() + Vec3::Y * 1.9;
        let Ok(screen) = camera.world_to_viewport(cam_t, head) else {
            *vis = Visibility::Hidden;
            continue;
        };
        let size = computed.size() * computed.inverse_scale_factor();
        let width = camera.logical_viewport_size().unwrap_or_default().x;
        node.left = Val::Px((screen.x - size.x / 2.0).clamp(6., (width - size.x - 6.).max(6.)));
        let y = screen.y - size.y;
        node.top = Val::Px(if level.tutorial && y < 180. { (screen.y + 150.).max(182.) } else { y });
        // Wait one frame for the layout to measure the bubble before showing it.
        if size.x > 0.0 && *vis != Visibility::Inherited {
            *vis = Visibility::Inherited;
        }
    }
}

#[cfg(test)]
mod tests {
    use super::*;

    #[test]
    fn commander_can_run_in_to_the_ambush() {
        let (map, layout) = crate::level::generate_level1(crate::map::MAP_SIZE, crate::level::LEVEL1_SEED);
        let ne = Vec3::new(1.0, 0.0, -1.0).normalize();
        let from = open_spot(&map, layout.hero_start - ne * RUN_IN);
        let stand = open_spot(&map, layout.hero_start - ne * 0.8);
        assert!(crate::units::plan_path(&map, from, stand).is_some());
        assert!(crate::combat::flat_dist(from, stand) > 8.0, "starts too close: {from} -> {stand}");
    }
}

