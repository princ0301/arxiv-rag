from langchain_core.documents import Document
from langchain_core.output_parsers import StrOutputParser
from langchain_core.prompts import ChatPromptTemplate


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
        "score": score,
        "chunk": doc.page_content[:300],
    }


def build_chain(retriever, reranker, llm, prompt):
    chain = prompt | llm | StrOutputParser()

    def retrieve_and_rerank(question: str) -> tuple[str, list[dict]]:
        docs = retriever.invoke(question)
        reranked_docs, scores = reranker(question, docs)
        sources = [_doc_to_source(doc, score) for doc, score in zip(reranked_docs, scores)]
        context = _format_context(reranked_docs)
        return context, sources

    return chain, retrieve_and_rerank


async def stream_answer(question: str, chain, retrieve_fn, history: list[tuple] = None):
    from langchain_core.messages import HumanMessage, AIMessage

    context, sources = retrieve_fn(question)

    messages = []
    if history:
        for role, content in history[:-1]:
            if role == "user":
                messages.append(HumanMessage(content=content))
            elif role == "assistant":
                messages.append(AIMessage(content=content))

    async for token in chain.astream({
        "context": context,
        "question": question,
        "history": messages,
    }):
        yield token, None

    yield None, sources