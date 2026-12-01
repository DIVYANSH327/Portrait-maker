export type ColorModeId = 'white' | 'green' | 'amber';
export type FramingMode = 'portrait' | 'circle' | 'full';

export interface ColorTheme {
  id: ColorModeId;
  label: string;
  shortLabel: string;
  rgb: readonly [number, number, number];
  accentHex: string;
}

export const COLOR_THEMES: Record<ColorModeId, ColorTheme> = {
  white: {
    id: 'white',
    label: 'Classic White',
    shortLabel: 'White',
    rgb: [255, 255, 255],
    accentHex: '#ffffff',
  },
  green: {
    id: 'green',
    label: 'Matrix Green',
    shortLabel: 'Green',
    rgb: [92, 255, 148],
    accentHex: '#5cff94',
  },
  amber: {
    id: 'amber',
    label: 'Warm Amber',
    shortLabel: 'Amber',
    rgb: [255, 200, 112],
    accentHex: '#ffc870',
  },
};

export const COLOR_THEME_LIST: readonly ColorTheme[] = [
  COLOR_THEMES.white,
  COLOR_THEMES.green,
  COLOR_THEMES.amber,
];

// High-contrast monochrome character ramp (dark -> blazing white highlights)
export const ASCII_RAMP = ' .:-=+*#%@';
export const SCRAMBLE_CHARS = '.:-=+*#%@01/\\|';
export const DEFAULT_PORTRAIT_URL = '/assets/aistudio/IMG_4895_8ea00e63.jpeg';

export interface CropRect {
  sx: number;
  sy: number;
  sw: number;
  sh: number;
}

export interface StageLayout {
  cols: number;
  rows: number;
  renderW: number;
  renderH: number;
  cellW: number;
  cellH: number;
  offsetX: number;
  offsetY: number;
  fontSize: number;
}

export interface AsciiParticle {
  x: number;
  y: number;
  tx: number;
  ty: number;
  vx: number;
  vy: number;
  char: string;
  charIndex: number;
  lum: number;
  delay: number;
  phase: number;
  shimmerSpeed: number;
}

export interface PointerState {
  x: number;
  y: number;
  active: boolean;
}

export interface ParticleFrameOutput {
  visible: boolean;
  x: number;
  y: number;
  glyph: string;
  alpha: number;
  isHighlight: boolean;
}

/**
 * Computes source crop rectangle for the active framing mode:
 * - 'portrait': tight, dramatic upper-body/head-and-shoulders square crop isolating
 *   the subject cleanly inside the central portrait circle.
 * - 'circle': full circular portrait crop trimming outer blurred vignette borders.
 * - 'full': uncropped full image frame.
 */
export function computeCropRect(
  imgWidth: number,
  imgHeight: number,
  framing: FramingMode,
): CropRect {
  if (framing === 'full') {
    return { sx: 0, sy: 0, sw: imgWidth, sh: imgHeight };
  }

  const shortEdge = Math.min(imgWidth, imgHeight);

  if (framing === 'circle') {
    const side = shortEdge * 0.915;
    return {
      sx: (imgWidth - side) / 2,
      sy: (imgHeight - side) / 2,
      sw: side,
      sh: side,
    };
  }

  // Portrait spotlight crop: closely frames head, hair, face, shoulders, jewelry, and bouquet
  const side = shortEdge * 0.88;
  return {
    sx: (imgWidth - side) / 2,
    sy: Math.max(0, (imgHeight - side) / 2 - shortEdge * 0.015),
    sw: side,
    sh: side,
  };
}

/**
 * Smoothstep interpolation helper clamped to [0, 1].
 */
function smoothstep(edge0: number, edge1: number, x: number): number {
  const t = Math.max(0, Math.min(1, (x - edge0) / (edge1 - edge0)));
  return t * t * (3 - 2 * t);
}

/**
 * Soft organic portrait silhouette mask in normalized crop space (u, v in [0, 1]).
 * Preserves head, flowing hair, face, shoulders, arms, jewelry, and lower bouquet
 * while melting busy upper/side background wallpaper cleanly into pure #000000 black.
 */
