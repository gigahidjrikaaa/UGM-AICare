import { render, screen } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { beforeEach, describe, expect, it, vi } from 'vitest';
import AppSidebar from '@/components/ui/AppSidebar';

const mockUseSession = vi.fn();
const mockUsePathname = vi.fn();

vi.mock('next-auth/react', () => ({
  useSession: () => mockUseSession(),
}));

vi.mock('next/navigation', () => ({
  usePathname: () => mockUsePathname(),
}));

describe('AppSidebar', () => {
  beforeEach(() => {
    mockUsePathname.mockReturnValue('/aika');
    mockUseSession.mockReset();
  });

  it('renders without WagmiProvider and shows connect wallet CTA when unlinked', () => {
    mockUseSession.mockReturnValue({
      data: { user: { role: 'user', wallet_address: null } },
      status: 'authenticated',
    });

    const onClose = vi.fn();
    render(<AppSidebar isOpen={true} onClose={onClose} />);

    expect(screen.getByRole('dialog', { name: 'Main navigation' })).toBeInTheDocument();
    const walletLink = screen.getByRole('link', { name: 'Hubungkan Dompet' });
    expect(walletLink).toHaveAttribute('href', '/profile#wallet');
  });

  it('displays linked wallet address summary and manage CTA when linked', () => {
    mockUseSession.mockReturnValue({
      data: {
        user: {
          role: 'user',
          wallet_address: '0x1234567890abcdef1234567890abcdef12345678',
        },
      },
      status: 'authenticated',
    });

    render(<AppSidebar isOpen={true} onClose={vi.fn()} />);

    expect(screen.getByText('Terhubung')).toBeInTheDocument();
    expect(screen.getByText('0x1234...5678')).toBeInTheDocument();
    const manageLink = screen.getByRole('link', { name: 'Kelola Dompet' });
    expect(manageLink).toHaveAttribute('href', '/profile#wallet');
  });

  it('closes when Escape is pressed', async () => {
    const user = userEvent.setup();
    mockUseSession.mockReturnValue({
      data: { user: { role: 'user', wallet_address: null } },
      status: 'authenticated',
    });

    const onClose = vi.fn();
    render(<AppSidebar isOpen={true} onClose={onClose} />);

    await user.keyboard('{Escape}');
    expect(onClose).toHaveBeenCalledTimes(1);
  });

  it('closes when navigating via wallet link', async () => {
    const user = userEvent.setup();
    mockUseSession.mockReturnValue({
      data: { user: { role: 'user', wallet_address: null } },
      status: 'authenticated',
    });

    const onClose = vi.fn();
    render(<AppSidebar isOpen={true} onClose={onClose} />);

    await user.click(screen.getByRole('link', { name: 'Hubungkan Dompet' }));
    expect(onClose).toHaveBeenCalledTimes(1);
  });
});
