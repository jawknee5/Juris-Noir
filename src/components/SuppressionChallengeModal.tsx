import { CheckCircle2, Gavel, ShieldAlert, ShieldCheck, X, XCircle } from 'lucide-react';
import { useEffect, useState } from 'react';
import { SuppressionChallengeConfig } from '../types/legal';
import { audioEngine } from '../utils/audioEngine';

interface SuppressionChallengeModalProps {
  open: boolean;
  caseTitle: string;
  caseNumber: string;
  courtName: string;
  config: SuppressionChallengeConfig;
  alreadyGranted: boolean;
  startTrialAfterFinish: boolean;
  onAudioResult: (sustained: boolean) => void;
  onPlayGavel: () => void;
  onComplete: (granted: boolean, proceedToTrial: boolean) => void;
  onClose: () => void;
}

export function SuppressionChallengeModal({
  open,
  caseTitle,
  caseNumber,
  courtName,
  config,
  alreadyGranted,
  startTrialAfterFinish,
  onAudioResult,
  onPlayGavel,
  onComplete,
  onClose
}: SuppressionChallengeModalProps) {
  const [stepIdx, setStepIdx] = useState(0);
  const [selectedChoiceId, setSelectedChoiceId] = useState<string | null>(null);
  const [feedback, setFeedback] = useState<{ isCorrect: boolean; explanation: string } | null>(null);
  const [correctCount, setCorrectCount] = useState(0);
  const [finished, setFinished] = useState(false);

  useEffect(() => {
    if (open) {
      setStepIdx(0);
      setSelectedChoiceId(null);
      setFeedback(null);
      setCorrectCount(0);
      setFinished(false);
    }
  }, [open, config]);

  if (!open) return null;

  const totalSteps = config.steps.length;
  const currentStep = config.steps[stepIdx];
  const passedMotion = correctCount >= 2;

  const handleSubmitChoice = () => {
    if (!currentStep || !selectedChoiceId) return;
    const choice = currentStep.choices.find((c) => c.id === selectedChoiceId);
    if (!choice) return;

    onAudioResult(choice.isCorrect);
    audioEngine.playDialogVoice('Hon. Catherine Vance', 'Judge', choice.explanation);
    if (choice.isCorrect) {
      setCorrectCount((c) => c + 1);
    }
    setFeedback({
      isCorrect: choice.isCorrect,
      explanation: choice.explanation
    });
  };

  const handleAdvance = () => {
    if (stepIdx + 1 >= totalSteps) {
      onPlayGavel();
      if (passedMotion) {
        audioEngine.playBriefSuccess();
      }
      setFinished(true);
      return;
    }
    audioEngine.playUiClick('tab');
    setStepIdx((i) => i + 1);
    setSelectedChoiceId(null);
    setFeedback(null);
  };

  return (
    <div className="fixed inset-0 z-40 flex items-center justify-center p-4 bg-black/80">
      <div className="w-full max-w-3xl max-h-[90vh] overflow-y-auto bg-[#0e121b] border border-rose-500/40 rounded-xl shadow-2xl p-6 text-[#ece8df]">
        {/* Header */}
        <div className="flex items-start justify-between gap-4 pb-4 border-b border-slate-800">
          <div>
            <div className="flex flex-wrap items-center gap-2 text-[11px] font-mono-tabular text-rose-300 mb-1">
              <ShieldAlert className="w-4 h-4 text-rose-400" aria-hidden="true" />
              <span>PRETRIAL FOURTH AMENDMENT CHALLENGE · {config.statuteCode}</span>
              <span>·</span>
              <span>{caseNumber}</span>
              {alreadyGranted && (
                <span className="px-2 py-0.5 rounded bg-emerald-500/20 text-emerald-300 border border-emerald-500/40">
                  Order Already Granted
                </span>
              )}
            </div>
            <h2 className="font-display text-xl font-semibold text-white">{config.title}</h2>
            <p className="text-xs text-slate-400 mt-0.5">
              {caseTitle} · {courtName}
            </p>
          </div>

          <button
            type="button"
            onClick={onClose}
            aria-label="Close Pretrial Motion to Suppress"
            className="p-2 text-slate-400 hover:text-white rounded-md hover:bg-slate-800 cursor-pointer"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        {/* Statutory Burden & Deadline Strip */}
        <div className="mt-4 p-3.5 bg-[#151a26] border border-slate-800 rounded-lg space-y-1.5 text-xs">
          <div className="font-mono-tabular text-amber-300">
            Deadline Rule: {config.filingDeadlineRule}
          </div>
          <p className="text-slate-300 leading-relaxed">{config.burdenSummary}</p>
        </div>

        {!finished && currentStep ? (
          <div className="mt-5 space-y-4">
            {/* Step Progress */}
            <div className="flex items-center justify-between text-xs font-mono-tabular">
              <span className="text-rose-300 font-semibold">
                Issue {currentStep.stepNumber} of {totalSteps}: {currentStep.doctrineTitle}
              </span>
              <span className="text-slate-400">
                Sustained Issues: {correctCount}/{totalSteps}
              </span>
            </div>

            <p className="text-sm text-white leading-relaxed">{currentStep.issuePrompt}</p>

            {/* Conflicting Record Contrast */}
            <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
              <div className="p-3.5 bg-[#19151d] border border-rose-500/30 rounded-lg">
                <div className="text-[11px] font-mono-tabular text-rose-300 mb-1">
                  Prosecution / Officer Assertion
                </div>
                <p className="text-xs text-slate-200 leading-relaxed">{currentStep.policeClaim}</p>
              </div>
              <div className="p-3.5 bg-[#121a24] border border-sky-500/30 rounded-lg">
                <div className="text-[11px] font-mono-tabular text-sky-300 mb-1">
                  Defense Evidentiary Record
                </div>
                <p className="text-xs text-slate-200 leading-relaxed">{currentStep.defenseCounter}</p>
              </div>
            </div>

            {/* Legal Argument Selection */}
            {!feedback ? (
              <div className="space-y-2.5">
                <div className="text-[11px] font-mono-tabular text-slate-400">
                  Select Controlling Fourth Amendment Argument ({currentStep.statuteCitation}):
                </div>
                <div className="space-y-2">
                  {currentStep.choices.map((choice) => (
                    <button
                      key={choice.id}
                      type="button"
                      onClick={() => {
                        audioEngine.playUiClick('soft');
                        setSelectedChoiceId(choice.id);
                      }}
                      className={`w-full text-left p-3 text-xs leading-relaxed rounded-lg border transition-colors cursor-pointer ${
                        selectedChoiceId === choice.id
                          ? 'bg-amber-400/15 border-amber-400 text-amber-100'
                          : 'bg-[#141925] border-slate-800 text-slate-300 hover:border-slate-600'
                      }`}
                    >
                      {choice.label}
                    </button>
                  ))}
                </div>
                <div className="flex justify-end pt-2">
                  <button
                    type="button"
                    disabled={!selectedChoiceId}
                    onClick={handleSubmitChoice}
                    className="px-4 py-2 text-xs font-semibold bg-rose-500 hover:bg-rose-400 disabled:opacity-40 text-white rounded-md transition-colors cursor-pointer"
                  >
                    Argue Suppression Issue
                  </button>
                </div>
              </div>
            ) : (
              <div className="space-y-3">
                <div
                  className={`p-3.5 rounded-lg border flex items-start gap-2.5 text-xs leading-relaxed ${
                    feedback.isCorrect
                      ? 'bg-emerald-950/40 border-emerald-500/40 text-emerald-200'
                      : 'bg-rose-950/40 border-rose-500/40 text-rose-200'
                  }`}
                >
                  {feedback.isCorrect ? (
                    <CheckCircle2 className="w-4 h-4 text-emerald-400 shrink-0 mt-0.5" />
                  ) : (
                    <XCircle className="w-4 h-4 text-rose-400 shrink-0 mt-0.5" />
                  )}
                  <div>
                    <div className="font-semibold mb-0.5">
                      {feedback.isCorrect ? 'ISSUE SUSTAINED' : 'ISSUE OVERRULED'}
                    </div>
                    <p>{feedback.explanation}</p>
                  </div>
                </div>
                <div className="flex justify-end">
                  <button
                    type="button"
                    onClick={handleAdvance}
                    className="px-4 py-2 text-xs font-semibold bg-amber-400 hover:bg-amber-300 text-[#0c0f16] rounded-md cursor-pointer"
                  >
                    {stepIdx + 1 >= totalSteps ? 'Hear Pretrial Suppression Ruling' : 'Next Fourth Amendment Issue'}
                  </button>
                </div>
              </div>
            )}
          </div>
        ) : (
          /* Final Pretrial Ruling Screen */
          <div className="mt-5 space-y-4">
            <div
              className={`p-4 rounded-lg border flex items-start gap-3 ${
                passedMotion
                  ? 'bg-emerald-950/35 border-emerald-500/40'
                  : 'bg-rose-950/35 border-rose-500/40'
              }`}
            >
              {passedMotion ? (
                <ShieldCheck className="w-6 h-6 text-emerald-400 shrink-0 mt-0.5" />
              ) : (
                <Gavel className="w-6 h-6 text-rose-400 shrink-0 mt-0.5" />
              )}
              <div>
                <h3 className="font-display text-lg font-semibold text-white">
                  {passedMotion
                    ? `PRETRIAL MOTION GRANTED (${config.statuteCode})`
                    : `PRETRIAL MOTION DENIED WITHOUT PREJUDICE (${correctCount}/${totalSteps})`}
                </h3>
                <p className="text-xs text-slate-200 mt-1 leading-relaxed">
                  {passedMotion
                    ? `Hon. Catherine Vance finds the prosecution failed to meet its Fourth Amendment burden (${correctCount}/${totalSteps} constitutional grounds sustained). All tainted search fruits listed below are suppressed before trial (+15 Judicial Credibility).`
                    : `You sustained ${correctCount} of ${totalSteps} Fourth Amendment arguments (at least 2 required). Review the police vs. defense record contrast and retry before trial, or proceed to preserve your appellate record.`}
                </p>
              </div>
            </div>

            {passedMotion && (
              <div className="p-4 bg-[#141925] border border-slate-800 rounded-lg">
                <div className="text-xs font-semibold text-amber-300 mb-2">
                  Suppressed Evidence Excluded Under Pretrial Order:
                </div>
                <ul className="space-y-1.5 text-xs text-slate-300">
                  {config.taintedItems.map((item, idx) => (
                    <li key={idx} className="flex items-start gap-2">
                      <span className="text-emerald-400 font-mono-tabular">✓</span>
                      <span>{item}</span>
                    </li>
                  ))}
                </ul>
              </div>
            )}

            <div className="flex flex-wrap items-center justify-end gap-2.5 pt-2">
              {!passedMotion && (
                <button
                  type="button"
                  onClick={() => {
                    setStepIdx(0);
                    setSelectedChoiceId(null);
                    setFeedback(null);
                    setCorrectCount(0);
                    setFinished(false);
                  }}
                  className="px-4 py-2 text-xs font-medium bg-[#171d2b] hover:bg-[#21293d] text-slate-200 border border-slate-700 rounded-md cursor-pointer"
                >
                  Re-Argue Suppression Motion
                </button>
              )}
              {startTrialAfterFinish ? (
                <button
                  type="button"
                  onClick={() => onComplete(passedMotion, true)}
                  className="px-4 py-2 text-xs font-semibold bg-emerald-500 hover:bg-emerald-400 text-[#07140e] rounded-md cursor-pointer"
                >
                  Proceed to Dept. 402 Trial
                </button>
              ) : (
                <button
                  type="button"
                  onClick={() => onComplete(passedMotion, false)}
                  className="px-4 py-2 text-xs font-semibold bg-amber-400 hover:bg-amber-300 text-[#0c0f16] rounded-md cursor-pointer"
                >
                  Save Pretrial Ruling &amp; Continue
                </button>
              )}
            </div>
          </div>
        )}
      </div>
    </div>
  );
}
