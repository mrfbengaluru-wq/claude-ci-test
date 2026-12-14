// ZENITH · an original superhero universe, as a Bronze-age four-colour crowd poster.
// The idea: everything erupts from the logo. The burst behind ZENITH is the one light; every hero
// and villain is lit from it, and the Eclipse King looms over it from the top, about to eat a moon.
import { rng, type Ctx, type P } from "./core";
import {
  INK, PAPER, SHADE, add, all, bolt, boltShape, brush, circ, clipS, curve, dirOf, dots, face, figure, fillS, group, lerp, limb, mul, norm,
  part, perp, pg, pose, rot, sm, stroke, sub, union, type Dress, type Fig, type Look, type Shape,
} from "./zkit";

export const C: P = [540, 1010];
const SKY = "#7fb6d6", SKY2 = "#a9d1e0", CREAM = "#eedfbd", DUSK = "#c98a6a";
const R = { red: "#d8312c", blue: "#2f6fd0", gold: "#f2b928", white: "#f6f1e3", skin: "#f0b98c", skin2: "#c98a5e", skin3: "#8a5a3c" };
const look = (at: P, u: number): Look => ({ light: norm(add(mul(norm(sub(C, at)), 0.62), mul(norm([-0.55, -0.83]), 0.5))), ink: Math.max(2.2, u * 0.052), shade: SHADE, dot: Math.max(4.2, u * 0.075) });
const line = (c: Ctx, s: Shape, w: number) => { c.beginPath(); s.build(c); c.lineWidth = w; c.strokeStyle = INK; c.lineJoin = "round"; c.stroke(); };
const star = (cx: number, cy: number, r0: number, r1: number, n = 5, a0 = -Math.PI / 2): P[] => Array.from({ length: n * 2 }, (_, i) => { const a = a0 + (i / (n * 2)) * Math.PI * 2, r = i % 2 ? r0 : r1; return [cx + Math.cos(a) * r, cy + Math.sin(a) * r] as P; });

// ================================================================ background: shards radiating from the logo
const WEDGES = [-148, -112, -72, -34, 6, 44, 82, 118, 158, 212]; // degrees, canvas atan2 (0 = right, 90 = down)
const wedge = (a0: number, a1: number, gut = 7): Shape => {
  const r = 3000, d0 = (a0 * Math.PI) / 180, d1 = (a1 * Math.PI) / 180, n0: P = [Math.cos(d0), Math.sin(d0)], n1: P = [Math.cos(d1), Math.sin(d1)];
  const o0 = mul(perp(n0), gut), o1 = mul(perp(n1), -gut);
  return pg([add(C, add(o0, o1)), add(add(C, o0), mul(n0, r)), add(add(C, o1), mul(n1, r))]);
};
const towers = (c: Ctx, seed: number, x0: number, x1: number, base: number, hMin: number, hMax: number, col: string, win: string, deco = false) => {
  const r = rng(seed); let x = x0;
  while (x < x1) {
    const w = 40 + r() * 70, h = hMin + r() * (hMax - hMin), top = base - h, s = pg([[x, base], [x, top], [x + w, top], [x + w, base]]);
    fillS(c, s, col);
    if (deco && r() > 0.5) { const sp = pg([[x + w * 0.2, top], [x + w * 0.5, top - h * 0.35], [x + w * 0.8, top]]); fillS(c, sp, col); line(c, sp, 2); }
    c.fillStyle = win; for (let yy = top + 10; yy < base - 8; yy += 14) for (let xx = x + 7; xx < x + w - 8; xx += 12) if (r() > 0.25) c.fillRect(xx, yy, 5, 7);
    line(c, s, 2.2); x += w + 4 + r() * 10;
  }
};
const clouds = (c: Ctx, seed: number, n: number, bb: [number, number, number, number], col: string) => {
  const r = rng(seed);
  for (let i = 0; i < n; i++) { const cx = bb[0] + r() * (bb[2] - bb[0]), cy = bb[1] + r() * (bb[3] - bb[1]), s = 30 + r() * 50; const pts: P[] = []; for (let k = 0; k < 9; k++) { const a = (k / 9) * Math.PI * 2, rr = s * (k % 2 ? 0.75 : 1.05) * (a > 0 && a < Math.PI ? 0.55 : 1); pts.push([cx + Math.cos(a) * rr * 1.6, cy + Math.sin(a) * rr * 0.8]); } const sh = sm(pts); fillS(c, sh, col); line(c, sh, 2); }
};
const background = (c: Ctx) => {
  const W = WEDGES;
  // 1 · the art-deco metropolis, morning
  shard(c, W[0], W[1], (cc) => { all(cc, SKY); dots(cc, [0, 0, 600, 1100], 9, 2.4, SKY2, 15); clouds(cc, 3, 6, [0, 100, 500, 500], "#fbf3df"); towers(cc, 11, -20, 520, 1010, 260, 640, CREAM, "#b9a37a", true);
    const sp = pg([[95, 1010], [95, 330], [120, 260], [132, 120], [144, 260], [169, 330], [169, 1010]]); fillS(cc, sp, "#e7d2a6"); line(cc, sp, 2.5); for (let y = 360; y < 1000; y += 30) stroke(cc, [[100, y], [164, y]], 1.4); });
  // 2 · deep space behind the king
  shard(c, W[1], W[2], (cc) => { all(cc, "#2a1a4a"); dots(cc, [100, 0, 1000, 1010], 8, 2.6, "#45306e", 75); const r = rng(5); cc.fillStyle = "#fff3c4"; for (let i = 0; i < 90; i++) { const x = r() * 1080, y = r() * 900, s = r() < 0.1 ? 3 : 1.3; fillS(cc, pg(star(x, y, s * 0.4, s * 1.6, 4)), "#fff3c4"); } });
  // 3 · the golden alien city at dusk
  shard(c, W[2], W[3], (cc) => { all(cc, DUSK); dots(cc, [500, 0, 1080, 1000], 9, 3, "#e0a06e", 30); fillS(cc, pg([[540, 1010], [1080, 600], [1080, 1010]]), "#b86a8a");
    const r = rng(21); for (let i = 0; i < 7; i++) { const x = 720 + i * 55 + r() * 20, h = 200 + r() * 330, w = 30 + r() * 26, s = sm([[x - w, 1000], [x - w, 1000 - h * 0.6], [x - w * 0.6, 1000 - h * 0.85], [x, 1000 - h], [x + w * 0.6, 1000 - h * 0.85], [x + w, 1000 - h * 0.6], [x + w, 1000]], 0.5); fillS(cc, s, "#f0c25a"); line(cc, s, 2.2); fillS(cc, circ(x, 1000 - h * 0.7, w * 0.4), "#fff0b0"); line(cc, circ(x, 1000 - h * 0.7, w * 0.4), 1.6); } });
  // 4 · the coastal citadel, teal sea
  shard(c, W[3], W[4], (cc) => { all(cc, "#f2d9a4"); fillS(cc, pg([[540, 1010], [1080, 900], [1080, 1300], [540, 1100]]), "#2f9fa0"); dots(cc, [540, 880, 1080, 1300], 8, 2.6, "#59c2bd", 0); for (let k = 0; k < 6; k++) stroke(cc, [[700 + k * 60, 1000 + k * 12], [760 + k * 60, 998 + k * 12]], 2); towers(cc, 31, 640, 1080, 960, 80, 260, "#dfe8e4", "#7fa9a6"); });
  // 5 · the ruined avenue, smoke
  shard(c, W[4], W[5], (cc) => { all(cc, "#e88b4a"); dots(cc, [500, 1000, 1080, 1920], 10, 3.4, "#f2b45e", 60); clouds(cc, 9, 7, [560, 1250, 1080, 1700], "#9a6a5a"); towers(cc, 41, 540, 1080, 1700, 100, 420, "#7a5a52", "#3a2a2a"); });
  // 6 · the crater, crackling
  shard(c, W[5], W[6], (cc) => { all(cc, "#3a2b5e"); dots(cc, [200, 1000, 900, 1920], 8, 3, "#5a46a0", 45); const r = rng(77); for (let i = 0; i < 8; i++) { const a: P = [380 + r() * 320, 1150 + r() * 500]; fillS(cc, boltShape(bolt(a, add(a, [r() * 200 - 100, 180]), i + 3, 6, 0.25), 4), "#7ee8ff"); } });
  // 7 · the neon night district
  shard(c, W[6], W[7], (cc) => { all(cc, "#1f3d4a"); dots(cc, [0, 1000, 600, 1920], 9, 3, "#2f5b66", 15); towers(cc, 61, -20, 560, 1700, 160, 520, "#2a4d55", "#9ff0a8"); });
  // 8 · the mountain sanctum, mist
  shard(c, W[7], W[8], (cc) => { all(cc, "#b6d7b0"); dots(cc, [0, 600, 540, 1500], 9, 2.6, "#d4ead0", 30); const m = sm([[-50, 1300], [80, 820], [180, 960], [300, 760], [460, 1100], [540, 1300]], 0.4); fillS(cc, m, "#6a9a7a"); line(cc, m, 2.2); const t = pg([[230, 800], [260, 740], [290, 800]]); fillS(cc, t, "#c8342a"); line(cc, t, 2); });
  // 9 · harbour sunset (wraps to the first)
  shard(c, W[8], W[9], (cc) => { all(cc, "#f0a860"); dots(cc, [0, 500, 540, 1100], 9, 3, "#f7c27e", 45); towers(cc, 71, -20, 540, 1010, 120, 330, "#b0584a", "#ffe08a"); });
};
const shard = (c: Ctx, a0: number, a1: number, paint: (c: Ctx) => void) => {
  const s = wedge(a0, a1); c.save(); clipS(c, s); paint(c);
  c.globalCompositeOperation = "multiply"; c.globalAlpha = 0.18; all(c, "#c9a77a"); c.restore(); line(c, s, 4);
};

