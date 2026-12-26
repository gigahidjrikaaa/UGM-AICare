import { render, screen } from '@testing-library/react';
import { beforeEach, describe, expect, it, vi } from 'vitest';
import AmbientParticleLayer, { resolveParticleConfig } from './AmbientParticleLayer';

const mockUsePathname = vi.fn<() => string | null>();

interface MockParticleProps {
  count?: number;
  speed?: number;
  interactive?: boolean;
  paused?: boolean;
  className?: string;
}

const mockParticleRender = vi.fn<(props: MockParticleProps) => void>();

vi.mock('next/navigation', () => ({
  usePathname: () => mockUsePathname(),
}));

vi.mock('./ParticleBackground', () => ({
  default: (props: MockParticleProps) => {
    mockParticleRender(props);
    return (
      <div
        data-testid="mock-particle-background"
        data-count={String(props.count ?? '')}
        data-speed={String(props.speed ?? '')}
        data-interactive={String(props.interactive ?? '')}
        data-paused={String(props.paused ?? '')}
        className={props.className ?? ''}
      />
    );
  },
}));

describe('resolveParticleConfig', () => {
  it.each([
    ['/', { tier: 'include', count: 24, opacityClassName: 'opacity-75', speed: 0.85, interactive: true }],
    ['/signin', { tier: 'include', count: 20, opacityClassName: 'opacity-65', speed: 0.75, interactive: true }],
    ['/signin-ugm', { tier: 'include', count: 20, opacityClassName: 'opacity-65', speed: 0.75, interactive: true }],
    ['/signup', { tier: 'include', count: 20, opacityClassName: 'opacity-65', speed: 0.75, interactive: true }],
    ['/forgot-password', { tier: 'include', count: 20, opacityClassName: 'opacity-65', speed: 0.75, interactive: true }],
    ['/reset-password', { tier: 'include', count: 20, opacityClassName: 'opacity-65', speed: 0.75, interactive: true }],
    ['/admin', { tier: 'include', count: 18, opacityClassName: 'opacity-55', speed: 0.7, interactive: true }],
    ['/admin/', { tier: 'include', count: 18, opacityClassName: 'opacity-55', speed: 0.7, interactive: true }],
    ['/counselor', { tier: 'include', count: 18, opacityClassName: 'opacity-55', speed: 0.7, interactive: true }],
    ['/onboarding', { tier: 'include', count: 22, opacityClassName: 'opacity-65', speed: 0.75, interactive: true }],
    ['/dashboard', { tier: 'include', count: 18, opacityClassName: 'opacity-50', speed: 0.7, interactive: true }],
    ['/quests', { tier: 'include', count: 18, opacityClassName: 'opacity-50', speed: 0.7, interactive: true }],
    ['/profile', { tier: 'include', count: 18, opacityClassName: 'opacity-50', speed: 0.7, interactive: true }],
    ['/profile/simaster-import', { tier: 'include', count: 18, opacityClassName: 'opacity-50', speed: 0.7, interactive: true }],
    ['/access-denied', { tier: 'include', count: 14, opacityClassName: 'opacity-50', speed: 0.6, interactive: false }],
  ])('returns INCLUDE config for %s', (pathname, expected) => {
    expect(resolveParticleConfig(pathname)).toEqual(expected);
  });

  it.each([
    ['/aika', { tier: 'subtle', count: 10, opacityClassName: 'opacity-25', speed: 0.45, interactive: false }],
    ['/aika/session-123', { tier: 'subtle', count: 10, opacityClassName: 'opacity-25', speed: 0.45, interactive: false }],
    ['/journaling', { tier: 'subtle', count: 10, opacityClassName: 'opacity-25', speed: 0.45, interactive: false }],
    ['/appointments', { tier: 'subtle', count: 12, opacityClassName: 'opacity-35', speed: 0.55, interactive: false }],
    ['/appointments/book', { tier: 'subtle', count: 12, opacityClassName: 'opacity-35', speed: 0.55, interactive: false }],
    ['/counselors/abc-123', { tier: 'subtle', count: 12, opacityClassName: 'opacity-35', speed: 0.55, interactive: false }],
    ['/proof', { tier: 'subtle', count: 12, opacityClassName: 'opacity-35', speed: 0.55, interactive: false }],
    ['/survey', { tier: 'subtle', count: 12, opacityClassName: 'opacity-35', speed: 0.55, interactive: false }],
    ['/about', { tier: 'subtle', count: 12, opacityClassName: 'opacity-30', speed: 0.5, interactive: false }],
    ['/about/', { tier: 'subtle', count: 12, opacityClassName: 'opacity-30', speed: 0.5, interactive: false }],
    ['/about/privacy', { tier: 'subtle', count: 12, opacityClassName: 'opacity-30', speed: 0.5, interactive: false }],
    ['/about/research', { tier: 'subtle', count: 12, opacityClassName: 'opacity-30', speed: 0.5, interactive: false }],
    ['/terms', { tier: 'subtle', count: 12, opacityClassName: 'opacity-30', speed: 0.5, interactive: false }],
  ])('returns SUBTLE config for %s', (pathname, expected) => {
    expect(resolveParticleConfig(pathname)).toEqual(expected);
  });

  it.each([
    ['/carequest'],
    ['/carequest/game'],
    ['/admin/conversations'],
    ['/admin/dashboard'],
    ['/admin/users/42'],
    ['/counselor/dashboard'],
    ['/counselor/cases/99'],
    ['/api/health'],
    ['/api/auth/did-login'],
    ['/redirect'],
    ['/privacy'],
    ['/resources'],
    ['/activities'],
    ['/insights'],
    ['/peer-support'],
    ['/unknown-route'],
    [''],
    [null],
    [undefined],
  ])('returns null (EXCLUDED) for %s', (pathname) => {
    expect(resolveParticleConfig(pathname)).toBeNull();
  });

  it('normalizes query strings and hashes without misclassifying routes', () => {
    expect(resolveParticleConfig('/reset-password?token=abc#top')).toEqual({
      tier: 'include',
      count: 20,
      opacityClassName: 'opacity-65',
      speed: 0.75,
      interactive: true,
    });
    expect(resolveParticleConfig('/admin/conversations?tab=flagged')).toBeNull();
  });
});

