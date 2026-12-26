//! Game-wide state: which screen we're on, settings, campaign progress.

use std::fs;

use bevy::prelude::*;
use bevy::render::renderer::RenderAdapterInfo;
use serde::{Deserialize, Serialize};

use crate::units::Faction;

pub struct StatePlugin;

impl Plugin for StatePlugin {
    fn build(&self, app: &mut App) {
        app.init_state::<AppState>()
            .insert_resource(Progress::load())
            .init_resource::<CurrentLevel>()
            .init_resource::<Paused>()
            .configure_sets(
                OnEnter(AppState::InGame),
                (
                    SetupSet::Resources,
                    SetupSet::Fog,
                    SetupSet::Spawn,
                    SetupSet::Apply,
                )
                    .chain(),
            )
            .add_systems(PreStartup, load_settings)
            .add_systems(OnEnter(AppState::Loading), finish_loading)
            .add_systems(OnExit(AppState::InGame), unpause);
    }
}

#[derive(States, Debug, Clone, Copy, PartialEq, Eq, Hash, Default)]
pub enum AppState {
    #[default]
    MainMenu,
    LevelSelect,
    Settings,
    LoadMenu,
    /// A one-frame stop on the way into a level, so a level can be
    /// restarted or loaded while one is already running.
    Loading,
    InGame,
}

/// The order things are set up when a level starts.
#[derive(SystemSet, Debug, Clone, PartialEq, Eq, Hash)]
pub enum SetupSet {
    /// Generate the map and level layout.
    Resources,
    /// Fresh fog of war for the map.
    Fog,
    /// Spawn terrain, units, camera, UI...
    Spawn,
    /// Apply a loaded save game on top.
    Apply,
}

/// Tag for entities that belong to a level and go away when you leave it.
pub fn in_game() -> DespawnOnExit<AppState> {
    DespawnOnExit(AppState::InGame)
}

fn finish_loading(mut next: ResMut<NextState<AppState>>) {
    next.set(AppState::InGame);
}

/// Is the game paused (pause menu open, or level won)?
#[derive(Resource, Default)]
pub struct Paused(pub bool);

pub fn not_paused(paused: Res<Paused>) -> bool {
    !paused.0
}

fn unpause(mut paused: ResMut<Paused>, mut time: ResMut<Time<Virtual>>) {
    paused.0 = false;
    time.unpause();
}

// ---------------------------------------------------------------- campaign

pub const LEVELS_PER_CAMPAIGN: usize = 10;

/// Mission names per faction. Only Red's first mission is built so far.
pub fn mission_name(faction: Faction, index: usize) -> &'static str {
    match faction {
        Faction::Red => [
            "Ambush",
            "Mission 2",
            "Mission 3",
            "Mission 4",
            "Mission 5",
            "Mission 6",
            "Mission 7",
            "Mission 8",
            "Mission 9",
            "Mission 10",
        ][index.min(9)],
        _ => "Coming soon",
    }
}

/// Is this mission built yet?
pub fn mission_exists(faction: Faction, index: usize) -> bool {
    faction == Faction::Red && index == 0
}

pub fn faction_playable(faction: Faction) -> bool {
    faction == Faction::Red
}

/// Which mission is being (or about to be) played.
#[derive(Resource, Clone, Copy, Debug, Serialize, Deserialize)]
pub struct CurrentLevel {
    pub faction: Faction,
    pub index: usize,
    /// The training range instead of a mission (see tutorial.rs).
    #[serde(default)]
    pub tutorial: bool,
}

/// Run conditions: playing a campaign mission, or the tutorial.
pub fn in_mission(level: Res<CurrentLevel>) -> bool {
    !level.tutorial
}

pub fn in_tutorial(level: Res<CurrentLevel>) -> bool {
    level.tutorial
}

impl Default for CurrentLevel {
    fn default() -> Self {
        Self {
            faction: Faction::Red,
            index: 0,
            tutorial: false,
        }
    }
}

/// Missions completed, saved to progress.json.
#[derive(Resource, Default, Serialize, Deserialize)]
#[serde(default)]
pub struct Progress {
    pub completed: Vec<(Faction, usize)>,
    /// Tutorial stations passed so far (it picks up from the next one).
    pub tutorial_station: usize,
    pub tutorial_done: bool,
}

