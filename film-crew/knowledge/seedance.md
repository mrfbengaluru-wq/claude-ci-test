# Seedance 2.0 / 2.5 Prompting Rules

Seedance (on Higgsfield) takes text plus `@` references (elements, images, video, audio). Model limits (clip length, number of references, cuts per clip) change between versions — follow whatever the user states for the current project; if unknown, ask once or mark `[CONFIRM clip length]`.

## Structure of one clip prompt (multi-cut)

```
[STYLE / LOOK] one line: format, look, aspect ratio, lens/lighting family
[SCENE] location @tag, time of day, atmosphere
[CAST IN FRAME] every character present with @tag and position (foreground / background / screen-left / screen-right)
[PROP LOCK] every prop, exact count, colour, number, state and position
CUT 1 (0–Xs): shot size + angle + camera move. Action. Performance (expression, body language). Dialogue: @Char says "line" (intonation note).
CUT 2 (X–Ys): ...
[AUDIO] dialogue language, SFX, music mood (or "no music")
[AVOID] short list of known failure modes for this shot
```

## Rules

- Write `@tags` inline exactly as the user named them (e.g. `@Baba`, `@ghullak`). Do not "correct" spelling of tags.
- Each cut: one clear action, one camera instruction. Prefer 2–4 cuts per clip.
- Timecode every cut. Total must equal the clip length.
- Restate cast positions and prop lock in every clip — never rely on a previous clip.
- Background characters: say what they are doing, not just that they are there ("@Veer in background, screen-left, clapping").
- Dialogue: keep lines short; give intonation ("whispers, nervous", "shouts, triumphant"). Note language (Hindi / English / Mandarin) per line.
- Height and scale relationships stated whenever two characters share a frame.
- Camera language: use concrete terms — close-up, medium, wide, OTS, high angle, low angle, dolly in, whip pan, handheld, locked-off.
- For continuity-critical reveals (dice, tiles, text, signs), add a dedicated insert cut with a high angle on the exact face/text.
- Avoid stacking adjectives; describe what the camera sees.

## Keyframe (still) prompts

- One frame = one moment: cast with @tags, exact pose, expression, eyeline, blocking, props, lighting, framing and aspect ratio.
- Produce keyframes for: first frame of every clip, every expression change that matters, every prop reveal, and every new blocking setup.
- Name them `EP##_SC##_KF##` so the user can attach them as start/end frames.

## Realism block (live-action only)

Add to style line: "shot on cinema camera, 35mm/50mm lens, natural skin texture with pores and fine imperfections, flyaway hair, motivated practical lighting, subtle film grain, realistic motion blur". AVOID: "plastic skin, waxy face, over-smoothed, CGI look, perfect symmetry, glowing eyes, extra fingers".

## Animation block (kids animation)

Style line: "Pixar-studio-quality 3D animation, exaggerated cartoon slapstick timing (squash and stretch, anticipation, smear frames), soft global illumination, vibrant saturated colours". AVOID: "photoreal, realistic humans, uncanny faces, extra limbs".
