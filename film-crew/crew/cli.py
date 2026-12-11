"""Command-line runner for the AI film crew on Claude Managed Agents.

The agents, environment and knowledge store are defined as files and created with
`ant apply` (see README.md). This tool reads their IDs from claude-lock.json and
drives the sessions: one session per phase, kicked off with an outcome that is
graded against the phase's rubric until it passes.
"""

from __future__ import annotations

import argparse
import itertools
import json
import mimetypes
import sys
import threading
import time
from datetime import datetime, timezone
from pathlib import Path

import anthropic
from anthropic.types.beta.session_create_params import Resource
from anthropic.types.beta.sessions.beta_managed_agents_user_define_outcome_event_params import (
    BetaManagedAgentsUserDefineOutcomeEventParams,
)
from anthropic.types.beta.sessions.beta_managed_agents_user_message_event_params import (
    BetaManagedAgentsUserMessageEventParams,
)

ROOT = Path(__file__).resolve().parent.parent
LOCK_FILE = ROOT / "claude-lock.json"
PROJECTS = ROOT / "projects"
KNOWLEDGE = ROOT / "knowledge"
RUBRICS = ROOT / "rubrics"
MANAGED_AGENTS_BETA = "managed-agents-2026-04-01"

DEPARTMENTS = [
    "writing", "direction", "first-ad", "research", "casting", "performance",
    "camera", "art", "costume", "makeup", "music", "sound", "action", "vfx",
    "editing", "color", "continuity", "generation", "production",
]

# Default hard spend cap per session, in US dollars (list price: tokens, web
# searches and session runtime). Override with --budget-usd. These are starting
# guesses: check real costs in the Console after your first runs and adjust.
DEFAULT_BUDGET_USD = {
    "development": 30,
    "preproduction": 150,
    "floor": 60,
    "dailies": 30,
    "post": 40,
}

PHASE_BRIEFS = {
    "development": (
        "PHASE: DEVELOPMENT. Take the idea, logline or draft in {store}brief.md "
        "(and any files in /mnt/session/uploads/inputs/) to a locked script. "
        "Work with the Head Writer, and bring in Research and the Associate "
        "Director where they make the script better."
    ),
    "preproduction": (
        "PHASE: PRE-PRODUCTION. From the locked script named in "
        "{store}script/CURRENT.md, prepare the whole production: treatment, "
        "research, casting and identity locks, performance plans, look, lighting "
        "and colour, locations with axis maps, wardrobe and makeup plots, music "
        "and sound bibles, action and effects plans, shot cards for every scene "
        "designed as an edit, breakdowns, schedule, call sheets and budget."
    ),
    "floor": (
        "PHASE: ON THE FLOOR, SCENE {scene}. Finish every shot card for scene "
        "{scene}, run the full eight-gate continuity clearance on every shot, "
        "send fixes to the owning heads until every gate passes, get the "
        "Producer's cost approval, then have the Generation Lead write the "
        "keyframe and clip prompts for the cleared shots."
    ),
    "dailies": (
        "PHASE: DAILIES, SCENE {scene}. The generated keyframe stills for scene "
        "{scene} are in /mnt/session/uploads/dailies/, named by keyframe ID. "
        "Review every still as protocol section 7 describes and give each one a "
        "final verdict: APPROVED FOR VIDEO, REGENERATE with a corrected prompt, "
        "or FIX IN POST."
    ),
    "post": (
        "PHASE: POST-PRODUCTION. Plan the edit, music, sound, grade, effects "
        "fixes and deliverables for the whole production, from the shot cards, "
        "prompts, dailies verdicts and any notes in /mnt/session/uploads/inputs/."
    ),
}

RUBRIC_FILES = {
    "development": "development.md",
    "preproduction": "preproduction.md",
    "floor": "floor.md",
    "dailies": "dailies.md",
    "post": "post.md",
}


# ---------------------------------------------------------------- helpers


def die(message: str) -> None:
    print(f"error: {message}", file=sys.stderr)
    sys.exit(1)


