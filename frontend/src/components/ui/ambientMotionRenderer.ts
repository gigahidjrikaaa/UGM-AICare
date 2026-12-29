import {
  RIBBON_SEGMENTS,
  easeOutCubic,
  evaluateRibbonY,
  type AmbientMotionState,
  type PresetLayerPolicy,
} from './ambientMotionConfig';
import {
  PLUME_HALF,
  PLUME_SPRITE_SIZE,
  type AmbientSpriteAtlas,
  type CachedRibbonGradients,
} from './ambientSpriteAtlas';
import { computeParticleRenderState, type LanternParticle } from './particleField';

const TWO_PI = Math.PI * 2;
const DEG_TO_RAD = Math.PI / 180;

interface WashSpec {
  readonly kind: 'cobalt' | 'gold';
  readonly anchorX: number;
  readonly anchorY: number;
  readonly radiusX: number;
  readonly radiusY: number;
  readonly baseTiltDeg: number;
  readonly baseAlpha: number;
  readonly maxAlpha: number;
  readonly period: number;
  readonly phase: number;
}

const WASH_SPECS: readonly WashSpec[] = [
  { kind: 'cobalt', anchorX: 0.22, anchorY: 0.24, radiusX: 0.48, radiusY: 0.34, baseTiltDeg: -14, baseAlpha: 0.1, maxAlpha: 0.13, period: 24, phase: 0 },
  { kind: 'gold', anchorX: 0.78, anchorY: 0.44, radiusX: 0.38, radiusY: 0.3, baseTiltDeg: 18, baseAlpha: 0.075, maxAlpha: 0.1, period: 29, phase: 2.1 },
  { kind: 'cobalt', anchorX: 0.46, anchorY: 0.86, radiusX: 0.52, radiusY: 0.26, baseTiltDeg: -6, baseAlpha: 0.085, maxAlpha: 0.11, period: 35, phase: 4.4 },
];

interface RibbonSpec {
  readonly baseY: number;
  readonly amplitude: number;
  readonly wavelengthScale: number;
  readonly phaseSpeed: number;
  readonly phaseOffset: number;
  readonly haloWidth: number;
  readonly coreWidth: number;
  readonly alphaScale: number;
}

const RIBBON_SPECS: readonly RibbonSpec[] = [
  { baseY: 0.62, amplitude: 0.055, wavelengthScale: 0.8, phaseSpeed: 0.22, phaseOffset: 0.2, haloWidth: 14, coreWidth: 1.25, alphaScale: 1 },
  { baseY: 0.34, amplitude: 0.045, wavelengthScale: 0.69, phaseSpeed: -0.18, phaseOffset: 2.4, haloWidth: 10, coreWidth: 1.0, alphaScale: 1 },
  { baseY: 0.78, amplitude: 0.035, wavelengthScale: 0.95, phaseSpeed: 0.15, phaseOffset: 4.1, haloWidth: 10, coreWidth: 1.0, alphaScale: 0.7 },
];

function clamp(value: number, min: number, max: number): number {
  return Math.min(max, Math.max(min, value));
}

function drawAtmosphericWashes(
  ctx: CanvasRenderingContext2D,
  width: number,
  height: number,
  elapsed: number,
  atlas: AmbientSpriteAtlas,
  policy: PresetLayerPolicy,
): void {
  const count = Math.min(policy.washes, WASH_SPECS.length);
  if (count <= 0 || policy.washAlphaScale <= 0) return;

  for (let i = 0; i < count; i += 1) {
    const spec = WASH_SPECS[i];
    const theta = (elapsed * TWO_PI) / spec.period + spec.phase;
    const cx = (spec.anchorX + Math.sin(theta) * 0.045) * width;
    const cy = (spec.anchorY + Math.cos(theta * 0.78 + 0.6) * 0.035) * height;
    const rx = Math.max(1, spec.radiusX * width);
    const ry = Math.max(1, spec.radiusY * height);
    const tiltRad = (spec.baseTiltDeg + Math.sin(theta * 0.65) * 4) * DEG_TO_RAD;
    const breath = 1 + 0.18 * Math.sin(theta * 1.15);
    const alpha = Math.min(spec.maxAlpha, spec.baseAlpha * breath) * policy.washAlphaScale;
    const sprite = spec.kind === 'cobalt' ? atlas.cobaltPlume : atlas.goldPlume;

    ctx.save();
    ctx.globalAlpha = alpha;
    ctx.translate(cx, cy);
    ctx.rotate(tiltRad);
    ctx.scale(rx / PLUME_HALF, ry / PLUME_HALF);
    ctx.drawImage(sprite, -PLUME_HALF, -PLUME_HALF, PLUME_SPRITE_SIZE, PLUME_SPRITE_SIZE);
    ctx.restore();
  }
}

