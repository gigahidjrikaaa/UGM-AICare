/**
 * Pure simulation helpers for the single-canvas UGM lantern particle field.
 * Zero React/DOM runtime dependencies so physics and bounds are unit-testable.
 */

export const DEFAULT_LANTERN_COLORS = [
  '#FFCA40',
  '#FFE8A3',
  '#FFCA40',
  '#FFE8A3',
  '#75BFFF',
] as const;

export type ParticleDepth = 'far' | 'mid' | 'near';

export interface LanternParticle {
  x: number;
  y: number;
  radius: number;
  color: string;
  baseOpacity: number;
  depth: ParticleDepth;
  speedY: number;
  swayAmp: number;
  swayFreq: number;
  swayPhase: number;
  pulseFreq: number;
  pulsePhase: number;
  vx: number;
  vy: number;
}

export interface PointerState {
  x: number;
  y: number;
  active: boolean;
}

export interface LanternFieldOptions {
  colors?: readonly string[];
  minSize?: number;
  maxSize?: number;
  seed?: number;
}

const WRAP_MARGIN = 24;
const MAX_DT_SECONDS = 0.05;
const POINTER_RADIUS = 115;
const POINTER_FORCE = 42;
const VELOCITY_DAMPING_RATE = 3.5;

const POINTER_SCALE_BY_DEPTH: Record<ParticleDepth, number> = {
  far: 0.25,
  mid: 0.55,
  near: 1.0,
};

function createSeededRandom(seed: number): () => number {
  let state = seed >>> 0;
  return () => {
    state += 0x6d2b79f5;
    let t = state;
    t = Math.imul(t ^ (t >>> 15), t | 1);
    t ^= t + Math.imul(t ^ (t >>> 7), t | 61);
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

function clamp(value: number, min: number, max: number): number {
  return Math.min(max, Math.max(min, value));
}

/**
 * Generates a deterministic 3-plane lantern field (far / mid / near)
 * to avoid clumping or reload flicker.
 */
export function createLanternField(
  count: number,
  width: number,
  height: number,
  options: LanternFieldOptions = {},
): LanternParticle[] {
  const safeCount = Math.max(0, Math.floor(count));
  const safeWidth = Math.max(1, width);
  const safeHeight = Math.max(1, height);
  const palette =
    options.colors && options.colors.length > 0 ? options.colors : DEFAULT_LANTERN_COLORS;
  const rand = createSeededRandom(options.seed ?? 20260401);

  const farCutoff = Math.round(safeCount * 0.45);
  const midCutoff = Math.round(safeCount * 0.8);

  const particles: LanternParticle[] = [];
  for (let i = 0; i < safeCount; i += 1) {
    const depth: ParticleDepth = i < farCutoff ? 'far' : i < midCutoff ? 'mid' : 'near';
    const baseRadius =
      depth === 'far'
        ? 1.2 + rand() * 0.8
        : depth === 'mid'
          ? 2.2 + rand() * 1.2
          : 3.4 + rand() * 1.4;
    const baseOpacity =
      depth === 'far'
        ? 0.12 + rand() * 0.1
        : depth === 'mid'
          ? 0.24 + rand() * 0.14
          : 0.36 + rand() * 0.18;
    const speedY =
      depth === 'far'
        ? 5 + rand() * 4
        : depth === 'mid'
          ? 10 + rand() * 6
          : 16 + rand() * 8;
    const swayAmp =
      depth === 'far'
        ? 6 + rand() * 6
        : depth === 'mid'
          ? 12 + rand() * 8
          : 18 + rand() * 10;

    particles.push({
      x: rand() * safeWidth,
      y: rand() * safeHeight,
      radius: baseRadius,
      color: palette[Math.floor(rand() * palette.length)] ?? DEFAULT_LANTERN_COLORS[0],
      baseOpacity,
      depth,
      speedY,
      swayAmp,
      swayFreq: 0.22 + rand() * 0.26,
      swayPhase: rand() * Math.PI * 2,
      pulseFreq: 0.45 + rand() * 0.55,
      pulsePhase: rand() * Math.PI * 2,
      vx: 0,
      vy: 0,
    });
  }

  return particles;
}

/**
 * Advances all particles by `dt` seconds with clamped delta, seamless vertical
 * wrapping, and subtle spring-damped pointer repulsion.
 */
export function stepLanternField(
  particles: LanternParticle[],
  dt: number,
  elapsed: number,
  width: number,
  height: number,
  speed: number,
  pointer: PointerState,
): void {
  const safeDt = clamp(dt, 0, MAX_DT_SECONDS);
  const safeSpeed = Math.max(0, speed);
  const damping = Math.exp(-VELOCITY_DAMPING_RATE * safeDt);
  const radiusSq = POINTER_RADIUS * POINTER_RADIUS;

  for (let i = 0; i < particles.length; i += 1) {
    const p = particles[i];
    if (pointer.active) {
      const swayX = p.x + Math.sin(elapsed * p.swayFreq + p.swayPhase) * p.swayAmp;
      const dx = swayX - pointer.x;
      const dy = p.y - pointer.y;
      const distSq = dx * dx + dy * dy;
      if (distSq > 0.01 && distSq < radiusSq) {
        const dist = Math.sqrt(distSq);
        const falloff = 1 - dist / POINTER_RADIUS;
        const depthScale = POINTER_SCALE_BY_DEPTH[p.depth];
        const impulse = POINTER_FORCE * falloff * falloff * depthScale * safeDt;
        p.vx += (dx / dist) * impulse * 4;
        p.vy += (dy / dist) * impulse * 4;
      }
    }

    p.vx *= damping;
    p.vy *= damping;

    p.x += p.vx * safeDt;
    p.y += (p.vy - p.speedY * safeSpeed) * safeDt;

    if (p.y < -WRAP_MARGIN) {
      p.y = height + WRAP_MARGIN;
    } else if (p.y > height + WRAP_MARGIN) {
      p.y = -WRAP_MARGIN;
    }

    if (p.x < -WRAP_MARGIN) {
      p.x = width + WRAP_MARGIN;
    } else if (p.x > width + WRAP_MARGIN) {
      p.x = -WRAP_MARGIN;
    }
  }
}

/**
 * Computes the rendered position and smooth breathing opacity for one particle.
 * Opacity stays safely within [0.06, 0.72] and never hard-clips at 1.0.
 */
export function computeParticleRenderState(
  particle: LanternParticle,
  elapsed: number,
): { drawX: number; drawY: number; opacity: number } {
  const drawX = particle.x + Math.sin(elapsed * particle.swayFreq + particle.swayPhase) * particle.swayAmp;
  const drawY = particle.y;
  const breath = 0.65 + 0.35 * Math.sin(elapsed * particle.pulseFreq + particle.pulsePhase);
  const opacity = clamp(particle.baseOpacity * breath, 0.06, 0.72);
  return { drawX, drawY, opacity };
}
