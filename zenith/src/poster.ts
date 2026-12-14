import type { Ctx, Env } from "./core";
import type { Film } from "./film";
import { PAPER, all } from "./zkit";
import { scene } from "./zenith";

const draw = (ctx: Ctx, _local: number, env: Env) => {
  ctx.save(); ctx.scale(env.scale, env.scale);
  all(ctx, PAPER);
  scene(ctx);
  ctx.restore();
};

export const poster: Film = {
  meta: { title: "ZENITH", W: 1080, H: 1920, fps: 30, bpm: 60, durationFrames: 1 },
  assets: { images: {} },
  shots: [{ id: "one", start: 0, end: 1, draw }],
};
