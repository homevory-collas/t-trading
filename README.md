# T-Trading — Frontend web

Đây là trang web giao dịch T-Trading, có 3 ngôn ngữ: English, हिन्दी và Bahasa Indonesia.

Công nghệ dùng: **React (JavaScript) + HTML + CSS + Git**, build bằng Vite.

Backend phù hợp: **Golang / Node.js / Python (FastAPI) / Docker**. Không dùng Java.

## Chạy dự án

```bash
npm install          # cài thư viện
npm run dev          # chạy thử tại http://localhost:5173
npm run build        # build ra thư mục dist/
npm run preview      # xem bản build
npm run lint         # kiểm tra code
```

## Chạy bằng Docker

```bash
docker compose up --build web     # mở http://localhost:8000
```

`Dockerfile` có 2 bước: Node.js build ra file tĩnh, sau đó Nginx phục vụ các file đó.

`nginx.conf` chuyển `/api/*` và `/ws/*` sang service `api-gateway`. Khi đã có code backend (Go, Node.js, FastAPI, PostgreSQL, Redis), bỏ dấu `#` ở các service tương ứng trong `docker-compose.yml`.

## Biến môi trường

Sao chép `.env.example` thành `.env` rồi điền giá trị.

| Biến | Dùng cho | Để trống thì |
|---|---|---|
| `VITE_API_URL` | Đăng ký và đăng nhập | Đăng nhập giả lập |
| `VITE_PRICE_WS_URL` | Giá realtime qua WebSocket | Thử REST |
| `VITE_PRICE_API_URL` | Giá qua REST (2 giây một lần) | Giá mô phỏng |
| `VITE_NEWS_API_URL` | Tin tức, Blog | Bài mẫu |

Hợp đồng JSON với backend xem ở [docs/API.md](docs/API.md).

## Cấu trúc thư mục (theo Sổ tay React)

```
src/
├── components/        Thành phần giao diện, mỗi file .jsx đi kèm file .css riêng
│   └── sections/      Các khối nội dung H3–H6
├── pages/             Home, Trade, Login, Register, NotFound
├── hooks/             useLanguage, useAccount, useTrading, usePrices
├── services/          apiClient, authApi, priceApi, newsApi, indicators, strategies, format
├── locales/           en.js, hi.js, id.js
├── assets/fonts/      Hanken Grotesk, JetBrains Mono
├── index.css          Biến màu :root, reset, class dùng chung
├── App.jsx            Router và Provider
└── main.jsx
```

## Bố cục heading

- **H1**: thông điệp chính và form đăng ký/đăng nhập.
- **H2**: khu giao dịch. Gồm:
  - Tài khoản Demo 5.000 USD và tài khoản thật.
  - Biểu đồ và phiếu lệnh.
  - Các loại giao dịch: MT5 Margin/Futures, Forex 15 giây–60 phút, Bot.
  - Top 10 mã của mỗi nhóm.
  - 15 chiến lược giao dịch.
  - Đường MA 20/50/200 và công cụ R:R.
- **H3**: Giới thiệu công ty, Luật giao dịch, Phí gas, Hướng dẫn (đăng ký và nạp/rút tiền), Copy-trading. Mỗi mục có FAQ.
- **H4**: Thứ hạng, Thưởng, Affiliate, Mạng xã hội.
- **H5**: Livestream, Thông tin thị trường (Blog) kèm FAQ.
- **H6**: chân trang. Gồm mạng xã hội, nội quy nền tảng, giấy tờ pháp lý.

## Quy trình Git (theo Git cheatsheet)

```bash
git checkout develop
git checkout -b feature/ten-tinh-nang
# ... sửa code ...
git add .
git commit -m "feat: mô tả ngắn"
git checkout develop
git merge --no-ff feature/ten-tinh-nang
```

Ý nghĩa các nhánh:

- `main`: bản ổn định.
- `develop`: nơi gộp các tính năng.
- `feature/*`: mỗi tính năng làm trên một nhánh riêng.

## Còn để sau (TBC)

Các con số sau chưa chốt:

- Phí giao dịch.
- Đòn bẩy.
- Tỷ lệ trả thưởng.
- Quy tắc khi giá hòa.
- Tỷ lệ affiliate.
- Khuyến mãi.

Payout 80% và đòn bẩy 1:100 trong tài khoản Demo chỉ để minh họa.

Các phần chưa làm:

- App Android/iOS.
- Admin.
- Trang người dùng.
- Trang đại lý.
