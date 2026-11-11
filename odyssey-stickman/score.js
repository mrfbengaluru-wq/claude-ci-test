// THE ODYSSEY, in stickmen — the score. Single source of truth for music AND picture.
// 12 scenes x 2 bars at 100 BPM (1 bar = 2.4 s). Every cut sits on a bar line, every hit is an event here.
(function () {
  const node = typeof require !== 'undefined';
  const U = node ? require('./engine/util') : globalThis.U;
  const MU = node ? require('./engine/music') : globalThis.MUSIC;
  const { m, makeClock, placeBar, makeChords } = MU;

  const FPS = 30;
  const FORMAT = U.pickFormat('16:9');
  const [W, H] = U.formatSize(FORMAT);
  const SAFE = U.safeArea(W, H);
  const WIDE = W / H > 1.2;
  const clock = makeClock({ bpm: 100, offset: 0.4 });
  const { T, BEAT } = clock;
  const BAR = BEAT * 4;
  const DURATION = T(24) + 3.2; // ~61 s

  // ---------- the scenes (2 bars each, chord per bar) ----------
  const SCENES = [
    { k: 'ithaca', ch: ['Dm', 'Bb'], title: 'Ithaca. Odysseus leaves for war.' },
    { k: 'sail', ch: ['F', 'C'], title: 'A thousand ships sail for Troy' },
    { k: 'siege', ch: ['Dm', 'A'], title: 'Ten long years of siege' },
    { k: 'horse', ch: ['Bb', 'A'], title: 'His trick: a wooden horse' },
    { k: 'cyclops', ch: ['Dm', 'Gm'], title: 'Trapped by the Cyclops' },
    { k: 'winds', ch: ['Bb', 'C'], title: 'The bag of winds is opened' },
    { k: 'circe', ch: ['Gm', 'A'], title: 'Circe turns the crew to pigs' },
    { k: 'sirens', ch: ['Dm', 'F'], title: 'Tied to the mast for the Sirens' },
    { k: 'scylla', ch: ['Gm', 'A'], title: 'Between Scylla and Charybdis' },
    { k: 'calypso', ch: ['Bb', 'F'], title: 'Seven years on Calypso’s island' },
    { k: 'bow', ch: ['Gm', 'A'], title: 'Home in disguise: the bow test' },
    { k: 'home', ch: ['D', 'D'], title: 'Penelope. Home at last.' },
  ].map((s, i) => ({ ...s, i, t0: T(i * 2), t1: T(i * 2 + 2) }));
  const sceneAt = (t) => SCENES[Math.max(0, Math.min(SCENES.length - 1, Math.floor((t - T(0)) / (2 * BAR))))];

  const S = {};
  for (const s of SCENES) S[s.k] = [s.t0, s.t1];
  S.intro = [0, T(0)]; S.outro = [T(24), DURATION];

  // ---------- harmony ----------
  const rows = [];
  SCENES.forEach((s, i) => s.ch.forEach((c, j) => rows.push([i * 2 + j, 0, 4, c])));
  rows.push([24, 0, 4, 'D'], [25, 0, 4, 'D']);
  const { chords, chordAt } = makeChords(clock, {
    Dm: { notes: ['A3', 'D4', 'F4'], bass: 'D2' },
    Bb: { notes: ['Bb3', 'D4', 'F4'], bass: 'Bb1' },
    F: { notes: ['A3', 'C4', 'F4'], bass: 'F2' },
    C: { notes: ['G3', 'C4', 'E4'], bass: 'C2' },
    A: { notes: ['A3', 'C#4', 'E4'], bass: 'A1' },
    Gm: { notes: ['G3', 'Bb3', 'D4'], bass: 'G2' },
    D: { notes: ['A3', 'D4', 'F#4'], bass: 'D2' },
  }, rows);

  // ---------- the theme: one 8th-note bar per chord ----------
  const PHRASE = {
    Dm: [['D5', 0, 2], ['E5', 2, 1], ['F5', 3, 1], ['A5', 4, 3], ['G5', 7, 1]],
    Bb: [['F5', 0, 3], ['D5', 3, 1], ['Bb4', 4, 2], ['C5', 6, 1], ['D5', 7, 1]],
    F: [['C5', 0, 2], ['F5', 2, 2], ['A5', 4, 2], ['G5', 6, 1], ['F5', 7, 1]],
    C: [['E5', 0, 3], ['D5', 3, 1], ['C5', 4, 2], ['G4', 6, 2]],
    A: [['E5', 0, 2], ['C#5', 2, 2], ['A4', 4, 2], ['E5', 6, 2]],
    Gm: [['D5', 0, 2], ['Bb4', 2, 1], ['G4', 3, 1], ['Bb4', 4, 2], ['D5', 6, 2]],
    D: [['F#5', 0, 2], ['E5', 2, 1], ['D5', 3, 1], ['A5', 4, 4]],
  };

  // ---------- the hits (each one: a sharp sound AND a sharp picture change) ----------
  const ev = {
    horsePop: T(7), // soldiers burst out of the horse
    stake: T(9), // the burning stake strikes the Cyclops' eye
    bagOpen: T(11), // the bag of winds bursts open: storm
    poof: T(13), // Circe's spell: crew -> pigs
    arrowLoose: T(20, 2), // the bowstring twangs...
    arrowHit: T(21), // ...the arrow flies through twelve axes and thunks into the post
    embrace: T(22, 2), // reunion
    end: T(24),
  };
  const HITS = [ev.horsePop, ev.stake, ev.bagOpen, ev.poof, ev.arrowHit];

  // melody: one bar per chord; leave an 8th of breath before every hit so the hit is clean
  const melody = [];
  for (let b = 0; b < 24; b++) {
    const c = rows[b][3];
    for (const n of placeBar(clock, PHRASE[c], b)) {
      const end = n.t + n.dur;
      const hit = HITS.find((h) => end > h - BEAT / 2 - 1e-6 && n.t < h - 1e-6);
      if (hit) { n.dur = hit - BEAT / 2 - n.t; if (n.dur < 0.1) continue; }
      melody.push({ ...n, bar: b, scene: SCENES[Math.floor(b / 2)].k });
    }
  }
  melody.push({ t: T(24), dur: 3, midi: m('D5'), bar: 24, scene: 'end' }, { t: T(24), dur: 3, midi: m('A5'), bar: 24, scene: 'end' });

  // sword clashes in the siege (beats 2 and 4) and oar strokes while sailing (every beat)
  const clashes = [];
  for (let b = 4; b < 6; b++) for (const bt of [1, 3]) clashes.push(T(b, bt));
  const oars = [];
  for (let b = 2; b < 4; b++) for (let bt = 0; bt < 4; bt++) oars.push(T(b, bt));
  // Scylla's heads snap on each beat
  const snaps = [];
  for (let b = 16; b < 18; b++) for (const bt of [0, 1, 2, 3]) if (!(b === 16 && bt === 0)) snaps.push(T(b, bt));

  const markers = {
    horse: { t: ev.horsePop, sync: 'av' },
    stake: { t: ev.stake, sync: 'av' },
    storm: { t: ev.bagOpen, sync: 'av' },
    poof: { t: ev.poof, sync: 'av' },
    arrow: { t: ev.arrowHit, sync: 'av' },
    sirens: T(14), scylla: T(16), home: T(22), end: ev.end,
  };

  const captions = SCENES.map((s) => ({ t: s.t0 + (s.i === 0 ? BAR : 0.15), end: s.t1 - 0.25, text: s.title, scene: s.k }));
  const subtitles = captions.map((c) => ({ t: c.t, end: c.end, text: c.text }));

  const SCORE = { FPS, FORMAT, W, H, SAFE, WIDE, DURATION, clock, T, BEAT, BAR, S, m, chords, chordAt, SCENES, sceneAt, ev, HITS, melody, clashes, oars, snaps, markers, captions, subtitles };
  if (node) module.exports = SCORE; else globalThis.SCORE = SCORE;
})();
