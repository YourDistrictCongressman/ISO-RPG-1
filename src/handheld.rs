//! Things soldiers do with their left hand while the right keeps hold of the
//! rifle: the commander's cigar (heals him), an enemy sentry's cigarette
//! (looks only), and a retreating enemy's radio call (hurries up their
//! reinforcements, see reinforce.rs).
//!
//! The arm itself is posed in models.rs (`HandAction::hand`); this module
//! runs the timing, puts the cigar / cigarette / handset in the hand, makes
//! the tip glow and blows the smoke.

use bevy::prelude::*;

use crate::combat::{UnderFire, Weapon};
use crate::effects::SmokeRequests;
use crate::enemy::EnemyAi;
use crate::models::{Part, PartKind};
use crate::speed::BASE_SPEED;
use crate::state::{AppState, not_paused};
use crate::units::{Health, Path, Unit, UnitKind};
use crate::util::GameRng;

pub struct HandheldPlugin;

impl Plugin for HandheldPlugin {
    fn build(&self, app: &mut App) {
        app.add_systems(
            Update,
            (start_idle_smokes, run_hand_actions, attach_props, clench_props, drop_props, point_props, glow_and_smoke, cool_cigars)
                .chain()
                .run_if(in_state(AppState::InGame))
                .run_if(not_paused),
        );
    }
}

#[derive(Clone, Copy, PartialEq, Eq, Debug)]
pub enum HandKind {
    /// The commander's cigar: 6 seconds, heals him half his full health, then
    /// 30 seconds before the next.
    Cigar,
    /// An enemy sentry's cigarette, now and then, when nothing's going on.
    Cigarette,
    /// Calling in on the radio.
    Radio,
}

impl HandKind {
    /// How long it takes, in real seconds at 1x.
    fn secs(self) -> f32 {
        match self {
            HandKind::Cigar => 6.0,
            HandKind::Cigarette => 9.0,
            HandKind::Radio => 2.5,
        }
    }
    /// Seconds between drags.
    fn drag_every(self) -> f32 {
        match self {
            HandKind::Cigar => 1.6,
            _ => 2.6,
        }
    }
}

/// Doing something with the left hand.
#[derive(Component)]
pub struct HandAction {
    pub kind: HandKind,
    /// Real seconds (at 1x) since it started.
    pub t: f32,
    /// Health at the start and what it climbs to (the cigar).
    heal: Option<(f32, f32)>,
    wisp: f32,
    exhale: bool,
    /// Where the lips were on the last drag (the puff comes out there).
    lips: Vec3,
    /// Set when it ran its course (not cut short).
    pub finished: bool,
    /// The cigar clamped in his teeth: he's started shooting, so both hands
    /// are on the gun (no more drags, and only half what was left heals).
    clenched: bool,
}

/// Waiting for the next cigar: real seconds (at 1x) to go.
#[derive(Component)]
pub struct CigarCooldown {
    pub left: f32,
}

/// Seconds between cigars (counted from when one is finished or put out).
pub const CIGAR_COOLDOWN: f32 = 30.0;

/// Each cigar heals this share of full health (never past full).
pub const CIGAR_HEALS: f32 = 0.5;
/// Hand into place / back on the rifle.
const RAMP: f32 = 0.35;

impl HandAction {
    pub fn new(kind: HandKind) -> Self {
        Self { kind, t: 0.0, heal: None, wisp: 0.0, exhale: false, lips: Vec3::ZERO, finished: false, clenched: false }
    }

    /// The cigar, healing from `hp` (of `max`).
    pub fn cigar(hp: f32, max: f32) -> Self {
        Self { heal: Some((hp, (hp + max * CIGAR_HEALS).min(max))), ..Self::new(HandKind::Cigar) }
    }

    fn smoking(&self) -> bool {
        self.kind != HandKind::Radio
    }

    /// Cigar in his teeth, hands on the gun.
    pub fn clenched(&self) -> bool {
        self.clenched
    }

    /// Started shooting mid-cigar: it goes in his teeth, and of the healing
    /// still to come he only gets half (over the time that's left).
    fn clench(&mut self) {
        if self.clenched {
            return;
        }
        self.clenched = true;
        let Some((from, to)) = self.heal else { return };
        let k = (self.t / self.kind.secs()).clamp(0.0, 1.0);
        if k >= 0.99 {
            return;
        }
        let now = from + (to - from) * k;
        let end = now + (to - now) * 0.5;
        // The straight line through (k, now) and (1, end).
        let start = (now - end * k) / (1.0 - k);
        self.heal = Some((start, end));
    }

