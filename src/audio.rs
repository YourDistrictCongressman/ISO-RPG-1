//! Sound effects, synthesised at startup so there are no sound files to ship.
//!
//! For now there's one: a short laser-ish "pew" for every shot, pitched lower
//! for the hero's heavier rifle and higher for enemy weapons.

use bevy::audio::{AudioSinkPlayback, Volume};
use bevy::prelude::*;

use crate::state::AppState;
use crate::units::{Faction, Path, Selected, Unit, UnitKind};

pub struct SfxPlugin;

impl Plugin for SfxPlugin {
    fn build(&self, app: &mut App) {
        app.init_resource::<Sfx>()
            .add_systems(Update, tank_engines.run_if(in_state(AppState::InGame)));
    }
}

const SAMPLE_RATE: u32 = 22_050;

#[derive(Resource)]
pub struct Sfx {
    pub pew: Handle<AudioSource>,
    pub boom: Handle<AudioSource>,
    /// A soldier hit: short "egh"s.
    pub hurt: Vec<Handle<AudioSource>>,
    /// The commander hit: a deeper, rougher "ugh".
    pub hero_hurt: Vec<Handle<AudioSource>>,
    /// Death yells.
    pub death: Vec<Handle<AudioSource>>,
    pub hero_death: Vec<Handle<AudioSource>>,
    /// A tank engine idling: a seamless 2 second loop.
    pub engine: Handle<AudioSource>,
    /// A rifle reload: mag out, mag in, charging handle racked.
    pub reload: Handle<AudioSource>,
    /// A soldier run over by a tank: a wet squish.
    pub squish: Vec<Handle<AudioSource>>,
    /// Sandbags crushed under a tank: a gritty crunch and pour of sand.
    pub sand: Vec<Handle<AudioSource>>,
}

impl FromWorld for Sfx {
    fn from_world(world: &mut World) -> Self {
        let server = world.resource::<AssetServer>().clone();
        let found = |prefix: &str| recorded(&server, prefix);
        let (rec_hurt, rec_hero_hurt, rec_death, rec_hero_death) =
            (found("hurt_"), found("hero_hurt_"), found("death_"), found("hero_death_"));
        let (rec_squish, rec_sand) = (found("squish_"), found("sand_"));
        let rec_reload = found("reload_");
        let mut sources = world.resource_mut::<Assets<AudioSource>>();
        let mut add = |samples: Vec<f32>| sources.add(AudioSource { bytes: wav_bytes(&samples).into() });
        let or_synth = |rec: Vec<Handle<AudioSource>>, synth: &mut dyn FnMut() -> Vec<Handle<AudioSource>>| {
            if rec.is_empty() { synth() } else { rec }
        };
        let pew = add(pew_samples());
        let engine = add(engine_samples());
        let boom = add(boom_samples());
        let reload_synth = add(reload_samples());
        let hurt = or_synth(rec_hurt, &mut || {
            [(0x1234u32, 150.0f32), (0x9876, 172.0), (0x5555, 135.0)]
                .iter()
                .map(|&(seed, pitch)| add(hurt_samples(seed, pitch)))
                .collect()
        });
        let hero_hurt = or_synth(rec_hero_hurt, &mut || vec![add(hero_hurt_samples())]);
        let death = or_synth(rec_death, &mut || {
            [(0x7a7au32, 175.0f32), (0x3c3c, 195.0), (0x1f1f, 160.0)]
                .iter()
                .map(|&(seed, pitch)| add(death_samples(seed, pitch)))
                .collect()
        });
        let hero_death = or_synth(rec_hero_death, &mut || vec![add(hero_death_samples())]);
        let squish = or_synth(rec_squish, &mut || vec![add(squish_samples(0x51a7)), add(squish_samples(0x0b0e))]);
        // A recorded reload (`assets/sounds/reload_*.wav`) replaces the synthesised one.
        let reload = rec_reload.into_iter().next().unwrap_or(reload_synth);
        let sand = or_synth(rec_sand, &mut || vec![add(sand_samples(0x5a4d)), add(sand_samples(0x9e11))]);
        Self {
            pew,
            boom,
            hurt,
            hero_hurt,
            death,
            hero_death,
            engine,
            reload,
            squish,
            sand,
        }
    }
}

