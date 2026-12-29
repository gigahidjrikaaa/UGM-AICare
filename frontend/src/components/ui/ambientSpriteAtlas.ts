const LANTERN_SPRITE_SIZE = 48;
export const PLUME_SPRITE_SIZE = 256;
export const PLUME_HALF = PLUME_SPRITE_SIZE / 2;

export interface AmbientSpriteAtlas {
  readonly lanternSprites: Map<string, HTMLCanvasElement>;
  readonly cobaltPlume: HTMLCanvasElement;
  readonly goldPlume: HTMLCanvasElement;
}

export interface RibbonGradientPair {
  readonly halo: CanvasGradient;
  readonly core: CanvasGradient;
}

export interface CachedRibbonGradients {
  readonly pairs: readonly [RibbonGradientPair, RibbonGradientPair, RibbonGradientPair];
}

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
  sprite.width = LANTERN_SPRITE_SIZE;
  sprite.height = LANTERN_SPRITE_SIZE;
  const ctx = sprite.getContext('2d');
  if (ctx) {
    const half = LANTERN_SPRITE_SIZE / 2;
    const gradient = ctx.createRadialGradient(half, half, 0, half, half, half);
    gradient.addColorStop(0, hexToRgba(color, 1));
    gradient.addColorStop(0.24, hexToRgba(color, 0.72));
    gradient.addColorStop(0.55, hexToRgba(color, 0.18));
    gradient.addColorStop(1, hexToRgba(color, 0));
    ctx.fillStyle = gradient;
    ctx.fillRect(0, 0, LANTERN_SPRITE_SIZE, LANTERN_SPRITE_SIZE);
  }
  return sprite;
}

function buildPlumeSprite(kind: 'cobalt' | 'gold'): HTMLCanvasElement {
  const sprite = document.createElement('canvas');
  sprite.width = PLUME_SPRITE_SIZE;
  sprite.height = PLUME_SPRITE_SIZE;
  const ctx = sprite.getContext('2d');
  if (ctx) {
    const gradient = ctx.createRadialGradient(
      PLUME_HALF,
      PLUME_HALF,
      0,
      PLUME_HALF,
      PLUME_HALF,
      PLUME_HALF,
    );
    if (kind === 'cobalt') {
      gradient.addColorStop(0.0, 'rgba(106, 152, 240, 0.90)');
      gradient.addColorStop(0.38, 'rgba(63, 118, 216, 0.36)');
      gradient.addColorStop(0.72, 'rgba(28, 60, 128, 0.08)');
      gradient.addColorStop(1.0, 'rgba(0, 29, 88, 0)');
    } else {
      gradient.addColorStop(0.0, 'rgba(255, 214, 102, 0.85)');
      gradient.addColorStop(0.34, 'rgba(255, 202, 64, 0.32)');
      gradient.addColorStop(0.68, 'rgba(255, 171, 0, 0.06)');
      gradient.addColorStop(1.0, 'rgba(0, 29, 88, 0)');
    }
    ctx.fillStyle = gradient;
    ctx.fillRect(0, 0, PLUME_SPRITE_SIZE, PLUME_SPRITE_SIZE);
  }
  return sprite;
}

/**
 * Pre-bakes all radial sprites once on mount so animation frames perform zero
 * gradient allocations or blur filters.
 */
export function createAmbientSpriteAtlas(palette: readonly string[]): AmbientSpriteAtlas {
  const lanternSprites = new Map<string, HTMLCanvasElement>();
  for (const color of palette) {
    if (!lanternSprites.has(color)) {
      lanternSprites.set(color, buildGlowSprite(color));
    }
  }
  return {
    lanternSprites,
    cobaltPlume: buildPlumeSprite('cobalt'),
    goldPlume: buildPlumeSprite('gold'),
  };
}

/**
 * Builds edge-faded horizontal gradients once per resize for the silk currents.
 */
export function createRibbonGradients(
  ctx: CanvasRenderingContext2D,
  width: number,
): CachedRibbonGradients {
  const safeWidth = Math.max(1, width);

  const halo1 = ctx.createLinearGradient(0, 0, safeWidth, 0);
  halo1.addColorStop(0.0, 'rgba(255, 202, 64, 0)');
  halo1.addColorStop(0.22, 'rgba(255, 202, 64, 0.022)');
  halo1.addColorStop(0.55, 'rgba(255, 224, 140, 0.042)');
  halo1.addColorStop(0.82, 'rgba(139, 184, 232, 0.018)');
  halo1.addColorStop(1.0, 'rgba(139, 184, 232, 0)');

  const core1 = ctx.createLinearGradient(0, 0, safeWidth, 0);
  core1.addColorStop(0.0, 'rgba(255, 224, 140, 0)');
  core1.addColorStop(0.25, 'rgba(255, 224, 140, 0.065)');
  core1.addColorStop(0.58, 'rgba(255, 202, 64, 0.11)');
  core1.addColorStop(0.85, 'rgba(139, 184, 232, 0.045)');
  core1.addColorStop(1.0, 'rgba(139, 184, 232, 0)');

  const halo2 = ctx.createLinearGradient(0, 0, safeWidth, 0);
  halo2.addColorStop(0.0, 'rgba(106, 152, 240, 0)');
  halo2.addColorStop(0.28, 'rgba(106, 152, 240, 0.032)');
  halo2.addColorStop(0.68, 'rgba(139, 184, 232, 0.036)');
  halo2.addColorStop(1.0, 'rgba(139, 184, 232, 0)');

  const core2 = ctx.createLinearGradient(0, 0, safeWidth, 0);
  core2.addColorStop(0.0, 'rgba(139, 184, 232, 0)');
  core2.addColorStop(0.3, 'rgba(139, 184, 232, 0.075)');
  core2.addColorStop(0.72, 'rgba(255, 224, 140, 0.055)');
  core2.addColorStop(1.0, 'rgba(255, 224, 140, 0)');

  return {
    pairs: [
      { halo: halo1, core: core1 },
      { halo: halo2, core: core2 },
      { halo: halo2, core: core2 },
    ],
  };
}
