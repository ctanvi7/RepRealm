from typing import Literal

from pydantic import BaseModel, ConfigDict, Field

# Only claim-reviewed IDs may enter this registry. Research/raw is intentionally separate.
APPROVED = frozenset()

def eligible(activity_id: str, adult: bool, preferences_known: bool) -> bool:
    return adult and preferences_known and activity_id in APPROVED and activity_id not in {"ACT-004", "ACT-012"}

class AtlasConfig(BaseModel):
    model_config = ConfigDict(extra="forbid")
    chapter: int = Field(ge=0, le=4)
    sky: Literal["dawn", "lagoon", "twilight"]
    companion: Literal["amber", "jade", "opal"]
    route: Literal["beacon", "archive", "harbour"]

class AtlasRequest(BaseModel):
    chapter: int = Field(ge=0, le=4)
    theme: Literal["discovery", "restoration", "exploration"]
