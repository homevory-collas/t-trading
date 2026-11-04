// Nguồn giá sản phẩm (sổ tay React mục 15: services/ = các hàm gọi API).
//
// Thứ tự ưu tiên:
// 1. VITE_PRICE_WS_URL  → WebSocket (Golang / Node.js đẩy giá liên tục).
//    Mỗi tin nhắn: {"symbol":"BTC/USD","price":67412.5} hoặc một mảng các object đó.
// 2. VITE_PRICE_API_URL → REST, gọi mỗi 2 giây.
//    API trả về mảng JSON: [{ "symbol": "BTC/USD", "price": 67412.5 }, ...]
// 3. Chưa có cả hai     → giá mô phỏng (random walk) mỗi 1 giây.
//
// Component không gọi file này trực tiếp mà dùng hook usePrices().

const WS_URL = import.meta.env.VITE_PRICE_WS_URL;
const API_URL = import.meta.env.VITE_PRICE_API_URL;
const HISTORY_LENGTH = 600; // số điểm giá lưu cho chart
const TICK_MS = 1000;
const API_POLL_MS = 2000;

// category: forex | crypto | stocks | energy | commodities | indices
// digits: số chữ số thập phân hiển thị · vol: biến động mỗi tick
// contractSize: cỡ 1 lot (MT5) · pip: 1 pip tính bằng giá
export const INSTRUMENTS = [
  // Forex — 10 cặp giao dịch nhiều nhất
  { symbol: "EUR/USD", name: "Euro / US dollar", category: "forex", base: 1.0854, digits: 5, vol: 0.00012, contractSize: 100000, pip: 0.0001 },
  { symbol: "USD/JPY", name: "US dollar / Japanese yen", category: "forex", base: 151.84, digits: 3, vol: 0.00012, contractSize: 100000, pip: 0.01 },
  { symbol: "GBP/USD", name: "British pound / US dollar", category: "forex", base: 1.2731, digits: 5, vol: 0.00013, contractSize: 100000, pip: 0.0001 },
  { symbol: "AUD/USD", name: "Australian dollar / US dollar", category: "forex", base: 0.6612, digits: 5, vol: 0.00014, contractSize: 100000, pip: 0.0001 },
  { symbol: "USD/CAD", name: "US dollar / Canadian dollar", category: "forex", base: 1.3874, digits: 5, vol: 0.0001, contractSize: 100000, pip: 0.0001 },
  { symbol: "USD/CHF", name: "US dollar / Swiss franc", category: "forex", base: 0.8651, digits: 5, vol: 0.0001, contractSize: 100000, pip: 0.0001 },
  { symbol: "NZD/USD", name: "New Zealand dollar / US dollar", category: "forex", base: 0.5978, digits: 5, vol: 0.00015, contractSize: 100000, pip: 0.0001 },
  { symbol: "EUR/JPY", name: "Euro / Japanese yen", category: "forex", base: 164.81, digits: 3, vol: 0.00013, contractSize: 100000, pip: 0.01 },
  { symbol: "GBP/JPY", name: "British pound / Japanese yen", category: "forex", base: 193.33, digits: 3, vol: 0.00015, contractSize: 100000, pip: 0.01 },
  { symbol: "EUR/GBP", name: "Euro / British pound", category: "forex", base: 0.8392, digits: 5, vol: 0.0001, contractSize: 100000, pip: 0.0001 },

  // Crypto — top 10
  { symbol: "BTC/USD", name: "Bitcoin", category: "crypto", base: 67412.5, digits: 2, vol: 0.0006, contractSize: 1, pip: 1 },
  { symbol: "ETH/USD", name: "Ethereum", category: "crypto", base: 3215.8, digits: 2, vol: 0.0008, contractSize: 1, pip: 0.1 },
  { symbol: "USDT/USD", name: "Tether", category: "crypto", base: 1.0002, digits: 4, vol: 0.00002, contractSize: 1, pip: 0.0001 },
  { symbol: "BNB/USD", name: "BNB", category: "crypto", base: 584.2, digits: 2, vol: 0.0007, contractSize: 1, pip: 0.01 },
  { symbol: "SOL/USD", name: "Solana", category: "crypto", base: 148.75, digits: 2, vol: 0.001, contractSize: 1, pip: 0.01 },
  { symbol: "XRP/USD", name: "XRP", category: "crypto", base: 0.5241, digits: 4, vol: 0.001, contractSize: 1, pip: 0.0001 },
  { symbol: "USDC/USD", name: "USD Coin", category: "crypto", base: 0.9999, digits: 4, vol: 0.00002, contractSize: 1, pip: 0.0001 },
  { symbol: "DOGE/USD", name: "Dogecoin", category: "crypto", base: 0.1238, digits: 4, vol: 0.0012, contractSize: 1, pip: 0.0001 },
  { symbol: "TON/USD", name: "Toncoin", category: "crypto", base: 6.82, digits: 3, vol: 0.0011, contractSize: 1, pip: 0.001 },
  { symbol: "ADA/USD", name: "Cardano", category: "crypto", base: 0.4512, digits: 4, vol: 0.0011, contractSize: 1, pip: 0.0001 },

  // Cổ phiếu — top 10
  { symbol: "NVDA", name: "NVIDIA", category: "stocks", base: 128.4, digits: 2, vol: 0.0007, contractSize: 1, pip: 0.01 },
  { symbol: "TSLA", name: "Tesla", category: "stocks", base: 242.18, digits: 2, vol: 0.0008, contractSize: 1, pip: 0.01 },
  { symbol: "AAPL", name: "Apple", category: "stocks", base: 226.05, digits: 2, vol: 0.0004, contractSize: 1, pip: 0.01 },
  { symbol: "AMD", name: "Advanced Micro Devices", category: "stocks", base: 158.9, digits: 2, vol: 0.0007, contractSize: 1, pip: 0.01 },
  { symbol: "MSFT", name: "Microsoft", category: "stocks", base: 418.2, digits: 2, vol: 0.0004, contractSize: 1, pip: 0.01 },
  { symbol: "AMZN", name: "Amazon", category: "stocks", base: 186.75, digits: 2, vol: 0.0005, contractSize: 1, pip: 0.01 },
  { symbol: "META", name: "Meta Platforms", category: "stocks", base: 512.3, digits: 2, vol: 0.0005, contractSize: 1, pip: 0.01 },
  { symbol: "PLTR", name: "Palantir", category: "stocks", base: 38.42, digits: 2, vol: 0.001, contractSize: 1, pip: 0.01 },
  { symbol: "GOOGL", name: "Alphabet", category: "stocks", base: 167.1, digits: 2, vol: 0.0004, contractSize: 1, pip: 0.01 },
  { symbol: "AVGO", name: "Broadcom", category: "stocks", base: 162.8, digits: 2, vol: 0.0006, contractSize: 1, pip: 0.01 },

  // Năng lượng — top 10
  { symbol: "WTI", name: "WTI crude oil", category: "energy", base: 78.42, digits: 2, vol: 0.0005, contractSize: 1000, pip: 0.01 },
  { symbol: "BRENT", name: "Brent crude oil", category: "energy", base: 82.1, digits: 2, vol: 0.0005, contractSize: 1000, pip: 0.01 },
  { symbol: "NATGAS", name: "Natural gas", category: "energy", base: 2.341, digits: 3, vol: 0.0012, contractSize: 10000, pip: 0.001 },
  { symbol: "RBOB", name: "Gasoline", category: "energy", base: 2.284, digits: 3, vol: 0.0007, contractSize: 42000, pip: 0.001 },
  { symbol: "HEATOIL", name: "Heating oil", category: "energy", base: 2.512, digits: 3, vol: 0.0007, contractSize: 42000, pip: 0.001 },
  { symbol: "GASOIL", name: "Gasoil", category: "energy", base: 742.25, digits: 2, vol: 0.0005, contractSize: 100, pip: 0.25 },
  { symbol: "COAL", name: "Newcastle coal", category: "energy", base: 141.5, digits: 2, vol: 0.0005, contractSize: 1000, pip: 0.05 },
  { symbol: "ETHANOL", name: "Ethanol", category: "energy", base: 1.92, digits: 3, vol: 0.0006, contractSize: 29000, pip: 0.001 },
  { symbol: "PROPANE", name: "Propane", category: "energy", base: 0.712, digits: 3, vol: 0.0008, contractSize: 42000, pip: 0.001 },
  { symbol: "URANIUM", name: "Uranium", category: "energy", base: 81.25, digits: 2, vol: 0.0005, contractSize: 250, pip: 0.05 },

  // Vật chất (kim loại & nông sản) — top 10
  { symbol: "XAU/USD", name: "Gold", category: "commodities", base: 2384.15, digits: 2, vol: 0.0003, contractSize: 100, pip: 0.1 },
  { symbol: "XAG/USD", name: "Silver", category: "commodities", base: 28.64, digits: 3, vol: 0.0005, contractSize: 5000, pip: 0.01 },
  { symbol: "COPPER", name: "Copper", category: "commodities", base: 4.512, digits: 4, vol: 0.0005, contractSize: 25000, pip: 0.0005 },
  { symbol: "XPT/USD", name: "Platinum", category: "commodities", base: 982.4, digits: 2, vol: 0.0005, contractSize: 50, pip: 0.1 },
  { symbol: "XPD/USD", name: "Palladium", category: "commodities", base: 1018.0, digits: 2, vol: 0.0007, contractSize: 100, pip: 0.1 },
  { symbol: "CORN", name: "Corn", category: "commodities", base: 4.21, digits: 3, vol: 0.0004, contractSize: 5000, pip: 0.0025 },
  { symbol: "WHEAT", name: "Wheat", category: "commodities", base: 5.68, digits: 3, vol: 0.0005, contractSize: 5000, pip: 0.0025 },
  { symbol: "SOYBEAN", name: "Soybeans", category: "commodities", base: 10.42, digits: 3, vol: 0.0004, contractSize: 5000, pip: 0.0025 },
  { symbol: "COFFEE", name: "Coffee", category: "commodities", base: 2.31, digits: 3, vol: 0.0007, contractSize: 37500, pip: 0.0005 },
  { symbol: "SUGAR", name: "Sugar", category: "commodities", base: 0.198, digits: 4, vol: 0.0006, contractSize: 112000, pip: 0.0001 },

  // Chỉ số (cho MT5)
  { symbol: "US30", name: "Dow Jones index", category: "indices", base: 42180, digits: 1, vol: 0.0003, contractSize: 1, pip: 1 },
  { symbol: "NAS100", name: "Nasdaq 100 index", category: "indices", base: 20412.5, digits: 1, vol: 0.0004, contractSize: 1, pip: 1 },
  { symbol: "GER40", name: "DAX index", category: "indices", base: 19320, digits: 1, vol: 0.0003, contractSize: 1, pip: 1 },
];

