# Prompt template: keyframes and video clips

The Generation Lead writes every prompt in this format, and the gates check every
field. Each prompt must work when pasted on its own: the generator remembers nothing
from one prompt to the next, so every prompt restates who is where, facing which way,
wearing what, in front of what, under which light.

## 1. Where every field comes from

| Field | Source of truth (production store) |
|---|---|
| Who is in frame, where they stand, which way they face | `blocking/scene-NN.md`, the beat the shot covers |
| What is behind each character | `bible/locations/<loc>.md`, the axis map for that camera position |
| Wardrobe, makeup, marks | `bible/characters/<name>.md`, the change plots for this scene |
| Props | the shot card's prop lock and `continuity/scene-NN.md` |
| Light | `bible/lighting.md` and the location's light sources |
| Reference images | `references/INDEX.md` |
| Start state | the previous clip's end state in `continuity/scene-NN.md` |

A prompt never invents any of these. If a source is missing, the field reads
`[CONFIRM: what is missing]` and the shot goes back to its owner.

## 2. Reference images

Any image can steer a prompt, not only keyframes: a casting photo, a wardrobe
reference, a location plate, a prop photo, a lighting or mood still, a pose, or a
frame from an earlier generation. Every image is registered in `references/INDEX.md`
with an ID and is mounted in every session at `/mnt/session/uploads/references/`.
Open an image with the `read` tool before using it.

In a prompt, each reference gets one line that says **what to take from it and what
to ignore**:

```
[REFERENCES]
  @image1 = REF-007 (wardrobe): take Mei's apron shape, stain position and sleeve roll. Ignore the face, pose and background.
  @image2 = REF-012 (location plate): take the north wall, window and portrait placement. Ignore the people and the daylight.
  @image3 = REF-020 (frame from HEIR_CLIP06): take Mei's exact pose and hand position as the start of this clip.
```

Write the `@image` slots in the order the generator's upload form takes them, and
never more than its limit in `generators.md` (currently about 30 on Seedance 2.5). A
high limit makes it possible to lock every character, costume, location and prop in
one clip, but each reference still has to earn its place: two references that
disagree (different light, a different costume state) make the generator average
them. Prefer one clear reference per thing to lock.

## 3. Blocking and orientation

Every character's position comes from the blocking map, described two ways:

- **On the floor plan** (does not change with the camera): position and facing as a
  compass direction on the location map. For example, "Mei at the low table, west
  side, facing W toward the sofa".
- **On screen** (changes with every camera position): screen-left, centre or
  screen-right; foreground, midground or background; and the angle of the face to
  camera: frontal, three-quarter left, three-quarter right, profile left, profile
  right, or back to camera.

The on-screen description must follow from the floor-plan description and the camera
position. Never move or turn a character in a prompt unless the blocking map has them
move during this beat, and then describe the move: from where, to where, and when.

## 4. Clip length and cuts

A clip can run from **4 seconds up to the maximum of the generator chosen for it**
(`generators.md`: currently 30 seconds on Seedance 2.5 and 45 seconds on Wan), as a
single shot or as several cuts generated together. Choose the length from the story
beat and the edit; if no available generator supports it, split the clip.

| Clip length | Cuts | Use it for |
|---|---|---|
| 4–6 s | 1, or 2 at most | A reaction, an insert, a single action |
| 7–12 s | 1–3 | A line and its reaction, a short movement |
| 13–20 s | 2–5 | An exchange, a short sequence |
| 21–30 s | 3–8 | A whole beat played across several angles |
| 31–45 s | 4–10 | A long continuous beat or a oner, only on a generator that supports it |

- Each cut lasts at least 1.5 seconds. The timecodes must add up exactly to the clip
  length.
- Each cut has one main action and one camera instruction.
- Longer clips are riskier: the longer the clip, the more the generator drifts on
  faces, backgrounds and props. Use a long clip when the beat needs continuous
  performance, and restate the background and light in every cut.
- Leave about half a second of action before the first cut point and after the last
  one (**handles**), so the Editor can cut on movement.

## 5. Keyframe (still) prompt

