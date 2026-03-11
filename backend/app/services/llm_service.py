import httpx
from fastapi import HTTPException, status
from app.core.config import settings

SYSTEM_PROMPT = """You are a senior business analyst writing executive briefings for C-suite leadership.
Your summaries are:
- Concise yet comprehensive (300-500 words)
- Written in confident, professional prose
- Structured with clear sections: Executive Summary, Key Metrics, Regional/Category Highlights, Risks & Anomalies, Recommended Actions
- Free of technical jargon about data structures
- Focused on business insights, trends, and actionable intelligence

Always format output as clean HTML with inline styles suitable for email delivery."""


async def generate_summary(data_text: str) -> str:
    """Generate an AI summary from the data text. Routes to configured provider."""
    if settings.LLM_PROVIDER == "groq" and settings.GROQ_API_KEY:
        return await _groq_summary(data_text)
    elif settings.GEMINI_API_KEY:
        return await _gemini_summary(data_text)
    else:
        raise HTTPException(
            status_code=status.HTTP_503_SERVICE_UNAVAILABLE,
            detail="No LLM API key configured. Set GEMINI_API_KEY or GROQ_API_KEY.",
        )


async def _gemini_summary(data_text: str) -> str:
    url = f"https://generativelanguage.googleapis.com/v1beta/models/gemini-1.5-flash:generateContent?key={settings.GEMINI_API_KEY}"
    payload = {
        "contents": [
            {
                "parts": [
                    {
                        "text": f"{SYSTEM_PROMPT}\n\nSales Data:\n{data_text}\n\nGenerate the executive briefing as clean HTML."
                    }
                ]
            }
        ],
        "generationConfig": {"temperature": 0.4, "maxOutputTokens": 1500},
    }
    async with httpx.AsyncClient(timeout=30) as client:
        resp = await client.post(url, json=payload)
    if resp.status_code != 200:
        raise HTTPException(
            status_code=status.HTTP_502_BAD_GATEWAY,
            detail=f"Gemini API error: {resp.text[:300]}",
        )
    data = resp.json()
    try:
        return data["candidates"][0]["content"]["parts"][0]["text"]
    except (KeyError, IndexError) as exc:
        raise HTTPException(
            status_code=status.HTTP_502_BAD_GATEWAY,
            detail=f"Unexpected Gemini response structure: {exc}",
        )


async def _groq_summary(data_text: str) -> str:
    url = "https://api.groq.com/openai/v1/chat/completions"
    headers = {
        "Authorization": f"Bearer {settings.GROQ_API_KEY}",
        "Content-Type": "application/json",
    }
    payload = {
        "model": "llama3-70b-8192",
        "messages": [
            {"role": "system", "content": SYSTEM_PROMPT},
            {
                "role": "user",
                "content": f"Sales Data:\n{data_text}\n\nGenerate the executive briefing as clean HTML.",
            },
        ],
        "temperature": 0.4,
        "max_tokens": 1500,
    }
    async with httpx.AsyncClient(timeout=30) as client:
        resp = await client.post(url, headers=headers, json=payload)
    if resp.status_code != 200:
        raise HTTPException(
            status_code=status.HTTP_502_BAD_GATEWAY,
            detail=f"Groq API error: {resp.text[:300]}",
        )
    data = resp.json()
    try:
        return data["choices"][0]["message"]["content"]
    except (KeyError, IndexError) as exc:
        raise HTTPException(
            status_code=status.HTTP_502_BAD_GATEWAY,
            detail=f"Unexpected Groq response structure: {exc}",
        )
