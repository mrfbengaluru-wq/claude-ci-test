// ZENITH · comic-figure kit. Bronze-age four-colour comic poster: one bold brush-ink contour that
// thickens on the shadow side, flat process colour, a hard cel shadow cut by the light, Ben-Day
// dots printed into the shadow, a warm rim where the light hits. Every figure is posed on a 2D
// skeleton in HEAD UNITS (u = head height, heroic 8.5-head canon) and dressed by callbacks.
import { rng, type Ctx, type P } from "./core";

export const INK = "#17121e";
export const PAPER = "#f3e7cc";
export const SHADE = "#5d4f93";

// ---------------------------------------------------------------- vectors
export const add = (a: P, b: P): P => [a[0] + b[0], a[1] + b[1]];
export const sub = (a: P, b: P): P => [a[0] - b[0], a[1] - b[1]];
export const mul = (a: P, k: number): P => [a[0] * k, a[1] * k];
export const len = (a: P) => Math.hypot(a[0], a[1]);
export const norm = (a: P): P => { const l = len(a) || 1; return [a[0] / l, a[1] / l]; };
export const perp = (a: P): P => [-a[1], a[0]];
export const lerp = (a: P, b: P, t: number): P => [a[0] + (b[0] - a[0]) * t, a[1] + (b[1] - a[1]) * t];
export const rot = (v: P, deg: number): P => { const r = (deg * Math.PI) / 180, c = Math.cos(r), s = Math.sin(r); return [v[0] * c - v[1] * s, v[0] * s + v[1] * c]; };
export const dirOf = (deg: number): P => { const r = (deg * Math.PI) / 180; return [Math.sin(r), Math.cos(r)]; }; // 0 = down, 90 = screen right
export const ang = (v: P) => (Math.atan2(v[0], v[1]) * 180) / Math.PI;

// ---------------------------------------------------------------- shapes
export type BB = [number, number, number, number];
export type Shape = { build: (c: Ctx) => void; bb: BB };
const bbOf = (pts: P[], pad = 0): BB => { let x0 = 1e9, y0 = 1e9, x1 = -1e9, y1 = -1e9; for (const [x, y] of pts) { x0 = Math.min(x0, x); y0 = Math.min(y0, y); x1 = Math.max(x1, x); y1 = Math.max(y1, y); } return [x0 - pad, y0 - pad, x1 + pad, y1 + pad]; };
export const curve = (c: Ctx, pts: P[], closed = true, t = 1) => {
  const n = pts.length; if (n < 2) return;
  c.moveTo(pts[0][0], pts[0][1]);
  const at = (i: number) => (closed ? pts[(i + n) % n] : pts[Math.max(0, Math.min(n - 1, i))]);
  for (let i = 0; i < (closed ? n : n - 1); i++) {
    const p0 = at(i - 1), p1 = at(i), p2 = at(i + 1), p3 = at(i + 2);
    c.bezierCurveTo(p1[0] + ((p2[0] - p0[0]) / 6) * t, p1[1] + ((p2[1] - p0[1]) / 6) * t, p2[0] - ((p3[0] - p1[0]) / 6) * t, p2[1] - ((p3[1] - p1[1]) / 6) * t, p2[0], p2[1]);
  }
  if (closed) c.closePath();
};
export const sm = (pts: P[], t = 1): Shape => ({ build: (c) => curve(c, pts, true, t), bb: bbOf(pts, 4) });
export const pg = (pts: P[]): Shape => ({ build: (c) => { c.moveTo(pts[0][0], pts[0][1]); for (const p of pts.slice(1)) c.lineTo(p[0], p[1]); c.closePath(); }, bb: bbOf(pts, 4) });
export const circ = (cx: number, cy: number, r: number): Shape => ({ build: (c) => { c.moveTo(cx + r, cy); c.arc(cx, cy, r, 0, Math.PI * 2); }, bb: [cx - r, cy - r, cx + r, cy + r] });
export const union = (...s: Shape[]): Shape => ({ build: (c) => s.forEach((q) => q.build(c)), bb: [Math.min(...s.map((q) => q.bb[0])), Math.min(...s.map((q) => q.bb[1])), Math.max(...s.map((q) => q.bb[2])), Math.max(...s.map((q) => q.bb[3]))] });
export const shifted = (s: Shape, d: P): Shape => ({ build: (c) => { c.save(); c.translate(d[0], d[1]); s.build(c); c.restore(); }, bb: [s.bb[0] + d[0], s.bb[1] + d[1], s.bb[2] + d[0], s.bb[3] + d[1]] });
export const fillS = (c: Ctx, s: Shape, col: string, a = 1) => { c.beginPath(); s.build(c); c.globalAlpha = a; c.fillStyle = col; c.fill(); c.globalAlpha = 1; };
export const clipS = (c: Ctx, s: Shape) => { c.beginPath(); s.build(c); c.clip(); };
export const clipOut = (c: Ctx, s: Shape) => { c.beginPath(); c.rect(-9000, -9000, 20000, 20000); s.build(c); c.clip("evenodd"); };
export const all = (c: Ctx, col: string) => { c.fillStyle = col; c.fillRect(-9000, -9000, 20000, 20000); };