```
<PROJECT>_SC##_KF## | Start frame for <CLIP ID> | Shot <shot ID> | Blocking beat <beat ID>

[REFERENCES] (only those this frame needs, as in section 2)
[STYLE] <format>, <aspect ratio>, <realism block or animation block>, <lens mm>, <depth of field>, neutral gradable image, <white balance in K>
[SCENE] <@location tag>, <time of day>, <weather and atmosphere>
[FRAME] <shot size>, <angle>, <camera height>, <camera position on the floor plan and direction it points>, <focus: who is sharp>
[CAST IN FRAME] one line per character, from the blocking map:
  @<Char> (<backup description: age, build, face, hair>) — <screen position>, <foreground/midground/background>, <face angle to camera>, <facing on the floor plan>, <eyeline: at whom or what>, <pose>, <expression>, <hands: number of fingers visible, what they hold and how>
  BG-## <role> — <screen position>, <specific action>
[WARDROBE] @<Char>: <costume ID>, <garments, colours, state>
[MAKEUP] @<Char>: <look ID>, <marks with exact side, position, size, colour>
[PROP LOCK] <every prop in frame: count, colour, state, position>
[LIGHT] <key source and side for this camera position>, <fill>, <practicals on>, <colour temperatures>, <contrast>
[BACKGROUND] <what the axis map shows behind each character from this camera position>
[KEEP CLEAR] no captions, subtitles, watermarks or on-screen text; <watermark corner> kept empty
[AVOID] <failure modes for this frame>
```

## 6. Video clip prompt

```
<CLIP ID> | Scene ## | <length>s | <number> cuts | Start frame <KF ID> | End frame <KF ID or "none"> | Est. <n> credits | CLEARED + COST APPROVED

[SETTINGS] <generator and version, from generators.md>, <length>s, <resolution>, 24 fps, <motion strength>, seed <seed or "new">
[REFERENCES] (as in section 2)
[STYLE] ...
[SCENE] ...
[CONTINUES FROM] <the previous clip's end state: who is where, facing which way, what each hand is doing, the expression, the last line spoken>
[CAST IN FRAME] every character who appears in any cut, from the blocking map, with backup description, floor-plan position and facing (on-screen detail goes in each cut)
[VOICES] @<Char>: <pitch, accent, texture, pace; voice reference ID if the generator takes one>
[WARDROBE] ... [MAKEUP] ... [PROP LOCK] ...

CUT 1 (0–Xs): <size, angle, lens, camera position and direction, move and its speed>
  IN FRAME: <each character: screen position, face angle to camera, eyeline>
  BG: <what the axis map shows behind them from this camera position>
  LIGHT: <key side and sources for this angle>
  ACTION: <starts exactly where CONTINUES FROM ends; one main action>
  PERFORMANCE: <expression arc, body language, breath, blinks, micro-actions>
  DIALOGUE: @<Char> says "<line>" (<intonation>, <language>; on camera or off camera)
  SOUND: <Foley and ambience for this cut>
CUT 2 (X–Ys): same fields for the new angle
...
[ENDS ON] <the end state handed to the next clip: positions, facing, hands, expression, props>
[MUSIC] <cue ID and what it does, or "no music">
[GRADE] <white balance and contrast to match the rest of the scene; neutral, not stylised>
[KEEP CLEAR] no captions, subtitles, watermarks or on-screen text; <watermark corner> kept empty
[AVOID] <failure modes for this clip, including crossing the line and people moving who should stay put>
```

## 7. With every clip prompt

- **Short version**: the same clip in at most 120 words, in priority order (who and
  where, the action, the camera, the light), for when the full prompt fails or the
  generator drops details.
- **Fallback**: for shots the Producer marked risky or costly, a cheaper prompt that
  tells the same story beat, already cost-approved.
- **Generation log**, left for the producer to fill in:

```
GENERATED: date | version used (full or short) | seed | settings | attempts | credits spent | kept take | notes
```

## 8. Order matters

Video models give the most weight to what comes first and drop details from long
prompts. Keep the order above. When dailies show a field being ignored, move it
earlier or into the short version, and record the lesson in
`departments/generation/lessons.md`.
