"""Casino / Gamebling ORM models"""
from sqlalchemy import Column, Integer, String, DateTime, Float, Boolean, ForeignKey, Enum as SQLEnum
from datetime import datetime
import enum
from . import Base

class GameType(str, enum.Enum):
    SLOTS = "slots"
    ROULETTE = "roulette"
    BLACKJACK = "blackjack"
    BACCARAT = "baccarat"
    POKER = "poker"
    LIVE_CASINO = "live_casino"
    CRASH = "crash"
    MINES = "mines"
    DICE = "dice"
    PLINKO = "plinko"

class GameStatus(str, enum.Enum):
    ACTIVE = "active"
    MAINTENANCE = "maintenance"
    DISABLED = "disabled"

class CasinoGame(Base):
    __tablename__ = "casino_games"
    id = Column(Integer, primary_key=True, index=True)
    name = Column(String(128), nullable=False)
    game_type = Column(SQLEnum(GameType), nullable=False)
    provider = Column(String(64), nullable=True)  # e.g. "Pragmatic", "Evolution"
    rtp = Column(Float, default=0.96)  # Return to Player %
    min_bet = Column(Float, default=0.10)
    max_bet = Column(Float, default=1000.0)
    status = Column(SQLEnum(GameStatus), default=GameStatus.ACTIVE, index=True)
    thumbnail_url = Column(String(512), nullable=True)
    config = Column(String, nullable=True)  # JSON for game-specific config
    created_at = Column(DateTime, default=datetime.utcnow)
    updated_at = Column(DateTime, default=datetime.utcnow, onupdate=datetime.utcnow)

class CasinoBet(Base):
    __tablename__ = "casino_bets"
    id = Column(Integer, primary_key=True, index=True)
    user_id = Column(Integer, ForeignKey('users.id'), nullable=False)
    game_id = Column(Integer, ForeignKey('casino_games.id'), nullable=False)
    bet_amount = Column(Float, nullable=False)
    payout = Column(Float, default=0.0)
    result = Column(String, nullable=True)  # JSON string of game result
    status = Column(String(16), default="pending")  # pending, won, lost, cancelled
    round_id = Column(String(64), nullable=True)  # external game round ID
    placed_at = Column(DateTime, default=datetime.utcnow)
    settled_at = Column(DateTime, nullable=True)
    created_at = Column(DateTime, default=datetime.utcnow)
    updated_at = Column(DateTime, default=datetime.utcnow, onupdate=datetime.utcnow)