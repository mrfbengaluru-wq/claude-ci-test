# Dailies rubric for one scene (starter: tune these criteria to your production)
1. Every uploaded still in `/mnt/session/uploads/dailies/` was opened and looked at, and is matched to its keyframe or shot ID (from the file name); stills that match no ID are listed as unmatched.
2. Every still has a review at `dailies/scene-NN/<still-name>.md` with a verdict from each of the eight gates (PASS, FIX REQUIRED or BLOCKER), based on what is visible in the image, not on the shot card.
3. Every still was also checked for realism tells (`realism.md`): face and identity against the character's identity lock, hands, skin, light direction against the location sources, background against the axis map, text and signage.
4. The DOP and Performance Director each give a verdict on framing, light and performance for every still.
5. Every still ends with one final verdict: APPROVED FOR VIDEO, REGENERATE (with a corrected prompt in `prompts/scene-NN/fixes/`), or FIX IN POST (with the note for the Colorist or VFX Supervisor).
6. Corrected prompts change only what failed and say what changed and why; each comes with a credit estimate approved by the Producer.
7. `dailies/scene-NN/SUMMARY.md` lists every still with its final verdict, the credits needed for regenerations, and lessons added to the departments' lessons files.
8. All deliverables are copied to `/mnt/session/outputs/` with a `README.md` index.
