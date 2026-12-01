"""Casino / Gamebling API - Games, bets, results"""
from fastapi import APIRouter, Depends, HTTPException, Query, Body
from sqlalchemy.orm import Session
from sqlalchemy import and_, desc
from typing import List, Optional
from datetime import datetime
from pydantic import BaseModel, Field

from ..main import get_db, get_current_user, User
from ..models.casino import CasinoGame, CasinoBet, GameType, GameStatus

router = APIRouter(prefix="/casino", tags=["Casino / Gamebling"])


class GameResponse(BaseModel):
    id: int
    name: str
    game_type: str
    provider: Optional[str]
    rtp: float
    min_bet: float
    max_bet: float
    status: str
    thumbnail_url: Optional[str]

    class Config:
        from_attributes = True


class BetCreate(BaseModel):
    game_id: int
    bet_amount: float = Field(..., gt=0, le=10000)
    round_id: Optional[str] = None


class BetResponse(BaseModel):
    id: int
    game_id: int
    game_name: str
    bet_amount: float
    payout: float
    result: Optional[str]
    status: str
    placed_at: datetime
    settled_at: Optional[datetime]

    class Config:
        from_attributes = True


@router.get("/games", response_model=List[GameResponse], summary="List casino games")
async def list_games(
    game_type: Optional[str] = Query(None, description="Filter by game type"),
    status: Optional[str] = Query(None, description="Filter by status"),
    limit: int = Query(50, ge=1, le=200),
    offset: int = Query(0, ge=0),
    db: Session = Depends(get_db)
):
    """Get list of available casino games"""
    query = db.query(CasinoGame)

    if game_type:
        try:
            gt = GameType(game_type.lower())
            query = query.filter(CasinoGame.game_type == gt)
        except ValueError:
            raise HTTPException(400, f"Invalid game type: {game_type}")

    if status:
        try:
            gs = GameStatus(status.lower())
            query = query.filter(CasinoGame.status == gs)
        except ValueError:
            raise HTTPException(400, f"Invalid status: {status}")
    else:
        query = query.filter(CasinoGame.status == GameStatus.ACTIVE)

    games = query.order_by(CasinoGame.id).offset(offset).limit(limit).all()

    return [
        {
            "id": g.id,
            "name": g.name,
            "game_type": g.game_type.value,
            "provider": g.provider,
            "rtp": g.rtp,
            "min_bet": g.min_bet,
            "max_bet": g.max_bet,
            "status": g.status.value,
            "thumbnail_url": g.thumbnail_url
        }
        for g in games
    ]


@router.get("/games/{game_id}", response_model=GameResponse, summary="Get game details")
async def get_game(game_id: int, db: Session = Depends(get_db)):
    """Get single game details"""
    game = db.query(CasinoGame).filter(CasinoGame.id == game_id).first()
    if not game:
        raise HTTPException(404, "Game not found")

    return {
        "id": game.id,
        "name": game.name,
        "game_type": game.game_type.value,
        "provider": game.provider,
        "rtp": game.rtp,
        "min_bet": game.min_bet,
        "max_bet": game.max_bet,
        "status": game.status.value,
        "thumbnail_url": game.thumbnail_url
    }


@router.post("/bet", response_model=BetResponse, summary="Place a casino bet")
async def place_casino_bet(
    bet: BetCreate,
    user=Depends(get_current_user),
    db: Session = Depends(get_db)
):
    """Place a bet on a casino game"""
    game = db.query(CasinoGame).filter(CasinoGame.id == bet.game_id).first()
    if not game:
        raise HTTPException(404, "Game not found")

    if game.status != GameStatus.ACTIVE:
        raise HTTPException(400, "Game is not active")

    if bet.bet_amount < game.min_bet or bet.bet_amount > game.max_bet:
        raise HTTPException(400, f"Bet amount must be between {game.min_bet} and {game.max_bet}")

    # Check user balance
    if user.balance_real < bet.bet_amount:
        raise HTTPException(400, "Insufficient real balance")

    # Deduct from balance
    user.balance_real -= bet.bet_amount

    # Create bet record
    new_bet = CasinoBet(
        user_id=user.id,
        game_id=game.id,
        bet_amount=bet.bet_amount,
        round_id=bet.round_id,
        status="pending"
    )
    db.add(new_bet)
    db.commit()
    db.refresh(new_bet)

    return {
        "id": new_bet.id,
        "game_id": game.id,
        "game_name": game.name,
        "bet_amount": new_bet.bet_amount,
        "payout": new_bet.payout,
        "result": new_bet.result,
        "status": new_bet.status,
        "placed_at": new_bet.placed_at,
        "settled_at": new_bet.settled_at
    }


@router.get("/bets/my", response_model=List[BetResponse], summary="Get my casino bet history")
async def get_my_casino_bets(
    status: Optional[str] = Query(None),
    limit: int = Query(50, ge=1, le=200),
    offset: int = Query(0, ge=0),
    user=Depends(get_current_user),
    db: Session = Depends(get_db)
):
    """Get current user's casino bet history"""
    query = db.query(CasinoBet).filter(CasinoBet.user_id == user.id)

    if status:
        query = query.filter(CasinoBet.status == status)

    bets = query.order_by(desc(CasinoBet.placed_at)).offset(offset).limit(limit).all()

    result = []
    for b in bets:
        game = db.query(CasinoGame).filter(CasinoGame.id == b.game_id).first()
        result.append({
            "id": b.id,
            "game_id": b.game_id,
            "game_name": game.name if game else "Unknown",
            "bet_amount": b.bet_amount,
            "payout": b.payout,
            "result": b.result,
            "status": b.status,
            "placed_at": b.placed_at,
            "settled_at": b.settled_at
        })
    return result


# Admin endpoint to settle casino bet
@router.post("/admin/settle/{bet_id}", summary="Settle casino bet (admin)")
async def settle_casino_bet(
    bet_id: int,
    payout: float = Body(..., embed=True),
    result: str = Body(..., embed=True),
    user=Depends(get_current_user),
    db: Session = Depends(get_db)
):
    """Settle a casino bet and update user balance"""
    if user.role.value != "admin":
        raise HTTPException(403, "Admin only")

    bet = db.query(CasinoBet).filter(CasinoBet.id == bet_id).first()
    if not bet:
        raise HTTPException(404, "Bet not found")

    bet.payout = payout
    bet.result = result
    bet.status = "won" if payout > bet.bet_amount else "lost"
    bet.settled_at = datetime.utcnow()

    if payout > 0:
        bet_user = db.query(User).filter(User.id == bet.user_id).first()
        if bet_user:
            bet_user.balance_real += payout

    db.commit()
    return {"message": f"Bet settled: {bet.status}, payout: {payout}"}
