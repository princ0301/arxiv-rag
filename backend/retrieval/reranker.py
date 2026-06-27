from langchain_core.documents import Document
from config.settings import settings

def rerank(query: str, documents: list[Document]) -> list[Document]:
    from sentence_transformers import CrossEncoder

    model = CrossEncoder("BAAI/bge-reranker-base")
    pairs = [[query, doc.page_content] for doc in documents]
    scores = model.predict(pairs)

    scored = sorted(zip(scores, documents), key=lambda x: x[0], reverse=True)
    return [doc for _, doc in scored[: settings.rerank_top_n]]