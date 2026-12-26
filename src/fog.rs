//! Fog of war.
//!
//! Every tile is unexplored (black), explored (dim: you've seen it before) or
//! visible (one of your units can see it right now). Height does not block
//! sight. The fog darkens the terrain mesh's vertex colours, interpolated
//! between tiles for soft edges; each tile fades smoothly towards its target.
//!
//! Friendly squads start "dormant" in the fog. The moment any member is seen,
//! the whole squad joins you, and a circle around them is revealed with a
//! little flash.

use bevy::mesh::VertexAttributeValues;
use bevy::prelude::*;

use crate::map::{MapData, TerrainMesh};
use crate::selection::PLAYER_FACTION;
use crate::state::{AppState, SetupSet, in_game};
use crate::story::{FOUND_BY_HERO, FOUND_BY_SQUAD, say};
use crate::units::{Faction, Unit, UnitKind};

pub struct FogPlugin;

impl Plugin for FogPlugin {
    fn build(&self, app: &mut App) {
        app.add_systems(OnEnter(AppState::InGame), reset_fog.in_set(SetupSet::Fog))
            .add_systems(
                Update,
                (
                    update_vision,
                    discover_squads,
                    show_explored_objects,
                    show_units_in_vision,
                    shade_terrain,
                    animate_reveal_rings,
                    deliver_news,
                )
                    .chain()
                    .run_if(in_state(AppState::InGame)),
            );
    }
}

fn reset_fog(mut commands: Commands, map: Res<MapData>) {
    commands.insert_resource(Fog::new(map.size));
}

/// Brightness of explored-but-not-currently-visible ground.
const EXPLORED_SHADE: f32 = 0.38;
/// Extra tiles revealed around a newly discovered squad.
const SQUAD_REVEAL_MARGIN: f32 = 2.0;

#[derive(Resource)]
pub struct Fog {
    pub size: usize,
    pub explored: Vec<bool>,
    pub visible: Vec<bool>,
    /// Current displayed brightness per tile, easing towards its target.
    shade: Vec<f32>,
    /// Auto-reveal cheat (Settings): everything shows as if in sight. The
    /// real explored/visible state underneath is kept (and saved) as normal.
    pub cheat: bool,
    /// Tiles always in sight, whoever's near (the tutorial clears the fog
    /// everywhere but where it's being taught). Empty: none.
    pub lit: Vec<bool>,
}

impl Fog {
    fn new(size: usize) -> Self {
        Self {
            size,
            explored: vec![false; size * size],
            visible: vec![false; size * size],
            shade: vec![0.0; size * size],
            cheat: false,
            lit: Vec::new(),
        }
    }

    /// Smoothly interpolated fog brightness at a world point (between tile centres).
    fn sample_shade(&self, x: f32, z: f32) -> f32 {
        let n = self.size as i32;
        let (fx, fz) = (x - 0.5, z - 0.5);
        let (x0, z0) = (fx.floor() as i32, fz.floor() as i32);
        let (tx, tz) = (fx - x0 as f32, fz - z0 as f32);
        let at = |x: i32, z: i32| {
            let (x, z) = (x.clamp(0, n - 1), z.clamp(0, n - 1));
            self.shade[z as usize * self.size + x as usize]
        };
        let top = at(x0, z0) * (1.0 - tx) + at(x0 + 1, z0) * tx;
        let bottom = at(x0, z0 + 1) * (1.0 - tx) + at(x0 + 1, z0 + 1) * tx;
        top * (1.0 - tz) + bottom * tz
    }

    fn index(&self, x: f32, z: f32) -> Option<usize> {
        let (tx, tz) = (x.floor() as i32, z.floor() as i32);
        let n = self.size as i32;
        (tx >= 0 && tz >= 0 && tx < n && tz < n).then(|| tz as usize * self.size + tx as usize)
    }

    /// Shown to the player as in sight (always, with the auto-reveal cheat).
    pub fn is_visible(&self, p: Vec3) -> bool {
        self.cheat || self.sees(p)
    }

    pub fn is_explored(&self, p: Vec3) -> bool {
        self.cheat || self.index(p.x, p.z).is_some_and(|i| self.explored[i])
    }

    /// Really in sight of one of your units, cheat or not: for finding
    /// squads and picking targets, so the cheat doesn't change the game.
    pub fn sees(&self, p: Vec3) -> bool {
        self.index(p.x, p.z).is_some_and(|i| self.visible[i])
    }

    /// Mark every tile within `radius` of `center` as seen. With `now`, they
    /// also count as visible this frame.
    pub fn reveal_circle(&mut self, center: Vec3, radius: f32, now: bool) {
        let n = self.size as i32;
        let r = radius.ceil() as i32;
        let (cx, cz) = (center.x.floor() as i32, center.z.floor() as i32);
        for tz in (cz - r).max(0)..=(cz + r).min(n - 1) {
            for tx in (cx - r).max(0)..=(cx + r).min(n - 1) {
                let d = Vec2::new(tx as f32 + 0.5 - center.x, tz as f32 + 0.5 - center.z);
                if d.length() <= radius {
                    let i = tz as usize * self.size + tx as usize;
                    self.explored[i] = true;
                    if now {
                        self.visible[i] = true;
                    }
                }
            }
        }
    }
}