def lock_ids() -> dict[str, str]:
    """Map each applied file (e.g. 'agents/director.md') to its resource ID."""
    if not LOCK_FILE.exists():
        die(f"{LOCK_FILE.name} not found. Run `ant apply` first (see README.md).")
    resources = json.loads(LOCK_FILE.read_text()).get("resources", {})
    ids = {}
    for path, entry in resources.items():
        if isinstance(entry, dict) and entry.get("id"):
            ids[path.removeprefix("./")] = entry["id"]
    return ids


def resource_id(ids: dict[str, str], path: str) -> str:
    if path not in ids:
        die(f"{path} is not in {LOCK_FILE.name}. Run `ant apply` (see README.md).")
    return ids[path]


def project_file(slug: str) -> Path:
    return PROJECTS / slug / "project.json"


def load_project(slug: str) -> dict:
    path = project_file(slug)
    if not path.exists():
        die(f"no project '{slug}'. Create it with `crew new {slug} ...`.")
    return json.loads(path.read_text())


def save_project(project: dict) -> None:
    path = project_file(project["slug"])
    path.parent.mkdir(parents=True, exist_ok=True)
    path.write_text(json.dumps(project, indent=2) + "\n")


def upsert_memory(client: anthropic.Anthropic, store_id: str, path: str, content: str,
                  overwrite: bool = True) -> str:
    """Create a memory at path, or update it if it exists. Returns what was done."""
    try:
        client.beta.memory_stores.memories.create(store_id, path=path, content=content)
        return "created"
    except anthropic.ConflictError:
        if not overwrite:
            return "kept"
        for item in client.beta.memory_stores.memories.list(store_id, path_prefix=path):
            if item.type == "memory" and item.path == path:
                client.beta.memory_stores.memories.update(
                    item.id, memory_store_id=store_id, content=content)
                return "updated"
        raise


def upload(client: anthropic.Anthropic, path: Path) -> str:
    mime = mimetypes.guess_type(path.name)[0] or "application/octet-stream"
    with path.open("rb") as f:
        return client.files.upload(file=(path.name, f, mime)).id


# ---------------------------------------------------------------- commands


def cmd_seed(client: anthropic.Anthropic, args: argparse.Namespace) -> None:
    """Load the crew's shared knowledge into the crew-knowledge memory store."""
    store_id = resource_id(lock_ids(), "memory_stores/crew-knowledge.yaml")
    for file in sorted(KNOWLEDGE.glob("*.md")):
        result = upsert_memory(client, store_id, f"/{file.name}", file.read_text())
        print(f"{result:8} /{file.name}")
    for dept in DEPARTMENTS:
        path = f"/departments/{dept}/lessons.md"
        header = f"# Lessons learned: {dept}\n\nAdd dated lessons below, newest last.\n"
        print(f"{upsert_memory(client, store_id, path, header, overwrite=False):8} {path}")


def cmd_new(client: anthropic.Anthropic, args: argparse.Namespace) -> None:
    """Create a production: its own memory store with the producer's brief."""
    slug = args.slug
    if project_file(slug).exists():
        die(f"project '{slug}' already exists at {project_file(slug)}")
    store = client.beta.memory_stores.create(
        name=f"production-{slug}",
        description=(
            f"Single source of truth for the production '{args.title}': brief, "
            "script, bible, breakdowns, shot cards, clearances, continuity "
            "ledgers, prompts, dailies, post and logs, laid out as protocol.md "
            "section 4 describes."
        ),
    )
    brief = f"""# Brief: {args.title}

Logline: {args.logline}
Format: {args.format}
Target length: {args.length}
Aspect ratio: {args.aspect}
Look: {args.look}
Language: {args.language}
Video generator: {args.generator}
Generation credit ceiling: {args.credits}

## Producer's notes
{args.notes or "(none)"}
"""
    client.beta.memory_stores.memories.create(store.id, path="/brief.md", content=brief)
    save_project({
        "slug": slug,
        "title": args.title,
        "store_id": store.id,
        "store_name": store.name,
        "sessions": [],
        "references": [],
    })
    print(f"Created production '{slug}' with memory store {store.id}.")
    print("Edit the brief any time in the Console, or rerun with a new slug.")
    print(f"Next: crew run {slug} development")


