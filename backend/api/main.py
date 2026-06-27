from fastapi import FastAPI
from fastapi.middleware.cors import CORSMiddleware
from api.routes import chat, ingest, status, papers, eval

app = FastAPI(title="arxiv-rag", version="0.1.0")

app.add_middleware(
    CORSMiddleware,
    allow_origins=["http://localhost:5173"],
    allow_methods=["*"],
    allow_headers=["*"],
)

app.include_router(chat.router, prefix="/chat", tags=["chat"])
app.include_router(ingest.router, prefix="/ingest", tags=["ingest"])
app.include_router(status.router, prefix="/status", tags=["status"])
app.include_router(papers.router, prefix="/papers", tags=["papers"])
app.include_router(eval.router, prefix="/eval", tags=["eval"])