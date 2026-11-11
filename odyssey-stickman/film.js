// THE ODYSSEY, in stickmen — the film. Every frame is a pure function of t, read from score.js.
// Faceless stick figures; Odysseus is the one with the red helmet crest.
(function () {
  const U = globalThis.U, G = globalThis.G, S = globalThis.SCORE, Studio = globalThis.Studio, Shots = globalThis.Shots;
  const { T, BEAT, BAR, ev, clock } = S;
  const { clamp, lerp, ease, pulse } = U;
  const W = G.W, H = G.H;
  const INK = '#2A2320', RED = '#C8402F', WOOD = '#9A6A3E', WOOD_D = '#6E4527';
  const TAU = Math.PI * 2;
  const tw = (t, t0, t1, a, b, e = ease.inOutQuad) => lerp(a, b, e(clamp((t - t0) / (t1 - t0))));
  const bob = (t, amp, f = 1.6, ph = 0) => Math.sin(t * f * TAU + ph) * amp;

  // ================= the stickman =================
  // angles are measured from straight down; positive swings toward the way he faces (dir = 1 right, -1 left)
  function man(ctx, o) {
    const { x, y, s = 1, color = INK, seed = 1, dir = 1 } = o;
    const u = 62 * s, lw = Math.max(3, 8 * s);
    const V = (a, len) => [dir * Math.sin(a) * len, Math.cos(a) * len];
    let lL = o.legL ?? 0.16, lR = o.legR ?? -0.16, kL = o.kneeL ?? 0, kR = o.kneeR ?? 0, lift = 0;
    if (o.walk != null) {
      const ph = o.walk;
      lL = Math.sin(ph) * 0.55; lR = -lL;
      kL = Math.max(0, -Math.cos(ph)) * 0.7; kR = Math.max(0, Math.cos(ph)) * 0.7;
      lift = Math.abs(Math.sin(ph)) * 0.05 * u;
    }
    if (o.sit) { lL = 1.45; lR = 1.3; kL = 1.45; kR = 1.3; }
    const hipY = o.sit ? y - u * 0.05 : y - u * 1.0 + lift * 0.3 + (o.crouch || 0) * u * 0.3;
    const hip = [x, hipY - (o.jump || 0)];
    const lean = o.lean || 0;
    const neck = [hip[0] + dir * Math.sin(lean) * u, hip[1] - Math.cos(lean) * u];
    const hr = 0.27 * u;
    const head = [neck[0] + dir * Math.sin(lean) * (hr + 0.06 * u), neck[1] - Math.cos(lean) * (hr + 0.06 * u)];
    const sh = [lerp(neck[0], hip[0], 0.12), lerp(neck[1], hip[1], 0.12)];
    const arm = (a, e) => { const el = [sh[0] + V(a, 0.46 * u)[0], sh[1] + V(a, 0.46 * u)[1]]; const h = [el[0] + V(a + e, 0.44 * u)[0], el[1] + V(a + e, 0.44 * u)[1]]; return [sh, el, h]; };
    const aL = arm(o.armL ?? 0.25, o.elbL ?? 0.2), aR = arm(o.armR ?? -0.25, o.elbR ?? 0.2);
    const leg = (a, k) => { const kn = [hip[0] + V(a, 0.52 * u)[0], hip[1] + V(a, 0.52 * u)[1]]; const f = [kn[0] + V(a - k, 0.5 * u)[0], kn[1] + V(a - k, 0.5 * u)[1]]; return [hip, kn, f]; };
    const gL = leg(lL, kL), gR = leg(lR, kR);
    const L = (pts, sd) => G.line(ctx, pts, { color, lw, seed: seed + sd, amp: 1.1, step: 14 });
    // cloak / dress behind the body
    if (o.cape) G.poly(ctx, [sh, [hip[0] - dir * 0.42 * u, hip[1] + 0.35 * u], [hip[0] - dir * 0.1 * u, hip[1] + 0.3 * u]], { fill: o.cape, lw: 3, seed: seed + 40 });
    if (o.bun) G.ellipse(ctx, head[0] - dir * hr * 0.9, head[1] - hr * 0.3, hr * 0.5, hr * 0.5, { fill: color, lw: 2, stroke: color, seed: seed + 9 });
    L(aR, 1); L(gR, 2); L(gL, 3);
    if (o.dress) G.poly(ctx, [[sh[0] - 0.12 * u, sh[1] + 0.05 * u], [sh[0] + 0.12 * u, sh[1] + 0.05 * u], [hip[0] + 0.42 * u, hip[1] + 0.7 * u], [hip[0] - 0.42 * u, hip[1] + 0.7 * u]], { fill: o.dress, lw: 3.5, seed: seed + 30 });
    if (o.robe) G.poly(ctx, [[head[0] - hr * 1.2, head[1] - hr * 0.2], [head[0], head[1] - hr * 1.5], [head[0] + hr * 1.2, head[1] - hr * 0.2], [hip[0] + 0.45 * u, hip[1] + 0.95 * u], [hip[0] - 0.45 * u, hip[1] + 0.95 * u]], { fill: o.robe, lw: 3.5, seed: seed + 31, hatch: { color: 'rgba(0,0,0,0.18)', gap: 9 } });
    else L([hip, neck], 4);
    if (!o.robe) G.ellipse(ctx, head[0], head[1], hr, hr, { fill: color, stroke: color, lw: 2, seed: seed + 5 });
    if (o.crest && !o.robe) {
      // Odysseus: bronze helmet + red horsehair crest
      G.poly(ctx, [[head[0] - hr * 1.05, head[1] + hr * 0.05], [head[0] - hr * 0.8, head[1] - hr * 0.8], [head[0], head[1] - hr * 1.12], [head[0] + hr * 0.8, head[1] - hr * 0.8], [head[0] + hr * 1.05, head[1] + hr * 0.05]], { fill: '#C9A04A', lw: 3, seed: seed + 6, step: 8 });
      G.poly(ctx, [[head[0] - dir * hr * 0.9, head[1] - hr * 0.95], [head[0] - dir * hr * 0.2, head[1] - hr * 1.9], [head[0] + dir * hr * 0.9, head[1] - hr * 1.55], [head[0] + dir * hr * 0.6, head[1] - hr * 0.95]], { fill: RED, lw: 3, seed: seed + 7, step: 8 });
    }
    if (o.helm) G.poly(ctx, [[head[0] - hr * 1.02, head[1] + hr * 0.05], [head[0], head[1] - hr * 1.12], [head[0] + hr * 1.02, head[1] + hr * 0.05]], { fill: o.helm, lw: 3, seed: seed + 6, step: 8 });
    if (o.hold) o.hold(ctx, aL[2], aR[2], { u, dir, hip, neck, head });
    L(aL, 0);
    if (o.shield) G.ellipse(ctx, aL[2][0] + dir * 0.05 * u, aL[2][1], 0.32 * u, 0.36 * u, { fill: o.shield, lw: 3.5, seed: seed + 8, hatch: { color: 'rgba(0,0,0,0.15)', gap: 8 } });
    return { hip, neck, head, hr, handL: aL[2], handR: aR[2], u };
  }
  const hero = (o) => Object.assign({ crest: true, cape: RED }, o);

  // ================= props & sets =================
  function sky(ctx, top, bot, y1 = H) {
    const g = ctx.createLinearGradient(0, 0, 0, y1);
    g.addColorStop(0, top); g.addColorStop(1, bot);
    ctx.fillStyle = g; ctx.fillRect(-200, -200, W + 400, y1 + 200);
  }
  function sea(ctx, t, y0, { color = '#2F6F99', rough = 1, seed = 1 } = {}) {
    ctx.fillStyle = color; ctx.fillRect(-200, y0, W + 400, H - y0 + 200);
    for (let r = 0; r < 4; r++) {
      const yy = y0 + 10 + r * 60 * (1 + r * 0.3), pts = [];
      for (let x = -100; x <= W + 100; x += 30) pts.push([x, yy + Math.sin(x * 0.012 + t * (1.4 + r * 0.3) * rough + r) * 8 * rough * (1 + r * 0.4)]);
      G.line(ctx, pts, { color: 'rgba(255,255,255,0.45)', lw: 3, seed: seed + r, step: 40 });
    }
  }
  function ground(ctx, y0, fill, seed = 3) {
    G.poly(ctx, [[-60, y0], [W + 60, y0 - 8], [W + 60, H + 60], [-60, H + 60]], { fill, lw: 5, seed, hatch: { color: 'rgba(80,50,20,0.14)', gap: 9 } });
  }
  function sun(ctx, x, y, r, col = '#F7C65A') {
    ctx.save(); const g = ctx.createRadialGradient(x, y, 0, x, y, r * 3);
    g.addColorStop(0, 'rgba(255,230,160,0.55)'); g.addColorStop(1, 'rgba(255,230,160,0)');
    ctx.fillStyle = g; ctx.fillRect(x - r * 3, y - r * 3, r * 6, r * 6); ctx.restore();
    G.ellipse(ctx, x, y, r, r, { fill: col, lw: 4, seed: 77 });
  }
  // a Greek ship: hull, eye-less prow, square striped sail
  function ship(ctx, x, y, s, t, o = {}) {
    const rock = o.rock ?? bob(t, 0.035, 0.5, x * 0.01);
    ctx.save(); ctx.translate(x, y); ctx.rotate(rock + (o.tilt || 0)); ctx.scale(s * (o.dir || 1), s);
    const sailC = o.sail || '#F2E6CC';
    G.line(ctx, [[0, 0], [0, -260]], { lw: 8, seed: 5 });
    const billow = o.billow ?? 1;
    G.poly(ctx, [[-110, -240], [110, -240], [110 + 20 * billow, -110], [-110 + 20 * billow, -110]], { fill: sailC, lw: 4, seed: 6, hatch: null });
    for (let k = 0; k < 3; k++) G.line(ctx, [[-108 + 7 * billow * (k / 3), -215 + k * 45], [108 + 14 * billow * (k / 3), -215 + k * 45]], { color: o.stripe || RED, lw: 9, seed: 7 + k });
    if (o.crew) o.crew(ctx);
    G.poly(ctx, [[-230, -40], [210, -40], [270, -110], [255, -40], [180, 40], [-170, 40], [-250, -10], [-290, -70]], { fill: WOOD, lw: 5, seed: 8, hatch: { color: 'rgba(60,30,10,0.25)', gap: 10, angle: 0.1 } });
    for (let k = 0; k < 5; k++) G.ellipse(ctx, -140 + k * 70, -8, 14, 14, { fill: '#D9B35A', lw: 3, seed: 20 + k }); // shields on the rail
    if (o.oars) for (let k = 0; k < 5; k++) { const a = o.oars; G.line(ctx, [[-150 + k * 70, 20], [-150 + k * 70 - 60 * Math.cos(a), 110 + 20 * Math.sin(a)]], { lw: 5, seed: 30 + k }); }
    ctx.restore();
  }
  function troyWall(ctx, x, y, w, h, o = {}) {
    const fill = o.fill || '#D8C3A0';
    G.poly(ctx, [[x, y], [x + w, y], [x + w, y - h], [x, y - h]], { fill, lw: 5, seed: 41, hatch: { color: 'rgba(90,60,30,0.16)', gap: 12 } });
    for (let k = 0; k * 60 < w; k++) G.poly(ctx, [[x + k * 60, y - h], [x + k * 60 + 34, y - h], [x + k * 60 + 34, y - h - 34], [x + k * 60, y - h - 34]], { fill, lw: 4, seed: 42 + k });
    for (let r = 1; r < 5; r++) G.line(ctx, [[x + 8, y - h + r * h / 5], [x + w - 8, y - h + r * h / 5]], { color: 'rgba(90,60,30,0.35)', lw: 2, seed: 50 + r });
    if (o.towers) for (const tx of o.towers) {
      G.poly(ctx, [[tx - 70, y], [tx + 70, y], [tx + 70, y - h - 120], [tx - 70, y - h - 120]], { fill: G.tint(fill, -0.05), lw: 5, seed: 60 + tx });
      G.poly(ctx, [[tx - 85, y - h - 120], [tx, y - h - 210], [tx + 85, y - h - 120]], { fill: '#B5553E', lw: 5, seed: 61 + tx });
    }
    if (o.gate != null) G.poly(ctx, [[o.gate - 80, y], [o.gate - 80, y - 170], [o.gate, y - 220], [o.gate + 80, y - 170], [o.gate + 80, y]], { fill: o.gateFill || '#4A3426', lw: 5, seed: 70 });
  }
  // the wooden horse on a wheeled platform; hatch opens with `open` 0..1
  function horse(ctx, x, y, s, t, open = 0, roll = 0) {
    ctx.save(); ctx.translate(x, y); ctx.scale(s, s);
    G.poly(ctx, [[-230, -60], [230, -60], [230, -20], [-230, -20]], { fill: WOOD_D, lw: 5, seed: 80 });
    for (const wx of [-170, -60, 60, 170]) {
      G.ellipse(ctx, wx, -10, 34, 34, { fill: '#5A3A22', lw: 5, seed: 81 + wx });
      const a = roll + wx;
      G.line(ctx, [[wx - 30 * Math.cos(a), -10 - 30 * Math.sin(a)], [wx + 30 * Math.cos(a), -10 + 30 * Math.sin(a)]], { lw: 4, seed: 82 });
    }
    for (const lx of [-160, -100, 100, 160]) G.poly(ctx, [[lx - 20, -60], [lx + 20, -60], [lx + 16, -230], [lx - 16, -230]], { fill: WOOD, lw: 5, seed: 90 + lx, hatch: { color: 'rgba(60,30,10,0.25)', gap: 10, angle: 1.5 } });
    G.poly(ctx, [[-210, -220], [190, -220], [210, -380], [-200, -380]], { fill: WOOD, lw: 6, seed: 95, hatch: { color: 'rgba(60,30,10,0.25)', gap: 12, angle: 0 } });
    G.poly(ctx, [[130, -360], [210, -380], [290, -600], [220, -620]], { fill: WOOD, lw: 6, seed: 96, hatch: { color: 'rgba(60,30,10,0.25)', gap: 12, angle: 1 } });
    G.poly(ctx, [[200, -640], [300, -620], [380, -560], [370, -520], [280, -540]], { fill: WOOD, lw: 6, seed: 97 });
    G.poly(ctx, [[220, -620], [130, -560], [150, -480], [200, -560]], { fill: WOOD_D, lw: 5, seed: 98 }); // mane
    G.poly(ctx, [[-200, -360], [-280, -300], [-300, -200], [-250, -280]], { fill: WOOD_D, lw: 5, seed: 99 }); // tail
    // trapdoor
    const dx = -60, dw = 120;
    G.poly(ctx, [[dx, -220], [dx + dw, -220], [dx + dw, -300], [dx, -300]], { fill: open > 0 ? '#1A120C' : WOOD_D, lw: 5, seed: 100 });
    if (open > 0) G.poly(ctx, [[dx, -220], [dx + dw, -220], [dx + dw - 10, -220 + 80 * open], [dx - 10, -220 + 80 * open]], { fill: WOOD_D, lw: 5, seed: 101 });
    ctx.restore();
  }
  function note(ctx, x, y, s, seed, alpha) {
    ctx.save(); ctx.globalAlpha *= alpha;
    G.ellipse(ctx, x, y, 14 * s, 10 * s, { fill: INK, lw: 2, seed });
    G.line(ctx, [[x + 12 * s, y], [x + 12 * s, y - 50 * s], [x + 30 * s, y - 38 * s]], { lw: 4 * s, seed: seed + 1 });
    ctx.restore();
  }
  function pig(ctx, x, y, s, t, seed) {
    const hop = Math.abs(Math.sin(t * 6 + seed)) * 10 * s;
    ctx.save(); ctx.translate(x, y - hop); ctx.scale(s, s);
    for (const lx of [-35, -12, 14, 36]) G.line(ctx, [[lx, 20], [lx, 52]], { lw: 7, seed: seed + lx });
    G.ellipse(ctx, 0, 0, 62, 40, { fill: '#F1A7B0', lw: 5, seed });
    G.ellipse(ctx, 62, -10, 30, 26, { fill: '#F1A7B0', lw: 5, seed: seed + 1 });
    G.ellipse(ctx, 88, -6, 10, 12, { fill: '#E58A96', lw: 3, seed: seed + 2 });
    G.poly(ctx, [[48, -32], [56, -56], [70, -34]], { fill: '#E58A96', lw: 3, seed: seed + 3, step: 6 });
    G.line(ctx, [[-60, -8], [-78, -18], [-74, -30], [-64, -24]], { lw: 4, seed: seed + 4, step: 6 });
    ctx.restore();
  }
  function puff(ctx, x, y, r, a, seed) {
    if (a <= 0) return;
    ctx.save(); ctx.globalAlpha *= a;
    for (let k = 0; k < 7; k++) { const an = (k / 7) * TAU + seed; G.ellipse(ctx, x + Math.cos(an) * r * 0.6, y + Math.sin(an) * r * 0.45, r * 0.5, r * 0.45, { fill: '#F4EEF6', lw: 3, seed: seed + k }); }
    ctx.restore();
  }
  function island(ctx, x, y, w, h, fill = '#D9C08A', seed = 1) {
    G.poly(ctx, [[x - w / 2, y], [x - w / 3, y - h * 0.8], [x, y - h], [x + w / 3, y - h * 0.7], [x + w / 2, y]], { fill, lw: 4, seed, step: 30 });
  }
  function palm(ctx, x, y, s, t) {
    const sway = bob(t, 0.05, 0.3);
    G.line(ctx, [[x, y], [x + 20 * s, y - 120 * s], [x + 50 * s, y - 250 * s]], { lw: 12 * s, color: '#7A5532', seed: 140 });
    const top = [x + 50 * s, y - 250 * s];
    for (let k = 0; k < 6; k++) {
      const a = -Math.PI / 2 + (k - 2.5) * 0.55 + sway;
      G.poly(ctx, [top, [top[0] + Math.cos(a - 0.25) * 90 * s, top[1] + Math.sin(a - 0.25) * 70 * s + 20 * s], [top[0] + Math.cos(a) * 150 * s, top[1] + Math.sin(a) * 100 * s + 50 * s], [top[0] + Math.cos(a + 0.2) * 70 * s, top[1] + Math.sin(a + 0.2) * 60 * s + 10 * s]], { fill: '#5E9A4E', lw: 3.5, seed: 141 + k, step: 14 });
    }
  }
  const hitFlash = (t) => { let f = 0; for (const h of S.HITS) if (t >= h) f = Math.max(f, Math.exp(-(t - h) * 9)); return f; };
  const hitShake = (t) => { let f = 0; for (const h of S.HITS) if (t >= h) f = Math.max(f, Math.exp(-(t - h) * 5)); return f; };

  // ================= scenes =================
  const scene = {};
  // 0 — Ithaca: farewell
  scene.ithaca = (ctx, t, s) => {
    sky(ctx, '#9FC9DF', '#F7DDB0', 760);
    sun(ctx, 1500, 260, 70);
    sea(ctx, t, 720, { color: '#3C7FA6', rough: 0.6 });
    // the shore and the house
    G.poly(ctx, [[-60, 700], [900, 690], [1150, 1100], [-60, 1100]], { fill: '#E3CF9F', lw: 5, seed: 10, hatch: { color: 'rgba(120,80,40,0.15)', gap: 9 } });
    G.poly(ctx, [[120, 700], [420, 700], [420, 500], [120, 500]], { fill: '#F2EADB', lw: 5, seed: 11 });
    G.poly(ctx, [[90, 505], [270, 400], [450, 505]], { fill: '#B5553E', lw: 5, seed: 12 });
    for (const cx of [160, 250, 340]) G.line(ctx, [[cx, 700], [cx, 515]], { lw: 6, seed: cx });
    // waiting ship
    ship(ctx, 1450, 780, 0.75, t, { stripe: RED });
    // title card in the first bar
    const tt = t - s.t0;
    if (tt < BAR + 0.2) {
      const a = clamp(tt / 0.5) * (1 - clamp((tt - BAR + 0.15) / 0.3));
      G.text(ctx, 'THE ODYSSEY', W / 2, 250, { size: 140, align: 'center', color: INK, alpha: a });
      G.text(ctx, 'a stickman tale of the long way home', W / 2, 340, { size: 52, fam: 'Patrick Hand', weight: 400, align: 'center', color: INK, alpha: a });
    }
    // Penelope + baby Telemachus at the door; Odysseus waves, then walks to the ship
    const pen = man(ctx, { x: 470, y: 780, s: 1.6, dress: '#4E7FB0', bun: true, seed: 300, armL: 1.3, elbL: 1.4, armR: 0.6, elbR: 1.4, dir: 1 });
    G.ellipse(ctx, pen.handL[0] + 8, pen.handL[1] - 10, 24, 20, { fill: '#F2EADB', lw: 3, seed: 301 }); // baby in a blanket
    G.ellipse(ctx, pen.handL[0] + 26, pen.handL[1] - 30, 13, 13, { fill: INK, lw: 2, seed: 302 });
    const leave = clamp((t - (s.t0 + BAR * 1.1)) / (BAR * 0.85));
    const ox = lerp(700, 1080, ease.inOutQuad(leave));
    const walking = leave > 0 && leave < 1;
    const wave = t < s.t0 + BAR * 1.1 || leave >= 1;
    man(ctx, hero({ x: ox, y: 800, s: 1.6, seed: 310, dir: walking ? 1 : -1, walk: walking ? (t - s.t0) * 9 : null,
      armR: wave ? 2.6 + 0.3 * Math.sin(t * 9) : -0.3, elbR: wave ? 0.4 : 0.3, armL: 0.3, shield: '#D9B35A' }));
  };

  // 1 — the fleet sails for Troy; oars stroke on every beat
  scene.sail = (ctx, t, s) => {
    sky(ctx, '#A7D3E3', '#EEF2E2', 700);
    // Troy on the horizon, growing
    const g = tw(t, s.t0, s.t1, 0.5, 0.75, ease.linear);
    ctx.save(); ctx.translate(1700, 640); ctx.scale(g, g); troyWall(ctx, -300, 0, 600, 120, { towers: [-200, 150], fill: '#C9B48F' }); ctx.restore();
    sea(ctx, t, 640, { color: '#2F6F99' });
    const drift = (t - s.t0) * 60;
    const oar = clock.phase(t) * Math.PI;
    const fleet = [[-60, 760, 0.55], [330, 700, 0.4], [560, 900, 0.75], [880, 760, 0.5], [1150, 690, 0.35]];
    fleet.forEach(([x, y, sc], i) => ship(ctx, x + drift, y, sc, t + i, { oars: Math.sin(oar) * 1.2, billow: 1, stripe: i === 2 ? RED : '#3D5A80',
      crew: i === 2 ? (c) => man(c, hero({ x: 30, y: -40, s: 1.6, seed: 320, dir: 1, armR: 1.6, elbR: 0.1, armL: 0.2 })) : null }));
  };

  // 2 — ten years of siege; swords clash on beats 2 and 4
  scene.siege = (ctx, t, s) => {
    sky(ctx, '#EBCB93', '#D99F68', 900);
    troyWall(ctx, 1150, 860, 800, 380, { towers: [1300, 1800], gate: 1550 });
    ground(ctx, 860, '#C9A46A');
    // year counter (top right)
    const year = 1 + Math.min(9, Math.floor(clamp((t - s.t0) / (s.t1 - s.t0 - 0.4)) * 10));
    G.text(ctx, 'YEAR ' + year, 1780, 170, { size: 72, align: 'right', color: '#7A2E20' });
    // Trojans on the wall
    for (let k = 0; k < 4; k++) man(ctx, { x: 1240 + k * 150, y: 480, s: 0.85, seed: 400 + k * 10, dir: -1, helm: '#7A6A9A', armL: 2.2 + Math.sin(t * 5 + k) * 0.3, elbL: 0.3, armR: 0.4 });
    // Greeks charging and clashing
    const last = [...S.clashes].reverse().find((c) => c <= t);
    const since = last != null ? t - last : 9;
    const lunge = Math.exp(-since * 7);
    for (let k = 0; k < 3; k++) {
      const bx = 380 + k * 200 + lunge * 40;
      const o = { x: bx, y: 880 + k * 40, s: 1.2, seed: 420 + k * 10, dir: 1, lean: 0.15 + lunge * 0.2, armR: 1.6 + lunge * 0.4, elbR: -0.2, armL: 0.9, elbL: 0.6, shield: '#D9B35A', legL: 0.4, legR: -0.3,
        hold: (c, hl, hr2) => G.line(c, [[hr2[0] - 50, hr2[1] + 25], [hr2[0] + 120, hr2[1] - 70]], { lw: 5, seed: 430 + k }) };
      if (k === 1) man(ctx, hero(o)); else man(ctx, Object.assign(o, { helm: '#C9A04A' }));
      // Trojan defenders at the gate
      man(ctx, { x: 980 + k * 140 - lunge * 30, y: 880 + k * 40, s: 1.2, seed: 450 + k * 10, dir: -1, helm: '#7A6A9A', armR: 1.5, elbR: 0, armL: 0.9, elbL: 0.6, shield: '#8C7AB0', lean: -0.05,
        hold: (c, hl, hr2) => G.line(c, [[hr2[0] + 50, hr2[1] + 25], [hr2[0] - 120, hr2[1] - 70]], { lw: 5, seed: 460 + k }) });
    }
    if (since < 0.3) G.rays(ctx, 800, 760, { n: 10, r0: 20, r1: 20 + 90 * (1 - since / 0.3), color: '#F2B84B', lw: 6, alpha: 1 - since / 0.3 });
  };

  // 3 — the wooden horse rolls in at night; Greeks burst out on the hit
  scene.horse = (ctx, t, s) => {
    sky(ctx, '#1E2547', '#3B3F6E', 900);
    for (let k = 0; k < 40; k++) G.ellipse(ctx, U.hash(k, 1) * W, U.hash(k, 2) * 500, 3, 3, { fill: '#F6EBD6', lw: 0, seed: k });
    G.ellipse(ctx, 300, 180, 60, 60, { fill: '#F2E6C0', lw: 4, seed: 500 });
    troyWall(ctx, -60, 880, 2040, 300, { fill: '#8E7E6A', towers: [150, 1800] });
    ground(ctx, 880, '#6B5A48');
    const roll = clamp((t - s.t0) / (BAR * 1.4));
    const hx = lerp(-300, 860, ease.outCubic(roll));
    const open = clamp((t - ev.horsePop) / 0.12);
    horse(ctx, hx, 880, 0.9, t, open, -hx * 0.03);
    // sleeping Trojans
    if (t < ev.horsePop) for (let k = 0; k < 2; k++) man(ctx, { x: 1450 + k * 200, y: 900, s: 1, sit: true, seed: 520 + k * 10, dir: -1, helm: '#7A6A9A', lean: -0.3, armL: 1.0, armR: 0.9 });
    // Greeks pop out of the hatch and land around the horse
    if (t >= ev.horsePop) {
      const dt = t - ev.horsePop;
      const outs = [[-250, 1.0], [180, 0.9], [420, 1.1], [620, 1.0]];
      outs.forEach(([dx, sp], k) => {
        const u = clamp(dt / (0.55 * sp));
        const x0 = hx + 0, y0 = 880 - 230;
        const x = lerp(x0, hx + dx, u), y = lerp(y0, 900, u) - Math.sin(Math.PI * u) * 260;
        const o = { x, y, s: 1.15, seed: 530 + k * 10, dir: dx > 0 ? 1 : -1, armR: 2.6, armL: 2.4, elbR: 0.2, elbL: 0.2, legL: u < 1 ? 0.6 : 0.2, legR: u < 1 ? -0.5 : -0.2 };
        if (k === 0) man(ctx, hero(o)); else man(ctx, Object.assign(o, { helm: '#C9A04A' }));
      });
      // the Trojans wake and flee
      for (let k = 0; k < 2; k++) man(ctx, { x: 1450 + k * 200 + dt * 300, y: 900, s: 1, seed: 520 + k * 10, dir: 1, walk: t * 14, helm: '#7A6A9A', armL: 2.6, armR: 2.8, lean: 0.25 });
    }
  };

  // 4 — the Cyclops' cave: heavy steps, then the stake strikes the eye
  scene.cyclops = (ctx, t, s) => {
    sky(ctx, '#2B2522', '#4A3A30', H);
    G.poly(ctx, [[-60, 120], [400, 30], [1000, 60], [1600, 20], [1980, 140], [1980, -60], [-60, -60]], { fill: '#1C1714', lw: 5, seed: 600 });
    // fire glow
    const fl = 0.8 + 0.2 * U.noise1(t * 8, 3);
    ctx.save(); const gg = ctx.createRadialGradient(560, 900, 0, 560, 900, 700 * fl); gg.addColorStop(0, 'rgba(255,160,70,0.45)'); gg.addColorStop(1, 'rgba(255,160,70,0)'); ctx.fillStyle = gg; ctx.fillRect(0, 0, W, H); ctx.restore();
    ground(ctx, 900, '#5A4636', 601);
    // the giant: walks in on the beat in bar 8, stands in bar 9
    const walkU = clamp((t - s.t0) / BAR);
    const gx = lerp(1900, 1350, walkU);
    const struck = t >= ev.stake;
    const reel = struck ? ease.outCubic(clamp((t - ev.stake) / 0.5)) : 0;
    const stomp = t < s.t0 + BAR ? clock.phase(t) : 1;
    const g = man(ctx, { x: gx + reel * 80, y: 920, s: 4.6, color: '#3F5A4A', seed: 610, dir: -1, walk: t < s.t0 + BAR ? clock.beatPos(t) * Math.PI : null,
      lean: -0.05 - reel * 0.25, armL: struck ? 2.7 : 0.4 + 0.1 * Math.sin(stomp * Math.PI), armR: struck ? 2.9 : -0.2, elbL: struck ? 0.6 : 0.2, elbR: struck ? 0.6 : 0.2 });
    // the one eye
    const ex = g.head[0] - g.hr * 0.35, ey = g.head[1];
    if (!struck) {
      G.ellipse(ctx, ex, ey, g.hr * 0.42, g.hr * 0.42, { fill: '#F6EBD6', lw: 4, seed: 620 });
      G.ellipse(ctx, ex - g.hr * 0.1, ey, g.hr * 0.17, g.hr * 0.17, { fill: '#1A1410', lw: 2, seed: 621 });
    } else {
      G.line(ctx, [[ex - 30, ey - 30], [ex + 30, ey + 30]], { lw: 9, color: '#F2B84B', seed: 622 });
      G.line(ctx, [[ex + 30, ey - 30], [ex - 30, ey + 30]], { lw: 9, color: '#F2B84B', seed: 623 });
      const a = 1 - clamp((t - ev.stake) / 0.6);
      if (a > 0) G.rays(ctx, ex, ey, { n: 14, r0: 50, r1: 50 + 200 * (1 - a), color: '#F2B84B', lw: 8, alpha: a });
    }
    // Odysseus + crew carry the burning stake: run-up from the last beat of bar 8, hit on the downbeat of bar 9
    const run = ease.inQuad(clamp((t - (ev.stake - BEAT * 1.6)) / (BEAT * 1.6)));
    const tip = [lerp(520, ex, run), lerp(800, ey, run)];
    const back = [tip[0] - 620, tip[1] + 240 * (1 - run * 0.4) + 60];
    if (struck) { tip[0] = ex - 10 * reel; tip[1] = ey; back[0] = ex - 620; back[1] = ey + 300; }
    const along = (f) => [lerp(back[0], tip[0], f), lerp(back[1], tip[1], f)];
    [0.18, 0.42, 0.66].forEach((f, k) => {
      const p = along(f);
      const o = { x: p[0] - 10, y: 920, s: 1.2, seed: 640 + k * 10, dir: 1, walk: run > 0 && !struck ? t * 16 + k : null, lean: 0.25, armL: 1.8, armR: 1.6, elbL: 0.2, elbR: 0.3 };
      if (k === 2) man(ctx, hero(o)); else man(ctx, Object.assign(o, { helm: '#C9A04A' }));
    });
    G.line(ctx, [back, tip], { lw: 16, color: '#7A5532', seed: 650 });
    for (let k = 0; k < 3; k++) G.ellipse(ctx, tip[0] - 6 + k * 8, tip[1] - 12 - k * 10 - 6 * Math.sin(t * 20 + k), 12 - k * 3, 16 - k * 3, { fill: k ? '#F2B84B' : '#E0703E', lw: 2, seed: 660 + k });
  };

  // 5 — the bag of winds: Ithaca in sight, then the storm blows them back
  scene.winds = (ctx, t, s) => {
    const storm = clamp((t - ev.bagOpen) / 0.6);
    sky(ctx, storm ? '#3E4A5C' : '#A7D3E3', storm ? '#6C7A8A' : '#F2E9D2', 700);
    const back = t >= ev.bagOpen ? ease.outCubic(clamp((t - ev.bagOpen) / (BAR * 0.9))) : 0;
    ctx.save(); const isc = lerp(1, 0.25, back); ctx.translate(1600 + back * 300, 690); ctx.scale(isc, isc);
    island(ctx, 0, 0, 420, 130, '#C9B47A', 700);
    G.poly(ctx, [[-60, -110], [40, -110], [40, -170], [-60, -170]], { fill: '#F2EADB', lw: 3, seed: 701 }); ctx.restore();
    sea(ctx, t, 680, { color: storm ? '#24506E' : '#2F6F99', rough: 1 + storm * 2.5 });
    const sx = 760 - back * 520;
    const opened = t >= ev.bagOpen;
    ship(ctx, sx, 860, 0.85, t, { rock: opened ? 0.1 * Math.sin(t * 7) : bob(t, 0.03, 0.5), tilt: opened ? -0.15 : 0, billow: opened ? -1.5 : 1, stripe: RED,
      crew: (c) => {
        // the bag sits on deck; two crewmen sneak up and untie it
        const sneak = clamp((t - s.t0) / BAR);
        c.save(); c.translate(150, -50);
        if (!opened) G.poly(c, [[-40, 0], [40, 0], [30, -70], [10, -90], [-10, -90], [-30, -70]], { fill: '#B98A55', lw: 4, seed: 710 });
        else G.poly(c, [[-40, 0], [40, 0], [50, -30], [-50, -30]], { fill: '#B98A55', lw: 4, seed: 711 });
        c.restore();
        man(c, { x: lerp(-40, 70, sneak), y: -40, s: 1.4, seed: 720, dir: 1, lean: 0.35, armL: 1.4, armR: 1.2, elbL: 0.4, helm: '#C9A04A', walk: sneak < 1 ? t * 7 : null });
        man(c, { x: lerp(-120, -10, sneak), y: -40, s: 1.4, seed: 730, dir: 1, lean: 0.3, armL: 1.2, armR: 1.0, helm: '#C9A04A', walk: sneak < 1 ? t * 7 + 1 : null });
        man(c, hero({ x: -220, y: -40, s: 1.4, seed: 740, dir: 1, sit: !opened, lean: opened ? -0.2 : -0.4, armL: opened ? 2.8 : 0.8, armR: opened ? 2.6 : 0.5 }));
      } });
    if (opened) {
      // gusts: swirls racing left
      const dt = t - ev.bagOpen;
      for (let k = 0; k < 9; k++) {
        const x = (1300 - ((dt * 900 + k * 260) % 1700));
        const y = 200 + U.hash(k, 9) * 600;
        const pts = []; for (let a = 0; a < 5; a += 0.3) pts.push([x - a * 40, y + Math.sin(a * 2 + k) * 30 - a * 4]);
        G.line(ctx, pts, { color: 'rgba(240,245,255,0.75)', lw: 5, seed: 750 + k });
      }
      for (let k = 0; k < 60; k++) { const rx = (U.hash(k, 3) * W * 1.2 + dt * -900) % (W * 1.2); const ry = (U.hash(k, 4) * H + dt * 1400) % H; G.line(ctx, [[rx, ry], [rx - 18, ry + 40]], { color: 'rgba(210,225,245,0.6)', lw: 2.5, seed: k, amp: 0 }); }
    }
  };

  // 6 — Circe's hall: sparkles from her wand, then POOF: pigs
  scene.circe = (ctx, t, s) => {
    sky(ctx, '#4E3762', '#7E5A86', H);
    for (const cx of [260, 760, 1260, 1760]) { G.poly(ctx, [[cx - 40, 900], [cx + 40, 900], [cx + 34, 120], [cx - 34, 120]], { fill: '#9A7FA8', lw: 4, seed: 800 + cx, hatch: { color: 'rgba(0,0,0,0.1)', gap: 14, angle: 1.57 } }); }
    ground(ctx, 900, '#3A2A48', 801);
    const cast = clamp((t - T(12, 1)) / (BEAT * 2.4));
    const c = man(ctx, { x: 1550, y: 920, s: 1.7, dress: '#7A3FA0', bun: true, seed: 810, dir: -1, armR: lerp(0.6, 2.0, ease.outCubic(cast)), elbR: 0.1, armL: 0.4,
      hold: (cc, hl, hr2) => { G.line(cc, [hr2, [hr2[0] - 90, hr2[1] - 40]], { lw: 6, color: '#D9B35A', seed: 811 }); G.star(cc, hr2[0] - 95, hr2[1] - 42, 16 + 6 * Math.sin(t * 12), { fill: '#F2E28A', rot: t }); } });
    // sparkles travel from the wand to the crew in the beat before the hit
    if (t >= T(12, 1) && t < ev.poof) for (let k = 0; k < 12; k++) {
      const u = ((t - T(12, 1)) * 0.9 + k / 12) % 1;
      const x = lerp(1420, 650, u), y = lerp(680, 780, u) + Math.sin(u * 12 + k) * 60;
      G.star(ctx, x, y, 10 + 4 * Math.sin(t * 10 + k), { fill: '#F2E28A', rot: t * 3 + k });
    }
    const pigged = t >= ev.poof;
    const crewX = [560, 760, 960];
    crewX.forEach((x, k) => {
      if (!pigged) man(ctx, { x, y: 920, s: 1.4, seed: 820 + k * 10, dir: 1, helm: '#C9A04A', armL: 0.3 + 0.2 * Math.sin(t * 4 + k), armR: -0.2, legL: 0.1, legR: -0.1 });
      else pig(ctx, x + Math.sin((t - ev.poof) * 3 + k) * 20, 880, 1.0, t, 830 + k * 7);
    });
    if (pigged) { const a = 1 - clamp((t - ev.poof) / 0.9); crewX.forEach((x, k) => puff(ctx, x, 800, 90 + (1 - a) * 80, a, 840 + k * 5)); }
    // Odysseus, safe thanks to the herb moly, stands his ground
    man(ctx, hero({ x: 260, y: 920, s: 1.5, seed: 850, dir: 1, armR: pigged ? 1.4 : 0.6, elbR: 0.1, armL: pigged ? 0.4 : 0.2, shield: '#D9B35A',
      hold: (cc, hl, hr2) => G.line(cc, [[hr2[0] - 20, hr2[1] + 10], [hr2[0] + 110, hr2[1] - 30]], { lw: 6, color: '#B8B8C0', seed: 851 }) }));
  };

  // 7 — the Sirens sing; every sung note floats up as a music note; Odysseus strains at the ropes
  scene.sirens = (ctx, t, s) => {
    sky(ctx, '#6FA7A8', '#F2C9A0', 720);
    sun(ctx, 300, 560, 90, '#F5A65A');
    sea(ctx, t, 700, { color: '#2E6E78', rough: 0.7 });
    // the rocks and the singers
    G.poly(ctx, [[1250, 760], [1400, 520], [1560, 480], [1720, 560], [1900, 760]], { fill: '#6F6A64', lw: 5, seed: 900, hatch: { color: 'rgba(0,0,0,0.18)', gap: 10 } });
    [[1420, 530], [1580, 490], [1740, 570]].forEach(([x, y], k) => {
      const sw = Math.sin(t * 3 + k);
      G.poly(ctx, [[x, y - 70], [x - 80, y - 110 + sw * 15], [x - 30, y - 60]], { fill: '#E8D7B0', lw: 3, seed: 910 + k });
      G.poly(ctx, [[x, y - 70], [x + 80, y - 110 - sw * 15], [x + 30, y - 60]], { fill: '#E8D7B0', lw: 3, seed: 920 + k });
      man(ctx, { x, y, s: 0.9, seed: 930 + k * 10, dir: -1, dress: '#E7A9B9', bun: true, armL: 2.2 + 0.2 * sw, armR: 1.6 - 0.2 * sw, elbL: 0.4 });
    });
    for (const n of S.melody) {
      if (n.scene !== 'sirens' || n.t > t) continue;
      const a = t - n.t; if (a > 1.8) continue;
      const k = Math.round(n.t * 7) % 3;
      note(ctx, 1450 + k * 150 - a * 260, 420 - a * 120 - (n.midi - 70) * 6, 1.1, 960 + Math.round(n.t * 10), 1 - a / 1.8);
    }
    // the ship drifts past; Odysseus tied to the mast, pulling toward the song
    const sx = tw(t, s.t0, s.t1, 450, 820, ease.linear);
    ship(ctx, sx, 870, 0.95, t, { stripe: RED, billow: 1, crew: (c) => {
      const pull = 0.5 + 0.5 * Math.sin(t * 6);
      man(c, hero({ x: 25, y: -40, s: 1.5, seed: 970, dir: 1, lean: 0.12 + 0.08 * pull, armL: 1.6 + 0.4 * pull, armR: 1.9 + 0.3 * pull, elbL: 0.1, elbR: 0 }));
      for (let r = 0; r < 3; r++) G.line(c, [[-10, -110 - r * 22], [55 + 8 * pull, -105 - r * 22]], { lw: 4, color: '#C9A87A', seed: 975 + r });
      man(c, { x: -170, y: -40, s: 1.3, seed: 980, dir: 1, helm: '#C9A04A', armL: 1.0, armR: 1.0, elbL: 0.5, elbR: 0.5, lean: 0.1 });
      man(c, { x: 170, y: -40, s: 1.3, seed: 985, dir: -1, helm: '#C9A04A', armL: 1.0, armR: 1.0, elbL: 0.5, elbR: 0.5, lean: 0.1 });
    } });
  };

  // 8 — Scylla's snapping heads on one side, Charybdis' whirlpool on the other
  scene.scylla = (ctx, t, s) => {
    sky(ctx, '#55606E', '#8C98A2', 700);
    sea(ctx, t, 690, { color: '#2B4E66', rough: 1.6 });
    // Charybdis
    ctx.save(); ctx.translate(1450, 820); ctx.scale(1, 0.35);
    for (let r = 0; r < 6; r++) { const pts = []; for (let a = 0; a < TAU * 1.2; a += 0.2) { const R = 60 + r * 55 + a * 12; pts.push([Math.cos(a + t * 3 + r) * R, Math.sin(a + t * 3 + r) * R]); } G.line(ctx, pts, { color: r % 2 ? '#9CC7DB' : '#E8F2F6', lw: 6, seed: 1000 + r }); }
    ctx.restore();
    // Scylla's cliff + six necks
    G.poly(ctx, [[-60, 820], [-60, 120], [180, 160], [330, 400], [380, 820]], { fill: '#5E5A55', lw: 5, seed: 1010, hatch: { color: 'rgba(0,0,0,0.2)', gap: 10 } });
    const lastSnap = [...S.snaps].reverse().find((x) => x <= t);
    const snap = lastSnap != null ? Math.exp(-(t - lastSnap) * 8) : 0;
    const grab = clamp((t - T(17, 2)) / (BEAT * 1.5));
    for (let k = 0; k < 6; k++) {
      const base = [300, 260 + k * 70];
      const reach = 0.5 + 0.5 * Math.sin(t * 2 + k * 1.3) + (k === 2 ? 0.6 * grab : 0);
      const tip = [base[0] + 200 + reach * 220 + (k % 2) * 60, base[1] + Math.sin(t * 3 + k) * 40 + (k === 2 ? 220 * grab : 0)];
      const mid = [lerp(base[0], tip[0], 0.5), lerp(base[1], tip[1], 0.5) - 90];
      G.limb(ctx, [base, mid, tip], { color: '#6E8F6A', lw: 26, seed: 1020 + k });
      const jaw = 0.15 + 0.45 * ((k + Math.round((lastSnap || 0) / BEAT)) % 2 ? snap : 0.2);
      G.ellipse(ctx, tip[0] - 10, tip[1], 34, 26, { fill: '#6E8F6A', lw: 4, seed: 1035 + k });
      G.poly(ctx, [[tip[0] - 20, tip[1] - 22], [tip[0] + 70, tip[1] - 14 - 40 * jaw], [tip[0] + 10, tip[1]]], { fill: '#6E8F6A', lw: 4, seed: 1030 + k });
      G.poly(ctx, [[tip[0] - 20, tip[1] + 18], [tip[0] + 70, tip[1] + 10 + 40 * jaw], [tip[0] + 10, tip[1]]], { fill: '#5C7A58', lw: 4, seed: 1040 + k });
    }
    // the ship threads the gap
    const sx = tw(t, s.t0, s.t1, 650, 1000, ease.linear);
    const grabbed = grab >= 1;
    ship(ctx, sx, 880, 0.85, t, { rock: 0.09 * Math.sin(t * 5), stripe: RED, crew: (c) => {
      man(c, hero({ x: 120, y: -40, s: 1.5, seed: 1050, dir: -1, armR: 1.7, elbR: 0, armL: 0.8, shield: '#D9B35A',
        hold: (cc, hl, hr2) => G.line(cc, [[hr2[0] + 30, hr2[1] + 20], [hr2[0] - 110, hr2[1] - 60]], { lw: 6, color: '#B8B8C0', seed: 1051 }) }));
      if (!grabbed) man(c, { x: -150, y: -40, s: 1.3, seed: 1060, dir: 1, helm: '#C9A04A', armL: 2.6 * grab, armR: 2.4 * grab, jump: grab * 60 });
      man(c, { x: -40, y: -40, s: 1.3, seed: 1070, dir: 1, helm: '#C9A04A', armL: 2.6, armR: 2.3, lean: -0.15 });
    } });
  };

  // 9 — seven years on Calypso's island: the days fly by, then a raft
  scene.calypso = (ctx, t, s) => {
    const days = (t - s.t0) / (s.t1 - s.t0 - BAR * 0.5) * 7;
    const ph = days % 1; const night = 0.5 - 0.5 * Math.cos(ph * TAU);
    const d = clamp(days / 7);
    const mix = (a, b, k) => { const pa = parseInt(a.slice(1), 16), pb = parseInt(b.slice(1), 16); const c = (sh) => Math.round(lerp((pa >> sh) & 255, (pb >> sh) & 255, k)); return `rgb(${c(16)},${c(8)},${c(0)})`; };
    const k = days < 7 ? night : 0;
    sky(ctx, mix('#8FC8E0', '#141A3A', k), mix('#F7E3B6', '#3A3266', k), 740);
    if (days < 7) { const a = ph * Math.PI; sun(ctx, 1700 - ph * 1500, 700 - Math.sin(a) * 520, 60, '#F7C65A'); }
    else sun(ctx, 1500, 380, 70);
    sea(ctx, t, 740, { color: mix('#2F7F99', '#14284A', k), rough: 0.5 });
    island(ctx, 600, 860, 1300, 230, '#E3CF9F', 1100);
    palm(ctx, 300, 760, 1.3, t);
    // tally marks counting the years (top right)
    for (let i = 0; i < Math.min(7, Math.floor(days)); i++) G.line(ctx, [[1540 + i * 34, 150], [1540 + i * 34, 220]], { lw: 7, color: k > 0.5 ? '#F6EBD6' : INK, seed: 1110 + i });
    if (days >= 5) G.line(ctx, [[1525, 205], [1700, 160]], { lw: 7, color: k > 0.5 ? '#F6EBD6' : INK, seed: 1120 });
    // Calypso, and Odysseus gazing toward home
    man(ctx, { x: 520, y: 760, s: 1.4, dress: '#3E9A7A', bun: true, seed: 1130, dir: 1, armL: 0.9, elbL: 0.8, armR: 0.3 });
    const leave = clamp((t - (s.t1 - BAR * 0.75)) / (BAR * 0.7));
    if (leave <= 0) man(ctx, hero({ x: 880, y: 770, s: 1.4, seed: 1140, dir: 1, sit: true, lean: 0.25, armL: 1.2, armR: 1.0, elbL: 1.2, elbR: 1.0 }));
    // the raft
    const rx = 1180 + ease.inQuad(leave) * 600;
    G.poly(ctx, [[rx - 120, 790], [rx + 120, 790], [rx + 110, 815], [rx - 110, 815]], { fill: WOOD, lw: 4, seed: 1150 });
    G.line(ctx, [[rx, 790], [rx, 620]], { lw: 6, seed: 1151 });
    G.poly(ctx, [[rx, 630], [rx + 90, 700], [rx, 760]], { fill: '#F2E6CC', lw: 4, seed: 1152 });
    if (leave > 0) man(ctx, hero({ x: rx - 60, y: 790, s: 1.1, seed: 1160, dir: 1, armR: 2.6 + 0.3 * Math.sin(t * 9), elbR: 0.3 }));
  };

  // 10 — home in disguise: the beggar strings the bow and shoots through twelve axe heads
  scene.bow = (ctx, t, s) => {
    sky(ctx, '#6E4A33', '#8F6243', H);
    for (const cx of [200, 700, 1200, 1700]) G.poly(ctx, [[cx - 36, 880], [cx + 36, 880], [cx + 30, 80], [cx - 30, 80]], { fill: '#B08060', lw: 4, seed: 1200 + cx });
    ground(ctx, 880, '#5A3E2A', 1201);
    // the twelve axes, rings in a line
    const lineY = 640;
    for (let k = 0; k < 12; k++) {
      const x = 620 + k * 82;
      G.line(ctx, [[x, 880], [x, lineY + 30]], { lw: 7, color: '#7A5532', seed: 1210 + k });
      G.ellipse(ctx, x, lineY, 22, 30, { fill: '#B8B8C0', lw: 4, seed: 1230 + k });
      G.ellipse(ctx, x, lineY, 9, 13, { fill: '#5A3E2A', lw: 2, seed: 1250 + k });
    }
    G.poly(ctx, [[1640, 880], [1690, 880], [1690, 520], [1640, 520]], { fill: '#7A5532', lw: 5, seed: 1270 }); // the target post
    // suitors watching, shocked on the hit
    const hit = t >= ev.arrowHit;
    for (let k = 0; k < 3; k++) man(ctx, { x: 1300 + k * 160, y: 1000, s: 1.1, seed: 1280 + k * 10, dir: -1, robe: null, cape: '#8C5AA0', armL: hit ? 2.8 : 0.3, armR: hit ? 2.5 : 0.6, elbR: hit ? 0.2 : 0.8, lean: hit ? -0.25 : 0 });
    // the archer: hooded beggar until the hit, then the crest is revealed
    const draw = clamp((t - (s.t0 + BEAT)) / (ev.arrowLoose - s.t0 - BEAT));
    const loosed = t >= ev.arrowLoose;
    const pull = loosed ? 0 : ease.outCubic(draw);
    const bx = 380, by = 880;
    const disguise = !hit;
    const o = { x: bx, y: by, s: 1.6, seed: 1300, dir: 1, armL: 1.57, elbL: 0, armR: 1.57, elbR: -1.2 * pull, legL: 0.35, legR: -0.25,
      robe: disguise ? '#8A7A62' : null, crest: !disguise, cape: !disguise ? RED : null,
      hold: (cc, hl) => {
        const bend = 40 + 30 * pull;
        G.line(cc, [[hl[0] - 10, hl[1] - 110], [hl[0] + bend * 0.3, hl[1] - 50], [hl[0] + bend * 0.4, hl[1]], [hl[0] + bend * 0.3, hl[1] + 50], [hl[0] - 10, hl[1] + 110]], { lw: 7, color: '#6E4527', seed: 1310 });
        const nock = [hl[0] - 10 - 110 * pull, hl[1]];
        G.line(cc, [[hl[0] - 10, hl[1] - 110], nock, [hl[0] - 10, hl[1] + 110]], { lw: 2.5, color: '#E8DCC0', seed: 1311, amp: 0.3 });
        if (!loosed && draw > 0) G.line(cc, [nock, [nock[0] + 190, hl[1]]], { lw: 5, seed: 1312 });
      } };
    const a = man(ctx, o);
    if (hit) puff(ctx, a.head[0] - 40, a.head[1] - 20, 70, 1 - clamp((t - ev.arrowHit) / 0.6), 1320);
    // the arrow in flight, then stuck in the post
    if (loosed) {
      const fu = clamp((t - ev.arrowLoose) / (ev.arrowHit - ev.arrowLoose));
      const ax = hit ? 1645 : lerp(560, 1645, fu);
      G.line(ctx, [[ax - 170, lineY], [ax, lineY]], { lw: 5, seed: 1330 });
      G.poly(ctx, [[ax, lineY - 10], [ax + 22, lineY], [ax, lineY + 10]], { fill: '#B8B8C0', lw: 3, seed: 1331, step: 6 });
      G.poly(ctx, [[ax - 170, lineY], [ax - 190, lineY - 16], [ax - 150, lineY - 4]], { fill: RED, lw: 2, seed: 1332, step: 6 });
      if (!hit) for (let k = 0; k < 5; k++) G.line(ctx, [[ax - 200 - k * 60, lineY - 6 + k * 3], [ax - 240 - k * 60, lineY - 6 + k * 3]], { lw: 3, color: 'rgba(255,240,200,0.6)', seed: 1340 + k });
      if (hit) { const ra = 1 - clamp((t - ev.arrowHit) / 0.5); if (ra > 0) G.rays(ctx, 1665, lineY, { n: 12, r0: 30, r1: 30 + 120 * (1 - ra), color: '#F2B84B', lw: 7, alpha: ra }); }
    }
  };

  // 11 — the reunion
  scene.home = (ctx, t, s) => {
    sky(ctx, '#F2A65A', '#F8E2AE', 760);
    sun(ctx, W / 2, 640, 120, '#F7B85A');
    sea(ctx, t, 740, { color: '#C77B5A', rough: 0.4 });
    G.poly(ctx, [[-60, 820], [W + 60, 810], [W + 60, H + 60], [-60, H + 60]], { fill: '#D9B97A', lw: 5, seed: 1400 });
    // an olive tree
    G.line(ctx, [[1650, 830], [1630, 650], [1670, 520]], { lw: 18, color: '#7A5532', seed: 1401 });
    for (let k = 0; k < 5; k++) G.ellipse(ctx, 1600 + (k % 3) * 60, 470 + Math.floor(k / 3) * 70, 90, 60, { fill: '#7E9A5A', lw: 4, seed: 1410 + k });
    const meet = clamp((t - s.t0) / (ev.embrace - s.t0));
    const e = ease.inOutQuad(meet);
    const done = t >= ev.embrace;
    const px = lerp(1350, W / 2 + 55, e), ox = lerp(450, W / 2 - 55, e);
    const walking = !done;
    man(ctx, { x: px, y: 900, s: 1.7, dress: '#4E7FB0', bun: true, seed: 1420, dir: -1, walk: walking ? t * 8 : null, armL: done ? 1.9 : 0.4, elbL: done ? 1.1 : 0.2, armR: done ? 1.6 : -0.3, elbR: done ? 1.2 : 0.2 });
    man(ctx, hero({ x: ox, y: 900, s: 1.7, seed: 1430, dir: 1, walk: walking ? t * 8 + 1 : null, armL: done ? 1.9 : 0.4, elbL: done ? 1.1 : 0.2, armR: done ? 1.6 : -0.3, elbR: done ? 1.2 : 0.2 }));
    // grown-up Telemachus and old dog Argus watch
    man(ctx, { x: 300, y: 920, s: 1.4, seed: 1440, dir: 1, armR: 2.5 + 0.3 * Math.sin(t * 7), elbR: 0.3, helm: '#C9A04A' });
    if (done) {
      const u = ease.outBack(clamp((t - ev.embrace) / 0.5), 2.5);
      G.heart(ctx, W / 2, 560 - (t - ev.embrace) * 30, 4.5 * u);
    }
  };

  // end card
  function endCard(ctx, t) {
    const u = t - ev.end;
    sky(ctx, '#2A2350', '#E8885A', H);
    sun(ctx, W / 2, 760, 140, '#F7B85A');
    sea(ctx, t, 760, { color: '#3A3A6A', rough: 0.4 });
    ship(ctx, W / 2 + 420, 800, 0.4, t, { stripe: RED });
    const a = clamp(u / 0.6);
    G.text(ctx, 'THE ODYSSEY', W / 2, 330, { size: 150, align: 'center', color: '#F6EBD6', alpha: a });
    const b = clamp((u - 0.8) / 0.6);
    G.text(ctx, 'Twenty years. One way home.', W / 2, 430, { size: 60, fam: 'Patrick Hand', weight: 400, align: 'center', color: '#F6EBD6', alpha: b });
  }

  // ================= assembly =================
  const transIn = { ithaca: 'cut', sail: 'push', siege: 'paper', horse: 'dip', cyclops: 'irisIn', winds: 'wipe', circe: 'paper', sirens: 'push', scylla: 'whip', calypso: 'dip', bow: 'irisIn', home: 'paper' };
  const shots = S.SCENES.map((sc) => ({ at: sc.t0, draw: scene[sc.k], in: transIn[sc.k], cam: Shots.push(1, 1.04) }));
  shots[0].at = 0;
  shots.push({ at: ev.end, draw: endCard, in: 'dip', cam: Shots.push(1, 1.05) });
  const film = Shots.film(shots, { end: S.DURATION });

  Studio.film({
    draw(ctx, t) {
      const sh = 16 * hitShake(t);
      ctx.save();
      ctx.translate(U.noise1(t * 30, 1) * sh, U.noise1(t * 30, 2) * sh);
      film(ctx, t);
      ctx.restore();
      const f = 0.75 * hitFlash(t);
      if (f > 0.01) { ctx.fillStyle = `rgba(255,248,230,${f})`; ctx.fillRect(0, 0, W, H); }
      for (const c of S.captions) G.caption(ctx, Object.assign({ x: G.SAFE.x + 10, y: G.SAFE.y + 6, rot: -0.02, size: 46 }, c), t);
    },
    post: { paper: 0.45, vignette: 0.3, grain: 0.05 },
  });
})();
