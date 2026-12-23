import { OUTFIT_STYLES } from './config';
import type { FaceAccessory, HatStyle, ShopkeeperConfig } from './types';

const DEFAULT_HAIR_COLOR = '#9e5a38';
const DEFAULT_OUTFIT = 'sage_apron';

// Natural dimensions of assets/sprites/shopkeeper.png
const SPRITE_W = 128;
const SPRITE_H = 256;

// Offscreen composition canvas dimensions (with headroom for hats & side room for bag)
const COMP_W = 220;
const COMP_H = 300;
const SPRITE_OFFSET_Y = 36; // feet end at 36 + 252 = 288

export interface AccessorySpriteSpec {
  key: string;
  path: string;
  cx: number;
  cy: number;
  w: number;
  h: number;
  /** Optional soft warm contact shadow under hats */
  shadow?: { cx: number; cy: number; rx: number; ry: number; rot?: number; alpha?: number };
  /** Paired left/right placement (used for twin daisy hair clips) */
  pair?: {
    leftX: number;
    rightX: number;
    y: number;
    angleDeg: number;
  };
}

export const HAT_SPRITE_SPECS: Partial<Record<HatStyle, AccessorySpriteSpec>> = {
  straw: {
    key: 'acc_hat_straw',
    path: 'assets/sprites/acc_hat_straw.png',
    cx: 64,
    cy: 12,
    w: 112,
    h: 70,
    shadow: { cx: 64, cy: 23, rx: 38, ry: 7, alpha: 0.14 },
  },
  beret: {
    key: 'acc_hat_beret',
    path: 'assets/sprites/acc_hat_beret.png',
    cx: 67,
    cy: 13,
    w: 88,
    h: 61,
    shadow: { cx: 66, cy: 22, rx: 32, ry: 7, rot: 0.1, alpha: 0.13 },
  },
  flower_crown: {
    key: 'acc_hat_flower_crown',
    path: 'assets/sprites/acc_hat_flower_crown.png',
    cx: 64,
    cy: 26,
    w: 92,
    h: 60,
  },
  ribbon_bow: {
    key: 'acc_hat_ribbon_bow',
    path: 'assets/sprites/acc_hat_ribbon_bow.png',
    cx: 64,
    cy: 11,
    w: 50,
    h: 49,
    shadow: { cx: 64, cy: 21, rx: 18, ry: 5, alpha: 0.11 },
  },
  cat_ears: {
    key: 'acc_hat_cat_ears',
    path: 'assets/sprites/acc_hat_cat_ears.png',
    cx: 64,
    cy: 18,
    w: 86,
    h: 59,
  },
  daisy_clip: {
    key: 'acc_hat_daisy_clip',
    path: 'assets/sprites/acc_hat_daisy_clip.png',
    cx: 30,
    cy: 34,
    w: 24,
    h: 19,
    pair: { leftX: 25, rightX: 103, y: 34, angleDeg: -18 },
  },
  witch_hat: {
    key: 'acc_hat_witch_hat',
    path: 'assets/sprites/acc_hat_witch_hat.png',
    cx: 65,
    cy: 8,
    w: 110,
    h: 85,
    shadow: { cx: 64, cy: 23, rx: 38, ry: 7.5, alpha: 0.15 },
  },
};

export const FACE_ACCESSORY_SPRITE_SPECS: Partial<Record<FaceAccessory, AccessorySpriteSpec>> = {
  glasses: {
    key: 'acc_glasses',
    path: 'assets/sprites/acc_glasses.png',
    cx: 64,
    cy: 63,
    w: 62,
    h: 26,
  },
  scarf: {
    key: 'acc_scarf',
    path: 'assets/sprites/acc_scarf.png',
    cx: 66,
    cy: 115,
    w: 44,
    h: 55,
    shadow: { cx: 64, cy: 111, rx: 20, ry: 6, alpha: 0.11 },
  },
  flower_bag: {
    key: 'acc_flower_bag',
    path: 'assets/sprites/acc_flower_bag.png',
    cx: 88,
    cy: 150,
    w: 60,
    h: 78,
  },
};

export const ALL_ACCESSORY_SPRITES: AccessorySpriteSpec[] = [
  ...(Object.values(HAT_SPRITE_SPECS).filter(Boolean) as AccessorySpriteSpec[]),
  ...(Object.values(FACE_ACCESSORY_SPRITE_SPECS).filter(Boolean) as AccessorySpriteSpec[]),
];