/// A deep, smooth diesel idle: a low fundamental with gently falling
/// harmonics, a soft rounded "lope" from the cylinders, and a little warm
/// rumble. No hard edges or distortion, and well below full scale so it
/// never clips, even sped up. Every tone is a whole number of cycles over
/// the 2 seconds and the rumble is cross-faded across the seam, so it loops
/// without a click.
fn engine_samples() -> Vec<f32> {
    let sr = SAMPLE_RATE as f32;
    let len = (sr * 2.0) as usize;
    let fade = (sr * 0.4) as usize;
    let tau = std::f32::consts::TAU;
    // Warm rumble: noise through three gentle low-pass stages.
    let mut noise = 0x2468_ace1u32;
    let (mut a, mut b, mut c) = (0.0f32, 0.0f32, 0.0f32);
    let raw: Vec<f32> = (0..len + fade)
        .map(|_| {
            noise ^= noise << 13;
            noise ^= noise >> 17;
            noise ^= noise << 5;
            let n = (noise as f32 / u32::MAX as f32) * 2.0 - 1.0;
            a += (n - a) * 0.03;
            b += (a - b) * 0.03;
            c += (b - c) * 0.05;
            c
        })
        .collect();
    let rumble: Vec<f32> = (0..len)
        .map(|i| {
            if i < fade {
                // Equal-power cross-fade from the extra tail into the start.
                let k = i as f32 / fade as f32;
                let (g_in, g_out) = ((k * std::f32::consts::FRAC_PI_2).sin(), (k * std::f32::consts::FRAC_PI_2).cos());
                raw[i] * g_in + raw[len + i] * g_out
            } else {
                raw[i]
            }
        })
        .collect();
    let rms = (rumble.iter().map(|x| x * x).sum::<f32>() / len as f32).sqrt().max(1e-6);
    let base = 32.0; // Hz
    let mut out: Vec<f32> = (0..len)
        .map(|i| {
            let t = i as f32 / sr;
            let tone = (tau * base * t).sin()
                + 0.5 * (tau * base * 2.0 * t + 0.4).sin()
                + 0.28 * (tau * base * 3.0 * t + 1.1).sin()
                + 0.14 * (tau * base * 4.0 * t + 2.0).sin()
                + 0.07 * (tau * base * 6.0 * t + 0.3).sin();
            // Soft cylinder lope (16 per second) and a slow sway (1 per second).
            let lope = 0.82 + 0.18 * (tau * 16.0 * t).sin();
            let sway = 1.0 + 0.06 * (tau * 1.0 * t).sin();
            (tone * lope + rumble[i] / rms * 0.18) * sway
        })
        .collect();
    let peak = out.iter().fold(0.0f32, |m, s| m.max(s.abs())).max(1e-6);
    for s in &mut out {
        *s *= 0.55 / peak;
    }
    out
}

/// The engine sound playing for a selected tank (a child of the tank).
#[derive(Component)]
struct EngineSound;

/// Selected tanks purr; the engine revs up and gets louder while they move.
#[allow(clippy::type_complexity)]
fn tank_engines(
    mut commands: Commands,
    time: Res<Time<Real>>,
    sfx: Res<Sfx>,
    tanks: Query<(Entity, &Unit, &Faction, Has<Selected>, Has<Path>, Option<&Children>)>,
    mut sounds: Query<(Entity, Option<&mut AudioSink>), With<EngineSound>>,
) {
    let dt = time.delta_secs();
    // Several engines at once share the loudness, so they never add up to
    // clipping.
    let running = tanks
        .iter()
        .filter(|(_, u, f, sel, _, _)| u.kind.is_vehicle() && **f == crate::selection::PLAYER_FACTION && *sel)
        .count()
        .max(1) as f32;
    for (e, unit, faction, selected, moving, children) in &tanks {
        if !unit.kind.is_vehicle() || *faction != crate::selection::PLAYER_FACTION {
            continue;
        }
        let sound = children.and_then(|c| c.iter().find(|c| sounds.contains(*c)));
        match (selected, sound) {
            (true, None) => {
                commands.spawn((
                    AudioPlayer::new(sfx.engine.clone()),
                    PlaybackSettings::LOOP.with_volume(Volume::Linear(0.0)),
                    EngineSound,
                    ChildOf(e),
                ));
            }
            (false, Some(s)) => {
                commands.entity(s).despawn();
            }
            (true, Some(s)) => {
                if let Ok((_, Some(mut sink))) = sounds.get_mut(s) {
                    let (want_speed, want_vol) = if moving { (1.3, 0.45) } else { (1.0, 0.3) };
                    let want_vol = want_vol / running.sqrt();
                    let k = (dt * 2.5).min(1.0);
                    let speed = sink.speed() + (want_speed - sink.speed()) * k;
                    let vol = match sink.volume() {
                        Volume::Linear(v) => v,
                        other => other.to_linear(),
                    };
                    sink.set_speed(speed);
                    sink.set_volume(Volume::Linear(vol + (want_vol - vol) * k));
                }
            }
            (false, None) => {}
        }
    }
}

