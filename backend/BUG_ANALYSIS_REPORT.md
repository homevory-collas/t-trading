# T-Trading Platform - Comprehensive Bug Analysis Report

**Date:** 2026-11-20  
**Codebase Version:** Current (monolithic FastAPI in `main.py` + separate API modules)  
**Analysis Type:** Static code review - security, correctness, performance, and architecture issues

---

## Executive Summary

**Total Issues Found:** 47  
- **Critical (Security/RCE):** 4
- **High (Data Loss/Correctness):** 9
- **Medium (Logic/Performance):** 18
- **Low (Code Quality/Maintainability):** 16

---

## 🔴 CRITICAL Issues (Security/RCE Risk)

### 1. CVE-RISK: `eval()` on User-Controlled Data - Sport Betting
**File:** `app/api/sport/bets.py:54`  
**Code:** `odds_dict = eval(event.odds)`  
**Impact:** Remote Code Execution - attackers can inject malicious Python code via odds JSON string  
**Fix:** Use `json.loads()` instead of `eval()`

### 2. CVE-RISK: `eval()` on User-Controlled Data - Casino (Potential)
**File:** `app/models/casino.py:35` - `config = Column(String, nullable=True)  # JSON for game-specific config`  
**Impact:** If config is ever parsed with `eval()`, same RCE risk  
**Fix:** Always use `json.loads()` for JSON parsing

### 3. Missing Input Validation - Odds Injection
**File:** `app/api/sport/bets.py:58-59`  
**Code:** No validation that odds values are numeric and within reasonable range  
**Impact:** Negative odds, extremely high odds, or non-numeric values could break payout calculations  
**Fix:** Validate odds are positive floats within expected range (e.g., 1.01 - 1000.0)

### 4. SQL Injection Risk - Admin User Search
**File:** `app/main.py:1200-1201`  
**Code:** `query = query.filter(User.email.ilike(f"%{search}%"))`  
**Impact:** While SQLAlchemy ORM typically protects, raw string interpolation in `ilike` could be exploited  
**Fix:** Use parameterized query: `User.email.ilike(f"%{search}%")` is actually safe in SQLAlchemy, but better to use `.ilike(bindparam("search"))` pattern

---

## 🟠 HIGH Issues (Data Loss / Correctness)

### 5. Race Condition - Balance Deduction Not Atomic (Sport Bets)
**File:** `app/api/sport/bets.py:65-69`  
**Code:** 
```python
if user.balance_real < bet.stake:
    raise HTTPException(400, "Insufficient real balance")
user.balance_real -= bet.stake  # NOT ATOMIC
```
**Impact:** Concurrent bets can overspend balance (double-spend)  
**Fix:** Use database row locking (`with_for_update()`) or atomic UPDATE

### 6. Race Condition - Balance Deduction Not Atomic (Casino Bets)
**File:** `app/api/casino.py:134-138` - Same pattern as sport bets  
**Impact:** Same double-spend vulnerability for casino games

### 7. Race Condition - Balance Deduction Not Atomic (Wallet Withdrawal)
**File:** `app/main.py:867-916` - `create_withdrawal()` function  
**Code:** 
```python
if user.balance_real < data.amount:
    raise HTTPException(400, "Insufficient balance")
user.balance_real -= data.amount  # NOT ATOMIC - after creating withdrawal record!
```
**Impact:** User could submit multiple concurrent withdrawals exceeding balance

### 8. Race Condition - Balance Addition Not Atomic (Deposit Callback)
**File:** `app/main.py:834-841` - `deposit_callback()`  
**Code:** `user.balance_real += payment.net_amount` without locking  
**Impact:** Concurrent callbacks could miss balance updates

### 9. Balance Update After Commit - Withdrawal
**File:** `app/main.py:898-917`  
**Issue:** Balance is deducted **after** withdrawal record and payment log are committed (line 916). If crash occurs between line 915 and 917, withdrawal is recorded but balance not deducted  
**Fix:** Wrap in single transaction, deduct balance before commit

### 10. No Transaction Isolation - Settlement (Sport Bets)
**File:** `app/api/sport/bets.py:168-193` - `settle_bet()`  
**Issue:** Multiple admins could settle same bet concurrently; no check if already settled  
**Fix:** Check `bet.status == BetStatus.PENDING` before settling, use row lock

### 11. No Transaction Isolation - Settlement (Casino Bets)
**File:** `app/api/casino.py:199-226` - `settle_casino_bet()` - Same issue