    /// Where the hand is: how far off the rifle (0..1), and for smoking how
    /// far up from the chest to the lips (0..1).
    pub fn hand(&self) -> (f32, f32) {
        if self.clenched {
            return (0.0, 0.0);
        }
        let dur = self.kind.secs();
        let off = smooth((self.t / RAMP).min((dur - self.t) / RAMP).clamp(0.0, 1.0));
        if !self.smoking() {
            return (off, 1.0);
        }
        (off, self.drag(dur).0)
    }

    /// Up to the lips (0..1), and how far through this drag (0..1).
    fn drag(&self, dur: f32) -> (f32, f32) {
        if self.clenched {
            return (0.0, 0.0);
        }
        let s = self.t - RAMP * 1.2;
        if s < 0.0 || self.t > dur - RAMP {
            return (0.0, 0.0);
        }
        let every = self.kind.drag_every();
        let phase = (s % every) / every;
        let up = smooth((phase / 0.15).clamp(0.0, 1.0)) * (1.0 - smooth(((phase - 0.5) / 0.15).clamp(0.0, 1.0)));
        (up, phase)
    }
}

fn smooth(k: f32) -> f32 {
    k * k * (3.0 - 2.0 * k)
}

/// The prop in a soldier's left hand (a child of the forearm), or once
/// clenched, in his teeth (a child of the head).
#[derive(Component)]
struct HandProp {
    owner: Entity,
    in_mouth: bool,
    /// The glowing end and its own material.
    tip: Option<(Entity, Handle<StandardMaterial>)>,
}

/// Sentries this far out from the middle of the enemy's ground (as a share
/// of the farthest) are on the edge of their territory...
const EDGE_SHARE: f32 = 0.6;
/// ...and each, while quiet, lights up about once in this many seconds.
const SMOKE_EVERY: f32 = 150.0;

/// Now and then a bored enemy sentry on the edge of their ground lights up.
fn start_idle_smokes(
    mut commands: Commands,
    time: Res<Time>,
    mut rng: ResMut<GameRng>,
    sentries: Query<
        (Entity, &EnemyAi, &Weapon, Has<Path>, Has<UnderFire>, Has<crate::morale::Fleeing>, &Unit),
        Without<HandAction>,
    >,
    busy: Query<(), With<HandAction>>,
) {
    let dt = time.delta_secs() / BASE_SPEED;
    if sentries.is_empty() {
        return;
    }
    let homes: Vec<Vec3> = sentries.iter().map(|s| s.1.home).collect();
    let middle = homes.iter().copied().sum::<Vec3>() / homes.len() as f32;
    let farthest = homes.iter().map(|h| h.with_y(0.0).distance(middle.with_y(0.0))).fold(0.0, f32::max);
    // Never more than two at a time.
    let mut smoking = busy.iter().count();
    for (e, ai, weapon, walking, shot_at, fleeing, unit) in &sentries {
        if smoking >= 2 || unit.kind.is_vehicle() || unit.kind == UnitKind::Medic {
            continue;
        }
        let quiet = weapon.target.is_none() && !walking && !shot_at && !fleeing && matches!(ai.state, crate::enemy::AiState::Idle { .. });
        let edge = ai.home.with_y(0.0).distance(middle.with_y(0.0)) >= farthest * EDGE_SHARE;
        if quiet && edge && rng.0.chance(dt / SMOKE_EVERY) {
            commands.entity(e).insert(HandAction::new(HandKind::Cigarette));
            smoking += 1;
        }
    }
}

/// Times each one; heals the cigar smoker; ends (or cuts short) each.
fn run_hand_actions(
    mut commands: Commands,
    time: Res<Time>,
    mut doers: Query<(Entity, &mut HandAction, Option<&mut Health>, Has<Path>, Option<&Weapon>, Has<UnderFire>)>,
) {
    let dt = time.delta_secs() / BASE_SPEED;
    for (e, mut act, hp, walking, weapon, shot_at) in &mut doers {
        // A cigarette goes the moment there's trouble. The cigar stays lit
        // on the move, and if he opens fire it goes in his teeth. (The radio
        // call goes on while running.)
        let interrupted = match act.kind {
            HandKind::Cigarette => walking || shot_at || weapon.is_some_and(|w| w.target.is_some()),
            HandKind::Cigar => {
                if weapon.is_some_and(|w| w.since_shot < 0.05) || weapon.is_some_and(|w| w.target.is_some() && act.t > RAMP) {
                    act.clench();
                }
                false
            }
            HandKind::Radio => false,
        };
        let _ = walking;
        if interrupted {
            commands.entity(e).remove::<HandAction>();
            if act.kind == HandKind::Cigar {
                commands.entity(e).insert(CigarCooldown { left: CIGAR_COOLDOWN });
            }
            continue;
        }
        act.t += dt;
        let dur = act.kind.secs();
        if let (Some((from, to)), Some(mut hp)) = (act.heal, hp) {
            let k = (act.t / dur).clamp(0.0, 1.0);
            let want = from + (to - from) * k;
            if hp.current > 0.0 && hp.current < want {
                hp.current = want.min(hp.max);
            }
        }
        if act.t >= dur && !act.finished {
            act.finished = true;
            // Left one frame so whoever was waiting on it (the radio) sees it done.
            continue;
        }
        if act.finished {
            commands.entity(e).remove::<HandAction>();
            if act.kind == HandKind::Cigar {
                commands.entity(e).insert(CigarCooldown { left: CIGAR_COOLDOWN });
            }
        }
    }
}