/// A falling-pitch zap with a quick decay: roughly 0.14 seconds.
fn pew_samples() -> Vec<f32> {
    let len = (SAMPLE_RATE as f32 * 0.14) as usize;
    let mut phase = 0.0f32;
    let mut noise = 0x1234_5678u32;
    (0..len)
        .map(|i| {
            let t = i as f32 / SAMPLE_RATE as f32;
            let k = t / 0.14;
            // Sweep from about 1500 Hz down to 250 Hz.
            let freq = 250.0 + 1250.0 * (1.0 - k).powi(3);
            phase += freq / SAMPLE_RATE as f32;
            let tone = (phase * std::f32::consts::TAU).sin();
            // A slightly square edge and a pinch of noise for bite.
            let edgy = (tone * 2.2).clamp(-1.0, 1.0);
            noise ^= noise << 13;
            noise ^= noise >> 17;
            noise ^= noise << 5;
            let n = (noise as f32 / u32::MAX as f32) * 2.0 - 1.0;
            let attack = (t / 0.004).min(1.0);
            let env = attack * (1.0 - k).powf(1.8);
            (edgy * 0.8 + n * 0.12 * (1.0 - k)) * env
        })
        .collect()
}

/// A grenade blast: a low thump under a rumble of filtered noise, about a second.
fn boom_samples() -> Vec<f32> {
    let dur = 1.1;
    let len = (SAMPLE_RATE as f32 * dur) as usize;
    let mut noise = 0x9e37_79b9u32;
    let mut low = 0.0f32;
    let mut phase = 0.0f32;
    (0..len)
        .map(|i| {
            let t = i as f32 / SAMPLE_RATE as f32;
            noise ^= noise << 13;
            noise ^= noise >> 17;
            noise ^= noise << 5;
            let n = (noise as f32 / u32::MAX as f32) * 2.0 - 1.0;
            // One-pole low-pass: darker as the blast fades.
            let cutoff = 0.35 * (-t * 3.0).exp() + 0.04;
            low += (n - low) * cutoff;
            // Thump: a pitch-dropping sine.
            let freq = 40.0 + 90.0 * (-t * 12.0).exp();
            phase += freq / SAMPLE_RATE as f32;
            let thump = (phase * std::f32::consts::TAU).sin() * (-t * 6.0).exp();
            let attack = (t / 0.003).min(1.0);
            let env = attack * (-t * 3.2).exp();
            ((low * 2.2 * env) + thump * 0.9).clamp(-1.0, 1.0)
        })
        .collect()
}

/// Play the grenade blast.
pub fn play_boom(commands: &mut Commands, sfx: &Sfx) {
    commands.spawn((
        AudioPlayer::new(sfx.boom.clone()),
        PlaybackSettings::DESPAWN.with_volume(Volume::Linear(0.7)),
    ));
}

/// The Behemoth's twin cannon: the explosion sound, pitched up and cut
/// shorter so it reads as a gunshot, with a little variety.
pub fn play_cannon(commands: &mut Commands, sfx: &Sfx, variation: f32) {
    commands.spawn((
        AudioPlayer::new(sfx.boom.clone()),
        PlaybackSettings::DESPAWN
            .with_volume(Volume::Linear(0.45))
            .with_speed(1.35 + variation * 0.2),
    ));
}

/// A short stretch of a voice: pitch and vowel (formants) glide from the
/// `from` to the `to` values over `dur` seconds.
#[derive(Clone, Copy)]
struct Seg {
    dur: f32,
    pitch: (f32, f32),
    /// (F1, F2, F3) in Hz at the start and end.
    formants: ([f32; 3], [f32; 3]),
    /// Loudness at the start and end (0..1).
    amp: (f32, f32),
}

