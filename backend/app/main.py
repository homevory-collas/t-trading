from contextlib import asynccontextmanager
from fastapi import FastAPI, Request, HTTPException, Depends, status
from fastapi.middleware.cors import CORSMiddleware
from fastapi.security import HTTPBearer, HTTPAuthorizationCredentials
from pydantic import BaseModel, EmailStr, Field
from typing import Optional, List
from datetime import datetime, timedelta
import httpx
import geoip2.database
import os
import jwt
import json
import uuid
from passlib.context import CryptContext
from sqlalchemy import create_engine, Column, Integer, String, DateTime, Boolean, Float, Enum as SQLEnum
from sqlalchemy.orm import declarative_base, sessionmaker, Session
import enum

# Optional: QR code generation for crypto deposits
try:
    import qrcode
except ImportError:
    qrcode = None

# ============================================================
# Config
# ============================================================
SECRET_KEY = os.getenv("SECRET_KEY", "dev-secret-change-in-production")
ALGORITHM = "HS256"
ACCESS_TOKEN_EXPIRE_MINUTES = 60 * 24 * 7  # 7 days
DATABASE_URL = os.getenv("DATABASE_URL", "sqlite:///./ttrading.db")
GEOIP_DB_PATH = os.getenv("GEOIP_DB_PATH", "./GeoLite2-Country.mmdb")
PROXYCHECK_API_KEY = os.getenv("PROXYCHECK_API_KEY", "")
ALLOWED_COUNTRIES = os.getenv("ALLOWED_COUNTRIES", "SG,JP,ID,TH,PH").split(",")
BLOCK_VPN_PROXY = os.getenv("BLOCK_VPN_PROXY", "true").lower() == "true"

# ============================================================
# Database
# ============================================================
engine = create_engine(DATABASE_URL, connect_args={"check_same_thread": False})
SessionLocal = sessionmaker(autocommit=False, autoflush=False, bind=engine)
Base = declarative_base()


class UserRole(str, enum.Enum):
    USER = "user"
    ADMIN = "admin"


class User(Base):
    __tablename__ = "users"
    id = Column(Integer, primary_key=True, index=True)
    email = Column(String(255), unique=True, index=True, nullable=False)
    phone = Column(String(32), unique=True, index=True, nullable=True)
    hashed_password = Column(String(255), nullable=False)
    full_name = Column(String(128), nullable=True)
    country = Column(String(2), nullable=False)  # ISO 3166-1 alpha-2
    role = Column(SQLEnum(UserRole), default=UserRole.USER)
    is_active = Column(Boolean, default=True)
    is_verified = Column(Boolean, default=False)
    balance_demo = Column(Float, default=5000.0)
    balance_real = Column(Float, default=0.0)
    created_at = Column(DateTime, default=datetime.utcnow)
    last_login_at = Column(DateTime, nullable=True)
    last_login_ip = Column(String(45), nullable=True)

# Affiliate (partner) table
class Affiliate(Base):
    __tablename__ = "affiliates"
    id = Column(Integer, primary_key=True, index=True)
    user_id = Column(Integer, index=True)  # links to User.id
    code = Column(String(12), unique=True, index=True)  # referral code
    sponsor_id = Column(Integer, nullable=True)  # parent affiliate id
    commission_rate = Column(Float, default=0.10)  # 10% default
    created_at = Column(DateTime, default=datetime.utcnow)

# AI Agent table – represents a bot owner or AI service
class Agent(Base):
    __tablename__ = "agents"
    id = Column(Integer, primary_key=True, index=True)
    user_id = Column(Integer, index=True)  # owner of the agent
    name = Column(String(64))
    description = Column(String(256), nullable=True)
    stats = Column(String, nullable=True)  # JSON string of recent performance metrics
    created_at = Column(DateTime, default=datetime.utcnow)


# AI Agent Daily Metrics
class AgentDailyMetrics(Base):
    __tablename__ = "agent_daily_metrics"
    id = Column(Integer, primary_key=True, index=True)
    agent_id = Column(Integer, ForeignKey('agents.id'), index=True, nullable=False)
    date = Column(Date, index=True, nullable=False)
    
    # Daily work metrics
    tasks_completed = Column(Integer, default=0)          # số việc hoàn thành hàng ngày
    customers_served = Column(Integer, default=0)         # khách hàng được chăm sóc
    chat_sessions = Column(Integer, default=0)            # số phiên chat
    chat_messages = Column(Integer, default=0)            # tổng tin nhắn
    active_traders = Column(Integer, default=0)           # số người đang trade qua AI
    
    # Trust & satisfaction
    trust_score = Column(Float, default=0.0)              # điểm tin cậy 0-100
    satisfaction_rating = Column(Float, default=0.0)      # đánh giá hài lòng 0-5
    nps_score = Column(Integer, default=0)                # Net Promoter Score
    
    # Performance
    actual_work_hours = Column(Float, default=0.0)        # giờ làm việc thực tế
    tokens_consumed = Column(Integer, default=0)          # token tiêu thụ
    tokens_cost_usd = Column(Float, default=0.0)          # chi phí token (USD)
    
    # Training & improvement
    training_sessions = Column(Integer, default=0)        # số lần training
    training_data_points = Column(Integer, default=0)     # dữ liệu training mới
    model_version = Column(String(32), nullable=True)     # version model hiện tại
    accuracy_score = Column(Float, default=0.0)           # độ chính xác prediction
    
    # Revenue attribution
    attributed_volume = Column(Float, default=0.0)        # volume giao dịch归因
    attributed_profit = Column(Float, default=0.0)        # lợi nhuận归因
    commission_earned = Column(Float, default=0.0)        # hoa hồng kiếm được
    
    created_at = Column(DateTime, default=datetime.utcnow)
    updated_at = Column(DateTime, default=datetime.utcnow, onupdate=datetime.utcnow)


# AI Agent Training Log
class AgentTrainingLog(Base):
    __tablename__ = "agent_training_logs"
    id = Column(Integer, primary_key=True, index=True)
    agent_id = Column(Integer, ForeignKey('agents.id'), index=True, nullable=False)
    model_version = Column(String(32), nullable=False)
    training_type = Column(String(32), nullable=False)    # 'fine_tune', 'rlhf', 'data_augment', 'eval'
    dataset_size = Column(Integer, default=0)
    training_hours = Column(Float, default=0.0)
    gpu_hours = Column(Float, default=0.0)
    cost_usd = Column(Float, default=0.0)
    metrics_before = Column(String, nullable=True)        # JSON: accuracy, loss, etc.
    metrics_after = Column(String, nullable=True)
    status = Column(String(16), default="completed")      # 'running', 'completed', 'failed'
    notes = Column(String, nullable=True)
    started_at = Column(DateTime, default=datetime.utcnow)
    completed_at = Column(DateTime, nullable=True)


# Payment/Transaction Log
class PaymentLog(Base):
    __tablename__ = "payment_logs"
    id = Column(Integer, primary_key=True, index=True)
    user_id = Column(Integer, index=True, nullable=False)
    amount = Column(Float, nullable=False)
    currency = Column(String(10), default="USD")
    method = Column(String(32), nullable=False)
    type = Column(String(16), nullable=False)
    status = Column(String(16), default="pending")
    tx_hash = Column(String(128), nullable=True)
    gateway_ref = Column(String(128), nullable=True)
    fee = Column(Float, default=0.0)
    net_amount = Column(Float, nullable=False)
    metadata = Column(String, nullable=True)
    processed_at = Column(DateTime, nullable=True)
    created_at = Column(DateTime, default=datetime.utcnow)
    updated_at = Column(DateTime, default=datetime.utcnow, onupdate=datetime.utcnow)


