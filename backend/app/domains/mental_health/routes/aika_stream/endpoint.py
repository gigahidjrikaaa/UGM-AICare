"""FastAPI router endpoint for progressive Aika SSE streaming."""
from __future__ import annotations

import logging

from fastapi import APIRouter, Depends, Request
from fastapi.responses import StreamingResponse
from sqlalchemy.ext.asyncio import AsyncSession

from app.core.rate_limiter import check_rate_limit_dependency
from app.database import get_async_db
from app.dependencies import get_current_active_user
from app.domains.mental_health.schemas.chat import AikaRequest
from app.models import User

from .events import pkg_attr
from .runner import stream_aika_execution

logger = logging.getLogger(__name__)

router = APIRouter()


@router.post("/aika", dependencies=[Depends(check_rate_limit_dependency)])
async def aika_stream_endpoint(
    request: AikaRequest,
    http_request: Request,
    current_user: User = Depends(get_current_active_user),
    db: AsyncSession = Depends(get_async_db),
):
    """Streaming Aika Endpoint - Progressive agent execution with thinking indicators."""
    logger.info(
        "Streaming request from user %s (message length: %d)",
        current_user.id,
        len(request.message or ""),
    )

    request_id = getattr(http_request.state, "request_id", None)
    stream_fn = pkg_attr("stream_aika_execution", stream_aika_execution)

    return StreamingResponse(
        stream_fn(request, current_user, db, request_id, http_request),
        media_type="text/event-stream",
        headers={
            "Cache-Control": "no-cache",
            "Connection": "keep-alive",
            "X-Accel-Buffering": "no",
            "X-Request-ID": request_id or "",
        },
    )
