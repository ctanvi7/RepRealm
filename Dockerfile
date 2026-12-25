FROM node:22-alpine AS web
WORKDIR /build
COPY package.json index.html ./
COPY src ./src
COPY research/raw ./research/raw
ENV VITE_API_URL=/api
RUN npm install --legacy-peer-deps && npm run build

FROM python:3.12-slim
WORKDIR /srv
COPY backend/requirements.txt backend/requirements.txt
RUN pip install --no-cache-dir -r backend/requirements.txt
COPY backend ./backend
COPY research/validated ./research/validated
COPY research/raw/research_sources.json ./research/raw/research_sources.json
COPY --from=web /build/dist ./dist
CMD ["sh", "-c", "uvicorn backend.release:server --host 0.0.0.0 --port ${PORT:-8000}"]