// Danh sách cho tab MT5 (Margin & Futures)
export const MT5_SYMBOLS = ["EUR/USD", "XAU/USD", "US30", "NAS100", "BTC/USD", "WTI", "GBP/USD", "USD/JPY", "GER40", "XAG/USD"];

const BY_SYMBOL = Object.fromEntries(INSTRUMENTS.map((i) => [i.symbol, i]));

export function getInstrument(symbol) {
  return BY_SYMBOL[symbol];
}

export function listByCategory(category) {
  return INSTRUMENTS.filter((i) => i.category === category);
}

export function formatPrice(symbol, price) {
  const inst = BY_SYMBOL[symbol];
  if (price == null || Number.isNaN(price)) return "—";
  const digits = inst ? inst.digits : 2;
  return price.toLocaleString("en-US", { minimumFractionDigits: digits, maximumFractionDigits: digits });
}

// ---------- Trạng thái giá ----------
const state = {};
const listeners = new Set();
let source = "simulated";
let timer = null;

// Số ngẫu nhiên có hạt giống để lịch sử giá ban đầu giống nhau mỗi lần tải
function seeded(seed) {
  let s = seed;
  return () => {
    s = (s * 9301 + 49297) % 233280;
    return s / 233280;
  };
}

function initState() {
  INSTRUMENTS.forEach((inst, idx) => {
    const rand = seeded(idx + 7);
    const history = new Array(HISTORY_LENGTH);
    let p = inst.base;
    // Đi ngược từ giá hiện tại để có lịch sử
    for (let i = HISTORY_LENGTH - 1; i >= 0; i--) {
      history[i] = p;
      const shock = (rand() - 0.5) * 2 * inst.vol;
      // Dao động ngẫu nhiên + kéo nhẹ về giá gốc (giữ giá luôn ổn định, không trôi xa)
      p = p * (1 + shock) + (inst.base - p) * 0.02;
    }
    state[inst.symbol] = { price: history[HISTORY_LENGTH - 1], open: history[0], history };
  });
}

