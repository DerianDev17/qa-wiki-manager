from datetime import datetime

from fastapi import APIRouter, Depends, HTTPException, Query, Response, status
from sqlalchemy.orm import Session, selectinload

from app.database import get_db
from app.models import ChatConversation, ChatMessage, User
from app.routers.auth import get_current_active_user
from app.schemas.chat import (
    ChatConversationCreate,
    ChatConversationResponse,
    ChatConversationSummary,
    ChatMessageCreate,
    ChatMessageResponse,
)


router = APIRouter(prefix="/api/chat", tags=["chat"])
DEFAULT_CONVERSATION_TITLE = "Nueva conversación"
AUTO_TITLE_LENGTH = 80


def _owned_conversation(
    db: Session,
    conversation_id: int,
    user_id: int,
    *,
    load_messages: bool = False,
) -> ChatConversation:
    query = db.query(ChatConversation).filter(
        ChatConversation.id == conversation_id,
        ChatConversation.user_id == user_id,
    )
    if load_messages:
        query = query.options(selectinload(ChatConversation.messages))
    conversation = query.first()
    if conversation is None:
        raise HTTPException(status_code=404, detail="Conversación no encontrada")
    return conversation


def _message_title(content: str) -> str:
    compact = " ".join(content.split())
    if len(compact) <= AUTO_TITLE_LENGTH:
        return compact
    return f"{compact[: AUTO_TITLE_LENGTH - 1].rstrip()}…"


@router.get("/conversations", response_model=list[ChatConversationSummary])
def list_conversations(
    limit: int = Query(50, ge=1, le=100),
    current_user: User = Depends(get_current_active_user),
    db: Session = Depends(get_db),
):
    return (
        db.query(ChatConversation)
        .filter(ChatConversation.user_id == current_user.id)
        .order_by(ChatConversation.updated_at.desc(), ChatConversation.id.desc())
        .limit(limit)
        .all()
    )


@router.post(
    "/conversations",
    response_model=ChatConversationResponse,
    status_code=status.HTTP_201_CREATED,
)
def create_conversation(
    data: ChatConversationCreate,
    current_user: User = Depends(get_current_active_user),
    db: Session = Depends(get_db),
):
    conversation = ChatConversation(
        user_id=current_user.id,
        title=data.title or DEFAULT_CONVERSATION_TITLE,
    )
    db.add(conversation)
    db.commit()
    db.refresh(conversation)
    return conversation


@router.get(
    "/conversations/{conversation_id}",
    response_model=ChatConversationResponse,
)
def get_conversation(
    conversation_id: int,
    current_user: User = Depends(get_current_active_user),
    db: Session = Depends(get_db),
):
    return _owned_conversation(
        db,
        conversation_id,
        current_user.id,
        load_messages=True,
    )


@router.post(
    "/conversations/{conversation_id}/messages",
    response_model=ChatMessageResponse,
    status_code=status.HTTP_201_CREATED,
)
def create_message(
    conversation_id: int,
    data: ChatMessageCreate,
    current_user: User = Depends(get_current_active_user),
    db: Session = Depends(get_db),
):
    conversation = _owned_conversation(db, conversation_id, current_user.id)
    message = ChatMessage(
        conversation_id=conversation.id,
        role=data.role,
        content=data.content,
        context_label=data.context_label,
        supported=data.supported,
    )
    db.add(message)

    if data.role == "user" and conversation.title == DEFAULT_CONVERSATION_TITLE:
        conversation.title = _message_title(data.content)
    conversation.updated_at = datetime.utcnow()

    db.commit()
    db.refresh(message)
    return message


@router.delete(
    "/conversations/{conversation_id}",
    status_code=status.HTTP_204_NO_CONTENT,
)
def delete_conversation(
    conversation_id: int,
    current_user: User = Depends(get_current_active_user),
    db: Session = Depends(get_db),
):
    conversation = _owned_conversation(db, conversation_id, current_user.id)
    db.delete(conversation)
    db.commit()
    return Response(status_code=status.HTTP_204_NO_CONTENT)
