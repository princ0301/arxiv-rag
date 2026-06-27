from langchain_core.documents import Document


def recall_at_k(question: str, doc_id: str, retriever, k: int = 5) -> float:
    try:
        results = retriever.invoke(question)
        retrieved_ids = [doc.metadata.get("doc_id", "") for doc in results[:k]]
        return 1.0 if doc_id in retrieved_ids else 0.0
    except Exception:
        return 0.0


def mean_reciprocal_rank(question: str, doc_id: str, retriever) -> float:
    try:
        results = retriever.invoke(question)
        for rank, doc in enumerate(results, start=1):
            if doc.metadata.get("doc_id", "") == doc_id:
                return 1.0 / rank
        return 0.0
    except Exception:
        return 0.0


FAITHFULNESS_PROMPT = """You are evaluating whether an AI answer is faithful to the given context.

Context:
{context}

Answer:
{answer}

Is the answer fully supported by the context? Score from 0.0 to 1.0.
- 1.0 = fully grounded, no hallucination
- 0.5 = partially grounded
- 0.0 = contradicts or ignores context

Respond with a single float number only."""


RELEVANCE_PROMPT = """You are evaluating whether an AI answer is relevant to the question asked.

Question:
{question}

Answer:
{answer}

Does the answer address the question? Score from 0.0 to 1.0.
- 1.0 = fully answers the question
- 0.5 = partially answers
- 0.0 = does not answer

Respond with a single float number only."""


def faithfulness_score(context: str, answer: str, llm) -> float:
    try:
        prompt = FAITHFULNESS_PROMPT.format(context=context[:1500], answer=answer)
        response = llm.invoke(prompt)
        return float(response.content.strip())
    except Exception:
        return 0.0


def relevance_score(question: str, answer: str, llm) -> float:
    try:
        prompt = RELEVANCE_PROMPT.format(question=question, answer=answer)
        response = llm.invoke(prompt)
        return float(response.content.strip())
    except Exception:
        return 0.0


def run_retrieval_metrics(dataset: list[dict], retriever, k: int = 5) -> dict:
    recall_scores = []
    mrr_scores = []

    for item in dataset:
        r = recall_at_k(item["question"], item["doc_id"], retriever, k)
        m = mean_reciprocal_rank(item["question"], item["doc_id"], retriever)
        recall_scores.append(r)
        mrr_scores.append(m)

    return {
        f"recall@{k}": round(sum(recall_scores) / len(recall_scores), 3) if recall_scores else 0.0,
        "mrr": round(sum(mrr_scores) / len(mrr_scores), 3) if mrr_scores else 0.0,
    }


def run_generation_metrics(dataset: list[dict], chain, retrieve_fn, llm) -> dict:
    from generation.chain import stream_answer
    import asyncio

    faithfulness_scores = []
    relevance_scores = []

    async def evaluate_one(item):
        context, _ = retrieve_fn(item["question"])
        full_answer = ""
        async for token, _ in stream_answer(item["question"], chain, retrieve_fn):
            if token:
                full_answer += token
        f = faithfulness_score(context, full_answer, llm)
        r = relevance_score(item["question"], full_answer, llm)
        return f, r

    for item in dataset:
        try:
            f, r = asyncio.run(evaluate_one(item))
            faithfulness_scores.append(f)
            relevance_scores.append(r)
        except Exception:
            faithfulness_scores.append(0.0)
            relevance_scores.append(0.0)

    return {
        "faithfulness": round(sum(faithfulness_scores) / len(faithfulness_scores), 3) if faithfulness_scores else 0.0,
        "answer_relevance": round(sum(relevance_scores) / len(relevance_scores), 3) if relevance_scores else 0.0,
    }