// ================================================================ the logo
const LETTERS: Record<string, (k: number, j: number) => P[]> = {
  Z: (k) => [[0, 0], [1, 0], [1, k], [k * 1.5, 1 - k], [1, 1 - k], [1, 1], [0, 1], [0, 1 - k], [1 - k * 1.5, k], [0, k]],
  E: (k, j) => [[0, 0], [1, 0], [1, k], [j, k], [j, 0.5 - k / 2], [0.86, 0.5 - k / 2], [0.86, 0.5 + k / 2], [j, 0.5 + k / 2], [j, 1 - k], [1, 1 - k], [1, 1], [0, 1]],
  N: (_k, j) => [[0, 0], [j * 1.1, 0], [1 - j, 0.6], [1 - j, 0], [1, 0], [1, 1], [1 - j * 1.1, 1], [j, 0.4], [j, 1], [0, 1]],
  I: () => [[0, 0], [1, 0], [1, 1], [0, 1]],
  T: (k, j) => [[0, 0], [1, 0], [1, k], [0.5 + j / 2, k], [0.5 + j / 2, 1], [0.5 - j / 2, 1], [0.5 - j / 2, k], [0, k]],
  H: (k, j) => [[0, 0], [j, 0], [j, 0.5 - k / 2], [1 - j, 0.5 - k / 2], [1 - j, 0], [1, 0], [1, 1], [1 - j, 1], [1 - j, 0.5 + k / 2], [j, 0.5 + k / 2], [j, 1], [0, 1]],
};
const flash = (c: Ctx) => {
  // the burst: a ragged yellow star over a white flash, with red spikes behind
  fillS(c, pg(burstPts(C[0], C[1], 200, 470, 18, 7, 0.1)), "#e8452c"); line(c, pg(burstPts(C[0], C[1], 200, 470, 18, 7, 0.1)), 4);
  const b = pg(burstPts(C[0], C[1], 190, 420, 26, 3, 0)); fillS(c, b, "#ffd43a"); c.save(); clipS(c, b); dots(c, [100, 600, 980, 1420], 9, 3.2, "#ffb21e", 15, (x, y) => Math.min(1.2, Math.hypot(x - C[0], y - C[1]) / 330)); c.restore(); line(c, b, 4);
  fillS(c, pg(burstPts(C[0], C[1], 170, 300, 26, 4, 0.06)), "#fff6c8");
};
const logo = (c: Ctx) => {
  c.save(); c.translate(C[0], C[1]); c.rotate((-4 * Math.PI) / 180);
  const W = 640, H = 176;
  const box = pg([[-W / 2, -H / 2], [W / 2, -H / 2], [W / 2, H / 2], [-W / 2, H / 2]]);
  fillS(c, pg([[-W / 2 + 14, -H / 2 + 14], [W / 2 + 14, -H / 2 + 14], [W / 2 + 14, H / 2 + 14], [-W / 2 + 14, H / 2 + 14]]), INK);
  fillS(c, box, "#d6232b"); c.save(); clipS(c, box); dots(c, [-W / 2, -H / 2, W / 2, H / 2], 7, 1.6, "#b0141f", 45); c.restore();
  line(c, box, 6); line(c, pg([[-W / 2 + 12, -H / 2 + 12], [W / 2 - 12, -H / 2 + 12], [W / 2 - 12, H / 2 - 12], [-W / 2 + 12, H / 2 - 12]]), 4); c.strokeStyle = "#fff6e8"; c.lineWidth = 3; c.beginPath(); c.rect(-W / 2 + 12, -H / 2 + 12, W - 24, H - 24); c.stroke();
  const word = "ZENITH", widths: Record<string, number> = { Z: 96, E: 86, N: 100, I: 40, T: 92, H: 100 }, gap = 10, lh = 128, ky = 0.24;
  const total = [...word].reduce((a, ch) => a + widths[ch], 0) + gap * (word.length - 1); let x = -total / 2;
  const shapes: Shape[] = [];
  for (const ch of word) { const w = widths[ch], j = 34 / w; shapes.push(pg(LETTERS[ch](ky, j).map(([u, v]) => [x + u * w, -lh / 2 + v * lh] as P))); x += w + gap; }
  for (let d = 9; d > 0; d -= 1) for (const s of shapes) { c.save(); c.translate(d, d); fillS(c, s, d === 9 ? INK : "#7a0d16"); c.restore(); }
  for (const s of shapes) { fillS(c, s, "#fffaf0"); c.save(); clipS(c, s); fillS(c, pg([[-400, 10], [400, 10], [400, 80], [-400, 80]]), "#f3dcb8"); c.restore(); line(c, s, 4); }
  c.restore();
};
const burstPts = (cx: number, cy: number, r0: number, r1: number, n: number, seed: number, jit: number): P[] => { const r = rng(seed), pts: P[] = []; for (let i = 0; i < n * 2; i++) { const a = (i / (n * 2)) * Math.PI * 2 + (r() - 0.5) * jit, rr = i % 2 ? r0 * (0.9 + r() * 0.2) : r1 * (0.7 + r() * 0.5); pts.push([cx + Math.cos(a) * rr * 1.15, cy + Math.sin(a) * rr * 0.92]); } return pts; };

