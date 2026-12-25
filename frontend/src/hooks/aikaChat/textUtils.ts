export function sanitizeAssistantResponse(
  rawText: string,
  hasInterventionPlan: boolean,
  hasAppointment: boolean
): string {
  if (!rawText) {
    return '';
  }

  let next = rawText;

  next = next.replace(/```(?:json)?\s*([\s\S]*?)```/gi, (block, body) => {
    if (
      /plan_steps|resource_cards|intervention_plan|appointment_datetime|counselor_id|appointment_type_id/i.test(
        body
      )
    ) {
      return '';
    }
    return block;
  });

  const trimmed = next.trim();
  if ((hasInterventionPlan || hasAppointment) && /^\{[\s\S]*\}$/.test(trimmed)) {
    if (
      /plan_steps|resource_cards|intervention_plan|appointment_datetime|counselor_id|appointment_type_id/i.test(
        trimmed
      )
    ) {
      return '';
    }
  }

  return next.trim();
}

/**
 * Live bubble-split boundary detector: returns the index (in `text`) where
 * a NEW bubble should start, or -1. Only STRONG boundaries count — a blank
 * line followed by a bold header, markdown heading, or numbered-bold item.
 */
export function findChunkBoundary(text: string): number {
  const MIN_BUBBLE_CHARS = 120;
  if (text.length < MIN_BUBBLE_CHARS) {
    return -1;
  }

  const strongStart = /\n\n(?=\*\*|##?#?\s|\d+\.\s\*\*)/g;
  let last = -1;
  let match: RegExpExecArray | null;
  while ((match = strongStart.exec(text)) !== null) {
    if (match.index >= MIN_BUBBLE_CHARS) {
      last = match.index + 2;
    }
  }
  if (last !== -1 && text.length - last < 40) {
    return -1;
  }
  return last;
}

/**
 * Split content into logical sections for multiple message bubbles.
 */
export function splitContentIntoSections(content: string): string[] {
  const sections: string[] = [];
  const normalizedContent = content.replace(/\r\n/g, '\n');

  const sectionPatterns = [
    /\n\n(?=\*\*[^*\n]+\*\*:?\s*\n)/g,
    /\n\n(?=##+ )/g,
    /\n\n(?=\d+\.\s+\*\*)/g,
  ];

  let parts = [normalizedContent];
  for (const pattern of sectionPatterns) {
    if (parts.length === 1) {
      const split = parts[0].split(pattern);
      if (split.length > 1) {
        parts = split;
        break;
      }
    }
  }

  if (parts.length === 1 && normalizedContent.length > 400) {
    const paragraphs = normalizedContent.split(/\n\n+/);
    let currentChunk = '';

    for (const para of paragraphs) {
      const trimmedPara = para.trim();
      if (!trimmedPara) continue;

      const isHeader = /^\*\*[^*]+\*\*/.test(trimmedPara) || /^##+ /.test(trimmedPara);

      if ((currentChunk.length > 350 && isHeader) || currentChunk.length > 500) {
        if (currentChunk.trim()) {
          sections.push(currentChunk.trim());
        }
        currentChunk = trimmedPara;
      } else {
        currentChunk = currentChunk ? `${currentChunk}\n\n${trimmedPara}` : trimmedPara;
      }
    }

    if (currentChunk.trim()) {
      sections.push(currentChunk.trim());
    }
  } else {
    for (const part of parts) {
      const trimmed = part.trim();
      if (trimmed) {
        sections.push(trimmed);
      }
    }
  }

  return sections.length > 0 ? sections : [normalizedContent];
}