# Withdrawal Request (for admin review / 2FA)
class WithdrawalRequest(Base):
    __tablename__ = "withdrawal_requests"
    id = Column(Integer, primary_key=True, index=True)
    user_id = Column(Integer, index=True, nullable=False)
    amount = Column(Float, nullable=False)
    currency = Column(String(10), default="USDT")
    method = Column(String(32), nullable=False)
    destination = Column(String(256), nullable=False)
    status = Column(String(16), default="pending")
    admin_note = Column(String(512), nullable=True)
    two_fa_verified = Column(Boolean, default=False)
    email_confirmed = Column(Boolean, default=False)
    payment_log_id = Column(Integer, nullable=True)
    created_at = Column(DateTime, default=datetime.utcnow)
    updated_at = Column(DateTime, default=datetime.utcnow, onupdate=datetime.utcnow)


# Security / Access Log (VPN, Proxy, Tor blocks)
class SecurityLog(Base):
    __tablename__ = "security_logs"
    id = Column(Integer, primary_key=True, index=True)
    ip = Column(String(45), index=True)
    block_type = Column(String(20), index=True)  # 'VPN', 'PROXY', 'TOR', 'COUNTRY_BLOCK', 'DATACENTER'
    country = Column(String(2), nullable=True)
    user_id = Column(Integer, ForeignKey('users.id'), nullable=True)
    user_email = Column(String(255), nullable=True)
    action = Column(String(16), default="blocked")  # 'blocked', 'allowed', 'challenged'
    user_agent = Column(String(512), nullable=True)
    details = Column(String, nullable=True)  # JSON for extra info
    created_at = Column(DateTime, default=datetime.utcnow, index=True)


# Import models to register them with Base
from app.models.sport import SportEvent, SportBet
from app.models.casino import CasinoGame, CasinoBet

Base.metadata.create_all(bind=engine)


def get_db():
    db = SessionLocal()
    try:
        yield db
    finally:
        db.close()


# ============================================================
# GeoIP & VPN/Proxy Detection
# ============================================================
class GeoIPService:
    def __init__(self):
        self.reader = None
        if os.path.exists(GEOIP_DB_PATH):
            try:
                self.reader = geoip2.database.Reader(GEOIP_DB_PATH)
            except Exception:
                pass

    def get_country(self, ip: str) -> Optional[str]:
        if not self.reader:
            return None
        try:
            response = self.reader.country(ip)
            return response.country.iso_code
        except Exception:
            return None

    def close(self):
        if self.reader:
            self.reader.close()


geoip_service = GeoIPService()


async def check_vpn_proxy(ip: str) -> dict:
    """Check if IP is VPN/Proxy/Datacenter using proxycheck.io"""
    if not PROXYCHECK_API_KEY:
        return {"proxy": False, "vpn": False, "type": "unknown"}
    try:
        async with httpx.AsyncClient(timeout=5.0) as client:
            resp = await client.get(
                f"https://proxycheck.io/v2/{ip}",
                params={"key": PROXYCHECK_API_KEY, "vpn": 1, "asn": 1},
            )
            data = resp.json()
            ip_data = data.get(ip, {})
            return {
                "proxy": ip_data.get("proxy", "no") == "yes",
                "vpn": ip_data.get("vpn", "no") == "yes",
                "type": ip_data.get("type", "unknown"),
                "asn": ip_data.get("asn", ""),
            }
    except Exception:
        return {"proxy": False, "vpn": False, "type": "unknown"}


# ============================================================
# Auth
# ============================================================
pwd_context = CryptContext(schemes=["bcrypt"], deprecated="auto")
security = HTTPBearer(auto_error=False)


def hash_password(password: str) -> str:
    return pwd_context.hash(password)


def verify_password(plain: str, hashed: str) -> bool:
    return pwd_context.verify(plain, hashed)


def create_access_token(data: dict, expires_delta: Optional[timedelta] = None):
    to_encode = data.copy()
    expire = datetime.utcnow() + (expires_delta or timedelta(minutes=ACCESS_TOKEN_EXPIRE_MINUTES))
    to_encode.update({"exp": expire})
    return jwt.encode(to_encode, SECRET_KEY, algorithm=ALGORITHM)


def decode_token(token: str) -> dict:
    try:
        return jwt.decode(token, SECRET_KEY, algorithms=[ALGORITHM])
    except jwt.PyJWTError:
        raise HTTPException(status_code=401, detail="Invalid token")


async def get_current_user(
    credentials: HTTPAuthorizationCredentials = Depends(security),
    db: Session = Depends(get_db),
) -> User:
    if not credentials:
        raise HTTPException(status_code=401, detail="Not authenticated")
    payload = decode_token(credentials.credentials)
    user_id = payload.get("sub")
    user = db.query(User).filter(User.id == user_id).first()
    if not user or not user.is_active:
        raise HTTPException(status_code=401, detail="User not found or inactive")
    return user


# ============================================================
# Geo-Blocking Middleware
# ============================================================
async def geo_block_middleware(request: Request, call_next):
    # Skip for health/docs
    if request.url.path in ("/health", "/docs", "/openapi.json", "/favicon.ico"):
        return await call_next(request)

    # Get real IP (handle proxies)
    forwarded = request.headers.get("x-forwarded-for")
    ip = forwarded.split(",")[0].strip() if forwarded else request.client.host

    # Skip localhost
    if ip in ("127.0.0.1", "::1", "localhost"):
        return await call_next(request)

    # VPN/Proxy check
    if BLOCK_VPN_PROXY:
        vpnc = await check_vpn_proxy(ip)
        if vpnc.get("proxy") or vpnc.get("vpn") or vpnc.get("type") in ("datacenter", "hosting"):
            raise HTTPException(
                status_code=403,
                detail={
                    "error": "VPN_PROXY_BLOCKED",
                    "message": "VPN, proxy, or datacenter IPs are not allowed",
                    "ip": ip,
                    "details": vpnc,
                },
            )

    # Country check (only for authenticated routes that need it)
    # The actual country enforcement happens in auth endpoints via user.profile.country
    request.state.client_ip = ip
    request.state.geo_country = geoip_service.get_country(ip)

    response = await call_next(request)
    return response


# ============================================================
# Schemas
# ============================================================
class RegisterRequest(BaseModel):
    email: EmailStr
    password: str = Field(min_length=8)
    phone: Optional[str] = None
    referral_code: Optional[str] = None
    country: str = Field(pattern="^[A-Z]{2}$")  # ISO 3166-1 alpha-2


class LoginRequest(BaseModel):
    email: EmailStr
    password: str


class TokenResponse(BaseModel):
    access_token: str
    token_type: str = "bearer"
    user: dict


class UserProfile(BaseModel):
    id: int
    email: str
    phone: Optional[str]
    full_name: Optional[str]
    country: str
    role: str
    is_verified: bool
    balance_demo: float = 5000.0
    balance_real: float = 0.0
    created_at: datetime


# ============================================================
# Payment / Wallet Schemas
# ============================================================
class DepositRequest(BaseModel):
    amount: float = Field(gt=0, le=100000)
    currency: str = "USD"  # USD, USDT, BTC, etc.
    method: str = "visa"  # visa, mastercard, crypto_usdt_trc20, crypto_btc, bank_transfer
    return_url: Optional[str] = None  # for redirect after payment


