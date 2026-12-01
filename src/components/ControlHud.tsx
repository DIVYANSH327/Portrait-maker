import { useRef, type CSSProperties } from 'react';
import {
  Check,
  ChevronDown,
  Download,
  RotateCcw,
  SlidersHorizontal,
  Undo2,
  Upload,
} from 'lucide-react';
import {
  COLOR_THEMES,
  COLOR_THEME_LIST,
  type ColorModeId,
  type FramingMode,
} from '../utils/asciiEngine';

interface ControlHudProps {
  expanded: boolean;
  onToggleExpanded: () => void;
  density: number;
  onDensityChange: (value: number) => void;
  contrast: number;
  onContrastChange: (value: number) => void;
  framing: FramingMode;
  onFramingChange: (mode: FramingMode) => void;
  colorMode: ColorModeId;
  onColorModeChange: (mode: ColorModeId) => void;
  onReplay: () => void;
  onUploadFile: (file: File) => void;
  onSavePng: () => void;
  savedFeedback: boolean;
  isCustomImage: boolean;
  onResetPortrait: () => void;
}

const FRAMING_OPTIONS: readonly { id: FramingMode; label: string; ariaLabel: string }[] = [
  { id: 'portrait', label: 'Portrait', ariaLabel: 'Portrait spotlight framing' },
  { id: 'circle', label: 'Circle', ariaLabel: 'Circle crop framing' },
  { id: 'full', label: 'Full', ariaLabel: 'Full frame' },
];