const PROGRESS_FILE: &str = "progress.json";

impl Progress {
    fn load() -> Self {
        fs::read_to_string(PROGRESS_FILE)
            .ok()
            .and_then(|s| serde_json::from_str(&s).ok())
            .unwrap_or_default()
    }

    pub fn save(&self) {
        if let Ok(s) = serde_json::to_string_pretty(self) {
            let _ = fs::write(PROGRESS_FILE, s);
        }
    }

    pub fn is_completed(&self, faction: Faction, index: usize) -> bool {
        self.completed.contains(&(faction, index))
    }

    /// Mission 1 is always open; each later one opens when the previous is done.
    pub fn is_unlocked(&self, faction: Faction, index: usize) -> bool {
        index == 0 || self.is_completed(faction, index - 1)
    }

    pub fn complete(&mut self, faction: Faction, index: usize) {
        if !self.is_completed(faction, index) {
            self.completed.push((faction, index));
            self.save();
        }
    }
}

// ---------------------------------------------------------------- settings

#[derive(Resource, Clone, Serialize, Deserialize)]
#[serde(default)]
pub struct Settings {
    /// No shadows or anti-aliasing: for slow or software graphics.
    pub low_graphics: bool,
    /// Scroll the camera when the mouse touches the screen edge.
    pub edge_scroll: bool,
    /// Camera scroll speed multiplier.
    pub scroll_speed: f32,
    pub show_fps: bool,
    /// Ctrl + click a tree to have the selected units shoot it down.
    pub force_attack: bool,
    /// Shift + right click to queue waypoints.
    pub multi_path: bool,
    /// How often each crate reward turns up: 0 = off, 1 (rare) to 4
    /// (common). A reward's chance is its weight over the total, so 1,1,1,1
    /// and 4,4,4,4 both mean an even split.
    pub crate_weights: CrateWeights,
    /// Cheat for testing: lift the fog of war over the whole map.
    pub auto_reveal: bool,
    /// Cheat for testing: every hidden squad joins you from the start.
    pub auto_discover: bool,
    /// Real seconds (at 1x speed) between crate drops.
    pub crate_interval: u32,
    /// Most crates lying around at once.
    pub max_crates: u32,
}

pub const CRATE_INTERVAL_STEP: u32 = 15;
pub const CRATE_INTERVAL_RANGE: (u32, u32) = (15, 300);
pub const MAX_CRATES_RANGE: (u32, u32) = (1, 30);

/// The kinds of crate reward.
#[derive(Clone, Copy, PartialEq, Eq, Debug)]
pub enum CrateReward {
    Reinforcements,
    Grenades,
    Heal,
    Recon,
    Promotion,
    Credits,
}

impl CrateReward {
    pub const ALL: [CrateReward; 6] = [
        CrateReward::Reinforcements,
        CrateReward::Grenades,
        CrateReward::Heal,
        CrateReward::Recon,
        CrateReward::Promotion,
        CrateReward::Credits,
    ];

    pub fn name(self) -> &'static str {
        match self {
            CrateReward::Reinforcements => "Reinforcements",
            CrateReward::Grenades => "Grenades",
            CrateReward::Heal => "Medkit",
            CrateReward::Recon => "Recon map",
            CrateReward::Promotion => "Promotion",
            CrateReward::Credits => "Credits",
        }
    }
}

/// Highest crate weight.
pub const MAX_CRATE_WEIGHT: u8 = 4;

#[derive(Clone, Copy, Serialize, Deserialize, PartialEq, Debug)]
#[serde(default)]
pub struct CrateWeights {
    pub reinforcements: u8,
    pub grenades: u8,
    pub heal: u8,
    pub recon: u8,
    pub promotion: u8,
    pub credits: u8,
}

impl Default for CrateWeights {
    fn default() -> Self {
        // Reinforcements most common; credits off (nothing to buy yet).
        Self { reinforcements: 4, grenades: 2, heal: 1, recon: 1, promotion: 1, credits: 0 }
    }
}

impl CrateWeights {
    pub fn get(&self, r: CrateReward) -> u8 {
        match r {
            CrateReward::Reinforcements => self.reinforcements,
            CrateReward::Grenades => self.grenades,
            CrateReward::Heal => self.heal,
            CrateReward::Recon => self.recon,
            CrateReward::Promotion => self.promotion,
            CrateReward::Credits => self.credits,
        }
    }