export function computePortraitMask(u: number, v: number): number {
  // Upper head & flowing hair oval
  const headDx = (u - 0.515) / 0.235;
  const headDy = (v - 0.275) / 0.265;
  const headDist = Math.hypot(headDx, headDy);

  // Lower torso, arms, cuff, bracelet & bouquet dome (asymmetric left for bouquet, tighter right to drop sofa/pillow)
  const torsoRx = u < 0.48 ? 0.43 : 0.345;
  const torsoDx = (u - 0.48) / torsoRx;
  const torsoDy = (v - 0.785) / 0.365;
  const torsoDist = Math.hypot(torsoDx, torsoDy);

  // Smooth minimum (soft union) of head oval and torso/arms dome
  const k = 0.22;
  const h = Math.max(k - Math.abs(headDist - torsoDist), 0) / k;
  const unionDist = Math.min(headDist, torsoDist) - h * h * k * 0.25;

  // Soft feather from 1.0 inside core silhouette to 0.0 in outer background
  let mask = 1 - smoothstep(0.76, 1.04, unionDist);

  // Gentle circular outer edge cleanup so outer photo vignette never leaks in
  const edgeDist = Math.hypot(u - 0.5, v - 0.5);
  mask *= 1 - smoothstep(0.455, 0.5, edgeDist);

  return Math.max(0, Math.min(1, mask));
}

/**
 * Computes full-bleed cinematic grid geometry.
 * In 'portrait' mode, the subject rises boldly from the bottom edge of the viewport
 * almost to the top, matching a dramatic gallery/terminal full-screen presentation.
 */
export function computeStageLayout(
  viewportW: number,
  viewportH: number,
  sourceAspect: number,
  cols: number,
  framing: FramingMode,
): StageLayout {
  const safeCols = Math.max(48, Math.min(200, Math.round(cols)));

  if (framing === 'portrait') {
    const topMargin = viewportW < 640 ? 24 : 26;
    const bottomMargin = 0; // Bleeds cleanly to bottom edge like cinematic portrait showcase
    const sidePadding = viewportW < 640 ? 8 : 24;

    const availW = Math.max(180, viewportW - sidePadding * 2);
    const availH = Math.max(220, viewportH - topMargin - bottomMargin);

    let renderW: number;
    let renderH: number;
    if (availW / availH > sourceAspect) {
      renderH = availH;
      renderW = renderH * sourceAspect;
    } else {
      renderW = availW;
      renderH = renderW / sourceAspect;
    }

    const cellW = renderW / safeCols;
    // Crisp, slightly bolder monospace cell aspect so individual glyphs are unmistakably readable
    const cellH = cellW * 1.18;
    const rows = Math.max(1, Math.floor(renderH / cellH));

    const actualW = safeCols * cellW;
    const actualH = rows * cellH;
    const offsetX = (viewportW - actualW) / 2;
    // Anchor near bottom on desktop for dramatic portrait presence; center vertically on tall mobile screens
    const offsetY =
      viewportH > viewportW * 1.2
        ? (viewportH - actualH) / 2
        : Math.max(topMargin, viewportH - actualH + 2);
    const fontSize = Math.max(6.5, cellH * 1.08);

    return {
      cols: safeCols,
      rows,
      renderW: actualW,
      renderH: actualH,
      cellW,
      cellH,
      offsetX,
      offsetY,
      fontSize,
    };
  }

  // Centered framing for 'circle' and 'full' modes
  const padX = viewportW < 640 ? 16 : 44;
  const padY = viewportW < 640 ? 32 : 36;
  const availW = Math.max(180, viewportW - padX * 2);
  const availH = Math.max(180, viewportH - padY * 2);

  let renderW: number;
  let renderH: number;
  if (availW / availH > sourceAspect) {
    renderH = availH;
    renderW = renderH * sourceAspect;
  } else {
    renderW = availW;
    renderH = renderW / sourceAspect;
  }

  const cellW = renderW / safeCols;
  const cellH = cellW * 1.15;
  const rows = Math.max(1, Math.floor(renderH / cellH));
  const actualW = safeCols * cellW;
  const actualH = rows * cellH;
  const offsetX = (viewportW - actualW) / 2;
  const offsetY = (viewportH - actualH) / 2;
  const fontSize = Math.max(6, cellH * 1.06);

  return {
    cols: safeCols,
    rows,
    renderW: actualW,
    renderH: actualH,
    cellW,
    cellH,
    offsetX,
    offsetY,
    fontSize,
  };
}