// ---------------------------------------------------------------- ink
export const stroke = (c: Ctx, pts: P[], w: number, col = INK, closed = false, t = 1) => { c.beginPath(); curve(c, pts, closed, t); c.lineWidth = w; c.strokeStyle = col; c.lineCap = "round"; c.lineJoin = "round"; c.stroke(); };
// a brush stroke that swells in the middle and tapers to a hair at both ends (the inker's feathered line)
export const brush = (c: Ctx, pts: P[], w: number, col = INK, t0 = 0.15, t1 = 0.15) => {
  const n = 18, sp: P[] = [];
  c.beginPath(); curve(c, pts, false); // sample the curve by de Casteljau-free approach: polyline of Catmull points
  const pl: P[] = []; for (let i = 0; i < pts.length - 1; i++) { const p0 = pts[Math.max(0, i - 1)], p1 = pts[i], p2 = pts[i + 1], p3 = pts[Math.min(pts.length - 1, i + 2)]; for (let k = 0; k < n; k++) { const u = k / n, u2 = u * u, u3 = u2 * u; pl.push([0, 1].map((d) => 0.5 * (2 * p1[d] + (-p0[d] + p2[d]) * u + (2 * p0[d] - 5 * p1[d] + 4 * p2[d] - p3[d]) * u2 + (-p0[d] + 3 * p1[d] - 3 * p2[d] + p3[d]) * u3)) as P); } }
  pl.push(pts[pts.length - 1]);
  let tot = 0; const acc = pl.map((p, i) => (i ? (tot += len(sub(p, pl[i - 1]))) : 0));
  const L: P[] = [], R: P[] = [];
  pl.forEach((p, i) => { const a = pl[Math.max(0, i - 1)], b = pl[Math.min(pl.length - 1, i + 1)], nn = norm(perp(sub(b, a))), s = acc[i] / (tot || 1); const k = Math.min(1, s / t0, (1 - s) / t1); const hw = (w / 2) * Math.max(0.08, Math.sin((Math.min(1, Math.max(0, k)) * Math.PI) / 2)); L.push(add(p, mul(nn, hw))); R.push(add(p, mul(nn, -hw))); sp.push(p); });
  c.beginPath(); c.moveTo(L[0][0], L[0][1]); for (const p of L) c.lineTo(p[0], p[1]); for (const p of R.reverse()) c.lineTo(p[0], p[1]); c.closePath(); c.fillStyle = col; c.fill();
};

// ---------------------------------------------------------------- print: Ben-Day dots
export const dots = (c: Ctx, bb: BB, pitch: number, r: number, col: string, angDeg = 45, rFn?: (x: number, y: number) => number) => {
  const a = (angDeg * Math.PI) / 180, ca = Math.cos(a), sa = Math.sin(a), cx = (bb[0] + bb[2]) / 2, cy = (bb[1] + bb[3]) / 2, R = Math.hypot(bb[2] - bb[0], bb[3] - bb[1]) / 2 + pitch;
  c.fillStyle = col; c.beginPath();
  for (let i = -R; i <= R; i += pitch) for (let j = -R; j <= R; j += pitch) {
    const x = cx + i * ca - j * sa, y = cy + i * sa + j * ca; if (x < bb[0] - r || x > bb[2] + r || y < bb[1] - r || y > bb[3] + r) continue;
    const rr = rFn ? rFn(x, y) * r : r; if (rr < 0.25) continue; c.moveTo(x + rr, y); c.arc(x, y, rr, 0, Math.PI * 2);
  }
  c.fill();
};

// ---------------------------------------------------------------- the lit, inked part
export type Look = { light: P; ink: number; shade: string; dot: number };
export type PartOpt = { size: number; shade?: number; rim?: number; noDots?: boolean; line?: number; deco?: (c: Ctx) => void; noLine?: boolean; shadeCol?: string; hatch?: boolean };
export const part = (c: Ctx, s: Shape, fill: string | ((c: Ctx) => void), L: Look, o: PartOpt) => {
  c.save(); clipS(c, s);
  if (typeof fill === "string") all(c, fill); else fill(c);
  o.deco?.(c);
  const sh = o.shade ?? 0.34;
  if (sh > 0) {
    c.save(); clipOut(c, shifted(s, mul(L.light, o.size * sh)));
    c.globalCompositeOperation = "multiply"; c.globalAlpha = 0.62; all(c, o.shadeCol ?? L.shade); c.globalAlpha = 1;
    if (!o.noDots) dots(c, s.bb, L.dot, L.dot * 0.26, "rgba(40,24,70,0.55)", 45);
    c.restore();
    if (o.hatch) { c.save(); clipOut(c, shifted(s, mul(L.light, o.size * sh * 0.55))); hatchBox(c, s.bb, L, o.size); c.restore(); }
  }
  const rm = o.rim ?? 0.09;
  if (rm > 0) { c.save(); clipOut(c, shifted(s, mul(L.light, -o.size * rm))); c.globalCompositeOperation = "screen"; c.globalAlpha = 0.5; all(c, "#fff4cf"); c.restore(); }
  c.restore();
  if (o.noLine) return;
  const w = o.line ?? L.ink;
  c.beginPath(); s.build(c); c.lineWidth = w; c.strokeStyle = INK; c.lineJoin = "round"; c.stroke();
  // the brush loads up on the side away from the light
  c.save(); clipOut(c, s); c.beginPath(); shifted(s, mul(L.light, -w * 0.45)).build(c); c.lineWidth = w * 1.2; c.stroke(); c.restore();
};
const hatchBox = (c: Ctx, bb: BB, L: Look, size: number) => {
  const d = norm(perp(L.light)), sp = Math.max(3, size * 0.07), R = Math.hypot(bb[2] - bb[0], bb[3] - bb[1]);
  const cx = (bb[0] + bb[2]) / 2, cy = (bb[1] + bb[3]) / 2; c.strokeStyle = INK; c.lineWidth = Math.max(0.8, sp * 0.22); c.beginPath();
  for (let k = -R; k < R; k += sp) { const o = add([cx, cy], mul(L.light, k)); const a = add(o, mul(d, -R)), b = add(o, mul(d, R)); c.moveTo(a[0], a[1]); c.lineTo(b[0], b[1]); }
  c.stroke();
};

// several shapes inked as ONE silhouette: the outline is stroked under the fills, so internal joins vanish
export type Item = { s: Shape; fill: string | ((c: Ctx) => void); size: number; shade?: number; noDots?: boolean };
export const group = (c: Ctx, items: Item[], L: Look, line?: number) => {
  const w = line ?? L.ink;
  c.strokeStyle = INK; c.lineJoin = "round";
  for (const it of items) { c.beginPath(); it.s.build(c); c.lineWidth = w * 2; c.stroke(); c.beginPath(); shifted(it.s, mul(L.light, -w * 0.5)).build(c); c.lineWidth = w * 2.3; c.stroke(); }
  for (const it of items) part(c, it.s, it.fill, L, { size: it.size, shade: it.shade, noDots: it.noDots, noLine: true });
};

