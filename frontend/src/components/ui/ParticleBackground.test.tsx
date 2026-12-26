import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { render, cleanup } from '@testing-library/react';
import {
  computeParticleRenderState,
  createLanternField,
  stepLanternField,
} from './particleField';
import ParticleBackground from './ParticleBackground';

describe('particleField', () => {
  it('generates a deterministic 3-depth lantern field', () => {
    const first = createLanternField(20, 800, 600);
    const second = createLanternField(20, 800, 600);
    expect(first).toEqual(second);

    const depths = new Set(first.map((p) => p.depth));
    expect(depths).toEqual(new Set(['far', 'mid', 'near']));
  });

  it('drifts upward and wraps cleanly across the top edge', () => {
    const field = createLanternField(3, 400, 300);
    field[0].y = -23.5;
    const beforeY = field[1].y;

    stepLanternField(field, 0.05, 1.0, 400, 300, 10, { x: 0, y: 0, active: false });
    expect(field[0].y).toBeGreaterThan(250);
    expect(field[1].y).toBeLessThan(beforeY);
  });

  it('keeps breathing opacity safely bounded and applies cursor wake', () => {
    const field = createLanternField(1, 500, 500);
    const p = field[0];
    p.x = 200;
    p.y = 200;
    p.swayAmp = 0;

    for (let t = 0; t < 20; t += 0.5) {
      const state = computeParticleRenderState(p, t);
      expect(state.opacity).toBeGreaterThanOrEqual(0.06);
      expect(state.opacity).toBeLessThanOrEqual(0.72);
    }

    stepLanternField(field, 0.04, 0, 500, 500, 1, { x: 180, y: 200, active: true });
    expect(p.vx).toBeGreaterThan(0);
  });
});

describe('ParticleBackground', () => {
  const originalGetContext = HTMLCanvasElement.prototype.getContext;
  const originalMatchMedia = window.matchMedia;
  let rafSpy: ReturnType<typeof vi.spyOn>;
  let cancelRafSpy: ReturnType<typeof vi.spyOn>;

  beforeEach(() => {
    const fakeCtx = {
      clearRect: vi.fn(),
      setTransform: vi.fn(),
      drawImage: vi.fn(),
      fillRect: vi.fn(),
      createRadialGradient: vi.fn(() => ({
        addColorStop: vi.fn(),
      })),
      fillStyle: '',
      globalAlpha: 1,
    } as unknown as CanvasRenderingContext2D;

    vi.spyOn(HTMLCanvasElement.prototype, 'getContext').mockReturnValue(fakeCtx);
    rafSpy = vi.spyOn(window, 'requestAnimationFrame').mockReturnValue(42);
    cancelRafSpy = vi.spyOn(window, 'cancelAnimationFrame').mockImplementation(() => {});
  });

  afterEach(() => {
    cleanup();
    HTMLCanvasElement.prototype.getContext = originalGetContext;
    window.matchMedia = originalMatchMedia;
    vi.restoreAllMocks();
  });

  it('renders a single aria-hidden canvas inside an absolute container', () => {
    window.matchMedia = vi.fn().mockImplementation((query: string) => ({
      matches: query.includes('hover'),
      media: query,
      addEventListener: vi.fn(),
      removeEventListener: vi.fn(),
    })) as unknown as typeof window.matchMedia;

    const { container, unmount } = render(<ParticleBackground count={12} />);
    const wrapper = container.firstElementChild as HTMLElement;
    const canvas = container.querySelector('canvas');

    expect(wrapper).toHaveClass('absolute', 'inset-0', 'pointer-events-none');
    expect(canvas).toHaveAttribute('aria-hidden', 'true');
    expect(rafSpy).toHaveBeenCalledTimes(1);

    unmount();
    expect(cancelRafSpy).toHaveBeenCalledWith(42);
  });

  it('does not schedule rAF when paused or prefers-reduced-motion is enabled', () => {
    window.matchMedia = vi.fn().mockImplementation((query: string) => ({
      matches: query.includes('prefers-reduced-motion'),
      media: query,
      addEventListener: vi.fn(),
      removeEventListener: vi.fn(),
    })) as unknown as typeof window.matchMedia;

    render(<ParticleBackground count={12} />);
    expect(rafSpy).not.toHaveBeenCalled();

    cleanup();
    window.matchMedia = vi.fn().mockImplementation((query: string) => ({
      matches: false,
      media: query,
      addEventListener: vi.fn(),
      removeEventListener: vi.fn(),
    })) as unknown as typeof window.matchMedia;

    render(<ParticleBackground count={12} paused />);
    expect(rafSpy).not.toHaveBeenCalled();
  });
});