function drawSilkCurrents(
  ctx: CanvasRenderingContext2D,
  width: number,
  height: number,
  elapsed: number,
  motionState: AmbientMotionState,
  gradients: CachedRibbonGradients,
  policy: PresetLayerPolicy,
): void {
  const maxRibbons = width < 640 ? 2 : RIBBON_SPECS.length;
  const count = Math.min(policy.ribbons, maxRibbons);
  if (count <= 0 || policy.ribbonAlphaScale <= 0) return;

  const points = motionState.ribbonPoints;
  const xStart = -0.06 * width;
  const xSpan = 1.12 * width;
  const lastIndex = RIBBON_SEGMENTS - 1;

  for (let r = 0; r < count; r += 1) {
    const spec = RIBBON_SPECS[r];
    const baseY = spec.baseY * height;
    const amp = spec.amplitude * height;

    for (let i = 0; i < RIBBON_SEGMENTS; i += 1) {
      const normX = i / lastIndex;
      points[i * 2] = xStart + normX * xSpan;
      points[i * 2 + 1] = evaluateRibbonY(
        normX,
        baseY,
        amp,
        spec.wavelengthScale,
        spec.phaseSpeed,
        elapsed,
        spec.phaseOffset,
      );
    }

    const traceSmoothCurve = () => {
      ctx.beginPath();
      ctx.moveTo(points[0], points[1]);
      for (let i = 1; i < RIBBON_SEGMENTS - 1; i += 1) {
        const px = points[i * 2];
        const py = points[i * 2 + 1];
        const nx = points[(i + 1) * 2];
        const ny = points[(i + 1) * 2 + 1];
        ctx.quadraticCurveTo(px, py, (px + nx) * 0.5, (py + ny) * 0.5);
      }
      ctx.lineTo(points[lastIndex * 2], points[lastIndex * 2 + 1]);
    };

    const pair = gradients.pairs[r];
    ctx.save();
    ctx.lineCap = 'round';
    ctx.globalAlpha = policy.ribbonAlphaScale * spec.alphaScale;

    traceSmoothCurve();
    ctx.lineWidth = spec.haloWidth;
    ctx.strokeStyle = pair.halo;
    ctx.stroke();

    traceSmoothCurve();
    ctx.lineWidth = spec.coreWidth;
    ctx.strokeStyle = pair.core;
    ctx.stroke();
    ctx.restore();
  }
}

function drawObservatoryArcs(
  ctx: CanvasRenderingContext2D,
  width: number,
  height: number,
  elapsed: number,
  motionState: AmbientMotionState,
  atlas: AmbientSpriteAtlas,
  policy: PresetLayerPolicy,
  reducedMotion: boolean,
): void {
  const count = Math.min(policy.arcs, width < 640 ? 1 : 2);
  if (count <= 0 || policy.arcAlphaScale <= 0) return;

  const minDim = Math.min(width, height);
  const isDesktop = width >= 768;
  const breath = 1 + 0.032 * Math.sin((elapsed * TWO_PI) / 18);

  const primaryX = (isDesktop ? 0.8 : 0.84) * width;
  const primaryY = (isDesktop ? 0.28 : 0.22) * height;
  const outerR = clamp(0.27 * minDim, 130, 320) * breath;
  const outerStart = -Math.PI * 0.62 + elapsed * 0.022;
  const outerSweep = 2.3;
  const outerCx = primaryX + motionState.parallaxX;
  const outerCy = primaryY + motionState.parallaxY;

  ctx.save();
  ctx.lineWidth = 1;
  ctx.lineCap = 'round';
  ctx.globalAlpha = 1;
  ctx.strokeStyle = `rgba(255, 224, 140, ${(0.095 * policy.arcAlphaScale).toFixed(4)})`;
  ctx.beginPath();
  ctx.arc(outerCx, outerCy, outerR, outerStart, outerStart + outerSweep);
  ctx.stroke();

  const innerR = outerR * 0.76;
  const innerStart = Math.PI * 0.15 - elapsed * 0.016;
  const innerCx = primaryX + motionState.parallaxX * 0.64;
  const innerCy = primaryY + motionState.parallaxY * 0.64;

  ctx.setLineDash?.([2, 10]);
  ctx.strokeStyle = `rgba(139, 184, 232, ${(0.08 * policy.arcAlphaScale).toFixed(4)})`;
  ctx.beginPath();
  ctx.arc(innerCx, innerCy, innerR, innerStart, innerStart + 1.68);
  ctx.stroke();
  ctx.setLineDash?.([]);

  const moteU = reducedMotion ? 0.5 : (elapsed * 0.055) % 1;
  const moteAngle = outerStart + outerSweep * moteU;
  const moteX = outerCx + Math.cos(moteAngle) * outerR;
  const moteY = outerCy + Math.sin(moteAngle) * outerR;
  const moteSprite = atlas.lanternSprites.values().next().value;
  if (moteSprite) {
    ctx.globalAlpha = Math.sin(Math.PI * moteU) * 0.55 * policy.arcAlphaScale;
    ctx.drawImage(moteSprite, moteX - 6, moteY - 6, 12, 12);
  }
  ctx.restore();

  if (count < 2) return;

  const secondaryX = 0.14 * width + motionState.parallaxX * 0.55;
  const secondaryY = 0.84 * height + motionState.parallaxY * 0.55;
  const secondaryR =
    clamp(0.22 * minDim, 110, 260) * (1 + 0.032 * Math.sin((elapsed * TWO_PI) / 18 + 1.7));
  const secondaryStart = Math.PI * 1.18 + elapsed * 0.014;

  ctx.save();
  ctx.lineWidth = 1;
  ctx.lineCap = 'round';
  ctx.strokeStyle = `rgba(139, 184, 232, ${(0.065 * policy.arcAlphaScale).toFixed(4)})`;
  ctx.beginPath();
  ctx.arc(secondaryX, secondaryY, secondaryR, secondaryStart, secondaryStart + 1.88);
  ctx.stroke();
  ctx.restore();
}

