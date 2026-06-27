import json
from fastapi import APIRouter
from fastapi.responses import StreamingResponse
from pydantic import BaseModel

router = APIRouter()


class ChatRequest(BaseModel):
    query: str


async def chat_stream(query: str):
    from api.dependencies import get_chain_and_retriever
    from generation.chain import stream_answer

    chain, retrieve_fn = get_chain_and_retriever()

    async for token, sources in stream_answer(query, chain, retrieve_fn):
        if token is not None:
            yield f"data: {json.dumps({'type': 'token', 'value': token})}\n\n"
        if sources is not None:
            yield f"data: {json.dumps({'type': 'sources', 'value': sources})}\n\n"

    yield "data: [DONE]\n\n"


@router.post("/stream")
async def stream(request: ChatRequest):
    return StreamingResponse(
        chat_stream(request.query),
        media_type="text/event-stream",
        headers={
            "Cache-Control": "no-cache",
            "X-Accel-Buffering": "no",
        },
    )