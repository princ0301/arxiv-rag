import json
import pathlib
from fastapi import APIRouter
from config.settings import settings

router = APIRouter()


@router.get("/")
def list_papers():
    meta_path = pathlib.Path(settings.data_dir) / "metadata.json"
    if not meta_path.exists():
        return []
    papers = json.loads(meta_path.read_text())
    return [
        {
            "doc_id": p["doc_id"],
            "title": p["title"],
            "authors": p["authors"][:3],
            "date": p["date"],
        }
        for p in papers
    ]