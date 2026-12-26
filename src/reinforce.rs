//! Enemy reinforcements.
//!
//! Five minutes (at 1x) into the mission, four machine gunners and two
//! Behemoths turn up at the end of the road on the plateau's east side and
//! take up position there. A countdown shows how long you've got. An enemy
//! falling back has a 1 in 4 chance of getting on the radio (an animation
//! and a callout): if the call goes through, the reinforcements come a
//! minute sooner.

use bevy::prelude::*;

use crate::crates::ToastRequest;
use crate::enemy::{AiState, EnemyAi};
use crate::handheld::{HandAction, HandKind};
use crate::level::{LevelLayout, spawn_enemy};
use crate::map::MapData;
use crate::morale::Fleeing;
use crate::selection::PLAYER_FACTION;
use crate::speed::BASE_SPEED;
use crate::state::{AppState, SetupSet, in_game, not_paused};
use crate::units::{Faction, Unit, UnitKind, plan_path};
use crate::util::GameRng;

pub struct ReinforcePlugin;

impl Plugin for ReinforcePlugin {
    fn build(&self, app: &mut App) {
        use crate::state::in_mission;
        app.add_systems(OnEnter(AppState::InGame), reset_timer.in_set(SetupSet::Resources))
            .add_systems(OnEnter(AppState::InGame), spawn_timer_text.in_set(SetupSet::Spawn).run_if(in_mission))
            .add_systems(
                Update,
                (count_down, radio_in, radio_through).chain().run_if(in_state(AppState::InGame)).run_if(not_paused).run_if(in_mission),
            )
            .add_systems(Update, show_timer.run_if(in_state(AppState::InGame)).run_if(in_mission));
    }
}

/// Real seconds (at 1x) until the reinforcements arrive.
pub const ARRIVE_AFTER: f32 = 300.0;
/// Each radio call that gets through brings them this much sooner.
pub const RADIO_SAVES: f32 = 60.0;
/// Chance a retreating enemy soldier radios in.
pub const RADIO_CHANCE: f32 = 0.25;
/// How long "arrived" stays up on the timer (real seconds).
const ARRIVED_SHOWN: f32 = 10.0;

#[derive(Resource)]
pub struct Reinforcements {
    /// Game seconds to go (`ARRIVE_AFTER * BASE_SPEED` at the start).
    pub left: f32,
    pub arrived: bool,
    /// Game seconds since they arrived.
    since: f32,
}

impl Reinforcements {
    fn new() -> Self {
        Self { left: ARRIVE_AFTER * BASE_SPEED, arrived: false, since: 0.0 }
    }
    /// What the countdown reads.
    pub fn label(&self) -> Option<String> {
        if self.arrived {
            return (self.since < ARRIVED_SHOWN * BASE_SPEED).then(|| "Enemy reinforcements have arrived".to_string());
        }
        let secs = (self.left / BASE_SPEED).ceil().max(0.0) as u32;
        Some(format!("Enemy reinforcements in {}:{:02}", secs / 60, secs % 60))
    }
}

/// Already tried the radio (once per soldier).
#[derive(Component)]
struct Radioed;

#[derive(Component)]
struct TimerText;

fn reset_timer(mut commands: Commands) {
    commands.insert_resource(Reinforcements::new());
}

fn spawn_timer_text(mut commands: Commands) {
    commands.spawn((
        Text::new(""),
        TextFont { font_size: 16.0, ..default() },
        TextColor(Color::srgb(1.0, 0.7, 0.3)),
        TextShadow::default(),
        Node { position_type: PositionType::Absolute, right: Val::Px(10.0), top: Val::Px(170.0), ..default() },
        TimerText,
        in_game(),
    ));
}

fn show_timer(timer: Option<Res<Reinforcements>>, mut text: Single<(&mut Text, &mut Visibility), With<TimerText>>) {
    let label = timer.and_then(|t| t.label());
    let (text, vis) = &mut *text;
    let want = if label.is_some() { Visibility::Inherited } else { Visibility::Hidden };
    if **vis != want {
        **vis = want;
    }
    if let Some(label) = label {
        if text.0 != label {
            text.0 = label;
        }
    }
}

