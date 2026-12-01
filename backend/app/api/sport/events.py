"""Sport Events API - Get live odds, upcoming matches"""
from fastapi import APIRouter, Depends, HTTPException, Query
from sqlalchemy.orm import Session
from sqlalchemy import and_, or_
from typing import List, Optional
from datetime import datetime, timedelta

from ..main import get_db
from ..models.sport import SportEvent, SportType, EventStatus

router = APIRouter(prefix="/sport/events", tags=["Sport Events"])


@router.get("", summary="List sport events")
async def list_events(
    sport: Optional[str] = Query(None, description="Filter by sport type"),
    status: Optional[str] = Query(None, description="Filter by status"),
    limit: int = Query(50, ge=1, le=200),
    offset: int = Query(0, ge=0),
    db: Session = Depends(get_db)
):
    """Get list of sport events with odds"""
    query = db.query(SportEvent)

    if sport:
        try:
            sport_enum = SportType(sport.lower())
            query = query.filter(SportEvent.sport == sport_enum)
        except ValueError:
            raise HTTPException(400, f"Invalid sport type: {sport}")

    if status:
        try:
            status_enum = EventStatus(status.lower())
            query = query.filter(SportEvent.status == status_enum)
        except ValueError:
            raise HTTPException(400, f"Invalid status: {status}")

    # Default: show upcoming + live
    query = query.filter(
        or_(
            SportEvent.status == EventStatus.UPCOMING,
            SportEvent.status == EventStatus.LIVE
        )
    ).order_by(SportEvent.start_time)

    events = query.offset(offset).limit(limit).all()

    return [
        {
            "id": e.id,
            "name": e.name,
            "sport": e.sport.value,
            "start_time": e.start_time.isoformat() if e.start_time else None,
            "end_time": e.end_time.isoformat() if e.end_time else None,
            "status": e.status.value,
            "odds": e.odds  # JSON string
        }
        for e in events
    ]


@router.get("/{event_id}", summary="Get event details with live odds")
async def get_event(event_id: int, db: Session = Depends(get_db)):
    """Get single event details"""
    event = db.query(SportEvent).filter(SportEvent.id == event_id).first()
    if not event:
        raise HTTPException(404, "Event not found")

    return {
        "id": event.id,
        "name": event.name,
        "sport": event.sport.value,
        "start_time": event.start_time.isoformat() if event.start_time else None,
        "end_time": event.end_time.isoformat() if event.end_time else None,
        "status": event.status.value,
        "odds": event.odds
    }


@router.get("/live/now", summary="Get currently live events")
async def get_live_events(db: Session = Depends(get_db)):
    """Get events currently in live status"""
    now = datetime.utcnow()
    events = db.query(SportEvent).filter(
        and_(
            SportEvent.status == EventStatus.LIVE,
            SportEvent.start_time <= now
        )
    ).order_by(SportEvent.start_time).all()

    return [
        {
            "id": e.id,
            "name": e.name,
            "sport": e.sport.value,
            "start_time": e.start_time.isoformat() if e.start_time else None,
            "odds": e.odds
        }
        for e in events
    ]