//! Save and load games: three slots, stored as JSON in the `saves/` folder.
//!
//! A save records which mission, every unit (position, facing, health,
//! whether it's still waiting in the fog, whether it's selected), the
//! explored fog of war, and the camera. The map itself isn't saved: it is
//! regenerated from the mission's fixed seed.

use std::fs;
use std::path::PathBuf;
use std::time::{SystemTime, UNIX_EPOCH};

use bevy::camera::ScalingMode;
use bevy::prelude::*;
use serde::{Deserialize, Serialize};

use crate::camera::RtsCamera;
use crate::crates::Credits;
use crate::enemy::EnemyAi;
use crate::fog::{Dormant, Fog};
use crate::level::{LevelOutcome, spawn_enemy};
use crate::map::MapData;
use crate::state::{AppState, CurrentLevel, SetupSet, mission_name};
use crate::units::{Faction, Health, Selected, Unit, UnitKind, spawn_unit, unit_scale};

pub struct SavePlugin;

impl Plugin for SavePlugin {
    fn build(&self, app: &mut App) {
        app.init_resource::<SaveRequest>()
            .init_resource::<SaveMessage>()
            .add_systems(OnEnter(AppState::InGame), apply_pending_load.in_set(SetupSet::Apply))
            .add_systems(Update, write_save.run_if(in_state(AppState::InGame)));
    }
}

pub const SAVE_SLOTS: usize = 3;
const SAVE_VERSION: u32 = 1;

#[derive(Serialize, Deserialize)]
pub struct SaveGame {
    pub version: u32,
    pub level: CurrentLevel,
    /// Seconds since 1970, when the game was saved.
    pub saved_at: u64,
    pub camera_focus: [f32; 3],
    pub camera_zoom: f32,
    /// One character per tile: '1' explored, '0' not.
    pub explored: String,
    pub units: Vec<SavedUnit>,
    #[serde(default)]
    pub credits: u32,
    #[serde(default)]
    pub grenades: Option<u32>,
}

#[derive(Serialize, Deserialize)]
pub struct SavedUnit {
    pub kind: UnitKind,
    pub faction: Faction,
    pub pos: [f32; 3],
    pub yaw: f32,
    pub hp: f32,
    /// Still hidden in the fog, waiting to be found (squad number).
    pub dormant: Option<usize>,
    pub selected: bool,
    /// For enemy soldiers: the post they guard.
    #[serde(default)]
    pub home: Option<[f32; 3]>,
}

/// A save waiting to be applied when the level starts.
#[derive(Resource)]
pub struct PendingLoad(pub SaveGame);

/// Set by the pause menu: save into this slot this frame.
#[derive(Resource, Default)]
pub struct SaveRequest(pub Option<usize>);

/// Feedback for the player after saving.
#[derive(Resource, Default)]
pub struct SaveMessage(pub Option<String>);

fn slot_path(slot: usize) -> PathBuf {
    PathBuf::from("saves").join(format!("slot{slot}.json"))
}

pub fn read_slot(slot: usize) -> Option<SaveGame> {
    let text = fs::read_to_string(slot_path(slot)).ok()?;
    let save: SaveGame = serde_json::from_str(&text).ok()?;
    (save.version == SAVE_VERSION).then_some(save)
}

fn now() -> u64 {
    SystemTime::now()
        .duration_since(UNIX_EPOCH)
        .map(|d| d.as_secs())
        .unwrap_or(0)
}

/// e.g. "Slot 1: Red 1 - Ambush (saved 5 minutes ago)"
pub fn slot_summary(slot: usize) -> String {
    let Some(save) = read_slot(slot) else {
        return format!("Slot {slot}: empty");
    };
    let ago = now().saturating_sub(save.saved_at);
    let when = match ago {
        0..=59 => "just now".to_string(),
        60..=3599 => format!("{} min ago", ago / 60),
        3600..=86_399 => format!("{} h ago", ago / 3600),
        _ => format!("{} days ago", ago / 86_400),
    };
    format!(
        "Slot {slot}: {:?} {} - {} (saved {when})",
        save.level.faction,
        save.level.index + 1,
        mission_name(save.level.faction, save.level.index)
    )
}