function pushPrice(symbol, price) {
  const item = state[symbol];
  if (!item) return;
  item.history.push(price);
  if (item.history.length > HISTORY_LENGTH) item.history.shift();
  item.price = price;
}

function simulateTick() {
  INSTRUMENTS.forEach((inst) => {
    const item = state[inst.symbol];
    const shock = (Math.random() - 0.5) * 2 * inst.vol;
    const pull = (inst.base - item.price) / inst.base * 0.01;
    pushPrice(inst.symbol, item.price * (1 + shock + pull));
  });
  notify();
}

function pollApi() {
  fetch(API_URL)
    .then((res) => {
      if (!res.ok) throw new Error(`HTTP ${res.status}`);
      return res.json();
    })
    .then((rows) => {
      rows.forEach((row) => pushPrice(row.symbol, Number(row.price)));
      source = "api";
      notify();
    })
    .catch(() => {
      // API lỗi → tạm dùng giá mô phỏng để giao diện không đứng
      source = "simulated";
      simulateTick();
    });
}

function notify() {
  const snapshot = getSnapshot();
  listeners.forEach((fn) => fn(snapshot));
}

export function getSnapshot() {
  const prices = {};
  INSTRUMENTS.forEach((inst) => {
    const item = state[inst.symbol];
    prices[inst.symbol] = {
      price: item.price,
      change: ((item.price - item.open) / item.open) * 100,
      history: item.history,
    };
  });
  return { prices, source, updatedAt: Date.now() };
}