let baseSpriteImg: HTMLImageElement | null = null;
let baseSpriteLoaded = false;
const accessoryImgMap = new Map<string, HTMLImageElement>();
const readyListeners = new Set<() => void>();

// Cache recolored base sprite canvases by "hairColor|outfitStyle"
const recolorCache = new Map<string, HTMLCanvasElement>();

function notifyReadyListeners(): void {
  for (const fn of readyListeners) {
    try {
      fn();
    } catch {
      // ignore listener errors
    }
  }
}

function ensureAccessoryImagesLoading(): void {
  if (typeof Image === 'undefined') return;
  for (const spec of ALL_ACCESSORY_SPRITES) {
    if (accessoryImgMap.has(spec.key)) continue;
    const img = new Image();
    img.onload = () => {
      notifyReadyListeners();
    };
    img.src = spec.path;
    accessoryImgMap.set(spec.key, img);
  }
}

function ensureBaseSpriteLoading(): void {
  ensureAccessoryImagesLoading();
  if (baseSpriteImg || typeof Image === 'undefined') return;
  const img = new Image();
  img.onload = () => {
    baseSpriteLoaded = true;
    recolorCache.clear();
    notifyReadyListeners();
  };
  img.src = 'assets/sprites/shopkeeper.png';
  baseSpriteImg = img;
}

ensureBaseSpriteLoading();

/**
 * Allows Phaser's preloaded accessory images to be registered directly so
 * in-game rendering has zero wait even on first frame.
 */
export function registerPreloadedAccessoryImage(key: string, img: HTMLImageElement): void {
  if (img && img.naturalWidth > 0) {
    accessoryImgMap.set(key, img);
  }
}

export function onShopkeeperSpriteReady(cb: () => void): () => void {
  ensureBaseSpriteLoading();
  if (baseSpriteLoaded) {
    cb();
  }
  readyListeners.add(cb);
  return () => {
    readyListeners.delete(cb);
  };
}

export function isShopkeeperSpriteReady(): boolean {
  return baseSpriteLoaded && !!baseSpriteImg && baseSpriteImg.naturalWidth > 0;
}

function getAccessoryImage(key: string): HTMLImageElement | null {
  ensureAccessoryImagesLoading();
  const img = accessoryImgMap.get(key);
  if (img && img.complete && img.naturalWidth > 0) {
    return img;
  }
  return null;
}

function hexToRgb(hex: string): [number, number, number] {
  const clean = hex.replace('#', '');
  const full = clean.length === 3 ? clean.split('').map((c) => c + c).join('') : clean;
  const num = parseInt(full, 16);
  if (Number.isNaN(num)) return [158, 90, 56];
  return [(num >> 16) & 255, (num >> 8) & 255, num & 255];
}

function clamp255(v: number): number {
  return v < 0 ? 0 : v > 255 ? 255 : Math.round(v);
}

/**
 * Luminance-preserving watercolor color blend: keeps the original hand-painted
 * brushstrokes, highlights, and shadows intact while gently shifting hue/chroma.
 */
function blendWatercolor(
  r: number,
  g: number,
  b: number,
  tr: number,
  tg: number,
  tb: number,
  strength: number
): [number, number, number] {
  const srcLum = (0.299 * r + 0.587 * g + 0.114 * b) / 255;
  const tgtLum = Math.max(0.18, (0.299 * tr + 0.587 * tg + 0.114 * tb) / 255);

  // Preserve original shading contrast while adopting target tint
  const scale = Math.min(1.65, Math.max(0.35, srcLum / tgtLum));
  const nr = Math.min(255, tr * scale);
  const ng = Math.min(255, tg * scale);
  const nb = Math.min(255, tb * scale);

  // Soften saturation slightly at extreme highlights so brushstrokes stay natural
  const hiMix = srcLum > 0.78 ? (srcLum - 0.78) * 1.4 : 0;
  const fr = nr * (1 - hiMix) + 252 * hiMix;
  const fg = ng * (1 - hiMix) + 246 * hiMix;
  const fb = nb * (1 - hiMix) + 236 * hiMix;

  return [
    clamp255(r + (fr - r) * strength),
    clamp255(g + (fg - g) * strength),
    clamp255(b + (fb - b) * strength),
  ];
}

