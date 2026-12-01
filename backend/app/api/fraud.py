"""Fraud Detection & Monitoring API"""
from fastapi import APIRouter, Depends, HTTPException, Query
from pydantic import BaseModel, Field
from typing import List, Optional, Dict
from sqlalchemy.orm import Session
from sqlalchemy import desc, func
from datetime import datetime, timedelta

from ..main import get_db, get_current_user, User, SecurityLog
from ...services.fraud import SuspiciousPattern

router = APIRouter(prefix="/fraud", tags=["Fraud Detection"])


class FraudCheckRequest(BaseModel):
    user_id: int = Field(..., description="User ID to check")
    check_type: str = Field("full", description="Type of check: 'full', 'ip', 'behavior'")


class FraudCheckResponse(BaseModel):
    user_id: int
    risk_score: float
    risk_level: str
    flags: List[str]
    details: Dict
    checked_at: datetime


class FraudLogResponse(BaseModel):
    id: int
    ip: str
    block_type: str
    country: Optional[str]
    user_id: Optional[int]
    action: str
    created_at: datetime

    class Config:
        from_attributes = True


# Initialize fraud detector
detector = SuspiciousPattern()
@router.post("/check", response_model=FraudCheckResponse, summary="Run fraud check on user")
async def check_user_fraud(
    request: FraudCheckRequest,
    user=Depends(get_current_user),
    db: Session = Depends(get_db)
):
    """Run fraud detection checks on a user (admin or self)"""
    # Only admin can check other users
    if user.role.value != "admin" and user.id != request.user_id:
        raise HTTPException(403, "Can only check your own account")

    target_user = db.query(User).filter(User.id == request.user_id).first()
    if not target_user:
        raise HTTPException(404, "User not found")

    flags = []
    details = {}
    risk_score = 0.0

    # 1. Check security logs for this user
    security_logs = db.query(SecurityLog).filter(
        SecurityLog.user_id == target_user.id
    ).order_by(desc(SecurityLog.created_at)).limit(100).all()

    if security_logs:
        block_counts = {}
        for log in security_logs:
            block_counts[log.block_type] = block_counts.get(log.block_type, 0) + 1
        details["security_blocks"] = block_counts
        if block_counts.get("VPN", 0) > 0:
            flags.append("vpn_detected")
            risk_score += 2
        if block_counts.get("PROXY", 0) > 0:
            flags.append("proxy_detected")
            risk_score += 2
        if block_counts.get("TOR", 0) > 0:
            flags.append("tor_detected")
            risk_score += 3

    # 2. Check betting patterns
    try:
        from ..models.sport import SportBet
        recent_bets = db.query(SportBet).filter(
            SportBet.user_id == target_user.id,
            SportBet.placed_at >= datetime.utcnow() - timedelta(hours=24)
        ).all()

        bet_data = [
            {
                "stake": b.stake,
                "placed_at": b.placed_at.isoformat() if b.placed_at else datetime.utcnow().isoformat()
            }
            for b in recent_bets
        ]
        if bet_data:
            behavior_score = detector.calculate_score(bet_data)
            if behavior_score > 3:
                flags.append("suspicious_betting_pattern")
                risk_score += behavior_score
            details["behavior_score"] = behavior_score
            details["bet_count_24h"] = len(bet_data)
    except Exception:
        pass

    # 3. Check login patterns
    recent_logins = db.query(SecurityLog).filter(
        SecurityLog.user_id == target_user.id,
        SecurityLog.block_type == "LOGIN",
        SecurityLog.created_at >= datetime.utcnow() - timedelta(days=7)
    ).all()

    if len(recent_logins) > 20:
        flags.append("excessive_logins")
        risk_score += 2
    details["logins_7d"] = len(recent_logins)

    # 4. Check IP reputation
    latest_security = db.query(SecurityLog).filter(
        SecurityLog.user_id == target_user.id
    ).order_by(desc(SecurityLog.created_at)).first()

    if latest_security and latest_security.ip:
        if latest_security.block_type in ["VPN", "PROXY", "TOR", "DATACENTER"]:
            flags.append("blacklisted_ip")
            risk_score += 4
        details["latest_ip"] = latest_security.ip
        details["latest_ip_type"] = latest_security.block_type

    risk_score = min(risk_score, 10.0)

    if risk_score >= 7:
        risk_level = "critical"
    elif risk_score >= 4:
        risk_level = "high"
    elif risk_score >= 2:
        risk_level = "medium"
    else:
        risk_level = "low"

    return FraudCheckResponse(
        user_id=target_user.id,
        risk_score=risk_score,
        risk_level=risk_level,
        flags=flags,
        details=details,
        checked_at=datetime.utcnow()
    )


@router.get("/logs", response_model=List[FraudLogResponse], summary="Get fraud/security logs (admin)")
async def get_fraud_logs(
    block_type: Optional[str] = Query(None),
    user_id: Optional[int] = Query(None),
    limit: int = Query(100, ge=1, le=500),
    offset: int = Query(0, ge=0),
    user=Depends(get_current_user),
    db: Session = Depends(get_db)
):
    """Get security/fraud logs (admin only)"""
    if user.role.value != "admin":
        raise HTTPException(403, "Admin only")

    query = db.query(SecurityLog).order_by(desc(SecurityLog.created_at))

    if block_type:
        query = query.filter(SecurityLog.block_type == block_type.upper())
    if user_id:
        query = query.filter(SecurityLog.user_id == user_id)

    logs = query.offset(offset).limit(limit).all()
    return logs


@router.get("/stats", summary="Get fraud statistics (admin)")
async def get_fraud_stats(
    days: int = Query(7, ge=1, le=90),
    user=Depends(get_current_user),
    db: Session = Depends(get_db)
):
    """Get fraud detection statistics"""
    if user.role.value != "admin":
        raise HTTPException(403, "Admin only")

    since = datetime.utcnow() - timedelta(days=days)

    total_blocks = db.query(SecurityLog).filter(
        SecurityLog.created_at >= since
    ).count()

    by_type = db.query(
        SecurityLog.block_type,
        func.count(SecurityLog.id)
    ).filter(
        SecurityLog.created_at >= since
    ).group_by(SecurityLog.block_type).all()

    unique_ips = db.query(SecurityLog.ip).filter(
        SecurityLog.created_at >= since
    ).distinct().count()

    unique_users = db.query(SecurityLog.user_id).filter(
        SecurityLog.created_at >= since,
        SecurityLog.user_id.isnot(None)
    ).distinct().count()

    return {
        "period_days": days,
        "total_blocks": total_blocks,
        "unique_ips_blocked": unique_ips,
        "unique_users_affected": unique_users,
        "by_type": dict(by_type)
    }


@router.post("/admin/block-ip", summary="Manually block IP (admin)")
async def block_ip(
    ip: str = Body(...),
    reason: str = Body("manual_block"),
    block_type: str = Body("MANUAL"),
    user=Depends(get_current_user),
    db: Session = Depends(get_db)
):
    """Manually block an IP address"""
    if user.role.value != "admin":
        raise HTTPException(403, "Admin only")

    import json
    log = SecurityLog(
        ip=ip,
        block_type=block_type.upper(),
        country=None,
        user_id=None,
        action="blocked",
        user_agent=None,
        details=json.dumps({"reason": reason, "blocked_by": user.id})
    )
    db.add(log)
    db.commit()

    return {"message": f"IP {ip} blocked", "log_id": log.id}