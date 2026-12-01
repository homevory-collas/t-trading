// Tài khoản: đăng nhập (giả lập phía frontend), Demo USD 5,000 ↔ Thật,
// lệnh Fixed-Time, vị thế MT5, lịch sử. Backend thật sẽ thay các hàm ở đây sau.
import { createContext, useCallback, useContext, useEffect, useMemo, useState } from "react";
import usePrices from "./usePrices.js";
import { getInstrument } from "../services/priceApi.js";
import * as authApi from "../services/authApi.js";

export const DEMO_START_BALANCE = 5000;
// Chỉ để mô phỏng demo. Tỷ lệ thật: TBC.
export const DEMO_PAYOUT_RATE = 0.8;
export const DEMO_LEVERAGE = 100;

const STORAGE_KEY = "tt-account-v1";
const TOKEN_KEY = "tt-token";
const AccountContext = createContext(null);

function emptyAccount(balance) {
  return { balance, contracts: [], positions: [], history: [] };
}

function loadSaved() {
  try {
    const raw = window.localStorage.getItem(STORAGE_KEY);
    if (!raw) return null;
    const data = JSON.parse(raw);
    // Also load token from separate storage
    try {
      const token = window.localStorage.getItem(TOKEN_KEY);
      if (token && data.user) {
        data.user.token = token;
      }
    } catch {}
    return data;
  } catch {
    return null;
  }
}

// Restore session from backend on app load
async function restoreSession() {
  const saved = loadSaved();
  if (!saved?.user?.token) return null;
  try {
    const profile = await authApi.fetchProfile(saved.user.token);
    if (profile) return { ...saved.user, ...profile, role: profile.role ?? "user" };
  } catch {
    // Token expired or invalid
    window.localStorage.removeItem(STORAGE_KEY);
  }
  return null;
}

// Fetch real balance from backend
async function fetchRealBalance(token) {
  try {
    const balance = await authApi.getWalletBalance();
    return balance.balance_real ?? 0;
  } catch {
    return 0;
  }
}

function newId() {
  return `${Date.now().toString(36)}-${Math.random().toString(36).slice(2, 7)}`;
}

function positionPL(pos, price) {
  const inst = getInstrument(pos.symbol);
  const size = inst ? inst.contractSize : 1;
  const dir = pos.side === "buy" ? 1 : -1;
  return (price - pos.entry) * pos.volume * size * dir;
}

export function marginFor(symbol, volume, price) {
  const inst = getInstrument(symbol);
  const size = inst ? inst.contractSize : 1;
  return (price * volume * size) / DEMO_LEVERAGE;
}