/// A human-ish voice: a smooth glottal pulse (not a buzzy sawtooth) with
/// natural wobble in pitch and loudness, breath noise, a bit of rasp, and
/// vibrato, shaped into vowels by three resonant filters that glide between
/// the segments' vowel shapes.
fn voice(segs: &[Seg], breath: f32, rasp: f32, vibrato: f32, seed: u32) -> Vec<f32> {
    let fs = SAMPLE_RATE as f32;
    let mut noise = seed | 1;
    let mut rand = move || {
        noise ^= noise << 13;
        noise ^= noise >> 17;
        noise ^= noise << 5;
        (noise as f32 / u32::MAX as f32) * 2.0 - 1.0
    };
    let bandwidths = [80.0f32, 110.0, 160.0];
    let mut state = [(0.0f32, 0.0f32); 3];
    let mut phase = 0.0f32;
    let mut prev_flow = 0.0f32;
    // Per-cycle random wobble (jitter / shimmer), refreshed each period.
    let (mut jitter, mut shimmer) = (0.0f32, 1.0f32);
    let mut slow = 0.0f32;
    let mut out = Vec::new();
    let mut t = 0.0f32;
    for seg in segs {
        let n = (seg.dur * fs) as usize;
        for i in 0..n {
            let k = i as f32 / n.max(1) as f32;
            let lerp = |a: f32, b: f32| a + (b - a) * k;
            // Slowly drifting pitch error, like a real throat under strain.
            slow += (rand() * 0.02 - slow * 0.002) * 0.05;
            let vib = 1.0 + vibrato * (t * 5.5 * std::f32::consts::TAU).sin();
            let f0 = lerp(seg.pitch.0, seg.pitch.1) * vib * (1.0 + jitter + slow * 0.3);
            let last_phase = phase;
            phase += f0 / fs;
            if phase >= 1.0 {
                phase -= 1.0;
                jitter = rand() * 0.025;
                shimmer = 1.0 + rand() * 0.12;
            }
            let _ = last_phase;
            // Rosenberg glottal flow: opens smoothly, snaps shut, then rests.
            let flow = if phase < 0.42 {
                0.5 * (1.0 - (std::f32::consts::PI * phase / 0.42).cos())
            } else if phase < 0.62 {
                (std::f32::consts::FRAC_PI_2 * (phase - 0.42) / 0.20).cos()
            } else {
                0.0
            };
            // What the ear hears is roughly the change in flow.
            let pulse = (flow - prev_flow) * 18.0 * shimmer;
            prev_flow = flow;
            // Rasp: extra noise bursts timed with the vocal folds closing.
            let closing = if (0.42..0.75).contains(&phase) { 1.0 } else { 0.25 };
            let src = pulse + rand() * (breath + rasp * closing);
            let mut y = 0.0;
            for (j, st) in state.iter_mut().enumerate() {
                let f = lerp(seg.formants.0[j], seg.formants.1[j]);
                let r = (-std::f32::consts::PI * bandwidths[j] / fs).exp();
                let b1 = 2.0 * r * (std::f32::consts::TAU * f / fs).cos();
                let b2 = -r * r;
                let v = (1.0 - r) * src + b1 * st.0 + b2 * st.1;
                st.1 = st.0;
                st.0 = v;
                y += v * [1.0, 0.7, 0.35][j];
            }
            out.push(y * lerp(seg.amp.0, seg.amp.1));
            t += 1.0 / fs;
        }
    }
    // Gentle fade in/out against clicks, then normalise.
    let fade = (fs * 0.01) as usize;
    let len = out.len();
    for i in 0..fade.min(len) {
        let g = i as f32 / fade as f32;
        out[i] *= g;
        out[len - 1 - i] *= g;
    }
    let peak = out.iter().fold(0.0f32, |m, v| m.max(v.abs())).max(1e-6);
    for v in &mut out {
        *v = *v / peak * 0.85;
    }
    out
}

// Vowel shapes (F1, F2, F3).
const EE: [f32; 3] = [320.0, 2200.0, 2900.0];
const EH: [f32; 3] = [560.0, 1800.0, 2550.0];
const AA: [f32; 3] = [760.0, 1200.0, 2500.0];
const UH: [f32; 3] = [640.0, 1150.0, 2400.0];
/// The growled "rgh" at the end of a yell (r-colouring drops F3).
const RR: [f32; 3] = [520.0, 1300.0, 1700.0];

fn seg(dur: f32, pitch: (f32, f32), from: [f32; 3], to: [f32; 3], amp: (f32, f32)) -> Seg {
    Seg { dur, pitch, formants: (from, to), amp }
}