// ---------------------------------------------------------------- body parts
// a muscled limb segment from a to b. prof: [t, side+ mult, side- mult]; widths are diameters.
export const limb = (a: P, b: P, wa: number, wb: number, prof: [number, number, number][] = [[0, 1, 1], [1, 1, 1]], capA = true, capB = true): Shape => {
  const d = sub(b, a), L = len(d), u = norm(d), n = perp(u), N = 10, left: P[] = [], right: P[] = [];
  const pf = (t: number, k: 1 | 2) => { for (let i = 0; i < prof.length - 1; i++) if (t <= prof[i + 1][0]) { const q = (t - prof[i][0]) / (prof[i + 1][0] - prof[i][0] || 1); return prof[i][k] + (prof[i + 1][k] - prof[i][k]) * q; } return prof[prof.length - 1][k]; };
  for (let i = 0; i <= N; i++) { const t = i / N, w = (wa + (wb - wa) * t) / 2, p = add(a, mul(d, t)); left.push(add(p, mul(n, w * pf(t, 1)))); right.push(add(p, mul(n, -w * pf(t, 2)))); }
  const cap = (p: P, w: number, back: P, side: number): P[] => [0.3, 0.6, 0.85].map((k) => { const th = k * Math.PI / 2; return add(p, add(mul(n, side * Math.cos(th) * w * 0.98), mul(back, Math.sin(th) * w * 0.8))); });
  const wa2 = (wa / 2), wb2 = wb / 2;
  const pts: P[] = [...left, ...(capB ? [...cap(b, wb2 * pf(1, 1), u, 1)] : []), ...(capB ? [add(b, mul(u, wb2 * 0.8))] : []), ...(capB ? cap(b, wb2 * pf(1, 2), u, -1).reverse() : []), ...right.reverse(), ...(capA ? cap(a, wa2 * pf(0, 2), mul(u, -1), -1) : []), ...(capA ? [add(a, mul(u, -wa2 * 0.8))] : []), ...(capA ? cap(a, wa2 * pf(0, 1), mul(u, -1), 1).reverse() : [])];
  void L; return sm(pts, 0.9);
};
// colour a part by bands along a -> b: [t, colour][] (glove from t = .4, ...)
export const bands = (a: P, b: P, list: [number, string][]) => (c: Ctx) => {
  const d = sub(b, a), n = perp(norm(d));
  list.forEach(([t, col], i) => { if (i === 0) { all(c, col); return; } const p = add(a, mul(d, t)); c.beginPath(); const far = 4000; const q0 = add(p, mul(n, far)), q1 = add(p, mul(n, -far)), q2 = add(q1, mul(norm(d), far)), q3 = add(q0, mul(norm(d), far)); c.moveTo(q0[0], q0[1]); c.lineTo(q1[0], q1[1]); c.lineTo(q2[0], q2[1]); c.lineTo(q3[0], q3[1]); c.closePath(); c.fillStyle = col; c.fill(); });
};

// ---------------------------------------------------------------- the figure
export type Hand = { kind: "fist" | "open" | "claw" | "grip" | "point" | "none"; s?: number; spread?: number; turn?: number };
export type Pose = {
  at: P; u: number; bulk?: number; lean?: number; tl?: number; sw?: number; hips?: number;
  head?: { tilt?: number; f?: number; dx?: number; dy?: number; size?: number };
  armL: number[]; armR: number[]; legL?: number[]; legR?: number[];
  handL?: Hand; handR?: Hand; footL?: number; footR?: number; footLen?: [number, number];
};
export type Fig = {
  p: Pose; u: number; L: Look; bulk: number;
  S: P; Pv: P; U: P; X: P; tp: (x: number, y: number) => P;
  sh: [P, P]; el: [P, P]; wr: [P, P]; hip: [P, P]; kn: [P, P]; an: [P, P];
  hc: P; hp: (x: number, y: number) => P; hs: number; f: number; tilt: number;
};
export const pose = (p: Pose, center: P): Fig => {
  const u = p.u, bulk = p.bulk ?? 1, lean = p.lean ?? 0, tl = (p.tl ?? 2.65) * u, sw = (p.sw ?? 1.05) * u * bulk;
  const U = rot([0, -1], lean), X = rot([1, 0], lean), Pv = p.at, S = add(Pv, mul(U, tl));
  const tp = (x: number, y: number): P => add(add(S, mul(X, x * sw)), mul(U, -y * tl));
  const sh: [P, P] = [tp(-0.86, 0.1), tp(0.86, 0.1)];
  const arm = (s: P, a: number[]): [P, P] => { const e = add(s, mul(dirOf(a[0]), 1.45 * u * (a[2] ?? 1))); return [e, add(e, mul(dirOf(a[1]), 1.22 * u * (a[3] ?? 1)))]; };
  const [eL, wL] = arm(sh[0], p.armL), [eR, wR] = arm(sh[1], p.armR);
  const hips = p.hips ?? 0.38, hip: [P, P] = [tp(-hips, 0.97), tp(hips, 0.97)];
  const leg = (h: P, a?: number[]): [P, P] => { const q = a ?? [0, 0]; const k = add(h, mul(dirOf(q[0]), 1.95 * u * (q[2] ?? 1))); return [k, add(k, mul(dirOf(q[1]), 1.8 * u * (q[3] ?? 1)))]; };
  const [kL, aL] = leg(hip[0], p.legL), [kR, aR] = leg(hip[1], p.legR);
  const hd = p.head ?? {}, hs = u * 1.08 * (hd.size ?? 1), tilt = lean + (hd.tilt ?? 0);
  const hc = add(add(S, mul(U, 0.78 * u)), [(hd.dx ?? 0) * u, (hd.dy ?? 0) * u]);
  const hp = (x: number, y: number): P => add(hc, rot([x * hs, y * hs], tilt));
  const toward = norm(sub(center, Pv)), L: Look = { light: norm(add(mul(toward, 0.62), mul(norm([-0.55, -0.83]), 0.5))), ink: Math.max(2.2, u * 0.052), shade: SHADE, dot: Math.max(4.2, u * 0.075) };
  return { p, u, L, bulk, S, Pv, U, X, tp, sh, el: [eL, eR], wr: [wL, wR], hip, kn: [kL, kR], an: [aL, aR], hc, hp, hs, f: hd.f ?? 0, tilt };
};

