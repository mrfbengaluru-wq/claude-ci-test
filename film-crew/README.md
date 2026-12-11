# Film Crew: an AI production company on Claude Managed Agents

A Director agent leads a full film crew: writers, direction, camera, art, costume,
makeup, casting, performance, music, sound, action, VFX, editing, colour, continuity
and production. Together they take an idea from logline to paste-ready generation
prompts, review the generated stills, and plan the post-production. It works for
films, ads, series, vertical micro dramas and animation.

It runs on **Claude Managed Agents** (beta). Anthropic hosts the agent loop and the
sandbox where the crew reads and writes its files. Billing covers tokens plus session
runtime, and session history is kept until you delete it.

## How the crew is organised

```
                              DIRECTOR  (agents/director.md)
          leads every discussion, makes every call, approves every deliverable
                                       |
   ------------------------------------------------------------------------------
   |  19 department heads, one department each, talked to directly                |
   |  Head Writer, Associate Director, 1st AD, Research, Casting,                 |
   |  Performance Director, DOP, Production Designer, Costume, Hair & Makeup,     |
   |  Music Director, Sound & Foley, Action Director, VFX, Editor, Colorist,      |
   |  Script Supervisor, Generation Lead, Producer                                |
   ------------------------------------------------------------------------------
                                       |
         workflow runs: many agents working in parallel, in phases
   ------------------------------------------------------------------------------
   |  8 continuity gates: cast in frame, costume, makeup, art & props,           |
   |  axis & background, action, background artists, lighting                    |
   |  2 assistants: Research Assistant, Breakdown Assistant                       |
   |  plus the heads who review their work                                       |
   ------------------------------------------------------------------------------
```

The platform allows one level of delegation, so department heads can't have their own
standing assistants. Instead, the Director starts a **workflow run** whenever the same
job repeats across many items: clearing every shot of a scene through all eight gates,
researching many questions, breaking down many scenes, or reviewing a batch of stills.
In those runs, assistants and gates do the work and the heads review it.

Everything the crew knows lives in two memory stores that persist between sessions:

- `crew-knowledge`: the crew's operating manual (`knowledge/protocol.md`), the realism
  rules, your studio's format and Seedance rules, and each department's lessons
  learned. Departments add lessons as they go, so later productions start smarter.
- `production-<slug>`: one per production. Brief, script versions, bible, breakdowns,
  shot cards, clearances, continuity ledgers, prompts, dailies reviews, post plans and
  the Director's decision log.

## The phases

Each phase is a separate session. It is kicked off with an **outcome**: a description
plus a rubric from `rubrics/`. A separate grader checks the crew's deliverable against
the rubric and sends it back until it passes, up to `--iterations` times.

Before any of them, the **interview** (`crew interview`) is a live conversation with
the Director, not a graded phase.

| Phase | What comes out |
|---|---|
| `development` | A locked screenplay with performance notes and reaction lines, beat sheet, change log |
| `preproduction` | Treatment, research, cast identity locks, wardrobe and makeup plots, location floor plans with axis maps, look, lighting, colour, music and sound bibles, action and VFX plans, shot cards for every scene, breakdowns, schedule, call sheets, budget |
| `floor --scene N` | Every shot of scene N cleared by all eight gates and cost-approved, then keyframe and clip prompts for the cleared shots |
| `dailies --scene N --stills DIR` | Your generated keyframe stills reviewed as images: approved for video, regenerate with a corrected prompt, or fix in post |
| `post` | Edit decision list, music cues, sound plan, grade notes, deliverables list |

The crew never spends generation credits. It writes prompts, and you generate.

## Setup

1. **Install** (Python 3.10 or later):

   ```bash
   cd film-crew
   pip install -e .
   ```

2. **Sign in** to the Claude Console:

   ```bash
   ant auth login   # or set ANTHROPIC_API_KEY
   ```

   The `ant` CLI is at https://github.com/anthropics/anthropic-cli/releases (version
   2.18.0 or later). If Claude Code warns that its own `/login` is expiring, run
   `/login` there first, so that it doesn't switch to this sign-in and bill the
   conversation to your Console organization.