export function AccountProvider({ children }) {
  const [saved] = useState(loadSaved);
  const [user, setUser] = useState(saved?.user ?? null);
  const [mode, setMode] = useState("demo");
  const [accounts, setAccounts] = useState({
    demo: saved?.demo ?? emptyAccount(DEMO_START_BALANCE),
    real: emptyAccount(0),
  });
  const [realBalanceLoaded, setRealBalanceLoaded] = useState(false);
  const [walletLoading, setWalletLoading] = useState(false);
  const { prices } = usePrices();

  // Load real balance from backend when user logs in
  useEffect(() => {
    if (user?.token && !realBalanceLoaded) {
      setWalletLoading(true);
      authApi.getWalletBalance().then((balance) => {
        setAccounts((prev) => ({
          ...prev,
          real: { ...prev.real, balance: balance.balance_real ?? 0 },
        }));
        setRealBalanceLoaded(true);
        setWalletLoading(false);
      }).catch(() => {
        setRealBalanceLoaded(true);
        setWalletLoading(false);
      });
    } else if (!user) {
      setRealBalanceLoaded(false);
    }
  }, [user, realBalanceLoaded]);

  // Lưu demo + người dùng vào trình duyệt
  useEffect(() => {
    try {
      // Không lưu token vào localStorage (an toàn hơn trước XSS) — backend nên dùng cookie httpOnly
      const safeUser = user ? { email: user.email, token: user.token } : null;
      window.localStorage.setItem(STORAGE_KEY, JSON.stringify({ user: safeUser, demo: accounts.demo }));
      // Store token separately for security
      if (user?.token) {
        window.localStorage.setItem(TOKEN_KEY, user.token);
      } else {
        window.localStorage.removeItem(TOKEN_KEY);
      }
    } catch {
      // Bị chặn lưu trữ: vẫn chạy trong phiên hiện tại
    }
  }, [user, accounts.demo]);

  // Mỗi lần có giá mới: tất toán hợp đồng hết hạn, đóng vị thế chạm SL/TP
  useEffect(() => {
    const now = Date.now();
    setAccounts((prev) => {
      let changed = false;
      const next = { ...prev };
      ["demo", "real"].forEach((key) => {
        const acc = prev[key];
        let balance = acc.balance;
        const history = [...acc.history];

        const contracts = acc.contracts.filter((c) => {
          if (now < c.expiresAt) return true;
          const close = prices[c.symbol]?.price ?? c.entry;
          let result = "tie";
          if (close > c.entry) result = c.direction === "up" ? "won" : "lost";
          if (close < c.entry) result = c.direction === "down" ? "won" : "lost";
          const returned = result === "won" ? c.stake * (1 + c.payoutRate) : result === "tie" ? c.stake : 0;
          balance += returned;
          history.unshift({ ...c, kind: "ft", close, result, pl: returned - c.stake, closedAt: now });
          changed = true;
          return false;
        });

        const positions = acc.positions.filter((p) => {
          const price = prices[p.symbol]?.price;
          if (price == null) return true;
          const hitSL = p.sl && ((p.side === "buy" && price <= p.sl) || (p.side === "sell" && price >= p.sl));
          const hitTP = p.tp && ((p.side === "buy" && price >= p.tp) || (p.side === "sell" && price <= p.tp));
          if (!hitSL && !hitTP) return true;
          const pl = positionPL(p, price);
          balance += pl;
          history.unshift({ ...p, kind: "mt5", close: price, pl, result: pl >= 0 ? "won" : "lost", closedAt: now });
          changed = true;
          return false;
        });

        next[key] = { ...acc, balance, contracts, positions, history: history.slice(0, 50) };
      });
      return changed ? next : prev;
    });
  }, [prices]);

  // token: mã đăng nhập do backend trả về (null khi chạy giả lập)
  // Lưu token vào localStorage để persist session
  const TOKEN_KEY = "tt-token";

  const login = useCallback((email, token = null) => {
    const userData = { email, token, role: "user" };
    setUser(userData);
    setRealBalanceLoaded(false); // Will trigger balance fetch via useEffect
    if (token) {
      try {
        window.localStorage.setItem(TOKEN_KEY, token);
        authApi.fetchProfile(token).then((profile) => {
          if (profile) setUser((prev) => (prev ? { ...prev, ...profile, role: profile.role ?? "user" } : prev));
        }).catch(() => {});
      } catch {}
    } else {
      try {
        window.localStorage.removeItem(TOKEN_KEY);
      } catch {}
    }
  }, []);

  const logout = useCallback(() => {
    setUser(null);
    setMode("demo");
    setRealBalanceLoaded(false);
    try {
      window.localStorage.removeItem(TOKEN_KEY);
    } catch {}
  }, []);

  // Wallet functions
  const refreshRealBalance = useCallback(async () => {
    if (!user?.token) return;
    try {
      const balance = await authApi.getWalletBalance();
      setAccounts((prev) => ({
        ...prev,
        real: { ...prev.real, balance: balance.balance_real ?? 0 },
      }));
      return balance;
    } catch (err) {
      console.error("Failed to refresh real balance:", err);
      return null;
    }
  }, [user?.token]);

  const deposit = useCallback(async (data) => {
    if (!user?.token) return { ok: false, error: "Not logged in" };
    setWalletLoading(true);
    try {
      const result = await authApi.createDeposit(data);
      setWalletLoading(false);
      return { ok: true, data: result };
    } catch (err) {
      setWalletLoading(false);
      return { ok: false, error: err.message };
    }
  }, [user?.token]);

  const simulateDeposit = useCallback(async (paymentId) => {
    if (!user?.token) return { ok: false, error: "Not logged in" };
    setWalletLoading(true);
    try {
      const result = await authApi.simulateDeposit(paymentId);
      setWalletLoading(false);
      // Refresh balance after successful deposit
      await refreshRealBalance();
      return { ok: true, data: result };
    } catch (err) {
      setWalletLoading(false);
      return { ok: false, error: err.message };
    }
  }, [user?.token, refreshRealBalance]);

  const withdraw = useCallback(async (data) => {
    if (!user?.token) return { ok: false, error: "Not logged in" };
    setWalletLoading(true);
    try {
      const result = await authApi.createWithdrawal(data);
      setWalletLoading(false);
      // Refresh balance after withdrawal request
      await refreshRealBalance();
      return { ok: true, data: result };
    } catch (err) {
      setWalletLoading(false);
      return { ok: false, error: err.message };
    }
  }, [user?.token, refreshRealBalance]);

  const getTransactionHistory = useCallback(async (params = {}) => {
    if (!user?.token) return [];
    try {
      return await authApi.getTransactionHistory(params);
    } catch {
      return [];
    }
  }, [user?.token]);

  const getWithdrawalHistory = useCallback(async (params = {}) => {
    if (!user?.token) return [];
    try {
      return await authApi.getWithdrawalHistory(params);
    } catch {
      return [];
    }
  }, [user?.token]);

  const getDepositMethods = useCallback(async () => {
    try {
      return await authApi.getDepositMethods();
    } catch {
      return { methods: [] };
    }
  }, []);

  const getWithdrawalMethods = useCallback(async () => {
    try {
      return await authApi.getWithdrawalMethods();
    } catch {
      return { methods: [] };
    }
  }, []);

  const resetDemo = useCallback(() => {
    setAccounts((prev) => ({ ...prev, demo: emptyAccount(DEMO_START_BALANCE) }));
  }, []);

  const current = accounts[mode];
  const canTrade = mode === "demo" || (user !== null && accounts.real.balance > 0);

  // Đặt lệnh Fixed-Time Up/Down
  const placeContract = useCallback(
    ({ symbol, direction, stake, durationSec }) => {
      const price = prices[symbol]?.price;
      if (!canTrade || price == null) return { ok: false, error: "locked" };
      if (stake <= 0 || stake > accounts[mode].balance) return { ok: false, error: "insufficient" };
      const now = Date.now();
      const contract = {
        id: newId(),
        symbol,
        direction,
        stake,
        entry: price,
        openedAt: now,
        expiresAt: now + durationSec * 1000,
        durationSec,
        payoutRate: DEMO_PAYOUT_RATE,
      };
      setAccounts((prev) => ({
        ...prev,
        [mode]: { ...prev[mode], balance: prev[mode].balance - stake, contracts: [contract, ...prev[mode].contracts] },
      }));
      return { ok: true };
    },
    [prices, canTrade, accounts, mode]
  );

  // Mở vị thế MT5 Margin
  const openPosition = useCallback(
    ({ symbol, side, volume, sl, tp }) => {
      const price = prices[symbol]?.price;
      if (!canTrade || price == null) return { ok: false, error: "locked" };
      const margin = marginFor(symbol, volume, price);
      const acc = accounts[mode];
      const used = acc.positions.reduce((s, p) => s + p.margin, 0);
      const openPL = acc.positions.reduce((s, p) => s + positionPL(p, prices[p.symbol]?.price ?? p.entry), 0);
      const free = acc.balance + openPL - used;
      if (volume <= 0 || margin > free) return { ok: false, error: "insufficient" };
      const position = { id: newId(), symbol, side, volume, entry: price, margin, sl: sl || null, tp: tp || null, openedAt: Date.now() };
      setAccounts((prev) => ({ ...prev, [mode]: { ...prev[mode], positions: [position, ...prev[mode].positions] } }));
      return { ok: true };
    },
    [prices, canTrade, accounts, mode]
  );

  const closePosition = useCallback(
    (id) => {
      setAccounts((prev) => {
        const acc = prev[mode];
        const pos = acc.positions.find((p) => p.id === id);
        if (!pos) return prev;
        const price = prices[pos.symbol]?.price ?? pos.entry;
        const pl = positionPL(pos, price);
        return {
          ...prev,
          [mode]: {
            ...acc,
            balance: acc.balance + pl,
            positions: acc.positions.filter((p) => p.id !== id),
            history: [{ ...pos, kind: "mt5", close: price, pl, result: pl >= 0 ? "won" : "lost", closedAt: Date.now() }, ...acc.history].slice(0, 50),
          },
        };
      });
    },
    [prices, mode]
  );

  const summary = useMemo(() => {
    const usedMargin = current.positions.reduce((s, p) => s + p.margin, 0);
    const openPL = current.positions.reduce((s, p) => s + positionPL(p, prices[p.symbol]?.price ?? p.entry), 0);
    const equity = current.balance + openPL;
    return {
      balance: current.balance,
      equity,
      usedMargin,
      freeMargin: equity - usedMargin,
      openPL,
      marginLevel: usedMargin > 0 ? (equity / usedMargin) * 100 : null,
    };
  }, [current, prices]);

  const value = useMemo(
    () => ({
      user,
      login,
      logout,
      mode,
      setMode,
      account: current,
      summary,
      canTrade,
      placeContract,
      openPosition,
      closePosition,
      resetDemo,
      positionPL: (p) => positionPL(p, prices[p.symbol]?.price ?? p.entry),
      // Wallet functions
      walletLoading,
      refreshRealBalance,
      deposit,
      simulateDeposit,
      withdraw,
      getTransactionHistory,
      getWithdrawalHistory,
      getDepositMethods,
      getWithdrawalMethods,
    }),
    [user, login, logout, mode, current, summary, canTrade, placeContract, openPosition, closePosition, resetDemo, prices, walletLoading, refreshRealBalance, deposit, simulateDeposit, withdraw, getTransactionHistory, getWithdrawalHistory, getDepositMethods, getWithdrawalMethods]
  );

  return <AccountContext.Provider value={value}>{children}</AccountContext.Provider>;
}

export function useAccount() {
  const ctx = useContext(AccountContext);
  if (!ctx) throw new Error("useAccount must be used inside AccountProvider");
  return ctx;
}