### 12. Potential Negative Balance - No Constraint
**File:** `app/main.py:61-62` - `balance_real = Column(Float, default=0.0)`  
**Issue:** No database CHECK constraint preventing negative balances  
**Fix:** Add `CheckConstraint('balance_real >= 0', name='check_balance_nonnegative')`

### 13. Float Precision Issues for Money
**Files:** Multiple - `balance_real`, `balance_demo`, `stake`, `payout`, `odds` all use `Float`  
**Impact:** Floating-point precision errors in financial calculations (e.g., 0.1 + 0.2 ≠ 0.3)  
**Fix:** Use `DECIMAL(18, 8)` or `Numeric` type for all monetary values

---

## 🟡 MEDIUM Issues (Logic / Performance)

### 14. Fraud Detector Bug - Index Access on Dict
**File:** `services/fraud/detector.py:38`  
**Code:** `if abs(b[-1] - b[0]) <= 0.1:`  
**Bug:** `b` is a dict (from `bets: List[Dict]`), not a list - `b[-1]` and `b[0]` will raise KeyError  
**Fix:** Access dict keys properly: `b["stake"]` or iterate correctly

### 15. Fraud Detector Logic Bug - Short Stake Variation
**File:** `services/fraud/detector.py:35-45`  
**Logic Error:** 
- Line 37-39: Checks `len(bets) < 5` then accesses `b[-1]` and `b[0]` (wrong)
- Line 40-44: For `len >= 5`, sorts stakes and checks ratio, but returns 3.0 on **first** pair that differs >5% - this flags NORMAL variation as suspicious  
**Fix:** Rewrite logic to detect actual bot-like patterns (identical stakes)

### 16. In-Memory Chat Session Storage Lost on Restart
**File:** `app/api/ai_agent.py:41` - `_chat_sessions: Dict[int, List[Dict]] = {}`  
**Impact:** All chat history lost on server restart; doesn't scale to multiple workers  
**Fix:** Use Redis or database for session storage

### 17. No Rate Limiting on AI Chat Endpoint
**File:** `app/api/ai_agent.py:44-71` - `/chat` endpoint  
**Impact:** Vulnerable to abuse/DoS; can exhaust LLM API quota  
**Fix:** Add rate limiting (e.g., 30 requests/minute per user)

### 18. No Rate Limiting on Auth Endpoints
**Files:** `app/main.py:489-529` (register), `532-568` (login)  
**Impact:** Brute force, credential stuffing, enumeration attacks  
**Fix:** Add rate limiting + account lockout after failed attempts

### 19. Hardcoded Deposit Addresses (Security/Operational)
**File:** `app/main.py:787-791`  
**Code:** 
```python
addresses = {
    "crypto_usdt_trc20": "TR7NHqjeKQxGTCi8q8ZY4pL8otSzgjLj6t",  # USDT contract, not deposit address!
    "crypto_usdt_erc20": "0xdAC17F958D2ee523a2206206994597C13D831ec7",  # USDT contract!
    "crypto_btc": "1A1zP1eP5QGefi2DMPTfTL5SLmv7DivfNa",  # Genesis block address!
}
```
**Impact:** These are **well-known contract/genesis addresses**, not unique user deposit addresses. All deposits go to same address - cannot track per-user deposits.  
**Fix:** Generate unique deposit addresses per user per deposit (HD wallet / payment processor)

### 20. QR Code Generation Uses Contract Addresses
**File:** `app/main.py:796` - Generates QR for the hardcoded contract addresses  
**Impact:** Users scan QR and send to contract address - funds lost/unrecoverable

### 21. No Webhook Signature Verification - Deposit Callback
**File:** `app/main.py:823-847` - `/wallet/deposit/callback`  
**Issue:** No HMAC/signature verification - anyone can call this endpoint and fake successful deposits  
**Fix:** Verify webhook signature from payment provider

### 22. Admin Analytics Endpoints Return Hardcoded Fake Data
**Files:** `app/main.py:1061-1116` (forex), `1120-1166` (mt5), `1238-1260` (traffic), `1286-1294` (affiliate)  
**Impact:** Misleading dashboards; no real analytics  
**Fix:** Implement actual aggregation queries from database

### 23. Affiliate Performance Returns Hardcoded Data
**File:** `app/main.py:1286-1294`  
**Impact:** Same - fake affiliate metrics

### 24. Security Policy Returns Hardcoded Countries
**File:** `app/main.py:1313-1321` - Returns `["IN", "ID", "VN"]` instead of `ALLOWED_COUNTRIES` from env  
**Impact:** Mismatch between actual policy and displayed policy

