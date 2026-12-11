# On-floor rubric for one scene (starter: tune these criteria to your production)
1. Every shot in the scene has a complete shot card in `shots/scene-NN/` with every field of the protocol format filled in.
2. Every shot has eight clearance reports in `clearances/scene-NN/shot-NNN/` (cast-tracker, costume, makeup, art-props, axis-background, action, background-artists, lighting), and every final verdict is PASS.
3. Every shot card is marked `CLEARED` and carries `COST APPROVED: <credits>` from the Producer; the scene total is within the budget ledger.
4. `continuity/scene-NN.md` records the state after every shot, and each shot's start state matches the previous shot's end state.
5. Prompts exist in `prompts/scene-NN/` for cleared shots only, in the `prompt-template.md` format: keyframes first, then one self-contained prompt per clip in its own code block, each clip between 4 seconds and its generator's maximum in `generators.md`, with timecodes that add up exactly to its length.
6. In every prompt, and in every cut of a multi-cut clip, each character's position, facing, screen position and face angle match the blocking map, and the background and light match the axis map and lighting plan for that cut's camera position.
7. Each clip's CONTINUES FROM matches the previous clip's ENDS ON; every reference image used is registered in `references/INDEX.md` and says what to take and what to ignore.
8. Every clip has a short version, a generation log block, and a fallback where the Producer marked it risky; the Script Supervisor has checked every prompt against its cards.
9. Element tags and names match `bible/characters/` exactly; there are no unfilled placeholders except `[CONFIRM]` items.
10. A generation order index follows the 1st AD's schedule, with a credit estimate per clip.
11. All deliverables are copied to `/mnt/session/outputs/` with a `README.md` index.