// ================================================================ THE ECLIPSE KING · devourer of moons
const KV = "#4b2a7a", KV2 = "#6b3fa6", KG = "#f2b928", KR = "#b8283a", KC = "#7ff3ff";
const eclipseKing = (c: Ctx) => {
  const L = look([540, 300], 190), cx = 540;
  // the eclipse he wears as a halo: black sun, flaring corona
  const cor = pg(burstPts(cx, 200, 190, 300, 30, 13, 0.08)); fillS(c, cor, "#ff9d2a"); line(c, cor, 3); fillS(c, pg(burstPts(cx, 200, 180, 245, 30, 14, 0.05)), "#ffe27a");
  fillS(c, circ(cx, 200, 182), "#120c1c"); c.save(); clipS(c, circ(cx, 200, 182)); dots(c, [340, 0, 740, 400], 10, 2.5, "#2a1d40", 30); c.restore(); line(c, circ(cx, 200, 182), 5);
  // cape behind the shoulders
  const cape = sm([[170, 360], [330, 300], [750, 300], [910, 360], [1040, 700], [880, 640], [760, 760], [540, 700], [320, 760], [200, 640], [40, 700]], 0.5);
  part(c, cape, "#8a1f3a", L, { size: 120, hatch: true });
  for (const x of [230, 330, 750, 850]) brush(c, [[x, 380], [x + (x < 540 ? -30 : 30), 560], [x + (x < 540 ? -50 : 50), 760]], 4);
  // the raised arm and gauntlet, holding a cracked moon over the golden city
  const sh: P = [790, 380], el: P = [905, 330], wr: P = [930, 215];
  group(c, [{ s: limb(sh, el, 150, 120), fill: KV, size: 120 }, { s: limb(el, wr, 125, 100), fill: KV2, size: 100 }], L, 5);
  for (const t of [0.3, 0.6]) stroke(c, [lerp(el, wr, t), add(lerp(el, wr, t), [55, 25])], 3);
  const moon = circ(975, 135, 92); part(c, moon, "#e9e4cf", L, { size: 90 }); c.save(); clipS(c, moon); const r = rng(8); for (let i = 0; i < 6; i++) { const q: P = [915 + r() * 120, 75 + r() * 120], rr = 8 + r() * 16; fillS(c, circ(q[0], q[1], rr), "#c9c2a8"); line(c, circ(q[0], q[1], rr), 2); } stroke(c, [[930, 60], [965, 120], [948, 160], [990, 228]], 3.5); stroke(c, [[965, 120], [1030, 135]], 3); c.restore();
  const fingers = [[-60, -30], [-28, -60], [10, -68], [44, -50]] as P[];
  for (const f of fingers) part(c, limb(add(wr, [f[0] * 0.5, -10]), add(wr, [f[0] * 1.1 + 20, f[1] - 30]), 40, 30), KG, L, { size: 30, line: 4 });
  part(c, sm([add(wr, [-60, -10]), add(wr, [40, -30]), add(wr, [60, 30]), add(wr, [-40, 40])]), KG, L, { size: 60, line: 4 });
  // shoulders and breastplate
  const chest = sm([[290, 330], [460, 300], [620, 300], [790, 330], [770, 470], [650, 640], [430, 640], [310, 470]], 0.7);
  part(c, chest, KV, L, { size: 140, hatch: true, deco: (cc) => { fillS(cc, pg([[540, 330], [700, 360], [640, 600], [540, 640], [440, 600], [380, 360]]), KV2); stroke(cc, [[540, 340], [540, 640]], 3);
    for (const y of [560, 600, 640]) { const sg = pg([[450, y - 18], [630, y - 18], [610, y + 14], [470, y + 14]]); fillS(cc, sg, KV); line(cc, sg, 3); }
    for (const sg of [-1, 1]) { stroke(cc, [[540 + sg * 30, 380], [540 + sg * 150, 360], [540 + sg * 120, 520]], 3); stroke(cc, [[540 + sg * 160, 340], [540 + sg * 230, 360]], 3, KG); } } });
  const gorget = sm([[420, 300], [540, 285], [660, 300], [640, 345], [540, 365], [440, 345]], 0.6); part(c, gorget, KG, L, { size: 40, line: 4 });
  for (const s of [-1, 1]) {
    const pa = sm([[cx + s * 140, 300], [cx + s * 270, 280], [cx + s * 380, 340], [cx + s * 400, 450], [cx + s * 330, 470], [cx + s * 230, 420]], 0.7);
    part(c, pa, KR, L, { size: 110, deco: (cc) => { fillS(cc, sm([[cx + s * 170, 310], [cx + s * 270, 292], [cx + s * 360, 340], [cx + s * 300, 330]]), KG); } });
    for (let k = 0; k < 4; k++) { const q: P = [cx + s * (250 + k * 30), 300 + k * 30 + 25]; fillS(c, circ(q[0], q[1], 6), KG); line(c, circ(q[0], q[1], 6), 2); }
  }
  // the core: a cyan diamond that is the only cool light in the top of the poster
  const core = pg([[540, 400], [590, 470], [540, 540], [490, 470]]); fillS(c, pg([[540, 375], [612, 470], [540, 565], [468, 470]]), KG); line(c, pg([[540, 375], [612, 470], [540, 565], [468, 470]]), 4);
  fillS(c, core, KC); c.save(); clipS(c, core); fillS(c, pg([[540, 400], [560, 470], [540, 540], [520, 470]]), "#ffffff"); c.restore(); line(c, core, 3.5);
  // the helm: a crown of three spires, cheek guards, a face lost in its own eclipse, two burning slits
  for (const [x, h, w] of [[540, -50, 40], [462, 0, 28], [618, 0, 28]] as [number, number, number][]) { const sp = pg([[x - w, 120], [x - w * 0.3, h + 40], [x, h], [x + w * 0.3, h + 40], [x + w, 120]]); part(c, sp, KG, L, { size: 30, line: 4 }); }
  const helm = sm([[405, 315], [395, 205], [415, 115], [470, 72], [540, 58], [610, 72], [665, 115], [685, 205], [675, 315], [605, 345], [540, 360], [475, 345]], 0.6);
  part(c, helm, KV, L, { size: 130, hatch: true, deco: (cc) => {
    fillS(cc, pg([[400, 220], [470, 250], [480, 340], [405, 330]]), KV2); fillS(cc, pg([[680, 220], [610, 250], [600, 340], [675, 330]]), KV2);
    fillS(cc, pg([[425, 105], [540, 150], [655, 105], [668, 138], [540, 182], [412, 138]]), KG);
    fillS(cc, pg([[528, 60], [552, 60], [548, 150], [532, 150]]), KG);
  } });
  const visor = sm([[468, 168], [540, 192], [612, 168], [604, 262], [570, 312], [540, 322], [510, 312], [476, 262]], 0.5);
  fillS(c, visor, "#0d0915"); line(c, visor, 4); line(c, pg([[425, 105], [540, 150], [655, 105], [668, 138], [540, 182], [412, 138]]), 3.5);
  for (const sg of [-1, 1]) { stroke(c, [[540 + sg * 135, 200], [540 + sg * 70, 250], [540 + sg * 62, 340]], 3.5); }
  for (const s of [-1, 1]) { const e = pg([[540 + s * 14, 222], [540 + s * 62, 200], [540 + s * 56, 224], [540 + s * 18, 232]]); c.save(); c.globalCompositeOperation = "screen"; fillS(c, circ(540 + s * 40, 218, 34), "#ff9d2a", 0.4); c.restore(); fillS(c, e, "#fffbd0"); }
  for (let k = -2; k <= 2; k++) stroke(c, [[540 + k * 11, 262], [540 + k * 9, 305]], 4, KG);
};

// ================================================================ the cast
// CAPTAIN MERIDIAN · leader of the Zenith Guard. Sky-blue and white, a gold compass rose, a kite shield.
const meridian: Dress = {
  skin: R.skin, hand: R.red, boot: R.red, arm: [[0, R.blue], [0.62, R.red]], leg: [[0, R.blue], [0.7, R.red]],
  torso: (c, F) => { all(c, R.blue); const t = F.tp; fillS(c, sm([t(-0.34, -0.3), t(0.34, -0.3), t(0.56, 0.3), t(0.26, 0.7), t(0, 0.8), t(-0.26, 0.7), t(-0.56, 0.3)], 0.6), R.white); fillS(c, pg([t(-1.3, 0.8), t(1.3, 0.8), t(1.3, 0.9), t(-1.3, 0.9)]), R.red); },
  torsoInk: (c, F) => { const q = F.tp(0, 0.33), s = F.u * 0.48; const st = pg(star(q[0], q[1], s * 0.3, s, 4)); fillS(c, st, R.gold); line(c, st, F.L.ink * 0.8); const st2 = pg(star(q[0], q[1], s * 0.2, s * 0.5, 4, -Math.PI / 4)); fillS(c, st2, R.gold); line(c, st2, F.L.ink * 0.6); },
  head: (c, F) => face(c, F, { skin: R.skin, mask: "cowl", maskCol: R.blue, mouth: "grit", chinCleft: true }, undefined, (cc) => {
    for (const s of [-1, 1]) { const hp = F.hp, w = sm([hp(s * 0.34, -0.2), hp(s * 0.66, -0.46), hp(s * 0.58, -0.3), hp(s * 0.76, -0.34), hp(s * 0.5, -0.08)], 0.4); fillS(cc, w, R.white); line(cc, w, F.L.ink * 0.8); }
  }),
  front: (c, F) => { // the kite shield on the near arm
    const w = F.wr[1], d = norm(sub(F.wr[1], F.el[1])), n = perp(d), q = add(w, mul(d, -F.u * 0.4)), u = F.u;
    const sh = pg([add(q, mul(n, -u * 0.95)), add(add(q, mul(n, -u * 0.1)), mul(d, -u * 0.9)), add(add(q, mul(n, u * 0.95)), mul(d, -u * 0.1)), add(add(q, mul(n, u * 0.15)), mul(d, u * 1.6))]);
    part(c, sh, R.white, F.L, { size: u * 1.2, deco: (cc) => { const st = pg(star(q[0], q[1] + u * 0.05, u * 0.18, u * 0.6, 4)); fillS(cc, pg([add(q, mul(n, -u * 0.75)), add(add(q, mul(n, -u * 0.08)), mul(d, -u * 0.7)), add(add(q, mul(n, u * 0.75)), mul(d, -u * 0.08)), add(add(q, mul(n, u * 0.12)), mul(d, u * 1.3))]), R.blue); fillS(cc, st, R.gold); line(cc, st, F.L.ink * 0.7); } });
  },
  order: ["legL", "legR", "neck", "torso", "head", "armL", "armR", "front"],
};

