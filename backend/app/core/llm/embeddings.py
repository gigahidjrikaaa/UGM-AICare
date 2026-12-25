"""Google embedding helpers for RAG knowledge grounding."""
from __future__ import annotations

import logging
from typing import Optional

from app.core.llm.config import pkg_attr
from app.core.llm.gemini_client import get_gemini_client

logger = logging.getLogger(__name__)


async def embed_texts(
    texts: list[str],
    *,
    model: Optional[str] = None,
    task_type: str = "RETRIEVAL_DOCUMENT",
    output_dimensionality: int = 768,
) -> list[list[float]]:
    """Embed *texts* with the configured Google embedding model."""
    from app.core.settings import settings as _settings

    if not texts:
        return []
    embedding_model = model or _settings.rag_embedding_model
    get_client_fn = pkg_attr("get_gemini_client", get_gemini_client)
    client = await get_client_fn()

    last_error: Optional[Exception] = None
    for attempt in range(3):
        try:
            response = await client.aio.models.embed_content(
                model=embedding_model,
                contents=texts,
                config={
                    "task_type": task_type,
                    "output_dimensionality": output_dimensionality,
                },
            )
            embeddings = [list(e.values) for e in response.embeddings]
            if len(embeddings) != len(texts):
                raise ValueError(
                    f"Embedding count mismatch: sent {len(texts)}, got {len(embeddings)}"
                )
            return embeddings
        except Exception as exc:  # noqa: BLE001 - rotate & retry like chat path
            last_error = exc
            logger.warning(
                "embed_content attempt %d/3 failed (%s); rotating key",
                attempt + 1,
                exc,
            )
            client = await get_client_fn(force_rotate=True)
    raise RuntimeError(f"All embedding attempts failed: {last_error}")
