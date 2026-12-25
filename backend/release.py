from fastapi import FastAPI
from fastapi.staticfiles import StaticFiles
from contextlib import asynccontextmanager
from backend.app import app
from backend import worlds

@asynccontextmanager
async def lifespan(server):
    worlds.meta.create_all(worlds.engine)
    yield

server = FastAPI(lifespan=lifespan)
server.mount("/api", app)
server.mount("/", StaticFiles(directory="dist", html=True), name="web")
