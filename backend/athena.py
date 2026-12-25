"""Select auditable, non-exercise game options until activity review is complete."""
import json
from pathlib import Path
from typing import Literal
from pydantic import BaseModel, ConfigDict

ROOT = Path(__file__).resolve().parents[1]
Mode = Literal["keyboard", "camera", "rest"]

class Preferences(BaseModel):
    adult: bool
    preference: Mode
    camera_allowed: bool = False

class Selection(BaseModel):
    model_config = ConfigDict(extra="forbid")
    primary: Mode
    alternative: Mode

def material():
    record = json.loads((ROOT / "research/validated/general_context.json").read_text())
    sources = json.loads((ROOT / "research/raw/research_sources.json").read_text())["sources"]
    claim = record["claims"][0]
    return {"text":claim["text"], "sources":[{"id":s["source_id"], "url":s["url"]} for s in sources if s["source_id"] in claim["sources"]]}

OPTIONS = {"keyboard":"Use the action button or Space to choose a landmark.",
           "camera":"Opt in to the local pointer to select landmarks.",
           "rest":"Pause and explore the field library at your own pace."}
