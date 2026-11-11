// THE SONG — an epic little orchestral score for the Odyssey, rendered from score.js into out/music.wav.
//   node song.js   (STEMS=1 also writes out/stem-*.wav, LUFS=-14 masters to a loudness target)
const path = require('path');
const { SR, Bus, reverb, pingpong } = require('./engine/audio/dsp');
const I = require('./engine/audio/instruments');
const MIX = require('./engine/audio/mix');
const sc = require('./score');
const { T, BEAT, BAR, DURATION, m, ev, clock, SCENES } = sc;

const N = Math.ceil(DURATION * SR);
const bus = () => new Bus(N);
const perc = bus(), bass = bus(), pad = bus(), harp = bus(), lead = bus(), voice = bus(), fx = bus();
const verb = bus(), dly = bus();
const sceneOf = (t) => sc.sceneAt(t).k;
const calm = (k) => k === 'ithaca' || k === 'calypso' || k === 'home' || k === 'sirens';

// ---------- strings pad on every chord ----------
for (const c of sc.chords) {
  const k = c.t0 >= ev.end ? 'end' : sceneOf(c.t0 + 0.01);
  const quiet = calm(k) || k === 'end';
  for (const n of c.notes) {
    const s = I.strings(n, c.t1 - c.t0 + (k === 'end' ? 0.5 : 0.1), { attack: quiet ? 0.6 : 0.25, release: 0.8, bright: quiet ? 0.4 : 0.7, seed: n });
    pad.addStereo(s.L, s.R, c.t0, quiet ? 0.11 : 0.14);
    verb.addStereo(s.L, s.R, c.t0, 0.04);
  }
}

// ---------- harp: rolling 8th-note arpeggios (the calm scenes) ----------
clock.eachStep(0, 25, 8, (t, b, s) => {
  if (t >= DURATION - 2) return;
  const k = t >= ev.end ? 'end' : sceneOf(t);
  if (!calm(k) && k !== 'end') return;
  const c = sc.chordAt(t);
  if (!c) return;
  const tones = [c.bass + 12, ...c.notes, c.notes[0] + 12, c.notes[1] + 12];
  const idx = [0, 1, 2, 3, 4, 5, 4, 2][s];
  const g = I.guitar(tones[idx], 1.2, { bright: 0.5, sustain: 0.995, seed: b * 8 + s });
  harp.addMono(g, t, 0.32, (idx / 5 - 0.5) * 0.6);
  verb.addMono(g, t, 0.14);
});

// ---------- pizzicato bass + timpani pulse (the adventure) ----------
clock.eachStep(2, 22, 8, (t, b, s) => {
  const k = sceneOf(t);
  if (calm(k)) return;
  const c = sc.chordAt(t);
  if (s % 2 === 0) bass.addMono(I.pizz(c.bass + (s === 4 ? 19 : 12)), t, 0.6);
  if (s === 0) { perc.addMono(I.timpani(c.bass + 12, { decay: 0.6 }), t, 0.55); }
  if (s === 7 && !sc.HITS.some((h) => Math.abs(h - (t + BEAT / 2)) < 0.01)) perc.addMono(I.timpani(c.bass + 12, { decay: 0.25 }), t, 0.25);
});
// low bass under the calm scenes
for (const c of sc.chords) {
  const k = c.t0 >= ev.end ? 'end' : sceneOf(c.t0 + 0.01);
  if (calm(k) || k === 'end') bass.addMono(I.bass(c.bass, c.t1 - c.t0, { bright: 0.15, sub: 1 }), c.t0, 0.32);
}

// ---------- the theme ----------
for (const n of sc.melody) {
  const k = n.scene;
  if (k === 'sirens') {
    // the Sirens sing the theme (two voices a sixth apart, wordless)
    const v1 = I.voice(n.midi, n.dur * 0.98, { syl: 'a', type: 'alto', seed: n.bar * 10 + 1, vib: 0.8 });
    const v2 = I.voice(n.midi - 9, n.dur * 0.98, { syl: 'o', type: 'alto', seed: n.bar * 10 + 2, vib: 0.8 });
    voice.addMono(v1, n.t, 0.42, -0.25); voice.addMono(v2, n.t, 0.28, 0.25);
    verb.addMono(v1, n.t, 0.3); dly.addMono(v1, n.t, 0.12);
  } else if (calm(k) || k === 'end') {
    const x = I.musicBox(n.midi, { decay: 1.4 });
    lead.addMono(x, n.t, 0.22); verb.addMono(x, n.t, 0.18); dly.addMono(x, n.t, 0.07);
  } else {
    const a = I.brassNote(n.midi - 12, n.dur * 0.9, { bright: 0.55, seed: n.bar });
    const st = I.strings(n.midi, n.dur * 0.95, { attack: 0.03, release: 0.25, bright: 0.8, seed: n.bar + 50 });
    lead.addStereo(a.L, a.R, n.t, 0.3); lead.addStereo(st.L, st.R, n.t, 0.16);
    verb.addStereo(a.L, a.R, n.t, 0.1);
  }
}

