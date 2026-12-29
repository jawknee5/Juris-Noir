import { ChevronRight, Film, SkipForward } from 'lucide-react';
import { useCallback, useEffect, useState } from 'react';
import { CutsceneScript, CutsceneShot } from '../data/cutscenes';
import { audioEngine } from '../utils/audioEngine';

interface CutsceneOverlayProps {
  script: CutsceneScript | null;
  onShotChange: (shot: CutsceneShot | null) => void;
  onTriggerShotAudio: (shot: CutsceneShot) => void;
  onComplete: (scriptId: CutsceneScript['id']) => void;
}

export function CutsceneOverlay({
  script,
  onShotChange,
  onTriggerShotAudio,
  onComplete
}: CutsceneOverlayProps) {
  const [shotIndex, setShotIndex] = useState(0);
  const [progressPct, setProgressPct] = useState(0);

  useEffect(() => {
    if (!script) {
      onShotChange(null);
    }
  }, [script, onShotChange]);

  const currentShot = script ? script.shots[shotIndex] ?? null : null;

  const handleAdvance = useCallback(() => {
    if (!script) return;
    audioEngine.playUiClick('confirm');
    if (shotIndex + 1 < script.shots.length) {
      setShotIndex((i) => i + 1);
      setProgressPct(0);
    } else {
      onShotChange(null);
      onComplete(script.id);
    }
  }, [onComplete, onShotChange, script, shotIndex]);

  const handleSkip = useCallback(() => {
    if (!script) return;
    audioEngine.playUiClick('soft');
    onShotChange(null);
    onComplete(script.id);
  }, [onComplete, onShotChange, script]);

  // Notify engine & audio whenever currentShot activates; camera shot finishes settling without auto-advancing dialogue
  useEffect(() => {
    if (!script || !currentShot) return;
    onShotChange(currentShot);
    onTriggerShotAudio(currentShot);

    const start = performance.now();
    const interval = window.setInterval(() => {
      const elapsed = performance.now() - start;
      const pct = Math.min(100, (elapsed / currentShot.durationMs) * 100);
      setProgressPct(pct);
      if (pct >= 100) {
        clearInterval(interval);
      }
    }, 50);

    return () => clearInterval(interval);
  }, [currentShot, onShotChange, onTriggerShotAudio, script, shotIndex]);

  // Keyboard shortcuts: Space/Enter = advance dialogue beat, Escape = skip cutscene
  useEffect(() => {
    if (!script) return;
    const onKey = (e: KeyboardEvent) => {
      if (e.code === 'Escape') {
        e.preventDefault();
        handleSkip();
      } else if (e.code === 'Space' || e.code === 'Enter') {
        e.preventDefault();
        handleAdvance();
      }
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [handleAdvance, handleSkip, script]);

  if (!script || !currentShot) return null;

  const moodAccent =
    currentShot.mood === 'triumph'
      ? 'text-emerald-300'
      : currentShot.mood === 'action'
      ? 'text-rose-400'
      : currentShot.mood === 'sorrow'
      ? 'text-sky-300'
      : 'text-amber-300';

  const shotSettled = progressPct >= 100;

  return (
    <div className="fixed inset-0 z-35 pointer-events-none flex flex-col justify-between">
      {/* Subtle PS2-Era CRT Scanline & Vignette Overlay */}
      <div
        aria-hidden="true"
        className="fixed inset-0 pointer-events-none"
        style={{
          backgroundImage:
            'repeating-linear-gradient(0deg, rgba(0,0,0,0.22) 0px, rgba(0,0,0,0.22) 1px, transparent 1px, transparent 3px), radial-gradient(circle at center, transparent 52%, rgba(0,0,0,0.68) 100%)'
        }}
      />

      {/* Top Widescreen 2.39:1 Letterbox Bar */}
      <div className="relative z-10 h-[11vh] min-h-[68px] bg-black border-b border-amber-500/20 px-6 flex items-center justify-between pointer-events-auto">
        <div className="flex items-center gap-3">
          <Film className="w-4 h-4 text-amber-400" aria-hidden="true" />
          <div>
            <div className="text-[11px] font-mono-tabular tracking-wider text-amber-400">
              {script.chapterLabel} · SHOT {shotIndex + 1}/{script.shots.length}
            </div>
            <div className="font-display text-sm md:text-base font-semibold text-[#f3eee3]">
              {script.title}
            </div>
          </div>
        </div>

        <button
          type="button"
          onClick={handleSkip}
          className="flex items-center gap-1.5 px-3.5 py-1.5 text-xs font-medium text-slate-200 bg-[#151821] hover:bg-[#1f2533] border border-slate-700 rounded-md transition-colors cursor-pointer"
        >
          <span>Skip Cutscene</span>
          <SkipForward className="w-3.5 h-3.5" aria-hidden="true" />
        </button>
      </div>

      {/* Bottom Widescreen Letterbox Bar + Dramatic Subtitles (Manual User Advance) */}
      <div className="relative z-10 bg-black border-t border-amber-500/25 px-6 pt-4 pb-5 pointer-events-auto">
        <div className="max-w-4xl mx-auto">
          <div className="flex flex-wrap items-center justify-between gap-2 mb-2">
            <div className="flex items-center gap-2 text-xs">
              <span className={`font-display text-sm font-semibold ${moodAccent}`}>
                {currentShot.speaker}
              </span>
              <span aria-hidden="true" className="text-slate-600">·</span>
              <span className="font-mono-tabular text-[11px] text-slate-400">
                {currentShot.speakerRole}
              </span>
            </div>

            <button
              type="button"
              onClick={handleAdvance}
              className={`flex items-center gap-1.5 px-3 py-1 text-xs font-semibold rounded border transition-colors cursor-pointer ${
                shotSettled
                  ? 'bg-amber-400 text-[#0c0f16] border-amber-300 hover:bg-amber-300'
                  : 'bg-[#171c28] text-amber-300 border-amber-500/40 hover:border-amber-400'
              }`}
            >
              <span>
                {shotIndex + 1 < script.shots.length ? 'Next Beat [Space]' : 'Continue [Space]'}
              </span>
              <ChevronRight className="w-3.5 h-3.5" aria-hidden="true" />
            </button>
          </div>

          <p className="text-sm md:text-base leading-relaxed text-[#f5f1e8]">
            “{currentShot.dialogue}”
          </p>

          {/* Shot Camera Dolly Progress + Prompt */}
          <div className="mt-3 flex items-center gap-3">
            <div className="flex-1 h-1 bg-slate-800 rounded overflow-hidden">
              <div
                className="h-full bg-amber-400 transition-[width] duration-75"
                style={{ width: `${progressPct}%` }}
              />
            </div>
            <span className="text-[11px] font-mono-tabular text-slate-400 shrink-0">
              Press Space / Enter or click Next Beat
            </span>
          </div>
        </div>
      </div>
    </div>
  );
}
