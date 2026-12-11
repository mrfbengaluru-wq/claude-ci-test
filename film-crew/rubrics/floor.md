# On-floor rubric for one scene (starter: tune these criteria to your production)
1. Every shot in the scene has a complete shot card in `shots/scene-NN/` with every field of the protocol format filled in.
2. Every shot has eight clearance reports in `clearances/scene-NN/shot-NNN/` (cast-tracker, costume, makeup, art-props, axis-background, action, background-artists, lighting), and every final verdict is PASS.
3. Every shot card is marked `CLEARED` and carries `COST APPROVED: <credits>` from the Producer; the scene total is within the budget ledger.
4. `continuity/scene-NN.md` records the state after every shot, and each shot's start state matches the previous shot's end state.
5. Prompts exist in `prompts/scene-NN/` for cleared shots only: keyframes first, then one self-contained, paste-ready prompt per clip in its own code block, with every character in frame, the full prop lock, timecoded cuts, performance, camera, light, audio and an AVOID line.
6. Element tags and names match `bible/characters/` exactly; there are no unfilled placeholders except `[CONFIRM]` items.
7. A generation order index follows the 1st AD's schedule, with a credit estimate per clip.
8. All deliverables are copied to `/mnt/session/outputs/` with a `README.md` index.
