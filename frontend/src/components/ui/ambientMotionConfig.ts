import type { PointerState } from './particleField';

/**
 * Pure configuration, state, and choreography math for the multi-layer
 * "Balairung Night Sanctuary" ambient canvas.
 * Zero React/DOM runtime dependencies so all policies and physics are testable.
 */

export type AmbientMotionPreset = 'sanctuary' | 'calm' | 'whisper' | 'particles-only';

export const STATIC_REDUCED_MOTION_TIME = 4.2;
export const RIBBON_SEGMENTS = 22;
export const MAX_POINTER_RIPPLES = 3;

const MAX_DT_SECONDS = 0.05;
const PARALLAX_MAX_PX = 11;
const PARALLAX_DAMP_RATE = 2.4;
const HALO_MAX_ALPHA = 0.055;
const HALO_DAMP_RATE = 3.2;
const HALO_FADE_OUT_SECONDS = 0.8;
const RIPPLE_DURATION_SECONDS = 2.6;
const RIPPLE_MIN_SPEED_PX_S = 30;
const RIPPLE_MIN_DISTANCE_PX = 72;
const RIPPLE_COOLDOWN_SECONDS = 1.6;

export interface PresetLayerPolicy {
  readonly washes: number;
  readonly washAlphaScale: number;
  readonly ribbons: number;
  readonly ribbonAlphaScale: number;
  readonly arcs: number;
  readonly arcAlphaScale: number;
  readonly nearTail: boolean;
  readonly pointerHalo: boolean;
  readonly pointerRipples: boolean;
}

export const PRESET_LAYER_POLICIES: Readonly<Record<AmbientMotionPreset, PresetLayerPolicy>> = {
  sanctuary: {
    washes: 3,
    washAlphaScale: 1,
    ribbons: 3,
    ribbonAlphaScale: 1,
    arcs: 2,
    arcAlphaScale: 1,
    nearTail: true,
    pointerHalo: true,
    pointerRipples: true,
  },
  calm: {
    washes: 2,
    washAlphaScale: 0.72,
    ribbons: 2,
    ribbonAlphaScale: 0.72,
    arcs: 1,
    arcAlphaScale: 0.65,
    nearTail: true,
    pointerHalo: true,
    pointerRipples: false,
  },
  whisper: {
    washes: 2,
    washAlphaScale: 0.45,
    ribbons: 0,
    ribbonAlphaScale: 0,
    arcs: 0,
    arcAlphaScale: 0,
    nearTail: false,
    pointerHalo: false,
    pointerRipples: false,
  },
  'particles-only': {
    washes: 0,
    washAlphaScale: 0,
    ribbons: 0,
    ribbonAlphaScale: 0,
    arcs: 0,
    arcAlphaScale: 0,
    nearTail: false,
    pointerHalo: false,
    pointerRipples: false,
  },
};

export interface PointerRipple {
  active: boolean;
  x: number;
  y: number;
  age: number;
  duration: number;
}

export interface AmbientMotionState {
  parallaxX: number;
  parallaxY: number;
  haloX: number;
  haloY: number;
  haloAlpha: number;
  haloInitialized: boolean;
  lastPointerX: number;
  lastPointerY: number;
  lastPointerActive: boolean;
  lastRippleX: number;
  lastRippleY: number;
  lastRippleTime: number;
  ripples: PointerRipple[];
  ribbonPoints: Float32Array;
}

function clamp(value: number, min: number, max: number): number {
  return Math.min(max, Math.max(min, value));
}

export function easeOutCubic(progress: number): number {
  const p = clamp(progress, 0, 1);
  return 1 - (1 - p) ** 3;
}

/**
 * Evaluates a dual-harmonic silk current vertical displacement.
 */
export function evaluateRibbonY(
  normX: number,
  baseY: number,
  amplitude: number,
  wavelengthScale: number,
  phaseSpeed: number,
  elapsed: number,
  phaseOffset: number,
): number {
  const primary = Math.sin(
    normX * Math.PI * 2 * wavelengthScale - elapsed * phaseSpeed + phaseOffset,
  );
  const secondary = Math.sin(
    normX * Math.PI * 2 * wavelengthScale * 2.1 + elapsed * phaseSpeed * 0.7 + phaseOffset * 1.4,
  );
  return baseY + amplitude * (primary + 0.38 * secondary);
}

/**
 * Allocates reusable motion buffers and ripple pool once per mount (zero per-frame GC).
 */