def build_resources(client: anthropic.Anthropic, project: dict, ids: dict[str, str],
                    attach: list[Path], stills: list[Path]) -> list[Resource]:
    resources: list[Resource] = [
        {
            "type": "memory_store",
            "memory_store_id": resource_id(ids, "memory_stores/crew-knowledge.yaml"),
            "access": "read_write",
            "instructions": "The crew's shared craft knowledge. Read protocol.md first.",
        },
        {
            "type": "memory_store",
            "memory_store_id": project["store_id"],
            "access": "read_write",
            "instructions": f"The production store for '{project['title']}'. "
                            "Everything about this production lives here.",
        },
    ]
    for path in attach:
        print(f"Uploading {path.name} ...")
        resources.append({"type": "file", "file_id": upload(client, path),
                          "mount_path": f"/inputs/{path.name}"})
    for ref in project.get("references", []):
        resources.append({"type": "file", "file_id": ref["file_id"],
                          "mount_path": f"/references/{ref['mount_name']}"})
    for path in stills:
        print(f"Uploading still {path.name} ...")
        resources.append({"type": "file", "file_id": upload(client, path),
                          "mount_path": f"/dailies/{path.name}"})
    return resources


REFERENCE_KINDS = ["character", "wardrobe", "makeup", "location", "prop", "lighting",
                   "mood", "pose", "frame", "other"]
IMAGE_SUFFIXES = {".png", ".jpg", ".jpeg", ".webp"}


def references_index(project: dict) -> str:
    lines = [
        f"# Reference images: {project['title']}",
        "",
        "Every file is mounted in each session at /mnt/session/uploads/references/<file>.",
        "Open an image with the read tool before relying on it. This file is rewritten",
        "when the producer adds images, so departments write their notes about any",
        "reference in references/notes.md, headed by its ID.",
        "",
        "| ID | Kind | File | For | Take from it | Ignore |",
        "|---|---|---|---|---|---|",
    ]
    for ref in project.get("references", []):
        lines.append(f"| {ref['id']} | {ref['kind']} | {ref['mount_name']} | {ref['for']} "
                     f"| {ref['take']} | {ref['ignore']} |")
    return "\n".join(lines) + "\n"


def cmd_ref_add(client: anthropic.Anthropic, args: argparse.Namespace) -> None:
    """Register reference images for a production and mount them in every session."""
    project = load_project(args.slug)
    refs = project.setdefault("references", [])
    for name in args.files:
        path = Path(name)
        if not path.is_file() or path.suffix.lower() not in IMAGE_SUFFIXES:
            die(f"{path} is not a .png, .jpg or .webp file")
    for name in args.files:
        path = Path(name)
        ref_id = f"REF-{len(refs) + 1:03d}"
        file_id = upload(client, path)
        refs.append({
            "id": ref_id,
            "kind": args.kind,
            "for": args.for_ or "-",
            "take": args.take or "[CONFIRM what to take]",
            "ignore": args.ignore or "-",
            "file_id": file_id,
            "mount_name": f"{ref_id}_{path.name.replace(' ', '_')}",
            "added": datetime.now(timezone.utc).isoformat(timespec="seconds"),
        })
        print(f"{ref_id}  {args.kind:9}  {path.name}")
    save_project(project)
    upsert_memory(client, project["store_id"], "/references/INDEX.md", references_index(project))
    print("Registered in references/INDEX.md. Every new session of this production mounts them.")


def cmd_ref_list(client: anthropic.Anthropic, args: argparse.Namespace) -> None:
    project = load_project(args.slug)
    for ref in project.get("references", []):
        print(f"{ref['id']}  {ref['kind']:9}  {ref['mount_name']:40}  for: {ref['for']}  take: {ref['take']}")