// ---------- WebSocket ----------
let socket = null;
let reconnectTimer = null;

// Cho phép ghi đường dẫn tương đối, ví dụ VITE_PRICE_WS_URL=/ws/prices (Nginx chuyển tới backend)
function socketUrl() {
  if (!WS_URL.startsWith("/")) return WS_URL;
  const protocol = window.location.protocol === "https:" ? "wss:" : "ws:";
  return `${protocol}//${window.location.host}${WS_URL}`;
}

function connectSocket() {
  socket = new WebSocket(socketUrl());
  socket.onopen = () => {
    source = "api";
  };
  socket.onmessage = (event) => {
    try {
      const data = JSON.parse(event.data);
      (Array.isArray(data) ? data : [data]).forEach((row) => pushPrice(row.symbol, Number(row.price)));
      notify();
    } catch {
      // Bỏ qua tin nhắn không đúng định dạng
    }
  };
  socket.onclose = () => {
    source = "simulated";
    socket = null;
    // Mất kết nối → thử lại sau 3 giây, trong lúc chờ dùng giá mô phỏng
    if (listeners.size > 0) {
      if (!timer) timer = setInterval(simulateTick, TICK_MS);
      reconnectTimer = setTimeout(() => {
        clearInterval(timer);
        timer = null;
        connectSocket();
      }, 3000);
    }
  };
}

function start() {
  if (WS_URL) {
    if (!socket) connectSocket();
  } else if (!timer) {
    timer = API_URL ? setInterval(pollApi, API_POLL_MS) : setInterval(simulateTick, TICK_MS);
  }
}

function stop() {
  if (timer) clearInterval(timer);
  if (reconnectTimer) clearTimeout(reconnectTimer);
  timer = null;
  reconnectTimer = null;
  if (socket) {
    socket.onclose = null;
    socket.close();
    socket = null;
  }
}

// Đăng ký nhận giá. Trả về hàm hủy đăng ký (dùng trong cleanup của useEffect).
export function subscribe(listener) {
  listeners.add(listener);
  start();
  return () => {
    listeners.delete(listener);
    if (listeners.size === 0) stop();
  };
}

initState();