// AUREA · the winged lancer. White-gold armour, red braid, golden wings.
const aurea: Dress = {
  fem: true, skin: R.skin2, hand: R.gold, boot: R.gold, arm: [[0, R.skin2], [0.6, R.gold]], leg: [[0, R.skin2], [0.62, R.gold]],
  torso: (c, F) => { const t = F.tp; all(c, R.white); fillS(c, pg([t(-1.3, 0.62), t(1.3, 0.62), t(1.3, 0.72), t(-1.3, 0.72)]), R.gold); fillS(c, pg([t(-1.3, -0.4), t(-0.25, -0.4), t(-0.1, 0.0), t(-1.3, 0.05)]), R.skin2); fillS(c, pg([t(1.3, -0.4), t(0.25, -0.4), t(0.1, 0.0), t(1.3, 0.05)]), R.skin2); for (let k = -3; k <= 3; k++) { fillS(c, pg([t(k * 0.2 - 0.08, 0.72), t(k * 0.2 + 0.08, 0.72), t(k * 0.24 + 0.08, 1.3), t(k * 0.24 - 0.08, 1.3)]), k % 2 ? R.gold : R.red); } },
  torsoInk: (c, F) => { const t = F.tp; brush(c, [t(-0.1, 0.0), t(-0.6, 0.06)], F.L.ink * 0.8); brush(c, [t(0.1, 0.0), t(0.6, 0.06)], F.L.ink * 0.8); for (let k = -3; k <= 3; k++) stroke(c, [t(k * 0.2 - 0.08, 0.72), t(k * 0.24 - 0.08, 1.2)], F.L.ink * 0.5); },
  head: (c, F) => face(c, F, { skin: R.skin2, fem: true, mouth: "shout", lips: "#b83a3a", eyeCol: "#2f6a3a", lids: "#d89a3a" }, (cc) => {
    const hp = F.hp; const braid = sm([hp(0.2, -0.3), hp(0.7, -0.1), hp(1.1, 0.3), hp(1.5, 0.4), hp(1.3, 0.55), hp(0.9, 0.45), hp(0.4, 0.2)], 0.8); part(cc, braid, "#c8342a", F.L, { size: F.hs * 0.3 }); for (let k = 0; k < 5; k++) brush(cc, [hp(0.5 + k * 0.18, -0.05 + k * 0.1), hp(0.58 + k * 0.18, 0.12 + k * 0.08)], F.L.ink * 0.6);
  }, (cc) => {
    const hp = F.hp; const helm = sm([hp(-0.42, -0.08), hp(-0.4, -0.42), hp(0, -0.62), hp(0.4, -0.42), hp(0.42, -0.08), hp(0.3, -0.2), hp(0, -0.24), hp(-0.3, -0.2)], 0.7); part(cc, helm, R.gold, F.L, { size: F.hs * 0.4, noDots: true });
    for (const s of [-1, 1]) { const wg = sm([hp(s * 0.38, -0.3), hp(s * 0.8, -0.75), hp(s * 0.7, -0.5), hp(s * 0.95, -0.6), hp(s * 0.7, -0.3), hp(s * 0.85, -0.3), hp(s * 0.45, -0.15)], 0.4); part(cc, wg, R.white, F.L, { size: F.hs * 0.2, noDots: true }); }
  }),
  behind: (c, F) => { // great wings, feathers laid in three rows
    for (const s of [-1, 1]) {
      const root = F.tp(s * 0.45, 0.15), u = F.u, dir = s < 0 ? -1 : 1;
      for (let row = 0; row < 3; row++) for (let k = 7; k >= 0; k--) {
        const a = (s < 0 ? -128 : 128) + dir * (k * 9 - 4) - row * dir * 8, l = u * (4.0 - row * 1.0) * (1 - k * 0.05), tip = add(root, mul(dirOf(a), l));
        const fe = sm([add(root, mul(perp(dirOf(a)), u * 0.2)), add(lerp(root, tip, 0.72), mul(perp(dirOf(a)), u * 0.3)), tip, add(lerp(root, tip, 0.72), mul(perp(dirOf(a)), -u * 0.22)), add(root, mul(perp(dirOf(a)), -u * 0.12))], 0.8);
        part(c, fe, row === 0 ? "#fbf4dc" : row === 1 ? "#f6dc8a" : R.gold, F.L, { size: u * 0.28, line: F.L.ink * 0.7, noDots: row === 0 });
      }
    }
  },
  front: (c, F) => { // the spear in the raised hand
    const w = F.wr[1], d = norm(sub(F.wr[1], F.el[1])), u = F.u, a = add(w, mul(rot(d, -20), -u * 3.2)), b = add(w, mul(rot(d, -20), u * 2.4));
    part(c, limb(a, b, u * 0.14, u * 0.12), "#8a5a2c", F.L, { size: u * 0.1, line: F.L.ink * 0.8, noDots: true });
    const dd = norm(sub(b, a)), n = perp(dd), head = pg([add(b, mul(n, u * 0.22)), add(b, mul(dd, u * 1.1)), add(b, mul(n, -u * 0.22)), add(b, mul(dd, -u * 0.15))]);
    part(c, head, "#e8eef2", F.L, { size: u * 0.2, line: F.L.ink * 0.9 });
  },
  order: ["behind", "legL", "legR", "armL", "neck", "torso", "head", "armR", "front"],
};

// GEARJACK · the diving-bell mech. Copper plate, teal joints, one beam cannon.
const COP = "#d0702e", TEAL = "#1f9a9a";
const plates = (c: Ctx, F: Fig) => { const r = rng(17), o = F.Pv, u = F.u; for (let i = 0; i < 40; i++) { const a: P = [o[0] + (r() - 0.5) * u * 5, o[1] - u * 4 + r() * u * 7]; stroke(c, [a, add(a, [u * (0.3 + r() * 0.3), u * (r() - 0.5) * 0.1])], u * 0.03); fillS(c, circ(a[0] + u * 0.05, a[1] + u * 0.08, u * 0.03), "#7a3a1a"); } };
const gearjack: Dress = {
  tex: plates, skin: COP, hand: COP, boot: COP, arm: [[0, COP], [0.5, TEAL], [0.62, COP]], leg: [[0, COP], [0.5, TEAL], [0.6, COP]], muscles: false,
  torso: (c, F) => { const t = F.tp; all(c, COP); fillS(c, sm([t(-0.6, 0.0), t(0.6, 0.0), t(0.5, 0.55), t(0, 0.7), t(-0.5, 0.55)], 0.7), "#e8925a"); fillS(c, pg([t(-1.3, 0.75), t(1.3, 0.75), t(1.3, 1.3), t(-1.3, 1.3)]), TEAL); },
  torsoInk: (c, F) => { const t = F.tp, q = t(0, 0.3), w = F.L.ink; for (const [x, y] of [[-0.5, 0.05], [0.5, 0.05], [-0.42, 0.5], [0.42, 0.5]]) { const p = t(x, y); fillS(c, circ(p[0], p[1], F.u * 0.05), "#7a3a1a"); } fillS(c, circ(q[0], q[1], F.u * 0.26), TEAL); line(c, circ(q[0], q[1], F.u * 0.26), w); fillS(c, circ(q[0], q[1], F.u * 0.15), "#bfffff"); line(c, circ(q[0], q[1], F.u * 0.15), w * 0.7); brush(c, [t(-0.6, 0.0), t(-0.5, 0.55), t(0, 0.7), t(0.5, 0.55), t(0.6, 0.0)], w * 0.8); },
  head: (c, F) => { const hp = F.hp, L = F.L, u = F.hs;
    const bell = sm([hp(-0.55, 0.35), hp(-0.62, -0.1), hp(-0.4, -0.5), hp(0, -0.62), hp(0.4, -0.5), hp(0.62, -0.1), hp(0.55, 0.35), hp(0, 0.45)], 0.9);
    part(c, bell, COP, L, { size: u * 0.6 });
    const port = circ(...hp(0.08, -0.02), u * 0.3); fillS(c, port, "#1a3a4a"); c.save(); clipS(c, port); fillS(c, circ(...hp(0.18, -0.12), u * 0.16), "#2f6a7a"); for (const s of [-1, 1]) fillS(c, pg([hp(0.08 + s * 0.06, -0.06), hp(0.08 + s * 0.2, -0.1), hp(0.08 + s * 0.17, 0.0), hp(0.08 + s * 0.06, 0.0)]), "#c8ffff"); c.restore();
    c.lineWidth = L.ink * 2.2; c.strokeStyle = INK; c.beginPath(); port.build(c); c.stroke(); c.lineWidth = L.ink * 1.2; c.strokeStyle = "#f2b45e"; c.beginPath(); port.build(c); c.stroke();
    for (let k = 0; k < 8; k++) { const a = (k / 8) * Math.PI * 2, p = add(hp(0.08, -0.02), [Math.cos(a) * u * 0.38, Math.sin(a) * u * 0.38]); fillS(c, circ(p[0], p[1], u * 0.03), "#7a3a1a"); }
    stroke(c, [hp(-0.3, -0.5), hp(-0.45, -0.9)], L.ink); fillS(c, circ(...hp(-0.45, -0.92), u * 0.06), "#ff4a3a"); line(c, circ(...hp(-0.45, -0.92), u * 0.06), L.ink * 0.6); },
  front: (c, F) => { // the beam cannon replaces the near forearm; the beam goes for the moon
    const e = F.el[1], w = F.wr[1], d = norm(sub(w, e)), u = F.u, mz = add(w, mul(d, u * 0.7));
    group(c, [{ s: limb(F.sh[1], e, u * 0.78, u * 0.55), fill: COP, size: u * 0.6 }, { s: circ(...F.sh[1], u * 0.5), fill: "#e8925a", size: u * 0.5 }], F.L);
    for (const t of [0.35, 0.65]) stroke(c, [add(lerp(F.sh[1], e, t), mul(perp(norm(sub(e, F.sh[1]))), u * 0.38)), add(lerp(F.sh[1], e, t), mul(perp(norm(sub(e, F.sh[1]))), -u * 0.38))], F.L.ink * 0.6);
    const beamEnd: P = [985, 150], bn = perp(norm(sub(beamEnd, mz)));
    const beam = pg([add(mz, mul(bn, u * 0.3)), add(beamEnd, mul(bn, u * 0.55)), add(beamEnd, mul(bn, -u * 0.55)), add(mz, mul(bn, -u * 0.3))]);
    c.save(); c.globalCompositeOperation = "screen"; fillS(c, pg([add(mz, mul(bn, u * 0.6)), add(beamEnd, mul(bn, u * 1.1)), add(beamEnd, mul(bn, -u * 1.1)), add(mz, mul(bn, -u * 0.6))]), "#7ff3ff", 0.45); c.restore();
    fillS(c, beam, "#7ff3ff"); fillS(c, pg([add(mz, mul(bn, u * 0.12)), add(beamEnd, mul(bn, u * 0.2)), add(beamEnd, mul(bn, -u * 0.2)), add(mz, mul(bn, -u * 0.12))]), "#ffffff"); line(c, beam, F.L.ink * 0.8);
    const hit = pg(burstPts(beamEnd[0], beamEnd[1], u * 0.4, u * 1.2, 9, 66, 0.2)); fillS(c, hit, "#fffbd0"); line(c, hit, F.L.ink * 0.8);
    part(c, limb(add(e, mul(d, -u * 0.1)), mz, u * 0.8, u * 0.68, [[0, 1, 1], [0.7, 1.08, 1.08], [1, 1, 1]], true, false), COP, F.L, { size: u * 0.5 });
    fillS(c, circ(mz[0], mz[1], u * 0.34), "#1a1a24"); line(c, circ(mz[0], mz[1], u * 0.34), F.L.ink); fillS(c, circ(mz[0], mz[1], u * 0.22), "#bfffff");
    for (let k = 0; k < 3; k++) stroke(c, [add(lerp(e, mz, 0.3 + k * 0.2), mul(perp(d), u * 0.3)), add(lerp(e, mz, 0.3 + k * 0.2), mul(perp(d), -u * 0.3))], F.L.ink * 0.6);
    for (const i of [0, 1]) { const a = F.an[i], fl = pg([add(a, [-F.u * 0.2, F.u * 0.4]), add(a, [0, F.u * 1.7 + i * 20]), add(a, [F.u * 0.2, F.u * 0.4])]); fillS(c, fl, "#ffb21e"); fillS(c, pg([add(a, [-F.u * 0.1, F.u * 0.4]), add(a, [0, F.u * 1.1]), add(a, [F.u * 0.1, F.u * 0.4])]), "#fff6c8"); line(c, fl, F.L.ink * 0.7); }
  },
  order: ["legL", "legR", "armL", "neck", "torso", "head", "front"],
};

