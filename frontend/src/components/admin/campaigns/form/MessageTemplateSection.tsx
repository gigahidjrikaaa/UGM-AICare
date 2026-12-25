'use client';

import React, { useRef } from 'react';
import { TEMPLATE_VARIABLES } from '@/types/admin/campaigns';

interface MessageTemplateSectionProps {
  messageTemplate: string;
  onMessageTemplateChange: (value: string) => void;
}

export function MessageTemplateSection({
  messageTemplate,
  onMessageTemplateChange,
}: MessageTemplateSectionProps) {
  const textareaRef = useRef<HTMLTextAreaElement | null>(null);

  const insertVariable = (variable: string) => {
    const textarea = textareaRef.current;
    if (!textarea) return;

    const start = textarea.selectionStart;
    const end = textarea.selectionEnd;
    const before = messageTemplate.substring(0, start);
    const after = messageTemplate.substring(end);
    const newText = `${before}{${variable}}${after}`;

    onMessageTemplateChange(newText);

    setTimeout(() => {
      textarea.focus();
      textarea.setSelectionRange(start + variable.length + 2, start + variable.length + 2);
    }, 0);
  };

  return (
    <div className="space-y-4">
      <h3 className="text-lg font-semibold text-white">Message Template</h3>

      <div>
        <label htmlFor="message-template" className="mb-2 block text-sm font-medium text-white/80">
          Message *
        </label>
        <textarea
          ref={textareaRef}
          id="message-template"
          value={messageTemplate}
          onChange={(e) => onMessageTemplateChange(e.target.value)}
          required
          rows={5}
          className="w-full rounded-xl border border-white/10 bg-white/5 px-4 py-2 font-mono text-sm text-white placeholder-white/40 focus:outline-none focus:ring-2 focus:ring-[#FFCA40]/50"
          placeholder="Hi {user_name}! How are you feeling today?"
        />
      </div>

      <div>
        <p className="mb-2 text-sm font-medium text-white/80">Available Variables:</p>
        <div className="flex flex-wrap gap-2">
          {TEMPLATE_VARIABLES.map((variable) => (
            <button
              key={variable.name}
              type="button"
              onClick={() => insertVariable(variable.name)}
              className="rounded-lg bg-[#FFCA40]/20 px-3 py-1 text-sm text-[#FFCA40] transition-colors hover:bg-[#FFCA40]/30"
              title={variable.description}
            >
              {`{${variable.name}}`}
            </button>
          ))}
        </div>
        <p className="mt-2 text-xs text-white/40">
          Click a variable to insert it at cursor position
        </p>
      </div>

      <div className="rounded-xl border border-white/10 bg-white/5 p-4">
        <p className="mb-2 text-sm font-medium text-white/80">Preview:</p>
        <p className="text-sm text-white/60">
          {messageTemplate || 'Enter a message to see preview'}
        </p>
      </div>
    </div>
  );
}
