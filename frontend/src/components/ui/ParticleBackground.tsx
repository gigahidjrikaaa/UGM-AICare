'use client';

import { useEffect, useRef, useState } from 'react';
import {
  PRESET_LAYER_POLICIES,
  STATIC_REDUCED_MOTION_TIME,
  createAmbientMotionState,
  stepAmbientMotionState,
  type AmbientMotionPreset,
} from './ambientMotionConfig';
import { renderAmbientScene } from './ambientMotionRenderer';
import {
  createAmbientSpriteAtlas,
  createRibbonGradients,
  type CachedRibbonGradients,
} from './ambientSpriteAtlas';
import {
  DEFAULT_LANTERN_COLORS,
  createLanternField,
  stepLanternField,
  type LanternParticle,
  type PointerState,
} from './particleField';

interface ParticleBackgroundProps {
  count?: number;
  colors?: readonly string[];
  minSize?: number;
  maxSize?: number;
  speed?: number;
  paused?: boolean;
  interactive?: boolean;
  motionPreset?: AmbientMotionPreset;
  className?: string;
}

/**
 * Single-canvas "Balairung Night Sanctuary" ambient renderer.
 * - Combines atmospheric washes, silk currents, observatory arcs, and rising
 *   3-depth lantern particles with pre-baked sprites (zero per-frame blur).
 * - Pauses automatically on `paused`, `document.hidden`, and `prefers-reduced-motion`.
 * - Adds subtle cursor parallax, lantern halo, and wake ripples only on fine-pointer desktops.
 */
