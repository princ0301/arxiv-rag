import pathlib
from langchain_core.documents import Document
from langchain_core.output_parsers import StrOutputParser
from langchain_core.runnables import RunnablePassthrough


def _format_context(documents: list[Document]) -> str:
    parts = []
    for doc in documents:
        m = doc.metadata
        header = f"[{m.get('title', 'Unknown')} | {m.get('authors', '')} | {m.get('date', '')[:4]} | p.{m.get('page', '?')}]"
        parts.append(f"{header}\n{doc.page_content}")
    return "\n\n---\n\n".join(parts)


def _doc_to_source(doc: Document, score: float = 0.0) -> dict:
    m = doc.metadata
    authors_raw = m.get("authors", "")
    authors = [a.strip() for a in authors_raw.split(",")] if authors_raw else []
    return {
        "id": m.get("doc_id", ""),
        "title": m.get("title", "Unknown"),
        "authors": authors,
        "date": m.get("date", ""),
        "page": m.get("page", 1),
        "score": round(score, 3),
        "chunk": doc.page_content[:300],
    }


def build_chain(retriever, reranker, llm, prompt):
    def retrieve_and_rerank(question: str) -> tuple[list[Document], list[dict]]:
        docs = retriever.invoke(question)
        reranked = reranker(question, docs)
        sources = [_doc_to_source(doc) for doc in reranked]
        context = _format_context(reranked)
        return context, sources

    chain = prompt | llm | StrOutputParser()
    return chain, retrieve_and_rerank


async def stream_answer(question: str, chain, retrieve_fn):
    context, sources = retrieve_fn(question)
    async for token in chain.astream({"context": context, "question": question}):
        yield token, None
    yield None, sources