/// The clock runs once the opening scene is over; at zero they arrive.
#[allow(clippy::too_many_arguments)]
fn count_down(
    mut commands: Commands,
    mut meshes: ResMut<Assets<Mesh>>,
    mut materials: ResMut<Assets<StandardMaterial>>,
    time: Res<Time>,
    map: Res<MapData>,
    layout: Res<LevelLayout>,
    cutscene: Res<crate::story::Cutscene>,
    mut timer: ResMut<Reinforcements>,
    mut toast: ResMut<ToastRequest>,
) {
    let dt = time.delta_secs();
    if timer.arrived {
        timer.since += dt;
        return;
    }
    if cutscene.active {
        return;
    }
    timer.left -= dt;
    if timer.left > 0.0 {
        return;
    }
    timer.left = 0.0;
    timer.arrived = true;
    toast.0 = Some("Enemy reinforcements have arrived!".into());
    for (kind, from, to) in arrivals(layout.road) {
        let from = Vec3::new(from.x, map.height_at(from.x, from.z), from.z);
        let to = Vec3::new(to.x, map.height_at(to.x, to.z), to.z);
        let e = spawn_enemy(&mut commands, &mut meshes, &mut materials, &map, kind, from, to);
        // Off up the road to their positions.
        let mut ai = EnemyAi::new(&map, to);
        ai.state = AiState::Return;
        let mut ent = commands.entity(e);
        ent.insert(ai);
        if let Some(path) = plan_path(&map, from, to) {
            ent.insert(path);
        }
    }
}

/// Who arrives, where they come in on the road, and where they take up
/// position round its end: the tanks first, then the gunners.
fn arrivals((edge, end): (Vec3, Vec3)) -> Vec<(UnitKind, Vec3, Vec3)> {
    let along = (end - edge).with_y(0.0).normalize_or(Vec3::NEG_X);
    let across = Vec3::new(-along.z, 0.0, along.x);
    let mut out = Vec::new();
    for (k, side) in [-1.0f32, 1.0].into_iter().enumerate() {
        out.push((UnitKind::Tank, edge + along * (2.0 + 4.0 * k as f32) + across * side * 0.5, end + along * 2.5 + across * side * 2.5));
    }
    for k in 0..4 {
        let row = (k / 2) as f32;
        let side = if k % 2 == 0 { -1.0 } else { 1.0 };
        out.push((
            UnitKind::Gunner,
            edge + along * (10.0 + 1.5 * row) + across * side * 0.6,
            end + along * 5.0 + across * (k as f32 - 1.5) * 1.8,
        ));
    }
    out
}

/// A soldier just starting to fall back may get on the radio.
fn radio_in(
    mut commands: Commands,
    mut rng: ResMut<GameRng>,
    timer: Res<Reinforcements>,
    cutscene: Res<crate::story::Cutscene>,
    retreating: Query<(Entity, &Faction, &Unit, Has<HandAction>), (Added<Fleeing>, Without<Radioed>)>,
) {
    for (e, faction, unit, busy) in &retreating {
        if *faction == PLAYER_FACTION || unit.kind.is_vehicle() {
            continue;
        }
        commands.entity(e).insert(Radioed);
        if timer.arrived || cutscene.active || busy || !rng.0.chance(RADIO_CHANCE) {
            continue;
        }
        commands.entity(e).insert(HandAction::new(HandKind::Radio));
        crate::story::say(&mut commands, e, "Requesting reinforcements!", 2.5);
    }
}

/// A call that got through (the soldier lived to finish it).
fn radio_through(mut timer: ResMut<Reinforcements>, mut toast: ResMut<ToastRequest>, calls: Query<&HandAction>) {
    for act in &calls {
        if act.kind == HandKind::Radio && act.finished && !timer.arrived {
            timer.left = (timer.left - RADIO_SAVES * BASE_SPEED).max(0.01);
            toast.0 = Some("Enemy radioed for help: reinforcements 1 minute sooner!".into());
        }
    }
}

#[cfg(test)]
mod tests {
    use super::*;

    #[test]
    fn countdown_reads_minutes_and_seconds() {
        let mut t = Reinforcements::new();
        assert_eq!(t.label().as_deref(), Some("Enemy reinforcements in 5:00"));
        t.left -= (RADIO_SAVES + 1.5) * BASE_SPEED;
        assert_eq!(t.label().as_deref(), Some("Enemy reinforcements in 3:59"));
        t.arrived = true;
        assert!(t.label().unwrap().contains("arrived"));
    }

    #[test]
    fn reinforcements_are_four_gunners_and_two_tanks() {
        let a = arrivals((Vec3::new(127.5, 2.0, 30.5), Vec3::new(110.5, 2.0, 30.5)));
        assert_eq!(a.iter().filter(|x| x.0 == UnitKind::Gunner).count(), 4);
        assert_eq!(a.iter().filter(|x| x.0 == UnitKind::Tank).count(), 2);
    }
}
