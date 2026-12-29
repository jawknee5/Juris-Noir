import { CheckCircle2, Clock, ShieldAlert, Swords, X, XCircle } from 'lucide-react';
import { useEffect, useState } from 'react';
import { BossEncounterConfig } from '../types/legal';
import { audioEngine } from '../utils/audioEngine';

interface BossEncounterModalProps {
  boss: BossEncounterConfig | null;
  onBossHit?: () => void;
  onVictory: (boss: BossEncounterConfig) => void;
  onCredibilityChange: (delta: number) => void;
  onClose: () => void;
}

export function BossEncounterModal({
  boss,
  onBossHit,
  onVictory,
  onCredibilityChange,
  onClose
}: BossEncounterModalProps) {
  const [turnIdx, setTurnIdx] = useState(0);
  const [bossHp, setBossHp] = useState(3);
  const [timeLeft, setTimeLeft] = useState(60);
  const [feedback, setFeedback] = useState<{ hit: boolean; text: string } | null>(null);
  const [defeated, setDefeated] = useState(false);

  useEffect(() => {
    if (!boss) return;
    setTurnIdx(0);
    setBossHp(boss.maxHp);
    setTimeLeft(Math.max(60, boss.turns[0]?.timerSec ?? 60));
    setFeedback(null);
    setDefeated(false);
    audioEngine.setMusicMood('intense');
    audioEngine.playDialogVoice(boss.name, boss.role, boss.introLine, 'action');
    return () => {
      audioEngine.setMusicMood(null);
      audioEngine.stopDialogVoice();
    };
  }, [boss]);

  const currentTurn = boss?.turns[turnIdx] ?? null;

  useEffect(() => {
    if (!boss || !currentTurn || feedback || defeated) return;
    const id = window.setInterval(() => {
      setTimeLeft((prev) => (prev <= 1 ? 0 : prev - 1));
    }, 1000);
    return () => clearInterval(id);
  }, [boss, currentTurn, feedback, defeated]);

  useEffect(() => {
    if (!boss || !currentTurn || feedback || defeated) return;
    if (timeLeft === 0) {
      audioEngine.playObjectionSting(false);
      setFeedback({
        hit: false,
        text: 'Time expired without a penalty. Review the rule, then continue when ready.'
      });
    }
  }, [boss, currentTurn, feedback, defeated, timeLeft, onCredibilityChange]);

  if (!boss || !currentTurn) return null;

  const handleChoice = (choiceId: string) => {
    const choice = currentTurn.choices.find((c) => c.id === choiceId);
    if (!choice) return;

    if (choice.isCorrect) {
      audioEngine.playObjectionSting(true);
      audioEngine.playTableSlam();
      onBossHit?.();
      onCredibilityChange(8);
      const nextHp = Math.max(0, bossHp - choice.damage);
      setBossHp(nextHp);
      setFeedback({ hit: true, text: choice.feedback });
    } else {
      audioEngine.playObjectionSting(false);
      onCredibilityChange(-6);
      setFeedback({ hit: false, text: choice.feedback });
    }
  };

  const handleNext = () => {
    if (bossHp <= 0) {
      audioEngine.playBriefSuccess();
      audioEngine.playDialogVoice(boss.name, boss.role, boss.defeatLine, 'sorrow');
      setDefeated(true);
      return;
    }
    const nextIdx = feedback?.hit ? (turnIdx + 1) % boss.turns.length : turnIdx;
    setTurnIdx(nextIdx);
    setTimeLeft(Math.max(60, boss.turns[nextIdx].timerSec));
    setFeedback(null);
  };

  const hpPct = Math.round((bossHp / Math.max(1, boss.maxHp)) * 100);

  return (
    <div className="fixed inset-x-0 bottom-20 z-35 flex justify-center px-4 pointer-events-none">
      <div className="w-full max-w-3xl bg-[#0e111a]/95 border-2 border-rose-500/60 rounded-xl shadow-2xl p-5 pointer-events-auto">
        {/* Boss Header + HP Shields */}
        <div className="flex flex-wrap items-center justify-between gap-3 pb-3 border-b border-slate-800">
          <div>
            <div className="flex items-center gap-2 text-[11px] font-mono-tabular text-rose-400">
              <Swords className="w-4 h-4" />
              <span>BOSS ENCOUNTER · STAGE {boss.level}</span>
            </div>
            <h3 className="font-display text-lg font-semibold text-white">
              {boss.name} <span className="text-xs font-normal text-slate-400">— {boss.title}</span>
            </h3>
          </div>

          <div className="flex items-center gap-4">
            <div className="w-44">
              <div className="flex justify-between text-[10px] font-mono-tabular text-rose-300 mb-1">
                <span>BOSS ARMOR</span>
                <span>{bossHp}/{boss.maxHp}</span>
              </div>
              <div className="h-2.5 bg-slate-800 rounded overflow-hidden border border-rose-500/40">
                <div
                  className="h-full bg-gradient-to-r from-rose-600 to-amber-400 transition-all duration-300"
                  style={{ width: `${hpPct}%` }}
                />
              </div>
            </div>
            {!defeated && (
              <button type="button" onClick={() => setTimeLeft((value) => value + 30)} className="rounded border border-slate-700 px-2 py-1 text-[10px] text-slate-200 hover:border-amber-400" title="Add 30 seconds to review">
                +30s
              </button>
            )}
            {!defeated && (
              <span className={`flex items-center gap-1 text-xs font-mono-tabular ${timeLeft <= 6 ? 'text-rose-400' : 'text-amber-300'}`}>
                <Clock className="w-3.5 h-3.5" />
                <span>{timeLeft}s</span>
              </span>
            )}
            <button
              type="button"
              onClick={onClose}
              aria-label="Retreat from Boss"
              className="p-1 text-slate-400 hover:text-white cursor-pointer"
            >
              <X className="w-4 h-4" />
            </button>
          </div>
        </div>

        {defeated ? (
          <div className="mt-4 space-y-4">
            <div className="p-4 bg-emerald-950/40 border border-emerald-500/40 rounded-lg space-y-2">
              <div className="text-xs font-mono-tabular text-emerald-300 font-semibold">
                STAGE {boss.level} BOSS DEFEATED!
              </div>
              <p className="text-sm text-slate-100 italic">“{boss.defeatLine}”</p>
            </div>
            <div className="flex justify-end">
              <button
                type="button"
                onClick={() => onVictory(boss)}
                className="px-5 py-2 text-xs font-semibold bg-emerald-500 hover:bg-emerald-400 text-[#07140e] rounded-md cursor-pointer"
              >
                Claim Keycard &amp; Advance Stage
              </button>
            </div>
          </div>
        ) : (
          <div className="mt-3 space-y-3">
            <div className="p-3 bg-[#17131d] border border-rose-500/30 rounded-lg">
              <div className="flex items-center justify-between text-[10px] font-mono-tabular text-rose-300 mb-1">
                <span>{currentTurn.claimTitle}</span>
                <span>{currentTurn.statuteRef}</span>
              </div>
              <p className="text-sm text-slate-100">“{currentTurn.bossQuote}”</p>
            </div>

            {!feedback ? (
              <div className="space-y-2">
                {currentTurn.choices.map((ch) => (
                  <button
                    key={ch.id}
                    type="button"
                    onClick={() => handleChoice(ch.id)}
                    className="w-full text-left px-3.5 py-2.5 text-xs bg-[#161c29] hover:bg-[#1f293d] border border-slate-700 hover:border-amber-400 rounded-md text-slate-100 transition-colors cursor-pointer flex items-center gap-2"
                  >
                    <ShieldAlert className="w-3.5 h-3.5 text-amber-400 shrink-0" />
                    <span>{ch.label}</span>
                  </button>
                ))}
              </div>
            ) : (
              <div className="space-y-3">
                <div
                  className={`p-3 rounded-lg border text-xs flex items-start gap-2.5 ${
                    feedback.hit
                      ? 'bg-emerald-950/40 border-emerald-500/40 text-emerald-200'
                      : 'bg-rose-950/40 border-rose-500/40 text-rose-200'
                  }`}
                >
                  {feedback.hit ? (
                    <CheckCircle2 className="w-4 h-4 text-emerald-400 shrink-0 mt-0.5" />
                  ) : (
                    <XCircle className="w-4 h-4 text-rose-400 shrink-0 mt-0.5" />
                  )}
                  <span>{feedback.text}</span>
                </div>
                <div className="flex justify-end">
                  <button
                    type="button"
                    onClick={handleNext}
                    className="px-4 py-2 text-xs font-semibold bg-amber-400 hover:bg-amber-300 text-[#0c0f16] rounded-md cursor-pointer"
                  >
                    {bossHp <= 0 ? 'Deliver Finishing Blow' : feedback.hit ? 'Next Boss Attack' : 'Counter Again'}
                  </button>
                </div>
              </div>
            )}
          </div>
        )}
      </div>
    </div>
  );
}