/// A friendly unit still waiting in the fog to be found.
#[derive(Component)]
pub struct Dormant {
    pub squad: usize,
}

/// Says this, instead of the usual greeting, when its squad is found.
#[derive(Component)]
pub struct FoundLine(pub &'static str);

/// Once found, a soldier with news gives it when one of yours comes near.
const NEWS_RANGE: f32 = 7.0;

fn deliver_news(
    mut commands: Commands,
    tellers: Query<(Entity, &Transform, &FoundLine), Without<Dormant>>,
    listeners: Query<(Entity, &Faction, &Transform), (With<Unit>, Without<Dormant>)>,
) {
    for (e, t, line) in &tellers {
        let near = listeners.iter().any(|(le, f, lt)| {
            le != e && *f == PLAYER_FACTION && lt.translation.distance(t.translation) <= NEWS_RANGE
        });
        if near {
            say(&mut commands, e, line.0, 7.0);
            commands.entity(e).remove::<FoundLine>();
        }
    }
}

/// Scenery that stays hidden until its tile has been explored.
#[derive(Component)]
pub struct RevealOnExplore;

/// Expanding ring shown when a squad is discovered.
#[derive(Component)]
struct RevealRing {
    age: f32,
    radius: f32,
    material: Handle<StandardMaterial>,
}

/// Units that give the player vision: the player's own, non-dormant units.
fn update_vision(
    mut fog: ResMut<Fog>,
    settings: Res<crate::state::Settings>,
    // Plain Transform (units are top-level entities): GlobalTransform isn't
    // filled in yet on the frame a level is spawned.
    units: Query<(&Unit, &Faction, &Transform), Without<Dormant>>,
) {
    if fog.cheat != settings.auto_reveal {
        fog.cheat = settings.auto_reveal;
    }
    fog.visible.fill(false);
    if !fog.lit.is_empty() {
        let fog = &mut *fog;
        for (i, lit) in fog.lit.iter().enumerate() {
            if *lit {
                fog.visible[i] = true;
                fog.explored[i] = true;
            }
        }
    }
    for (unit, faction, transform) in &units {
        if *faction == PLAYER_FACTION {
            fog.reveal_circle(transform.translation, unit.kind.fog_radius(), true);
        }
    }
}

fn discover_squads(
    mut commands: Commands,
    mut fog: ResMut<Fog>,
    mut meshes: ResMut<Assets<Mesh>>,
    mut materials: ResMut<Assets<StandardMaterial>>,
    dormant: Query<(Entity, &Dormant, &Transform, Option<&FoundLine>)>,
    settings: Res<crate::state::Settings>,
    seers: Query<(&Unit, &Faction, &Transform), Without<Dormant>>,
    map: Res<MapData>,
) {
    // Which squads have at least one member in sight?
    let mut found: Vec<usize> = dormant
        .iter()
        .filter(|(_, _, t, _)| settings.auto_discover || fog.sees(t.translation))
        .map(|(_, d, _, _)| d.squad)
        .collect();
    found.sort_unstable();
    found.dedup();

    for squad in found {
        let members: Vec<(Entity, Vec3)> = dormant
            .iter()
            .filter(|(_, d, _, _)| d.squad == squad)
            .map(|(e, _, t, _)| (e, t.translation))
            .collect();
        // Someone with something to say?
        let news = dormant
            .iter()
            .filter(|(_, d, _, _)| d.squad == squad)
            .find_map(|(e, _, _, line)| line.map(|l| (e, l.0)));
        let center = members.iter().map(|(_, p)| *p).sum::<Vec3>() / members.len() as f32;
        let spread = members
            .iter()
            .map(|(_, p)| p.distance(center))
            .fold(0.0, f32::max);
        let radius = spread + SQUAD_REVEAL_MARGIN;

        for (e, _) in &members {
            commands.entity(*e).remove::<Dormant>();
        }

        // Who found them? The hero gets a salute; anyone else, a regroup.
        let by_hero = seers.iter().any(|(u, f, t)| {
            u.kind == UnitKind::Hero
                && *f == PLAYER_FACTION
                && members.iter().any(|(_, p)| t.translation.distance(*p) <= u.kind.fog_radius() + 0.5)
        });
        let line = if by_hero { FOUND_BY_HERO } else { FOUND_BY_SQUAD };
        // (Someone with news waits to give it until you're close: see `deliver_news`.)
        if let Some((speaker, _)) = members.first().filter(|_| news.is_none()) {
            say(&mut commands, *speaker, line, 4.0);
        }
        fog.reveal_circle(center, radius, true);

        // The "discovery" flash: a gold ring sweeping out to the reveal edge.
        let material = materials.add(StandardMaterial {
            base_color: Color::srgba(1.0, 0.85, 0.3, 0.9),
            emissive: LinearRgba::rgb(2.0, 1.5, 0.4),
            alpha_mode: AlphaMode::Blend,
            unlit: true,
            ..default()
        });
        let ground = map.height_at(center.x, center.z);
        commands.spawn((
            Mesh3d(meshes.add(Torus::new(0.92, 1.0))),
            MeshMaterial3d(material.clone()),
            Transform::from_xyz(center.x, ground + 0.05, center.z).with_scale(Vec3::splat(0.1)),
            RevealRing {
                age: 0.0,
                radius,
                material,
            },
            in_game(),
        ));
        info!("Squad {squad} discovered");
    }
}

fn animate_reveal_rings(
    mut commands: Commands,
    time: Res<Time>,
    mut materials: ResMut<Assets<StandardMaterial>>,
    mut rings: Query<(Entity, &mut RevealRing, &mut Transform)>,
) {
    const DURATION: f32 = 1.2;
    for (e, mut ring, mut transform) in &mut rings {
        ring.age += time.delta_secs();
        let t = (ring.age / DURATION).min(1.0);
        // Ease out: fast at first, settling at the edge.
        let eased = 1.0 - (1.0 - t).powi(3);
        transform.scale = Vec3::new(ring.radius * eased, 1.0, ring.radius * eased).max(Vec3::splat(0.1));
        if let Some(m) = materials.get_mut(&ring.material) {
            m.base_color.set_alpha(0.9 * (1.0 - t));
        }
        if t >= 1.0 {
            commands.entity(e).despawn();
        }
    }
}

fn show_explored_objects(
    mut commands: Commands,
    fog: Res<Fog>,
    mut objects: Query<(Entity, &Transform, &mut Visibility), With<RevealOnExplore>>,
) {
    for (e, transform, mut vis) in &mut objects {
        if fog.is_explored(transform.translation) {
            *vis = Visibility::Inherited;
            commands.entity(e).remove::<RevealOnExplore>();
        }
    }
}

/// Your own units are always shown; everyone else only when in sight.
fn show_units_in_vision(
    fog: Res<Fog>,
    mut units: Query<(&Faction, &Transform, &mut Visibility, Has<Dormant>), With<Unit>>,
) {
    for (faction, transform, mut vis, dormant) in &mut units {
        // Red Alert 2 style: once ground has been explored, anyone standing
        // on it shows. Friendly squads waiting to be found stay hidden until
        // someone actually sees them.
        let own = *faction == PLAYER_FACTION && !dormant;
        // (The auto-reveal cheat shows them too, though they still need finding.)
        let shown = if dormant { fog.cheat } else { fog.is_explored(transform.translation) };
        let want = if own || shown {
            Visibility::Inherited
        } else {
            Visibility::Hidden
        };
        if *vis != want {
            *vis = want;
        }
    }
}

fn shade_terrain(
    time: Res<Time>,
    mut fog: ResMut<Fog>,
    terrain: Option<Res<TerrainMesh>>,
    mut meshes: ResMut<Assets<Mesh>>,
) {
    let Some(terrain) = terrain else {
        return;
    };
    let dt = time.delta_secs();
    let fog = &mut *fog;
    let mut changed = false;
    for i in 0..fog.shade.len() {
        let target = if fog.cheat || fog.visible[i] {
            1.0
        } else if fog.explored[i] {
            EXPLORED_SHADE
        } else {
            0.0
        };
        let cur = fog.shade[i];
        if (cur - target).abs() < 0.004 {
            if cur != target {
                fog.shade[i] = target;
                changed = true;
            }
            continue;
        }
        // Reveal quickly, fade back to shroud more slowly.
        let rate = if target > cur { 5.0 } else { 1.5 };
        fog.shade[i] = cur + (target - cur) * (rate * dt).min(1.0);
        changed = true;
    }
    if !changed {
        return;
    }
    let Some(mesh) = meshes.get_mut(&terrain.mesh) else {
        return;
    };
    let Some(VertexAttributeValues::Float32x4(colors)) = mesh.attribute_mut(Mesh::ATTRIBUTE_COLOR) else {
        return;
    };
    // Explored-but-not-visible ground is also a little desaturated, like old memories.
    for ((out, base), xz) in colors.iter_mut().zip(&terrain.base_colors).zip(&terrain.vertex_xz) {
        let s = fog.sample_shade(xz[0], xz[1]);
        let grey = (base[0] + base[1] + base[2]) / 3.0;
        let sat = (s / 1.0).clamp(0.0, 1.0).powf(0.5).max(0.6);
        for c in 0..3 {
            out[c] = (grey + (base[c] - grey) * sat) * s;
        }
    }
}