class DepositResponse(BaseModel):
    payment_id: int
    status: str
    payment_url: Optional[str] = None  # for redirect to payment gateway
    qr_code: Optional[str] = None  # for crypto deposits
    address: Optional[str] = None  # crypto deposit address
    memo: Optional[str] = None  # memo/tag for certain cryptos
    expires_at: Optional[datetime] = None


class WithdrawalRequest(BaseModel):
    amount: float = Field(gt=0)
    currency: str = "USDT"  # USD, USDT, BTC
    method: str  # bank_transfer, crypto_usdt_trc20, crypto_usdt_erc20, crypto_btc
    destination: str  # wallet address or bank account details
    two_fa_code: Optional[str] = None  # 2FA code if enabled


class WithdrawalResponse(BaseModel):
    request_id: int
    status: str
    message: str
    estimated_fee: float
    estimated_net: float
    processing_time: str  # e.g., "1-24 hours"


class PaymentLogResponse(BaseModel):
    id: int
    amount: float
    currency: str
    method: str
    type: str  # deposit, withdrawal
    status: str
    fee: float
    net_amount: float
    tx_hash: Optional[str]
    created_at: datetime
    processed_at: Optional[datetime]


class WithdrawalRequestResponse(BaseModel):
    id: int
    amount: float
    currency: str
    method: str
    destination: str
    status: str
    admin_note: Optional[str]
    created_at: datetime
    updated_at: datetime


# ============================================================
# App
# ============================================================
@asynccontextmanager
async def lifespan(app: FastAPI):
    yield
    geoip_service.close()


# Import new API routers
from app.api.sport import events_router, bets_router
from app.api.casino import router as casino_router
from app.api.ai_agent import router as ai_agent_router
from app.api.fraud import router as fraud_router

app = FastAPI(title="T-Trading API", version="1.0.0", lifespan=lifespan)

app.add_middleware(
    CORSMiddleware,
    allow_origins=os.getenv("CORS_ORIGINS", "*").split(","),
    allow_credentials=True,
    allow_methods=["*"],
    allow_headers=["*"],
    # In production replace "*" with explicit origins
)

app.middleware("http")(geo_block_middleware)

# Include new routers
app.include_router(events_router)
app.include_router(bets_router)
app.include_router(casino_router)
app.include_router(ai_agent_router)
app.include_router(fraud_router)


# ============================================================
# Routes
# ============================================================
@app.get("/health")
async def health():
    return {"status": "ok", "timestamp": datetime.utcnow().isoformat()}


@app.post("/auth/register", response_model=TokenResponse)
async def register(data: RegisterRequest, request: Request, db: Session = Depends(get_db)):
    # Check if email exists
    if db.query(User).filter(User.email == data.email).first():
        raise HTTPException(status_code=400, detail="Email already registered")

    # Enforce country match with IP (if geoip available)
    ip_country = request.state.geo_country
    if ip_country and ip_country != data.country.upper():
        raise HTTPException(
            status_code=403,
            detail={
                "error": "COUNTRY_MISMATCH",
                "message": f"Your IP location ({ip_country}) does not match selected country ({data.country.upper()})",
                "ip_country": ip_country,
                "selected_country": data.country.upper(),
            },
        )

    # Create user
    user = User(
        email=data.email,
        phone=data.phone,
        hashed_password=hash_password(data.password),
        country=data.country.upper(),
    )
    db.add(user)
    db.commit()
    db.refresh(user)

    token = create_access_token({"sub": user.id})
    return {
        "access_token": token,
        "user": {
            "id": user.id,
            "email": user.email,
            "country": user.country,
            "balance_demo": user.balance_demo,
            "balance_real": user.balance_real,
        },
    }


@app.post("/auth/login", response_model=TokenResponse)
async def login(data: LoginRequest, request: Request, db: Session = Depends(get_db)):
    user = db.query(User).filter(User.email == data.email).first()
    if not user or not verify_password(data.password, user.hashed_password):
        raise HTTPException(status_code=401, detail="Invalid credentials")

    if not user.is_active:
        raise HTTPException(status_code=403, detail="Account disabled")

    # Country enforcement on login
    ip_country = request.state.geo_country
    if ip_country and ip_country != user.country:
        raise HTTPException(
            status_code=403,
            detail={
                "error": "COUNTRY_MISMATCH",
                "message": f"Login from {ip_country} not allowed for account registered in {user.country}",
                "ip_country": ip_country,
                "account_country": user.country,
            },
        )

    user.last_login_at = datetime.now().replace(tzinfo=None)
    user.last_login_ip = request.state.client_ip
    db.commit()

    token = create_access_token({"sub": user.id})
    return {
        "access_token": token,
        "user": {
            "id": user.id,
            "email": user.email,
            "country": user.country,
            "balance_demo": user.balance_demo,
            "balance_real": user.balance_real,
        },
    }


@app.get("/auth/me", response_model=UserProfile)
async def get_profile(user: User = Depends(get_current_user)):
    return {
        "id": user.id,
        "email": user.email,
        "phone": user.phone,
        "full_name": user.full_name,
        "country": user.country,
        "role": user.role.value,
        "is_verified": user.is_verified,
        "balance_demo": user.balance_demo,
        "balance_real": user.balance_real,
        "created_at": user.created_at,
    }


@app.post("/auth/logout")
async def logout():
    # With JWT, logout is client-side (delete token)
    # For server-side sessions, you'd invalidate token here
    return {"message": "Logged out"}


# ============================================================
# Trading endpoints (stubs matching frontend apiClient.js)
# ============================================================
@app.get("/markets")
async def get_markets():
    return [
        {"symbol": "EURUSD", "name": "EUR/USD", "category": "forex", "price": 1.08542, "change": 0.12},
        {"symbol": "GBPUSD", "name": "GBP/USD", "category": "forex", "price": 1.27315, "change": -0.08},
        {"symbol": "USDJPY", "name": "USD/JPY", "category": "forex", "price": 151.42, "change": 0.21},
        {"symbol": "BTCUSD", "name": "Bitcoin", "category": "crypto", "price": 67420.50, "change": 2.34},
        {"symbol": "ETHUSD", "name": "Ethereum", "category": "crypto", "price": 3521.80, "change": 1.87},
        {"symbol": "XAUUSD", "name": "Gold", "category": "commodities", "price": 2335.20, "change": 0.45},
        {"symbol": "USOIL", "name": "WTI Oil", "category": "energy", "price": 78.45, "change": -1.2},
        {"symbol": "AAPL", "name": "Apple", "category": "stocks", "price": 182.50, "change": 0.75},
    ]

# Product catalog (high‑level trading products)
@app.get("/products")
async def get_products():
    return [
        {"code": "FT", "name": "Fixed‑Time", "description": "Up/Down contracts with predefined expiry"},
        {"code": "MT5", "name": "MT5 Margin", "description": "Margin trading on MT5 platform"},
        {"code": "FUT", "name": "Futures", "description": "Futures contracts (same MT5 UI)"},
        {"code": "BOT", "name": "Bot", "description": "Algorithmic trading bots"},
    ]