/**
 * High-contrast chiaroscuro monochrome transfer curve.
 * Pushes skin highlights, jewelry, hair sheen, and rose petals toward bright crisp white
 * while keeping deep shadows and dark contours pure ink-black.
 */
export function applyTonalCurve(
  r: number,
  g: number,
  b: number,
  contrast: number,
): number {
  const rawLum = (0.299 * r + 0.587 * g + 0.114 * b) / 255;
  // Brighter highlight lift so facial planes, hair strands, and jewelry glow clearly
  const lifted = Math.pow(Math.max(0, Math.min(1, rawLum)), 0.78);
  // Strong chiaroscuro pivot around 0.42
  const contrasted = Math.max(0, Math.min(1, (lifted - 0.42) * contrast + 0.48));
  const sCurve = contrasted * contrasted * (3 - 2 * contrasted);
  const blended = contrasted * 0.55 + sCurve * 0.45;
  return Math.max(0, Math.min(1, blended));
}

export function luminanceToCharIndex(lum: number): number {
  const clamped = Math.max(0, Math.min(1, lum));
  return Math.min(ASCII_RAMP.length - 1, Math.floor(clamped * ASCII_RAMP.length));
}

export function luminanceToChar(lum: number): string {
  return ASCII_RAMP[luminanceToCharIndex(lum)];
}