// DR. HEX · sorcerer of the sanctum. Green cloak, indigo tunic, a gold hex-glyph cast from the palm.
const HEXG = "#2e8a4a", HEXI = "#2a2f6e";
const drHex: Dress = {
  skin: R.skin3, hand: R.skin3, boot: HEXI, arm: [[0, HEXI], [0.68, "#c8a03a"], [0.76, R.skin3]], leg: [[0, HEXI]],
  torso: (c, F) => { const t = F.tp; all(c, HEXI); fillS(c, pg([t(-0.15, -0.3), t(0.15, -0.3), t(0.08, 1.3), t(-0.08, 1.3)]), "#c8a03a"); fillS(c, pg([t(-1.3, 0.72), t(1.3, 0.72), t(1.3, 0.84), t(-1.3, 0.84)]), "#c8a03a"); },
  head: (c, F) => face(c, F, { skin: R.skin3, mouth: "set", beard: "#f1ede0", eyeCol: "#3fbf6a" }, undefined, (cc) => {
    const hp = F.hp; brush(cc, [hp(-0.2, -0.42), hp(0, -0.3), hp(0.2, -0.42)], F.L.ink * 0.8, "#7ff0a0"); fillS(cc, pg(star(...hp(0, -0.34), F.hs * 0.03, F.hs * 0.08, 4)), "#7ff0a0");
  }),
  cape: (c, F) => { const t = F.tp, u = F.u; const cl = sm([t(-0.6, -0.15), t(0.6, -0.15), t(1.6, 0.4), t(2.3, 2.2), t(1.0, 2.6), t(-1.2, 2.7), t(-2.4, 2.2), t(-1.6, 0.4)], 0.7); part(c, cl, HEXG, F.L, { size: u * 0.8, hatch: true, deco: (cc) => fillS(cc, sm([t(1.3, 0.8), t(2.3, 2.2), t(1.0, 2.6), t(1.2, 1.5)], 0.7), "#7a1f2a") }); for (const x of [-1.4, -0.7, 0.6, 1.2]) brush(c, [t(x * 0.6, 0.6), t(x, 1.6), t(x * 1.1, 2.5)], F.L.ink * 0.8);
    const col = sm([t(-0.7, -0.1), t(-1.0, -0.75), t(-0.4, -0.45), t(0, -0.2), t(0.4, -0.45), t(1.0, -0.75), t(0.7, -0.1)], 0.6); void col; },
  front: (c, F) => { // the glyph: two rotated squares and a ring, cast from the open palm toward the logo
    const w = F.wr[1], d = norm(sub(F.wr[1], F.el[1])), u = F.u, q = add(w, mul(d, u * 1.2));
    c.save(); c.globalCompositeOperation = "screen"; fillS(c, circ(q[0], q[1], u * 1.25), "#3fbf6a", 0.35); c.restore();
    for (const [r, wd] of [[u * 1.05, 5], [u * 0.85, 3]] as [number, number][]) stroke(c, Array.from({ length: 24 }, (_, i) => { const a = (i / 24) * Math.PI * 2; return [q[0] + Math.cos(a) * r, q[1] + Math.sin(a) * r] as P; }), wd, "#9fffb8", true);
    for (const a0 of [0, Math.PI / 4]) stroke(c, Array.from({ length: 4 }, (_, i) => { const a = a0 + (i / 4) * Math.PI * 2; return [q[0] + Math.cos(a) * u * 0.8, q[1] + Math.sin(a) * u * 0.8] as P; }), 3, "#d8ffe0", true, 0);
    fillS(c, pg(star(q[0], q[1], u * 0.12, u * 0.36, 6)), "#eaffef");
  },
  order: ["cape", "legL", "legR", "neck", "torso", "head", "armL", "armR", "front"],
};

// BASTION · the living keep. Terracotta stone plates with lava in the cracks.
const STONE = "#c46a3a", LAVA = "#ffb21e";
const cracks = (c: Ctx, F: Fig) => { const r = rng(91), u = F.u, o = F.Pv; c.save(); for (let i = 0; i < 46; i++) { if (i % 3 === 0) { const q: P = [o[0] + (r() - 0.5) * u * 7, o[1] - u * 5 + r() * u * 7]; c.globalCompositeOperation = "multiply"; fillS(c, pg([q, add(q, [u * 0.5, u * 0.1]), add(q, [u * 0.4, u * 0.55]), add(q, [-u * 0.1, u * 0.4])]), "#d8a080"); c.globalCompositeOperation = "source-over"; } const a: P = [o[0] + (r() - 0.5) * u * 7, o[1] - u * 5 + r() * u * 7], b = add(a, [(r() - 0.5) * u * 0.9, (r() - 0.5) * u * 0.9]), m = add(lerp(a, b, 0.5), [(r() - 0.5) * u * 0.3, (r() - 0.5) * u * 0.3]); stroke(c, [a, m, b], u * 0.09, INK); stroke(c, [a, m, b], u * 0.045, LAVA); } c.restore(); };
const bastion: Dress = {
  tex: (c, F) => cracks(c, F), skin: STONE, hand: STONE, boot: STONE, arm: [[0, STONE]], leg: [[0, "#5a2f8a"], [0.3, STONE]], muscles: true, cuffs: false,
  torso: (c, F) => { all(c, STONE); fillS(c, pg([F.tp(-1.4, 0.86), F.tp(1.4, 0.86), F.tp(1.4, 1.4), F.tp(-1.4, 1.4)]), "#5a2f8a"); },
  head: (c, F) => face(c, F, { skin: STONE, mouth: "grit", jaw: 1.25, eyes: "glow", eyeCol: LAVA }, undefined, (cc) => { const hp = F.hp; brush(cc, [hp(-0.42, -0.14), hp(0, -0.08), hp(0.42, -0.14)], F.L.ink * 2.2); stroke(cc, [hp(-0.2, -0.4), hp(-0.05, -0.25), hp(0.1, -0.35)], F.hs * 0.035, LAVA); }),
  order: ["legL", "legR", "neck", "torso", "head", "armR", "armL"],
};

// KILOWATT · the speedster kid. Yellow and black, a lightning stripe, crackling cyan.
const KY = "#f6d02a", KB = "#1d1a24";
const kilowatt: Dress = {
  skin: R.skin, hand: KY, boot: KY, arm: [[0, KY], [0.62, KB]], leg: [[0, KB], [0.68, KY]],
  torso: (c, F) => { const t = F.tp; all(c, KB); fillS(c, pg([t(-0.95, -0.2), t(0.3, -0.2), t(-0.05, 0.34), t(0.55, 0.3), t(-0.35, 1.1), t(-0.02, 0.52), t(-0.6, 0.56)]), KY); fillS(c, pg([t(-1.3, 0.8), t(1.3, 0.8), t(1.3, 0.9), t(-1.3, 0.9)]), KY); },
  torsoInk: (c, F) => { const t = F.tp; line(c, pg([t(-0.95, -0.2), t(0.3, -0.2), t(-0.05, 0.34), t(0.55, 0.3), t(-0.35, 1.1), t(-0.02, 0.52), t(-0.6, 0.56)]), F.L.ink * 0.8); }, muscles: false,
  head: (c, F) => face(c, F, { skin: R.skin, mask: "cowl", maskCol: KY, mouth: "shout", eyes: "glow", eyeCol: "#bff6ff" }, undefined, (cc) => {
    const hp = F.hp; for (const s of [-1, 1]) { const b = pg([hp(s * 0.36, -0.28), hp(s * 0.9, -0.7), hp(s * 0.62, -0.38), hp(s * 0.95, -0.4), hp(s * 0.42, -0.08)]); part(cc, b, KB, F.L, { size: F.hs * 0.12, noDots: true }); }
  }),
  behind: (c, F) => { const r = rng(4); for (let i = 0; i < 9; i++) { const a = F.tp(0, 0.4), d = dirOf(-120 + i * 30 + r() * 10), b = add(a, mul(d, F.u * (3.2 + r() * 1.5))); const s = boltShape(bolt(a, b, 40 + i, 6, 0.16), F.u * 0.12); fillS(c, s, "#7ff3ff"); line(c, s, 2.5); } },
  order: ["behind", "legR", "legL", "neck", "torso", "head", "armL", "armR"],
};