# Crypto instruments (subset of market data, useful for crypto‑specific UI)
@app.get("/products/crypto")
async def get_crypto_products():
    return [
        {"symbol": "BTCUSD", "name": "Bitcoin", "price": 67420.50, "change": 2.34},
        {"symbol": "ETHUSD", "name": "Ethereum", "price": 3521.80, "change": 1.87},
        {"symbol": "BNBUSD", "name": "Binance Coin", "price": 420.12, "change": 0.98},
    ]

# ============================================================
# Wallet / Payment Endpoints
# ============================================================

# Get supported deposit methods
@app.get("/wallet/deposit/methods")
async def get_deposit_methods(user: User = Depends(get_current_user)):
    return {
        "methods": [
            {
                "id": "crypto_usdt_trc20",
                "name": "USDT (TRC-20 / Tron)",
                "currency": "USDT",
                "network": "TRC-20",
                "min_amount": 10,
                "max_amount": 50000,
                "fee": 0,
                "processing_time": "Instant",
                "icon": "tron",
            },
            {
                "id": "crypto_usdt_erc20",
                "name": "USDT (ERC-20 / Ethereum)",
                "currency": "USDT",
                "network": "ERC-20",
                "min_amount": 20,
                "max_amount": 50000,
                "fee": 5,
                "processing_time": "5-30 min",
                "icon": "ethereum",
            },
            {
                "id": "crypto_btc",
                "name": "Bitcoin (BTC)",
                "currency": "BTC",
                "network": "BTC",
                "min_amount": 0.0005,
                "max_amount": 10,
                "fee": 0.0001,
                "processing_time": "10-60 min",
                "icon": "bitcoin",
            },
            {
                "id": "visa_mastercard",
                "name": "Visa / Mastercard",
                "currency": "USD",
                "network": "card",
                "min_amount": 10,
                "max_amount": 5000,
                "fee": 2.5,
                "processing_time": "Instant",
                "icon": "card",
            },
            {
                "id": "bank_transfer",
                "name": "Bank Transfer (SWIFT/SEPA)",
                "currency": "USD",
                "network": "bank",
                "min_amount": 100,
                "max_amount": 100000,
                "fee": 15,
                "processing_time": "1-3 business days",
                "icon": "bank",
            },
        ]
    }


# Get supported withdrawal methods
@app.get("/wallet/withdraw/methods")
async def get_withdrawal_methods(user: User = Depends(get_current_user)):
    return {
        "methods": [
            {
                "id": "crypto_usdt_trc20",
                "name": "USDT (TRC-20 / Tron)",
                "currency": "USDT",
                "network": "TRC-20",
                "min_amount": 10,
                "max_amount": 50000,
                "fee": 1,
                "processing_time": "Instant - 1 hour",
                "icon": "tron",
            },
            {
                "id": "crypto_usdt_erc20",
                "name": "USDT (ERC-20 / Ethereum)",
                "currency": "USDT",
                "network": "ERC-20",
                "min_amount": 20,
                "max_amount": 50000,
                "fee": 10,
                "processing_time": "5-30 min",
                "icon": "ethereum",
            },
            {
                "id": "crypto_btc",
                "name": "Bitcoin (BTC)",
                "currency": "BTC",
                "network": "BTC",
                "min_amount": 0.0005,
                "max_amount": 10,
                "fee": 0.0002,
                "processing_time": "10-60 min",
                "icon": "bitcoin",
            },
            {
                "id": "bank_transfer",
                "name": "Bank Transfer (SWIFT)",
                "currency": "USD",
                "network": "bank",
                "min_amount": 100,
                "max_amount": 100000,
                "fee": 25,
                "processing_time": "1-3 business days",
                "icon": "bank",
            },
        ]
    }


# Create deposit - returns payment details (address, QR code, or redirect URL)
@app.post("/wallet/deposit", response_model=DepositResponse)
async def create_deposit(data: DepositRequest, user: User = Depends(get_current_user), db: Session = Depends(get_db)):
    method_configs = {
        "crypto_usdt_trc20": {"min": 10, "max": 50000, "fee": 0},
        "crypto_usdt_erc20": {"min": 20, "max": 50000, "fee": 5},
        "crypto_btc": {"min": 0.0005, "max": 10, "fee": 0.0001},
        "visa_mastercard": {"min": 10, "max": 5000, "fee_pct": 2.5},
        "bank_transfer": {"min": 100, "max": 100000, "fee": 15},
    }
    config = method_configs.get(data.method)
    if not config:
        raise HTTPException(status_code=400, detail="Unsupported deposit method")
    min_amt = config.get("min", 0)
    max_amt = config.get("max", 100000)
    if data.amount < min_amt or data.amount > max_amt:
        raise HTTPException(status_code=400, detail=f"Amount must be between {min_amt} and {max_amt} {data.currency}")
    if "fee_pct" in config:
        fee = round(data.amount * config["fee_pct"] / 100, 2)
    else:
        fee = config.get("fee", 0)
    net_amount = data.amount - fee
    payment = PaymentLog(
        user_id=user.id,
        amount=data.amount,
        currency=data.currency,
        method=data.method,
        type="deposit",
        status="pending",
        fee=fee,
        net_amount=net_amount,
        metadata=json.dumps({"return_url": data.return_url}),
    )
    db.add(payment)
    db.commit()
    db.refresh(payment)
    if data.method.startswith("crypto_"):
        addresses = {
            "crypto_usdt_trc20": "TR7NHqjeKQxGTCi8q8ZY4pL8otSzgjLj6t",
            "crypto_usdt_erc20": "0xdAC17F958D2ee523a2206206994597C13D831ec7",
            "crypto_btc": "1A1zP1eP5QGefi2DMPTfTL5SLmv7DivfNa",
        }
        return DepositResponse(
            payment_id=payment.id,
            status="pending",
            address=addresses.get(data.method),
            qr_code=f"data:image/png;base64,{generate_qr_code(addresses.get(data.method))}" if addresses.get(data.method) else None,
            expires_at=datetime.utcnow() + timedelta(hours=24),
        )
    elif data.method == "visa_mastercard":
        payment_url = f"{os.getenv('PAYMENT_GATEWAY_URL', 'https://pay.example.com')}/pay/{payment.id}"
        return DepositResponse(
            payment_id=payment.id,
            status="pending",
            payment_url=payment_url,
            expires_at=datetime.utcnow() + timedelta(minutes=30),
        )
    else:
        return DepositResponse(
            payment_id=payment.id,
            status="pending",
            metadata=json.dumps({
                "bank_details": {
                    "bank": "T-Trading Bank",
                    "account": "1234567890",
                    "swift": "TTRDUS33",
                    "reference": f"DEP-{payment.id}",
                }
            }),
        )


# Deposit callback / webhook (called by payment gateway)
@app.post("/wallet/deposit/callback")
async def deposit_callback(
    payment_id: int,
    status: str,
    tx_hash: Optional[str] = None,
    gateway_ref: Optional[str] = None,
    db: Session = Depends(get_db)
):
    payment = db.query(PaymentLog).filter(PaymentLog.id == payment_id).first()
    if not payment:
        raise HTTPException(status_code=404, detail="Payment not found")
    if status == "success":
        payment.status = "completed"
        payment.processed_at = datetime.utcnow()
        payment.tx_hash = tx_hash
        payment.gateway_ref = gateway_ref
        user = db.query(User).filter(User.id == payment.user_id).first()
        if user:
            user.balance_real += payment.net_amount
        db.commit()
        return {"status": "success", "new_balance": user.balance_real if user else 0}
    else:
        payment.status = "failed"
        db.commit()
        return {"status": "failed"}


