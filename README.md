# 📊 Sales Insight Automator — Rabbitt AI

> Upload a CSV or Excel file → AI generates a professional executive brief → Delivered to any inbox.

**Live URLs**
| Service | URL |
|---------|-----|
| Frontend (Vercel) | `https://sales-insight-automator.vercel.app` |
| Backend API (Render) | `https://sales-insight-api.onrender.com` |
| Swagger / API Docs | `https://sales-insight-api.onrender.com/docs` |
| ReDoc | `https://sales-insight-api.onrender.com/redoc` |

---

## 🗂 Repository Structure

```
sales-insight-automator/
├── backend/                  # FastAPI backend
│   ├── app/
│   │   ├── api/routes.py     # POST /api/analyze, GET /api/status
│   │   ├── core/
│   │   │   ├── config.py     # Pydantic settings from env vars
│   │   │   └── security.py   # API key header verification
│   │   ├── models/schemas.py # Pydantic request/response models
│   │   ├── services/
│   │   │   ├── data_parser.py  # CSV/XLSX parsing + stats
│   │   │   ├── llm_service.py  # Gemini & Groq integration
│   │   │   └── email_service.py # SMTP email delivery
│   │   └── main.py           # FastAPI app + CORS + rate limiter
│   ├── Dockerfile            # Multi-stage, non-root runtime image
│   ├── requirements.txt
│   └── .env.example
├── frontend/                 # React 18 + Vite SPA
│   ├── src/
│   │   ├── App.jsx           # Full SPA with drag-drop, states
│   │   ├── main.jsx
│   │   └── index.css
│   ├── Dockerfile            # Multi-stage: Node build → nginx serve
│   ├── nginx.conf            # SPA fallback + security headers
│   ├── vite.config.js
│   └── .env.example
├── .github/workflows/ci.yml  # GitHub Actions CI pipeline
├── docker-compose.yml        # Full stack local orchestration
└── sales_q1_2026.csv         # Sample test data
```

---

## 🚀 Quick Start (Docker Compose)

### 1. Clone & configure

```bash
git clone https://github.com/your-org/sales-insight-automator.git
cd sales-insight-automator

# Configure backend environment
cp backend/.env.example backend/.env
# Edit backend/.env with your real API keys (see section below)
```

### 2. Start the full stack

```bash
docker compose up --build
```

| Service | Local URL |
|---------|-----------|
| Frontend | http://localhost:3000 |
| Backend API | http://localhost:8000 |
| Swagger Docs | http://localhost:8000/docs |

### 3. Stop

```bash
docker compose down
```

---

## ⚙️ Environment Variables

### `backend/.env`

```env
# API Security – strong random string (min 32 chars recommended)
API_KEY=change-me-to-a-strong-random-secret

# LLM Provider: gemini | groq
LLM_PROVIDER=gemini

# Google Gemini (https://aistudio.google.com/app/apikey)
GEMINI_API_KEY=AIza...

# OR Groq / Llama3 (https://console.groq.com)
GROQ_API_KEY=gsk_...

# SMTP (Gmail example — use App Password, not account password)
SMTP_HOST=smtp.gmail.com
SMTP_PORT=587
SMTP_USER=you@gmail.com
SMTP_PASSWORD=xxxx-xxxx-xxxx-xxxx  # Gmail App Password
EMAIL_FROM=you@gmail.com
EMAIL_FROM_NAME=Rabbitt AI – Sales Insight

# CORS — set to your frontend domain in production
FRONTEND_URL=http://localhost:3000
```

### `frontend/.env`

```env
VITE_API_URL=http://localhost:8000
VITE_API_KEY=change-me-to-a-strong-random-secret  # Must match backend API_KEY
```

---

## 🔒 Security Architecture

### 1. API Key Authentication
Every protected endpoint requires an `X-API-Key` header. The key is validated server-side against the `API_KEY` environment variable. Missing or incorrect keys return `401 Unauthorized`.

```
curl -H "X-API-Key: your-key" http://localhost:8000/api/status
```

### 2. Rate Limiting (SlowAPI)
The `/api/analyze` endpoint is capped at **10 requests/minute per IP address**. Exceeding this limit returns `429 Too Many Requests`. This guards against:
- Brute-force API key guessing
- LLM cost abuse
- Email spam amplification

