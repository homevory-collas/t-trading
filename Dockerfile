# ---------- Bước 1: build bằng Node.js ----------
FROM node:22-alpine AS build
WORKDIR /app

# Cài thư viện trước để tận dụng cache của Docker
COPY package.json package-lock.json ./
RUN npm ci

COPY . .

# Biến VITE_* được gắn vào code lúc build (không chứa bí mật)
ARG VITE_API_URL=/api
ARG VITE_PRICE_WS_URL=
ARG VITE_PRICE_API_URL=
ARG VITE_NEWS_API_URL=
ENV VITE_API_URL=$VITE_API_URL \
    VITE_PRICE_WS_URL=$VITE_PRICE_WS_URL \
    VITE_PRICE_API_URL=$VITE_PRICE_API_URL \
    VITE_NEWS_API_URL=$VITE_NEWS_API_URL

RUN npm run build

# ---------- Bước 2: phục vụ file tĩnh bằng Nginx ----------
FROM nginx:1.27-alpine
COPY nginx.conf /etc/nginx/conf.d/default.conf
COPY --from=build /app/dist /usr/share/nginx/html
EXPOSE 80
HEALTHCHECK CMD wget -qO- http://localhost/ >/dev/null || exit 1
