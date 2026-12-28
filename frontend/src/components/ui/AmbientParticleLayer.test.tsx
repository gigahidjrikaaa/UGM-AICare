import { render, screen } from '@testing-library/react';
import { beforeEach, describe, expect, it, vi } from 'vitest';
import AmbientParticleLayer, { resolveParticleConfig } from './AmbientParticleLayer';

const mockUsePathname = vi.fn<() => string | null>();

interface MockParticleProps {
  count?: number;
  speed?: number;
  interactive?: boolean;
  motionPreset?: string;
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
        data-motion-preset={String(props.motionPreset ?? '')}
        data-paused={String(props.paused ?? '')}
        className={props.className ?? ''}
      />
    );
  },
}));

describe('resolveParticleConfig', () => {
  it.each([
    ['/', { tier: 'include', count: 24, opacityClassName: 'opacity-75', speed: 0.85, interactive: true, motionPreset: 'sanctuary' }],
    ['/signin', { tier: 'include', count: 20, opacityClassName: 'opacity-65', speed: 0.75, interactive: true, motionPreset: 'calm' }],
    ['/signin-ugm', { tier: 'include', count: 20, opacityClassName: 'opacity-65', speed: 0.75, interactive: true, motionPreset: 'calm' }],
    ['/signup', { tier: 'include', count: 20, opacityClassName: 'opacity-65', speed: 0.75, interactive: true, motionPreset: 'calm' }],
    ['/forgot-password', { tier: 'include', count: 20, opacityClassName: 'opacity-65', speed: 0.75, interactive: true, motionPreset: 'calm' }],
    ['/reset-password', { tier: 'include', count: 20, opacityClassName: 'opacity-65', speed: 0.75, interactive: true, motionPreset: 'calm' }],
    ['/admin', { tier: 'include', count: 18, opacityClassName: 'opacity-55', speed: 0.7, interactive: true, motionPreset: 'calm' }],
    ['/admin/', { tier: 'include', count: 18, opacityClassName: 'opacity-55', speed: 0.7, interactive: true, motionPreset: 'calm' }],
    ['/counselor', { tier: 'include', count: 18, opacityClassName: 'opacity-55', speed: 0.7, interactive: true, motionPreset: 'calm' }],
    ['/onboarding', { tier: 'include', count: 22, opacityClassName: 'opacity-65', speed: 0.75, interactive: true, motionPreset: 'calm' }],
    ['/dashboard', { tier: 'include', count: 18, opacityClassName: 'opacity-50', speed: 0.7, interactive: true, motionPreset: 'calm' }],
    ['/quests', { tier: 'include', count: 18, opacityClassName: 'opacity-50', speed: 0.7, interactive: true, motionPreset: 'calm' }],
    ['/profile', { tier: 'include', count: 18, opacityClassName: 'opacity-50', speed: 0.7, interactive: true, motionPreset: 'calm' }],
    ['/profile/simaster-import', { tier: 'include', count: 18, opacityClassName: 'opacity-50', speed: 0.7, interactive: true, motionPreset: 'calm' }],
    ['/access-denied', { tier: 'include', count: 14, opacityClassName: 'opacity-50', speed: 0.6, interactive: false, motionPreset: 'calm' }],
  ])('returns INCLUDE config for %s', (pathname, expected) => {
    expect(resolveParticleConfig(pathname)).toEqual(expected);
  });

  it.each([
    ['/aika', { tier: 'subtle', count: 10, opacityClassName: 'opacity-25', speed: 0.45, interactive: false, motionPreset: 'whisper' }],
    ['/aika/session-123', { tier: 'subtle', count: 10, opacityClassName: 'opacity-25', speed: 0.45, interactive: false, motionPreset: 'whisper' }],
    ['/journaling', { tier: 'subtle', count: 10, opacityClassName: 'opacity-25', speed: 0.45, interactive: false, motionPreset: 'whisper' }],
    ['/appointments', { tier: 'subtle', count: 12, opacityClassName: 'opacity-35', speed: 0.55, interactive: false, motionPreset: 'whisper' }],
    ['/appointments/book', { tier: 'subtle', count: 12, opacityClassName: 'opacity-35', speed: 0.55, interactive: false, motionPreset: 'whisper' }],
    ['/counselors/abc-123', { tier: 'subtle', count: 12, opacityClassName: 'opacity-35', speed: 0.55, interactive: false, motionPreset: 'whisper' }],
    ['/proof', { tier: 'subtle', count: 12, opacityClassName: 'opacity-35', speed: 0.55, interactive: false, motionPreset: 'whisper' }],
    ['/survey', { tier: 'subtle', count: 12, opacityClassName: 'opacity-35', speed: 0.55, interactive: false, motionPreset: 'whisper' }],
    ['/about', { tier: 'subtle', count: 12, opacityClassName: 'opacity-30', speed: 0.5, interactive: false, motionPreset: 'whisper' }],
    ['/about/', { tier: 'subtle', count: 12, opacityClassName: 'opacity-30', speed: 0.5, interactive: false, motionPreset: 'whisper' }],
    ['/about/privacy', { tier: 'subtle', count: 12, opacityClassName: 'opacity-30', speed: 0.5, interactive: false, motionPreset: 'whisper' }],
    ['/about/research', { tier: 'subtle', count: 12, opacityClassName: 'opacity-30', speed: 0.5, interactive: false, motionPreset: 'whisper' }],
    ['/terms', { tier: 'subtle', count: 12, opacityClassName: 'opacity-30', speed: 0.5, interactive: false, motionPreset: 'whisper' }],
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
      motionPreset: 'calm',
    });
    expect(resolveParticleConfig('/admin/conversations?tab=flagged')).toBeNull();
  });
});