3. **Create the agents, environment and knowledge store** from the files. First
   preview what will be created:

   ```bash
   ant apply --dry-run -v agents/director.md environments/studio.yaml memory_stores/crew-knowledge.yaml
   ```

   Then create them. The Director file references all 29 other agents, so they are
   created too:

   ```bash
   ant apply agents/director.md environments/studio.yaml memory_stores/crew-knowledge.yaml
   ```

   This writes `claude-lock.json` with every ID. Commit it. To change an agent later,
   edit its file and run the same command again: the agent gets a new version under
   the same ID.

4. **Load the crew's knowledge** into the knowledge store:

   ```bash
   crew seed
   ```

   Run it again whenever you edit `knowledge/`. Existing lessons-learned files are
   never overwritten.

## Making something

```bash
crew new koharu-ep05 --title "Koharu, Episode 5" \
  --logline "The maid everyone mocks is secretly the heiress, and tonight she is invited to her own engagement party." \
  --format "vertical micro drama" --length "90 seconds" --aspect 9:16 \
  --language Mandarin --generator "Seedance 2.5 on Higgsfield" --credits "2000 credits"
```

Start every new script, episode or scene with an interview. Attach whatever you
already have (script, treatment, shot list, blocking notes):

```bash
crew interview koharu-ep05 --about "episode 5" --attach ep05-script.md my-shot-list.md
```

The Director reads it all and opens with how he sees it: what the piece is about, the
tone, the build, the moment that must land, how he would shoot it. Then he asks a few
questions at a time. He asks about your own plans (treatment, shot division,
blocking, staging and camera height, action and body language, editing style, the
dramatic build), the acting you expect from each character and how big, how dramatic
and how cinematic it should be, and your constraints. He offers two or three options
for the treatment, screenplay and shot breakdown, recommends one, and you choose or
mix. Type your replies (a blank line sends; `/done` ends). He then writes the
interview record and a creative agreement into the production's `interviews/`
folder, and every later phase works from that agreement.

```bash
crew run koharu-ep05 development --attach my-draft.md
```

```bash
crew run koharu-ep05 preproduction
```

```bash
crew run koharu-ep05 floor --scene 1
```

Generate the keyframes from `prompts/scene-01/`, put the stills in a folder named by
keyframe ID (for example `KOHARU_SC01_KF03.png`), then:

```bash
crew run koharu-ep05 dailies --scene 1 --stills ./stills/scene01
```

Generate video only from approved stills. When every scene is done:

```bash
crew run koharu-ep05 post
```

While a phase runs, the terminal shows the Director's briefs, each department's
reports, workflow runs and grading passes. For the full picture of every thread, open
the Console link it prints, or:

```bash
crew connect koharu-ep05
```

That prints `ant beta:sessions connect` commands. Use them to talk to the Director
mid-phase: give notes, push back, or steer the discussion. Deliverables download to
`projects/<slug>/outputs/` when the phase ends. `crew status <slug>` lists every
session and what it cost.

## Reference images

Any image can guide the crew, not only keyframes: casting photos, wardrobe, makeup,
location plates, props, lighting or mood stills, poses, or frames from earlier
generations. Register them once and every later session of that production has them:

```bash
crew ref add koharu-ep05 apron.jpg --kind wardrobe --for Mei --take "apron shape and the stain on the lower-left hem" --ignore "face, pose, background"
```

```bash
crew ref list koharu-ep05
```

Each image gets an ID (`REF-001`, ...) and appears in the production's
`references/INDEX.md`. In prompts, the Generation Lead says for every reference what
to take from it and what to ignore.

## Blocking, orientation and clip length