/// A soldier hit: a sharp "egh!".
fn hurt_samples(seed: u32, pitch: f32) -> Vec<f32> {
    voice(
        &[
            seg(0.05, (pitch * 1.1, pitch * 1.25), EH, EH, (0.3, 1.0)),
            seg(0.12, (pitch * 1.25, pitch * 0.9), EH, UH, (1.0, 0.6)),
            seg(0.08, (pitch * 0.9, pitch * 0.75), UH, UH, (0.6, 0.0)),
        ],
        0.05,
        0.12,
        0.0,
        seed,
    )
}

/// The commander hit: a deeper, gritted "ugh".
fn hero_hurt_samples() -> Vec<f32> {
    voice(
        &[
            seg(0.06, (115.0, 128.0), UH, UH, (0.3, 1.0)),
            seg(0.16, (128.0, 96.0), UH, RR, (1.0, 0.55)),
            seg(0.10, (96.0, 82.0), RR, RR, (0.55, 0.0)),
        ],
        0.07,
        0.28,
        0.0,
        0x51ed_270b,
    )
}

/// A death yell: "yeEAAARGH!": a rising shout that breaks into a long
/// strained "aaa" and gurgles out in a growl.
fn death_samples(seed: u32, pitch: f32) -> Vec<f32> {
    voice(
        &[
            seg(0.07, (pitch * 0.9, pitch * 1.2), EE, EH, (0.2, 0.9)),
            seg(0.10, (pitch * 1.2, pitch * 1.45), EH, AA, (0.9, 1.0)),
            seg(0.45, (pitch * 1.45, pitch * 1.15), AA, AA, (1.0, 0.85)),
            seg(0.22, (pitch * 1.15, pitch * 0.8), AA, RR, (0.85, 0.5)),
            seg(0.16, (pitch * 0.8, pitch * 0.6), RR, RR, (0.5, 0.0)),
        ],
        0.06,
        0.35,
        0.025,
        seed,
    )
}

/// The commander's death yell: lower, longer, rougher.
fn hero_death_samples() -> Vec<f32> {
    voice(
        &[
            seg(0.08, (130.0, 165.0), EE, EH, (0.2, 0.9)),
            seg(0.12, (165.0, 205.0), EH, AA, (0.9, 1.0)),
            seg(0.6, (205.0, 160.0), AA, AA, (1.0, 0.85)),
            seg(0.3, (160.0, 105.0), AA, RR, (0.85, 0.45)),
            seg(0.2, (105.0, 80.0), RR, RR, (0.45, 0.0)),
        ],
        0.08,
        0.45,
        0.03,
        0x2f6b_1d39,
    )
}

/// Pick one sound from a set, using `variation` (0..1).
fn pick(set: &[Handle<AudioSource>], variation: f32) -> Option<Handle<AudioSource>> {
    if set.is_empty() {
        return None;
    }
    let i = ((variation * set.len() as f32) as usize).min(set.len() - 1);
    Some(set[i].clone())
}

/// A soldier grunting as a shot hits them.
pub fn play_grunt(commands: &mut Commands, sfx: &Sfx, hero: bool, variation: f32) {
    let set = if hero { &sfx.hero_hurt } else { &sfx.hurt };
    let Some(clip) = pick(set, variation) else { return };
    commands.spawn((
        AudioPlayer::new(clip),
        PlaybackSettings::DESPAWN
            .with_volume(Volume::Linear(if hero { 0.6 } else { 0.45 }))
            .with_speed(0.95 + variation * 0.1),
    ));
}

/// A soldier's death yell.
pub fn play_death(commands: &mut Commands, sfx: &Sfx, hero: bool, variation: f32) {
    let set = if hero { &sfx.hero_death } else { &sfx.death };
    let Some(clip) = pick(set, variation) else { return };
    commands.spawn((
        AudioPlayer::new(clip),
        PlaybackSettings::DESPAWN
            .with_volume(Volume::Linear(if hero { 0.8 } else { 0.6 }))
            .with_speed(0.96 + variation * 0.08),
    ));
}

