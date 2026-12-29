import { describe, expect, it } from 'vitest';
import { render, screen } from '@testing-library/react';
import { SANCTUARY_COLORS } from '@/lib/designSystem';
import {
  SanctuaryAlert,
  SanctuaryBadge,
  SanctuaryButton,
  SanctuaryCard,
} from '@/components/ui/SanctuaryPrimitives';

describe('SANCTUARY_COLORS', () => {
  it('defines the canonical Low-Arousal Editorial Sanctuary palette', () => {
    expect(SANCTUARY_COLORS.canvas).toBe('#001D58');
    expect(SANCTUARY_COLORS.deep).toBe('#021029');
    expect(SANCTUARY_COLORS.card).toBe('#04112E');
    expect(SANCTUARY_COLORS.input).toBe('#071A42');
    expect(SANCTUARY_COLORS.gold).toBe('#FFCA40');
    expect(SANCTUARY_COLORS.sage).toBe('#6EC4A7');
    expect(SANCTUARY_COLORS.terracotta).toBe('#E88D72');
    expect(SANCTUARY_COLORS.mist).toBe('#8BB8E8');
    expect(SANCTUARY_COLORS.parchment).toBe('#EFE6D5');
  });
});

describe('SanctuaryPrimitives', () => {
  it('renders top gold hairline on SanctuaryCard only when accentTop is enabled', () => {
    const { rerender } = render(<SanctuaryCard>Plain card</SanctuaryCard>);
    expect(screen.queryByTestId('sanctuary-card-accent')).not.toBeInTheDocument();

    rerender(<SanctuaryCard accentTop>Highlighted card</SanctuaryCard>);
    expect(screen.getByTestId('sanctuary-card-accent')).toBeInTheDocument();
  });

  it('sets proper ARIA live semantics on SanctuaryAlert by tone', () => {
    const { rerender } = render(<SanctuaryAlert tone="terracotta">Urgent notice</SanctuaryAlert>);
    expect(screen.getByRole('alert')).toHaveAttribute('aria-live', 'assertive');

    rerender(<SanctuaryAlert tone="sage">Saved</SanctuaryAlert>);
    expect(screen.getByRole('status')).toHaveAttribute('aria-live', 'polite');

    rerender(<SanctuaryAlert tone="mist">Opt-in info</SanctuaryAlert>);
    expect(screen.getByRole('status')).toHaveAttribute('aria-live', 'polite');
  });

  it('renders SanctuaryBadge and SanctuaryButton with accessible touch target heights', () => {
    render(
      <div>
        <SanctuaryBadge tone="sage">Encrypted</SanctuaryBadge>
        <SanctuaryButton variant="primary" size="lg">
          Open chat
        </SanctuaryButton>
      </div>,
    );

    expect(screen.getByText('Encrypted')).toHaveClass('text-[#6EC4A7]');
    const button = screen.getByRole('button', { name: 'Open chat' });
    expect(button).toHaveAttribute('type', 'button');
    expect(button).toHaveClass('min-h-12', 'rounded-xl', 'bg-[#FFCA40]');
  });
});