# Simulate deposit completion (for demo/testing)
@app.post("/wallet/deposit/simulate/{payment_id}")
async def simulate_deposit(payment_id: int, user: User = Depends(get_current_user), db: Session = Depends(get_db)):
    payment = db.query(PaymentLog).filter(PaymentLog.id == payment_id, PaymentLog.user_id == user.id).first()
    if not payment:
        raise HTTPException(status_code=404, detail="Payment not found")
    if payment.status != "pending":
        raise HTTPException(status_code=400, detail="Payment already processed")
    payment.status = "completed"
    payment.processed_at = datetime.utcnow()
    payment.tx_hash = f"sim_{uuid.uuid4().hex[:16]}"
    user.balance_real += payment.net_amount
    db.commit()
    return {"status": "success", "new_balance": user.balance_real, "tx_hash": payment.tx_hash}


# Create withdrawal request
@app.post("/wallet/withdraw", response_model=WithdrawalResponse)
async def create_withdrawal(data: WithdrawalRequest, user: User = Depends(get_current_user), db: Session = Depends(get_db)):
    if not user.is_verified:
        raise HTTPException(status_code=403, detail="Account verification required for withdrawals")
    if user.balance_real < data.amount:
        raise HTTPException(status_code=400, detail="Insufficient balance")
    method_configs = {
        "crypto_usdt_trc20": {"min": 10, "max": 50000, "fee": 1, "currency": "USDT"},
        "crypto_usdt_erc20": {"min": 20, "max": 50000, "fee": 10, "currency": "USDT"},
        "crypto_btc": {"min": 0.0005, "max": 10, "fee": 0.0002, "currency": "BTC"},
        "bank_transfer": {"min": 100, "max": 100000, "fee": 25, "currency": "USD"},
    }
    config = method_configs.get(data.method)
    if not config:
        raise HTTPException(status_code=400, detail="Unsupported withdrawal method")
    if config["currency"] != data.currency:
        raise HTTPException(status_code=400, detail=f"Currency mismatch for method {data.method}")
    min_amt = config["min"]
    max_amt = config["max"]
    if data.amount < min_amt or data.amount > max_amt:
        raise HTTPException(status_code=400, detail=f"Amount must be between {min_amt} and {max_amt} {data.currency}")
    fee = config["fee"]
    net_amount = data.amount - fee
    withdrawal = WithdrawalRequest(
        user_id=user.id,
        amount=data.amount,
        currency=data.currency,
        method=data.method,
        destination=data.destination,
        status="pending",
    )
    db.add(withdrawal)
    db.commit()
    db.refresh(withdrawal)
    payment = PaymentLog(
        user_id=user.id,
        amount=data.amount,
        currency=data.currency,
        method=data.method,
        type="withdrawal",
        status="pending",
        fee=fee,
        net_amount=net_amount,
        metadata=json.dumps({"destination": data.destination, "withdrawal_request_id": withdrawal.id}),
    )
    db.add(payment)
    db.commit()
    withdrawal.payment_log_id = payment.id
    db.commit()
    user.balance_real -= data.amount
    db.commit()
    processing_times = {
        "crypto_usdt_trc20": "Instant - 1 hour",
        "crypto_usdt_erc20": "5-30 minutes",
        "crypto_btc": "10-60 minutes",
        "bank_transfer": "1-3 business days",
    }
    return WithdrawalResponse(
        request_id=withdrawal.id,
        status="pending",
        message="Withdrawal request submitted. Pending review.",
        estimated_fee=fee,
        estimated_net=net_amount,
        processing_time=processing_times.get(data.method, "24 hours"),
    )


# Get transaction history
@app.get("/wallet/history", response_model=List[PaymentLogResponse])
async def get_transaction_history(
    user: User = Depends(get_current_user),
    db: Session = Depends(get_db),
    limit: int = 50,
    offset: int = 0,
    type: Optional[str] = None
):
    query = db.query(PaymentLog).filter(PaymentLog.user_id == user.id)
    if type:
        query = query.filter(PaymentLog.type == type)
    payments = query.order_by(PaymentLog.created_at.desc()).offset(offset).limit(limit).all()
    return payments


# Get withdrawal requests history
@app.get("/wallet/withdraw/history", response_model=List[WithdrawalRequestResponse])
async def get_withdrawal_history(
    user: User = Depends(get_current_user),
    db: Session = Depends(get_db),
    limit: int = 50,
    offset: int = 0
):
    requests = db.query(WithdrawalRequest).filter(WithdrawalRequest.user_id == user.id).order_by(WithdrawalRequest.created_at.desc()).offset(offset).limit(limit).all()
    return requests


# Get wallet balance
@app.get("/wallet/balance")
async def get_wallet_balance(user: User = Depends(get_current_user)):
    return {
        "balance_demo": user.balance_demo,
        "balance_real": user.balance_real,
        "currency": "USD",
        "demo_currency": "USD",
    }


# Helper function for QR code generation
def generate_qr_code(data: str) -> str:
    import base64
    from io import BytesIO
    if qrcode is None:
        return ""
    qr = qrcode.QRCode(version=1, box_size=10, border=5)
    qr.add_data(data)
    qr.make(fit=True)
    img = qr.make_image(fill_color="black", back_color="white")
    buffered = BytesIO()
    img.save(buffered, format="PNG")
    return base64.b64encode(buffered.getvalue()).decode()


@app.get("/prices/history")
async def get_price_history(symbol: str, timeframe: str = "1m", limit: int = 300):
    # Return mock OHLCV data
    import random
    base = 1.0850 if "EUR" in symbol else 67000 if "BTC" in symbol else 2330
    data = []
    for i in range(limit):
        t = datetime.utcnow() - timedelta(minutes=limit - i)
        o = base + random.uniform(-0.005, 0.005) * base
        h = o + random.uniform(0, 0.003) * base
        l = o - random.uniform(0, 0.003) * base
        c = random.uniform(l, h)
        v = random.uniform(100, 1000)
        data.append([int(t.timestamp() * 1000), o, h, l, c, v])
    return data


@app.post("/orders/fixed-time")
async def place_fixed_time_order(
    data: dict, user: User = Depends(get_current_user)
):
    # Validate stake, expiry, direction
    return {"order_id": "ft_123", "status": "open", "message": "Order placed"}


@app.post("/orders/margin")
async def place_margin_order(
    data: dict, user: User = Depends(get_current_user)
):
    return {"order_id": "mt5_456", "status": "open", "message": "Order placed"}


@app.get("/positions")
async def get_positions(user: User = Depends(get_current_user)):
    return []


@app.get("/history")
async def get_history(user: User = Depends(get_current_user)):
    return []


# ============================================================
# Admin Endpoints (role=admin required)
# ============================================================
def get_admin_user(user: User = Depends(get_current_user)):
    if user.role != UserRole.ADMIN:
        raise HTTPException(status_code=403, detail="Admin only")
    return user


