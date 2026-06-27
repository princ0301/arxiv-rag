import arxiv
import pathlib
import json
import shutil
from urllib.request import Request, urlopen


def download_pdf(result, pdf_path: pathlib.Path):
    if hasattr(result, "download_pdf"):
        result.download_pdf(dirpath=str(pdf_path.parent), filename=pdf_path.name)
        return

    if not result.pdf_url:
        raise ValueError(f"No PDF URL found for {result.entry_id}")

    request = Request(result.pdf_url, headers={"User-Agent": "arxiv-rag/0.1"})
    with urlopen(request, timeout=60) as response, pdf_path.open("wb") as pdf_file:
        shutil.copyfileobj(response, pdf_file)


def fetch_papers(query: str, max_results: int, data_dir: str) -> list[dict]:
    pathlib.Path(data_dir).mkdir(parents=True, exist_ok=True)

    client = arxiv.Client()
    search = arxiv.Search(
        query=query,
        max_results=max_results,
        sort_by=arxiv.SortCriterion.Relevance,
    )

    papers = []
    for result in client.results(search):
        arxiv_id = result.entry_id.split("/")[-1]
        pdf_path = pathlib.Path(data_dir) / f"{arxiv_id}.pdf"

        if not pdf_path.exists():
            download_pdf(result, pdf_path)

        meta = {
            "doc_id": arxiv_id,
            "title": result.title,
            "authors": [a.name for a in result.authors],
            "date": result.published.strftime("%Y-%m-%d"),
            "pdf_path": str(pdf_path),
        }
        papers.append(meta)

    meta_path = pathlib.Path(data_dir) / "metadata.json"
    existing = []
    if meta_path.exists():
        existing = json.loads(meta_path.read_text())

    existing_ids = {p["doc_id"] for p in existing}
    new_papers = [p for p in papers if p["doc_id"] not in existing_ids]
    meta_path.write_text(json.dumps(existing + new_papers, indent=2))

    return papers