#[allow(clippy::too_many_arguments)]
fn write_save(
    mut request: ResMut<SaveRequest>,
    mut message: ResMut<SaveMessage>,
    current: Res<CurrentLevel>,
    fog: Res<Fog>,
    outcome: Res<LevelOutcome>,
    camera: Single<&RtsCamera>,
    credits: Res<Credits>,
    pouch: Res<crate::grenade::GrenadePouch>,
    units: Query<(&Unit, &Faction, &Transform, &Health, Option<&Dormant>, Has<Selected>, Option<&EnemyAi>)>,
) {
    let Some(slot) = request.0.take() else {
        return;
    };
    if outcome.won || outcome.lost {
        message.0 = Some("The mission is over; nothing to save.".into());
        return;
    }
    let save = SaveGame {
        version: SAVE_VERSION,
        level: *current,
        saved_at: now(),
        camera_focus: camera.focus.to_array(),
        camera_zoom: camera.zoom,
        explored: fog.explored.iter().map(|&e| if e { '1' } else { '0' }).collect(),
        units: units
            .iter()
            .map(|(unit, faction, t, hp, dormant, selected, ai)| SavedUnit {
                kind: unit.kind,
                faction: *faction,
                pos: t.translation.to_array(),
                yaw: t.rotation.to_euler(EulerRot::YXZ).0,
                hp: hp.current,
                dormant: dormant.map(|d| d.squad),
                selected,
                home: ai.map(|a| a.home.to_array()),
            })
            .collect(),
        credits: credits.0,
        grenades: Some(pouch.0),
    };
    let result = fs::create_dir_all("saves")
        .map_err(|e| e.to_string())
        .and_then(|_| serde_json::to_string(&save).map_err(|e| e.to_string()))
        .and_then(|json| fs::write(slot_path(slot), json).map_err(|e| e.to_string()));
    message.0 = Some(match result {
        Ok(()) => format!("Saved to slot {slot}."),
        Err(e) => format!("Couldn't save: {e}"),
    });
}

fn apply_pending_load(
    mut commands: Commands,
    pending: Option<Res<PendingLoad>>,
    mut meshes: ResMut<Assets<Mesh>>,
    mut materials: ResMut<Assets<StandardMaterial>>,
    map: Res<MapData>,
    mut fog: ResMut<Fog>,
    mut camera: Single<(&mut RtsCamera, &mut Projection)>,
    mut credits: ResMut<Credits>,
    mut pouch: ResMut<crate::grenade::GrenadePouch>,
) {
    let Some(pending) = pending else {
        return;
    };
    let save = &pending.0;

    credits.0 = save.credits;
    if let Some(g) = save.grenades {
        pouch.0 = g;
    }
    for u in &save.units {
        let pos = Vec3::from_array(u.pos);
        let e = match u.home {
            Some(home) => spawn_enemy(&mut commands, &mut meshes, &mut materials, &map, u.kind, pos, Vec3::from_array(home)),
            None => spawn_unit(
                &mut commands,
                &mut meshes,
                &mut materials,
                &map,
                u.kind,
                u.faction,
                u.pos[0],
                u.pos[2],
            ),
        };
        let mut entity = commands.entity(e);
        entity.insert(Health {
            current: u.hp,
            max: u.kind.max_hp(),
        });
        if let Some(squad) = u.dormant {
            entity.insert((Dormant { squad }, Visibility::Hidden));
        }
        if u.selected {
            entity.insert(Selected);
        }
        entity.insert(
            Transform::from_xyz(u.pos[0], map.height_at(u.pos[0], u.pos[2]), u.pos[2])
                .with_rotation(Quat::from_rotation_y(u.yaw))
                .with_scale(Vec3::splat(unit_scale(u.kind))),
        );
    }

    for (i, c) in save.explored.chars().enumerate() {
        if i < fog.explored.len() {
            fog.explored[i] = c == '1';
        }
    }

    let (rts, projection) = &mut *camera;
    rts.focus = Vec3::from_array(save.camera_focus);
    rts.zoom = save.camera_zoom;
    if let Projection::Orthographic(o) = projection.as_mut() {
        o.scaling_mode = ScalingMode::FixedVertical {
            viewport_height: save.camera_zoom,
        };
    }

    commands.remove_resource::<PendingLoad>();
}
