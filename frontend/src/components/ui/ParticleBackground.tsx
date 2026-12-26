'use client';

import { useEffect, useRef, useState } from 'react';
import {
  DEFAULT_LANTERN_COLORS,
  computeParticleRenderState,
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
  className?: string;
}

const SPRITE_SIZE = 48;

function hexToRgba(hex: string, alpha: number): string {
  const cleaned = hex.trim().replace('#', '');
  if (cleaned.length !== 6) {
    return `rgba(255, 202, 64, ${alpha})`;
  }
  const r = parseInt(cleaned.slice(0, 2), 16);
  const g = parseInt(cleaned.slice(2, 4), 16);
  const b = parseInt(cleaned.slice(4, 6), 16);
  if (Number.isNaN(r) || Number.isNaN(g) || Number.isNaN(b)) {
    return `rgba(255, 202, 64, ${alpha})`;
  }
  return `rgba(${r}, ${g}, ${b}, ${alpha})`;
}

function buildGlowSprite(color: string): HTMLCanvasElement {
  const sprite = document.createElement('canvas');
  sprite.width = SPRITE_SIZE;
  sprite.height = SPRITE_SIZE;
  const ctx = sprite.getContext('2d');
  if (ctx) {
    const half = SPRITE_SIZE / 2;
    const gradient = ctx.createRadialGradient(half, half, 0, half, half, half);
    gradient.addColorStop(0, hexToRgba(color, 1));
    gradient.addColorStop(0.24, hexToRgba(color, 0.72));
    gradient.addColorStop(0.55, hexToRgba(color, 0.18));
    gradient.addColorStop(1, hexToRgba(color, 0));
    ctx.fillStyle = gradient;
    ctx.fillRect(0, 0, SPRITE_SIZE, SPRITE_SIZE);
  }
  return sprite;
}

/**
 * Single-canvas 3-depth-plane ambient lantern renderer.
 * - Pre-renders soft radial-gradient sprites (zero per-frame blur/box-shadow).
 * - Pauses automatically on `paused`, `document.hidden`, and `prefers-reduced-motion`.
 * - Adds subtle cursor wake only on fine-pointer desktop devices.
 */
export default function ParticleBackground({
  count = 26,
  colors = DEFAULT_LANTERN_COLORS,
  minSize,
  maxSize,
  speed = 1,
  paused = false,
  interactive = true,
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

    const palette = colorKey ? colorKey.split('|') : [...DEFAULT_LANTERN_COLORS];
    const spriteCache = new Map<string, HTMLCanvasElement>();
    for (const color of palette) {
      if (!spriteCache.has(color)) {
        spriteCache.set(color, buildGlowSprite(color));
      }
    }

    const reducedMotionQuery = window.matchMedia?.('(prefers-reduced-motion: reduce)');
    const finePointerQuery = window.matchMedia?.('(hover: hover) and (pointer: fine)');
    let prefersReducedMotion = reducedMotionQuery?.matches ?? false;
    const enablePointer = interactive && (finePointerQuery?.matches ?? false);

    let width = Math.max(1, container.clientWidth || window.innerWidth);
    let height = Math.max(1, container.clientHeight || window.innerHeight);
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

    const renderFrame = (timeSeconds: number) => {
      ctx.clearRect(0, 0, width, height);
      for (let i = 0; i < particles.length; i += 1) {
        const particle = particles[i];
        const sprite = spriteCache.get(particle.color);
        if (!sprite) continue;
        const { drawX, drawY, opacity } = computeParticleRenderState(particle, timeSeconds);
        const haloSize = particle.radius * 7.5;
        ctx.globalAlpha = opacity;
        ctx.drawImage(sprite, drawX - haloSize / 2, drawY - haloSize / 2, haloSize, haloSize);
      }
      ctx.globalAlpha = 1;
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
      particles = createLanternField(count, width, height, {
        colors: palette,
        minSize,
        maxSize,
      });
      renderFrame(elapsed);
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
      renderFrame(elapsed);
      rafId = window.requestAnimationFrame(tick);
    };

    const syncLoop = () => {
      if (paused || prefersReducedMotion || document.hidden) {
        stopLoop();
        renderFrame(elapsed);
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
  }, [count, colorKey, minSize, maxSize, speed, paused, interactive]);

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
