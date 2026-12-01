import { useCallback, useEffect, useRef, useState } from 'react';
import { AsciiStage, type AsciiStageHandle } from './components/AsciiStage';
import { ControlHud } from './components/ControlHud';
import {
  DEFAULT_PORTRAIT_URL,
  type ColorModeId,
  type FramingMode,
} from './utils/asciiEngine';

export default function App() {
  const stageRef = useRef<AsciiStageHandle | null>(null);
  const objectUrlRef = useRef<string | null>(null);
  const savedTimerRef = useRef<number | null>(null);

  const [imageSrc, setImageSrc] = useState<string>(DEFAULT_PORTRAIT_URL);
  const [isCustomImage, setIsCustomImage] = useState<boolean>(false);
  const [density, setDensity] = useState<number>(104);
  const [contrast, setContrast] = useState<number>(150);
  const [framing, setFraming] = useState<FramingMode>('portrait');
  const [colorMode, setColorMode] = useState<ColorModeId>('white');
  const [replayToken, setReplayToken] = useState<number>(0);
  const [hudExpanded, setHudExpanded] = useState<boolean>(false);
  const [savedFeedback, setSavedFeedback] = useState<boolean>(false);
  const [isDraggingFile, setIsDraggingFile] = useState<boolean>(false);
  const [errorMessage, setErrorMessage] = useState<string | null>(null);

  useEffect(() => {
    return () => {
      if (objectUrlRef.current) {
        URL.revokeObjectURL(objectUrlRef.current);
      }
      if (savedTimerRef.current) {
        window.clearTimeout(savedTimerRef.current);
      }
    };
  }, []);

  const handleUploadFile = useCallback((file: File) => {
    if (!file.type.startsWith('image/')) {
      setErrorMessage('Please choose an image file (JPG, PNG, or WebP).');
      return;
    }

    setErrorMessage(null);
    if (objectUrlRef.current) {
      URL.revokeObjectURL(objectUrlRef.current);
    }

    const nextUrl = URL.createObjectURL(file);
    objectUrlRef.current = nextUrl;
    setImageSrc(nextUrl);
    setIsCustomImage(true);
  }, []);

  const handleResetPortrait = useCallback(() => {
    if (objectUrlRef.current) {
      URL.revokeObjectURL(objectUrlRef.current);
      objectUrlRef.current = null;
    }
    setErrorMessage(null);
    setImageSrc(DEFAULT_PORTRAIT_URL);
    setIsCustomImage(false);
    setFraming('portrait');
  }, []);

  const handleReplay = useCallback(() => {
    setReplayToken((n) => n + 1);
  }, []);

  const handleSavePng = useCallback(() => {
    const dataUrl = stageRef.current?.exportPng();
    if (!dataUrl) return;

    const link = document.createElement('a');
    link.download = `living-ascii-portrait-${colorMode}.png`;
    link.href = dataUrl;
    document.body.appendChild(link);
    link.click();
    document.body.removeChild(link);

    setSavedFeedback(true);
    if (savedTimerRef.current) {
      window.clearTimeout(savedTimerRef.current);
    }
    savedTimerRef.current = window.setTimeout(() => {
      setSavedFeedback(false);
    }, 1800);
  }, [colorMode]);

  const handleLoadError = useCallback((msg: string) => {
    setErrorMessage(msg);
  }, []);

  const handleLoadSuccess = useCallback(() => {
    setErrorMessage(null);
  }, []);

  useEffect(() => {
    let dragDepth = 0;

    const onDragEnter = (e: DragEvent) => {
      e.preventDefault();
      if (e.dataTransfer?.types.includes('Files')) {
        dragDepth += 1;
        setIsDraggingFile(true);
      }
    };

    const onDragOver = (e: DragEvent) => {
      e.preventDefault();
    };

    const onDragLeave = (e: DragEvent) => {
      e.preventDefault();
      dragDepth = Math.max(0, dragDepth - 1);
      if (dragDepth === 0) {
        setIsDraggingFile(false);
      }
    };

    const onDrop = (e: DragEvent) => {
      e.preventDefault();
      dragDepth = 0;
      setIsDraggingFile(false);
      const file = e.dataTransfer?.files?.[0];
      if (file) {
        handleUploadFile(file);
      }
    };

    window.addEventListener('dragenter', onDragEnter);
    window.addEventListener('dragover', onDragOver);
    window.addEventListener('dragleave', onDragLeave);
    window.addEventListener('drop', onDrop);

    return () => {
      window.removeEventListener('dragenter', onDragEnter);
      window.removeEventListener('dragover', onDragOver);
      window.removeEventListener('dragleave', onDragLeave);
      window.removeEventListener('drop', onDrop);
    };
  }, [handleUploadFile]);

  return (
    <main className="relative h-screen w-screen overflow-hidden bg-black text-neutral-200">
      <h1 className="sr-only">Living ASCII Portrait</h1>

      {/* Primary full-bleed pure black ASCII portrait stage */}
      <AsciiStage
        ref={stageRef}
        imageSrc={imageSrc}
        density={density}
        contrast={contrast}
        framing={framing}
        colorMode={colorMode}
        replayToken={replayToken}
        onLoadError={handleLoadError}
        onLoadSuccess={handleLoadSuccess}
      />

      {errorMessage && (
        <div
          role="alert"
          className="fixed left-1/2 top-6 z-30 flex -translate-x-1/2 items-center gap-3 rounded-xl border border-red-400/30 bg-neutral-950/95 px-4 py-2.5 text-xs text-red-200 shadow-lg backdrop-blur-md"
        >
          <span>{errorMessage}</span>
          <button
            type="button"
            onClick={handleResetPortrait}
            className="rounded-md border border-white/15 px-2.5 py-1 text-white transition-colors hover:bg-white/10"
          >
            Restore Portrait
          </button>
        </div>
      )}

      {isDraggingFile && (
        <div
          aria-live="polite"
          className="pointer-events-none fixed inset-4 z-30 flex items-center justify-center rounded-2xl border border-dashed border-white/35 bg-black/75 backdrop-blur-sm"
        >
          <p className="text-sm font-medium tracking-wide text-white">
            Drop photo to render as ASCII portrait
          </p>
        </div>
      )}

      <ControlHud
        expanded={hudExpanded}
        onToggleExpanded={() => setHudExpanded((prev) => !prev)}
        density={density}
        onDensityChange={setDensity}
        contrast={contrast}
        onContrastChange={setContrast}
        framing={framing}
        onFramingChange={setFraming}
        colorMode={colorMode}
        onColorModeChange={setColorMode}
        onReplay={handleReplay}
        onUploadFile={handleUploadFile}
        onSavePng={handleSavePng}
        savedFeedback={savedFeedback}
        isCustomImage={isCustomImage}
        onResetPortrait={handleResetPortrait}
      />
    </main>
  );
}