// RIPTIDE · tide-caller. Aqua with navy wave bands; white hair that breaks like surf.
const AQ = "#18a3a8", NAVY = "#173a6b";
const riptide: Dress = {
  fem: true, skin: R.skin2, hand: NAVY, boot: NAVY, arm: [[0, AQ], [0.62, NAVY]], leg: [[0, AQ], [0.62, NAVY]],
  torso: (c, F) => { const t = F.tp; all(c, AQ); for (let k = 0; k < 3; k++) fillS(c, sm([t(-1.4, 0.3 + k * 0.36), t(-0.5, 0.2 + k * 0.36), t(0.2, 0.32 + k * 0.36), t(1.4, 0.18 + k * 0.36), t(1.4, 0.3 + k * 0.36), t(0.2, 0.44 + k * 0.36), t(-0.5, 0.32 + k * 0.36), t(-1.4, 0.42 + k * 0.36)], 0.6), NAVY); },
  head: (c, F) => face(c, F, { skin: R.skin2, fem: true, mask: "domino", maskCol: NAVY, mouth: "grit", lips: "#a83a5a" }, (cc) => {
    const hp = F.hp; const hair = sm([hp(-0.5, -0.3), hp(-0.2, -0.65), hp(0.3, -0.62), hp(0.9, -0.5), hp(1.5, -0.7), hp(1.3, -0.3), hp(1.6, -0.1), hp(1.0, 0.1), hp(0.6, 0.4), hp(0.3, 0.2), hp(-0.45, 0.2)], 0.8); part(cc, hair, "#eef6f8", F.L, { size: F.hs * 0.4, shadeCol: "#5b8fb0" });
  }, (cc) => { const hp = F.hp; const fr = sm([hp(-0.42, -0.1), hp(-0.3, -0.5), hp(0.2, -0.6), hp(0.5, -0.35), hp(0.3, -0.38), hp(0.1, -0.28), hp(-0.2, -0.3)], 0.7); part(cc, fr, "#eef6f8", F.L, { size: F.hs * 0.2, noDots: true, shadeCol: "#5b8fb0" }); }),
  front: (c, F) => { // a coiling water rope from the raised hand around the body
    const w = F.wr[1], u = F.u, pts: P[] = []; for (let i = 0; i <= 26; i++) { const t = i / 26, a = -1.0 + t * 6.0, r = u * (0.6 + t * 2.4); pts.push(add(add(w, [-t * u * 1.6, t * u * 2.6]), [Math.cos(a) * r, Math.sin(a) * r * 0.6])); }
    const Lf: P[] = [], Rt: P[] = []; pts.forEach((p, i) => { const a = pts[Math.max(0, i - 1)], b = pts[Math.min(pts.length - 1, i + 1)], n = norm(perp(sub(b, a))), k = u * 0.32 * Math.sin((i / 26) * Math.PI * 0.9 + 0.15); Lf.push(add(p, mul(n, k))); Rt.push(add(p, mul(n, -k))); });
    const sh = sm([...Lf, ...Rt.reverse()], 0.9); part(c, sh, "#4fd6e0", F.L, { size: u * 0.3, noDots: true }); c.save(); clipS(c, sh); stroke(c, Lf, u * 0.08, "#e8ffff"); c.restore();
    const r = rng(12); for (let i = 0; i < 14; i++) { const p = pts[Math.floor(r() * 26)], q = add(p, [(r() - 0.5) * u, (r() - 0.5) * u]); const dr = circ(q[0], q[1], u * (0.05 + r() * 0.08)); fillS(c, dr, "#bff6ff"); line(c, dr, 1.6); }
  },
  order: ["legL", "legR", "armL", "neck", "torso", "head", "armR", "front"],
};

// NIGHTMOTH · the dusk sentinel. Violet and black, moth-wing cape with two great eye-spots, amber goggles.
const MV = "#3d2a66", MB = "#1d1a24", AMB = "#ffb21e";
const nightmoth: Dress = {
  skin: MV, hand: MB, boot: MB, arm: [[0, MV], [0.6, MB]], leg: [[0, MV], [0.62, MB]],
  torso: (c, F) => { const t = F.tp; all(c, MV); fillS(c, pg([t(-1.3, 0.75), t(1.3, 0.75), t(1.3, 0.86), t(-1.3, 0.86)]), AMB); },
  torsoInk: (c, F) => { const q = F.tp(0, 0.3), u = F.u; const m = sm([add(q, [-u * 0.5, -u * 0.2]), add(q, [-u * 0.1, 0]), add(q, [0, -u * 0.1]), add(q, [u * 0.1, 0]), add(q, [u * 0.5, -u * 0.2]), add(q, [u * 0.35, u * 0.2]), add(q, [0, u * 0.12]), add(q, [-u * 0.35, u * 0.2])], 0.6); fillS(c, m, AMB); line(c, m, F.L.ink * 0.7); },
  head: (c, F) => face(c, F, { skin: R.skin, mask: "cowl", maskCol: MB, mouth: "set", eyes: "slit" }, undefined, (cc) => {
    const hp = F.hp; for (const s of [-1, 1]) { const g = circ(...hp(F.f * 0.17 + s * 0.16, -0.05), F.hs * 0.13); fillS(cc, g, AMB); fillS(cc, circ(...hp(F.f * 0.17 + s * 0.16 - 0.03, -0.08), F.hs * 0.05), "#fff3c0"); line(cc, g, F.L.ink * 1.1); brush(cc, [hp(s * 0.15, -0.45), hp(s * 0.4, -0.9), hp(s * 0.62, -0.98)], F.L.ink * 0.9); }
  }),
  cape: (c, F) => { for (const s of [-1, 1]) { const t = F.tp, u = F.u; const wg = sm([t(s * 0.5, -0.1), t(s * 1.8, -1.1), t(s * 3.0, -1.0), t(s * 3.6, -0.3), t(s * 3.2, 0.25), t(s * 3.5, 0.75), t(s * 3.0, 1.1), t(s * 3.1, 1.7), t(s * 2.4, 1.8), t(s * 2.1, 2.4), t(s * 1.4, 1.9), t(s * 0.8, 1.4)], 0.8);
    part(c, wg, "#7a4fb0", F.L, { size: u * 0.7, deco: (cc) => { const e = t(s * 2.3, 0.15); fillS(cc, circ(e[0], e[1], u * 0.62), AMB); fillS(cc, circ(e[0], e[1], u * 0.4), MB); fillS(cc, circ(e[0] - u * 0.1, e[1] - u * 0.1, u * 0.12), "#fff3c0"); fillS(cc, sm([t(s * 2.6, 1.4), t(s * 3.4, 1.3), t(s * 2.2, 2.2)], 0.6), "#c49ae0"); for (let k = 0; k < 4; k++) brush(cc, [t(s * 0.7, 0.2 + k * 0.3), t(s * (2.0 + k * 0.3), -0.6 + k * 0.7)], u * 0.05); } });
    const e = t(s * 2.3, 0.15); line(c, circ(e[0], e[1], u * 0.62), F.L.ink * 0.8); } },
  order: ["cape", "legL", "legR", "neck", "torso", "head", "armL", "armR"],
};

