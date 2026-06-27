import json
import pathlib
import re


GENERATE_PROMPT = """You are evaluating a RAG system built on ArXiv papers.

Given the following paper chunk, generate {n} diverse questions that can be answered using ONLY this chunk.
For each question, also provide the ground truth answer based solely on the chunk.

Paper chunk:
{chunk}

Respond in valid JSON only, no markdown, no explanation:
[
  {{"question": "...", "ground_truth": "...", "doc_id": "{doc_id}"}},
  ...
]"""


def generate_eval_dataset(llm, documents: list, n_per_doc: int = 2, total: int = 50) -> list[dict]:
    import random
    sampled = random.sample(documents, min(total // n_per_doc, len(documents)))
    dataset = []

    for doc in sampled:
        if len(dataset) >= total:
            break
        chunk = doc.page_content[:800]
        doc_id = doc.metadata.get("doc_id", "unknown")

        prompt = GENERATE_PROMPT.format(n=n_per_doc, chunk=chunk, doc_id=doc_id)
        try:
            response = llm.invoke(prompt)
            text = response.content.strip()
            text = re.sub(r"```json|```", "", text).strip()
            pairs = json.loads(text)
            for pair in pairs:
                pair["doc_id"] = doc_id
                pair["source_chunk"] = chunk
            dataset.extend(pairs[:n_per_doc])
        except Exception:
            continue

    return dataset


def save_eval_dataset(dataset: list[dict], path: str):
    pathlib.Path(path).parent.mkdir(parents=True, exist_ok=True)
    pathlib.Path(path).write_text(json.dumps(dataset, indent=2))


def load_eval_dataset(path: str) -> list[dict]:
    p = pathlib.Path(path)
    if not p.exists():
        return []
    return json.loads(p.read_text())