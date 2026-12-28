import Player from '@vimeo/player';
import { Maximize2, Minimize2, Pause, Play } from 'lucide-react';
import { useEffect, useRef, useState } from 'react';

interface ProtectedVimeoPlayerProps {
  vimeoVideoId: string;
  title: string;
  watermarkEmail: string;
  watermarkUserId: string;
  durationSeconds: number;
  onEnded?: () => void;
}

const GRID_POSITIONS = [
  'top-12 left-5',
  'top-12 left-1/2 -translate-x-1/2',
  'top-12 right-5',
  'top-1/2 -translate-y-1/2 left-5',
  'top-1/2 -translate-y-1/2 right-5',
  'bottom-14 left-5',
  'bottom-14 left-1/2 -translate-x-1/2',
  'bottom-14 right-5',
];

export function ProtectedVimeoPlayer({
  vimeoVideoId,
  title,
  watermarkEmail,
  watermarkUserId,
  durationSeconds,
  onEnded,
}: ProtectedVimeoPlayerProps) {
  const wrapperRef = useRef<HTMLDivElement | null>(null);
  const vimeoContainerRef = useRef<HTMLDivElement | null>(null);

  const [isFullscreen, setIsFullscreen] = useState(false);
  const [watermarkZone, setWatermarkZone] = useState(0);
  const [watermarkVisible, setWatermarkVisible] = useState(true);
  const [sdkReady, setSdkReady] = useState(false);
  const [fallbackPlaying, setFallbackPlaying] = useState(false);
  const [fallbackSec, setFallbackSec] = useState(0);

  // Dynamic moving watermark engine (intermittent visibility + 3x3 grid relocation)
  useEffect(() => {
    const moveInterval = window.setInterval(() => {
      setWatermarkZone((prev) => (prev + Math.floor(Math.random() * 5) + 1) % GRID_POSITIONS.length);
    }, 12000);

    const pulseInterval = window.setInterval(() => {
      setWatermarkVisible((v) => !v);
    }, 9000);

    return () => {
      window.clearInterval(moveInterval);
      window.clearInterval(pulseInterval);
    };
  }, []);

  // Initialize @vimeo/player SDK when container is mounted
  useEffect(() => {
    const el = vimeoContainerRef.current;
    if (!el) return;

    let player: Player | null = null;
    try {
      player = new Player(el, {
        id: Number(vimeoVideoId) || 76979871,
        responsive: true,
        dnt: true,
        title: false,
        byline: false,
        portrait: false,
        fullscreen: false, // Disabled so native iframe fullscreen cannot hide our watermark
      });
      player.on('loaded', () => setSdkReady(true));
      player.on('ended', () => onEnded?.());
    } catch {
      setSdkReady(false);
    }

    return () => {
      player?.destroy().catch(() => {});
    };
  }, [vimeoVideoId, onEnded]);

  // Fallback interactive studio timer if Vimeo iframe is offline
  useEffect(() => {
    if (!fallbackPlaying) return;
    const t = window.setInterval(() => {
      setFallbackSec((s) => (s + 1 >= durationSeconds ? 0 : s + 1));
    }, 1000);
    return () => window.clearInterval(t);
  }, [fallbackPlaying, durationSeconds]);

  useEffect(() => {
    const onFsChange = () => setIsFullscreen(Boolean(document.fullscreenElement));
    document.addEventListener('fullscreenchange', onFsChange);
    return () => document.removeEventListener('fullscreenchange', onFsChange);
  }, []);

  const toggleTheaterFullscreen = async () => {
    if (!wrapperRef.current) return;
    try {
      if (!document.fullscreenElement) {
        await wrapperRef.current.requestFullscreen();
      } else {
        await document.exitFullscreen();
      }
    } catch {
      setIsFullscreen((v) => !v);
    }
  };

  const shortId = watermarkUserId.slice(0, 8);
  const posClass = GRID_POSITIONS[watermarkZone];

  const formatTime = (sec: number) => {
    const m = Math.floor(sec / 60);
    const s = sec % 60;
    return `${m}:${s.toString().padStart(2, '0')}`;
  };

  return (
    <div
      ref={wrapperRef}
      onContextMenu={(e) => e.preventDefault()}
      className="relative overflow-hidden rounded-[22px] border border-[#e5e5ea] bg-[#141416] shadow-sm select-none"
    >
      {/* Vimeo SDK Mount */}
      <div className="relative aspect-video w-full">
        <div
          ref={vimeoContainerRef}
          className={`h-full w-full ${sdkReady ? 'block' : 'hidden'}`}
        />

        {/* Studio Fallback Preview when Vimeo CDN is unavailable/offline */}
        {!sdkReady && (
          <div className="flex h-full w-full flex-col justify-between bg-gradient-to-br from-zinc-900 via-neutral-900 to-zinc-800 p-6 text-white">
            <div className="flex items-center justify-between text-[11px] text-zinc-400">
              <span className="rounded-full bg-white/10 px-2.5 py-1 font-medium text-zinc-200">
                Vimeo Protected Stream · ID {vimeoVideoId}
              </span>
              <span>Domain-restricted &amp; watermarked</span>
            </div>

            <div className="my-auto text-center">
              <button
                type="button"
                onClick={() => setFallbackPlaying((p) => !p)}
                aria-label={fallbackPlaying ? 'Pause video' : 'Play video'}
                className="mx-auto flex h-14 w-14 items-center justify-center rounded-full bg-white text-[#1d1d1f] shadow-lg transition hover:scale-105"
              >
                {fallbackPlaying ? (
                  <Pause className="h-6 w-6" />
                ) : (
                  <Play className="ml-0.5 h-6 w-6" />
                )}
              </button>
              <p className="mt-3 text-base font-semibold text-white">{title}</p>
            </div>

            <div className="flex items-center gap-3 pr-20 text-xs text-zinc-300">
              <span>{formatTime(fallbackSec)}</span>
              <input
                type="range"
                min={0}
                max={Math.max(1, durationSeconds)}
                value={fallbackSec}
                onChange={(e) => setFallbackSec(Number(e.target.value))}
                className="h-1 flex-1 cursor-pointer accent-blue-500"
              />
              <span>{formatTime(durationSeconds)}</span>
            </div>
          </div>
        )}

        {/* Dynamic Moving Forensic Watermark Overlay */}
        <div
          aria-hidden="true"
          className={`pointer-events-none absolute z-20 transition-all duration-700 ${posClass} ${
            watermarkVisible ? 'opacity-30' : 'opacity-10'
          }`}
        >
          <span className="rounded bg-black/25 px-2 py-0.5 font-mono text-[11px] font-medium tracking-wide text-white drop-shadow-[0_1px_2px_rgba(0,0,0,0.85)]">
            {watermarkEmail} · #{shortId}
          </span>
        </div>

        {/* Custom Theater Fullscreen Button (keeps watermark inside DOM layer) */}
        <button
          type="button"
          onClick={toggleTheaterFullscreen}
          title="Theater Fullscreen (preserves security watermark)"
          className="absolute bottom-3 right-3 z-30 inline-flex items-center gap-1.5 rounded-lg bg-black/60 px-2.5 py-1.5 text-[11px] font-medium text-white backdrop-blur-sm transition hover:bg-black/80"
        >
          {isFullscreen ? (
            <>
              <Minimize2 className="h-3.5 w-3.5" />
              <span>Exit</span>
            </>
          ) : (
            <>
              <Maximize2 className="h-3.5 w-3.5" />
              <span>Theater</span>
            </>
          )}
        </button>
      </div>
    </div>
  );
}
