from pathlib import Path
from fastapi import FastAPI, HTTPException
from fastapi.staticfiles import StaticFiles
from pydantic import BaseModel, Field
from analyzer import analyse

app = FastAPI(title="BriefReady")


class Request(BaseModel):
    text: str = Field(max_length=5000)


@app.post("/api/analyse")
def analyse_request(req: Request):
    if not req.text.strip():
        raise HTTPException(422, "Paste a project request first.")
    return analyse(req.text)  # processed in memory; never stored or logged


dist = Path(__file__).parent.parent / "frontend" / "dist"
if dist.exists():
    app.mount("/", StaticFiles(directory=dist, html=True))
