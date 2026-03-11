from fastapi import APIRouter, UploadFile, File, Form, Depends, Request
from fastapi.responses import JSONResponse
from pydantic import EmailStr
from slowapi import Limiter
from slowapi.util import get_remote_address

from app.core.security import verify_api_key
from app.models.schemas import AnalyzeResponse, ErrorResponse
from app.services.data_parser import parse_upload, dataframe_to_summary_text
from app.services.llm_service import generate_summary
from app.services.email_service import send_summary_email

limiter = Limiter(key_func=get_remote_address)
router = APIRouter()


@router.post(
    "/analyze",
    response_model=AnalyzeResponse,
    responses={
        400: {"model": ErrorResponse, "description": "Bad request / unsupported file"},
        401: {"model": ErrorResponse, "description": "Invalid API key"},
        413: {"model": ErrorResponse, "description": "File too large"},
        422: {"model": ErrorResponse, "description": "Unprocessable file"},
        429: {"model": ErrorResponse, "description": "Rate limit exceeded"},
        502: {"model": ErrorResponse, "description": "Upstream LLM / email error"},
        503: {"model": ErrorResponse, "description": "Service not configured"},
    },
    summary="Upload sales data and trigger AI summary email",
    description="""
Upload a **CSV or XLSX** sales data file alongside a recipient email address.

The endpoint will:
1. Parse and validate the uploaded file
2. Generate a professional AI narrative summary via the configured LLM
3. Send the formatted brief to the recipient's inbox
4. Return a preview of the generated summary

**Rate limit**: 10 requests / minute per IP.
**Max file size**: 10 MB.
**Required header**: `X-API-Key`
""",
    tags=["Analysis"],
)
@limiter.limit("10/minute")
async def analyze(
    request: Request,
    file: UploadFile = File(..., description="Sales data file (.csv or .xlsx, max 10 MB)"),
    recipient_email: EmailStr = Form(..., description="Email address to receive the summary"),
    _: str = Depends(verify_api_key),
):
    # 1. Parse uploaded file
    df, row_count = await parse_upload(file)

    # 2. Convert to LLM-friendly text
    data_text = dataframe_to_summary_text(df)

    # 3. Generate AI summary
    summary_html = await generate_summary(data_text)

    # 4. Send email
    await send_summary_email(
        recipient=str(recipient_email),
        summary_html=summary_html,
        filename=file.filename or "sales_data",
    )

    # 5. Return preview (strip HTML tags for preview)
    import re
    plain_preview = re.sub(r"<[^>]+>", "", summary_html)[:500].strip()

    return AnalyzeResponse(
        success=True,
        message=f"Summary generated and sent to {recipient_email}",
        summary_preview=plain_preview,
        rows_processed=row_count,
    )


@router.get(
    "/status",
    summary="Check API configuration status",
    tags=["Health"],
)
async def api_status(_: str = Depends(verify_api_key)):
    """Returns which integrations are configured (without exposing keys)."""
    from app.core.config import settings

    return {
        "llm_provider": settings.LLM_PROVIDER,
        "llm_configured": bool(settings.GEMINI_API_KEY or settings.GROQ_API_KEY),
        "email_configured": bool(settings.SMTP_USER and settings.SMTP_PASSWORD),
        "max_file_size_mb": settings.MAX_FILE_SIZE_MB,
    }