export function createAmbientMotionState(): AmbientMotionState {
  const ripples: PointerRipple[] = [];
  for (let i = 0; i < MAX_POINTER_RIPPLES; i += 1) {
    ripples.push({
      active: false,
      x: 0,
      y: 0,
      age: 0,
      duration: RIPPLE_DURATION_SECONDS,
    });
  }

  return {
    parallaxX: 0,
    parallaxY: 0,
    haloX: 0,
    haloY: 0,
    haloAlpha: 0,
    haloInitialized: false,
    lastPointerX: 0,
    lastPointerY: 0,
    lastPointerActive: false,
    lastRippleX: 0,
    lastRippleY: 0,
    lastRippleTime: -RIPPLE_COOLDOWN_SECONDS,
    ripples,
    ribbonPoints: new Float32Array(RIBBON_SEGMENTS * 2),
  };
}

/**
 * Advances damped parallax, pointer lantern halo, and the fixed ripple pool in place.
 */
export function stepAmbientMotionState(
  state: AmbientMotionState,
  dt: number,
  elapsed: number,
  width: number,
  height: number,
  pointer: PointerState,
  enablePointer: boolean,
  policy: PresetLayerPolicy,
): void {
  const safeDt = clamp(dt, 0, MAX_DT_SECONDS);

  // Parallax offset capped strictly within [-11, 11] px
  const hasPointerTarget = enablePointer && pointer.active && width > 0 && height > 0;
  const targetParallaxX = hasPointerTarget
    ? clamp((pointer.x / width - 0.5) * PARALLAX_MAX_PX * 2, -PARALLAX_MAX_PX, PARALLAX_MAX_PX)
    : 0;
  const targetParallaxY = hasPointerTarget
    ? clamp((pointer.y / height - 0.5) * PARALLAX_MAX_PX * 2, -PARALLAX_MAX_PX, PARALLAX_MAX_PX)
    : 0;
  const parallaxFactor = 1 - Math.exp(-PARALLAX_DAMP_RATE * safeDt);
  state.parallaxX = clamp(
    state.parallaxX + (targetParallaxX - state.parallaxX) * parallaxFactor,
    -PARALLAX_MAX_PX,
    PARALLAX_MAX_PX,
  );
  state.parallaxY = clamp(
    state.parallaxY + (targetParallaxY - state.parallaxY) * parallaxFactor,
    -PARALLAX_MAX_PX,
    PARALLAX_MAX_PX,
  );

  // Soft pointer lantern halo
  if (enablePointer && policy.pointerHalo && pointer.active) {
    if (!state.haloInitialized) {
      state.haloX = pointer.x;
      state.haloY = pointer.y;
      state.haloInitialized = true;
    } else {
      const haloFactor = 1 - Math.exp(-HALO_DAMP_RATE * safeDt);
      state.haloX += (pointer.x - state.haloX) * haloFactor;
      state.haloY += (pointer.y - state.haloY) * haloFactor;
    }
    state.haloAlpha = Math.min(HALO_MAX_ALPHA, state.haloAlpha + (HALO_MAX_ALPHA / 0.35) * safeDt);
  } else {
    state.haloAlpha = Math.max(0, state.haloAlpha - (HALO_MAX_ALPHA / HALO_FADE_OUT_SECONDS) * safeDt);
  }

  // Advance active ripples in-place
  for (let i = 0; i < state.ripples.length; i += 1) {
    const ripple = state.ripples[i];
    if (!ripple.active) continue;
    ripple.age += safeDt;
    if (ripple.age >= ripple.duration) {
      ripple.active = false;
      ripple.age = 0;
    }
  }

  // Spawn a calm ripple only on gentle deliberate motion beyond cooldown/distance gates
  if (
    enablePointer &&
    policy.pointerRipples &&
    pointer.active &&
    state.lastPointerActive &&
    safeDt > 0
  ) {
    const moveDx = pointer.x - state.lastPointerX;
    const moveDy = pointer.y - state.lastPointerY;
    const pointerSpeed = Math.hypot(moveDx, moveDy) / safeDt;
    const distSinceRipple = Math.hypot(
      pointer.x - state.lastRippleX,
      pointer.y - state.lastRippleY,
    );
    const cooldownElapsed = elapsed - state.lastRippleTime >= RIPPLE_COOLDOWN_SECONDS;

    if (
      pointerSpeed > RIPPLE_MIN_SPEED_PX_S &&
      distSinceRipple >= RIPPLE_MIN_DISTANCE_PX &&
      cooldownElapsed
    ) {
      for (let i = 0; i < state.ripples.length; i += 1) {
        const slot = state.ripples[i];
        if (!slot.active) {
          slot.active = true;
          slot.x = pointer.x;
          slot.y = pointer.y;
          slot.age = 0;
          slot.duration = RIPPLE_DURATION_SECONDS;
          state.lastRippleX = pointer.x;
          state.lastRippleY = pointer.y;
          state.lastRippleTime = elapsed;
          break;
        }
      }
    }
  }

  state.lastPointerX = pointer.x;
  state.lastPointerY = pointer.y;
  state.lastPointerActive = enablePointer && pointer.active;
}