function getStyledBaseSprite(
  cfg: ShopkeeperConfig,
  sourceOverride?: CanvasImageSource
): CanvasImageSource | null {
  const src = sourceOverride ?? (isShopkeeperSpriteReady() ? baseSpriteImg : null);
  if (!src) return null;

  const hairHex = (cfg.hairColor || DEFAULT_HAIR_COLOR).toLowerCase();
  const outfitId = cfg.outfitStyle || DEFAULT_OUTFIT;
  const needsHairRecolor = hairHex !== DEFAULT_HAIR_COLOR;
  const needsOutfitRecolor = outfitId !== DEFAULT_OUTFIT;

  // Pure untouched original hand-painted sprite when using default hair & outfit!
  if (!needsHairRecolor && !needsOutfitRecolor) {
    return src;
  }

  const cacheKey = `${hairHex}|${outfitId}`;
  const cached = recolorCache.get(cacheKey);
  if (cached) return cached;

  const off = document.createElement('canvas');
  off.width = SPRITE_W;
  off.height = SPRITE_H;
  const octx = off.getContext('2d', { willReadFrequently: true });
  if (!octx) return src;

  octx.drawImage(src, 0, 0, SPRITE_W, SPRITE_H);
  let imgData: ImageData;
  try {
    imgData = octx.getImageData(0, 0, SPRITE_W, SPRITE_H);
  } catch {
    return src;
  }

  const data = imgData.data;
  const [hr, hg, hb] = hexToRgb(hairHex);
  const outfit = OUTFIT_STYLES.find((o) => o.id === outfitId) ?? OUTFIT_STYLES[0];
  const [ar, ag, ab] = hexToRgb(outfit.apronColor);
  const [dr, dg, db] = hexToRgb(outfit.dressColor);

  for (let y = 0; y < SPRITE_H; y++) {
    for (let x = 0; x < SPRITE_W; x++) {
      const idx = (y * SPRITE_W + x) * 4;
      const a = data[idx + 3];
      if (a < 18) continue;

      const r = data[idx];
      const g = data[idx + 1];
      const b = data[idx + 2];

      // 1. Hair region (y < 118, excluding face oval below bangs)
      if (needsHairRecolor && y < 118) {
        const fx = (x - 64) / 29;
        const fy = (y - 74) / 25;
        const faceDist = fx * fx + fy * fy;
        const isFaceInterior = y > 47 && faceDist < 1.0;

        if (!isFaceInterior) {
          // Original hair is warm chestnut brown (R > G > B) and not pale peach skin
          const isWarmBrown = r > g - 4 && g > b - 6 && r - b > 12;
          const isPaleSkin = r > 224 && g > 176 && b > 144;
          const isGreenSprig = g > r + 4 && g > b + 8;

          if (isWarmBrown && !isPaleSkin && !isGreenSprig) {
            // Smooth edge feathering around face boundary & lower hair tips
            let w = 0.84;
            if (y > 104) w *= Math.max(0, (118 - y) / 14);
            if (y > 45 && faceDist < 1.25) {
              w *= Math.min(1, Math.max(0, (faceDist - 0.95) / 0.3));
            }
            if (w > 0.02) {
              const [nr, ng, nb] = blendWatercolor(r, g, b, hr, hg, hb, w);
              data[idx] = nr;
              data[idx + 1] = ng;
              data[idx + 2] = nb;
              continue;
            }
          }
        }
      }

      // 2. Apron & Dress region (y in 104..222, excluding copper watering can & hands)
      if (needsOutfitRecolor && y >= 104 && y <= 222) {
        // Copper watering can sits around (66, 141)
        const wx = (x - 66) / 24;
        const wy = (y - 141) / 19;
        const inCanZone = wx * wx + wy * wy < 1.0;
        const isCopperOrSkin = r > g + 22 && r > b + 35;

        if (inCanZone && isCopperOrSkin) continue;

        // Sage-green apron pixels: G is relatively high compared to R and B
        const greenness = g - b;
        const isApron = y >= 108 && y <= 206 && greenness > 12 && g >= r - 14 && r < 214;
        if (isApron) {
          const w = Math.min(0.88, Math.max(0.35, (greenness - 10) / 24));
          const [nr, ng, nb] = blendWatercolor(r, g, b, ar, ag, ab, w);
          data[idx] = nr;
          data[idx + 1] = ng;
          data[idx + 2] = nb;
          continue;
        }

        // Warm cream blouse & skirt pixels (excluding neck/hands)
        const isCreamDress =
          r > 192 &&
          g > 170 &&
          b > 130 &&
          r - g < 36 &&
          !(y < 114 && x > 50 && x < 78) && // neck
          !(y >= 128 && y <= 156 && x >= 40 && x <= 88); // hands holding can
        if (isCreamDress) {
          const [nr, ng, nb] = blendWatercolor(r, g, b, dr, dg, db, 0.56);
          data[idx] = nr;
          data[idx + 1] = ng;
          data[idx + 2] = nb;
        }
      }
    }
  }

  octx.putImageData(imgData, 0, 0);
  // Keep cache bounded
  if (recolorCache.size > 32) {
    const firstKey = recolorCache.keys().next().value;
    if (firstKey) recolorCache.delete(firstKey);
  }
  recolorCache.set(cacheKey, off);
  return off;
}

