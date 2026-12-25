"""Device-owned remote checkpoints. Only adventure state leaves the browser."""
import hashlib
import os
from typing import Literal

from fastapi import APIRouter, Header, HTTPException
from pydantic import BaseModel, Field, model_validator
from sqlalchemy import Column, Integer, MetaData, String, Table, Text, create_engine, insert, select, update
from sqlalchemy.exc import IntegrityError

router = APIRouter()
engine = create_engine(os.getenv("DATABASE_URL", "sqlite:///./reprealm.db"))
meta = MetaData()
worlds = Table("worlds", meta, Column("owner", String(64), primary_key=True),
               Column("version", Integer, nullable=False), Column("data", Text, nullable=False))
artifacts = ["Sky crystal", "Verdant compass", "Royal sigil", "Cloud lens", "Founder’s prism"]

class World(BaseModel):
    chapter: int = Field(ge=0, le=4)
    step: int = Field(ge=0, le=4)
    phase: Literal["ready", "playing", "paused", "complete"]
    inventory: list[str] = Field(max_length=5)
    history: list[int] = Field(max_length=5)

    @model_validator(mode="after")
    def check_progress(self):
        count = self.chapter + int(self.phase == "complete")
        if ((self.step == 4) != (self.phase == "complete") or self.inventory != artifacts[:count]
                or self.history != list(range(count))):
            raise ValueError("Inconsistent campaign progress")
        return self

class Checkpoint(BaseModel):
    version: int = Field(ge=0)
    world: World

def owner_key(token):
    if len(token) != 64 or any(c not in "0123456789abcdef" for c in token):
        raise HTTPException(401, "A valid device credential is required.")
    return hashlib.sha256(token.encode()).hexdigest()

@router.get("/world", response_model=Checkpoint)
def read_world(x_world_key: str = Header(default="")):
    owner = owner_key(x_world_key)
    with engine.connect() as conn:
        row = conn.execute(select(worlds).where(worlds.c.owner == owner)).first()
    if row is None:
        raise HTTPException(404, "No remote checkpoint for this device.")
    return Checkpoint(version=row.version, world=World.model_validate_json(row.data))

@router.post("/world", response_model=Checkpoint)
def write_world(body: Checkpoint, x_world_key: str = Header(default="")):
    owner = owner_key(x_world_key)
    version = body.version + 1
    values = {"version": version, "data": body.world.model_dump_json()}
    try:
        with engine.begin() as conn:
            if body.version == 0:
                conn.execute(insert(worlds).values(owner=owner, **values))
            else:
                query = update(worlds).where(worlds.c.owner == owner, worlds.c.version == body.version)
                if conn.execute(query.values(**values)).rowcount != 1:
                    raise HTTPException(409, "Checkpoint changed. Load the latest checkpoint first.")
    except IntegrityError as exc:
        raise HTTPException(409, "Checkpoint already exists. Load the latest checkpoint first.") from exc
    return Checkpoint(version=version, world=body.world)
