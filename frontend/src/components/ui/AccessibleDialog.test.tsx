import { describe, expect, it, vi } from 'vitest';
import { render, screen } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { AccessibleDialog } from './AccessibleDialog';

describe('AccessibleDialog', () => {
  it('renders dialog role with aria-labelledby linked to title', () => {
    render(
      <AccessibleDialog
        open
        onClose={vi.fn()}
        title="Session Details"
        description="Review session summary before saving."
      >
        <p>Dialog body content</p>
      </AccessibleDialog>,
    );

    const dialog = screen.getByRole('dialog');
    expect(dialog).toBeInTheDocument();

    const labelledBy = dialog.getAttribute('aria-labelledby');
    expect(labelledBy).toBeTruthy();

    const titleEl = document.getElementById(labelledBy ?? '');
    expect(titleEl).toHaveTextContent('Session Details');
    expect(screen.getByText('Dialog body content')).toBeInTheDocument();
  });

  it('calls onClose when Escape key is pressed', async () => {
    const user = userEvent.setup();
    const onClose = vi.fn();

    render(
      <AccessibleDialog open onClose={onClose} title="Escape Test">
        <p>Press escape to close</p>
      </AccessibleDialog>,
    );

    expect(screen.getByRole('dialog')).toBeInTheDocument();
    await user.keyboard('{Escape}');
    expect(onClose).toHaveBeenCalledTimes(1);
  });

  it('exposes an accessible close button with custom aria-label', async () => {
    const user = userEvent.setup();
    const onClose = vi.fn();

    render(
      <AccessibleDialog
        open
        onClose={onClose}
        title="Close Button Test"
        closeLabel="Close details modal"
      >
        <p>Body</p>
      </AccessibleDialog>,
    );

    const closeBtn = screen.getByRole('button', { name: 'Close details modal' });
    expect(closeBtn).toBeInTheDocument();
    expect(closeBtn).toHaveAttribute('type', 'button');

    await user.click(closeBtn);
    expect(onClose).toHaveBeenCalledTimes(1);
  });

  it('does not render dialog when open is false', () => {
    render(
      <AccessibleDialog open={false} onClose={vi.fn()} title="Hidden Dialog">
        <p>Hidden content</p>
      </AccessibleDialog>,
    );

    expect(screen.queryByRole('dialog')).not.toBeInTheDocument();
  });
});