def collect_stills(folder: Path) -> list[Path]:
    if not folder.is_dir():
        die(f"{folder} is not a folder")
    stills = sorted(p for p in folder.iterdir() if p.suffix.lower() in IMAGE_SUFFIXES)
    if not stills:
        die(f"no .png, .jpg or .webp stills in {folder}")
    return stills


def cmd_run(client: anthropic.Anthropic, args: argparse.Namespace) -> None:
    """Run one phase of a production as a Managed Agents session."""
    project = load_project(args.slug)
    phase = args.phase
    if phase in ("floor", "dailies") and args.scene is None:
        die(f"the {phase} phase needs --scene")
    if phase == "dailies" and not args.stills:
        die("the dailies phase needs --stills FOLDER")
    stills = collect_stills(Path(args.stills)) if phase == "dailies" else []

    ids = lock_ids()
    director_id = resource_id(ids, "agents/director.md")
    environment_id = resource_id(ids, "environments/studio.yaml")
    resources = build_resources(client, project, ids,
                                [Path(p) for p in args.attach or []], stills)

    store_path = f"/mnt/memory/{project['store_name']}/"
    scene = f"{args.scene:02d}" if args.scene is not None else ""
    description = PHASE_BRIEFS[phase].format(store=store_path, scene=scene)
    description += (f"\n\nProduction store: {store_path}. Start from the creative agreements "
                    f"in {store_path}interviews/; they outrank defaults.")
    if args.note:
        description += f"\n\nNote from the producer: {args.note}"
    rubric = (RUBRICS / RUBRIC_FILES[phase]).read_text().replace("NN", scene or "NN")

    budget_usd = args.budget_usd or DEFAULT_BUDGET_USD[phase]
    title = f"{project['title']}: {phase}" + (f" scene {scene}" if scene else "")
    session = client.beta.sessions.create(
        agent=director_id,
        environment_id=environment_id,
        title=title,
        resources=resources,
        async_tools={"type": "enabled"},
        budget={"type": "limit",
                "max_list_cost": {"amount": str(int(budget_usd * 100)), "currency": "USD"}},
        metadata={"production": project["slug"], "phase": phase, "scene": scene or "-"},
    )
    project["sessions"].append({
        "id": session.id, "phase": phase, "scene": scene or None,
        "created": datetime.now(timezone.utc).isoformat(timespec="seconds"),
    })
    save_project(project)

    print(f"\nSession {session.id}: {title} (budget ${budget_usd})")
    print(f"Watch every thread live: https://platform.claude.com/workspaces/"
          f"{args.workspace}/agents/sessions/{session.id}")
    print(f"Talk to the Director while it works: ant beta:sessions connect {session.id}\n")

    outcome: BetaManagedAgentsUserDefineOutcomeEventParams = {
        "type": "user.define_outcome",
        "description": description,
        "rubric": {"type": "text", "content": rubric},
        "max_iterations": args.iterations,
    }
    SessionRunner(client, session.id, verbose=args.verbose).run(outcome)
    download_outputs(client, project, session.id, phase, scene)


INTERVIEW_BRIEF = (
    "PHASE: INTERVIEW{about}. Before the crew starts work, interview the producer "
    "(the person typing to you) as your system prompt's interview section describes. "
    "Read {store}brief.md, {store}interviews/ and any files in "
    "/mnt/session/uploads/inputs/ and /mnt/session/uploads/references/ first, so you "
    "never ask what they already told you. Lead with how you are looking at it, then "
    "ask a few questions at a time. Production store: {store}"
)

WRAP_UP = (
    "That's all for now. Write the interview record and the creative agreement as your "
    "system prompt's interview section describes, tell me where they are, and list "
    "anything still open."
)


def user_message(text: str) -> BetaManagedAgentsUserMessageEventParams:
    return {"type": "user.message", "content": [{"type": "text", "text": text}]}