fn attach_props(
    mut commands: Commands,
    mut meshes: ResMut<Assets<Mesh>>,
    mut materials: ResMut<Assets<StandardMaterial>>,
    started: Query<(Entity, &HandAction, &Unit), Added<HandAction>>,
    parts: Query<(Entity, &Part)>,
) {
    for (owner, act, unit) in &started {
        let Some((forearm, _)) = parts.iter().find(|(_, p)| p.owner == owner && p.kind == PartKind::LeftForearm) else {
            continue;
        };
        let arm = if unit.kind == UnitKind::Hero { crate::models::HERO_ARM } else { crate::models::ARM };
        let holder = commands
            .spawn((Transform::from_xyz(0.0, -arm - 0.02, 0.0), Visibility::default(), ChildOf(forearm)))
            .id();
        let mat = |m: &mut Assets<StandardMaterial>, c: Color| m.add(StandardMaterial { base_color: c, perceptual_roughness: 0.8, ..default() });
        let along = Quat::from_rotation_x(std::f32::consts::FRAC_PI_2);
        let mut tip = None;
        match act.kind {
            HandKind::Cigar | HandKind::Cigarette => {
                let cigar = act.kind == HandKind::Cigar;
                let (r, len) = if cigar { (0.014, 0.11) } else { (0.007, 0.07) };
                let body = meshes.add(Cylinder::new(r, len));
                let color = if cigar { Color::srgb(0.36, 0.22, 0.12) } else { Color::srgb(0.95, 0.94, 0.9) };
                commands.spawn((
                    Mesh3d(body),
                    MeshMaterial3d(mat(&mut materials, color)),
                    // Along the holder's -Z, which `point_props` keeps
                    // pointing out from the face: lit end away from him.
                    Transform::from_xyz(0.0, 0.0, -len / 2.0).with_rotation(along),
                    ChildOf(holder),
                ));
                let glow = materials.add(StandardMaterial {
                    base_color: Color::srgb(1.0, 0.4, 0.1),
                    emissive: LinearRgba::rgb(3.0, 0.8, 0.1),
                    unlit: true,
                    ..default()
                });
                let end = commands
                    .spawn((
                        Mesh3d(meshes.add(Sphere::new(r * 1.15))),
                        MeshMaterial3d(glow.clone()),
                        Transform::from_xyz(0.0, 0.0, -len),
                        ChildOf(holder),
                    ))
                    .id();
                tip = Some((end, glow));
            }
            HandKind::Radio => {
                // A chunky field handset with a stub antenna.
                let handset = meshes.add(Cuboid::new(0.045, 0.13, 0.05));
                let antenna = meshes.add(Cylinder::new(0.006, 0.12));
                let dark = mat(&mut materials, Color::srgb(0.18, 0.2, 0.16));
                commands.spawn((Mesh3d(handset), MeshMaterial3d(dark.clone()), Transform::from_xyz(0.0, 0.0, -0.03), ChildOf(holder)));
                commands.spawn((Mesh3d(antenna), MeshMaterial3d(dark), Transform::from_xyz(0.015, 0.1, -0.03), ChildOf(holder)));
            }
        }
        commands.entity(holder).insert(HandProp { owner, in_mouth: false, tip });
    }
}

/// A cigar or cigarette sticks out forward from the mouth, tipped a little
/// down, whichever way the forearm holding it happens to be turned.
fn point_props(
    mut props: Query<(&HandProp, &ChildOf, &mut Transform)>,
    arms: Query<&GlobalTransform>,
    owners: Query<&HandAction>,
) {
    for (prop, parent, mut t) in &mut props {
        if prop.tip.is_none() || owners.get(prop.owner).is_err() {
            continue;
        }
        let (Ok(arm), Ok(body)) = (arms.get(parent.parent()), arms.get(prop.owner)) else { continue };
        let fwd = body.forward().as_vec3().with_y(0.0).normalize_or(Vec3::NEG_Z);
        let want = (fwd * 0.95 - Vec3::Y * 0.3).normalize();
        let world = Quat::from_rotation_arc(Vec3::NEG_Z, want);
        let (_, arm_rot, _) = arm.to_scale_rotation_translation();
        t.rotation = arm_rot.inverse() * world;
    }
}

/// Where the lips are in the head's own space.
const MOUTH: Vec3 = Vec3::new(0.025, 0.045, -0.1);