export function ControlHud({
  expanded,
  onToggleExpanded,
  density,
  onDensityChange,
  contrast,
  onContrastChange,
  framing,
  onFramingChange,
  colorMode,
  onColorModeChange,
  onReplay,
  onUploadFile,
  onSavePng,
  savedFeedback,
  isCustomImage,
  onResetPortrait,
}: ControlHudProps) {
  const fileInputRef = useRef<HTMLInputElement | null>(null);
  const activeTheme = COLOR_THEMES[colorMode];
  const accentStyle = {
    '--range-accent': activeTheme.accentHex,
  } as CSSProperties;

  return (
    <aside
      aria-label="Portrait controls"
      className={`pointer-events-none fixed z-20 flex ${
        expanded
          ? 'inset-x-0 bottom-3 justify-center px-3 sm:bottom-5 sm:px-5'
          : 'bottom-4 right-4 sm:bottom-5 sm:right-5'
      }`}
      style={accentStyle}
    >
      <input
        ref={fileInputRef}
        type="file"
        accept="image/*"
        aria-label="Choose portrait image file"
        className="sr-only"
        onChange={(e) => {
          const file = e.target.files?.[0];
          if (file) {
            onUploadFile(file);
          }
          e.target.value = '';
        }}
      />

      {!expanded ? (
        <button
          type="button"
          onClick={onToggleExpanded}
          aria-expanded={false}
          aria-label="Show controls"
          className="pointer-events-auto inline-flex min-h-9 items-center gap-1.5 rounded-lg border border-white/10 bg-black/75 px-3 py-1.5 text-[11px] font-medium text-neutral-400 opacity-45 backdrop-blur-md transition-all duration-150 hover:border-white/25 hover:bg-neutral-950/90 hover:text-white hover:opacity-100 focus-visible:opacity-100 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-white whitespace-nowrap shrink-0"
        >
          <SlidersHorizontal className="h-3.5 w-3.5" aria-hidden="true" />
          <span>Controls</span>
        </button>
      ) : (
        <div
          data-testid="control-hud-panel"
          className="pointer-events-auto flex w-full max-w-[calc(100vw-24px)] flex-wrap items-center justify-center gap-x-2 gap-y-1.5 rounded-2xl border border-white/14 bg-neutral-950/92 px-2.5 py-2 text-xs text-neutral-300 shadow-2xl backdrop-blur-md xl:w-auto xl:max-w-[calc(100vw-32px)] xl:flex-nowrap xl:gap-x-3 xl:px-3.5 xl:py-2"
        >
          {/* Primary file & playback actions */}
          <div className="flex items-center gap-1.5 shrink-0">
            <button
              type="button"
              onClick={() => fileInputRef.current?.click()}
              className="inline-flex min-h-8 items-center gap-1.5 rounded-lg border border-white/16 bg-white/8 px-2.5 py-1 text-xs font-medium text-white transition-colors duration-150 hover:border-white/30 hover:bg-white/16 active:scale-[0.98] focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-white whitespace-nowrap shrink-0 xl:min-h-9 xl:px-3"
            >
              <Upload className="h-3.5 w-3.5" aria-hidden="true" />
              <span>Upload Photo</span>
            </button>

            {isCustomImage && (
              <button
                type="button"
                onClick={onResetPortrait}
                aria-label="Restore original portrait"
                title="Restore original portrait"
                className="inline-flex min-h-8 items-center gap-1 rounded-lg border border-white/12 bg-transparent px-2 py-1 text-xs font-medium text-neutral-300 transition-colors duration-150 hover:border-white/25 hover:bg-white/8 hover:text-white focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-white whitespace-nowrap shrink-0 xl:min-h-9 xl:px-2.5"
              >
                <Undo2 className="h-3.5 w-3.5" aria-hidden="true" />
                <span className="hidden xl:inline">Original</span>
              </button>
            )}

            <button
              type="button"
              onClick={onReplay}
              className="inline-flex min-h-8 items-center gap-1.5 rounded-lg border border-white/12 bg-transparent px-2.5 py-1 text-xs font-medium text-neutral-200 transition-colors duration-150 hover:border-white/25 hover:bg-white/10 hover:text-white active:scale-[0.98] focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-white whitespace-nowrap shrink-0 xl:min-h-9"
            >
              <RotateCcw className="h-3.5 w-3.5" aria-hidden="true" />
              <span>Replay</span>
            </button>

            <button
              type="button"
              onClick={onSavePng}
              className="inline-flex min-h-8 items-center gap-1.5 rounded-lg border border-white/16 bg-white/10 px-2.5 py-1 text-xs font-medium text-white transition-colors duration-150 hover:border-white/32 hover:bg-white/20 active:scale-[0.98] focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-white whitespace-nowrap shrink-0 xl:hidden"
            >
              {savedFeedback ? (
                <>
                  <Check className="h-3.5 w-3.5" aria-hidden="true" />
                  <span>Saved</span>
                </>
              ) : (
                <>
                  <Download className="h-3.5 w-3.5" aria-hidden="true" />
                  <span>Save</span>
                </>
              )}
            </button>

            <button
              type="button"
              onClick={onToggleExpanded}
              aria-expanded={true}
              aria-label="Hide controls"
              title="Hide controls"
              className="inline-flex min-h-8 min-w-8 items-center justify-center rounded-lg border border-white/10 bg-transparent text-neutral-400 transition-colors duration-150 hover:border-white/25 hover:bg-white/8 hover:text-white focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-white shrink-0 xl:hidden"
            >
              <ChevronDown className="h-4 w-4" aria-hidden="true" />
            </button>
          </div>

          <span
            aria-hidden="true"
            className="hidden h-5 w-px bg-white/12 xl:inline-block shrink-0"
          />

          {/* Sliders */}
          <div className="flex items-center gap-2.5 shrink-0 xl:gap-3">
            <label
              htmlFor="ascii-density"
              className="flex items-center gap-1.5 text-neutral-400 select-none whitespace-nowrap xl:gap-2"
            >
              <span>Density</span>
              <input
                id="ascii-density"
                type="range"
                min={64}
                max={180}
                step={2}
                value={density}
                onChange={(e) => onDensityChange(Number(e.target.value))}
                className="ascii-range w-14 sm:w-20"
              />
              <span className="w-6 text-right text-[11px] text-neutral-200 tabular-nums xl:w-7">
                {density}
              </span>
            </label>

            <label
              htmlFor="ascii-contrast"
              className="flex items-center gap-1.5 text-neutral-400 select-none whitespace-nowrap xl:gap-2"
            >
              <span>Contrast</span>
              <input
                id="ascii-contrast"
                type="range"
                min={80}
                max={210}
                step={5}
                value={contrast}
                onChange={(e) => onContrastChange(Number(e.target.value))}
                className="ascii-range w-14 sm:w-20"
              />
              <span className="w-8 text-right text-[11px] text-neutral-200 tabular-nums xl:w-9">
                {contrast}%
              </span>
            </label>
          </div>

          <span
            aria-hidden="true"
            className="hidden h-5 w-px bg-white/12 xl:inline-block shrink-0"
          />

          {/* Framing + Color Mode */}
          <div className="flex flex-wrap items-center justify-center gap-2 shrink-0">
            <div
              role="group"
              aria-label="Framing"
              className="flex items-center rounded-lg border border-white/12 bg-black/60 p-0.5 shrink-0"
            >
              {FRAMING_OPTIONS.map((option) => {
                const isActive = option.id === framing;
                return (
                  <button
                    key={option.id}
                    type="button"
                    aria-label={option.ariaLabel}
                    aria-pressed={isActive}
                    onClick={() => onFramingChange(option.id)}
                    className={`inline-flex min-h-7 items-center rounded-md px-2 py-1 text-xs font-medium transition-colors duration-150 focus-visible:outline-2 focus-visible:outline-offset-1 focus-visible:outline-white whitespace-nowrap shrink-0 xl:min-h-8 xl:px-2.5 ${
                      isActive
                        ? 'bg-white/16 text-white'
                        : 'text-neutral-400 hover:text-neutral-200'
                    }`}
                  >
                    {option.label}
                  </button>
                );
              })}
            </div>

            <div
              role="group"
              aria-label="Color Mode"
              className="flex items-center rounded-lg border border-white/12 bg-black/60 p-0.5 shrink-0"
            >
              {COLOR_THEME_LIST.map((theme) => {
                const isActive = theme.id === colorMode;
                return (
                  <button
                    key={theme.id}
                    type="button"
                    aria-label={theme.label}
                    aria-pressed={isActive}
                    onClick={() => onColorModeChange(theme.id)}
                    className={`inline-flex min-h-7 items-center gap-1.5 rounded-md px-2 py-1 text-xs font-medium transition-colors duration-150 focus-visible:outline-2 focus-visible:outline-offset-1 focus-visible:outline-white whitespace-nowrap shrink-0 xl:min-h-8 xl:px-2.5 ${
                      isActive
                        ? 'bg-white/16 text-white'
                        : 'text-neutral-400 hover:text-neutral-200'
                    }`}
                  >
                    <span
                      aria-hidden="true"
                      className="h-2 w-2 rounded-full shrink-0"
                      style={{
                        backgroundColor: theme.accentHex,
                        opacity: isActive ? 1 : 0.45,
                      }}
                    />
                    <span>{theme.shortLabel}</span>
                  </button>
                );
              })}
            </div>
          </div>

          <span
            aria-hidden="true"
            className="hidden h-5 w-px bg-white/12 xl:inline-block shrink-0"
          />

          {/* Desktop Export & Collapse */}
          <div className="hidden items-center gap-1.5 shrink-0 xl:flex">
            <button
              type="button"
              onClick={onSavePng}
              className="inline-flex min-h-9 items-center gap-1.5 rounded-lg border border-white/16 bg-white/10 px-3 py-1.5 text-xs font-medium text-white transition-colors duration-150 hover:border-white/32 hover:bg-white/20 active:scale-[0.98] focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-white whitespace-nowrap shrink-0"
            >
              {savedFeedback ? (
                <>
                  <Check className="h-3.5 w-3.5" aria-hidden="true" />
                  <span>Saved</span>
                </>
              ) : (
                <>
                  <Download className="h-3.5 w-3.5" aria-hidden="true" />
                  <span>Save PNG</span>
                </>
              )}
            </button>

            <button
              type="button"
              onClick={onToggleExpanded}
              aria-expanded={true}
              aria-label="Hide controls"
              title="Hide controls"
              className="inline-flex min-h-9 min-w-9 items-center justify-center rounded-lg border border-white/10 bg-transparent text-neutral-400 transition-colors duration-150 hover:border-white/25 hover:bg-white/8 hover:text-white focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-white shrink-0"
            >
              <ChevronDown className="h-4 w-4" aria-hidden="true" />
            </button>
          </div>
        </div>
      )}
    </aside>
  );
}