def read_reply() -> str | None:
    """Read a multi-line reply. A blank line sends it; /done ends the interview."""
    print("\nYou (blank line to send, /done to finish):")
    lines: list[str] = []
    while True:
        try:
            line = input()
        except EOFError:
            return None
        if line.strip() == "/done":
            return None
        if not line.strip() and lines:
            return "\n".join(lines)
        if line.strip():
            lines.append(line)


def latest_interview(project: dict) -> str:
    for entry in reversed(project["sessions"]):
        if entry["phase"] == "interview":
            return entry["id"]
    die(f"no interview yet: start one with `crew interview {project['slug']}`")
    return ""  # unreachable


def cmd_interview(client: anthropic.Anthropic, args: argparse.Namespace) -> None:
    """Talk with the Director before a script, episode or scene goes into production.

    In a terminal it is one live conversation. From a chat (or anywhere without a
    terminal), each call is one turn: start it, then pass each reply with --say or
    --say-file, and finish with --done.
    """
    project = load_project(args.slug)
    reply = args.say
    if args.say_file:
        reply = Path(args.say_file).read_text()

    # A turn in an interview that is already running.
    if reply or args.done:
        sid = latest_interview(project)
        runner = SessionRunner(client, sid, verbose=True)
        runner.prime()
        if args.done:
            print("Wrapping up the interview ...")
            runner.run(user_message(WRAP_UP), end_note="[Interview recorded.]")
            download_outputs(client, project, sid, "interview", "")
        else:
            runner.run(user_message(reply or ""), end_note="", show_cost=False)
            print(f"\n[Reply with: crew interview {project['slug']} --say \"...\"  "
                  f"(or --say-file FILE), finish with --done]")
        return

    # Start a new interview.
    ids = lock_ids()
    resources = build_resources(client, project, ids, [Path(p) for p in args.attach or []], [])
    store_path = f"/mnt/memory/{project['store_name']}/"
    about = f" ABOUT {args.about.upper()}" if args.about else ""
    title = f"{project['title']}: interview" + (f" ({args.about})" if args.about else "")
    budget_usd = args.budget_usd or 25
    session = client.beta.sessions.create(
        agent=resource_id(ids, "agents/director.md"),
        environment_id=resource_id(ids, "environments/studio.yaml"),
        title=title,
        resources=resources,
        async_tools={"type": "enabled"},
        budget={"type": "limit",
                "max_list_cost": {"amount": str(int(budget_usd * 100)), "currency": "USD"}},
        metadata={"production": project["slug"], "phase": "interview",
                  "scene": args.about or "-"},
    )
    project["sessions"].append({
        "id": session.id, "phase": "interview", "scene": args.about,
        "created": datetime.now(timezone.utc).isoformat(timespec="seconds"),
    })
    save_project(project)
    print(f"\nSession {session.id}: {title} (budget ${budget_usd})")
    print("The Director reads what you have given the crew, then talks it through with you.")

    runner = SessionRunner(client, session.id, verbose=True)
    runner.run(user_message(INTERVIEW_BRIEF.format(about=about, store=store_path)),
               end_note="", show_cost=False)
    if not sys.stdin.isatty() or args.turns:
        print(f"\n[Reply with: crew interview {project['slug']} --say \"...\"  "
              f"(or --say-file FILE), finish with --done]")
        return
    while (text := read_reply()) is not None:
        runner.run(user_message(text), end_note="", show_cost=False)
    print("\nWrapping up the interview ...")
    runner.run(user_message(WRAP_UP), end_note="[Interview recorded.]")
    download_outputs(client, project, session.id, "interview", "")


def cmd_connect(client: anthropic.Anthropic, args: argparse.Namespace) -> None:
    project = load_project(args.slug)
    if not project["sessions"]:
        die("this production has no sessions yet")
    sid = project["sessions"][-1]["id"]
    print(f"ant beta:sessions connect {sid}         # terminal")
    print(f"ant beta:sessions connect {sid} --web   # browser, every thread")