/// Cigar clenched: out of the hand and into the corner of his mouth.
fn clench_props(
    mut commands: Commands,
    mut props: Query<(Entity, &mut HandProp, &mut Transform)>,
    owners: Query<&HandAction>,
    parts: Query<(Entity, &Part)>,
) {
    for (e, mut prop, mut t) in &mut props {
        if prop.in_mouth || !owners.get(prop.owner).is_ok_and(|a| a.clenched) {
            continue;
        }
        let Some((head, _)) = parts.iter().find(|(_, p)| p.owner == prop.owner && p.kind == PartKind::Head) else { continue };
        prop.in_mouth = true;
        t.translation = MOUTH;
        commands.entity(e).insert(ChildOf(head));
    }
}

/// Put away (or dropped) once it's over, or its owner is gone.
fn drop_props(mut commands: Commands, props: Query<(Entity, &HandProp)>, doing: Query<(), With<HandAction>>) {
    for (e, prop) in &props {
        if doing.get(prop.owner).is_err() {
            commands.entity(e).despawn();
        }
    }
}

/// The tip glows brighter on each drag; a thin wisp curls off it, and a
/// puff comes out after each drag.
fn glow_and_smoke(
    time: Res<Time>,
    mut doers: Query<(&mut HandAction, &Transform, &Unit)>,
    props: Query<&HandProp>,
    tips: Query<&GlobalTransform>,
    mut materials: ResMut<Assets<StandardMaterial>>,
    mut smoke: ResMut<SmokeRequests>,
) {
    let dt = time.delta_secs() / BASE_SPEED;
    for prop in &props {
        let (Some((tip, glow)), Ok((mut act, body, unit))) = (&prop.tip, doers.get_mut(prop.owner)) else {
            continue;
        };
        let (up, phase) = act.drag(act.kind.secs());
        if let Some(m) = materials.get_mut(glow) {
            let b = 1.0 + 4.0 * up;
            m.emissive = LinearRgba::rgb(3.0 * b, 0.8 * b, 0.1 * b);
        }
        let Ok(at) = tips.get(*tip).map(|g| g.translation()) else { continue };
        act.wisp -= dt;
        if act.wisp <= 0.0 {
            act.wisp = 0.45;
            smoke.0.push((at, 0.15));
        }
        // Breathing out, just after the hand comes down from the lips.
        if up > 0.8 {
            act.exhale = true;
            // Just in front of the face, past the end in the lips.
            let fwd = (body.rotation * Vec3::NEG_Z).with_y(0.0).normalize_or_zero();
            act.lips = at + fwd * 0.08 * crate::units::unit_scale(unit.kind);
        } else if act.exhale && phase > 0.62 {
            act.exhale = false;
            let lips = act.lips;
            smoke.0.push((lips, 1.0));
        }
    }
}

fn cool_cigars(mut commands: Commands, time: Res<Time>, mut cooling: Query<(Entity, &mut CigarCooldown)>) {
    let dt = time.delta_secs() / BASE_SPEED;
    for (e, mut c) in &mut cooling {
        c.left -= dt;
        if c.left <= 0.0 {
            commands.entity(e).remove::<CigarCooldown>();
        }
    }
}

#[cfg(test)]
mod tests {
    use super::*;

    #[test]
    fn opening_fire_halves_what_the_cigar_has_left_to_heal() {
        let mut c = HandAction::cigar(10.0, 50.0);
        let dur = HandKind::Cigar.secs();
        c.t = dur * 0.5;
        c.clench();
        let (from, to) = c.heal.unwrap();
        // Halfway (10 to 35), it had healed to 22.5; 12.5 left, so 6.25 more.
        let now = from + (to - from) * 0.5;
        assert!((now - 22.5).abs() < 1e-4, "{now}");
        assert!((to - 28.75).abs() < 1e-4, "{to}");
        assert!(c.clenched() && c.hand() == (0.0, 0.0));
    }

    #[test]
    fn cigar_heals_half_of_full_health_but_not_past_full() {
        let low = HandAction::cigar(10.0, 50.0);
        assert_eq!(low.heal, Some((10.0, 35.0)));
        let high = HandAction::cigar(40.0, 50.0);
        assert_eq!(high.heal, Some((40.0, 50.0)));
    }

    #[test]
    fn hand_goes_to_the_lips_and_back_to_the_rifle() {
        let mut a = HandAction::new(HandKind::Cigar);
        assert_eq!(a.hand().0, 0.0);
        let mut saw_drag = false;
        while a.t < HandKind::Cigar.secs() {
            a.t += 0.02;
            saw_drag |= a.hand().1 > 0.95;
        }
        assert!(saw_drag);
        a.t = HandKind::Cigar.secs();
        assert!(a.hand().0 < 0.01);
    }
}
