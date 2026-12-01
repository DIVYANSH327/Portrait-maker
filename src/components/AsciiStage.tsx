import {
  forwardRef,
  useEffect,
  useImperativeHandle,
  useRef,
  useState,
} from 'react';
import {
  buildParticlesFromPixels,
  COLOR_THEMES,
  computeCropRect,
  computeStageLayout,
  stepParticle,
  type AsciiParticle,
  type ColorModeId,
  type FramingMode,
  type PointerState,
  type StageLayout,
} from '../utils/asciiEngine';

export interface AsciiStageHandle {
  exportPng: () => string | null;
}

interface AsciiStageProps {
  imageSrc: string;
  density: number;
  contrast: number;
  framing: FramingMode;
  colorMode: ColorModeId;
  replayToken: number;
  onLoadError?: (message: string) => void;
  onLoadSuccess?: () => void;
}

const ALPHA_BUCKETS = 24;

function buildAlphaPalette(rgb: readonly [number, number, number]): string[] {
  const [r, g, b] = rgb;
  const styles: string[] = [];
  for (let i = 0; i <= ALPHA_BUCKETS; i++) {
    const a = (i / ALPHA_BUCKETS).toFixed(3);
    styles.push(`rgba(${r}, ${g}, ${b}, ${a})`);
  }
  return styles;
}