// FANG · the wolf of the old city. A grey-blue wolf-hide hood, red bandana, bare arms, claws.
const FUR = "#7d8fa6", VEST = "#7a4a2a";
const fang: Dress = {
  skin: R.skin2, hand: R.skin2, boot: VEST, arm: [[0, R.skin2], [0.74, "#3a2a2a"], [0.8, R.skin2]], leg: [[0, "#3a4a6a"]], cuffs: true,
  torso: (c, F) => { const t = F.tp; all(c, "#3a4a6a"); fillS(c, sm([t(-1.3, -0.3), t(-0.1, -0.3), t(-0.2, 0.8), t(-1.3, 0.9)], 0.5), VEST); fillS(c, sm([t(1.3, -0.3), t(0.1, -0.3), t(0.2, 0.8), t(1.3, 0.9)], 0.5), VEST); },
  head: (c, F) => face(c, F, { skin: R.skin2, mouth: "snarl", mask: "domino", maskCol: "#c8342a", eyeCol: "#d8a020" }, (cc) => {
    const hp = F.hp; const hood = sm([hp(-0.62, 0.5), hp(-0.66, -0.2), hp(-0.5, -0.6), hp(-0.42, -1.0), hp(-0.18, -0.7), hp(0.18, -0.7), hp(0.5, -1.02), hp(0.55, -0.6), hp(0.68, -0.2), hp(0.62, 0.5), hp(1.1, 0.8), hp(-1.1, 0.8)], 0.7); part(cc, hood, FUR, F.L, { size: F.hs * 0.5 });
    for (const s of [-1, 1]) fillS(cc, pg([hp(s * 0.45, -0.88), hp(s * 0.25, -0.66), hp(s * 0.52, -0.62)]), "#d89a9a");
  }, (cc) => { const hp = F.hp; const brow = sm([hp(-0.5, -0.32), hp(-0.2, -0.55), hp(0.2, -0.55), hp(0.5, -0.32), hp(0.3, -0.36), hp(0, -0.3), hp(-0.3, -0.36)], 0.6); part(cc, brow, FUR, F.L, { size: F.hs * 0.2, noDots: true }); for (const s of [-1, 1]) for (let k = 0; k < 3; k++) brush(cc, [hp(s * (0.5 + k * 0.05), -0.1 + k * 0.12), hp(s * (0.66 + k * 0.05), 0.0 + k * 0.14)], F.L.ink * 0.6); }),
  order: ["legL", "legR", "neck", "torso", "head", "armR", "armL"],
};

// SHATTERGLASS · queen of the crystal court. Ice-blue facets, a shard crown, violet lips.
const ICE = "#bfe6f2", ICE2 = "#7fb8d8", CRY = "#4a3ea8", CRY2 = "#2a2370";
const shards = (c: Ctx, F: Fig, at: P, n: number, len0: number, a0: number, spread: number, seed: number) => { const r = rng(seed); for (let i = 0; i < n; i++) { const a = a0 + (r() - 0.5) * spread, l = len0 * (0.6 + r() * 0.6), d = dirOf(a), w = l * 0.18, b = add(at, mul(d, l)), n2 = perp(d); const s = pg([add(at, mul(n2, w)), b, add(at, mul(n2, -w))]); part(c, s, i % 2 ? ICE : "#e8fbff", F.L, { size: w, noDots: true, line: F.L.ink * 0.8, deco: (cc) => fillS(cc, pg([at, b, add(at, mul(n2, w))]), ICE2) }); } };
const shatterglass: Dress = {
  fem: true, skin: "#e6d0e8", hand: ICE, boot: CRY, arm: [[0, CRY], [0.55, ICE]], leg: [[0, CRY]],
  torso: (c, F) => { const t = F.tp; all(c, CRY); const r = rng(55); for (let i = 0; i < 22; i++) { const a = t(r() * 2.6 - 1.3, r() * 1.4 - 0.2), b = add(a, [r() * 50 - 25, r() * 50]), d = add(a, [r() * 50 - 25, r() * 30 - 30]); fillS(c, pg([a, b, d]), r() > 0.5 ? CRY2 : "#6a5ad0"); } fillS(c, pg([t(-1.3, -0.4), t(1.3, -0.4), t(1.3, 0.05), t(0, 0.35), t(-1.3, 0.05)]), "#e6d0e8"); },
  torsoInk: (c, F) => { const t = F.tp; brush(c, [t(-1.0, 0.05), t(0, 0.36), t(1.0, 0.05)], F.L.ink * 0.9); },
  head: (c, F) => face(c, F, { skin: "#e6d0e8", fem: true, mouth: "smirk", lips: "#6a2a8a", eyeCol: "#3a8ab0", lids: "#8a6ad8" }, (cc) => {
    const hp = F.hp; const hair = sm([hp(-0.55, 0.32), hp(-0.58, -0.3), hp(-0.2, -0.6), hp(0.3, -0.6), hp(0.6, -0.3), hp(0.58, 0.32), hp(0.3, 0.3), hp(0.42, -0.05), hp(0, -0.32), hp(-0.42, -0.05), hp(-0.3, 0.3)], 0.6); part(cc, hair, "#1d1a30", F.L, { size: F.hs * 0.3, rim: 0.12 });
  }, (cc) => { const top = F.hp(0, -0.55); shards(cc, F, top, 7, F.hs * 0.8, 180, 90, 31); const hp = F.hp; const bang = sm([hp(-0.45, -0.1), hp(-0.2, -0.58), hp(0.3, -0.58), hp(0.48, -0.1), hp(0.25, -0.3), hp(0, -0.22), hp(-0.25, -0.3)], 0.6); part(cc, bang, "#1d1a30", F.L, { size: F.hs * 0.2, noDots: true, rim: 0.15 }); }),
  behind: (c, F) => { shards(c, F, F.tp(-0.7, 0.0), 6, F.u * 1.6, -150, 70, 7); shards(c, F, F.tp(0.7, 0.0), 6, F.u * 1.6, 150, 70, 8); },
  front: (c, F) => { const w = F.wr[1]; shards(c, F, w, 9, F.u * 1.2, 140, 120, 19); },
  order: ["behind", "legL", "legR", "neck", "torso", "head", "armL", "armR", "front"],
};

// THE IRON COUNT · tyrant of the iron march. Gunmetal plate, skull visor, crimson cape.
const GUN = "#5a6270", GUN2 = "#8a93a2", CRIM = "#a8202c";
const ironCount: Dress = {
  skin: GUN, hand: GUN, boot: GUN, arm: [[0, GUN]], leg: [[0, GUN]], muscles: false, cuffs: false,
  torso: (c, F) => { const t = F.tp; all(c, GUN); fillS(c, sm([t(-0.7, 0.0), t(0.7, 0.0), t(0.6, 0.6), t(0, 0.75), t(-0.6, 0.6)], 0.7), GUN2); for (let k = 0; k < 3; k++) fillS(c, pg([t(-0.62, 0.78 + k * 0.12), t(0.62, 0.78 + k * 0.12), t(0.6, 0.86 + k * 0.12), t(-0.6, 0.86 + k * 0.12)]), k % 2 ? GUN2 : "#4a505c"); },
  torsoInk: (c, F) => { const q = F.tp(0, 0.32), u = F.u, sk = sm([add(q, [-u * 0.3, -u * 0.2]), add(q, [0, -u * 0.32]), add(q, [u * 0.3, -u * 0.2]), add(q, [u * 0.22, u * 0.12]), add(q, [0, u * 0.28]), add(q, [-u * 0.22, u * 0.12])], 0.7); fillS(c, sk, CRIM); line(c, sk, F.L.ink * 0.8); brush(c, [F.tp(-0.7, 0.0), F.tp(-0.6, 0.6), F.tp(0, 0.75), F.tp(0.6, 0.6), F.tp(0.7, 0.0)], F.L.ink * 0.8); },
  head: (c, F) => { const hp = F.hp, L = F.L, u = F.hs;
    const hood = sm([hp(-0.75, 0.6), hp(-0.7, -0.3), hp(-0.4, -0.7), hp(0.4, -0.7), hp(0.7, -0.3), hp(0.75, 0.6)], 0.8); part(c, hood, CRIM, L, { size: u * 0.5 });
    const mask = sm([hp(-0.42, -0.4), hp(0, -0.52), hp(0.42, -0.4), hp(0.45, 0.1), hp(0.3, 0.45), hp(0, 0.55), hp(-0.3, 0.45), hp(-0.45, 0.1)], 0.8); part(c, mask, "#c9ced6", L, { size: u * 0.5, hatch: true });
    for (const s of [-1, 1]) { const e = sm([hp(s * 0.06, -0.06), hp(s * 0.22, -0.16), hp(s * 0.34, -0.04), hp(s * 0.22, 0.08)], 0.7); fillS(c, e, "#120c16"); fillS(c, circ(...hp(s * 0.2, -0.04), u * 0.04), "#ff3a3a"); line(c, e, L.ink * 0.8); }
    fillS(c, pg([hp(-0.04, 0.1), hp(0.04, 0.1), hp(0.06, 0.22), hp(-0.06, 0.22)]), "#120c16");
    for (let k = -3; k <= 3; k++) stroke(c, [hp(k * 0.06, 0.32), hp(k * 0.055, 0.44)], L.ink * 0.7);
    stroke(c, [hp(-0.25, 0.32), hp(0.25, 0.32)], L.ink * 0.7); },
  cape: (c, F) => { const t = F.tp, u = F.u; const cl = sm([t(-0.8, -0.1), t(0.8, -0.1), t(1.8, 0.6), t(2.6, 2.6), t(-2.6, 2.6), t(-1.8, 0.6)], 0.7); part(c, cl, CRIM, F.L, { size: u * 0.8, hatch: true }); for (const x of [-1.6, -0.8, 0.8, 1.6]) brush(c, [t(x * 0.6, 0.4), t(x, 1.4), t(x * 1.2, 2.5)], F.L.ink * 0.9); },
  order: ["cape", "legL", "legR", "neck", "torso", "armR", "head", "armL"],
};

