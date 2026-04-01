from __future__ import annotations

from fastapi import APIRouter, Depends, Query

from app.dependencies import get_current_user
from app.repository import list_message_logs, send_manual_messages
from app.schemas import MessageLog, MessageSendRequest

router = APIRouter(prefix="/api/messages", tags=["messages"], dependencies=[Depends(get_current_user)])


@router.get("", response_model=list[MessageLog])
def get_messages(
    worker_id: str | None = Query(default=None),
    message_type: str | None = Query(default=None),
) -> list[MessageLog]:
    return list_message_logs(worker_id=worker_id, message_type=message_type)


@router.post("/send", response_model=list[MessageLog])
def post_messages(payload: MessageSendRequest) -> list[MessageLog]:
    return send_manual_messages(payload.worker_ids, payload.message_type, payload.body)