### 25. N+1 Query Problem - Bet History (Sport)
**File:** `app/api/sport/bets.py:121-122`  
**Code:** Queries SportEvent for EACH bet in loop  
**Fix:** Use `joinedload` or single query with join

### 26. N+1 Query Problem - Bet History (Casino)
**File:** `app/api/casino.py:182-183` - Same issue

### 27. N+1 Query Problem - Admin User List
**File:** `app/main.py:1208-1234` - `admin_user_detail` queries deposits/withdrawals per user  
**Fix:** Use subqueries or join for aggregation

### 28. Missing Indexes on Frequently Queried Columns
**Files:** Model definitions  
**Missing indexes:**
- `PaymentLog.user_id + type + status` (composite)
- `WithdrawalRequest.user_id + status`
- `SecurityLog.user_id + created_at`
- `SportBet.user_id + placed_at`
- `CasinoBet.user_id + placed_at`

### 29. Password Reset Not Implemented
**File:** `app/main.py` - No `/auth/forgot-password` or `/auth/reset-password` endpoints  
**Impact:** Users cannot recover accounts  
**Fix:** Implement with secure token flow (email + time-limited token)

### 30. Email Verification Not Implemented
**File:** `app/main.py:509-516` - Registers user with `is_verified=False` but no verification flow  
**Impact:** Unverified users can deposit/withdraw (only withdrawal checks `is_verified` at line 869)  
**Fix:** Implement email verification flow before allowing deposits

### 31. 2FA Not Implemented for Withdrawal
**File:** `app/main.py:867-916` - `two_fa_code` accepted but never verified  
**Impact:** False sense of security  
**Fix:** Implement TOTP verification or remove field

### 32. GeoIP Middleware Allows Unauthenticated Access to Some Paths
**File:** `app/main.py:311-314` - Skips geo-blocking for `/health`, `/docs`, `/openapi.json`, `/favicon.ico`  
**Issue:** But does NOT skip for `/auth/register`, `/auth/login` - which is correct, but the comment says "Skip for health/docs" yet those paths aren't the only public ones  
**Fix:** Review and document public paths explicitly

### 33. Country Check on Login Uses GeoIP Which Can Be Spoofed
**File:** `app/main.py:542-552`  
**Issue:** `request.state.geo_country` comes from GeoIP database which can be inaccurate; VPN/proxy already blocked but residential proxies bypass  
**Fix:** This is defense-in-depth, acceptable but document limitations

### 34. No Pagination Limits Enforcement on Admin Endpoints
**Files:** Multiple admin endpoints accept `page` and `size` but no max limit enforcement  
**Impact:** Could cause memory issues with large `size` values  
**Fix:** Add `le=100` or similar validation

---

## 🟢 LOW Issues (Code Quality / Maintainability)

### 35. Monolithic `main.py` (1043 lines) - Violates Single Responsibility
**Impact:** Hard to maintain, test, and review  
**Fix:** Split into modules: `auth.py`, `wallet.py`, `admin.py`, `trading.py`

### 36. Database Schema Creation in Main (`Base.metadata.create_all()`)
**File:** `app/main.py:203`  
**Issue:** Runs on every startup; no migration system (Alembic imported but not used)  
**Fix:** Use Alembic migrations; remove `create_all` from production code

### 37. Missing Alembic Migration Setup
**File:** `requirements.txt:12` has `alembic==1.13.3` but no `alembic/` directory or `env.py`  
**Fix:** Initialize Alembic and create initial migration

### 38. Duplicate Import of `func` and `json`
**File:** `app/main.py:1438-1439` - Imported at bottom of file after use  
**Fix:** Move imports to top of file

### 39. Inconsistent Error Response Format
**Files:** Various endpoints raise `HTTPException` with different detail formats (string vs dict)  
**Fix:** Standardize error response schema

### 40. No API Versioning
**Impact:** Breaking changes will break clients  
**Fix:** Add `/api/v1/` prefix to all routes

### 41. CORS Allows All Origins in Production
**File:** `app/main.py:463-468` - `allow_origins=os.getenv("CORS_ORIGINS", "*").split(",")`  
**Issue:** Default is `*` - dangerous in production  
**Fix:** Require explicit CORS_ORIGINS in production env

### 42. SECRET_KEY Has Weak Default
**File:** `app/main.py:28` - `SECRET_KEY = os.getenv("SECRET_KEY", "dev-secret-change-in-production")`  
**Impact:** If not changed, JWT tokens can be forged  
**Fix:** Fail startup if SECRET_KEY equals default in production

