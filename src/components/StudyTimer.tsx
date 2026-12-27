import { useEffect, useRef, useState } from 'react';
import { Pause, Play, RotateCcw, Timer, X } from 'lucide-react';

type TimerPreset = {
  id: 'focus' | 'break' | 'deep';
  label: string;
  minutes: number;
};

const PRESETS: TimerPreset[] = [
  { id: 'focus', label: '25m Focus', minutes: 25 },
  { id: 'break', label: '5m Matcha Break', minutes: 5 },
  { id: 'deep', label: '50m Deep Study', minutes: 50 },
];

interface StudyTimerProps {
  isOpen: boolean;
  onClose: () => void;
  onComplete: (label: string) => void;
}

function playGentleChime() {
  try {
    const AudioCtx = window.AudioContext || (window as unknown as { webkitAudioContext: typeof AudioContext }).webkitAudioContext;
    if (!AudioCtx) return;
    const ctx = new AudioCtx();
    const now = ctx.currentTime;
    const freqs = [523.25, 659.25, 783.99];
    freqs.forEach((freq, idx) => {
      const osc = ctx.createOscillator();
      const gain = ctx.createGain();
      osc.type = 'sine';
      osc.frequency.setValueAtTime(freq, now + idx * 0.14);
      gain.gain.setValueAtTime(0.0001, now + idx * 0.14);
      gain.gain.exponentialRampToValueAtTime(0.08, now + idx * 0.14 + 0.04);
      gain.gain.exponentialRampToValueAtTime(0.0001, now + idx * 0.14 + 0.65);
      osc.connect(gain);
      gain.connect(ctx.destination);
      osc.start(now + idx * 0.14);
      osc.stop(now + idx * 0.14 + 0.7);
    });
  } catch {
    // Ignore audio context errors when browser blocks sound
  }
}

export default function StudyTimer({ isOpen, onClose, onComplete }: StudyTimerProps) {
  const [preset, setPreset] = useState<TimerPreset>(PRESETS[0]);
  const [secondsLeft, setSecondsLeft] = useState(PRESETS[0].minutes * 60);
  const [running, setRunning] = useState(false);
  const completedRef = useRef(false);

  useEffect(() => {
    if (!running) return;
    const interval = window.setInterval(() => {
      setSecondsLeft((prev) => {
        if (prev <= 1) {
          window.clearInterval(interval);
          setRunning(false);
          if (!completedRef.current) {
            completedRef.current = true;
            playGentleChime();
            onComplete(preset.label);
          }
          return 0;
        }
        return prev - 1;
      });
    }, 1000);
    return () => window.clearInterval(interval);
  }, [running, preset.label, onComplete]);

  function selectPreset(next: TimerPreset) {
    setPreset(next);
    setSecondsLeft(next.minutes * 60);
    setRunning(false);
    completedRef.current = false;
  }

  function handleReset() {
    setRunning(false);
    setSecondsLeft(preset.minutes * 60);
    completedRef.current = false;
  }

  function handleToggle() {
    if (secondsLeft === 0) {
      setSecondsLeft(preset.minutes * 60);
      completedRef.current = false;
    }
    setRunning((r) => !r);
  }

  if (!isOpen) return null;

  const mins = Math.floor(secondsLeft / 60);
  const secs = secondsLeft % 60;
  const formatted = `${String(mins).padStart(2, '0')}:${String(secs).padStart(2, '0')}`;
  const totalSeconds = preset.minutes * 60;
  const progressPct = Math.round(((totalSeconds - secondsLeft) / totalSeconds) * 100);

  return (
    <div
      className="fixed bottom-5 right-5 z-40 w-[300px] bg-white border border-[#E5E2DC] rounded-2xl shadow-lg p-5 space-y-4"
      role="region"
      aria-label="Study session timer"
    >
      <div className="flex items-center justify-between gap-2">
        <div className="flex items-center gap-2 text-xs font-semibold text-[#1F1A17]">
          <Timer size={15} className="text-[#3F5E3A]" />
          <span>Study Timer</span>
        </div>
        <button
          type="button"
          onClick={onClose}
          aria-label="Close study timer"
          className="w-7 h-7 rounded-md flex items-center justify-center text-[#6B625B] hover:text-[#1F1A17] hover:bg-[#F3F1EC] transition-colors"
        >
          <X size={15} />
        </button>
      </div>

      <div className="flex items-center gap-1 p-1 bg-[#F3F1EC] rounded-lg">
        {PRESETS.map((item) => (
          <button
            key={item.id}
            type="button"
            onClick={() => selectPreset(item)}
            className={`flex-1 py-1.5 px-1.5 rounded-md text-[11px] font-medium transition-colors whitespace-nowrap ${
              preset.id === item.id
                ? 'bg-white text-[#1F1A17] shadow-xs'
                : 'text-[#6B625B] hover:text-[#1F1A17]'
            }`}
          >
            {item.id === 'focus' ? '25m' : item.id === 'break' ? '5m Break' : '50m'}
          </button>
        ))}
      </div>

      <div className="text-center space-y-2 py-1">
        <p className="font-serif text-4xl font-semibold text-[#1F1A17] tabular-nums tracking-tight">
          {formatted}
        </p>
        <div className="h-1.5 w-full bg-[#F3F1EC] rounded-full overflow-hidden">
          <div
            className="h-full bg-[#3F5E3A] transition-[width] duration-300"
            style={{ width: `${progressPct}%` }}
          />
        </div>
      </div>

      <div className="flex items-center gap-2">
        <button
          type="button"
          onClick={handleToggle}
          className="flex-1 bg-[#3F5E3A] hover:bg-[#2F482B] text-white text-xs font-medium py-2 px-3 rounded-lg inline-flex items-center justify-center gap-1.5 transition-colors"
        >
          {running ? <Pause size={14} /> : <Play size={14} />}
          <span>{running ? 'Pause' : secondsLeft === 0 ? 'Restart' : 'Start Session'}</span>
        </button>
        <button
          type="button"
          onClick={handleReset}
          aria-label="Reset timer"
          className="p-2 rounded-lg border border-[#E5E2DC] text-[#6B625B] hover:text-[#1F1A17] hover:bg-[#F3F1EC] transition-colors"
        >
          <RotateCcw size={14} />
        </button>
      </div>
    </div>
  );
}