def cmd_status(client: anthropic.Anthropic, args: argparse.Namespace) -> None:
    project = load_project(args.slug)
    print(f"{project['title']} ({project['slug']}), store {project['store_id']}")
    for entry in project["sessions"]:
        s = client.beta.sessions.retrieve(entry["id"])
        cost = s.usage.list_cost if s.usage else None
        spent = f"${int(cost.amount) / 100:.2f}" if cost else "-"
        label = entry["phase"] + (f" sc{entry['scene']}" if entry.get("scene") else "")
        print(f"  {entry['created']}  {label:18} {s.status:12} {spent:>9}  {s.id}")


def cmd_download(client: anthropic.Anthropic, args: argparse.Namespace) -> None:
    project = load_project(args.slug)
    for entry in project["sessions"]:
        if entry["id"] == args.session_id:
            download_outputs(client, project, entry["id"], entry["phase"], entry.get("scene") or "")
            return
    die(f"{args.session_id} is not a session of '{args.slug}'")


def download_outputs(client: anthropic.Anthropic, project: dict, session_id: str,
                     phase: str, scene: str) -> None:
    folder = PROJECTS / project["slug"] / "outputs" / (
        f"{phase}" + (f"-scene{scene}" if scene else "") + f"-{session_id[-8:]}")
    files = []
    for _ in range(5):  # outputs are indexed a few seconds after the session idles
        files = [f for f in client.beta.files.list(scope_id=session_id,
                                                   betas=[MANAGED_AGENTS_BETA])
                 if f.downloadable]
        if files:
            break
        time.sleep(2)
    if not files:
        print("No output files yet. Try later: "
              f"crew download {project['slug']} {session_id}")
        return
    folder.mkdir(parents=True, exist_ok=True)
    for f in files:
        target = folder / Path(f.filename).name
        client.beta.files.download(f.id).write_to_file(target)
    print(f"Downloaded {len(files)} file(s) to {folder}")


# ---------------------------------------------------------------- event loop