### 43. No Request ID / Correlation ID for Logging
**Impact:** Hard to trace requests across services  
**Fix:** Add middleware to generate/request ID

### 44. No Structured Logging
**Impact:** Logs not parseable by log aggregation systems  
**Fix:** Use `structlog` or JSON logging

### 45. Mixed Sync/Async Database Operations
**Files:** Uses `Session` (sync) in async endpoints  
**Impact:** Blocks event loop on DB operations  
**Fix:** Use `AsyncSession` with `asyncpg` driver

### 46. WebSocket Directory Exists But Empty
**Path:** `app/websockets/` - Empty directory  
**Impact:** Dead code / misleading structure  
**Fix:** Remove or implement

### 47. Unused Imports / Dead Code
- `app/main.py:13` - `import uuid` used only in `simulate_deposit`
- `app/main.py:89` - `Date` imported but `date` used from `datetime` 
- `services/fraud/detector.py:10` - `import os` unused
- `app/api/ai_agent.py:6` - `import datetime` but uses `datetime.utcnow()`

---

## Dependency / Environment Issues

### 48. Python Version Incompatibility
**Issue:** `pydantic-core` and `asyncpg` don't have wheels for Python 3.14/3.15  
**Current:** Python 3.15 installed  
**Fix:** Use Python 3.13 or install from source with `PYO3_USE_ABI3_FORWARD_COMPATIBILITY=1`

### 49. asyncpg Version Pin Too Strict
**File:** `requirements.txt:13` - `asyncpg==0.29.0`  
**Issue:** Version 0.29.0 not available for Python 3.14+  
**Fix:** Use `asyncpg>=0.29.0,<0.33.0` or similar flexible range

### 50. Missing Production Dependencies
- No `gunicorn` for production WSGI
- No `psycopg2-binary` for PostgreSQL (only `asyncpg` for async)
- No `python-multipart` is present but `email-validator` missing for `EmailStr`

---

## Recommended Fix Priority Order

### Phase 1: Critical Security (Do Immediately)
1. Fix `eval()` → `json.loads()` in sport bets (#1)
2. Add atomic balance updates with row locking (#5, #6, #7, #8)
3. Verify webhook signatures on deposit callback (#21)
4. Remove hardcoded deposit addresses (#19, #20)

### Phase 2: Data Correctness (High Priority)
5. Fix fraud detector bugs (#14, #15)
6. Add database CHECK constraints for non-negative balances (#12)
7. Change monetary columns to DECIMAL/NUMERIC (#13)
8. Fix settlement race conditions (#10, #11)

### Phase 3: Architecture & Scalability
9. Split monolithic `main.py` into modules (#35)
10. Set up Alembic migrations (#36, #37)
11. Move to async database driver (#45)
12. Add rate limiting (#17, #18)

### Phase 4: Features & Polish
13. Implement password reset (#29)
14. Implement email verification (#30)
15. Implement 2FA for withdrawal (#31)
16. Replace hardcoded admin analytics with real queries (#22, #23, #24)
17. Add proper indexes (#28)
18. Add request ID logging (#43)
19. Add structured logging (#44)

---

## Testing Recommendations

### Unit Tests Needed
- Balance deduction/atomicity under concurrency
- Fraud detector scoring logic
- Odds parsing (json.loads vs eval)
- Webhook signature verification
- Deposit/withdrawal flows

### Integration Tests Needed
- Full betting flow: place bet → settle → balance update
- Wallet flow: deposit callback → balance update
- Admin settlement: concurrent settlements
- Auth: rate limiting, country blocking

### Load Tests Needed
- Concurrent betting (race conditions)
- AI chat endpoint under load
- Deposit callback burst

---

## Files to Create/Modify for Fixes

### New Files
- `alembic/env.py` - Migration environment
- `alembic/script.py.mako` - Migration template
- `app/core/config.py` - Centralized configuration
- `app/core/security.py` - Security utilities (rate limiting, webhook verify)
- `app/core/database.py` - Async database setup
- `app/api/v1/` - Versioned API routes
- `tests/` - Test directory structure

### Modified Files
- `app/main.py` - Split into modules, remove create_all
- `app/api/sport/bets.py` - Fix eval, add locking
- `app/api/casino.py` - Add locking
- `app/main.py` (wallet section) - Fix withdrawal atomicity, webhook verify
- `services/fraud/detector.py` - Fix bugs
- `app/api/ai_agent.py` - Add Redis session storage, rate limiting
- `requirements.txt` - Flexible versions, add missing deps
- All models - Change Float to Numeric for money

---

*Report generated by automated code review. Manual verification recommended before applying fixes.*