// what a figure is dressed in
export type Dress = {
  skin: string;
  arm: [number, string][]; // bands along the WHOLE arm, t over shoulder->wrist (0..1 spans upper then fore: <0.5 upper)
  leg: [number, string][];
  torso: (c: Ctx, F: Fig) => void;     // fills inside the torso clip
  torsoInk?: (c: Ctx, F: Fig) => void; // ink over the torso (muscle lines, emblem)
  head: (c: Ctx, F: Fig) => void;
  hand: string; boot: string;
  behind?: (c: Ctx, F: Fig) => void; cape?: (c: Ctx, F: Fig) => void; front?: (c: Ctx, F: Fig) => void;
  order?: string[]; armor?: boolean; fem?: boolean; tex?: (c: Ctx, F: Fig) => void; neck?: string; cuffs?: boolean; muscles?: boolean;
};

const UA: [number, number, number][] = [[0, 1.0, 1.0], [0.18, 1.12, 1.06], [0.5, 1.02, 1.14], [0.82, 0.9, 0.94], [1, 0.82, 0.84]];
const FA: [number, number, number][] = [[0, 0.92, 0.92], [0.22, 1.12, 1.0], [0.55, 0.92, 0.86], [1, 0.8, 0.8]];
const TH: [number, number, number][] = [[0, 1, 1], [0.25, 1.06, 1.02], [0.65, 0.92, 0.86], [1, 0.8, 0.8]];
const CF: [number, number, number][] = [[0, 0.92, 0.92], [0.25, 1.12, 1.02], [0.7, 0.8, 0.78], [1, 0.76, 0.76]];

const pick = (list: [number, string][], t: number) => { let col = list[0][1]; for (const [k, v] of list) if (t >= k) col = v; return col; };
const segBands = (list: [number, string][], t0: number, t1: number): [number, string][] => { const out: [number, string][] = [[0, pick(list, t0)]]; for (const [k, v] of list) if (k > t0 && k < t1) out.push([(k - t0) / (t1 - t0), v]); return out; };

