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
  const scrollFrameRef = useRef<number | null>(null);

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
  const [scrollProgress, setScrollProgress] = useState(0);

  useEffect(() => {
    return () => {
      if (objectUrlRef.current) URL.revokeObjectURL(objectUrlRef.current);
      if (savedTimerRef.current) window.clearTimeout(savedTimerRef.current);
      if (scrollFrameRef.current) window.cancelAnimationFrame(scrollFrameRef.current);
    };
  }, []);

  const handleUploadFile = useCallback((file: File) => {
    if (!file.type.startsWith('image/')) {
      setErrorMessage('Please choose an image file (JPG, PNG, or WebP).');
      return;
    }

    setErrorMessage(null);
    if (objectUrlRef.current) URL.revokeObjectURL(objectUrlRef.current);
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

  const handleReplay = useCallback(() => setReplayToken((n) => n + 1), []);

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
    if (savedTimerRef.current) window.clearTimeout(savedTimerRef.current);
    savedTimerRef.current = window.setTimeout(() => setSavedFeedback(false), 1800);
  }, [colorMode]);

  const handleLoadError = useCallback((msg: string) => setErrorMessage(msg), []);
  const handleLoadSuccess = useCallback(() => setErrorMessage(null), []);

  useEffect(() => {
    const scroller = document.querySelector<HTMLElement>('[data-scroll-stage]');
    if (!scroller) return;

    const updateProgress = () => {
      if (scrollFrameRef.current !== null) return;
      scrollFrameRef.current = window.requestAnimationFrame(() => {
        const range = scroller.scrollHeight - scroller.clientHeight;
        setScrollProgress(range > 0 ? scroller.scrollTop / range : 0);
        scrollFrameRef.current = null;
      });
    };

    scroller.addEventListener('scroll', updateProgress, { passive: true });
    updateProgress();
    return () => scroller.removeEventListener('scroll', updateProgress);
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
    const onDragOver = (e: DragEvent) => e.preventDefault();
    const onDragLeave = (e: DragEvent) => {
      e.preventDefault();
      dragDepth = Math.max(0, dragDepth - 1);
      if (dragDepth === 0) setIsDraggingFile(false);
    };
    const onDrop = (e: DragEvent) => {
      e.preventDefault();
      dragDepth = 0;
      setIsDraggingFile(false);
      const file = e.dataTransfer?.files?.[0];
      if (file) handleUploadFile(file);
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

  const sceneScale = 1 - Math.min(scrollProgress, 1) * 0.19;
  const sceneRotate = Math.sin(scrollProgress * Math.PI) * 5;
  const storyOpacity = (start: number, end: number) => {
    const fade = 0.12;
    return Math.max(0, Math.min(1, (scrollProgress - start + fade) / fade, (end + fade - scrollProgress) / fade));
  };

  return (
    <main className="relative h-screen w-screen overflow-hidden bg-black text-neutral-200">
      <h1 className="sr-only">Living ASCII Portrait</h1>

      <div data-scroll-stage className="absolute inset-0 overflow-y-auto overscroll-contain">
        <div className="relative h-[320vh]">
          <div className="scrolly-viewport sticky top-0 h-screen w-full overflow-hidden">
            <div
              className="portrait-scene absolute inset-0"
              style={{
                transform: `perspective(1400px) rotateX(${sceneRotate}deg) rotateY(${-sceneRotate * 0.45}deg) scale(${sceneScale})`,
              }}
            >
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
            </div>

            <div className="scene-vignette pointer-events-none absolute inset-0" aria-hidden="true" />
            <header className="story-top pointer-events-none absolute inset-x-0 top-0 z-10 flex items-center justify-between px-6 py-6 sm:px-12 sm:py-9">
              <span className="text-[10px] font-medium uppercase tracking-[0.3em] text-white/55">Portrait / 001</span>
              <span className="hidden text-[10px] uppercase tracking-[0.25em] text-white/35 sm:block">An image, reimagined</span>
            </header>

            <div className="story-copy pointer-events-none absolute inset-x-0 top-[17%] z-10 mx-auto w-full max-w-5xl px-7 text-center sm:top-[18%] sm:px-12">
              <div className="story-panel" style={{ opacity: storyOpacity(0, 0.29), transform: `translateY(${(1 - storyOpacity(0, 0.29)) * 20}px)` }}>
                <p className="mb-4 text-[10px] uppercase tracking-[0.38em] text-white/55 sm:text-xs">A portrait, made of pixels</p>
                <h2 className="story-title">A face, rebuilt<br className="sm:hidden" /> from light.</h2>
                <p className="mx-auto mt-5 max-w-md text-xs leading-6 text-white/55 sm:text-sm">Every character finds its place. Scroll to step inside the image.</p>
              </div>
              <div className="story-panel absolute inset-x-7 top-0 sm:inset-x-12" style={{ opacity: storyOpacity(0.35, 0.64), transform: `translateY(${(1 - storyOpacity(0.35, 0.64)) * 20}px)` }}>
                <p className="mb-4 text-[10px] uppercase tracking-[0.38em] text-white/55 sm:text-xs">01 / The signal</p>
                <h2 className="story-title">Pixels become<br className="sm:hidden" /> presence.</h2>
                <p className="mx-auto mt-5 max-w-md text-xs leading-6 text-white/55 sm:text-sm">Light and shadow resolve into a living field of characters.</p>
              </div>
              <div className="story-panel absolute inset-x-7 top-0 sm:inset-x-12" style={{ opacity: storyOpacity(0.7, 1), transform: `translateY(${(1 - storyOpacity(0.7, 1)) * 20}px)` }}>
                <p className="mb-4 text-[10px] uppercase tracking-[0.38em] text-white/55 sm:text-xs">02 / Make it yours</p>
                <h2 className="story-title">Your image.<br className="sm:hidden" /> Another dimension.</h2>
                <p className="mx-auto mt-5 max-w-md text-xs leading-6 text-white/55 sm:text-sm">Upload a portrait, tune its texture, then save your own generative artwork.</p>
              </div>
            </div>

            <div className="pointer-events-none absolute bottom-24 left-6 z-10 flex items-center gap-3 text-[9px] uppercase tracking-[0.25em] text-white/40 sm:bottom-12 sm:left-12">
              <span className="scroll-line" aria-hidden="true"><span style={{ transform: `scaleY(${Math.max(0.08, scrollProgress)})` }} /></span>
              <span>{scrollProgress < 0.98 ? 'Scroll to explore' : 'End of experience'}</span>
            </div>
          </div>
        </div>
      </div>

      {errorMessage && (
        <div role="alert" className="fixed left-1/2 top-6 z-30 flex -translate-x-1/2 items-center gap-3 rounded-xl border border-red-400/30 bg-neutral-950/95 px-4 py-2.5 text-xs text-red-200 shadow-lg backdrop-blur">
          <span>{errorMessage}</span>
          <button type="button" onClick={handleResetPortrait} className="rounded-md border border-white/15 px-2.5 py-1 text-white transition-colors hover:bg-white/10">Restore Portrait</button>
        </div>
      )}

      {isDraggingFile && (
        <div aria-live="polite" className="pointer-events-none fixed inset-4 z-30 flex items-center justify-center rounded-2xl border border-dashed border-white/35 bg-black/75 backdrop-blur-sm">
          <p className="text-sm font-medium tracking-wide text-white">Drop photo to render as ASCII portrait</p>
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