    pub fn set(&mut self, r: CrateReward, w: u8) {
        let w = w.min(MAX_CRATE_WEIGHT);
        match r {
            CrateReward::Reinforcements => self.reinforcements = w,
            CrateReward::Grenades => self.grenades = w,
            CrateReward::Heal => self.heal = w,
            CrateReward::Recon => self.recon = w,
            CrateReward::Promotion => self.promotion = w,
            CrateReward::Credits => self.credits = w,
        }
    }

    pub fn total(&self) -> u32 {
        CrateReward::ALL.iter().map(|r| self.get(*r) as u32).sum()
    }

    /// This reward's share, 0..1.
    pub fn chance(&self, r: CrateReward) -> f32 {
        let total = self.total();
        if total == 0 { 0.0 } else { self.get(r) as f32 / total as f32 }
    }

    /// Pick a reward for a roll in 0..1, leaving out any in `skip`.
    pub fn pick(&self, roll: f32, skip: &[CrateReward]) -> Option<CrateReward> {
        let live: Vec<(CrateReward, u32)> = CrateReward::ALL
            .iter()
            .filter(|r| !skip.contains(r))
            .map(|r| (*r, self.get(*r) as u32))
            .filter(|(_, w)| *w > 0)
            .collect();
        let total: u32 = live.iter().map(|(_, w)| w).sum();
        if total == 0 {
            return None;
        }
        let mut x = roll.clamp(0.0, 0.9999) * total as f32;
        for (r, w) in &live {
            if x < *w as f32 {
                return Some(*r);
            }
            x -= *w as f32;
        }
        live.last().map(|(r, _)| *r)
    }
}

impl Default for Settings {
    fn default() -> Self {
        Self {
            low_graphics: false,
            edge_scroll: true,
            scroll_speed: 1.0,
            show_fps: false,
            force_attack: true,
            multi_path: true,
            crate_weights: CrateWeights::default(),
            auto_reveal: false,
            auto_discover: false,
            crate_interval: 90,
            max_crates: 10,
        }
    }
}

const SETTINGS_FILE: &str = "settings.json";

impl Settings {
    pub fn save(&self) {
        if let Ok(s) = serde_json::to_string_pretty(self) {
            let _ = fs::write(SETTINGS_FILE, s);
        }
    }
}

fn load_settings(mut commands: Commands, adapter: Option<Res<RenderAdapterInfo>>) {
    let settings = match fs::read_to_string(SETTINGS_FILE)
        .ok()
        .and_then(|s| serde_json::from_str::<Settings>(&s).ok())
    {
        Some(s) => s,
        None => {
            // First run: pick low graphics automatically on a software renderer.
            let software = adapter.is_some_and(|a| format!("{:?}", a.device_type) == "Cpu");
            let s = Settings {
                low_graphics: software,
                ..default()
            };
            s.save();
            s
        }
    };
    commands.insert_resource(settings);
}

#[cfg(test)]
mod crate_weight_tests {
    use super::*;

    #[test]
    fn even_weights_split_evenly_and_off_means_never() {
        let w = CrateWeights { reinforcements: 4, grenades: 4, heal: 4, recon: 4, promotion: 0, credits: 0 };
        let v = CrateWeights { reinforcements: 1, grenades: 1, heal: 1, recon: 1, promotion: 0, credits: 0 };
        for r in CrateReward::ALL {
            assert!((w.chance(r) - v.chance(r)).abs() < 1e-6);
        }
        assert_eq!(w.chance(CrateReward::Credits), 0.0);
        let mut counts = [0; 6];
        for i in 0..1000 {
            let r = w.pick(i as f32 / 1000.0, &[]).unwrap();
            counts[CrateReward::ALL.iter().position(|x| *x == r).unwrap()] += 1;
        }
        assert_eq!(counts, [250, 250, 250, 250, 0, 0]);
        // Skipping a full grenade pouch.
        assert_ne!(w.pick(0.3, &[CrateReward::Grenades]), Some(CrateReward::Grenades));
        assert_eq!(CrateWeights { reinforcements: 0, grenades: 0, heal: 0, recon: 0, promotion: 0, credits: 0 }.pick(0.5, &[]), None);
    }
}