export const drawArm = (c: Ctx, F: Fig, D: Dress, i: 0 | 1, hand?: Hand) => {
  const u = F.u, b = F.bulk, s = F.sh[i], e = F.el[i], w = F.wr[i], fl = i === 0 ? 1 : -1;
  const ua = limb(s, e, 0.64 * u * b, 0.42 * u * b, UA.map(([t, l, r]) => (fl > 0 ? [t, l, r] : [t, r, l]) as [number, number, number]));
  const fa = limb(e, w, 0.5 * u * b, 0.3 * u * b, FA);
  const dd = norm(sub(e, s)), q = add(s, mul(dd, 0.2 * u * b)), n2 = perp(dd), r = 0.4 * u * b;
  const delt = sm([add(q, mul(dd, -r * 0.95)), add(q, mul(n2, r * 0.95)), add(add(q, mul(n2, r * 0.72)), mul(dd, r * 0.9)), add(q, mul(dd, r * 1.45)), add(add(q, mul(n2, -r * 0.72)), mul(dd, r * 0.9)), add(q, mul(n2, -r * 0.95))]);
  const tx = (f: (c: Ctx) => void) => (cc: Ctx) => { f(cc); D.tex?.(cc, F); };
  group(c, [{ s: ua, fill: tx(bands(s, e, segBands(D.arm, 0, 0.5))), size: 0.55 * u * b }, { s: delt, fill: tx((cc) => all(cc, D.arm[0][1])), size: r * 1.1 }, { s: fa, fill: tx(bands(e, w, segBands(D.arm, 0.5, 1))), size: 0.42 * u * b }], F.L);
  // deltoid split and elbow crease, inked only part way
  brush(c, [add(q, mul(n2, r * 0.9 * -fl)), add(add(q, mul(n2, r * 0.5 * -fl)), mul(dd, r * 1.2)), add(q, mul(dd, r * 1.5))], F.L.ink * 0.7);
  brush(c, [add(e, mul(perp(norm(sub(w, e))), 0.16 * u * fl)), add(add(e, mul(norm(sub(w, e)), 0.12 * u)), mul(perp(norm(sub(w, e))), 0.02 * u))], F.L.ink * 0.6);
  if (D.cuffs !== false) { const t = D.arm.find(([k]) => k > 0.5 && k < 0.95); if (t) { const q = lerp(e, w, (t[0] - 0.5) * 2), dd = norm(sub(w, e)), nn = perp(dd), r = 0.26 * u * b; part(c, pg([add(q, mul(nn, r)), add(add(q, mul(nn, r * 1.35)), mul(dd, -r * 0.7)), add(add(q, mul(nn, -r * 1.35)), mul(dd, -r * 0.7)), add(q, mul(nn, -r))]), t[1], F.L, { size: r, noDots: true }); } }
  const h = hand ?? (i === 0 ? F.p.handL : F.p.handR) ?? { kind: "fist" };
  drawHand(c, F, w, norm(sub(w, e)), h, D.hand, fl);
};
export const drawHand = (c: Ctx, F: Fig, w: P, d: P, h: Hand, col: string, fl = 1) => {
  const u = F.u, r = 0.2 * u * F.bulk * (h.s ?? 1);
  if (h.kind === "none") return;
  const n = perp(d), sd = (h.turn ?? 1) * fl;
  if (h.kind === "fist" || h.kind === "grip") {
    const c0 = add(w, mul(d, r * 1.0)), X = (x: number, y: number): P => add(c0, add(mul(n, x * r), mul(d, y * r)));
    const box = sm([X(-1.0, -0.9), X(0, -1.05), X(1.0, -0.9), X(1.15, 0.1), X(1.05, 0.85), X(0.5, 1.15), X(-0.2, 1.2), X(-0.9, 1.05), X(-1.15, 0.2)]);
    part(c, box, col, F.L, { size: r * 1.6, noDots: true });
    // knuckle row and finger splits, then the thumb wrapped across
    stroke(c, [X(-0.9, 0.55), X(-0.3, 0.75), X(0.4, 0.75), X(0.95, 0.5)], F.L.ink * 0.6);
    for (const x of [-0.45, 0.05, 0.55]) stroke(c, [X(x, 0.78), X(x + 0.04, 1.1)], F.L.ink * 0.5);
    const th = sm([X(-sd * 1.05, -0.35), X(-sd * 0.2, 0.0), X(sd * 0.45, 0.25), X(sd * 0.35, 0.5), X(-sd * 0.4, 0.35), X(-sd * 1.1, 0.1)]);
    part(c, th, col, F.L, { size: r * 0.7, noDots: true, shade: 0.2 });
    if (h.kind === "grip") return;
  } else {
    const spread = h.spread ?? 1, claw = h.kind === "claw";
    const palm = sm([add(w, mul(n, -r * 0.85)), add(add(w, mul(n, -r)), mul(d, r * 1.3)), add(add(w, mul(n, r * 0.1)), mul(d, r * 1.6)), add(add(w, mul(n, r * 1.0)), mul(d, r * 1.25)), add(w, mul(n, r * 0.85))]);
    const fingers: Shape[] = [];
    if (h.kind === "point") {
      const base = add(add(w, mul(n, r * 0.2 * sd)), mul(d, r * 1.5)); fingers.push(limb(base, add(base, mul(d, r * 1.9)), r * 0.62, r * 0.48));
    } else for (let k = 0; k < 4; k++) {
      const a = (-1.2 + k * 0.8) * 16 * spread, base = add(add(w, mul(n, r * (-0.7 + k * 0.48))), mul(d, r * 1.45)), dd = rot(d, a), l = r * [1.45, 1.75, 1.7, 1.35][k];
      if (claw) { const mid = add(base, mul(dd, l * 0.55)); fingers.push(limb(base, mid, r * 0.5, r * 0.46)); fingers.push(limb(mid, add(mid, mul(rot(dd, 40 * sd), l * 0.5)), r * 0.46, r * 0.36)); }
      else fingers.push(limb(base, add(base, mul(dd, l)), r * 0.5, r * 0.4));
    }
    const thb = add(add(w, mul(n, r * 0.95 * sd)), mul(d, r * 0.5)), thd = rot(d, -50 * sd * spread);
    fingers.push(limb(thb, add(thb, mul(thd, r * 1.25)), r * 0.58, r * 0.44));
    for (const f of fingers.slice(0, -1)) part(c, f, col, F.L, { size: r * 0.5, noDots: true, shade: 0.25, line: F.L.ink * 0.8 });
    part(c, palm, col, F.L, { size: r * 1.5, noDots: true });
    part(c, fingers[fingers.length - 1], col, F.L, { size: r * 0.5, noDots: true, shade: 0.25, line: F.L.ink * 0.8 });
  }
};
export const drawLeg = (c: Ctx, F: Fig, D: Dress, i: 0 | 1) => {
  const u = F.u, b = F.bulk, h = F.hip[i], k = F.kn[i], a = F.an[i], fl = i === 0 ? 1 : -1;
  const th = limb(h, k, 0.82 * u * b, 0.5 * u * b, TH.map(([t, l, r]) => (fl > 0 ? [t, l, r] : [t, r, l]) as [number, number, number]));
  const cf = limb(k, a, 0.56 * u * b, 0.3 * u * b, CF);
  const tx = (f: (c: Ctx) => void) => (cc: Ctx) => { f(cc); D.tex?.(cc, F); };
  group(c, [{ s: th, fill: tx(bands(h, k, segBands(D.leg, 0, 0.5))), size: 0.66 * u * b }, { s: cf, fill: tx(bands(k, a, segBands(D.leg, 0.5, 1))), size: 0.48 * u * b }], F.L);
  brush(c, [add(k, mul(perp(norm(sub(a, k))), -0.18 * u * fl)), add(add(k, mul(norm(sub(a, k)), 0.15 * u)), mul(perp(norm(sub(a, k))), -0.05 * u * fl))], F.L.ink * 0.6);
  const fd = (i === 0 ? F.p.footL : F.p.footR) ?? (i === 0 ? -90 : 90), fl2 = (F.p.footLen ?? [1, 1])[i];
  const dd = dirOf(fd), l = 0.95 * u * b * fl2, toe = add(a, mul(dd, l)), up = norm(sub(k, a)), r = 0.17 * u * b;
  const boot = sm([add(a, add(mul(dd, -r * 1.3), mul(up, r * 0.6))), add(a, mul(dd, -r * 1.5)), add(add(a, mul(dd, -r * 1.2)), mul(up, -r * 1.25)), add(toe, mul(up, -r * 1.2)), add(add(toe, mul(dd, r * 0.4)), mul(up, -r * 0.4)), add(add(a, mul(dd, l * 0.45)), mul(up, r * 0.9)), add(a, add(mul(dd, r * 0.9), mul(up, r * 1.4)))]);
  part(c, boot, D.boot, F.L, { size: r * 2 });
};
export const torsoShape = (F: Fig, fem = false): Shape => {
  const t = F.tp;
  const half: [number, number][] = fem ? [[0.26, -0.2], [0.55, -0.1], [0.86, 0.0], [0.92, 0.14], [0.8, 0.3], [0.74, 0.42], [0.56, 0.62], [0.5, 0.74], [0.7, 0.9], [0.5, 1.06]] : [[0.3, -0.22], [0.66, -0.1], [0.94, 0.0], [1.0, 0.14], [0.9, 0.3], [0.84, 0.42], [0.68, 0.62], [0.58, 0.78], [0.58, 0.92], [0.3, 1.08]];
  const pts: P[] = [...half.map(([x, y]) => t(x, y)), t(0, 1.12), ...half.slice().reverse().map(([x, y]) => t(-x, y))];
  return sm(pts, 0.85);
};
export const drawTorso = (c: Ctx, F: Fig, D: Dress) => {
  const T = torsoShape(F, !!D.fem);
  part(c, T, (cc) => { D.torso(cc, F); D.tex?.(cc, F); }, F.L, { size: 0.9 * F.u * F.bulk });
  if (D.muscles !== false) (D.fem ? femInk : muscleInk)(c, F);
  D.torsoInk?.(c, F);
};
export const muscleInk = (c: Ctx, F: Fig) => {
  const t = F.tp, w = F.L.ink * 0.75;
  c.save(); clipS(c, torsoShape(F)); c.globalCompositeOperation = "multiply"; c.globalAlpha = 0.45;
  for (const sg of [-1, 1]) fillS(c, sm([t(sg * 0.04, 0.4), t(sg * 0.3, 0.45), t(sg * 0.6, 0.37), t(sg * 0.74, 0.24), t(sg * 0.66, 0.44), t(sg * 0.32, 0.53), t(sg * 0.06, 0.48)], 0.8), SHADE);
  for (const sg of [-1, 1]) fillS(c, sm([t(sg * 0.46, 0.5), t(sg * 0.66, 0.6), t(sg * 0.58, 0.8), t(sg * 0.42, 0.84), t(sg * 0.4, 0.66)], 0.8), SHADE);
  c.restore();
  brush(c, [t(-0.06, 0.4), t(-0.3, 0.44), t(-0.56, 0.36), t(-0.7, 0.24)], w);
  brush(c, [t(0.06, 0.4), t(0.3, 0.44), t(0.56, 0.36), t(0.7, 0.24)], w);
  brush(c, [t(0, 0.2), t(0, 0.42)], w * 0.8);
  for (const y of [0.56, 0.69]) { brush(c, [t(-0.2, y + 0.02), t(-0.06, y)], w * 0.7); brush(c, [t(0.06, y), t(0.2, y + 0.02)], w * 0.7); }
  brush(c, [t(0, 0.5), t(0, 0.82)], w * 0.7);
  brush(c, [t(-0.5, 0.52), t(-0.42, 0.66), t(-0.4, 0.82)], w * 0.6); brush(c, [t(0.5, 0.52), t(0.42, 0.66), t(0.4, 0.82)], w * 0.6);
};
export const femInk = (c: Ctx, F: Fig) => {
  const t = F.tp, w = F.L.ink * 0.7;
  brush(c, [t(-0.62, 0.26), t(-0.5, 0.46), t(-0.26, 0.5), t(-0.08, 0.4)], w); brush(c, [t(0.62, 0.26), t(0.5, 0.46), t(0.26, 0.5), t(0.08, 0.4)], w);
  brush(c, [t(0, 0.66), t(0, 0.78)], w * 0.6);
};
export const drawNeck = (c: Ctx, F: Fig, col: string) => {
  const a = F.tp(0, -0.05), b = F.hp(0, 0.3);
  part(c, limb(a, b, 0.5 * F.u * F.bulk, 0.4 * F.u, [[0, 1, 1], [1, 1, 1]]), col, F.L, { size: 0.4 * F.u });
};
export const figure = (c: Ctx, F: Fig, D: Dress) => {
  const order = D.order ?? ["behind", "cape", "legL", "legR", "neck", "torso", "head", "armL", "armR", "front"];
  for (const o of order) {
    if (o === "behind") D.behind?.(c, F); else if (o === "cape") D.cape?.(c, F); else if (o === "front") D.front?.(c, F);
    else if (o === "legL") { if (F.p.legL) drawLeg(c, F, D, 0); } else if (o === "legR") { if (F.p.legR) drawLeg(c, F, D, 1); }
    else if (o === "armL") drawArm(c, F, D, 0); else if (o === "armR") drawArm(c, F, D, 1);
    else if (o === "torso") drawTorso(c, F, D); else if (o === "neck") drawNeck(c, F, D.neck ?? D.skin); else if (o === "head") D.head(c, F);
  }
};