function drawAccessorySpec(ctx: CanvasRenderingContext2D, spec: AccessorySpriteSpec): void {
  const img = getAccessoryImage(spec.key);
  if (!img) return;

  ctx.save();
  ctx.imageSmoothingEnabled = true;
  ctx.imageSmoothingQuality = 'high';

  // Soft warm watercolor contact shadow beneath hats/scarf so they nestle naturally
  if (spec.shadow) {
    const s = spec.shadow;
    ctx.save();
    ctx.translate(s.cx, s.cy);
    if (s.rot) ctx.rotate(s.rot);
    const grad = ctx.createRadialGradient(0, 0, 1, 0, 0, s.rx);
    grad.addColorStop(0, `rgba(92, 54, 34, ${s.alpha ?? 0.14})`);
    grad.addColorStop(1, 'rgba(92, 54, 34, 0)');
    ctx.scale(1, s.ry / s.rx);
    ctx.fillStyle = grad;
    ctx.beginPath();
    ctx.arc(0, 0, s.rx, 0, Math.PI * 2);
    ctx.fill();
    ctx.restore();
  }

  if (spec.pair) {
    const rad = (spec.pair.angleDeg * Math.PI) / 180;
    // Left clip
    ctx.save();
    ctx.translate(spec.pair.leftX, spec.pair.y);
    ctx.rotate(rad);
    ctx.drawImage(img, -spec.w / 2, -spec.h / 2, spec.w, spec.h);
    ctx.restore();

    // Right clip (horizontally mirrored for natural symmetry)
    ctx.save();
    ctx.translate(spec.pair.rightX, spec.pair.y);
    ctx.scale(-1, 1);
    ctx.rotate(rad);
    ctx.drawImage(img, -spec.w / 2, -spec.h / 2, spec.w, spec.h);
    ctx.restore();
  } else {
    ctx.drawImage(img, spec.cx - spec.w / 2, spec.cy - spec.h / 2, spec.w, spec.h);
  }

  ctx.restore();
}

/**
 * Paints delicate, feathered watercolor freckles across the shopkeeper's rosy cheeks.
 */
function drawWatercolorFreckles(ctx: CanvasRenderingContext2D): void {
  ctx.save();
  const specks: Array<[number, number, number, number]> = [
    [40.5, 75.5, 1.35, 0.42],
    [44.2, 77.6, 1.55, 0.48],
    [48.0, 76.0, 1.2, 0.36],
    [45.8, 74.2, 1.05, 0.32],
    [80.0, 76.0, 1.2, 0.36],
    [83.8, 77.6, 1.55, 0.48],
    [87.5, 75.5, 1.35, 0.42],
    [82.2, 74.2, 1.05, 0.32],
  ];
  for (const [fx, fy, rad, alpha] of specks) {
    const grad = ctx.createRadialGradient(fx, fy, 0.1, fx, fy, rad);
    grad.addColorStop(0, `rgba(166, 92, 62, ${alpha})`);
    grad.addColorStop(0.65, `rgba(176, 104, 72, ${alpha * 0.55})`);
    grad.addColorStop(1, 'rgba(176, 104, 72, 0)');
    ctx.fillStyle = grad;
    ctx.beginPath();
    ctx.arc(fx, fy, rad, 0, Math.PI * 2);
    ctx.fill();
  }
  ctx.restore();
}

