"""AI Agent Customer Care API"""
from fastapi import APIRouter, Depends, HTTPException, Body
from pydantic import BaseModel, Field
from typing import List, Optional, Dict
from sqlalchemy.orm import Session
from datetime import datetime

from ..main import get_db, get_current_user, User
from ...services.ai_agent import chatbot

router = APIRouter(prefix="/ai-agent", tags=["AI Agent"])


class ChatMessage(BaseModel):
    role: str = Field(..., description="'user' or 'assistant'")
    content: str


class ChatRequest(BaseModel):
    message: str = Field(..., min_length=1, max_length=2000)
    context: Optional[List[ChatMessage]] = None


class ChatResponse(BaseModel):
    response: str
    timestamp: datetime


class ChatHistoryItem(BaseModel):
    id: int
    user_id: int
    message: str
    response: str
    created_at: datetime

    class Config:
        from_attributes = True


# In-memory storage for demo (replace with DB in production)
_chat_sessions: Dict[int, List[Dict]] = {}


@router.post("/chat", response_model=ChatResponse, summary="Chat with AI support agent")
async def chat_with_agent(
    request: ChatRequest,
    user=Depends(get_current_user),
    db: Session = Depends(get_db)
):
    """Chat with AI customer support agent"""
    # Build context
    context = []
    if request.context:
        context = [{"role": m.role, "content": m.content} for m in request.context]

    # Get response from chatbot
    response_text = await chatbot.chat(request.message, context)

    # Store in session history
    user_sessions = _chat_sessions.setdefault(user.id, [])
    user_sessions.append({
        "user_message": request.message,
        "agent_response": response_text,
        "timestamp": datetime.utcnow().isoformat()
    })

    # Keep only last 50 messages
    if len(user_sessions) > 50:
        _chat_sessions[user.id] = user_sessions[-50:]

    return ChatResponse(response=response_text, timestamp=datetime.utcnow())


@router.get("/history", response_model=List[ChatHistoryItem], summary="Get chat history")
async def get_chat_history(
    user=Depends(get_current_user),
    db: Session = Depends(get_db)
):
    """Get user's chat history with AI agent"""
    history = _chat_sessions.get(user.id, [])
    return [
        ChatHistoryItem(
            id=i,
            user_id=user.id,
            message=msg["user_message"],
            response=msg["agent_response"],
            created_at=datetime.fromisoformat(msg["timestamp"])
        )
        for i, msg in enumerate(history)
    ]


@router.post("/feedback", summary="Submit feedback for AI response")
async def submit_feedback(
    message_id: int = Body(...),
    rating: int = Body(..., ge=1, le=5),  # 1-5 stars
    comment: Optional[str] = Body(None),
    user=Depends(get_current_user),
    db: Session = Depends(get_db)
):
    """Submit feedback on AI agent response (for RLHF training)"""
    # In production: store in DB for training data
    return {"message": "Feedback recorded, thank you!"}


# Admin endpoints for AI agent management
@router.get("/admin/metrics", summary="Get AI agent metrics (admin)")
async def get_agent_metrics(
    user=Depends(get_current_user),
    db: Session = Depends(get_db)
):
    if user.role.value != "admin":
        raise HTTPException(403, "Admin only")

    total_sessions = len(_chat_sessions)
    total_messages = sum(len(msgs) for msgs in _chat_sessions.values())
    return {
        "total_sessions": total_sessions,
        "total_messages": total_messages,
        "avg_messages_per_session": total_messages / total_sessions if total_sessions else 0
    }