"""Sport Bets API - Place bets, get bet history"""
from fastapi import APIRouter, Depends, HTTPException
from sqlalchemy.orm import Session
from pydantic import BaseModel, Field
from typing import List, Optional
from datetime import datetime
from decimal import Decimal

from ..main import get_db, get_current_user, User
from ..models.sport import SportBet, SportEvent, BetStatus, SportType, EventStatus

router = APIRouter(prefix="/sport/bets", tags=["Sport Bets"])


class BetCreate(BaseModel):
    event_id: int
    selection: str = Field(..., description="e.g. 'team_a' or 'over_2.5'")
    stake: float = Field(..., gt=0, le=10000, description="Bet amount")


class BetResponse(BaseModel):
    id: int
    event_id: int
    event_name: str
    selection: str
    odds: float
    stake: float
    potential_payout: float
    status: str
    placed_at: datetime
    settled_at: Optional[datetime]

    class Config:
        from_attributes = True


@router.post("", response_model=BetResponse, summary="Place a sport bet")
async def place_bet(
    bet: BetCreate,
    user=Depends(get_current_user),
    db: Session = Depends(get_db)
):
    """Place a bet on a sport event"""
    # Validate event exists and is open for betting
    event = db.query(SportEvent).filter(SportEvent.id == bet.event_id).first()
    if not event:
        raise HTTPException(404, "Event not found")

    if event.status not in [EventStatus.UPCOMING, EventStatus.LIVE]:
        raise HTTPException(400, "Event is not open for betting")

    # Check odds for selection
    try:
        odds_dict = eval(event.odds)  # JSON stored as string
    except Exception:
        raise HTTPException(500, "Invalid odds data")

    if bet.selection not in odds_dict:
        raise HTTPException(400, f"Invalid selection: {bet.selection}")

    odds = float(odds_dict[bet.selection])
    potential_payout = bet.stake * odds

    # Check user balance (real account)
    if user.balance_real < bet.stake:
        raise HTTPException(400, "Insufficient real balance")

    # Deduct from real balance
    user.balance_real -= bet.stake

    # Create bet
    new_bet = SportBet(
        user_id=user.id,
        event_id=event.id,
        selection=bet.selection,
        odds=odds,
        stake=bet.stake,
        potential_payout=potential_payout,
        status=BetStatus.PENDING,
    )
    db.add(new_bet)
    db.commit()
    db.refresh(new_bet)

    return {
        "id": new_bet.id,
        "event_id": event.id,
        "event_name": event.name,
        "selection": new_bet.selection,
        "odds": new_bet.odds,
        "stake": new_bet.stake,
        "potential_payout": new_bet.potential_payout,
        "status": new_bet.status.value,
        "placed_at": new_bet.placed_at,
        "settled_at": new_bet.settled_at
    }


@router.get("/my", response_model=List[BetResponse], summary="Get my bet history")
async def get_my_bets(
    status: Optional[str] = None,
    limit: int = 50,
    offset: int = 0,
    user=Depends(get_current_user),
    db: Session = Depends(get_db)
):
    """Get current user's bet history"""
    query = db.query(SportBet).filter(SportBet.user_id == user.id)

    if status:
        try:
            status_enum = BetStatus(status.lower())
            query = query.filter(SportBet.status == status_enum)
        except ValueError:
            raise HTTPException(400, f"Invalid status: {status}")

    bets = query.order_by(SportBet.placed_at.desc()).offset(offset).limit(limit).all()

    # Join event names
    result = []
    for b in bets:
        event = db.query(SportEvent).filter(SportEvent.id == b.event_id).first()
        result.append({
            "id": b.id,
            "event_id": b.event_id,
            "event_name": event.name if event else "Unknown",
            "selection": b.selection,
            "odds": b.odds,
            "stake": b.stake,
            "potential_payout": b.potential_payout,
            "status": b.status.value,
            "placed_at": b.placed_at,
            "settled_at": b.settled_at
        })
    return result


@router.get("/{bet_id}", response_model=BetResponse, summary="Get bet details")
async def get_bet(
    bet_id: int,
    user=Depends(get_current_user),
    db: Session = Depends(get_db)
):
    """Get single bet details"""
    bet = db.query(SportBet).filter(
        SportBet.id == bet_id,
        SportBet.user_id == user.id
    ).first()
    if not bet:
        raise HTTPException(404, "Bet not found")

    event = db.query(SportEvent).filter(SportEvent.id == bet.event_id).first()
    return {
        "id": bet.id,
        "event_id": bet.event_id,
        "event_name": event.name if event else "Unknown",
        "selection": bet.selection,
        "odds": bet.odds,
        "stake": bet.stake,
        "potential_payout": bet.potential_payout,
        "status": bet.status.value,
        "placed_at": bet.placed_at,
        "settled_at": bet.settled_at
    }


# Admin endpoint to settle bets
@router.post("/admin/settle/{bet_id}", summary="Settle bet (admin only)")
async def settle_bet(
    bet_id: int,
    result: str,  # "won" | "lost" | "refunded"
    user=Depends(get_current_user),
    db: Session = Depends(get_db)
):
    """Settle a bet and update user balance"""
    if user.role.value != "admin":
        raise HTTPException(403, "Admin only")

    bet = db.query(SportBet).filter(SportBet.id == bet_id).first()
    if not bet:
        raise HTTPException(404, "Bet not found")

    bet.status = BetStatus(result.lower())
    bet.settled_at = datetime.utcnow()

    if result == "won":
        # Add payout to user balance
        bet_user = db.query(User).filter(User.id == bet.user_id).first()
        if bet_user:
            bet_user.balance_real += bet.potential_payout
            bet.settlement_info = '{"payout": true}'

    db.commit()
    return {"message": f"Bet settled as {result}"}