function drawPointerLanternWake(
  ctx: CanvasRenderingContext2D,
  motionState: AmbientMotionState,
  atlas: AmbientSpriteAtlas,
  policy: PresetLayerPolicy,
): void {
  if (policy.pointerHalo && motionState.haloAlpha > 0.001) {
    ctx.save();
    ctx.globalAlpha = motionState.haloAlpha;
    ctx.drawImage(atlas.goldPlume, motionState.haloX - 80, motionState.haloY - 80, 160, 160);
    ctx.restore();
  }

  if (!policy.pointerRipples) return;

  for (let i = 0; i < motionState.ripples.length; i += 1) {
    const ripple = motionState.ripples[i];
    if (!ripple.active) continue;
    const progress = clamp(ripple.age / ripple.duration, 0, 1);
    const radius = 10 + 96 * easeOutCubic(progress);
    const alpha = Math.sin(Math.PI * progress) * (1 - progress * 0.45) * 0.11;
    if (alpha <= 0.001) continue;

    ctx.save();
    ctx.lineWidth = 1;
    ctx.strokeStyle = `rgba(255, 224, 140, ${alpha.toFixed(4)})`;
    ctx.beginPath();
    ctx.arc(ripple.x, ripple.y, radius, 0, TWO_PI);
    ctx.stroke();
    ctx.restore();
  }
}

function drawLanternField(
  ctx: CanvasRenderingContext2D,
  elapsed: number,
  particles: readonly LanternParticle[],
  atlas: AmbientSpriteAtlas,
  policy: PresetLayerPolicy,
): void {
  for (let i = 0; i < particles.length; i += 1) {
    const particle = particles[i];
    const sprite = atlas.lanternSprites.get(particle.color);
    if (!sprite) continue;
    const { drawX, drawY, opacity } = computeParticleRenderState(particle, elapsed);
    const haloSize = particle.radius * 7.5;

    if (policy.nearTail && particle.depth === 'near') {
      const tailSize = haloSize * 0.68;
      ctx.globalAlpha = opacity * 0.22;
      ctx.drawImage(
        sprite,
        drawX - tailSize / 2,
        drawY + particle.radius * 1.4 - tailSize / 2,
        tailSize,
        tailSize,
      );
    }

    ctx.globalAlpha = opacity;
    ctx.drawImage(sprite, drawX - haloSize / 2, drawY - haloSize / 2, haloSize, haloSize);
  }
  ctx.globalAlpha = 1;
}

/**
 * Renders the full 4-layer Balairung Night Sanctuary scene into a single canvas.
 */
export function renderAmbientScene(
  ctx: CanvasRenderingContext2D,
  width: number,
  height: number,
  elapsed: number,
  particles: readonly LanternParticle[],
  motionState: AmbientMotionState,
  atlas: AmbientSpriteAtlas,
  gradients: CachedRibbonGradients,
  policy: PresetLayerPolicy,
  reducedMotion: boolean,
): void {
  ctx.clearRect(0, 0, width, height);
  drawAtmosphericWashes(ctx, width, height, elapsed, atlas, policy);
  drawSilkCurrents(ctx, width, height, elapsed, motionState, gradients, policy);
  drawObservatoryArcs(ctx, width, height, elapsed, motionState, atlas, policy, reducedMotion);
  if (!reducedMotion) {
    drawPointerLanternWake(ctx, motionState, atlas, policy);
  }
  drawLanternField(ctx, elapsed, particles, atlas, policy);
}