export const AsciiStage = forwardRef<AsciiStageHandle, AsciiStageProps>(
  function AsciiStage(
    {
      imageSrc,
      density,
      contrast,
      framing,
      colorMode,
      replayToken,
      onLoadError,
      onLoadSuccess,
    },
    ref,
  ) {
    const canvasRef = useRef<HTMLCanvasElement | null>(null);
    const offscreenRef = useRef<HTMLCanvasElement | null>(null);
    const imageRef = useRef<HTMLImageElement | null>(null);
    const particlesRef = useRef<AsciiParticle[]>([]);
    const layoutRef = useRef<StageLayout | null>(null);
    const startTimeRef = useRef<number>(performance.now());
    const pointerRef = useRef<PointerState>({
      x: -9999,
      y: -9999,
      active: false,
    });
    const colorModeRef = useRef<ColorModeId>(colorMode);
    const reducedMotionRef = useRef<boolean>(false);
    const viewportRef = useRef<{ w: number; h: number }>({
      w: typeof window !== 'undefined' ? window.innerWidth : 1440,
      h: typeof window !== 'undefined' ? window.innerHeight : 900,
    });

    const [stageStatus, setStageStatus] = useState<'loading' | 'ready' | 'error'>(
      'loading',
    );
    const [particleCount, setParticleCount] = useState<number>(0);

    useEffect(() => {
      colorModeRef.current = colorMode;
    }, [colorMode]);

    useEffect(() => {
      const media = window.matchMedia('(prefers-reduced-motion: reduce)');
      reducedMotionRef.current = media.matches;
      const onChange = (e: MediaQueryListEvent) => {
        reducedMotionRef.current = e.matches;
      };
      media.addEventListener('change', onChange);
      return () => media.removeEventListener('change', onChange);
    }, []);

    const rebuildGrid = useRef<
      (
        img: HTMLImageElement,
        cols: number,
        contrastPct: number,
        nextFraming: FramingMode,
        resetAnimation: boolean,
      ) => void
    >(() => {});

    rebuildGrid.current = (
      img: HTMLImageElement,
      cols: number,
      contrastPct: number,
      nextFraming: FramingMode,
      resetAnimation: boolean,
    ) => {
      if (!offscreenRef.current) {
        offscreenRef.current = document.createElement('canvas');
      }
      const offscreen = offscreenRef.current;
      const offCtx = offscreen.getContext('2d', { willReadFrequently: true });
      if (!offCtx) return;

      const { w, h } = viewportRef.current;
      const crop = computeCropRect(img.naturalWidth, img.naturalHeight, nextFraming);
      const sourceAspect = crop.sw / Math.max(1, crop.sh);
      const layout = computeStageLayout(w, h, sourceAspect, cols, nextFraming);

      offscreen.width = layout.cols;
      offscreen.height = layout.rows;
      offCtx.clearRect(0, 0, layout.cols, layout.rows);
      offCtx.imageSmoothingEnabled = true;
      offCtx.imageSmoothingQuality = 'high';
      offCtx.drawImage(
        img,
        crop.sx,
        crop.sy,
        crop.sw,
        crop.sh,
        0,
        0,
        layout.cols,
        layout.rows,
      );

      const { data } = offCtx.getImageData(0, 0, layout.cols, layout.rows);
      const nextParticles = buildParticlesFromPixels(data, layout, {
        contrast: contrastPct / 100,
        framing: nextFraming,
        seed: 4895 + Math.round(cols),
      });

      layoutRef.current = layout;
      particlesRef.current = nextParticles;
      setParticleCount(nextParticles.length);

      if (resetAnimation) {
        startTimeRef.current = performance.now();
      } else {
        startTimeRef.current = performance.now() - 2500;
        for (let i = 0; i < nextParticles.length; i++) {
          nextParticles[i].x = nextParticles[i].tx;
          nextParticles[i].y = nextParticles[i].ty;
        }
      }
    };

    const paramsRef = useRef({ density, contrast, framing });
    useEffect(() => {
      paramsRef.current = { density, contrast, framing };
    }, [density, contrast, framing]);

    useEffect(() => {
      let cancelled = false;
      setStageStatus('loading');

      const img = new Image();
      img.crossOrigin = 'anonymous';
      img.onload = () => {
        if (cancelled) return;
        imageRef.current = img;
        const { density: d, contrast: c, framing: f } = paramsRef.current;
        rebuildGrid.current(img, d, c, f, true);
        setStageStatus('ready');
        onLoadSuccess?.();
      };
      img.onerror = () => {
        if (cancelled) return;
        setStageStatus('error');
        onLoadError?.('Unable to decode that image file. Try a PNG, JPG, or WebP photo.');
      };
      img.src = imageSrc;

      return () => {
        cancelled = true;
      };
    }, [imageSrc, onLoadError, onLoadSuccess]);

    const prevStructuralRef = useRef({ density, contrast, framing });
    useEffect(() => {
      const prev = prevStructuralRef.current;
      const changed =
        prev.density !== density ||
        prev.contrast !== contrast ||
        prev.framing !== framing;
      prevStructuralRef.current = { density, contrast, framing };

      if (!changed || !imageRef.current) return;
      rebuildGrid.current(imageRef.current, density, contrast, framing, false);
    }, [density, contrast, framing]);

    const prevReplayRef = useRef(replayToken);
    useEffect(() => {
      if (prevReplayRef.current === replayToken) return;
      prevReplayRef.current = replayToken;
      if (!imageRef.current) return;
      const { density: d, contrast: c, framing: f } = paramsRef.current;
      rebuildGrid.current(imageRef.current, d, c, f, true);
    }, [replayToken]);

    useImperativeHandle(
      ref,
      () => ({
        exportPng: () => {
          const canvas = canvasRef.current;
          if (!canvas) return null;
          return canvas.toDataURL('image/png');
        },
      }),
      [],
    );

    useEffect(() => {
      const canvas = canvasRef.current;
      if (!canvas) return;
      const ctx = canvas.getContext('2d', { alpha: false });
      if (!ctx) return;

      const syncCanvasSize = () => {
        const w = window.innerWidth;
        const h = window.innerHeight;
        const dpr = Math.min(window.devicePixelRatio || 1, 2);
        viewportRef.current = { w, h };

        canvas.width = Math.round(w * dpr);
        canvas.height = Math.round(h * dpr);
        canvas.style.width = `${w}px`;
        canvas.style.height = `${h}px`;
        ctx.setTransform(dpr, 0, 0, dpr, 0, 0);

        if (imageRef.current) {
          const { density: d, contrast: c, framing: f } = paramsRef.current;
          rebuildGrid.current(imageRef.current, d, c, f, false);
        }
      };

      syncCanvasSize();
      window.addEventListener('resize', syncCanvasSize);

      const palettes: Record<ColorModeId, string[]> = {
        white: buildAlphaPalette(COLOR_THEMES.white.rgb),
        green: buildAlphaPalette(COLOR_THEMES.green.rgb),
        amber: buildAlphaPalette(COLOR_THEMES.amber.rgb),
      };

      let rafId = 0;

      const render = (now: number) => {
        const { w, h } = viewportRef.current;

        ctx.fillStyle = '#000000';
        ctx.fillRect(0, 0, w, h);

        const particles = particlesRef.current;
        const layout = layoutRef.current;

        if (particles.length > 0 && layout) {
          const elapsed = now - startTimeRef.current;
          const pointer = pointerRef.current;
          const reducedMotion = reducedMotionRef.current;
          const palette = palettes[colorModeRef.current];
          const rippleRadius = Math.max(72, Math.min(125, layout.renderW * 0.145));

          ctx.font = `700 ${layout.fontSize.toFixed(2)}px "JetBrains Mono", ui-monospace, SFMono-Regular, Menlo, Monaco, Consolas, monospace`;
          ctx.textBaseline = 'top';

          let lastBucket = -1;

          for (let i = 0; i < particles.length; i++) {
            const out = stepParticle(
              particles[i],
              i,
              now,
              elapsed,
              pointer,
              rippleRadius,
              reducedMotion,
            );

            if (!out.visible) continue;

            const bucket = Math.max(
              1,
              Math.min(ALPHA_BUCKETS, Math.round(out.alpha * ALPHA_BUCKETS)),
            );
            if (bucket !== lastBucket) {
              ctx.fillStyle = palette[bucket];
              lastBucket = bucket;
            }
            ctx.fillText(out.glyph, out.x, out.y);
          }
        }

        rafId = requestAnimationFrame(render);
      };

      rafId = requestAnimationFrame(render);

      return () => {
        cancelAnimationFrame(rafId);
        window.removeEventListener('resize', syncCanvasSize);
      };
    }, []);

    return (
      <canvas
        ref={canvasRef}
        data-testid="ascii-canvas"
        data-state={stageStatus}
        data-particle-count={particleCount}
        data-color-mode={colorMode}
        data-framing={framing}
        aria-label="Interactive monochrome ASCII portrait canvas"
        className="block h-full w-full cursor-crosshair touch-none select-none bg-black"
        onPointerMove={(e) => {
          pointerRef.current.x = e.clientX;
          pointerRef.current.y = e.clientY;
          pointerRef.current.active = true;
        }}
        onPointerDown={(e) => {
          pointerRef.current.x = e.clientX;
          pointerRef.current.y = e.clientY;
          pointerRef.current.active = true;
        }}
        onPointerUp={(e) => {
          if (e.pointerType !== 'mouse') {
            pointerRef.current.active = false;
          }
        }}
        onPointerLeave={() => {
          pointerRef.current.active = false;
        }}
        onPointerCancel={() => {
          pointerRef.current.active = false;
        }}
      />
    );
  },
);