# --- Dashboard Overview ---
@app.get("/admin/dashboard/overview")
async def admin_overview(admin: User = Depends(get_admin_user), db: Session = Depends(get_db)):
    total_users = db.query(User).count()
    active_users = db.query(User).filter(User.is_active == True).count()
    total_deposits = db.query(func.sum(PaymentLog.amount)).filter(PaymentLog.type == "deposit", PaymentLog.status == "completed").scalar() or 0
    total_withdrawals = db.query(func.sum(PaymentLog.amount)).filter(PaymentLog.type == "withdrawal", PaymentLog.status == "completed").scalar() or 0
    total_volume = db.query(func.sum(PaymentLog.amount)).filter(PaymentLog.status == "completed").scalar() or 0
    pending_withdrawals = db.query(WithdrawalRequest).filter(WithdrawalRequest.status == "pending").count()
    
    return {
        "total_users": total_users,
        "active_users": active_users,
        "total_deposits": round(total_deposits, 2),
        "total_withdrawals": round(total_withdrawals, 2),
        "net_deposits": round(total_deposits - total_withdrawals, 2),
        "total_volume": round(total_volume, 2),
        "pending_withdrawals": pending_withdrawals,
    }


# --- Forex Fixed-Time Analytics ---
@app.get("/admin/analytics/forex/summary")
async def forex_summary(admin: User = Depends(get_admin_user)):
    return {
        "total_deposits": 1299148.02,
        "total_withdrawals": 623591.05,
        "net_deposits": 675556.97,
        "balance_pool": 2468381.23,
        "users_ai": 1937,
        "users_manual": 2990,
        "total_users": 4211,
        "orders_ai": 15974,
        "orders_manual": 17391,
        "total_orders": 33365,
        "wins_ai": 7807,
        "wins_manual": 7587,
        "total_wins": 15394,
        "losses_ai": 8167,
        "losses_manual": 9804,
        "total_losses": 17971,
        "payout_ai": 359511.21,
        "payout_manual": 496467.87,
        "total_payout": 855979.08,
        "loss_ai": 374441.93,
        "loss_manual": 561662.89,
        "total_loss": 936104.82,
        "net_profit": -80125.74,
    }


@app.get("/admin/analytics/forex/products")
async def forex_products(admin: User = Depends(get_admin_user)):
    return [
        {"symbol": "EUR/USD", "category": "Forex chính", "users": 653, "total_orders": 5510, "manual_orders": 3007, "ai_orders": 2503, "ai_wins": 1306, "ai_losses": 1197, "client_profit": 106459.69, "client_loss": 138346.69, "platform_pnl": 31887.00, "invested": 277397.30},
        {"symbol": "GBP/USD", "category": "Forex chính", "users": 941, "total_orders": 6501, "manual_orders": 4117, "ai_orders": 2384, "ai_wins": 1163, "ai_losses": 1221, "client_profit": 133542.77, "client_loss": 131762.99, "platform_pnl": -1779.77, "invested": 320234.64},
        {"symbol": "USD/JPY", "category": "Forex chính", "users": 848, "total_orders": 6419, "manual_orders": 2844, "ai_orders": 3575, "ai_wins": 1687, "ai_losses": 1888, "client_profit": 208182.51, "client_loss": 221938.74, "platform_pnl": 13756.23, "invested": 510063.81},
        {"symbol": "AUD/USD", "category": "Forex chính", "users": 966, "total_orders": 8138, "manual_orders": 3437, "ai_orders": 4701, "ai_wins": 2369, "ai_losses": 2332, "client_profit": 283241.50, "client_loss": 301642.26, "platform_pnl": 18400.76, "invested": 685560.67},
        {"symbol": "XAU/USD", "category": "Kim loại", "users": 362, "total_orders": 2673, "manual_orders": 1854, "ai_orders": 819, "ai_wins": 381, "ai_losses": 438, "client_profit": 80013.33, "client_loss": 87446.34, "platform_pnl": 7433.02, "invested": 189530.57},
        {"symbol": "XAG/USD", "category": "Kim loại", "users": 441, "total_orders": 4124, "manual_orders": 2132, "ai_orders": 1992, "ai_wins": 901, "ai_losses": 1091, "client_profit": 44539.28, "client_loss": 54967.79, "platform_pnl": 10428.51, "invested": 112613.04},
    ]


@app.get("/admin/analytics/forex/timeframes")
async def forex_timeframes(admin: User = Depends(get_admin_user)):
    return [
        {"timeframe": "5 giây", "users": 229, "ai_orders": 878, "manual_orders": 1055, "wins": 902, "losses": 1031, "win_rate": 46.7, "client_profit": 37347.84, "client_loss": 48534.33, "platform_pnl": 11186.49},
        {"timeframe": "15 giây", "users": 353, "ai_orders": 1458, "manual_orders": 2281, "wins": 1640, "losses": 2099, "win_rate": 43.9, "client_profit": 106254.09, "client_loss": 99096.98, "platform_pnl": -7157.11},
        {"timeframe": "30 giây", "users": 114, "ai_orders": 490, "manual_orders": 413, "wins": 425, "losses": 478, "win_rate": 47.1, "client_profit": 17153.08, "client_loss": 17993.79, "platform_pnl": 840.71},
        {"timeframe": "45 giây", "users": 158, "ai_orders": 508, "manual_orders": 834, "wins": 601, "losses": 741, "win_rate": 44.8, "client_profit": 42684.39, "client_loss": 47268.24, "platform_pnl": 4583.85},
        {"timeframe": "60 giây", "users": 125, "ai_orders": 543, "manual_orders": 802, "wins": 582, "losses": 763, "win_rate": 43.3, "client_profit": 32543.29, "client_loss": 34977.27, "platform_pnl": 2433.98},
        {"timeframe": "90 giây", "users": 275, "ai_orders": 623, "manual_orders": 1302, "wins": 972, "losses": 953, "win_rate": 50.5, "client_profit": 40988.98, "client_loss": 46589.08, "platform_pnl": 5600.10},
        {"timeframe": "120 giây", "users": 197, "ai_orders": 439, "manual_orders": 1308, "wins": 751, "losses": 996, "win_rate": 43.0, "client_profit": 45435.81, "client_loss": 48891.95, "platform_pnl": 3456.14},
        {"timeframe": "5 phút", "users": 204, "ai_orders": 581, "manual_orders": 1379, "wins": 858, "losses": 1102, "win_rate": 43.8, "client_profit": 48320.93, "client_loss": 65457.66, "platform_pnl": 17136.73},
        {"timeframe": "15 phút", "users": 353, "ai_orders": 1269, "manual_orders": 1624, "wins": 1328, "losses": 1565, "win_rate": 45.9, "client_profit": 55113.95, "client_loss": 72303.17, "platform_pnl": 17189.22},
        {"timeframe": "30 phút", "users": 272, "ai_orders": 816, "manual_orders": 1073, "wins": 957, "losses": 932, "win_rate": 50.7, "client_profit": 28637.80, "client_loss": 35188.65, "platform_pnl": 6550.85},
        {"timeframe": "60 phút", "users": 209, "ai_orders": 656, "manual_orders": 1198, "wins": 881, "losses": 973, "win_rate": 47.5, "client_profit": 42755.35, "client_loss": 51108.67, "platform_pnl": 8353.32},
    ]


# --- MT5 Analytics ---
@app.get("/admin/analytics/mt5/summary")
async def mt5_summary(admin: User = Depends(get_admin_user)):
    return {
        "total_deposits": 830674.59,
        "total_withdrawals": 398723.80,
        "net_deposits": 431950.79,
        "balance_pool": 1578281.72,
        "users_ai": 1549,
        "users_manual": 2391,
        "total_users": 3367,
        "orders_ai": 11592,
        "orders_manual": 14620,
        "total_orders": 26212,
        "wins_ai": 5547,
        "wins_manual": 6662,
        "total_wins": 12209,
        "losses_ai": 6045,
        "losses_manual": 7958,
        "total_losses": 14003,
        "payout_ai": 222947.13,
        "payout_manual": 307879.37,
        "total_payout": 530826.49,
        "loss_ai": 248235.91,
        "loss_manual": 372353.86,
        "total_loss": 620589.77,
        "net_profit": 89763.28,
    }