describe('AmbientParticleLayer', () => {
  beforeEach(() => {
    mockUsePathname.mockReset();
    mockParticleRender.mockReset();
  });

  it('mounts ParticleBackground with sanctuary preset on landing route', () => {
    mockUsePathname.mockReturnValue('/');
    render(<AmbientParticleLayer />);

    const node = screen.getByTestId('mock-particle-background');
    expect(node).toHaveAttribute('data-count', '24');
    expect(node).toHaveAttribute('data-speed', '0.85');
    expect(node).toHaveAttribute('data-interactive', 'true');
    expect(node).toHaveAttribute('data-motion-preset', 'sanctuary');
    expect(node).toHaveClass('z-0', 'opacity-75');
    expect(mockParticleRender).toHaveBeenCalledTimes(1);
    expect(mockParticleRender.mock.calls[0][0].paused).toBeUndefined();
  });

  it('mounts ParticleBackground with calm preset on auth/dashboard and whisper on /aika and /about', () => {
    mockUsePathname.mockReturnValue('/dashboard');
    const { rerender } = render(<AmbientParticleLayer />);

    let node = screen.getByTestId('mock-particle-background');
    expect(node).toHaveAttribute('data-motion-preset', 'calm');

    mockUsePathname.mockReturnValue('/aika');
    rerender(<AmbientParticleLayer />);

    node = screen.getByTestId('mock-particle-background');
    expect(node).toHaveAttribute('data-count', '10');
    expect(node).toHaveAttribute('data-speed', '0.45');
    expect(node).toHaveAttribute('data-interactive', 'false');
    expect(node).toHaveAttribute('data-motion-preset', 'whisper');
    expect(node).toHaveClass('z-0', 'opacity-25');

    mockUsePathname.mockReturnValue('/about/features');
    rerender(<AmbientParticleLayer />);

    node = screen.getByTestId('mock-particle-background');
    expect(node).toHaveAttribute('data-count', '12');
    expect(node).toHaveAttribute('data-speed', '0.5');
    expect(node).toHaveAttribute('data-interactive', 'false');
    expect(node).toHaveAttribute('data-motion-preset', 'whisper');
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
