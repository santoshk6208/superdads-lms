import { Headphones, Pause, Play, Shield } from 'lucide-react';
import { useEffect, useState } from 'react';

interface ProtectedAudioPlayerProps {
  title: string;
  s3AudioKey: string;
  durationSeconds: number;
  watermarkEmail: string;
  watermarkUserId: string;
}

export function ProtectedAudioPlayer({
  title,
  s3AudioKey,
  durationSeconds,
  watermarkEmail,
  watermarkUserId,
}: ProtectedAudioPlayerProps) {
  const [playing, setPlaying] = useState(false);
  const [seconds, setSeconds] = useState(0);
  const [speed, setSpeed] = useState<'1x' | '1.25x' | '1.5x'>('1x');

  useEffect(() => {
    setPlaying(false);
    setSeconds(0);
  }, [s3AudioKey]);

  useEffect(() => {
    if (!playing) return;
    const t = window.setInterval(() => {
      setSeconds((s) => (s + 1 >= durationSeconds ? 0 : s + 1));
    }, 1000);
    return () => window.clearInterval(t);
  }, [playing, durationSeconds]);

  const fmt = (s: number) => `${Math.floor(s / 60)}:${(s % 60).toString().padStart(2, '0')}`;

  return (
    <div
      onContextMenu={(e) => e.preventDefault()}
      className="select-none rounded-[22px] border border-[#e5e5ea] bg-gradient-to-br from-[#1d1d1f] to-[#2c2c30] p-7 text-white shadow-sm"
    >
      <div className="flex flex-wrap items-center justify-between gap-2 text-[11px] text-zinc-400">
        <span className="inline-flex items-center gap-1.5 rounded-full bg-white/10 px-3 py-1 font-medium text-blue-200">
          <Headphones className="h-3.5 w-3.5" />
          AWS S3 Protected Voice Stream · {s3AudioKey || 'audio/session.mp3'}
        </span>
        <span className="inline-flex items-center gap-1 font-mono text-[10px] text-zinc-400">
          <Shield className="h-3 w-3" /> {watermarkEmail} · #{watermarkUserId.slice(0, 6)}
        </span>
      </div>

      <div className="mt-8 flex items-center gap-5">
        <button
          type="button"
          onClick={() => setPlaying((p) => !p)}
          aria-label={playing ? 'Pause audio' : 'Play audio'}
          className="flex h-14 w-14 shrink-0 items-center justify-center rounded-full bg-blue-600 text-white shadow-md transition hover:bg-blue-500"
        >
          {playing ? <Pause className="h-6 w-6" /> : <Play className="ml-0.5 h-6 w-6" />}
        </button>

        <div className="min-w-0 flex-1">
          <p className="truncate text-lg font-semibold text-white">{title}</p>
          <p className="text-xs text-zinc-400">In-app voice playback only (downloads disabled)</p>
        </div>
      </div>

      <div className="mt-6 flex items-center gap-3 text-xs text-zinc-300">
        <span>{fmt(seconds)}</span>
        <input
          type="range"
          min={0}
          max={Math.max(1, durationSeconds)}
          value={seconds}
          onChange={(e) => setSeconds(Number(e.target.value))}
          className="h-1.5 flex-1 cursor-pointer accent-blue-500"
        />
        <span>{fmt(durationSeconds)}</span>
        <button
          type="button"
          onClick={() =>
            setSpeed((s) => (s === '1x' ? '1.25x' : s === '1.25x' ? '1.5x' : '1x'))
          }
          className="rounded-md bg-white/10 px-2 py-0.5 font-semibold text-white hover:bg-white/20"
        >
          {speed}
        </button>
      </div>
    </div>
  );
}