class SessionRunner:
    """Streams one session until its outcome ends, printing the crew's exchanges.

    Async tools are on, so a call that waits for approval does not stop the rest of
    the crew; each call is answered as its event arrives. The crew has no custom
    tools, so the only calls that reach this client are ones that ask for approval.
    """

    def __init__(self, client: anthropic.Anthropic, session_id: str, verbose: bool):
        self.client = client
        self.sid = session_id
        self.verbose = verbose
        self.seen: set[str] = set()
        self.answered: set[str] = set()
        self.open_runs: dict[str, str] = {}
        self.phase_names: dict[str, str] = {}
        self.approval_lock = threading.Lock()
        self.end_note = ""

    def prime(self) -> None:
        """Mark every event already in the session as seen, to resume a conversation."""
        for event in self.client.beta.sessions.events.list(self.sid):
            self.seen.add(event.id)

    def run(self, kickoff: BetaManagedAgentsUserDefineOutcomeEventParams
            | BetaManagedAgentsUserMessageEventParams, end_note: str = "[Phase finished.]",
            show_cost: bool = True) -> None:
        self.end_note = end_note
        sent = False
        while True:
            try:
                with self.client.beta.sessions.events.stream(self.sid) as stream:
                    if not sent:  # open the stream first, then send the kickoff
                        self.client.beta.sessions.events.send(self.sid, events=[kickoff])
                        sent = True
                    history = [e for e in self.client.beta.sessions.events.list(self.sid)
                               if e.processed_at]
                    if any(self.handle(e) for e in itertools.chain(history, stream)):
                        break
            except anthropic.APIStatusError as error:
                if error.status_code in (400, 401, 403, 404):
                    raise
                print(f"[stream error {error.status_code}, reconnecting]")
            except anthropic.APIConnectionError:
                print("[connection lost, reconnecting]")
            time.sleep(1)
        if not show_cost:
            return
        session = self.client.beta.sessions.retrieve(self.sid)
        if session.usage and session.usage.list_cost:
            print(f"\nSession cost so far (list price): "
                  f"${int(session.usage.list_cost.amount) / 100:.2f}")

    def text(self, content, limit: int = 400) -> str:
        parts = [b.text for b in content or [] if getattr(b, "type", None) == "text"]
        joined = " ".join(" ".join(parts).split())
        if self.verbose or len(joined) <= limit:
            return joined
        return joined[:limit] + " ..."

    def handle(self, event) -> bool:
        """Print one event and act on it. Returns True when the phase is over."""
        if event.id in self.seen:
            return False
        self.seen.add(event.id)
        kind = event.type

        if kind == "agent.message":
            print(f"\nDirector: {self.text(event.content, limit=2000)}")
        elif kind == "agent.thread_message_sent":
            print(f"\n  Director -> {event.to_agent_name}: {self.text(event.content)}")
        elif kind == "agent.thread_message_received":
            print(f"\n  {event.from_agent_name} -> Director: {self.text(event.content)}")
        elif kind == "workflow_run.created":
            self.open_runs[event.workflow_run_id] = event.name
            for phase in event.phases or []:
                self.phase_names[phase.id] = phase.name
            print(f"\n[workflow run started: {event.name} "
                  f"({len(event.phases or [])} phases)]")
        elif kind == "workflow_run.phase_started":
            name = self.phase_names.get(event.workflow_run_phase_id, event.workflow_run_phase_id)
            print(f"[  phase: {name}]")
        elif kind == "workflow_run.error":
            print(f"[workflow run error: {event.error.type}: {event.error.message}]")
        elif kind == "workflow_run.status_ended":
            name = self.open_runs.pop(event.workflow_run_id, event.workflow_run_id)
            print(f"[workflow run ended: {name}: {event.result.type}]")
        elif kind == "span.outcome_evaluation_start":
            print(f"\n[grading the deliverable against the rubric, pass {event.iteration + 1}]")
        elif kind == "span.outcome_evaluation_end":
            print(f"[grade: {event.result}] {event.explanation}")
        elif kind in ("agent.tool_use", "agent.mcp_tool_use", "agent.custom_tool_use"):
            if getattr(event, "evaluated_permission", None) == "ask" and event.id not in self.answered:
                self.answered.add(event.id)
                threading.Thread(target=self.confirm, args=(event,), daemon=True).start()
        elif kind == "session.error":
            print(f"[session error: {event.error.message}]")
        elif kind == "session.status_idle":
            if event.stop_details is not None:
                print(f"[stopped early: {event.stop_details.type}]")
            reason = event.stop_reason.type
            if reason == "requires_action":
                return False
            if reason == "budget_reached":
                print("\n[The session reached its budget and paused. Raise it with:\n"
                      f"  ant beta:sessions update --session-id {self.sid} "
                      "--budget '{type: limit, max_list_cost: {amount: \"<cents>\", currency: USD}}'\n"
                      " then reattach with `crew connect`.]")
                return True
            if reason == "retries_exhausted":
                print("\n[The Director stopped after repeated errors. "
                      "Reattach with `crew connect` and send a message to continue.]")
                return True
            if reason == "end_turn" and not self.open_runs:
                if self.end_note:
                    print(f"\n{self.end_note}")
                return True
        elif kind == "session.status_terminated":
            print("\n[Session terminated.]")
            return True
        return False

    def confirm(self, event) -> None:
        """Ask the person at the terminal; deny when nobody is there to ask."""
        allowed = False
        with self.approval_lock:
            if sys.stdin.isatty():
                detail = json.dumps(getattr(event, "input", {}), default=str)[:500]
                answer = input(f"\nAllow {event.name} {detail}? [y/N] ").strip().lower()
                allowed = answer in ("y", "yes")
        self.client.with_options(max_retries=10).beta.sessions.events.send(
            self.sid,
            events=[{"type": "user.tool_confirmation", "tool_use_id": event.id,
                     "result": "allow" if allowed else "deny"}],
        )


# ---------------------------------------------------------------- entry point


