import {
  Captions,
  Download,
  Maximize2,
  Minimize2,
  Pause,
  Play,
  RotateCcw,
  Square,
  Volume2,
  VolumeX,
} from 'lucide-react';
import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { LOGICAL_HEIGHT, LOGICAL_WIDTH, renderReelFrame } from './reelRenderers';
import type { CinemaReel } from './reels';
import { getActiveCaption, getActiveChapter } from './reels';

interface VideoPlayerCanvasProps {
  reel: CinemaReel;
  calmMotion: boolean;
  onStartWatching?: () => void;
}

const SPEED_OPTIONS = [0.75, 1, 1.5] as const;

function formatClock(sec: number): string {
  const clamped = Math.max(0, Math.floor(sec));
  const mins = Math.floor(clamped / 60);
  const rem = clamped % 60;
  return `${mins}:${rem.toString().padStart(2, '0')}`;
}

function pickSupportedMimeType(): string | undefined {
  if (typeof MediaRecorder === 'undefined') return undefined;
  const candidates = [
    'video/webm;codecs=vp9',
    'video/webm;codecs=vp8',
    'video/webm',
  ];
  return candidates.find((type) => MediaRecorder.isTypeSupported(type));
}

export function VideoPlayerCanvas({
  reel,
  calmMotion,
  onStartWatching,
}: VideoPlayerCanvasProps) {
  const containerRef = useRef<HTMLDivElement | null>(null);
  const canvasRef = useRef<HTMLCanvasElement | null>(null);
  const recorderRef = useRef<MediaRecorder | null>(null);
  const recordedChunksRef = useRef<Blob[]>([]);
  const streamRef = useRef<MediaStream | null>(null);

  const [isPlaying, setIsPlaying] = useState(false);
  const [currentTime, setCurrentTime] = useState(0);
  const [playbackSpeed, setPlaybackSpeed] = useState<number>(1);
  const [captionsEnabled, setCaptionsEnabled] = useState(true);
  const [narrationEnabled, setNarrationEnabled] = useState(false);
  const [isFullscreen, setIsFullscreen] = useState(false);

  const [isRecording, setIsRecording] = useState(false);
  const [recordingSeconds, setRecordingSeconds] = useState(0);
  const [recorderMessage, setRecorderMessage] = useState<string | null>(null);

  // Refs synced for rAF loop without re-subscribing animation loop
  const isPlayingRef = useRef(isPlaying);
  const timeRef = useRef(currentTime);
  const speedRef = useRef(playbackSpeed);
  const captionsRef = useRef(captionsEnabled);
  const lastSpokenCaptionRef = useRef<string | null>(null);

  isPlayingRef.current = isPlaying;
  speedRef.current = playbackSpeed;
  captionsRef.current = captionsEnabled;

  const speechSupported =
    typeof window !== 'undefined' &&
    'speechSynthesis' in window &&
    typeof SpeechSynthesisUtterance !== 'undefined';

  const recordingSupported = useMemo(() => {
    return typeof window !== 'undefined' && typeof MediaRecorder !== 'undefined';
  }, []);

  const stopSpeech = useCallback(() => {
    if (speechSupported) {
      window.speechSynthesis.cancel();
    }
    lastSpokenCaptionRef.current = null;
  }, [speechSupported]);

  const stopRecording = useCallback(() => {
    const rec = recorderRef.current;
    if (rec && rec.state !== 'inactive') {
      rec.stop();
    }
    if (streamRef.current) {
      streamRef.current.getTracks().forEach((track) => track.stop());
      streamRef.current = null;
    }
    setIsRecording(false);
  }, []);

  // Reset playback state cleanly when reel changes
  useEffect(() => {
    stopRecording();
    stopSpeech();
    timeRef.current = 0;
    setCurrentTime(0);
    setIsPlaying(false);
    setRecorderMessage(null);
  }, [reel.id, stopRecording, stopSpeech]);

  // Cleanup speech & recording on unmount
  useEffect(() => {
    return () => {
      stopRecording();
      stopSpeech();
    };
  }, [stopRecording, stopSpeech]);

  // ResizeObserver for sharp DPR canvas matching 16:9 container
  useEffect(() => {
    const canvas = canvasRef.current;
    if (!canvas) return;

    const updateCanvasSize = () => {
      const rect = canvas.getBoundingClientRect();
      const dpr = Math.min(window.devicePixelRatio || 1, 2);
      const targetW = Math.min(
        1920,
        Math.max(LOGICAL_WIDTH, Math.round(rect.width * dpr)),
      );
      const targetH = Math.round((targetW * LOGICAL_HEIGHT) / LOGICAL_WIDTH);
      if (canvas.width !== targetW || canvas.height !== targetH) {
        canvas.width = targetW;
        canvas.height = targetH;
      }
    };

    updateCanvasSize();
    const observer = new ResizeObserver(updateCanvasSize);
    observer.observe(canvas);
    return () => observer.disconnect();
  }, []);

  // Speak captions via Web Speech API when narrationEnabled & playing
  useEffect(() => {
    if (!narrationEnabled || !isPlaying || !speechSupported) {
      if (!narrationEnabled || !isPlaying) stopSpeech();
      return;
    }

    const activeCap = getActiveCaption(reel, currentTime);
    if (!activeCap) return;
    if (lastSpokenCaptionRef.current === activeCap.text) return;

    lastSpokenCaptionRef.current = activeCap.text;
    window.speechSynthesis.cancel();
    const utterance = new SpeechSynthesisUtterance(activeCap.text);
    utterance.rate = playbackSpeed;
    utterance.pitch = 1;
    window.speechSynthesis.speak(utterance);
  }, [
    narrationEnabled,
    isPlaying,
    currentTime,
    reel,
    playbackSpeed,
    speechSupported,
    stopSpeech,
  ]);

  // Recording elapsed timer
  useEffect(() => {
    if (!isRecording) {
      setRecordingSeconds(0);
      return;
    }
    const timer = window.setInterval(() => {
      setRecordingSeconds((s) => s + 1);
    }, 1000);
    return () => window.clearInterval(timer);
  }, [isRecording]);

  // Listen to fullscreen changes
  useEffect(() => {
    const handleFsChange = () => {
      setIsFullscreen(Boolean(document.fullscreenElement));
    };
    document.addEventListener('fullscreenchange', handleFsChange);
    return () => document.removeEventListener('fullscreenchange', handleFsChange);
  }, []);

  // Main 60fps canvas animation loop
  useEffect(() => {
    const canvas = canvasRef.current;
    if (!canvas) return;
    const ctx = canvas.getContext('2d');
    if (!ctx) return;

    let rafId = 0;
    let lastTimestamp = performance.now();
    let lastUiSync = 0;

    const tick = (now: number) => {
      const dt = Math.min(0.1, (now - lastTimestamp) / 1000);
      lastTimestamp = now;

      if (isPlayingRef.current) {
        const nextTime = timeRef.current + dt * speedRef.current;
        if (nextTime >= reel.durationSec) {
          timeRef.current = reel.durationSec;
          setCurrentTime(reel.durationSec);
          setIsPlaying(false);
          isPlayingRef.current = false;
          if (recorderRef.current && recorderRef.current.state !== 'inactive') {
            stopRecording();
          }
        } else {
          timeRef.current = nextTime;
          if (now - lastUiSync > 50) {
            setCurrentTime(nextTime);
            lastUiSync = now;
          }
        }
      }

      renderReelFrame(
        ctx,
        reel,
        timeRef.current,
        captionsRef.current,
        canvas.width,
        canvas.height,
      );

      rafId = window.requestAnimationFrame(tick);
    };

    rafId = window.requestAnimationFrame(tick);
    return () => window.cancelAnimationFrame(rafId);
  }, [reel, stopRecording]);

  const handlePlayPause = () => {
    if (isPlaying) {
      setIsPlaying(false);
      stopSpeech();
      return;
    }
    if (timeRef.current >= reel.durationSec - 0.15) {
      timeRef.current = 0;
      setCurrentTime(0);
    }
    onStartWatching?.();
    setIsPlaying(true);
  };

  const handleRestart = () => {
    stopSpeech();
    timeRef.current = 0;
    setCurrentTime(0);
    onStartWatching?.();
    setIsPlaying(true);
  };

  const handleSeek = (newTime: number) => {
    const clamped = Math.max(0, Math.min(reel.durationSec, newTime));
    stopSpeech();
    timeRef.current = clamped;
    setCurrentTime(clamped);
  };

  const handleToggleFullscreen = async () => {
    const el = containerRef.current;
    if (!el) return;
    try {
      if (document.fullscreenElement) {
        await document.exitFullscreen();
      } else if (el.requestFullscreen) {
        await el.requestFullscreen();
      }
    } catch {
      // Ignore fullscreen denial in embedded/sandboxed frames
    }
  };

  const handleRecordWebm = () => {
    if (isRecording) {
      stopRecording();
      return;
    }

    const canvas = canvasRef.current;
    if (
      !canvas ||
      !recordingSupported ||
      typeof canvas.captureStream !== 'function'
    ) {
      setRecorderMessage(
        'WebM recording (MediaRecorder / captureStream) is not supported in this browser.',
      );
      return;
    }

    try {
      const mimeType = pickSupportedMimeType();
      const stream = canvas.captureStream(30);
      streamRef.current = stream;
      recordedChunksRef.current = [];

      const recorder = mimeType
        ? new MediaRecorder(stream, { mimeType, videoBitsPerSecond: 4_000_000 })
        : new MediaRecorder(stream);

      recorder.ondataavailable = (event) => {
        if (event.data && event.data.size > 0) {
          recordedChunksRef.current.push(event.data);
        }
      };

      recorder.onstop = () => {
        const blob = new Blob(recordedChunksRef.current, {
          type: mimeType || 'video/webm',
        });
        if (blob.size > 0) {
          const url = URL.createObjectURL(blob);
          const link = document.createElement('a');
          link.href = url;
          link.download = `${reel.id}.webm`;
          document.body.appendChild(link);
          link.click();
          link.remove();
          window.setTimeout(() => URL.revokeObjectURL(url), 4000);
          setRecorderMessage(`Downloaded ${reel.id}.webm`);
        }
        if (streamRef.current) {
          streamRef.current.getTracks().forEach((t) => t.stop());
          streamRef.current = null;
        }
        setIsRecording(false);
      };

      recorderRef.current = recorder;
      recorder.start(250);
      setIsRecording(true);
      setRecorderMessage(null);

      // Ensure video is actively animating while recording
      if (timeRef.current >= reel.durationSec - 0.5) {
        timeRef.current = 0;
        setCurrentTime(0);
      }
      if (!isPlayingRef.current) {
        onStartWatching?.();
        setIsPlaying(true);
      }
    } catch {
      setRecorderMessage(
        'Could not start WebM recording in this browser context.',
      );
      setIsRecording(false);
    }
  };

  const activeChapter = getActiveChapter(reel, currentTime);
  const activeCaption = getActiveCaption(reel, currentTime);
  const progressPct =
    reel.durationSec > 0 ? (currentTime / reel.durationSec) * 100 : 0;

  return (
    <div
      ref={containerRef}
      className={`glass-card flex flex-col overflow-hidden rounded-2xl border border-slate-800/80 ${
        isFullscreen ? 'bg-[#040714] p-4' : ''
      }`}
    >
      {/* Gentle Calm Motion Notice */}
      {calmMotion && (
        <div className="flex items-center justify-between gap-2 border-b border-slate-800/70 bg-[#0b1126]/90 px-4 py-2 text-xs text-slate-300">
          <span>
            Calm Motion is enabled globally—cinema reels remain playable when
            you press Play or scrub chapters.
          </span>
        </div>
      )}

      {/* 16:9 Canvas Stage */}
      <div className="relative w-full bg-[#030613]">
        <canvas
          ref={canvasRef}
          onClick={handlePlayPause}
          className="aspect-video w-full cursor-pointer block"
          aria-label={`Animated explainer video canvas for ${reel.title}`}
        />

        {/* Center Play Overlay when paused at start or end */}
        {!isPlaying && (
          <button
            type="button"
            onClick={handlePlayPause}
            aria-label={
              currentTime >= reel.durationSec - 0.1 ? 'Replay reel' : 'Play reel'
            }
            className="group absolute inset-0 flex items-center justify-center bg-slate-950/25 transition hover:bg-slate-950/15 focus:outline-none"
          >
            <div className="flex h-16 w-16 items-center justify-center rounded-full border border-white/25 bg-[#040714]/80 text-white shadow-2xl backdrop-blur-md transition group-hover:scale-105 group-hover:border-[#f5c469]/70 group-hover:text-[#f5c469]">
              {currentTime >= reel.durationSec - 0.1 ? (
                <RotateCcw className="h-7 w-7" />
              ) : (
                <Play className="ml-0.5 h-7 w-7" />
              )}
            </div>
          </button>
        )}

        {/* Live Recording Badge */}
        {isRecording && (
          <div className="pointer-events-none absolute top-4 left-1/2 flex -translate-x-1/2 items-center gap-2 rounded-full border border-rose-400/50 bg-rose-950/85 px-3 py-1 text-xs font-semibold text-rose-200 shadow-lg backdrop-blur-md">
            <span className="h-2 w-2 animate-pulse rounded-full bg-rose-400" />
            <span className="font-mono">
              REC · {formatClock(recordingSeconds)}
            </span>
          </div>
        )}

        {/* Screen-reader live caption mirror */}
        <div className="sr-only" aria-live="polite">
          {captionsEnabled && activeCaption ? activeCaption.text : ''}
        </div>
      </div>

      {/* Scrubbable Timeline & Chapter Markers */}
      <div className="border-t border-slate-800/80 bg-[#060b1c]/95 px-4 pt-3.5 pb-4 sm:px-5">
        <div className="relative mb-3">
          {/* Chapter marker ticks along timeline */}
          <div className="relative h-6 w-full">
            <div className="absolute top-2.5 right-0 left-0 h-1.5 overflow-hidden rounded-full bg-slate-800">
              <div
                className="h-full rounded-full transition-[width] duration-75"
                style={{
                  width: `${progressPct}%`,
                  backgroundColor: reel.accentColor,
                }}
              />
            </div>

            <input
              type="range"
              min={0}
              max={reel.durationSec}
              step={0.05}
              value={currentTime}
              onChange={(e) => handleSeek(Number(e.target.value))}
              aria-label="Scrub video timeline"
              className="absolute inset-0 z-10 h-6 w-full cursor-pointer opacity-0"
            />

            {reel.chapters.map((chapter) => {
              const leftPct = (chapter.startSec / reel.durationSec) * 100;
              return (
                <button
                  key={chapter.id}
                  type="button"
                  onClick={() => handleSeek(chapter.startSec)}
                  title={`Jump to ${chapter.label} (${formatClock(chapter.startSec)})`}
                  style={{ left: `${leftPct}%` }}
                  className="absolute top-1 z-20 -translate-x-1/2 rounded-full border border-slate-900 bg-slate-200 p-1 shadow transition hover:scale-125 hover:bg-[#f5c469]"
                  aria-label={`Jump to chapter ${chapter.label}`}
                />
              );
            })}
          </div>

          <div className="mt-1 flex items-center justify-between text-[11px] font-mono text-slate-400">
            <span>
              {formatClock(currentTime)} / {formatClock(reel.durationSec)}
            </span>
            <span className="truncate pl-3 text-slate-300">
              Chapter: <strong className="text-white">{activeChapter.label}</strong>
            </span>
          </div>
        </div>

        {/* Transport & Feature Controls */}
        <div className="flex flex-wrap items-center justify-between gap-2.5">
          {/* Left: Play, Restart, Speed */}
          <div className="flex flex-wrap items-center gap-2">
            <button
              type="button"
              onClick={handlePlayPause}
              className="inline-flex items-center gap-1.5 rounded-xl border border-slate-700 bg-slate-900/90 px-3.5 py-2 text-xs font-semibold text-white transition hover:border-[#f5c469]/60 hover:text-[#f5c469]"
            >
              {isPlaying ? (
                <>
                  <Pause className="h-3.5 w-3.5" />
                  Pause
                </>
              ) : (
                <>
                  <Play className="h-3.5 w-3.5" />
                  Play
                </>
              )}
            </button>

            <button
              type="button"
              onClick={handleRestart}
              className="inline-flex items-center gap-1.5 rounded-xl border border-slate-800 bg-slate-900/70 px-3 py-2 text-xs font-medium text-slate-300 transition hover:border-slate-600 hover:text-white"
              title="Restart reel from 0:00"
            >
              <RotateCcw className="h-3.5 w-3.5" />
              Restart
            </button>

            {/* Playback Speed */}
            <div
              className="inline-flex items-center rounded-xl border border-slate-800 bg-slate-900/70 p-0.5"
              role="group"
              aria-label="Playback speed"
            >
              {SPEED_OPTIONS.map((spd) => (
                <button
                  key={spd}
                  type="button"
                  onClick={() => setPlaybackSpeed(spd)}
                  className={`rounded-lg px-2.5 py-1.5 font-mono text-[11px] font-semibold transition ${
                    playbackSpeed === spd
                      ? 'bg-[#38bdf8]/20 text-[#38bdf8]'
                      : 'text-slate-400 hover:text-slate-200'
                  }`}
                >
                  {spd}x
                </button>
              ))}
            </div>
          </div>

          {/* Right: Captions, Voice Narration, Record .webm, Fullscreen */}
          <div className="flex flex-wrap items-center gap-2">
            <button
              type="button"
              onClick={() => setCaptionsEnabled((v) => !v)}
              aria-pressed={captionsEnabled}
              className={`inline-flex items-center gap-1.5 rounded-xl border px-3 py-2 text-xs font-medium transition ${
                captionsEnabled
                  ? 'border-[#38bdf8]/45 bg-[#38bdf8]/15 text-[#38bdf8]'
                  : 'border-slate-800 bg-slate-900/70 text-slate-400 hover:text-slate-200'
              }`}
            >
              <Captions className="h-3.5 w-3.5" />
              Captions {captionsEnabled ? 'On' : 'Off'}
            </button>

            <button
              type="button"
              disabled={!speechSupported}
              onClick={() => {
                if (narrationEnabled) {
                  stopSpeech();
                }
                setNarrationEnabled((v) => !v);
              }}
              aria-pressed={narrationEnabled}
              title={
                speechSupported
                  ? 'Toggle browser voice narration (off by default)'
                  : 'Voice synthesis is unsupported in this browser'
              }
              className={`inline-flex items-center gap-1.5 rounded-xl border px-3 py-2 text-xs font-medium transition ${
                !speechSupported
                  ? 'cursor-not-allowed border-slate-800/60 bg-slate-900/40 text-slate-500'
                  : narrationEnabled
                    ? 'border-[#f5c469]/50 bg-[#f5c469]/15 text-[#f5c469]'
                    : 'border-slate-800 bg-slate-900/70 text-slate-300 hover:border-slate-600 hover:text-white'
              }`}
            >
              {narrationEnabled ? (
                <Volume2 className="h-3.5 w-3.5" />
              ) : (
                <VolumeX className="h-3.5 w-3.5" />
              )}
              {speechSupported ? 'Voice' : 'Voice N/A'}
            </button>

            <button
              type="button"
              onClick={handleRecordWebm}
              className={`inline-flex items-center gap-1.5 rounded-xl border px-3 py-2 text-xs font-semibold transition ${
                isRecording
                  ? 'border-rose-400/60 bg-rose-500/20 text-rose-200 hover:bg-rose-500/30'
                  : 'border-[#34d399]/40 bg-[#34d399]/10 text-[#34d399] hover:bg-[#34d399]/20'
              }`}
            >
              {isRecording ? (
                <>
                  <Square className="h-3.5 w-3.5 fill-current" />
                  Stop &amp; Save .webm
                </>
              ) : (
                <>
                  <Download className="h-3.5 w-3.5" />
                  Record &amp; Download .webm
                </>
              )}
            </button>

            <button
              type="button"
              onClick={handleToggleFullscreen}
              aria-label={isFullscreen ? 'Exit fullscreen' : 'Enter fullscreen'}
              className="inline-flex items-center justify-center rounded-xl border border-slate-800 bg-slate-900/70 p-2 text-slate-300 transition hover:border-slate-600 hover:text-white"
            >
              {isFullscreen ? (
                <Minimize2 className="h-4 w-4" />
              ) : (
                <Maximize2 className="h-4 w-4" />
              )}
            </button>
          </div>
        </div>

        {/* Clickable Chapter Pills */}
        <div className="mt-3 flex flex-wrap items-center gap-1.5 border-t border-slate-800/60 pt-3">
          {reel.chapters.map((chapter, idx) => {
            const isActive = chapter.id === activeChapter.id;
            return (
              <button
                key={chapter.id}
                type="button"
                onClick={() => handleSeek(chapter.startSec)}
                className={`rounded-lg border px-2.5 py-1 text-[11px] font-medium transition ${
                  isActive
                    ? 'border-[#f5c469]/50 bg-[#f5c469]/15 text-[#f5c469]'
                    : 'border-slate-800 bg-slate-900/50 text-slate-400 hover:border-slate-700 hover:text-slate-200'
                }`}
              >
                <span className="font-mono opacity-75">
                  {idx + 1}. {formatClock(chapter.startSec)}
                </span>{' '}
                · {chapter.label}
              </button>
            );
          })}
        </div>

        {/* Recording status or fallback notice */}
        {recorderMessage && (
          <p className="mt-2.5 rounded-xl border border-slate-700/70 bg-slate-900/80 px-3 py-2 text-xs text-slate-200">
            {recorderMessage}
          </p>
        )}
      </div>
    </div>
  );
}