export default function ParticleBackground({
  count = 26,
  colors = DEFAULT_LANTERN_COLORS,
  minSize,
  maxSize,
  speed = 1,
  paused = false,
  interactive = true,
  motionPreset = 'sanctuary',
  className = '',
}: ParticleBackgroundProps) {
  const containerRef = useRef<HTMLDivElement>(null);
  const canvasRef = useRef<HTMLCanvasElement>(null);
  const [visible, setVisible] = useState(false);

  const colorKey = colors.join('|');

  useEffect(() => {
    const container = containerRef.current;
    const canvas = canvasRef.current;
    if (!container || !canvas) return undefined;

    const ctx = canvas.getContext('2d');
    if (!ctx) return undefined;

    const policy = PRESET_LAYER_POLICIES[motionPreset];
    const palette = colorKey ? colorKey.split('|') : [...DEFAULT_LANTERN_COLORS];
    const atlas = createAmbientSpriteAtlas(palette);
    const motionState = createAmbientMotionState();

    const reducedMotionQuery = window.matchMedia?.('(prefers-reduced-motion: reduce)');
    const finePointerQuery = window.matchMedia?.('(hover: hover) and (pointer: fine)');
    let prefersReducedMotion = reducedMotionQuery?.matches ?? false;
    const enablePointer = interactive && (finePointerQuery?.matches ?? false);

    let width = Math.max(1, container.clientWidth || window.innerWidth);
    let height = Math.max(1, container.clientHeight || window.innerHeight);
    let ribbonGradients: CachedRibbonGradients = createRibbonGradients(ctx, width);
    let particles: LanternParticle[] = createLanternField(count, width, height, {
      colors: palette,
      minSize,
      maxSize,
    });
    const pointer: PointerState = { x: 0, y: 0, active: false };

    let rafId: number | null = null;
    let lastTimestamp = 0;
    let elapsed = 0;
    let isDisposed = false;

    const renderCurrentFrame = (reduced: boolean) => {
      const renderTime = reduced ? STATIC_REDUCED_MOTION_TIME : elapsed;
      renderAmbientScene(
        ctx,
        width,
        height,
        renderTime,
        particles,
        motionState,
        atlas,
        ribbonGradients,
        policy,
        reduced,
      );
    };

    const resize = () => {
      const nextWidth = Math.max(1, container.clientWidth || window.innerWidth);
      const nextHeight = Math.max(1, container.clientHeight || window.innerHeight);
      const dpr = Math.min(window.devicePixelRatio || 1, 2);
      width = nextWidth;
      height = nextHeight;
      canvas.width = Math.round(width * dpr);
      canvas.height = Math.round(height * dpr);
      canvas.style.width = `${width}px`;
      canvas.style.height = `${height}px`;
      ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
      ribbonGradients = createRibbonGradients(ctx, width);
      particles = createLanternField(count, width, height, {
        colors: palette,
        minSize,
        maxSize,
      });
      renderCurrentFrame(prefersReducedMotion);
    };

    const stopLoop = () => {
      if (rafId !== null) {
        window.cancelAnimationFrame(rafId);
        rafId = null;
      }
    };

    const tick = (timestamp: number) => {
      if (isDisposed) return;
      if (lastTimestamp === 0) lastTimestamp = timestamp;
      const dt = (timestamp - lastTimestamp) / 1000;
      lastTimestamp = timestamp;
      elapsed += Math.min(Math.max(dt, 0), 0.05);

      stepLanternField(particles, dt, elapsed, width, height, speed, pointer);
      stepAmbientMotionState(motionState, dt, elapsed, width, height, pointer, enablePointer, policy);
      renderCurrentFrame(false);
      rafId = window.requestAnimationFrame(tick);
    };

    const syncLoop = () => {
      if (paused || prefersReducedMotion || document.hidden) {
        stopLoop();
        renderCurrentFrame(prefersReducedMotion);
        return;
      }
      if (rafId === null) {
        lastTimestamp = 0;
        rafId = window.requestAnimationFrame(tick);
      }
    };

    const handleVisibilityChange = () => syncLoop();
    const handleReducedMotionChange = (event: MediaQueryListEvent) => {
      prefersReducedMotion = event.matches;
      syncLoop();
    };
    const handlePointerMove = (event: PointerEvent) => {
      const rect = container.getBoundingClientRect();
      pointer.x = event.clientX - rect.left;
      pointer.y = event.clientY - rect.top;
      pointer.active = true;
    };
    const handlePointerLeave = () => {
      pointer.active = false;
    };

    resize();
    setVisible(true);
    syncLoop();

    let resizeObserver: ResizeObserver | null = null;
    if (typeof ResizeObserver !== 'undefined') {
      resizeObserver = new ResizeObserver(resize);
      resizeObserver.observe(container);
    } else {
      window.addEventListener('resize', resize);
    }

    document.addEventListener('visibilitychange', handleVisibilityChange);
    reducedMotionQuery?.addEventListener?.('change', handleReducedMotionChange);
    if (enablePointer) {
      window.addEventListener('pointermove', handlePointerMove, { passive: true });
      document.addEventListener('pointerleave', handlePointerLeave);
    }

    return () => {
      isDisposed = true;
      stopLoop();
      resizeObserver?.disconnect();
      window.removeEventListener('resize', resize);
      document.removeEventListener('visibilitychange', handleVisibilityChange);
      reducedMotionQuery?.removeEventListener?.('change', handleReducedMotionChange);
      if (enablePointer) {
        window.removeEventListener('pointermove', handlePointerMove);
        document.removeEventListener('pointerleave', handlePointerLeave);
      }
    };
  }, [count, colorKey, minSize, maxSize, speed, paused, interactive, motionPreset]);

  return (
    <div
      ref={containerRef}
      aria-hidden="true"
      className={`pointer-events-none absolute inset-0 overflow-hidden ${className}`}
    >
      <canvas
        ref={canvasRef}
        aria-hidden="true"
        className={`block h-full w-full transition-opacity duration-[400ms] ease-[cubic-bezier(0.23,1,0.32,1)] motion-reduce:transition-none ${
          visible ? 'opacity-100' : 'opacity-0'
        }`}
      />
    </div>
  );
}