/// A tank running a soldier down: a heavy, wet, muffled squelch about 0.4 s
/// long. A low thud as the weight lands, a burst of dark, sloppy noise
/// (low-passed, with a slow wobble so it sounds wet), and a couple of dull
/// cracks under it.
fn squish_samples(seed: u32) -> Vec<f32> {
    let sr = SAMPLE_RATE as f32;
    let n = (0.42 * sr) as usize;
    let mut s = seed | 1;
    let mut noise = move || {
        s ^= s << 13;
        s ^= s >> 17;
        s ^= s << 5;
        (s as f32 / u32::MAX as f32) * 2.0 - 1.0
    };
    let mut low = 0.0f32;
    let mut lower = 0.0f32;
    let mut phase = 0.0f32;
    let wob = 9.0 + (seed % 7) as f32;
    let mut out: Vec<f32> = (0..n)
        .map(|i| {
            let t = i as f32 / sr;
            // Wet: the filter opens and closes as it squelches.
            let cutoff = 0.05 + 0.12 * (0.5 + 0.5 * (t * wob * std::f32::consts::TAU).sin()) * (-t * 6.0).exp();
            low += (noise() - low) * cutoff;
            lower += (low - lower) * 0.3;
            let slop = lower * 3.0 * (t / 0.01).min(1.0) * (-t * 7.0).exp();
            let freq = 55.0 + 70.0 * (-t * 20.0).exp();
            phase += freq / sr;
            let thud = (phase * std::f32::consts::TAU).sin() * (-t * 14.0).exp();
            slop + thud * 0.8
        })
        .collect();
    // Dull cracks.
    for (at, amp) in [(0.035, 0.5), (0.09, 0.35)] {
        let start = (at * sr) as usize;
        for k in 0..(0.02 * sr) as usize {
            let t = k as f32 / sr;
            if let Some(o) = out.get_mut(start + k) {
                *o += noise() * amp * (-t * 250.0).exp();
            }
        }
    }
    normalise(out, 0.8)
}

/// Sandbags burst under the tracks, about 0.6 s: a soft thump, then a gritty
/// crunch made of many tiny grains, thinning out as the sand pours away.
fn sand_samples(seed: u32) -> Vec<f32> {
    let sr = SAMPLE_RATE as f32;
    let n = (0.62 * sr) as usize;
    let mut s = seed | 1;
    let mut noise = move || {
        s ^= s << 13;
        s ^= s >> 17;
        s ^= s << 5;
        (s as f32 / u32::MAX as f32) * 2.0 - 1.0
    };
    let mut out = vec![0.0f32; n];
    // The grains: short ticks of bright noise, densest at the start.
    let mut t = 0.0f32;
    while t < 0.6 {
        let start = (t * sr) as usize;
        let len = (0.002 + 0.004 * (noise() * 0.5 + 0.5)) * sr;
        let amp = 0.6 * (-t * 4.0).exp() * (0.4 + 0.6 * (noise() * 0.5 + 0.5));
        let mut hp = 0.0f32;
        let mut prev = 0.0f32;
        for k in 0..len as usize {
            let x = noise();
            // High-passed: grit, not rumble.
            hp = 0.7 * (hp + x - prev);
            prev = x;
            if let Some(o) = out.get_mut(start + k) {
                *o += hp * amp * (1.0 - k as f32 / len);
            }
        }
        t += 0.0015 + 0.012 * (t / 0.6) * (noise() * 0.5 + 0.5);
    }
    // The pour: a soft hiss under the grains.
    let mut lp = 0.0f32;
    let mut phase = 0.0f32;
    for (i, o) in out.iter_mut().enumerate() {
        let t = i as f32 / sr;
        lp += (noise() - lp) * 0.25;
        *o += lp * 0.35 * (t / 0.02).min(1.0) * (-t * 3.5).exp();
        // And the thump of the weight coming down.
        phase += (60.0 + 40.0 * (-t * 25.0).exp()) / sr;
        *o += (phase * std::f32::consts::TAU).sin() * 0.5 * (-t * 18.0).exp();
    }
    normalise(out, 0.7)
}

fn normalise(out: Vec<f32>, to: f32) -> Vec<f32> {
    let peak = out.iter().fold(0.0f32, |m, v| m.max(v.abs())).max(1e-6);
    out.into_iter().map(|v| v / peak * to).collect()
}

/// A soldier run over.
pub fn play_squish(commands: &mut Commands, sfx: &Sfx, variation: f32) {
    let Some(clip) = pick(&sfx.squish, variation) else { return };
    commands.spawn((
        AudioPlayer::new(clip),
        PlaybackSettings::DESPAWN.with_volume(Volume::Linear(0.75)).with_speed(0.92 + variation * 0.16),
    ));
}

/// Sandbags crushed.
pub fn play_sand(commands: &mut Commands, sfx: &Sfx, variation: f32) {
    let Some(clip) = pick(&sfx.sand, variation) else { return };
    commands.spawn((
        AudioPlayer::new(clip),
        PlaybackSettings::DESPAWN.with_volume(Volume::Linear(0.6)).with_speed(0.9 + variation * 0.2),
    ));
}

