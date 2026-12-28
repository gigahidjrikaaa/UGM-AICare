import { describe, expect, it } from 'vitest';
import {
  MAX_POINTER_RIPPLES,
  PRESET_LAYER_POLICIES,
  RIBBON_SEGMENTS,
  createAmbientMotionState,
  easeOutCubic,
  evaluateRibbonY,
  stepAmbientMotionState,
} from './ambientMotionConfig';

describe('ambientMotionConfig', () => {
  it('defines progressive layer policies across sanctuary, calm, whisper, and particles-only', () => {
    expect(PRESET_LAYER_POLICIES.sanctuary).toEqual({
      washes: 3,
      washAlphaScale: 1,
      ribbons: 3,
      ribbonAlphaScale: 1,
      arcs: 2,
      arcAlphaScale: 1,
      nearTail: true,
      pointerHalo: true,
      pointerRipples: true,
    });

    expect(PRESET_LAYER_POLICIES.calm.ribbons).toBe(2);
    expect(PRESET_LAYER_POLICIES.calm.arcs).toBe(1);
    expect(PRESET_LAYER_POLICIES.calm.pointerRipples).toBe(false);

    expect(PRESET_LAYER_POLICIES.whisper.ribbons).toBe(0);
    expect(PRESET_LAYER_POLICIES.whisper.arcs).toBe(0);
    expect(PRESET_LAYER_POLICIES.whisper.nearTail).toBe(false);
    expect(PRESET_LAYER_POLICIES.whisper.pointerHalo).toBe(false);
    expect(PRESET_LAYER_POLICIES.whisper.pointerRipples).toBe(false);

    expect(PRESET_LAYER_POLICIES['particles-only'].washes).toBe(0);
    expect(PRESET_LAYER_POLICIES['particles-only'].ribbons).toBe(0);
    expect(PRESET_LAYER_POLICIES['particles-only'].arcs).toBe(0);
  });

  it('clamps easeOutCubic cleanly to [0, 1] and increases monotonically', () => {
    expect(easeOutCubic(-0.5)).toBe(0);
    expect(easeOutCubic(0)).toBe(0);
    expect(easeOutCubic(0.5)).toBeCloseTo(0.875, 6);
    expect(easeOutCubic(1)).toBe(1);
    expect(easeOutCubic(2)).toBe(1);
    expect(easeOutCubic(0.25)).toBeLessThan(easeOutCubic(0.5));
    expect(easeOutCubic(0.5)).toBeLessThan(easeOutCubic(0.75));
  });

  it('pre-allocates fixed ripple pool and ribbon point buffer', () => {
    const state = createAmbientMotionState();
    expect(state.ripples).toHaveLength(MAX_POINTER_RIPPLES);
    expect(state.ripples.every((r) => !r.active)).toBe(true);
    expect(state.ribbonPoints).toBeInstanceOf(Float32Array);
    expect(state.ribbonPoints.length).toBe(RIBBON_SEGMENTS * 2);
  });

  it('keeps damped parallax strictly bounded within [-11, 11] px', () => {
    const state = createAmbientMotionState();
    const policy = PRESET_LAYER_POLICIES.sanctuary;

    for (let i = 0; i < 120; i += 1) {
      stepAmbientMotionState(
        state,
        0.05,
        i * 0.05,
        1000,
        800,
        { x: 5000, y: -5000, active: true },
        true,
        policy,
      );
    }

    expect(state.parallaxX).toBeLessThanOrEqual(11);
    expect(state.parallaxX).toBeGreaterThan(10.5);
    expect(state.parallaxY).toBeGreaterThanOrEqual(-11);
    expect(state.parallaxY).toBeLessThan(-10.5);
  });

  it('decays pointer halo opacity smoothly when pointer leaves', () => {
    const state = createAmbientMotionState();
    const policy = PRESET_LAYER_POLICIES.sanctuary;

    for (let i = 0; i < 20; i += 1) {
      stepAmbientMotionState(state, 0.05, i * 0.05, 1000, 800, { x: 400, y: 300, active: true }, true, policy);
    }
    const peakAlpha = state.haloAlpha;
    expect(peakAlpha).toBeGreaterThan(0);

    stepAmbientMotionState(state, 0.05, 2.0, 1000, 800, { x: 400, y: 300, active: false }, true, policy);
    expect(state.haloAlpha).toBeLessThan(peakAlpha);
    expect(state.haloAlpha).toBeGreaterThanOrEqual(0);
  });

  it('enforces 1.6s cooldown, 72px travel threshold, and max 3 ripples in pool', () => {
    const state = createAmbientMotionState();
    const policy = PRESET_LAYER_POLICIES.sanctuary;

    // Seed initial active pointer position
    stepAmbientMotionState(state, 0.04, 0, 1200, 800, { x: 100, y: 100, active: true }, true, policy);
    expect(state.ripples.filter((r) => r.active)).toHaveLength(0);

    // Move far enough and fast enough -> spawns ripple #1
    stepAmbientMotionState(state, 0.04, 0.1, 1200, 800, { x: 220, y: 100, active: true }, true, policy);
    expect(state.ripples.filter((r) => r.active)).toHaveLength(1);

    // Move again before 1.6s cooldown -> does NOT spawn ripple #2
    stepAmbientMotionState(state, 0.04, 1.0, 1200, 800, { x: 420, y: 100, active: true }, true, policy);
    expect(state.ripples.filter((r) => r.active)).toHaveLength(1);

    // After cooldown, short move from lastRippleX (220 -> 260 = 40px < 72px) -> does NOT spawn
    stepAmbientMotionState(state, 0.04, 2.0, 1200, 800, { x: 260, y: 100, active: true }, true, policy);
    expect(state.ripples.filter((r) => r.active)).toHaveLength(1);

    // After cooldown and >= 72px from lastRippleX (220 -> 360 = 140px) -> spawns ripple #2
    stepAmbientMotionState(state, 0.04, 2.1, 1200, 800, { x: 360, y: 100, active: true }, true, policy);
    expect(state.ripples.filter((r) => r.active)).toHaveLength(2);

    // Fill pool to cap and confirm active ripples never exceed MAX_POINTER_RIPPLES
    stepAmbientMotionState(state, 0.04, 3.8, 1200, 800, { x: 520, y: 100, active: true }, true, policy);
    stepAmbientMotionState(state, 0.04, 5.5, 1200, 800, { x: 680, y: 100, active: true }, true, policy);
    expect(state.ripples.length).toBe(MAX_POINTER_RIPPLES);
    expect(state.ripples.filter((r) => r.active).length).toBeLessThanOrEqual(MAX_POINTER_RIPPLES);
  });

  it('produces smooth bounded ribbon displacement values', () => {
    const y0 = evaluateRibbonY(0, 300, 40, 0.8, 0.22, 1.2, 0.2);
    const y1 = evaluateRibbonY(0.5, 300, 40, 0.8, 0.22, 1.2, 0.2);
    expect(y0).toBeGreaterThanOrEqual(300 - 40 * 1.4);
    expect(y0).toBeLessThanOrEqual(300 + 40 * 1.4);
    expect(y1).not.toBe(y0);
  });
});
