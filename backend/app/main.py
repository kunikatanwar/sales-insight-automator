from fastapi import FastAPI
from fastapi.middleware.cors import CORSMiddleware
from fastapi.middleware.trustedhost import TrustedHostMiddleware
from slowapi import Limiter, _rate_limit_exceeded_handler
from slowapi.util import get_remote_address
from slowapi.errors import RateLimitExceeded

from app.api.routes import router
from app.core.config import settings

limiter = Limiter(key_func=get_remote_address)

app = FastAPI(
    title="Sales Insight Automator API",
    description="""
## Sales Insight Automator

Upload CSV/XLSX sales data and receive an AI-generated executive summary directly to your inbox.

### Features
- 📊 **Smart Data Parsing** – Handles CSV and Excel files up to 10MB
- 🤖 **AI-Powered Summaries** – Generates professional narrative briefs via LLM
- 📧 **Email Delivery** – Sends formatted summaries via SMTP
- 🔒 **Rate-Limited & Secured** – Protected against abuse

### Authentication
All `/api/` endpoints require an `X-API-Key` header.
""",
    version="1.0.0",
    docs_url="/docs",
    redoc_url="/redoc",
    openapi_url="/openapi.json",
)

app.state.limiter = limiter
app.add_exception_handler(RateLimitExceeded, _rate_limit_exceeded_handler)

app.add_middleware(
    CORSMiddleware,
    allow_origins=settings.ALLOWED_ORIGINS,
    allow_credentials=True,
    allow_methods=["GET", "POST"],
    allow_headers=["*"],
)

app.include_router(router, prefix="/api")


@app.get("/", tags=["Health"])
async def root():
    return {
        "service": "Sales Insight Automator API",
        "version": "1.0.0",
        "status": "operational",
        "docs": "/docs",
    }


@app.get("/health", tags=["Health"])
async def health():
    return {"status": "healthy"}