### 3. CORS Policy
Strict `allow_origins` list — only the configured `FRONTEND_URL` and `localhost` variants are whitelisted. All other origins are rejected by the CORS middleware.

### 4. File Validation (Defense-in-Depth)
- **Extension allowlist**: only `.csv`, `.xlsx`, `.xls`
- **Size cap**: 10 MB hard limit (configurable via `MAX_FILE_SIZE_MB`)
- **Parse isolation**: files are parsed into a DataFrame in-memory and immediately discarded — no disk writes, no persistence
- **Content-type agnostic**: validation is based on file extension + actual parse success, not trusting the MIME type sent by the browser

### 5. Input Validation
All inputs pass through Pydantic models — emails are validated via `pydantic[email]`, preventing header injection and malformed address issues.

### 6. Non-Root Container
The backend Docker image drops privileges to a `appuser` non-root user at runtime, reducing the blast radius of any container breakout.

### 7. Security Headers (Frontend)
The nginx config injects:
- `X-Frame-Options: SAMEORIGIN` (clickjacking protection)
- `X-Content-Type-Options: nosniff` (MIME sniffing protection)
- `X-XSS-Protection: 1; mode=block`
- `Referrer-Policy: strict-origin-when-cross-origin`

---

## 🔁 CI/CD Pipeline (GitHub Actions)

Triggered on every **Pull Request to `main`** and every **push to `main`**:

| Job | Steps |
|-----|-------|
| `backend-lint` | Python 3.12 setup → `pip install` → **Ruff lint** → FastAPI import validation |
| `frontend-build` | Node 20 setup → `npm ci` → **Vite production build** |
| `docker-validate` | `docker compose config` — validates compose syntax |

```yaml
on:
  pull_request:
    branches: [main]
  push:
    branches: [main]
```

---

## 🌐 Deployment Guide

### Backend → Render

1. Create a new **Web Service** on [render.com](https://render.com)
2. Connect your GitHub repo, set **Root Directory** to `backend/`
3. **Build Command**: `pip install -r requirements.txt`
4. **Start Command**: `uvicorn app.main:app --host 0.0.0.0 --port $PORT`
5. Add all environment variables from `backend/.env.example` in the Render dashboard

### Frontend → Vercel

1. Import repo on [vercel.com](https://vercel.com)
2. Set **Root Directory** to `frontend/`
3. **Framework**: Vite
4. Add environment variables:
   - `VITE_API_URL` = your Render backend URL
   - `VITE_API_KEY` = your API key

---

## 🧪 Testing the API

### Via Swagger UI
Navigate to `/docs` → click **Authorize** → enter your `API_KEY` → use the `POST /api/analyze` endpoint.

### Via curl

```bash
curl -X POST http://localhost:8000/api/analyze \
  -H "X-API-Key: your-api-key" \
  -F "file=@sales_q1_2026.csv" \
  -F "recipient_email=you@example.com"
```

### Expected Response

```json
{
  "success": true,
  "message": "Summary generated and sent to you@example.com",
  "summary_preview": "Q1 2026 Sales Performance: Electronics led revenue...",
  "rows_processed": 6
}
```

---

## 🤖 AI Integration

The LLM is prompted to act as a senior business analyst and output structured HTML suitable for email. Two providers are supported and switchable via `LLM_PROVIDER`:

| Provider | Model | Notes |
|----------|-------|-------|
| **Gemini** (default) | `gemini-1.5-flash` | Free tier available, fast |
| **Groq** | `llama3-70b-8192` | Ultra-fast inference |

---

## 📦 Docker Image Optimization

Both images use **multi-stage builds**:

- **Backend**: `python:3.12-slim` builder compiles deps into `/install`, then copies only the installed packages + source into a fresh slim runtime — no build tools in production
- **Frontend**: `node:20-alpine` builds the Vite bundle, then `nginx:1.27-alpine` serves only the static assets — no Node.js in production

Result: lean, fast-starting images with minimal attack surface.

---

*Built with ❤️ for Rabbitt AI — Sprint Q1 2026*
