from fastapi import APIRouter, HTTPException
from pydantic import BaseModel
from db import crud

router = APIRouter()


class CreateConversationRequest(BaseModel):
    title: str = "New conversation"


@router.get("/")
def list_conversations():
    return crud.get_conversations()


@router.post("/")
def create_conversation(request: CreateConversationRequest):
    return crud.create_conversation(request.title)


@router.get("/{conversation_id}")
def get_conversation(conversation_id: str):
    conv = crud.get_conversation(conversation_id)
    if not conv:
        raise HTTPException(status_code=404, detail="Conversation not found")
    return conv


@router.get("/{conversation_id}/messages")
def get_messages(conversation_id: str):
    return crud.get_messages(conversation_id)


@router.delete("/{conversation_id}")
def delete_conversation(conversation_id: str):
    crud.delete_conversation(conversation_id)
    return {"deleted": conversation_id}