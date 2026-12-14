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
// a tapered digit along a jointed path (finger, thumb, claw): round tip, open base
export const digit = (pts: P[], w0: number, w1: number): Shape => {
  const n = pts.length, Lf: P[] = [], Rt: P[] = [];
  for (let i = 0; i < n; i++) { const a = pts[Math.max(0, i - 1)], b = pts[Math.min(n - 1, i + 1)], nn = norm(perp(sub(b, a))), w = (w0 + (w1 - w0) * (i / (n - 1))) / 2; Lf.push(add(pts[i], mul(nn, w))); Rt.push(add(pts[i], mul(nn, -w))); }
  const td = norm(sub(pts[n - 1], pts[n - 2])), tn = perp(td), tip = pts[n - 1];
  const cap = [add(add(tip, mul(td, w1 * 0.32)), mul(tn, w1 * 0.36)), add(tip, mul(td, w1 * 0.5)), add(add(tip, mul(td, w1 * 0.32)), mul(tn, -w1 * 0.36))];
  const bd = norm(sub(pts[0], pts[1]));
  return sm([...Lf, ...cap, ...Rt.reverse(), add(pts[0], mul(bd, w0 * 0.35))], 0.85);
};
// a joint path: start, direction, segment lengths, bend per joint (degrees)
const joints = (p: P, d: P, segs: number[], bend: number): P[] => { const out: P[] = [p]; let q = p, dd = d; for (const l of segs) { q = add(q, mul(dd, l)); out.push(q); dd = rot(dd, bend); } return out; };
const crease = (c: Ctx, at: P, along: P, w: number, ink: number) => { const n = perp(norm(along)); brush(c, [add(at, mul(n, -w * 0.42)), add(add(at, mul(norm(along), w * 0.08)), mul(n, 0)), add(at, mul(n, w * 0.3))], ink, INK, 0.3, 0.3); };
export const drawHand = (c: Ctx, F: Fig, w: P, d: P, h: Hand, col: string, fl = 1) => {
  if (h.kind === "none") return;
  const u = F.u, r = 0.235 * u * F.bulk * (h.s ?? 1), ink = F.L.ink;
  const n = perp(d), sd = (h.turn ?? 1) * fl;
  const X = (x: number, y: number): P => add(w, add(mul(n, x * r), mul(d, y * r)));
  const P1 = (s: Shape, size: number, sh = 0.26, line = ink * 0.85) => part(c, s, col, F.L, { size, noDots: true, shade: sh, line });
  if (h.kind === "fist" || h.kind === "grip" || h.kind === "point") {
    // the back of the hand, then four curled fingers as separate rolls, the thumb locked across them
    const back = sm([X(-0.82, -0.05), X(0, -0.15), X(0.82, -0.05), X(1.02, 0.55), X(1.0, 1.2), X(0, 1.28), X(-1.0, 1.2), X(-1.02, 0.55)], 0.9);
    P1(back, r * 1.6, 0.22, ink);
    for (const x of [-0.45, 0.02, 0.48]) brush(c, [X(x * 0.9, 0.45), X(x, 0.95)], ink * 0.4);
    const xs = [0.72, 0.24, -0.24, -0.7].map((x) => x * sd), ls = [0.95, 1.02, 0.96, 0.8];
    for (let k = 3; k >= 0; k--) {
      if (h.kind === "point" && k === 0) continue;
      const x = xs[k], y0 = 1.0 + (k === 3 ? 0.05 : 0), y1 = y0 + ls[k];
      const roll = sm([X(x - 0.26, y0), X(x, y0 - 0.12), X(x + 0.26, y0), X(x + 0.27, y1 - 0.2), X(x + 0.12, y1), X(x - 0.12, y1), X(x - 0.27, y1 - 0.2)], 0.9);
      part(c, roll, (cc) => { all(cc, col); fillS(cc, pg([X(x - 1, y0 + ls[k] * 0.52), X(x + 1, y0 + ls[k] * 0.52), X(x + 1, y1 + 1), X(x - 1, y1 + 1)]), SHADE, 0.28); }, F.L, { size: r * 0.55, noDots: true, shade: 0.22, line: ink * 0.75 });
      brush(c, [X(x - 0.2, y0 + ls[k] * 0.5), X(x, y0 + ls[k] * 0.55), X(x + 0.2, y0 + ls[k] * 0.5)], ink * 0.45);
      fillS(c, sm([X(x - 0.12, y0 + 0.08), X(x, y0 + 0.02), X(x + 0.12, y0 + 0.08), X(x, y0 + 0.14)]), "#fff6dc", 0.55); // knuckle catch-light
    }
    if (h.kind === "point") {
      const pts = joints(X(xs[0], 1.05), d, [0.75 * r, 0.6 * r, 0.5 * r], -6 * sd);
      P1(digit(pts, 0.55 * r, 0.42 * r), r * 0.5, 0.25, ink * 0.8);
      crease(c, pts[1], d, 0.5 * r, ink * 0.4); crease(c, pts[2], d, 0.46 * r, ink * 0.4);
    }
    // thumb: thick at the ball, crossing the middle segments of the index and middle fingers
    const tp = [X(sd * 1.05, 0.55), X(sd * 0.98, 1.2), X(sd * 0.55, 1.55), X(sd * 0.02, 1.62)];
    P1(digit(tp, 0.72 * r, 0.5 * r), r * 0.6, 0.24, ink * 0.85);
    fillS(c, sm([X(sd * 0.26, 1.48), X(sd * 0.06, 1.47), X(sd * 0.02, 1.62), X(sd * 0.22, 1.66)]), "#fff6dc", 0.6);
    crease(c, tp[2], sub(tp[3], tp[2]), 0.55 * r, ink * 0.4);
    return;
  }
  const spread = h.spread ?? 1, claw = h.kind === "claw";
  const bend = claw ? 38 * sd : 5 * sd;
  const fingers: { pts: P[]; w0: number; w1: number }[] = [];
  const xs = [0.68, 0.23, -0.23, -0.66].map((x) => x * sd), ys = [1.42, 1.5, 1.46, 1.34], ls = [1.55, 1.75, 1.62, 1.25], ang = [-1.1, -0.35, 0.35, 1.1];
  for (let k = 0; k < 4; k++) {
    const dd = rot(d, ang[k] * 15 * spread * sd), l = ls[k] * r;
    fingers.push({ pts: joints(X(xs[k], ys[k]), dd, [l * 0.46, l * 0.31, l * 0.23], bend), w0: 0.5 * r, w1: 0.36 * r });
  }
  for (const f of fingers) {
    P1(digit(f.pts, f.w0, f.w1), r * 0.5, 0.25, ink * 0.8);
    crease(c, f.pts[1], sub(f.pts[2], f.pts[0]), f.w0, ink * 0.38); crease(c, f.pts[2], sub(f.pts[3], f.pts[1]), f.w1 * 1.1, ink * 0.34);
    if (claw) { const t = f.pts[3], td = norm(sub(t, f.pts[2])), tn = perp(td); fillS(c, pg([add(t, mul(tn, f.w1 * 0.4)), add(add(t, mul(td, r * 0.55)), mul(tn, f.w1 * 0.1 * sd)), add(t, mul(tn, -f.w1 * 0.4))]), INK); }
  }
  const palm = sm([X(-0.8, 0.0), X(0.8, 0.0), X(1.02, 0.7), X(0.95, 1.42), X(0.35, 1.58), X(-0.3, 1.58), X(-0.92, 1.4), X(-1.0, 0.7)], 0.9);
  P1(palm, r * 1.5, 0.22, ink);
  brush(c, [X(sd * 0.62, 1.22), X(sd * 0.28, 0.85), X(sd * 0.3, 0.3)], ink * 0.42);
  brush(c, [X(-sd * 0.75, 1.08), X(-sd * 0.1, 1.0), X(sd * 0.3, 1.1)], ink * 0.35);
  // thumb from a fat ball of muscle at the heel of the hand
  const thd = rot(d, -48 * sd * spread);
  const tp = joints(X(sd * 0.78, 0.35), thd, [0.6 * r, 0.55 * r, 0.42 * r], claw ? 30 * sd : 8 * sd);
  P1(digit(tp, 0.74 * r, 0.44 * r), r * 0.6, 0.24, ink * 0.85);
  crease(c, tp[2], sub(tp[3], tp[1]), 0.5 * r, ink * 0.38);
  if (claw) { const t = tp[3], td = norm(sub(t, tp[2])), tn = perp(td); fillS(c, pg([add(t, mul(tn, 0.17 * r)), add(t, mul(td, 0.5 * r)), add(t, mul(tn, -0.17 * r))]), INK); }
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
  const f = F.f, hp = F.hp, cx = f * 0.17, w = F.L.ink, fem = !!o.fem, hs = F.hs;
  // which side of the face is lit: project the light onto the head's x axis
  const ax = sub(hp(1, 0), hp(0, 0)), lit = (F.L.light[0] * ax[0] + F.L.light[1] * ax[1]) >= 0 ? 1 : -1, ss = -lit;
  const full = o.mask === "full", visor = o.mask === "visor", open = !full && !visor;
  // ear: rim, inner fold and a shadowed bowl
  if (o.mask !== "full" && o.mask !== "cowl") {
    const ex0 = f >= 0 ? -0.36 + f * 0.25 : 0.36 + f * 0.25, eo = f >= 0 ? -1 : 1;
    part(c, sm([hp(ex0, -0.1), hp(ex0 + eo * 0.09, -0.06), hp(ex0 + eo * 0.09, 0.08), hp(ex0 + eo * 0.04, 0.19), hp(ex0, 0.2)]), o.skin, F.L, { size: hs * 0.15, noDots: true });
    brush(c, [hp(ex0 + eo * 0.055, -0.04), hp(ex0 + eo * 0.03, 0.06), hp(ex0 + eo * 0.045, 0.13)], w * 0.5);
  }
  under?.(c);
  const H = headShape(F, o.jaw ?? 1, fem);
  part(c, H, (cc) => {
    all(cc, o.skin);
    const mc = o.maskCol ?? "#223";
    if (full) all(cc, mc);
    else if (o.mask === "cowl") fillS(cc, sm([hp(-0.6, -0.7), hp(0.6, -0.7), hp(0.6, 0.07), hp(cx + 0.3, 0.11), hp(cx + 0.13, 0.2), hp(cx, 0.14), hp(cx - 0.13, 0.2), hp(cx - 0.3, 0.11), hp(-0.6, 0.07)], 0.6), mc);
    else if (o.mask === "domino") fillS(cc, sm([hp(cx - 0.44, -0.12), hp(cx - 0.2, -0.19), hp(cx, -0.09), hp(cx + 0.2, -0.19), hp(cx + 0.44, -0.12), hp(cx + 0.38, 0.09), hp(cx + 0.14, 0.08), hp(cx, 0.02), hp(cx - 0.14, 0.08), hp(cx - 0.38, 0.09)], 0.7), mc);
    else if (visor) fillS(cc, pg([hp(-0.6, -0.15), hp(0.6, -0.15), hp(0.6, 0.06), hp(-0.6, 0.06)]), mc);
    if (o.beard) fillS(cc, sm([hp(-0.4, 0.1), hp(cx - 0.12, 0.22), hp(cx + 0.12, 0.22), hp(0.4, 0.1), hp(0.4, 0.7), hp(-0.4, 0.7)], 0.6), o.beard);
    // the sculpted cel shadow: brow ridge, eye socket, cheekbone cut, jaw plane on the far side
    cc.save(); cc.globalCompositeOperation = "multiply";
    const X = (x: number, y: number) => hp(cx + ss * x, y);
    fillS(cc, sm([X(0.07, -0.13), X(0.3, -0.16), X(0.75, -0.3), X(0.75, 0.8), X(0.1, 0.62), X(0.17, 0.46), X(0.28, 0.36), X(0.24, 0.2), X(0.29, 0.08), X(0.19, 0.04), X(0.11, 0.0)], 0.75), SHADE, 0.42);
    if (open) {
      for (const s of [-1, 1]) fillS(cc, sm([hp(cx + s * 0.04, -0.09), hp(cx + s * 0.16, -0.12), hp(cx + s * 0.27, -0.08), hp(cx + s * 0.16, -0.06)], 0.8), SHADE, 0.38); // socket under the brow
      fillS(cc, sm([hp(cx + f * 0.06 + ss * 0.005, 0.04), hp(cx + f * 0.06 + ss * 0.07, 0.17), hp(cx + f * 0.06 + ss * 0.01, 0.21)], 0.8), SHADE, 0.5); // nose side
      fillS(cc, sm([hp(cx - 0.06, 0.225), hp(cx + 0.07, 0.225), hp(cx + 0.03, 0.26), hp(cx - 0.03, 0.26)], 0.8), SHADE, 0.5); // under the nose
      fillS(cc, sm([hp(cx - 0.07, 0.4), hp(cx + 0.07, 0.4), hp(cx + 0.04, 0.445), hp(cx - 0.04, 0.445)], 0.8), SHADE, 0.45); // under the lower lip
      if (fem) fillS(cc, sm([hp(cx + lit * 0.2, 0.12), hp(cx + lit * 0.32, 0.13), hp(cx + lit * 0.3, 0.22), hp(cx + lit * 0.2, 0.2)], 0.9), "#e88a9a", 0.35); // blush
    }
    cc.restore();
    // feathered hatching along the shadow edge, the inker's finish
    if (!fem) for (let k = 0; k < 3; k++) { const y = 0.2 + k * 0.07; brush(cc, [X(0.29 - k * 0.02, y), X(0.38, y + 0.03)], w * 0.42, INK, 0.3, 0.3); }
  }, F.L, { size: hs * 0.62, noDots: true, shade: 0.22 });
  // eyes
  const eyeY = -0.03, sc = (s: number) => (s * f >= 0 ? 1 : 1 - Math.abs(f) * 0.45), ex = (s: number) => cx + s * 0.16 * sc(s);
  const eyes = o.eyes ?? (o.mask && o.mask !== "none" ? "lens" : "human");
  for (const s of [-1, 1]) {
    const x = ex(s), q = sc(s), E = (dx: number, dy: number) => hp(x + s * dx * q, eyeY + dy);
    if (eyes === "lens" || eyes === "glow" || eyes === "slit") {
      const hh = eyes === "slit" ? 0.045 : 0.085, k = 1.2;
      const lens = sm([E(-0.11 * k, 0.0), E(-0.04 * k, -hh * 0.2), E(0.06 * k, -hh * 0.55), E(0.13 * k, -hh * 0.85), E(0.1 * k, hh * 0.45), E(0.02 * k, hh * 0.8), E(-0.08 * k, hh * 0.55)], 0.55);
      if (eyes === "glow") { c.save(); c.globalCompositeOperation = "screen"; fillS(c, circ(...hp(x, eyeY), hs * 0.12), o.eyeCol ?? "#fff6a8", 0.35); c.restore(); }
      fillS(c, lens, eyes === "glow" ? (o.eyeCol ?? "#fff6a8") : "#fbfaf2");
      c.save(); clipS(c, lens); fillS(c, shifted(lens, mul(F.L.light, hs * 0.03)), "#ffffff"); c.globalCompositeOperation = "multiply"; c.save(); clipOut(c, shifted(lens, mul(F.L.light, hs * 0.035))); all(c, eyes === "glow" ? "#d8c8ff" : "#b8c4e8"); c.restore(); c.restore();
      c.beginPath(); lens.build(c); c.lineWidth = w * 0.95; c.strokeStyle = INK; c.lineJoin = "round"; c.stroke();
      brush(c, [E(-0.13 * k, -0.005), E(0.02, -hh * 0.55 - 0.02), E(0.15 * k, -hh * 0.95)], w * 1.3); // heavy upper edge
    } else {
      const k = fem ? 1.5 : 1.12;
      const top = [E(-0.085 * k, 0.012), E(-0.03 * k, -0.03 * k), E(0.04 * k, -0.035 * k), E(0.095 * k, -0.004)];
      const eye = sm([...top, E(0.06 * k, 0.026 * k), E(-0.02 * k, 0.03 * k), E(-0.07 * k, 0.022)], 0.85);
      if (fem && o.lids) fillS(c, sm([E(-0.095 * k, 0.0), E(-0.02 * k, -0.075 * k), E(0.1 * k, -0.045 * k), E(0.1 * k, -0.005), E(0.0, -0.035 * k)]), o.lids, 0.8);
      fillS(c, eye, "#fbf7ee");
      c.save(); clipS(c, eye);
      const ic = hp(x + f * 0.025, eyeY + 0.002);
      fillS(c, circ(ic[0], ic[1], hs * 0.034 * k), o.eyeCol ?? "#3a5a8a"); fillS(c, circ(ic[0], ic[1], hs * 0.017 * k), INK);
      fillS(c, pg([E(-0.2, -0.1), E(0.2, -0.1), E(0.2, -0.012 * k), E(-0.2, -0.012 * k)]), SHADE, 0.35); // lid shadow over the eyeball
      c.restore();
      fillS(c, circ(ic[0] - hs * 0.012, ic[1] - hs * 0.012, hs * 0.009 * k), "#ffffff");
      brush(c, top, w * (fem ? 1.6 : 1.2), INK, 0.1, 0.25);
      if (fem) { for (const t of [0.55, 0.85]) { const a = lerp(top[2], top[3], t), b = add(a, mul(norm(sub(hp(x + s * 0.3, eyeY - 0.18), a)), hs * 0.045)); brush(c, [a, b], w * 0.7, INK, 0.1, 0.6); } }
      else brush(c, [E(-0.07 * k, -0.06), E(0.02, -0.07), E(0.08 * k, -0.05)], w * 0.35); // upper lid crease
      brush(c, [E(-0.03 * k, 0.034 * k), E(0.05 * k, 0.03 * k)], w * 0.35);
    }
    // brows: a filled wedge, heavy at the nose and pulled down in a scowl; a clean arch for women
    if (o.brows !== false && !full) {
      if (fem) brush(c, [E(-0.1, -0.1), E(0.0, -0.14), E(0.13, -0.12)], w * 1.0, INK, 0.2, 0.5);
      else fillS(c, sm([E(-0.115, -0.06), E(-0.12, -0.105), E(0.02, -0.14), E(0.15, -0.135), E(0.17, -0.105), E(0.04, -0.1)], 0.75), INK);
    }
  }
  if (open) {
    // nose: bridge on the shadow side, a bulb and two nostril ticks
    const nx = cx + f * 0.06;
    if (!fem) brush(c, [hp(nx + ss * 0.035, -0.05), hp(nx + ss * 0.045, 0.08)], w * 0.5);
    brush(c, [hp(nx + ss * 0.05, 0.12), hp(nx + ss * 0.035, 0.2), hp(nx, 0.215), hp(nx - ss * 0.02, 0.205)], w * (fem ? 0.6 : 0.85));
    brush(c, [hp(nx - 0.055, 0.195), hp(nx - 0.04, 0.215)], w * 0.6); brush(c, [hp(nx + 0.055, 0.195), hp(nx + 0.04, 0.215)], w * 0.6);
    const m = o.mouth ?? "set", my = 0.33, mw = fem ? 0.1 : 0.125;
    if (m === "grit" || m === "snarl") {
      const sn = m === "snarl" ? 0.03 : 0;
      const mo = sm([hp(cx - mw, my - 0.015), hp(cx - mw * 0.4, my - 0.04 - sn), hp(cx + mw * 0.4, my - 0.04 - sn), hp(cx + mw, my - 0.015), hp(cx + mw * 0.85, my + 0.05), hp(cx, my + 0.068), hp(cx - mw * 0.85, my + 0.05)], 0.6);
      fillS(c, mo, "#3a0f18"); c.save(); clipS(c, mo);
      fillS(c, pg([hp(cx - mw * 1.2, my - 0.08), hp(cx + mw * 1.2, my - 0.08), hp(cx + mw * 1.2, my + 0.006), hp(cx - mw * 1.2, my + 0.006)]), "#fbf7ee");
      fillS(c, pg([hp(cx - mw * 1.2, my + 0.022), hp(cx + mw * 1.2, my + 0.022), hp(cx + mw * 1.2, my + 0.1), hp(cx - mw * 1.2, my + 0.1)]), "#efe6d6");
      for (const k of [-0.62, -0.22, 0.2, 0.6]) { stroke(c, [hp(cx + k * mw, my - 0.06), hp(cx + k * mw, my + 0.006)], w * 0.38); stroke(c, [hp(cx + (k + 0.05) * mw, my + 0.022), hp(cx + (k + 0.05) * mw, my + 0.09)], w * 0.32); }
      if (m === "snarl") for (const s of [-1, 1]) fillS(c, pg([hp(cx + s * mw * 0.55, my - 0.05), hp(cx + s * mw * 0.75, my - 0.05), hp(cx + s * mw * 0.65, my + 0.02)]), "#ffffff");
      c.restore();
      c.beginPath(); mo.build(c); c.lineWidth = w * 0.9; c.strokeStyle = INK; c.stroke();
      if (o.lips) brush(c, [hp(cx - mw * 0.8, my + 0.075), hp(cx, my + 0.088), hp(cx + mw * 0.8, my + 0.075)], w * 0.9, o.lips);
      brush(c, [hp(cx - mw * 1.25, my - 0.03), hp(cx - mw * 1.05, my + 0.04)], w * 0.5); brush(c, [hp(cx + mw * 1.25, my - 0.03), hp(cx + mw * 1.05, my + 0.04)], w * 0.5);
    } else if (m === "shout") {
      const mo = sm([hp(cx - mw * 1.05, my - 0.03), hp(cx, my - 0.055), hp(cx + mw * 1.05, my - 0.03), hp(cx + mw * 0.7, my + 0.11), hp(cx, my + 0.14), hp(cx - mw * 0.7, my + 0.11)], 0.7);
      fillS(c, mo, "#3a0f18"); c.save(); clipS(c, mo);
      fillS(c, pg([hp(cx - mw * 1.2, my - 0.07), hp(cx + mw * 1.2, my - 0.07), hp(cx + mw * 1.2, my - 0.012), hp(cx - mw * 1.2, my - 0.012)]), "#fbf7ee");
      fillS(c, sm([hp(cx - 0.07, my + 0.15), hp(cx - 0.02, my + 0.07), hp(cx + 0.06, my + 0.08), hp(cx + 0.08, my + 0.15)]), "#c8445a"); c.restore();
      c.beginPath(); mo.build(c); c.lineWidth = w * 0.95; c.strokeStyle = INK; c.stroke();
      if (o.lips) { c.beginPath(); mo.build(c); c.lineWidth = w * 0.5; c.strokeStyle = o.lips; c.stroke(); }
    } else {
      const lift = m === "smirk" ? 1 : 0, lw = fem ? 0.85 : 0.95;
      if (o.lips) {
        const up = sm([hp(cx - mw, my + 0.004 - lift * 0.0), hp(cx - mw * 0.4, my - 0.03), hp(cx, my - 0.02), hp(cx + mw * 0.4, my - 0.03), hp(cx + mw, my - lift * 0.03), hp(cx, my + 0.008)], 0.8);
        const lo = sm([hp(cx - mw * 0.9, my + 0.006), hp(cx, my + 0.012), hp(cx + mw * 0.9, my + 0.0 - lift * 0.02), hp(cx + mw * 0.4, my + 0.06), hp(cx - mw * 0.4, my + 0.06)], 0.85);
        fillS(c, up, o.lips); fillS(c, lo, o.lips); c.save(); clipS(c, up); c.globalCompositeOperation = "multiply"; all(c, "#b8a0c8"); c.restore();
        fillS(c, sm([hp(cx - mw * 0.25, my + 0.03), hp(cx + mw * 0.15, my + 0.025), hp(cx + mw * 0.1, my + 0.04), hp(cx - mw * 0.2, my + 0.042)]), "#ffffff", 0.7);
      }
      brush(c, [hp(cx - mw, my + 0.004), hp(cx - mw * 0.3, my + 0.012), hp(cx + mw * 0.4, my + 0.008 - lift * 0.01), hp(cx + mw * (1 + lift * 0.2), my - lift * 0.045)], w * lw, INK, 0.2, 0.2);
      if (!o.lips) brush(c, [hp(cx - mw * 0.55, my + 0.07), hp(cx, my + 0.078), hp(cx + mw * 0.55, my + 0.07)], w * 0.55);
      if (lift) brush(c, [hp(cx + mw * 1.15, my - 0.06), hp(cx + mw * 1.28, my + 0.0)], w * 0.45);
    }
    if (!fem && m !== "shout") brush(c, [hp(cx - 0.05, my + 0.13), hp(cx, my + 0.12), hp(cx + 0.05, my + 0.13)], w * 0.45);
    if (o.chinCleft) brush(c, [hp(cx, 0.46), hp(cx, 0.52)], w * 0.6);
    // smile-fold from the nostril and the cheekbone line on the shadow side
    if (!fem) { brush(c, [hp(cx + ss * 0.1, 0.19), hp(cx + ss * 0.16, 0.3), hp(cx + ss * 0.15, 0.36)], w * 0.5); brush(c, [hp(cx - ss * 0.1, 0.2), hp(cx - ss * 0.14, 0.29)], w * 0.35); }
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
