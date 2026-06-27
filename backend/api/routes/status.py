from fastapi import APIRouter
from config.settings import settings
from vectorstore.store import get_doc_count

router = APIRouter()

@router.get("/")
def status():
    return {
        "provider": settings.llm_provider,
        "model": getattr(settings, f"{settings.llm_provider}_model", "unknown"),
        "collection": settings.qdrant_collection,
        "doc_count": get_doc_count(),
        "status": "ready",
    }