export function createSeededRandom(seed: number): () => number {
  let a = seed >>> 0;
  return () => {
    a = (a + 0x6d2b79f5) >>> 0;
    let t = Math.imul(a ^ (a >>> 15), 1 | a);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

export interface BuildParticlesOptions {
  contrast: number;
  framing: FramingMode;
  seed?: number;
}

/**
 * Samples RGBA image buffer into high-contrast ASCII particles with top-down radial
 * bloom reveal timing (crown/head materializing first, then cascading smoothly downward).
 */
export function buildParticlesFromPixels(
  rgba: Uint8ClampedArray,
  layout: StageLayout,
  options: BuildParticlesOptions,
): AsciiParticle[] {
  const { cols, rows, cellW, cellH, offsetX, offsetY } = layout;
  const { contrast, framing, seed = 4895 } = options;
  const rand = createSeededRandom(seed);
  const particles: AsciiParticle[] = [];

  const cx = (cols - 1) / 2;
  const cy = (rows - 1) / 2;
  const aspectY = cellH / cellW;
  const circleRadius = Math.min(cols, rows * aspectY) * 0.492;

  for (let r = 0; r < rows; r++) {
    const v = rows > 1 ? r / (rows - 1) : 0.5;
    for (let c = 0; c < cols; c++) {
      const u = cols > 1 ? c / (cols - 1) : 0.5;

      let maskWeight = 1;
      if (framing === 'circle') {
        const dx = c - cx;
        const dy = (r - cy) * aspectY;
        if (Math.hypot(dx, dy) > circleRadius) continue;
      } else if (framing === 'portrait') {
        maskWeight = computePortraitMask(u, v);
        if (maskWeight <= 0.02) continue;
      }

      const idx = (r * cols + c) * 4;
      const alphaByte = rgba[idx + 3];
      if (alphaByte < 20) continue;

      const rawTonal = applyTonalCurve(rgba[idx], rgba[idx + 1], rgba[idx + 2], contrast);
      const lum = rawTonal * maskWeight;

      if (lum < 0.065) continue;

      const charIndex = luminanceToCharIndex(lum);
      if (charIndex === 0) continue;

      const tx = offsetX + c * cellW;
      const ty = offsetY + r * cellH;
      const scatter = Math.max(18, Math.min(48, layout.renderW * 0.065));

      // Top-down dome bloom reveal: crown/face appears first and cascades smoothly downward
      const radialFromCrown = Math.hypot((u - 0.5) * 0.72, v * 1.15);
      const jitter = (rand() - 0.5) * 90;
      const delay = Math.max(0, radialFromCrown * 1150 + jitter);

      particles.push({
        x: tx + (rand() - 0.5) * scatter,
        y: ty - rand() * scatter * 0.65,
        tx,
        ty,
        vx: 0,
        vy: 0,
        char: ASCII_RAMP[charIndex],
        charIndex,
        lum,
        delay,
        phase: rand() * Math.PI * 2,
        shimmerSpeed: 0.0022 + rand() * 0.0024,
      });
    }
  }

  return particles;
}

/**
 * Advances one ASCII particle: top-down bloom entrance, spring-back cursor ripple,
 * continuous living glyph mutation along neighboring ramp characters, and crisp highlight brightness.
 */
export function stepParticle(
  p: AsciiParticle,
  index: number,
  now: number,
  elapsed: number,
  pointer: PointerState,
  rippleRadius: number,
  reducedMotion: boolean,
): ParticleFrameOutput {
  if (reducedMotion) {
    p.x = p.tx;
    p.y = p.ty;
    p.vx = 0;
    p.vy = 0;
    return {
      visible: true,
      x: p.tx,
      y: p.ty,
      glyph: p.char,
      alpha: Math.min(1, 0.25 + p.lum * 0.75),
      isHighlight: p.lum > 0.78,
    };
  }

  if (elapsed < p.delay) {
    return {
      visible: false,
      x: p.x,
      y: p.y,
      glyph: p.char,
      alpha: 0,
      isHighlight: false,
    };
  }

  const age = Math.min(1, (elapsed - p.delay) / 420);

  // Subtle organic breathing drift once settled
  const breathX = age >= 1 ? Math.sin(now * 0.0013 + p.phase) * 0.42 : 0;
  const breathY = age >= 1 ? Math.cos(now * 0.0016 + p.phase * 1.2) * 0.35 : 0;
  const homeX = p.tx + breathX;
  const homeY = p.ty + breathY;

  // Interactive cursor repulsion ripple
  let disturbed = 0;
  if (pointer.active) {
    const dx = p.x - pointer.x;
    const dy = p.y - pointer.y;
    const distSq = dx * dx + dy * dy;
    const rSq = rippleRadius * rippleRadius;

    if (distSq < rSq && distSq > 0.04) {
      const dist = Math.sqrt(distSq);
      const proximity = 1 - dist / rippleRadius;
      const force = proximity * proximity * 7.8;
      p.vx += (dx / dist) * force;
      p.vy += (dy / dist) * force;
      disturbed = proximity;
    }
  }

  // Spring back cleanly to home coordinate
  p.vx += (homeX - p.x) * 0.16;
  p.vy += (homeY - p.y) * 0.16;
  p.vx *= 0.76;
  p.vy *= 0.76;
  p.x += p.vx;
  p.y += p.vy;

  const displacement = Math.hypot(p.x - homeX, p.y - homeY);
  const kineticDisturb = Math.min(1, displacement / 13);
  const scrambleEnergy = Math.max(disturbed, kineticDisturb);

  // Living breathing brightness & organic ripple wave across the portrait
  const shimmerWave =
    0.84 +
    0.12 * Math.sin(now * p.shimmerSpeed + p.phase) +
    0.04 * Math.sin(now * 0.0035 - p.ty * 0.018 + p.tx * 0.009);

  // High-contrast luminance boost: bright highlights hit crisp 1.0 alpha
  const baseAlpha = Math.pow(p.lum, 0.85) * 0.94 + 0.14;
  const alpha = Math.max(0.08, Math.min(1, age * baseAlpha * shimmerWave));

  // Living character animation:
  // 1) Brief crisp scramble during bloom-in or cursor ripple
  // 2) Continuous organic 1-step neighbor glyph shimmer so the portrait visibly breathes alive
  let glyph = p.char;
  if (age < 0.65 || scrambleEnergy > 0.22) {
    const tick = Math.floor(now / 42);
    glyph = SCRAMBLE_CHARS[(index * 7 + tick) % SCRAMBLE_CHARS.length];
  } else {
    const pulse = Math.sin(now * p.shimmerSpeed * 1.45 + p.phase * 2.1 + p.ty * 0.02);
    if (pulse > 0.86 && p.charIndex < ASCII_RAMP.length - 1) {
      glyph = ASCII_RAMP[p.charIndex + 1];
    } else if (pulse < -0.86 && p.charIndex > 1) {
      glyph = ASCII_RAMP[p.charIndex - 1];
    }
  }

  return {
    visible: true,
    x: p.x,
    y: p.y,
    glyph,
    alpha,
    isHighlight: p.lum > 0.76 && age > 0.8,
  };
}
