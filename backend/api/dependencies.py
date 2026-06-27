from config.settings import settings

def get_status():
    return {
        "provider": settings.llm_provider,
        "model": getattr(settings, f"{settings.llm_provider}_model", "unknown"),
        "collection": settings.qdrant_collection,
        "doc_count": 0,
        "status": "ready",
    }