@app.get("/admin/analytics/mt5/products")
async def mt5_products(admin: User = Depends(get_admin_user)):
    return [
        {"symbol": "EUR/USD", "category": "Forex chính", "users": 470, "total_orders": 3937, "manual_orders": 1969, "ai_orders": 1968, "ai_wins": 841, "ai_losses": 1127, "client_profit": 142126.29, "client_loss": 137062.42, "platform_pnl": 5063.87, "invested": 328518.12},
        {"symbol": "GBP/USD", "category": "Forex chính", "users": 912, "total_orders": 6096, "manual_orders": 2977, "ai_orders": 3119, "ai_wins": 1447, "ai_losses": 1672, "client_profit": 101162.59, "client_loss": 90394.59, "platform_pnl": 10768.00, "invested": 212904.32},
        {"symbol": "XAU/USD", "category": "Kim loại", "users": 1004, "total_orders": 9096, "manual_orders": 5187, "ai_orders": 3909, "ai_wins": 2000, "ai_losses": 1909, "client_profit": 179023.28, "client_loss": 239305.72, "platform_pnl": 60282.44, "invested": 485838.59},
        {"symbol": "US30", "category": "Chỉ số", "users": 278, "total_orders": 2388, "manual_orders": 1339, "ai_orders": 1049, "ai_wins": 462, "ai_losses": 587, "client_profit": 43718.22, "client_loss": 40920.54, "platform_pnl": 2797.68, "invested": 103111.72},
        {"symbol": "NAS100", "category": "Chỉ số", "users": 391, "total_orders": 2901, "manual_orders": 2066, "ai_orders": 835, "ai_wins": 441, "ai_losses": 394, "client_profit": 44000.09, "client_loss": 42942.37, "platform_pnl": 1057.72, "invested": 104493.52},
        {"symbol": "USOIL", "category": "Hàng hoá", "users": 312, "total_orders": 1794, "manual_orders": 1082, "ai_orders": 712, "ai_wins": 356, "ai_losses": 356, "client_profit": 40483.30, "client_loss": 50276.87, "platform_pnl": 9793.57, "invested": 104931.45},
    ]


@app.get("/admin/analytics/mt5/contract-types")
async def mt5_contract_types(admin: User = Depends(get_admin_user)):
    return [
        {"type": "Margin", "users": 1656, "ai_orders": 9169, "manual_orders": 16267, "wins": 5645, "losses": 4525, "win_rate": 45.3, "client_profit": 48112.84, "client_loss": 49890.41, "platform_pnl": 1777.56},
        {"type": "Futures", "users": 1456, "ai_orders": 3064, "manual_orders": 9578, "wins": 7014, "losses": 8533, "win_rate": 45.2, "client_profit": 38903.98, "client_loss": 41839.71, "platform_pnl": 2935.73},
    ]


# --- User Management ---
class UserDetailResponse(BaseModel):
    id: int
    email: str
    phone: Optional[str]
    full_name: Optional[str]
    country: str
    role: str
    is_active: bool
    is_verified: bool
    balance_demo: float
    balance_real: float
    created_at: datetime
    total_deposits: float
    total_withdrawals: float
    total_orders: int
    ai_orders: int
    manual_orders: int
    wins: int
    losses: int

@app.get("/admin/users", response_model=List[UserProfile])
async def admin_users(
    admin: User = Depends(get_admin_user),
    db: Session = Depends(get_db),
    page: int = 1,
    size: int = 20,
    search: Optional[str] = None,
    country: Optional[str] = None,
):
    query = db.query(User)
    if search:
        query = query.filter(User.email.ilike(f"%{search}%"))
    if country:
        query = query.filter(User.country == country.upper())
    users = query.offset((page - 1) * size).limit(size).all()
    return users


@app.get("/admin/users/{user_id}", response_model=UserDetailResponse)
async def admin_user_detail(user_id: int, admin: User = Depends(get_admin_user), db: Session = Depends(get_db)):
    user = db.query(User).filter(User.id == user_id).first()
    if not user:
        raise HTTPException(status_code=404, detail="User not found")
    deposits = db.query(func.sum(PaymentLog.amount)).filter(PaymentLog.user_id == user_id, PaymentLog.type == "deposit", PaymentLog.status == "completed").scalar() or 0
    withdrawals = db.query(func.sum(PaymentLog.amount)).filter(PaymentLog.user_id == user_id, PaymentLog.type == "withdrawal", PaymentLog.status == "completed").scalar() or 0
    return UserDetailResponse(
        id=user.id,
        email=user.email,
        phone=user.phone,
        full_name=user.full_name,
        country=user.country,
        role=user.role.value,
        is_active=user.is_active,
        is_verified=user.is_verified,
        balance_demo=user.balance_demo,
        balance_real=user.balance_real,
        created_at=user.created_at,
        total_deposits=round(deposits, 2),
        total_withdrawals=round(withdrawals, 2),
        total_orders=0,
        ai_orders=0,
        manual_orders=0,
        wins=0,
        losses=0,
    )


# --- Traffic & Affiliate ---
@app.get("/admin/traffic/summary")
async def traffic_summary(admin: User = Depends(get_admin_user)):
    return {
        "pageviews": 54359,
        "new_registrations": 2929,
        "depositing_users": 1208,
        "conversion_rate": 2.22,
        "blocked_visits": 1681,
    }


@app.get("/admin/traffic/sources")
async def traffic_sources(admin: User = Depends(get_admin_user)):
    return [
        {"source": "Media", "channel": "Facebook Ads", "pageviews": 7461, "unique_ips": 5367, "registrations": 353, "deposits": 109, "conversion": 1.46, "deposit_amount": 24324.17, "blocked": 382},
        {"source": "Media", "channel": "Google Ads", "pageviews": 7576, "unique_ips": 5311, "registrations": 389, "deposits": 159, "conversion": 2.10, "deposit_amount": 70993.10, "blocked": 83},
        {"source": "Media", "channel": "TikTok Ads", "pageviews": 6131, "unique_ips": 4496, "registrations": 270, "deposits": 146, "conversion": 2.38, "deposit_amount": 54798.85, "blocked": 166},
        {"source": "Organic", "channel": "Google Search", "pageviews": 4602, "unique_ips": 2859, "registrations": 365, "deposits": 176, "conversion": 3.84, "deposit_amount": 58572.94, "blocked": 245},
        {"source": "Organic", "channel": "Truy cập trực tiếp", "pageviews": 8468, "unique_ips": 4768, "registrations": 488, "deposits": 280, "conversion": 3.31, "deposit_amount": 72529.19, "blocked": 181},
        {"source": "Đại lý", "channel": "t-trading.com/r/AG001", "pageviews": 7693, "unique_ips": 4588, "registrations": 575, "deposits": 156, "conversion": 2.03, "deposit_amount": 74721.08, "blocked": 209},
        {"source": "Đại lý", "channel": "t-trading.com/r/AG002", "pageviews": 5873, "unique_ips": 3878, "registrations": 260, "deposits": 111, "conversion": 1.89, "deposit_amount": 50198.28, "blocked": 92},
        {"source": "Đại lý", "channel": "t-trading.com/r/AG003", "pageviews": 6557, "unique_ips": 5496, "registrations": 229, "deposits": 70, "conversion": 1.06, "deposit_amount": 24542.14, "blocked": 322},
    ]