/// Recorded clips in `assets/sounds/`, if any, by file-name prefix: voices
/// `hurt_*`, `hero_hurt_*`, `death_*`, `hero_death_*`, and `squish_*`,
/// `sand_*`, `reload_*` (.wav or .ogg). Any set with no files falls back to the
/// synthesised sound.
fn recorded(server: &AssetServer, prefix: &str) -> Vec<Handle<AudioSource>> {
    let Ok(dir) = std::fs::read_dir("assets/sounds") else {
        return Vec::new();
    };
    let mut names: Vec<String> = dir
        .filter_map(|e| e.ok())
        .map(|e| e.file_name().to_string_lossy().to_string())
        .filter(|n| {
            let lower = n.to_lowercase();
            lower.starts_with(prefix) && (lower.ends_with(".wav") || lower.ends_with(".ogg"))
                // "hurt_" must not also pick up "hero_hurt_" and so on.
                && !(prefix == "hurt_" && lower.starts_with("hero_"))
                && !(prefix == "death_" && lower.starts_with("hero_"))
        })
        .collect();
    names.sort();
    names.into_iter().map(|n| server.load(format!("sounds/{n}"))).collect()
}

/// Mono 16-bit PCM WAV file in memory.
fn wav_bytes(samples: &[f32]) -> Vec<u8> {
    let data_len = (samples.len() * 2) as u32;
    let mut out = Vec::with_capacity(44 + data_len as usize);
    out.extend_from_slice(b"RIFF");
    out.extend_from_slice(&(36 + data_len).to_le_bytes());
    out.extend_from_slice(b"WAVEfmt ");
    out.extend_from_slice(&16u32.to_le_bytes()); // fmt chunk size
    out.extend_from_slice(&1u16.to_le_bytes()); // PCM
    out.extend_from_slice(&1u16.to_le_bytes()); // mono
    out.extend_from_slice(&SAMPLE_RATE.to_le_bytes());
    out.extend_from_slice(&(SAMPLE_RATE * 2).to_le_bytes()); // bytes per second
    out.extend_from_slice(&2u16.to_le_bytes()); // block align
    out.extend_from_slice(&16u16.to_le_bytes()); // bits per sample
    out.extend_from_slice(b"data");
    out.extend_from_slice(&data_len.to_le_bytes());
    for s in samples {
        let v = (s.clamp(-1.0, 1.0) * i16::MAX as f32) as i16;
        out.extend_from_slice(&v.to_le_bytes());
    }
    out
}

/// Play a pew for a shot. `variation` (0..1) nudges the pitch so a volley
/// doesn't sound like one sample on repeat.
/// The classic reload, about 0.6 s: "chick... chick-chack". A light click
/// as the empty magazine drops, the fresh one seated with a sharp clack,
/// then the charging handle racked back and slammed home.
///
/// Each sound is a hard, bright transient of high-passed noise with a few
/// quick, unrelated metallic overtones under it, and a second smaller tick
/// a few milliseconds later (parts slapping together). No single clean tone
/// anywhere: one pure decaying tone is what made the old version sound like
/// a drip.
fn reload_samples() -> Vec<f32> {
    let sr = SAMPLE_RATE as f32;
    let n = (0.62 * sr) as usize;
    let mut out = vec![0.0f32; n];
    let mut seed = 0x2468_ACE1u32;
    let mut noise = move || {
        seed ^= seed << 13;
        seed ^= seed >> 17;
        seed ^= seed << 5;
        (seed as f32 / u32::MAX as f32) * 2.0 - 1.0
    };
    // One metallic "chick": `bright` lifts the overtones (lighter parts),
    // `weight` adds a low knock under it (heavier parts).
    let mut chick = |out: &mut Vec<f32>, at: f32, amp: f32, bright: f32, weight: f32| {
        let start = (at * sr) as usize;
        let len = (0.045 * sr) as usize;
        let partials = [2900.0 * bright, 4300.0 * bright, 6100.0 * bright, 7900.0 * bright];
        let (mut prev, mut hp) = (0.0f32, 0.0f32);
        for i in 0..len {
            let t = i as f32 / sr;
            // The strike, and a smaller one 4 ms on.
            let strike = (-t * 700.0).exp() + 0.45 * if t > 0.004 { (-(t - 0.004) * 900.0).exp() } else { 0.0 };
            let x = noise();
            hp = 0.6 * (hp + x - prev);
            prev = x;
            let ring: f32 = partials
                .iter()
                .enumerate()
                .map(|(k, f)| (std::f32::consts::TAU * f * t + k as f32).sin() / (k as f32 + 1.5))
                .sum::<f32>()
                * (-t * 260.0).exp()
                * 0.5;
            let knock = (std::f32::consts::TAU * 180.0 * t).sin() * (-t * 120.0).exp() * weight;
            if let Some(o) = out.get_mut(start + i) {
                *o += (hp * strike * 1.2 + ring + knock) * amp;
            }
        }
    };
    chick(&mut out, 0.0, 0.45, 1.1, 0.0); // mag release: light
    chick(&mut out, 0.30, 0.9, 0.9, 0.5); // new mag seated: "chick"
    chick(&mut out, 0.44, 0.8, 1.0, 0.2); // handle back: "chick"
    chick(&mut out, 0.52, 1.0, 0.8, 0.8); // and slammed home: "chack"
    // The scrape of the new mag sliding in: short, gritty, high.
    let (a, b) = ((0.2 * sr) as usize, (0.29 * sr) as usize);
    let mut prev = 0.0f32;
    for i in a..b {
        let k = (i - a) as f32 / (b - a) as f32;
        let x = noise();
        out[i] += (x - prev) * 0.5 * (k * std::f32::consts::PI).sin() * 0.25;
        prev = x;
    }
    let peak = out.iter().fold(0.0f32, |m, v| m.max(v.abs())).max(1e-6);
    out.iter().map(|v| v / peak * 0.7).collect()
}

