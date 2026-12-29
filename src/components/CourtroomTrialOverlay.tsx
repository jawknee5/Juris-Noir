import { CheckCircle2, Clock, Gavel, ShieldAlert, XCircle } from 'lucide-react';
import { useEffect, useState } from 'react';
import { EvidenceItem, PracticeArea, TrialPhase, TrialStage } from '../types/legal';
import { audioEngine } from '../utils/audioEngine';

interface CourtroomTrialOverlayProps {
  active: boolean;
  practiceArea: PracticeArea;
  courtName: string;
  trialProceedings: TrialStage[];
  phases: TrialPhase[];
  evidence: EvidenceItem[];
  credibility: number;
  onCredibilityChange: (delta: number) => void;
  onPlayObjectionAudio: (sustained: boolean) => void;
  onPlayGavelAudio: () => void;
  onExitTrial: () => void;
  onTrialOutcome: (victory: boolean) => void;
  onSelectCameraForSpeaker: (speakerRole: TrialPhase['speakerRole'], trialStage: TrialStage) => void;
  onSpeakerChange?: (speakerName: string | null) => void;
  onBossHit?: () => void;
  suppressionGranted?: boolean;
  suppressionCode?: string;
}

export function CourtroomTrialOverlay({
  active,
  practiceArea,
  courtName,
  trialProceedings,
  phases,
  evidence,
  credibility,
  onCredibilityChange,
  onPlayObjectionAudio,
  onPlayGavelAudio,
  onExitTrial,
  onTrialOutcome,
  onSelectCameraForSpeaker,
  onSpeakerChange,
  onBossHit,
  suppressionGranted = false,
  suppressionCode
}: CourtroomTrialOverlayProps) {
  const [phaseIdx, setPhaseIdx] = useState(0);
  const [timeLeft, setTimeLeft] = useState(28);
  const [selectedObjection, setSelectedObjection] = useState<string | null>(null);
  const [selectedExhibitId, setSelectedExhibitId] = useState<string | null>(null);
  const [rulingFeedback, setRulingFeedback] = useState<{
    sustained: boolean;
    message: string;
  } | null>(null);
  const [sustainedCount, setSustainedCount] = useState(0);
  const [completed, setCompleted] = useState(false);

  const currentPhase = phases[phaseIdx];

  useEffect(() => {
    if (!active) {
      setPhaseIdx(0);
      setTimeLeft(phases[0]?.timeLimitSec ?? 28);
      setSelectedObjection(null);
      setSelectedExhibitId(null);
      setRulingFeedback(null);
      setSustainedCount(0);
      setCompleted(false);
      onSpeakerChange?.(null);
      audioEngine.stopDialogVoice();
    }
  }, [active, onSpeakerChange, phases]);

  useEffect(() => {
    if (!active || completed || !currentPhase) return;
    if (rulingFeedback) {
      onSpeakerChange?.('Hon. Catherine Vance');
      audioEngine.playDialogVoice('Hon. Catherine Vance', 'Judge', rulingFeedback.message);
      return;
    }
    onSelectCameraForSpeaker(currentPhase.speakerRole, currentPhase.trialStage);
    onSpeakerChange?.(currentPhase.speaker);
    audioEngine.playDialogVoice(
      currentPhase.speaker,
      currentPhase.speakerRole,
      currentPhase.statement,
      'action'
    );
  }, [active, completed, currentPhase, onSelectCameraForSpeaker, onSpeakerChange, rulingFeedback]);

  useEffect(() => {
    if (!active || completed || rulingFeedback || !currentPhase) return;
    const timer = window.setInterval(() => {
      setTimeLeft((prev) => (prev <= 1 ? 0 : prev - 1));
    }, 1000);
    return () => clearInterval(timer);
  }, [active, completed, currentPhase, rulingFeedback]);

  useEffect(() => {
    if (!active || completed || rulingFeedback || !currentPhase) return;
    if (timeLeft === 0) {
      onPlayObjectionAudio(false);
      onCredibilityChange(-10);
      setRulingFeedback({
        sustained: false,
        message: `Time expired before objecting! ${currentPhase.overruledResponse}`
      });
    }
  }, [active, completed, currentPhase, onCredibilityChange, onPlayObjectionAudio, rulingFeedback, timeLeft]);

  if (!active || !currentPhase) return null;

  const collectedEvidence = evidence.filter((e) => e.collected);
  const objectionChoices = currentPhase.availableObjections;

  const handleSubmitArgument = () => {
    if (!selectedObjection || !selectedExhibitId) return;
    const isCorrect =
      selectedObjection === currentPhase.correctObjection &&
      selectedExhibitId === currentPhase.correctEvidenceId;

    if (isCorrect) {
      onPlayObjectionAudio(true);
      onPlayGavelAudio();
      onBossHit?.();
      onCredibilityChange(12);
      setSustainedCount((c) => c + 1);
      setRulingFeedback({
        sustained: true,
        message: currentPhase.sustainedResponse
      });
    } else {
      onPlayObjectionAudio(false);
      onCredibilityChange(-8);
      setRulingFeedback({
        sustained: false,
        message: currentPhase.overruledResponse
      });
    }
  };

  const handleNextPhase = () => {
    if (phaseIdx + 1 >= phases.length) {
      onPlayGavelAudio();
      const victory = sustainedCount >= 3 || credibility >= 65;
      setCompleted(true);
      onTrialOutcome(victory);
      return;
    }
    const nextIdx = phaseIdx + 1;
    setPhaseIdx(nextIdx);
    setTimeLeft(phases[nextIdx].timeLimitSec);
    setSelectedObjection(null);
    setSelectedExhibitId(null);
    setRulingFeedback(null);
  };

  if (completed) {
    const victory = sustainedCount >= 3 || credibility >= 65;
    return (
      <div className="fixed inset-x-0 bottom-24 z-30 flex justify-center px-4 pointer-events-none">
        <div className="w-full max-w-2xl bg-[#0e121b]/95 border border-amber-500/40 rounded-xl shadow-2xl p-6 pointer-events-auto">
          <div className="flex items-center gap-3 pb-3 border-b border-slate-800">
            <Gavel className="w-6 h-6 text-amber-400" aria-hidden="true" />
            <div>
              <h3 className="font-display text-xl font-semibold text-white">
                {victory
                  ? practiceArea === 'criminal'
                    ? 'Not Guilty & Charges Dismissed'
                    : 'Judgment for Pro Se Litigant'
                  : 'Bench Advisement & Retrial Opportunity'}
              </h3>
              <p className="text-xs font-mono-tabular text-amber-300">
                Sustained Objections: {sustainedCount}/{phases.length} · Final Judicial Credibility: {credibility}%
              </p>
            </div>
          </div>
          <p className="mt-4 text-sm text-slate-200 leading-relaxed">
            {victory
              ? practiceArea === 'criminal'
                ? 'Judge Catherine Vance grants pretrial suppression, enforces Brady & Speedy Trial mandates, and records a Not Guilty jury acquittal.'
                : 'Judge Catherine Vance enters judgment in your favor: defective service is quashed, opposing counsel’s hearsay and short-served motion are barred, and statutory deposit penalties apply.'
              : 'Several objections were overruled. Review the statutory deadlines in your Case Dossier and collect all UV-verified exhibits before retrying.'}
          </p>
          <div className="mt-5 flex justify-end gap-3">
            <button
              type="button"
              onClick={onExitTrial}
              className="px-4 py-2 text-xs font-semibold bg-amber-400 hover:bg-amber-300 text-[#0c0f16] rounded-md cursor-pointer"
            >
              Return to Courtroom
            </button>
          </div>
        </div>
      </div>
    );
  }

  return (
    <div className="fixed inset-x-0 bottom-24 z-30 flex justify-center px-4 pointer-events-none">
      <div className="w-full max-w-3xl bg-[#0e121b]/95 border border-amber-500/35 rounded-xl shadow-2xl p-5 pointer-events-auto">
        {/* Top Trial Header + Pretrial / Bench / Jury Proceeding Bar */}
        <div className="flex flex-wrap items-center justify-between gap-3 pb-3 border-b border-slate-800">
          <div>
            <div className="flex items-center gap-2.5">
              <Gavel className="w-4 h-4 text-amber-400" aria-hidden="true" />
              <span className="font-display text-sm font-semibold text-white">
                {currentPhase.trialStage} Phase ({currentPhase.phaseNumber}/{phases.length}) · {currentPhase.speaker}
              </span>
            </div>
            <div className="flex flex-wrap items-center gap-2 mt-1 text-[10px] font-mono-tabular text-slate-400">
              <span>{courtName}</span>
              <span>·</span>
              {trialProceedings.map((stage) => (
                <span
                  key={stage}
                  className={
                    currentPhase.trialStage === stage
                      ? 'text-amber-300 font-semibold underline underline-offset-4'
                      : 'text-slate-500'
                  }
                >
                  {stage}
                </span>
              ))}
              {suppressionGranted && suppressionCode && (
                <>
                  <span>·</span>
                  <span className="text-emerald-300 font-semibold">
                    Pretrial {suppressionCode} Granted
                  </span>
                </>
              )}
            </div>
          </div>

          <div className="flex items-center gap-4 text-xs font-mono-tabular">
            {/* Final Boss Case Armor Bar */}
            <div className="hidden sm:block w-36">
              <div className="flex justify-between text-[10px] text-rose-300 mb-0.5">
                <span>FINAL BOSS ARMOR</span>
                <span>{Math.max(0, phases.length - sustainedCount)}/{phases.length}</span>
              </div>
              <div className="h-2 bg-slate-800 rounded overflow-hidden border border-rose-500/40">
                <div
                  className="h-full bg-gradient-to-r from-rose-600 to-amber-400 transition-all duration-300"
                  style={{
                    width: `${Math.round(((phases.length - sustainedCount) / Math.max(1, phases.length)) * 100)}%`
                  }}
                />
              </div>
            </div>
            <span className={`flex items-center gap-1 ${timeLeft <= 8 ? 'text-rose-400' : 'text-amber-300'}`}>
              <Clock className="w-3.5 h-3.5" aria-hidden="true" />
              <span>{timeLeft}s</span>
            </span>
            <button
              type="button"
              onClick={onExitTrial}
              className="text-slate-400 hover:text-white cursor-pointer"
            >
              Pause Hearing
            </button>
          </div>
        </div>

        {/* Opposing Counsel / Prosecutor Statement */}
        <p className="mt-3 text-sm leading-relaxed text-slate-100 bg-[#141925] border border-slate-800 rounded-lg p-3.5">
          “{currentPhase.statement}”
        </p>

        {!rulingFeedback ? (
          <div className="mt-4 space-y-3">
            {/* Step 1: Select Objection Ground */}
            <div>
              <div className="text-[11px] font-mono-tabular text-slate-400 mb-1.5">
                1. Choose Legal Objection ({currentPhase.statuteCitation})
              </div>
              <div className="grid grid-cols-2 sm:grid-cols-4 gap-2">
                {objectionChoices.map((obj) => (
                  <button
                    key={obj}
                    type="button"
                    onClick={() => {
                      audioEngine.playUiClick('soft');
                      setSelectedObjection(obj);
                    }}
                    className={`px-2.5 py-2 text-xs font-medium rounded-md border transition-colors cursor-pointer ${
                      selectedObjection === obj
                        ? 'bg-amber-400 text-[#0c0f16] border-amber-300'
                        : 'bg-[#161c28] text-slate-200 border-slate-700 hover:border-amber-400/50'
                    }`}
                  >
                    {obj}
                  </button>
                ))}
              </div>
            </div>

            {/* Step 2: Present Collected Exhibit */}
            <div>
              <div className="text-[11px] font-mono-tabular text-slate-400 mb-1.5">
                2. Present Contradicting Exhibit ({collectedEvidence.length} Collected)
              </div>
              {collectedEvidence.length === 0 ? (
                <div className="p-3 bg-amber-950/35 border border-amber-500/30 rounded text-xs text-amber-200 flex items-center gap-2">
                  <ShieldAlert className="w-4 h-4 shrink-0" />
                  <span>No exhibits collected yet! Pause Hearing and collect Exhibits in Stage 1 &amp; Stage 2.</span>
                </div>
              ) : (
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-2 max-h-28 overflow-y-auto pr-1">
                  {collectedEvidence.map((ex) => (
                    <button
                      key={ex.id}
                      type="button"
                      onClick={() => {
                        audioEngine.playPaperRustle();
                        setSelectedExhibitId(ex.id);
                      }}
                      className={`text-left px-3 py-2 text-xs rounded-md border transition-colors cursor-pointer ${
                        selectedExhibitId === ex.id
                          ? 'bg-sky-500/20 text-sky-200 border-sky-400'
                          : 'bg-[#161c28] text-slate-300 border-slate-700 hover:border-slate-500'
                      }`}
                    >
                      <div className="font-medium truncate">{ex.title}</div>
                      <div className="text-[10px] font-mono-tabular text-slate-400 truncate">{ex.statuteRef}</div>
                    </button>
                  ))}
                </div>
              )}
            </div>

            <div className="flex items-center justify-between pt-2">
              <span className="text-[11px] text-slate-400">Hint: {currentPhase.hint}</span>
              <button
                type="button"
                disabled={!selectedObjection || !selectedExhibitId}
                onClick={handleSubmitArgument}
                className="px-4 py-2 text-xs font-semibold bg-emerald-500 hover:bg-emerald-400 disabled:opacity-40 text-[#07140e] rounded-md transition-colors cursor-pointer"
              >
                Object &amp; Present Exhibit
              </button>
            </div>
          </div>
        ) : (
          <div className="mt-4 space-y-3">
            <div
              className={`p-3.5 rounded-lg border flex items-start gap-2.5 text-xs leading-relaxed ${
                rulingFeedback.sustained
                  ? 'bg-emerald-950/40 border-emerald-500/40 text-emerald-200'
                  : 'bg-rose-950/40 border-rose-500/40 text-rose-200'
              }`}
            >
              {rulingFeedback.sustained ? (
                <CheckCircle2 className="w-4 h-4 text-emerald-400 shrink-0 mt-0.5" />
              ) : (
                <XCircle className="w-4 h-4 text-rose-400 shrink-0 mt-0.5" />
              )}
              <span>{rulingFeedback.message}</span>
            </div>
            <div className="flex justify-end">
              <button
                type="button"
                onClick={handleNextPhase}
                className="px-4 py-2 text-xs font-semibold bg-amber-400 hover:bg-amber-300 text-[#0c0f16] rounded-md cursor-pointer"
              >
                {phaseIdx + 1 >= phases.length ? 'Hear Final Verdict' : 'Next Proceeding Issue'}
              </button>
            </div>
          </div>
        )}
      </div>
    </div>
  );
}