/**
 * Composites hand-painted storybook watercolor accessories & headwear aligned directly
 * to the 128x256 shopkeeper.png sprite coordinates (origin at sprite top-left).
 */
function drawStorybookAccessories(ctx: CanvasRenderingContext2D, cfg: ShopkeeperConfig): void {
  // 1. Face & body accessories
  if (cfg.accessory === 'freckles') {
    drawWatercolorFreckles(ctx);
  } else if (cfg.accessory && cfg.accessory !== 'none') {
    const accSpec = FACE_ACCESSORY_SPRITE_SPECS[cfg.accessory];
    if (accSpec) {
      drawAccessorySpec(ctx, accSpec);
    }
  }

  // 2. Headwear
  if (cfg.hatStyle && cfg.hatStyle !== 'none') {
    const hatSpec = HAT_SPRITE_SPECS[cfg.hatStyle];
    if (hatSpec) {
      drawAccessorySpec(ctx, hatSpec);
    }
  }
}

/**
 * Draws the hand-painted storybook shopkeeper centered at (cx, bottomY)
 * where scale=1 corresponds to the native 128x256 sprite size.
 */
export function drawShopkeeperAvatar(
  ctx: CanvasRenderingContext2D,
  cfg: ShopkeeperConfig,
  cx: number,
  bottomY: number,
  scale = 1,
  bobY = 0,
  sourceOverride?: CanvasImageSource
): void {
  const sprite = getStyledBaseSprite(cfg, sourceOverride);
  if (!sprite) return;

  ctx.save();
  ctx.translate(cx, bottomY + bobY);
  ctx.scale(scale, scale);

  // Soft warm ground shadow under boots
  ctx.fillStyle = 'rgba(76, 46, 28, 0.13)';
  ctx.beginPath();
  ctx.ellipse(0, -4, 34, 8, 0, 0, Math.PI * 2);
  ctx.fill();

  // Translate to sprite top-left (128x256, feet at y=252)
  ctx.translate(-SPRITE_W / 2, -252);
  ctx.imageSmoothingEnabled = true;
  ctx.imageSmoothingQuality = 'high';
  ctx.drawImage(sprite, 0, 0, SPRITE_W, SPRITE_H);

  // Hand-painted watercolor hats & accessories
  drawStorybookAccessories(ctx, cfg);

  ctx.restore();
}

/**
 * Renders the customizable hand-painted shopkeeper onto an offscreen canvas (220x300)
 * suitable for Phaser canvas textures.
 */
export function renderShopkeeperToCanvas(
  cfg: ShopkeeperConfig,
  sourceOverride?: CanvasImageSource
): HTMLCanvasElement {
  const canvas = document.createElement('canvas');
  canvas.width = COMP_W;
  canvas.height = COMP_H;
  const ctx = canvas.getContext('2d');
  if (ctx) {
    drawShopkeeperAvatar(ctx, cfg, COMP_W / 2, SPRITE_OFFSET_Y + 252, 1, 0, sourceOverride);
  }
  return canvas;
}

/**
 * Renders a crisp data URL of the hand-painted shopkeeper for title screen & dialogue portraits.
 * Falls back cleanly to 'assets/sprites/shopkeeper.png' before image load completes.
 */
export function renderShopkeeperPortraitUrl(
  cfg: ShopkeeperConfig,
  sourceOverride?: CanvasImageSource
): string {
  const isDefault =
    (cfg.hairColor || DEFAULT_HAIR_COLOR).toLowerCase() === DEFAULT_HAIR_COLOR &&
    (cfg.outfitStyle || DEFAULT_OUTFIT) === DEFAULT_OUTFIT &&
    cfg.hatStyle === 'none' &&
    cfg.accessory === 'none';

  if (isDefault) {
    return 'assets/sprites/shopkeeper.png';
  }

  const sprite = getStyledBaseSprite(cfg, sourceOverride);
  if (!sprite) {
    return 'assets/sprites/shopkeeper.png';
  }

  const canvas = document.createElement('canvas');
  canvas.width = 180;
  canvas.height = 290;
  const ctx = canvas.getContext('2d');
  if (ctx) {
    drawShopkeeperAvatar(ctx, cfg, 90, 282, 0.96, 0, sourceOverride);
  }
  try {
    return canvas.toDataURL('image/png');
  } catch {
    return 'assets/sprites/shopkeeper.png';
  }
}