// ---------------------------------------------------------------- heads
// head-local units: y -0.5 crown .. 0.5 chin, x across (head about 0.74 wide). f turns the face.
export type Face = { skin: string; mask?: "none" | "cowl" | "domino" | "full" | "visor"; maskCol?: string; eyes?: "human" | "lens" | "glow" | "slit"; eyeCol?: string; lids?: string; mouth?: "grit" | "shout" | "set" | "smirk" | "snarl" | "none"; jaw?: number; brows?: boolean; lips?: string; fem?: boolean; chinCleft?: boolean; beard?: string };
export const headPts = (F: Fig, jaw = 1, fem = false): P[] => {
  const f = F.f, j = fem ? 0.82 : jaw;
  const half: [number, number][] = [[0.0, -0.54], [0.24, -0.5], [0.36, -0.34], [0.39, -0.12], [0.38, 0.06], [0.35 * j + 0.02, 0.24], [0.27 * j + 0.03, 0.4], [0.14 * j + 0.02, 0.52], [0.0, 0.55]];
  const side = (x: number, y: number, sg: number): P => { const near = sg * f >= 0, k = near ? 1 + Math.abs(f) * 0.05 : 1 - Math.abs(f) * 0.42; return F.hp(sg * x * k + f * 0.07 * (1 - Math.abs(y)), y); };
  return [...half.map(([x, y]) => side(x, y, 1)), ...half.slice(1, -1).reverse().map(([x, y]) => side(x, y, -1))];
};
export const headShape = (F: Fig, jaw = 1, fem = false) => sm(headPts(F, jaw, fem), 0.95);
export const face = (c: Ctx, F: Fig, o: Face, under?: (c: Ctx) => void, over?: (c: Ctx) => void) => {
  const f = F.f, hp = F.hp, cx = f * 0.17, w = F.L.ink, fem = !!o.fem;
  // the ear on the far side shows less; the near ear sits behind the cheek
  const earX = -Math.sign(f || 1) * 0.0 + (f >= 0 ? -0.36 + f * 0.25 : 0.36 + f * 0.25);
  if (o.mask !== "full" && o.mask !== "cowl") part(c, sm([hp(earX, -0.08), hp(earX + (f >= 0 ? -0.08 : 0.08), -0.02), hp(earX + (f >= 0 ? -0.07 : 0.07), 0.14), hp(earX, 0.18)]), o.skin, F.L, { size: F.hs * 0.15, noDots: true });
  under?.(c);
  const H = headShape(F, o.jaw ?? 1, fem);
  part(c, H, (cc) => {
    all(cc, o.skin);
    const mc = o.maskCol ?? "#223";
    if (o.mask === "full") all(cc, mc);
    else if (o.mask === "cowl") fillS(cc, sm([hp(-0.6, -0.7), hp(0.6, -0.7), hp(0.6, 0.06), hp(cx + 0.3, 0.1), hp(cx + 0.12, 0.2), hp(cx, 0.14), hp(cx - 0.12, 0.2), hp(cx - 0.3, 0.1), hp(-0.6, 0.06)], 0.6), mc);
    else if (o.mask === "domino") fillS(cc, sm([hp(cx - 0.42, -0.1), hp(cx - 0.2, -0.17), hp(cx, -0.08), hp(cx + 0.2, -0.17), hp(cx + 0.42, -0.1), hp(cx + 0.36, 0.09), hp(cx + 0.14, 0.08), hp(cx, 0.02), hp(cx - 0.14, 0.08), hp(cx - 0.36, 0.09)], 0.7), mc);
    else if (o.mask === "visor") fillS(cc, pg([hp(-0.6, -0.15), hp(0.6, -0.15), hp(0.6, 0.06), hp(-0.6, 0.06)]), mc);
    if (o.beard) fillS(cc, sm([hp(-0.4, 0.1), hp(cx - 0.12, 0.22), hp(cx + 0.12, 0.22), hp(0.4, 0.1), hp(0.4, 0.7), hp(-0.4, 0.7)], 0.6), o.beard);
  }, F.L, { size: F.hs * 0.62, noDots: true, shade: 0.22 });
  // the face
  const eyeY = -0.04, ex = (s: number) => cx + s * 0.155 * (s * f >= 0 ? 1 : 1 - Math.abs(f) * 0.45);
  const eyes = o.eyes ?? (o.mask && o.mask !== "none" ? "lens" : "human");
  for (const s of [-1, 1]) {
    const x = ex(s), sc = s * f >= 0 ? 1 : 1 - Math.abs(f) * 0.45;
    if (eyes === "lens" || eyes === "glow" || eyes === "slit") {
      const hgt = eyes === "slit" ? 0.035 : 0.07;
      const lens = pg([hp(x - s * 0.1 * sc, eyeY - 0.005), hp(x - s * 0.02 * sc, eyeY + hgt * 0.15 - 0.01), hp(x + s * 0.11 * sc, eyeY - hgt * 0.6), hp(x + s * 0.07 * sc, eyeY + hgt), hp(x - s * 0.06 * sc, eyeY + hgt * 0.9)]);
      fillS(c, lens, eyes === "glow" ? (o.eyeCol ?? "#fff6a8") : "#fbfaf2");
      c.beginPath(); lens.build(c); c.lineWidth = w * 0.7; c.strokeStyle = INK; c.lineJoin = "round"; c.stroke();
    } else {
      const k = fem ? 1.35 : 1;
      const lid = [hp(x - 0.08 * sc * s * k, eyeY + 0.012), hp(x - 0.01 * s * sc, eyeY - 0.035 * k), hp(x + 0.085 * s * sc * k, eyeY - 0.008)];
      if (fem && o.lids) fillS(c, sm([hp(x - 0.09 * sc * s * k, eyeY + 0.0), hp(x, eyeY - 0.09), hp(x + 0.1 * s * sc * k, eyeY - 0.03), hp(x + 0.08 * s * sc * k, eyeY - 0.005), hp(x, eyeY - 0.04)]), o.lids, 0.85);
      fillS(c, sm([...lid, hp(x + 0.05 * s * sc * k, eyeY + 0.032 * k), hp(x - 0.05 * s * sc * k, eyeY + 0.03 * k)]), "#fbf7ee");
      fillS(c, circ(...hp(x + f * 0.02, eyeY + 0.003), F.hs * 0.03 * k), o.eyeCol ?? "#2a3a5a"); fillS(c, circ(...hp(x + f * 0.02, eyeY + 0.003), F.hs * 0.014 * k), INK); fillS(c, circ(...hp(x + f * 0.02 - 0.012, eyeY - 0.01), F.hs * 0.007 * k), "#ffffff");
      brush(c, lid, w * (fem ? 1.4 : 0.9));
      if (fem) { brush(c, [hp(x + 0.07 * s * sc * k, eyeY - 0.012), hp(x + 0.125 * s * sc * k, eyeY - 0.05)], w * 0.8); brush(c, [hp(x - 0.04 * s * sc * k, eyeY + 0.04 * k), hp(x + 0.04 * s * sc * k, eyeY + 0.038 * k)], w * 0.35); }
    }
    if (o.brows !== false && o.mask !== "full") brush(c, [hp(x - s * 0.1 * sc, eyeY - (fem ? 0.1 : 0.07)), hp(x + s * 0.02, eyeY - (fem ? 0.13 : 0.12)), hp(x + s * 0.12 * sc, eyeY - (fem ? 0.12 : 0.11))], w * (fem ? 0.9 : 1.5));
  }
  if (o.mask !== "full" && o.mask !== "visor") {
    // nose: the shadow side plane and a nostril tick
    const nx = cx + f * 0.06;
    brush(c, [hp(nx - f * 0.02, 0.02), hp(nx + 0.02 + f * 0.04, 0.17), hp(nx - 0.02 * Math.sign(f || 1), 0.2)], w * 0.8);
    const m = o.mouth ?? "set", my = 0.33, mw = fem ? 0.1 : 0.12;
    if (m === "grit" || m === "snarl") {
      const mo = sm([hp(cx - mw, my - 0.02), hp(cx, my - 0.04), hp(cx + mw, my - 0.02), hp(cx + mw * 0.9, my + 0.05), hp(cx, my + 0.065), hp(cx - mw * 0.9, my + 0.05)], 0.6);
      fillS(c, mo, "#fbf7ee"); c.save(); clipS(c, mo); stroke(c, [hp(cx - mw, my + 0.012), hp(cx + mw, my + 0.012)], w * 0.5); for (const k of [-0.6, -0.2, 0.2, 0.6]) stroke(c, [hp(cx + k * mw, my - 0.05), hp(cx + k * mw, my + 0.08)], w * 0.4); c.restore();
      c.beginPath(); mo.build(c); c.lineWidth = w * 0.8; c.strokeStyle = INK; c.stroke();
    } else if (m === "shout") {
      const mo = sm([hp(cx - mw, my - 0.03), hp(cx, my - 0.05), hp(cx + mw, my - 0.03), hp(cx + mw * 0.6, my + 0.1), hp(cx, my + 0.13), hp(cx - mw * 0.6, my + 0.1)], 0.7);
      fillS(c, mo, "#3a0f18"); c.save(); clipS(c, mo); fillS(c, pg([hp(cx - mw, my - 0.06), hp(cx + mw, my - 0.06), hp(cx + mw, my - 0.01), hp(cx - mw, my - 0.01)]), "#fbf7ee"); fillS(c, sm([hp(cx - 0.06, my + 0.14), hp(cx, my + 0.07), hp(cx + 0.06, my + 0.14)]), "#c8445a"); c.restore();
      c.beginPath(); mo.build(c); c.lineWidth = w * 0.9; c.strokeStyle = INK; c.stroke();
    } else if (m === "smirk") {
      brush(c, [hp(cx - mw, my + 0.01), hp(cx, my + 0.015), hp(cx + mw, my - 0.025), hp(cx + mw * 1.2, my - 0.04)], w * 0.95);
    } else if (m === "set") brush(c, [hp(cx - mw, my), hp(cx, my + 0.01), hp(cx + mw, my)], w * 0.95);
    if (o.lips && m !== "shout") { fillS(c, sm([hp(cx - mw * 0.9, my + 0.01), hp(cx, my + 0.02), hp(cx + mw * 0.9, my + 0.01), hp(cx, my + 0.065)]), o.lips); }
    if (!fem && m !== "shout") brush(c, [hp(cx - 0.05, my + 0.1), hp(cx + 0.05, my + 0.1)], w * 0.6);
    if (o.chinCleft) brush(c, [hp(cx, 0.47), hp(cx, 0.52)], w * 0.6);
    // cheekbone plane on the shadow side
    const sd = f >= 0 ? -1 : 1; brush(c, [hp(cx + sd * 0.25, 0.06), hp(cx + sd * 0.2, 0.2), hp(cx + sd * 0.17, 0.27)], w * 0.6);
  }
  over?.(c);
};

