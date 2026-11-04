# Hợp đồng API giữa frontend và backend

Đây là các API mà frontend T-Trading đang gọi. Backend viết bằng **Golang, Node.js hoặc Python (FastAPI)** đều được, miễn là trả đúng JSON như mô tả dưới đây. Không dùng Java.

- Mọi request và response đều là JSON (`Content-Type: application/json`).
- Frontend gửi `credentials: "include"`. Backend nên đặt phiên đăng nhập trong **cookie httpOnly**.
- Nếu backend trả token, frontend chỉ giữ token trong bộ nhớ, không lưu vào localStorage.
- Khi có lỗi, trả mã HTTP 4xx/5xx kèm `{"message": "..."}`. Frontend sẽ hiển thị nội dung `message`.
- Khi chạy qua Docker + Nginx, mọi đường dẫn bên dưới nằm sau tiền tố `/api` (ví dụ `/api/auth/login`). Nginx bỏ tiền tố `/api` trước khi chuyển tiếp tới backend.

## 1. Đăng ký

`POST /auth/register`

```json
{ "email": "user@mail.com", "password": "min8chars", "referral": "ABC123" }
```

`email` có thể là email hoặc số điện thoại. `referral` có thể để trống.

Trả về `201`:

```json
{ "user": { "email": "user@mail.com" }, "token": "optional" }
```

Sau khi đăng ký thành công, frontend chuyển thẳng tới `/trade`.

## 2. Đăng nhập

`POST /auth/login`

```json
{ "email": "user@mail.com", "password": "..." }
```

Trả về `200` với cùng dạng như đăng ký. Sai thông tin thì trả `401` kèm `{"message":"..."}`.

## 3. Giá realtime qua WebSocket (ưu tiên)

Biến môi trường: `VITE_PRICE_WS_URL` (ví dụ `/ws/prices`).

Server đẩy tin nhắn ở một trong hai dạng:

```json
{ "symbol": "BTC/USD", "price": 67412.5 }
```

```json
[{ "symbol": "EUR/USD", "price": 1.0842 }, { "symbol": "XAU/USD", "price": 2380.1 }]
```

Nếu mất kết nối, frontend tự kết nối lại. Trong lúc chờ, frontend dùng giá mô phỏng.

## 4. Giá qua REST (dự phòng)

Biến môi trường: `VITE_PRICE_API_URL`. Frontend gọi `GET` mỗi 2 giây.

```json
[{ "symbol": "BTC/USD", "price": 67412.5 }]
```

## 5. Danh sách mã frontend dùng

Danh sách đầy đủ nằm trong `src/services/priceApi.js` (`INSTRUMENTS`). Mỗi nhóm có 10 mã:

- Forex: `EUR/USD`, `GBP/USD`, `USD/JPY`, …
- Crypto: `BTC/USD`, `ETH/USD`, …
- Cổ phiếu: `AAPL`, `NVDA`, …
- Năng lượng: `WTI`, `BRENT`, …
- Hàng hóa: `XAU/USD`, `XAG/USD`, …
- Chỉ số: 3 mã.

Backend gửi `symbol` đúng như tên trong danh sách này.

## 6. Tin tức (Blog, Thông tin thị trường)

Biến môi trường: `VITE_NEWS_API_URL`. Frontend gọi `GET ?lang=en|hi|id`.

```json
{
  "crypto":      [{ "id": "1", "title": "...", "url": "https://..." }],
  "stocks":      [],
  "energy":      [],
  "commodities": []
}
```

## Việc để sau (TBC)

Các API sau chưa làm:

- Nạp và rút tiền.
- Tài khoản thật.
- Copy-trading.
- Bảng xếp hạng.
- Thưởng.
- Affiliate (tỷ lệ hoa hồng TBC).
- Livestream.
- Admin, đại lý.

Frontend hiện chỉ có giao diện cho các phần này, chưa nối API.