Each scene has a blocking map (`blocking/scene-NN.md`): where every character and
background artist stands on the location floor plan for each beat, which way they
face, what their hands hold, and every move. Shot cards, the gates and the prompts all
take positions from it, so a character stays where they were blocked, and faces the
same way, from shot to shot and from clip to clip.

Clips can run from 4 seconds up to the generator's maximum (30 seconds with up to
about 30 reference images on Seedance 2.5, 45 seconds on Wan), as a single shot or as
several cuts generated together. `knowledge/prompt-template.md` has the table of
lengths and cut counts, and `knowledge/generators.md` records what each generator can
do. The Generation Lead and Producer check the generators' official pages at the start
of every on-the-floor and dailies session and update that file, and the Generation
Lead can choose a different generator for a clip when it suits the shot better (with
the Director's approval).
Every cut in a clip restates what is behind each character and where the light comes
from for its own camera angle, and each clip states exactly where the previous one
ended and where it ends. When you learn a new limit before the crew does, edit
`knowledge/generators.md` and run `crew seed`.

## Using the crew from another chat

**Your own terminal** gives the full experience, including the live interview (see
Setup).

**A Claude Code chat** on this repository can run everything for you. Ask it to read
this README and run a phase. The chat needs a credential for the Anthropic API: in a
cloud session Claude asks for one through a secure form, so never paste a key into
the chat. Because a chat has no terminal for you to type into, the interview runs
one turn at a time there. Claude starts it, shows you the Director's message, and
passes each of your replies on:

```bash
crew interview koharu-ep05 --about "episode 5" --attach ep05-script.md --turns
```

```bash
crew interview koharu-ep05 --say "Shekar stays close to Vikram; keep it an 8 out of 10."
```

```bash
crew interview koharu-ep05 --done
```

For long answers, write them to a file and use `--say-file`. Commit
`claude-lock.json` after `ant apply`, so every chat uses the same agents.

**A regular claude.ai chat** can't run the crew, but it can write prompts to the same
standard. Create a Project and add as Project knowledge: `knowledge/prompt-template.md`,
`knowledge/house-style-micro-drama.md`, `knowledge/realism.md`,
`knowledge/protocol.md`, `knowledge/generators.md`, `knowledge/seedance.md` and
`agents/director.md`. There is no crew, no clearance gates and no memory between
chats in that mode.

## Settings worth knowing

- **Models.** Every head, gate and the Director run on Claude Opus 5.5 at `high`
  effort. The two assistants, which do reading-heavy work, run on Claude Sonnet 5.5.
  Change `model:` in any agent file and run `ant apply` again.
- **Budgets.** Every session has a hard dollar cap (`DEFAULT_BUDGET_USD` in
  `crew/cli.py`, or `--budget-usd`). The defaults are starting guesses, so check real
  costs with `crew status` after your first runs. At the cap the session pauses; the
  terminal prints how to raise the cap and continue.
- **Workflow runs are on.** They let many agents work in parallel, which is how the
  per-shot gates and assistants operate. Every agent in a run uses tokens. To turn
  them off, set `workflows: {type: disabled}` in `agents/director.md` and apply again.
  The Director will then brief heads one at a time.
- **Async tools are on.** The crew keeps working while one tool call waits, which can
  add runtime cost. An approval covers only its own call, not the rest of the crew's
  work. To turn them off, change `async_tools` to `{"type": "disabled"}` in
  `cmd_run`.
- **Web research** only reaches the reference sites listed in
  `environments/studio.yaml`. Add the sites your crew needs. Switching to
  `unrestricted` lets research reach any site, but it also opens all outbound traffic
  from the sandbox.
- **Rubrics** in `rubrics/` are starters. Tighten them as you learn what your
  productions need.

## What to expect

The crew is strongest on paper. It produces professional planning documents and
catches contradictions before you spend credits. It can't control what the video
generator actually renders: faces drifting between shots, hands, backgrounds. That's
why dailies exist. Expect far fewer retakes, not zero. References are read from the
web, not watched, and music is planned and prompted, not heard.
