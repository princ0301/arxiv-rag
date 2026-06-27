import json
from fastapi import APIRouter
from fastapi.responses import StreamingResponse
from pydantic import BaseModel

router = APIRouter()

MEMORY_LIMIT = 10


class ChatRequest(BaseModel):
    query: str
    conversation_id: str | None = None


def _build_history_context(messages: list[dict]) -> list[tuple[str, str]]:
    history = []
    for msg in messages:
        if msg["role"] in ("user", "assistant"):
            history.append((msg["role"], msg["content"]))
    return history


async def chat_stream(query: str, conversation_id: str):
    from api.dependencies import get_chain_and_retriever
    from generation.chain import stream_answer
    from db import crud

    chain, retrieve_fn = get_chain_and_retriever()

    recent = crud.get_recent_messages(conversation_id, limit=MEMORY_LIMIT)
    history = _build_history_context(recent)

    crud.add_message(conversation_id, "user", query)

    full_answer = ""
    final_sources = []

    async for token, sources in stream_answer(query, chain, retrieve_fn, history):
        if token is not None:
            full_answer += token
            yield f"data: {json.dumps({'type': 'token', 'value': token})}\n\n"
        if sources is not None:
            final_sources = sources
            yield f"data: {json.dumps({'type': 'sources', 'value': sources})}\n\n"

    crud.add_message(conversation_id, "assistant", full_answer, final_sources)

    if len(recent) == 0:
        title = query[:60]
        crud.update_conversation_title(conversation_id, title)

    yield "data: [DONE]\n\n"


@router.post("/stream")
async def stream(request: ChatRequest):
    from db import crud

    if request.conversation_id:
        conv = crud.get_conversation(request.conversation_id)
        if not conv:
            conv = crud.create_conversation(request.query[:60])
    else:
        conv = crud.create_conversation(request.query[:60])

    conversation_id = conv["id"]

    return StreamingResponse(
        chat_stream(request.query, conversation_id),
        media_type="text/event-stream",
        headers={
            "Cache-Control": "no-cache",
            "X-Accel-Buffering": "no",
            "X-Conversation-Id": conversation_id,
        },
    )