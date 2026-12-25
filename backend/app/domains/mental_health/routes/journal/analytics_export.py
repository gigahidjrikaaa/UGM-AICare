"""Analytics overview and CSV/PDF export endpoints for journal entries."""
from __future__ import annotations

import csv
import os
import tempfile
from collections import defaultdict
from datetime import date, datetime, timedelta
from io import StringIO
from typing import Any, Sequence, cast as typing_cast

from fastapi import APIRouter, Depends, HTTPException
from fastapi.responses import FileResponse
from sqlalchemy import select
from sqlalchemy.ext.asyncio import AsyncSession
from sqlalchemy.orm import selectinload

from app.database import get_async_db
from app.dependencies import get_current_active_user
from app.domains.mental_health.models import JournalEntry
from app.domains.mental_health.schemas.journal import (
    JournalAnalyticsResponse,
    JournalExportResponse,
    JournalMoodTrendPoint,
    JournalPadTrendPoint,
    JournalTagUsage,
    PadAxisDistribution,
    PadDistribution,
    WritingFrequencyPoint,
)
from app.domains.mental_health.services.journal_affective import (
    bucket_pad_value as _bucket_pad_value,
    empty_pad_distribution as _empty_pad_distribution,
)
from app.models import User

router = APIRouter()


@router.get("/analytics/overview", response_model=JournalAnalyticsResponse)
async def get_journal_analytics(
    days: int = 30,
    db: AsyncSession = Depends(get_async_db),
    current_user: User = Depends(get_current_active_user),
):
    """Return journal analytics, preserving mood metrics while promoting PAD metrics."""
    date_threshold = datetime.now() - timedelta(days=days)
    result = await db.execute(
        select(JournalEntry)
        .options(selectinload(JournalEntry.tags))
        .where(
            JournalEntry.user_id == current_user.id,
            JournalEntry.entry_date >= date_threshold.date(),
        )
    )
    entries = result.scalars().all()

    total_entries = len(entries)
    total_word_count = sum(entry.word_count for entry in entries)
    avg_word_count = total_word_count / total_entries if total_entries > 0 else 0.0

    mood_distribution: defaultdict[int, int] = defaultdict(int)
    mood_trend: list[JournalMoodTrendPoint] = []
    pad_trend: list[JournalPadTrendPoint] = []

    pad_distribution = {
        "valence": _empty_pad_distribution(),
        "arousal": _empty_pad_distribution(),
        "inferred_dominance": _empty_pad_distribution(),
    }

    entries_sorted = sorted(entries, key=lambda row: typing_cast(date, row.entry_date).toordinal())
    for entry in entries_sorted:
        entry_date = typing_cast(date, entry.entry_date)
        if entry.mood is not None:
            mood_distribution[entry.mood] += 1
            mood_trend.append(JournalMoodTrendPoint(date=entry_date.isoformat(), mood=entry.mood))

        if any(v is not None for v in (entry.valence, entry.arousal, entry.inferred_dominance)):
            pad_trend.append(
                JournalPadTrendPoint(
                    date=entry_date.isoformat(),
                    valence=entry.valence,
                    arousal=entry.arousal,
                    inferred_dominance=entry.inferred_dominance,
                )
            )

        valence_bucket = _bucket_pad_value(entry.valence)
        if valence_bucket:
            pad_distribution["valence"][valence_bucket] += 1

        arousal_bucket = _bucket_pad_value(entry.arousal)
        if arousal_bucket:
            pad_distribution["arousal"][arousal_bucket] += 1

        dominance_bucket = _bucket_pad_value(entry.inferred_dominance)
        if dominance_bucket:
            pad_distribution["inferred_dominance"][dominance_bucket] += 1

    tag_count: defaultdict[str, int] = defaultdict(int)
    for entry in entries:
        for tag in entry.tags:
            tag_count[tag.tag_name] += 1

    most_used_tags = sorted(
        (JournalTagUsage(tag=tag_name, count=count) for tag_name, count in tag_count.items()),
        key=lambda item: item.count,
        reverse=True,
    )[:10]

    writing_frequency_count: defaultdict[str, int] = defaultdict(int)
    for entry in entries:
        entry_date = typing_cast(date, entry.entry_date)
        writing_frequency_count[entry_date.isoformat()] += 1

    writing_frequency = sorted(
        (WritingFrequencyPoint(date=day, count=count) for day, count in writing_frequency_count.items()),
        key=lambda item: item.date,
    )

    pad_distribution_model = PadDistribution(
        valence=PadAxisDistribution(**pad_distribution["valence"]),
        arousal=PadAxisDistribution(**pad_distribution["arousal"]),
        inferred_dominance=PadAxisDistribution(**pad_distribution["inferred_dominance"]),
    )

    return JournalAnalyticsResponse(
        total_entries=total_entries,
        total_word_count=total_word_count,
        avg_word_count=round(avg_word_count, 2),
        mood_distribution=dict(mood_distribution),
        most_used_tags=most_used_tags,
        mood_trend=mood_trend,
        writing_frequency=writing_frequency,
        pad_distribution=pad_distribution_model,
        pad_trend=pad_trend,
    )


