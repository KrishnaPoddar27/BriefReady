FROM node:20-slim AS web
WORKDIR /app
COPY package*.json ./
RUN npm ci
COPY index.html main.jsx style.css vite.config.js ./
RUN npm run build

FROM python:3.12-slim
WORKDIR /app
COPY requirements.txt ./
RUN pip install --no-cache-dir -r requirements.txt
COPY analyzer.py main.py ./
COPY --from=web /app/dist ./dist
CMD ["sh", "-c", "uvicorn main:app --host 0.0.0.0 --port ${PORT:-8000}"]
