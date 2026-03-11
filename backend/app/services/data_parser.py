import io
import pandas as pd
from fastapi import UploadFile, HTTPException, status
from app.core.config import settings


ALLOWED_MIME_TYPES = {
    "text/csv",
    "application/vnd.ms-excel",
    "application/vnd.openxmlformats-officedocument.spreadsheetml.sheet",
    "application/octet-stream",
}

ALLOWED_EXTENSIONS = {".csv", ".xlsx", ".xls"}


async def parse_upload(file: UploadFile) -> tuple[pd.DataFrame, int]:
    """
    Read uploaded CSV/XLSX into a DataFrame.
    Returns (dataframe, row_count).
    """
    # Validate extension
    filename = file.filename or ""
    ext = "." + filename.rsplit(".", 1)[-1].lower() if "." in filename else ""
    if ext not in ALLOWED_EXTENSIONS:
        raise HTTPException(
            status_code=status.HTTP_400_BAD_REQUEST,
            detail=f"Unsupported file type '{ext}'. Allowed: {', '.join(ALLOWED_EXTENSIONS)}",
        )

    # Read raw bytes and check size
    raw = await file.read()
    max_bytes = settings.MAX_FILE_SIZE_MB * 1024 * 1024
    if len(raw) > max_bytes:
        raise HTTPException(
            status_code=status.HTTP_413_REQUEST_ENTITY_TOO_LARGE,
            detail=f"File exceeds the {settings.MAX_FILE_SIZE_MB}MB limit.",
        )

    # Parse
    try:
        buf = io.BytesIO(raw)
        if ext == ".csv":
            df = pd.read_csv(buf)
        else:
            df = pd.read_excel(buf)
    except Exception as exc:
        raise HTTPException(
            status_code=status.HTTP_422_UNPROCESSABLE_ENTITY,
            detail=f"Could not parse file: {exc}",
        )

    if df.empty:
        raise HTTPException(
            status_code=status.HTTP_400_BAD_REQUEST,
            detail="The uploaded file contains no data rows.",
        )

    return df, len(df)


def dataframe_to_summary_text(df: pd.DataFrame) -> str:
    """Convert DataFrame to a compact text representation for the LLM prompt."""
    lines = []

    # Basic shape
    lines.append(f"Dataset: {len(df)} rows × {len(df.columns)} columns")
    lines.append(f"Columns: {', '.join(df.columns.tolist())}")
    lines.append("")

    # Numeric stats
    numeric_cols = df.select_dtypes(include="number").columns.tolist()
    if numeric_cols:
        lines.append("Numeric Summary:")
        stats = df[numeric_cols].describe().round(2)
        lines.append(stats.to_string())
        lines.append("")

    # Categorical breakdowns (top 5 values per column)
    cat_cols = df.select_dtypes(include=["object", "category"]).columns.tolist()
    for col in cat_cols[:5]:
        vc = df[col].value_counts().head(5)
        lines.append(f"{col} distribution: {vc.to_dict()}")

    lines.append("")

    # Sample rows (first 10)
    lines.append("Sample rows (first 10):")
    lines.append(df.head(10).to_string(index=False))

    return "\n".join(lines)
