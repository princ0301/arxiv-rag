import json
import uuid
from datetime import datetime, timezone
from db.database import get_conn


def now() -> str:
    return datetime.now(timezone.utc).isoformat()


def create_conversation(title: str) -> dict:
    cid = str(uuid.uuid4())
    ts = now()
    with get_conn() as conn:
        conn.execute(
            "INSERT INTO conversations (id, title, created_at, updated_at) VALUES (?, ?, ?, ?)",
            (cid, title, ts, ts),
        )
    return {"id": cid, "title": title, "created_at": ts, "updated_at": ts}


def get_conversations() -> list[dict]:
    with get_conn() as conn:
        rows = conn.execute(
            "SELECT * FROM conversations ORDER BY updated_at DESC"
        ).fetchall()
    return [dict(r) for r in rows]


def get_conversation(conversation_id: str) -> dict | None:
    with get_conn() as conn:
        row = conn.execute(
            "SELECT * FROM conversations WHERE id = ?", (conversation_id,)
        ).fetchone()
    return dict(row) if row else None


def delete_conversation(conversation_id: str):
    with get_conn() as conn:
        conn.execute("DELETE FROM messages WHERE conversation_id = ?", (conversation_id,))
        conn.execute("DELETE FROM conversations WHERE id = ?", (conversation_id,))


def update_conversation_title(conversation_id: str, title: str):
    with get_conn() as conn:
        conn.execute(
            "UPDATE conversations SET title = ?, updated_at = ? WHERE id = ?",
            (title, now(), conversation_id),
        )


def add_message(conversation_id: str, role: str, content: str, sources: list = None) -> dict:
    mid = str(uuid.uuid4())
    ts = now()
    sources_json = json.dumps(sources) if sources else None
    with get_conn() as conn:
        conn.execute(
            "INSERT INTO messages (id, conversation_id, role, content, sources, created_at) VALUES (?, ?, ?, ?, ?, ?)",
            (mid, conversation_id, role, content, sources_json, ts),
        )
        conn.execute(
            "UPDATE conversations SET updated_at = ? WHERE id = ?",
            (ts, conversation_id),
        )
    return {"id": mid, "conversation_id": conversation_id, "role": role, "content": content, "sources": sources, "created_at": ts}


def get_messages(conversation_id: str) -> list[dict]:
    with get_conn() as conn:
        rows = conn.execute(
            "SELECT * FROM messages WHERE conversation_id = ? ORDER BY created_at ASC",
            (conversation_id,),
        ).fetchall()
    result = []
    for r in rows:
        msg = dict(r)
        msg["sources"] = json.loads(msg["sources"]) if msg["sources"] else None
        result.append(msg)
    return result


def get_recent_messages(conversation_id: str, limit: int = 10) -> list[dict]:
    all_msgs = get_messages(conversation_id)
    return all_msgs[-limit:]