// ---------- scene-specific sound, every one tied to an event in the score ----------
const big = (t, root) => {
  fx.addMono(I.thwack(), t, 0.7);
  fx.addMono(I.subBoom(1.6), t, 0.55);
  perc.addMono(I.timpani(root, { decay: 1.0 }), t, 0.9);
  perc.addMono(I.crash(Math.round(t * 10)), t, 0.4);
  verb.addMono(I.crash(Math.round(t * 10)), t, 0.15);
};
// Ithaca: sea gulls of noise, a soft wave wash at the start
fx.addMono(I.noiseSweep(4, 300, 1200, { q: 0.6, pink: true, shape: (x) => Math.sin(Math.PI * x) }), T(0), 0.12);
// oars
for (const t of sc.oars) fx.addMono(I.woodTick(0.6), t, 0.18);
// sword clashes
for (const t of sc.clashes) { const b = I.bell(2300, 0.25, 2.3, 1.41); fx.addMono(b, t, 0.16, 0.3); fx.addMono(I.thwack(), t, 0.25, -0.2); }
// the horse rolls in (wooden creaks), then bursts open
for (let i = 0; i < 6; i++) fx.addMono(I.woodTick(0.35 + 0.05 * (i % 2)), T(6) + i * BEAT * 0.66, 0.22);
big(ev.horsePop, m('A2'));
// the Cyclops: heavy footsteps, then the stake
for (const bt of [0, 1, 2, 3]) fx.addMono(I.thud(55, 0.2), T(8, bt), 0.6);
fx.addMono(I.noiseSweep(1.2, 400, 2500, { q: 1, pink: true, shape: (x) => x * x }), ev.stake - 1.25, 0.18); // the run-up
big(ev.stake, m('D2'));
fx.addMono(I.bwomp(), ev.stake + BEAT, 0.3);
// the winds: a burst, then the storm
big(ev.bagOpen, m('C2'));
fx.addMono(I.noiseSweep(BAR * 1.1, 1800, 300, { q: 0.7, pink: true, shape: (x) => Math.exp(-x * 1.5) }), ev.bagOpen, 0.6);
fx.addMono(I.noiseSweep(BAR * 1.1, 600, 2400, { q: 1.5, pink: true, shape: (x) => Math.exp(-x * 2) }), ev.bagOpen, 0.25, 0.4);
// Circe: a sparkle, then POOF
for (let i = 0; i < 6; i++) fx.addMono(I.bell(1800 + i * 300, 0.4, 1.8, 2.01), T(12, 1) + i * BEAT / 3, 0.07, -0.5 + i * 0.2);
big(ev.poof, m('A2'));
fx.addMono(I.pop(1.4), ev.poof, 0.6);
for (const d of [0.4, 0.75, 1.1]) fx.addMono(I.pop(0.5 + d * 0.2), ev.poof + d, 0.25); // three little oinks
// Scylla: snapping jaws
for (const t of sc.snaps) fx.addMono(I.thwack(), t, 0.2, ((t * 7) % 1) - 0.5);
fx.addMono(I.noiseSweep(BAR * 2, 120, 600, { q: 2, pink: true, shape: (x) => 0.5 + 0.5 * Math.sin(x * 20) }), T(16), 0.18); // whirlpool
// the bow: string twang, the flight, the thunk
fx.addMono(I.guitar(m('E2'), 0.6, { bright: 0.9, sustain: 0.98 }), ev.arrowLoose, 0.6);
fx.addMono(I.whistle(ev.arrowHit - ev.arrowLoose - 0.05), ev.arrowLoose + 0.02, 0.12);
big(ev.arrowHit, m('A2'));
// the reunion: a gentle chime
fx.addMono(I.bell(1320, 2.2, 1.2, 2), ev.embrace, 0.12);
// scene titles flip in
for (const c of sc.captions) fx.addMono(I.paperFwip(0.9, Math.round(c.t * 10)), c.t - 0.03, 0.1);

// ---------- mix ----------
const stems = {
  perc, bass, pad, harp, lead, voice, fx,
  verb: reverb(verb, { room: 0.88, damp: 0.35 }),
  dly: pingpong(dly, BEAT * 0.75, 0.35, 3500),
};
const GAIN = { perc: 0.75, bass: 0.9, pad: 2.4, harp: 0.9, lead: 1.3, voice: 1.0, fx: 0.9, verb: 1, dly: 0.8 };
const out = path.join(__dirname, 'out');
const mix = MIX.mixdown(stems, GAIN, { stemDir: process.env.STEMS ? out : null });
MIX.highpass(mix, 25);
MIX.fadeOut(mix, DURATION - 1.8, DURATION);
const M = MIX.master(mix, parseFloat(process.env.DRIVE || '0.8'), undefined, { lufs: parseFloat(process.env.LUFS || '-14') });
MIX.writeWav(path.join(out, 'music.wav'), mix);
console.log(`wrote out/music.wav (${DURATION.toFixed(2)}s${M.lufs !== undefined ? `, ${M.lufs.toFixed(1)} LUFS at drive ${M.drive.toFixed(2)}` : ''})`);