describe('AmbientParticleLayer', () => {
  beforeEach(() => {
    mockUsePathname.mockReset();
    mockParticleRender.mockReset();
  });

  it('mounts ParticleBackground with z-0 and expected props on included routes', () => {
    mockUsePathname.mockReturnValue('/');
    render(<AmbientParticleLayer />);

    const node = screen.getByTestId('mock-particle-background');
    expect(node).toHaveAttribute('data-count', '24');
    expect(node).toHaveAttribute('data-speed', '0.85');
    expect(node).toHaveAttribute('data-interactive', 'true');
    expect(node).toHaveClass('z-0', 'opacity-75');
    expect(mockParticleRender).toHaveBeenCalledTimes(1);
    expect(mockParticleRender.mock.calls[0][0].paused).toBeUndefined();
  });

  it('mounts ParticleBackground with subtle non-interactive settings on /aika and /about', () => {
    mockUsePathname.mockReturnValue('/aika');
    const { rerender } = render(<AmbientParticleLayer />);

    let node = screen.getByTestId('mock-particle-background');
    expect(node).toHaveAttribute('data-count', '10');
    expect(node).toHaveAttribute('data-speed', '0.45');
    expect(node).toHaveAttribute('data-interactive', 'false');
    expect(node).toHaveClass('z-0', 'opacity-25');

    mockUsePathname.mockReturnValue('/about/features');
    rerender(<AmbientParticleLayer />);

    node = screen.getByTestId('mock-particle-background');
    expect(node).toHaveAttribute('data-count', '12');
    expect(node).toHaveAttribute('data-speed', '0.5');
    expect(node).toHaveAttribute('data-interactive', 'false');
    expect(node).toHaveClass('z-0', 'opacity-30');
  });

  it('renders nothing on excluded routes including /carequest to prevent double-mounting', () => {
    const excludedRoutes = [
      '/carequest',
      '/carequest/game',
      '/admin/conversations',
      '/counselor/dashboard',
      '/resources',
      '/activities',
      '/insights',
      '/peer-support',
    ];

    for (const route of excludedRoutes) {
      mockUsePathname.mockReturnValue(route);
      const { container, unmount } = render(<AmbientParticleLayer />);
      expect(container).toBeEmptyDOMElement();
      unmount();
    }

    expect(mockParticleRender).not.toHaveBeenCalled();
  });
});