/// Play a reload.
pub fn play_reload(commands: &mut Commands, sfx: &Sfx, variation: f32, volume: f32) {
    commands.spawn((
        AudioPlayer::new(sfx.reload.clone()),
        PlaybackSettings::DESPAWN
            .with_volume(Volume::Linear(volume))
            .with_speed(0.95 + variation * 0.1),
    ));
}

pub fn play_pew(commands: &mut Commands, sfx: &Sfx, kind: UnitKind, faction: Faction, variation: f32, volume: f32) {
    let base = match (kind, faction) {
        (UnitKind::Hero, _) => 0.82,
        (_, Faction::Blue) => 1.18,
        _ => 1.0,
    };
    commands.spawn((
        AudioPlayer::new(sfx.pew.clone()),
        PlaybackSettings::DESPAWN
            .with_volume(Volume::Linear(volume))
            .with_speed(base * (0.93 + variation * 0.14)),
    ));
}

#[cfg(test)]
mod tests {
    use super::*;

    #[test]
    fn engine_loop_has_no_click_at_the_seam() {
        let s = engine_samples();
        let jump = (s[0] - s[s.len() - 1]).abs();
        let typical = s.windows(2).map(|w| (w[0] - w[1]).abs()).fold(0.0f32, f32::max);
        assert!(jump <= typical * 1.05, "seam jump {jump} vs biggest step {typical}");
    }

    #[test]
    fn crush_sounds_are_audible_and_in_range() {
        for s in [squish_samples(1), squish_samples(2), sand_samples(3), sand_samples(4)] {
            let peak = s.iter().fold(0.0f32, |m, v| m.max(v.abs()));
            assert!(peak > 0.5 && peak <= 1.0 && s.iter().all(|v| v.is_finite()));
        }
    }

    /// `cargo test --no-default-features write_sound_previews -- --ignored`
    /// writes the synthesised effects to `sound_previews/` to listen to.
    #[test]
    #[ignore]
    fn write_sound_previews() {
        std::fs::create_dir_all("sound_previews").unwrap();
        for (name, s) in [("reload", reload_samples()), ("squish", squish_samples(1)), ("sand", sand_samples(3))] {
            std::fs::write(format!("sound_previews/{name}.wav"), wav_bytes(&s)).unwrap();
        }
    }

    #[test]
    fn wav_header_is_valid() {
        let samples = pew_samples();
        let wav = wav_bytes(&samples);
        assert_eq!(&wav[0..4], b"RIFF");
        assert_eq!(&wav[8..12], b"WAVE");
        assert_eq!(wav.len(), 44 + samples.len() * 2);
        assert!(samples.iter().all(|s| s.abs() <= 1.0));
    }

    #[test]
    fn voices_are_audible_and_in_range() {
        for g in [hurt_samples(1, 150.0), hero_hurt_samples(), death_samples(2, 175.0), hero_death_samples()] {
            assert!(g.iter().all(|s| s.is_finite() && s.abs() <= 0.86));
            assert!(g.iter().any(|s| s.abs() > 0.5));
        }
    }
}
