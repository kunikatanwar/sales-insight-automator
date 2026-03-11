from pydantic import BaseModel, EmailStr, Field
from typing import Optional


class AnalyzeRequest(BaseModel):
    recipient_email: EmailStr = Field(..., description="Email address to send the summary to")


class AnalyzeResponse(BaseModel):
    success: bool
    message: str
    summary_preview: Optional[str] = Field(None, description="First 500 chars of the generated summary")
    rows_processed: Optional[int] = None


class ErrorResponse(BaseModel):
    detail: str
