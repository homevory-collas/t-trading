"""Sport related ORM models"""
from sqlalchemy import Column, Integer, String, DateTime, Float, Boolean, ForeignKey, Enum as SQLEnum
from datetime import datetime
import enum
from . import Base

class SportType(str, enum.Enum):
    FOOTBALL = "football"
    BASKETBALL = "basketball"
    TENNIS = "tennis"
    E_SPORTS = "esports"

class EventStatus(str, enum.Enum):
    UPCOMING = "upcoming"
    LIVE = "live"
    CLOSED = "closed"
    CANCELLED = "cancelled"

class SportEvent(Base):
    __tablename__ = "sport_events"
    id = Column(Integer, primary_key=True, index=True)
    name = Column(String(128), nullable=False)
    sport = Column(SQLEnum(SportType), nullable=False)
    start_time = Column(DateTime, nullable=False)
    end_time = Column(DateTime, nullable=True)
    status = Column(SQLEnum(EventStatus), default=EventStatus.UPCOMING, index=True)
    # odds stored as JSON string: {"team_a": 1.95, "team_b": 2.05}
    odds = Column(String, nullable=False)
    created_at = Column(DateTime, default=datetime.utcnow)
    updated_at = Column(DateTime, default=datetime.utcnow, onupdate=datetime.utcnow)

class BetStatus(str, enum.Enum):
    PENDING = "pending"
    WON = "won"
    LOST = "lost"
    REFUNDED = "refunded"
    CANCELLED = "cancelled"

class SportBet(Base):
    __tablename__ = "sport_bets"
    id = Column(Integer, primary_key=True, index=True)
    user_id = Column(Integer, ForeignKey('users.id'), nullable=False)
    event_id = Column(Integer, ForeignKey('sport_events.id'), nullable=False)
    selection = Column(String(64), nullable=False)  # e.g. "team_a"
    odds = Column(Float, nullable=False)
    stake = Column(Float, nullable=False)
    potential_payout = Column(Float, nullable=False)
    status = Column(SQLEnum(BetStatus), default=BetStatus.PENDING, index=True)
    placed_at = Column(DateTime, default=datetime.utcnow)
    settled_at = Column(DateTime, nullable=True)
    # optional: store settlement details as JSON
    settlement_info = Column(String, nullable=True)
    created_at = Column(DateTime, default=datetime.utcnow)
    updated_at = Column(DateTime, default=datetime.utcnow, onupdate=datetime.utcnow)