def _export_csv(entries: Sequence[JournalEntry], user_id: int) -> FileResponse:
    output = StringIO()
    writer = csv.writer(output)
    writer.writerow(
        [
            "Date",
            "Content",
            "Mood",
            "Valence",
            "Arousal",
            "Inferred Dominance",
            "Tags",
            "Prompt",
            "Word Count",
        ]
    )

    for entry in entries:
        tags = ", ".join(tag.tag_name for tag in entry.tags)
        prompt = entry.prompt.text if entry.prompt else ""
        writer.writerow(
            [
                entry.entry_date,
                entry.content.replace("\n", " "),
                entry.mood if entry.mood is not None else "",
                entry.valence if entry.valence is not None else "",
                entry.arousal if entry.arousal is not None else "",
                entry.inferred_dominance if entry.inferred_dominance is not None else "",
                tags,
                prompt,
                entry.word_count,
            ]
        )

    temp_dir = tempfile.gettempdir()
    filename = f"journal_export_{user_id}_{datetime.now().strftime('%Y%m%d_%H%M%S')}.csv"
    filepath = os.path.join(temp_dir, filename)
    with open(filepath, "w", newline="", encoding="utf-8") as file_handle:
        file_handle.write(output.getvalue())

    return FileResponse(filepath, media_type="text/csv", filename=filename)


def _export_pdf(entries: Sequence[JournalEntry], user_id: int) -> FileResponse:
    try:
        from reportlab.lib.pagesizes import letter
        from reportlab.lib.styles import ParagraphStyle, getSampleStyleSheet
        from reportlab.platypus import Paragraph, SimpleDocTemplate, Spacer
    except ImportError as exc:
        raise HTTPException(
            status_code=500,
            detail="PDF generation not available. Install reportlab package.",
        ) from exc

    temp_dir = tempfile.gettempdir()
    filename = f"journal_export_{user_id}_{datetime.now().strftime('%Y%m%d_%H%M%S')}.pdf"
    filepath = os.path.join(temp_dir, filename)

    doc = SimpleDocTemplate(filepath, pagesize=letter)
    styles = getSampleStyleSheet()
    elements: list[Any] = []

    title_style = ParagraphStyle(
        "CustomTitle",
        parent=styles["Heading1"],
        fontSize=24,
        spaceAfter=30,
        alignment=1,
    )
    elements.append(Paragraph("Journal Entries", title_style))
    elements.append(Spacer(1, 20))

    mood_emoji = {1: "😢", 2: "😕", 3: "😐", 4: "😊", 5: "😄"}
    for entry in entries:
        elements.append(Paragraph(f"<b>Date:</b> {entry.entry_date}", styles["Normal"]))
        if entry.mood is not None:
            emoji = mood_emoji.get(entry.mood, "")
            elements.append(Paragraph(f"<b>Mood:</b> {emoji} ({entry.mood}/5)", styles["Normal"]))

        pad_parts: list[str] = []
        if entry.valence is not None:
            pad_parts.append(f"Valence {entry.valence:.2f}")
        if entry.arousal is not None:
            pad_parts.append(f"Arousal {entry.arousal:.2f}")
        if entry.inferred_dominance is not None:
            pad_parts.append(f"Dominance (inferred) {entry.inferred_dominance:.2f}")
        if pad_parts:
            elements.append(Paragraph(f"<b>PAD:</b> {' | '.join(pad_parts)}", styles["Normal"]))

        if entry.tags:
            tags_text = ", ".join(tag.tag_name for tag in entry.tags)
            elements.append(Paragraph(f"<b>Tags:</b> {tags_text}", styles["Normal"]))

        elements.append(Paragraph("<b>Content:</b>", styles["Normal"]))
        elements.append(Paragraph(entry.content.replace("\n", "<br/>"), styles["BodyText"]))
        elements.append(Spacer(1, 20))

    doc.build(elements)
    return FileResponse(filepath, media_type="application/pdf", filename=filename)


@router.get("/export/{format}", response_model=JournalExportResponse)
async def export_journal_entries(
    format: str,
    db: AsyncSession = Depends(get_async_db),
    current_user: User = Depends(get_current_active_user),
):
    """Export journal entries as CSV or PDF."""
    if format not in ["csv", "pdf"]:
        raise HTTPException(status_code=400, detail="Invalid format. Use 'csv' or 'pdf'")

    result = await db.execute(
        select(JournalEntry)
        .options(selectinload(JournalEntry.tags), selectinload(JournalEntry.prompt))
        .where(JournalEntry.user_id == current_user.id)
        .order_by(JournalEntry.entry_date.desc())
    )
    entries = result.scalars().all()

    if format == "csv":
        return _export_csv(entries, current_user.id)
    return _export_pdf(entries, current_user.id)