def main() -> None:
    parser = argparse.ArgumentParser(prog="crew", description=__doc__.splitlines()[0])
    sub = parser.add_subparsers(dest="command", required=True)

    sub.add_parser("seed", help="load knowledge/ into the crew-knowledge memory store")

    new = sub.add_parser("new", help="create a production")
    new.add_argument("slug", help="short id, e.g. koharu-ep05")
    new.add_argument("--title", required=True)
    new.add_argument("--logline", required=True)
    new.add_argument("--format", default="vertical micro drama",
                     help="feature, series episode, ad, vertical micro drama, kids animation, ...")
    new.add_argument("--length", default="90 seconds")
    new.add_argument("--aspect", default="9:16")
    new.add_argument("--look", default="photoreal live action")
    new.add_argument("--language", default="[CONFIRM]")
    new.add_argument("--generator", default="Seedance 2.5 on Higgsfield")
    new.add_argument("--credits", default="[CONFIRM credit ceiling]")
    new.add_argument("--notes", help="anything else the crew must know")

    run = sub.add_parser("run", help="run one phase of a production")
    run.add_argument("slug")
    run.add_argument("phase", choices=list(PHASE_BRIEFS))
    run.add_argument("--scene", type=int, help="scene number (floor and dailies)")
    run.add_argument("--stills", help="folder of generated keyframe stills (dailies)")
    run.add_argument("--attach", nargs="*", help="files for the crew (a draft script, references)")
    run.add_argument("--note", help="a note from you to the Director for this phase")
    run.add_argument("--budget-usd", type=float, help="hard spend cap for this session")
    run.add_argument("--iterations", type=int, default=5,
                     help="max grading passes against the rubric (1-20)")
    run.add_argument("--workspace", default="default",
                     help="Console workspace ID for the trace link")
    run.add_argument("--verbose", action="store_true", help="print messages in full")

    interview = sub.add_parser("interview", help="talk with the Director before work starts")
    interview.add_argument("slug")
    interview.add_argument("--about", help="what this interview covers, e.g. 'episode 3' or 'scene 5'")
    interview.add_argument("--attach", nargs="*", help="your script, treatment, shot list or notes")
    interview.add_argument("--budget-usd", type=float, help="hard spend cap (default $25)")
    interview.add_argument("--turns", action="store_true",
                           help="start the interview one turn at a time (for use from a chat)")
    turn = interview.add_mutually_exclusive_group()
    turn.add_argument("--say", help="your reply in the latest interview")
    turn.add_argument("--say-file", help="a file holding your reply (for long answers)")
    turn.add_argument("--done", action="store_true", help="finish the latest interview")

    for name, helptext in (("connect", "print the command to attach to the latest session"),
                           ("status", "list a production's sessions and their cost")):
        sub.add_parser(name, help=helptext).add_argument("slug")

    ref = sub.add_parser("ref", help="manage a production's reference images")
    ref_sub = ref.add_subparsers(dest="ref_command", required=True)
    ref_add = ref_sub.add_parser("add", help="register reference images (any image, not only keyframes)")
    ref_add.add_argument("slug")
    ref_add.add_argument("files", nargs="+", help=".png, .jpg or .webp files")
    ref_add.add_argument("--kind", required=True, choices=REFERENCE_KINDS)
    ref_add.add_argument("--for", dest="for_", help="who or what it is for, e.g. Mei, kitchen, teapot")
    ref_add.add_argument("--take", help="what the crew should take from it")
    ref_add.add_argument("--ignore", help="what the crew should ignore in it")
    ref_sub.add_parser("list", help="list registered references").add_argument("slug")

    dl = sub.add_parser("download", help="download a session's output files")
    dl.add_argument("slug")
    dl.add_argument("session_id")

    args = parser.parse_args()
    client = anthropic.Anthropic()
    if args.command == "ref":
        {"add": cmd_ref_add, "list": cmd_ref_list}[args.ref_command](client, args)
        return
    commands = {"seed": cmd_seed, "new": cmd_new, "run": cmd_run, "interview": cmd_interview, "connect": cmd_connect,
                "status": cmd_status, "download": cmd_download}
    commands[args.command](client, args)


if __name__ == "__main__":
    main()