// ---------------------------------------------------------------- effects
export const burst = (c: Ctx, cx: number, cy: number, r0: number, r1: number, n: number, seed: number, rot0 = 0): P[] => {
  const r = rng(seed), pts: P[] = [];
  for (let i = 0; i < n * 2; i++) { const a = rot0 + (i / (n * 2)) * Math.PI * 2 + (r() - 0.5) * 0.08, rr = i % 2 ? r0 * (0.9 + r() * 0.2) : r1 * (0.75 + r() * 0.45); pts.push([cx + Math.cos(a) * rr, cy + Math.sin(a) * rr]); }
  void c; return pts;
};
export const bolt = (a: P, b: P, seed: number, segs = 7, amp = 0.18): P[] => {
  const r = rng(seed), d = sub(b, a), n = perp(norm(d)), L = len(d), pts: P[] = [a];
  for (let i = 1; i < segs; i++) pts.push(add(add(a, mul(d, i / segs)), mul(n, (r() - 0.5) * 2 * amp * L))); pts.push(b); return pts;
};
export const boltShape = (pts: P[], w: number): Shape => { const L: P[] = [], R: P[] = []; pts.forEach((p, i) => { const a = pts[Math.max(0, i - 1)], b = pts[Math.min(pts.length - 1, i + 1)], n = norm(perp(sub(b, a))), k = w * (1 - (i / (pts.length - 1)) * 0.85); L.push(add(p, mul(n, k))); R.push(add(p, mul(n, -k))); }); return pg([...L, ...R.reverse()]); };
export const speedLines = (c: Ctx, cx: number, cy: number, r0: number, r1: number, n: number, seed: number, col = INK, w = 3) => {
  const r = rng(seed); c.fillStyle = col;
  for (let i = 0; i < n; i++) { const a = r() * Math.PI * 2, rr0 = r0 + r() * (r1 - r0) * 0.3, rr1 = r1 * (0.7 + r() * 0.3), ww = w * (0.4 + r()); const d: P = [Math.cos(a), Math.sin(a)], nn = perp(d); c.beginPath(); const p0 = add([cx, cy], mul(d, rr0)), p1 = add([cx, cy], mul(d, rr1)); c.moveTo(p0[0], p0[1]); c.lineTo(...add(p1, mul(nn, ww))); c.lineTo(...add(p1, mul(nn, -ww))); c.closePath(); c.fill(); }
};