@app.get("/admin/affiliates")
async def admin_affiliates(admin: User = Depends(get_admin_user), db: Session = Depends(get_db)):
    affiliates = db.query(Affiliate).all()
    result = []
    for aff in affiliates:
        # calculate stats
        result.append({
            "id": aff.id,
            "code": aff.code,
            "user_id": aff.user_id,
            "sponsor_id": aff.sponsor_id,
            "commission_rate": aff.commission_rate,
            "created_at": aff.created_at,
            "total_users": 0,
            "total_orders": 0,
            "wins": 0,
            "losses": 0,
            "platform_pnl": 0.0,
            "user_balances": 0.0,
        })
    return result


@app.get("/admin/affiliates/performance")
async def affiliate_performance(admin: User = Depends(get_admin_user)):
    return [
        {"code": "AG001", "name": "Sunrise Partners", "country": "Ấn Độ", "users": 465, "total_orders": 2824, "wins": 827, "losses": 979, "platform_pnl": 9346.76, "user_balances": 21421.03},
        {"code": "AG002", "name": "Nusantara Group", "country": "Indonesia", "users": 179, "total_orders": 2406, "wins": 974, "losses": 1433, "platform_pnl": 16358.79, "user_balances": 56113.94},
        {"code": "AG003", "name": "Delhi Traders", "country": "Ấn Độ", "users": 134, "total_orders": 3576, "wins": 1583, "losses": 1993, "platform_pnl": 20536.56, "user_balances": 144498.47},
        {"code": "AG004", "name": "Jakarta Hub", "country": "Indonesia", "users": 225, "total_orders": 4583, "wins": 2318, "losses": 2265, "platform_pnl": 38945.23, "user_balances": 160527.04},
        {"code": "AG005", "name": "Mumbai Circle", "country": "Ấn Độ", "users": 250, "total_orders": 5314, "wins": 2249, "losses": 3065, "platform_pnl": 43042.36, "user_balances": 209951.20},
    ]


# --- Security / VPN Block Logs ---
@app.get("/admin/security/logs")
async def security_logs(
    admin: User = Depends(get_admin_user),
    db: Session = Depends(get_db),
    page: int = 1,
    size: int = 50,
    block_type: Optional[str] = None,
):
    query = db.query(SecurityLog)
    if block_type:
        query = query.filter(SecurityLog.block_type == block_type.upper())
    logs = query.order_by(SecurityLog.created_at.desc()).offset((page - 1) * size).limit(size).all()
    return logs


@app.get("/admin/security/policy")
async def security_policy(admin: User = Depends(get_admin_user)):
    return {
        "block_vpn": True,
        "block_proxy": True,
        "block_tor": True,
        "block_datacenter": False,
        "allowed_countries": ["IN", "ID", "VN"],  # from env
    }


# --- AI Agent Dashboard ---
class AgentMetricsResponse(BaseModel):
    agent_id: int
    date: date
    tasks_completed: int
    customers_served: int
    chat_sessions: int
    chat_messages: int
    active_traders: int
    trust_score: float
    satisfaction_rating: float
    nps_score: int
    actual_work_hours: float
    tokens_consumed: int
    tokens_cost_usd: float
    training_sessions: int
    training_data_points: int
    model_version: Optional[str]
    accuracy_score: float
    attributed_volume: float
    attributed_profit: float
    commission_earned: float

@app.get("/admin/agents", response_model=List[dict])
async def admin_agents(admin: User = Depends(get_admin_user), db: Session = Depends(get_db)):
    agents = db.query(Agent).all()
    return [
        {
            "id": a.id,
            "user_id": a.user_id,
            "name": a.name,
            "description": a.description,
            "stats": json.loads(a.stats) if a.stats else {},
            "created_at": a.created_at,
        }
        for a in agents
    ]


@app.get("/admin/agents/{agent_id}/metrics", response_model=List[AgentMetricsResponse])
async def agent_metrics(
    agent_id: int,
    admin: User = Depends(get_admin_user),
    db: Session = Depends(get_db),
    days: int = 30,
):
    start_date = date.today() - timedelta(days=days)
    metrics = db.query(AgentDailyMetrics).filter(
        AgentDailyMetrics.agent_id == agent_id,
        AgentDailyMetrics.date >= start_date
    ).order_by(AgentDailyMetrics.date).all()
    return metrics


@app.get("/admin/agents/{agent_id}/training", response_model=List[dict])
async def agent_training_logs(
    agent_id: int,
    admin: User = Depends(get_admin_user),
    db: Session = Depends(get_db),
    limit: int = 50,
):
    logs = db.query(AgentTrainingLog).filter(AgentTrainingLog.agent_id == agent_id).order_by(AgentTrainingLog.started_at.desc()).limit(limit).all()
    return [
        {
            "id": l.id,
            "model_version": l.model_version,
            "training_type": l.training_type,
            "dataset_size": l.dataset_size,
            "training_hours": l.training_hours,
            "gpu_hours": l.gpu_hours,
            "cost_usd": l.cost_usd,
            "metrics_before": json.loads(l.metrics_before) if l.metrics_before else {},
            "metrics_after": json.loads(l.metrics_after) if l.metrics_after else {},
            "status": l.status,
            "notes": l.notes,
            "started_at": l.started_at,
            "completed_at": l.completed_at,
        }
        for l in logs
    ]


@app.get("/admin/agents/summary")
async def agents_summary(admin: User = Depends(get_admin_user), db: Session = Depends(get_db)):
    total_agents = db.query(Agent).count()
    today = date.today()
    today_metrics = db.query(AgentDailyMetrics).filter(AgentDailyMetrics.date == today).all()
    total_tasks = sum(m.tasks_completed for m in today_metrics)
    total_customers = sum(m.customers_served for m in today_metrics)
    total_chats = sum(m.chat_sessions for m in today_metrics)
    total_tokens = sum(m.tokens_consumed for m in today_metrics)
    total_tokens_cost = sum(m.tokens_cost_usd for m in today_metrics)
    avg_trust = sum(m.trust_score for m in today_metrics) / len(today_metrics) if today_metrics else 0
    avg_accuracy = sum(m.accuracy_score for m in today_metrics) / len(today_metrics) if today_metrics else 0
    total_volume = sum(m.attributed_volume for m in today_metrics)
    total_profit = sum(m.attributed_profit for m in today_metrics)
    total_commission = sum(m.commission_earned for m in today_metrics)
    
    return {
        "total_agents": total_agents,
        "daily_tasks": total_tasks,
        "daily_customers": total_customers,
        "daily_chat_sessions": total_chats,
        "daily_tokens": total_tokens,
        "daily_tokens_cost_usd": round(total_tokens_cost, 2),
        "avg_trust_score": round(avg_trust, 2),
        "avg_accuracy": round(avg_accuracy, 2),
        "daily_attributed_volume": round(total_volume, 2),
        "daily_attributed_profit": round(total_profit, 2),
        "daily_commission": round(total_commission, 2),
    }


# Import func for aggregations
from sqlalchemy import func
import json

if __name__ == "__main__":
    import uvicorn
    uvicorn.run(app, host="0.0.0.0", port=8000)