// MAESTRO VEX · the conductor of catastrophes. Plum tailcoat, white mask, a baton spitting magenta.
const PLUM = "#5b2a86", MAG = "#ff4fb0";
const vex: Dress = {
  skin: "#f2ece0", hand: "#f6f1e3", boot: INK, arm: [[0, PLUM], [0.8, "#f6f1e3"]], leg: [[0, "#2a1f3a"]], muscles: false,
  torso: (c, F) => { const t = F.tp; all(c, PLUM); fillS(c, pg([t(-0.4, -0.3), t(0.4, -0.3), t(0.15, 0.9), t(-0.15, 0.9)]), "#f6f1e3"); fillS(c, pg([t(-0.1, -0.1), t(0.1, -0.1), t(0.06, 0.4), t(-0.06, 0.4)]), MAG); },
  torsoInk: (c, F) => { const t = F.tp; brush(c, [t(-0.4, -0.25), t(-0.15, 0.9)], F.L.ink); brush(c, [t(0.4, -0.25), t(0.15, 0.9)], F.L.ink); for (const y of [0.5, 0.65]) fillS(c, circ(...t(0, y), F.u * 0.04), INK); },
  head: (c, F) => face(c, F, { skin: "#f2ece0", mask: "full", maskCol: "#f2ece0", eyes: "glow", eyeCol: MAG }, (cc) => {
    const hp = F.hp; const hair = sm([hp(-0.5, 0.1), hp(-0.55, -0.4), hp(-0.1, -0.68), hp(0.6, -0.6), hp(1.2, -0.75), hp(0.7, -0.35), hp(0.55, 0.1)], 0.7); part(cc, hair, "#16121f", F.L, { size: F.hs * 0.3, rim: 0.14 });
    for (const s of [-1, 1]) { const col = pg([hp(s * 0.3, 0.5), hp(s * 1.0, -0.4), hp(s * 0.95, 0.75), hp(s * 0.3, 0.8)]); part(cc, col, PLUM, F.L, { size: F.hs * 0.3 }); }
  }, (cc) => { const hp = F.hp; brush(cc, [hp(-0.18, 0.3), hp(0, 0.38), hp(0.22, 0.26), hp(0.3, 0.16)], F.L.ink * 1.1); brush(cc, [hp(-0.3, -0.18), hp(-0.08, -0.1)], F.L.ink * 1.2); brush(cc, [hp(0.08, -0.1), hp(0.32, -0.2)], F.L.ink * 1.2); }),
  cape: (c, F) => { const t = F.tp, u = F.u; for (const s of [-1, 1]) { const tail = sm([t(s * 0.6, 0.7), t(s * 1.0, 0.8), t(s * 1.4, 2.4), t(s * 0.5, 2.2)], 0.7); part(c, tail, PLUM, F.L, { size: u * 0.5 }); } },
  front: (c, F) => { const w = F.wr[1], d = norm(sub(F.wr[1], F.el[1])), u = F.u, tip = add(w, mul(rot(d, 15), u * 1.9)); stroke(c, [add(w, mul(d, u * 0.2)), tip], u * 0.08); stroke(c, [add(w, mul(d, u * 0.2)), tip], u * 0.04, "#f6f1e3"); for (let i = 0; i < 5; i++) { const s = boltShape(bolt(tip, add(tip, mul(dirOf(100 + i * 30), u * (1.4 + i * 0.2))), 60 + i, 5, 0.25), u * 0.07); fillS(c, s, MAG); line(c, s, 2); }
    for (let i = 0; i < 4; i++) { const q = add(tip, mul(dirOf(140 + i * 25), u * (0.9 + i * 0.35))); const nt = sm([q, add(q, [u * 0.16, -u * 0.05]), add(q, [u * 0.12, u * 0.12]), add(q, [-u * 0.04, u * 0.08])]); fillS(c, nt, MAG); stroke(c, [add(q, [u * 0.14, 0]), add(q, [u * 0.14, -u * 0.5]), add(q, [u * 0.3, -u * 0.35])], u * 0.04); } },
  order: ["cape", "legL", "legR", "neck", "torso", "head", "armL", "armR", "front"],
};

// ================================================================ the crowd
const CAST: [Dress, Parameters<typeof pose>[0]][] = [
  [aurea, { at: [215, 700], u: 62, lean: 16, head: { f: 0.45, tilt: 6 }, armL: [-60, -20], armR: [150, 165], legL: [-30, -15], legR: [-5, -30], handL: { kind: "fist" }, handR: { kind: "grip" }, footL: -120, footR: -150 }],
  [gearjack, { at: [820, 720], u: 64, bulk: 1.3, lean: -14, head: { f: -0.25, size: 1.35, dy: -0.1 }, armL: [-70, -40], armR: [150, 150], legL: [-8, 4], legR: [16, 8], handL: { kind: "fist" }, handR: { kind: "none" }, footL: -20, footR: 20, footLen: [0.5, 0.5] }],
  [bastion, { at: [905, 1110], u: 72, bulk: 1.65, lean: -6, head: { f: -0.35, size: 1.1, dy: 0.2 }, armL: [-55, -115], armR: [40, 10], legL: [-20, -5], legR: [20, 5], handL: { kind: "fist", s: 1.2 }, handR: { kind: "fist", s: 1.2 } }],
  [meridian, { at: [470, 815], u: 70, lean: -6, head: { f: 0.25, tilt: -4 }, armL: [-165, -178], armR: [60, 15], legL: [-18, -5], legR: [12, 2], handL: { kind: "fist" }, handR: { kind: "fist" } }],
  [drHex, { at: [140, 1080], u: 68, lean: 8, head: { f: 0.4, tilt: 4 }, armL: [-160, -170], armR: [100, 118], legL: [-10, 0], legR: [10, 0], handL: { kind: "claw" }, handR: { kind: "open", spread: 1.3 } }],
];
const CAST2: [Dress, Parameters<typeof pose>[0]][] = [
  [riptide, { at: [215, 1395], u: 64, lean: 8, head: { f: 0.4, tilt: 5 }, armL: [-40, -10], armR: [140, 165], legL: [-15, -5], legR: [15, 0], handL: { kind: "open" }, handR: { kind: "open", spread: 1.2 } }],
  [nightmoth, { at: [870, 1415], u: 64, lean: -12, head: { f: -0.4, tilt: -6 }, armL: [-110, -85], armR: [100, 60], legL: [-30, 0], legR: [25, 10], handL: { kind: "claw" }, handR: { kind: "fist" } }],
  [kilowatt, { at: [540, 1360], u: 68, lean: 3, head: { f: 0.1, tilt: 3 }, armL: [-128, -150], armR: [128, 152], legL: [-70, 10, 0.72, 1], legR: [18, 8], handL: { kind: "open", spread: 1.3 }, handR: { kind: "fist" }, footL: -90, footR: 70 }],
  [fang, { at: [760, 1600], u: 74, lean: -14, head: { f: -0.45, tilt: -6 }, armL: [-90, -70], armR: [40, 20], legL: [-30, 10], legR: [30, 5], handL: { kind: "claw", spread: 1.2 }, handR: { kind: "claw" } }],
  [shatterglass, { at: [165, 1830], u: 78, lean: 8, head: { f: 0.35, tilt: 4 }, armL: [-30, -10], armR: [120, 150], legL: [-10, 0], legR: [10, 0], handL: { kind: "open" }, handR: { kind: "open", spread: 1.3 } }],
  [vex, { at: [905, 1840], u: 80, lean: -8, head: { f: -0.35, tilt: -8 }, armL: [-40, -20], armR: [150, 175], legL: [-10, 0], legR: [10, 0], handL: { kind: "open" }, handR: { kind: "grip" } }],
  [ironCount, { at: [500, 1910], u: 92, bulk: 1.2, lean: 2, head: { f: -0.1 }, armL: [-140, -172], armR: [30, 100], legL: [-10, 0], legR: [10, 0], handL: { kind: "fist", s: 1.15 }, handR: { kind: "open", spread: 0.8 } }],
];

const paperAge = (c: Ctx) => {
  const r = rng(2024);
  c.save(); c.globalCompositeOperation = "multiply"; c.globalAlpha = 0.14; all(c, "#e9cf9a"); c.globalAlpha = 1;
  for (let i = 0; i < 1400; i++) { const x = r() * 1080, y = r() * 1920; c.fillStyle = `rgba(110,80,40,${0.08 + r() * 0.12})`; c.fillRect(x, y, 1 + r() * 2, 1 + r() * 2); }
  c.restore();
  c.save(); c.globalCompositeOperation = "screen"; for (let i = 0; i < 500; i++) { const x = r() * 1080, y = r() * 1920; c.fillStyle = `rgba(255,248,230,${0.15 + r() * 0.2})`; c.fillRect(x, y, 1 + r() * 1.5, 1 + r() * 1.5); } c.restore();
  // a hairline frame, like the trim of a printed cover
  c.strokeStyle = INK; c.lineWidth = 10; c.strokeRect(5, 5, 1070, 1910);
};

export const scene = (c: Ctx) => {
  all(c, PAPER);
  background(c);
  eclipseKing(c);
  flash(c);
  for (const [d, p] of CAST) figure(c, pose(p, C), d);
  logo(c);
  for (const [d, p] of CAST2) figure(c, pose(p, C), d);
  paperAge(c);
  void curve; void union; void look;
};
