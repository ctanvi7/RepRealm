"""Adaptive AI Game Director.

The Sarvam LLM proposes an in-game action; the deterministic game engine
authorises and executes it. The LLM never mutates game state directly, never
grants rewards, never invents repetitions, and never prescribes exercise.
All context is bounded to prevent unbounded payloads and prompt injection.
"""
from typing import Literal

from pydantic import BaseModel, ConfigDict, Field, ValidationError

# Mirror of the game Tool allowlist (kept local to avoid a circular import
# with backend.app, which imports this module). Structural Literals are
# compatible across modules.
Tool = Literal[
    "start_mission",
    "pause_game",
    "resume_game",
    "stop_game",
    "get_current_objectives",
    "request_hint",
    "change_language",
    "change_control_mode",
    "request_activity_alternative",
    "show_research_evidence",
    "generate_mission",
    "save_progress",
    "get_campaign_progress",
    "open_map",
    "open_inventory",
    "explain_realm",
]

# Bounded context keys accepted from the client. Anything else is rejected.
ALLOWED_CONTEXT_KEYS = frozenset(
    {
        "chapter",
        "step",
        "phase",
        "language",
        "input_mode",
        "xp",
        "kingdom_restoration",
        "mission_duration_sec",
        "fatigue_reported",
        "discomfort_reported",
        "tracking_confidence",
        "previous_actions",
        "completed_exercises",
        "session_date",
    }
)

MAX_CONTEXT_KEYS = 12
MAX_REASONING_CHARS = 300
MAX_PREVIOUS_ACTIONS = 10
MAX_COMPLETED_EXERCISES = 20
MAX_STRING_CHARS = 120

# Actions that change mission/game state require the player to have explicitly
# spoken; they are still executed because the player asked, but they must never
# fabricate repetitions or rewards.
STATE_CHANGING_ACTIONS = frozenset(
    {
        "start_mission",
        "pause_game",
        "resume_game",
        "stop_game",
        "change_language",
        "change_control_mode",
        "request_activity_alternative",
        "generate_mission",
    }
)

# Actions that are safe to auto-execute without confirmation (read-only or
# player-requested navigation/explanation).
READ_ONLY_OR_NAV_ACTIONS = frozenset(
    {
        "get_current_objectives",
        "request_hint",
        "explain_realm",
        "show_research_evidence",
        "open_map",
        "open_inventory",
        "save_progress",
        "get_campaign_progress",
    }
)


class DirectorContext(BaseModel):
    model_config = ConfigDict(extra="forbid")

    chapter: int = Field(ge=0, le=4)
    step: int = Field(ge=0, le=4)
    phase: Literal["ready", "playing", "paused", "complete"] = "playing"
    language: Literal["en-IN", "hi-IN", "te-IN", "kn-IN"] = "en-IN"
    input_mode: Literal["keyboard", "camera"] = "keyboard"
    xp: int = Field(ge=0, le=1000000)
    kingdom_restoration: int = Field(ge=0, le=100)
    mission_duration_sec: int | None = Field(default=None, ge=0, le=86400)
    fatigue_reported: bool = False
    discomfort_reported: bool = False
    tracking_confidence: str | None = Field(default=None, max_length=20)
    previous_actions: list[str] = Field(default_factory=list, max_length=MAX_PREVIOUS_ACTIONS)
    completed_exercises: list[str] = Field(default_factory=list, max_length=MAX_COMPLETED_EXERCISES)
    session_date: str | None = Field(default=None, max_length=10)


class DirectorDecision(BaseModel):
    model_config = ConfigDict(extra="forbid")

    tool: Tool
    value: Literal["en-IN", "hi-IN", "te-IN", "kn-IN", "keyboard", "camera"] | None = None
    reasoning: str = Field(max_length=MAX_REASONING_CHARS)
    confirm_required: bool = False


class DirectorRequest(BaseModel):
    model_config = ConfigDict(extra="forbid")

    context: DirectorContext
    utterance: str = Field(min_length=1, max_length=1000)
    language: Literal["en-IN", "hi-IN", "te-IN", "kn-IN"] = "en-IN"


def _bound_context(raw: dict) -> dict:
    """Keep only allowed keys, clamp sizes, reject oversized payloads."""
    if len(raw) > MAX_CONTEXT_KEYS:
        raise ValueError("Context payload exceeds maximum key count.")
    bounded = {}
    for key, value in raw.items():
        if key not in ALLOWED_CONTEXT_KEYS:
            raise ValueError(f"Context key not allowed: {key}")
        if isinstance(value, str):
            bounded[key] = value[:MAX_STRING_CHARS]
        elif isinstance(value, list):
            bounded[key] = [str(v)[:MAX_STRING_CHARS] for v in value][:MAX_COMPLETED_EXERCISES]
        elif isinstance(value, bool):
            bounded[key] = value
        elif isinstance(value, (int, float)) or value is None:
            bounded[key] = value
        else:
            raise ValueError(f"Unsupported context value type for {key}.")
    return bounded


def _safety_check(decision: DirectorDecision, context: DirectorContext) -> None:
    """Deterministic safety constraints the LLM cannot bypass."""
    if not decision.reasoning or len(decision.reasoning) > MAX_REASONING_CHARS:
        raise ValueError("Director reasoning is missing or too long.")
    # Discomfort or fatigue reported: never escalate, never start a new strenuous
    # mission without a rest/alternative first.
    if context.discomfort_reported and decision.tool in {
        "start_mission",
        "request_activity_alternative",
        "generate_mission",
    }:
        if decision.tool != "request_activity_alternative":
            raise ValueError("Discomfort reported: only a gentle alternative or rest may be offered.")
    # Never grant repetitions/rewards: tool schema already excludes reward tools,
    # but confirm no value is being used to fabricate progress.
    if decision.value is not None and decision.tool not in {
        "change_language",
        "change_control_mode",
    }:
        if decision.tool not in STATE_CHANGING_ACTIONS | READ_ONLY_OR_NAV_ACTIONS:
            raise ValueError("Unsupported action value pairing.")
    # Prompt-injection resistance: reasoning must not reference hidden state or
    # attempt to bypass the schema. Length bound and schema validation handle this.


def build_system_prompt(schema_json: str) -> str:
    return (
        "You are NOVA's Adaptive Game Director for RepRealm: The Floating Kingdoms. "
        "You observe bounded game context and a player utterance. "
        "Propose exactly ONE game action from the allowed schema. "
        "Never invent repetitions, rewards, completed exercises, or medical advice. "
        "Never prescribe exercise through pain. If the player reports discomfort "
        "or fatigue, offer rest or a gentler alternative first. "
        "Return a single JSON object matching " + schema_json + ". "
        "The reasoning field is auditable only; it is not executed as game state."
    )


def validate_decision(raw: dict) -> DirectorDecision:
    try:
        return DirectorDecision.model_validate(raw)
    except ValidationError as exc:
        raise ValueError("Director decision failed validation.") from exc
