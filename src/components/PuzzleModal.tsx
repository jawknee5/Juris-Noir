import { CheckCircle2, Delete, KeyRound, Lock, ScanEye, Unlock, X, XCircle } from 'lucide-react';
import { useEffect, useState } from 'react';
import { ClueItem, PuzzleConfig } from '../types/legal';
import { audioEngine } from '../utils/audioEngine';

interface PuzzleModalProps {
  puzzle: PuzzleConfig | null;
  discoveredClues: Record<string, boolean>;
  allClues: ClueItem[];
  alreadySolved: boolean;
  onSolve: (puzzleId: string) => void;
  onClose: () => void;
}

export function PuzzleModal({
  puzzle,
  discoveredClues,
  allClues,
  alreadySolved,
  onSolve,
  onClose
}: PuzzleModalProps) {
  const [codeInput, setCodeInput] = useState('');
  const [dialSelections, setDialSelections] = useState<number[]>([0, 0, 0]);
  const [errorMsg, setErrorMsg] = useState<string | null>(null);
  const [solvedJustNow, setSolvedJustNow] = useState(false);

  useEffect(() => {
    if (puzzle) {
      setCodeInput('');
      setDialSelections((puzzle.dialSlots ?? []).map(() => 0));
      setErrorMsg(null);
      setSolvedJustNow(alreadySolved);
    }
  }, [puzzle, alreadySolved]);

  if (!puzzle) return null;

  const relevantClues = allClues.filter((c) => puzzle.requiredClueIds.includes(c.id));
  const missingClues = relevantClues.filter((c) => !discoveredClues[c.id]);

  const handleDigit = (d: string) => {
    if (solvedJustNow) return;
    audioEngine.playUiClick('soft');
    setErrorMsg(null);
    setCodeInput((prev) => (prev.length < 4 ? prev + d : prev));
  };

  const handleKeypadSubmit = () => {
    if (codeInput === puzzle.targetCode) {
      audioEngine.playBriefSuccess();
      setSolvedJustNow(true);
      setErrorMsg(null);
      onSolve(puzzle.id);
    } else {
      audioEngine.playObjectionSting(false);
      setErrorMsg('Invalid cipher code. Inspect both UV clues in this stage and combine their 2-digit fragments.');
    }
  };

  const handleDialSubmit = () => {
    const slots = puzzle.dialSlots ?? [];
    const allMatch = slots.every((slot, idx) => dialSelections[idx] === slot.correctIndex);
    if (allMatch) {
      audioEngine.playBriefSuccess();
      setSolvedJustNow(true);
      setErrorMsg(null);
      onSolve(puzzle.id);
    } else {
      audioEngine.playObjectionSting(false);
      setErrorMsg('Combination mismatch. Review your Vault UV clues and statutory deadlines in the Case Dossier.');
    }
  };

  return (
    <div className="fixed inset-0 z-40 flex items-center justify-center p-4 bg-black/80">
      <div className="w-full max-w-3xl bg-[#0e121b] border border-amber-500/40 rounded-xl shadow-2xl p-6 text-[#ece8df]">
        <div className="flex items-start justify-between gap-4 pb-4 border-b border-slate-800">
          <div>
            <div className="flex items-center gap-2 text-[11px] font-mono-tabular text-amber-400 mb-1">
              {solvedJustNow ? <Unlock className="w-4 h-4 text-emerald-400" /> : <Lock className="w-4 h-4" />}
              <span>{puzzle.subtitle}</span>
            </div>
            <h2 className="font-display text-xl font-semibold text-white">{puzzle.title}</h2>
          </div>
          <button
            type="button"
            onClick={onClose}
            aria-label="Close puzzle"
            className="p-2 text-slate-400 hover:text-white rounded-md hover:bg-slate-800 cursor-pointer"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        <p className="mt-4 text-xs text-slate-200 leading-relaxed">{puzzle.prompt}</p>

        <div className="grid grid-cols-1 md:grid-cols-2 gap-5 mt-5">
          {/* Left: Interactive Lock Mechanism */}
          <div className="bg-[#141925] border border-slate-800 rounded-lg p-4 flex flex-col justify-between">
            {solvedJustNow ? (
              <div className="py-6 text-center space-y-3">
                <CheckCircle2 className="w-12 h-12 text-emerald-400 mx-auto" />
                <div className="font-display text-lg font-semibold text-emerald-300">
                  LOCK DISENGAGED
                </div>
                <p className="text-xs text-slate-300 leading-relaxed">{puzzle.rewardSummary}</p>
                <button
                  type="button"
                  onClick={onClose}
                  className="mt-2 px-5 py-2 text-xs font-semibold bg-emerald-500 hover:bg-emerald-400 text-[#07140e] rounded-md cursor-pointer"
                >
                  Continue &amp; Confront Gatekeeper
                </button>
              </div>
            ) : puzzle.lockType === 'keypad' ? (
              <div className="space-y-3">
                <div className="px-4 py-3 bg-[#090c12] border border-amber-500/35 rounded-md text-center font-mono-tabular text-2xl tracking-[0.45em] text-amber-300">
                  {(codeInput + '____').slice(0, 4)}
                </div>
                <div className="grid grid-cols-3 gap-2">
                  {['1', '2', '3', '4', '5', '6', '7', '8', '9', 'CLR', '0', 'DEL'].map((key) => (
                    <button
                      key={key}
                      type="button"
                      onClick={() => {
                        if (key === 'CLR') {
                          setCodeInput('');
                          setErrorMsg(null);
                        } else if (key === 'DEL') {
                          setCodeInput((p) => p.slice(0, -1));
                        } else {
                          handleDigit(key);
                        }
                      }}
                      className="py-2.5 text-sm font-mono-tabular font-semibold bg-[#1c2333] hover:bg-[#263047] border border-slate-700 rounded-md text-white cursor-pointer flex items-center justify-center"
                    >
                      {key === 'DEL' ? <Delete className="w-4 h-4" /> : key}
                    </button>
                  ))}
                </div>
                <button
                  type="button"
                  disabled={codeInput.length < 4}
                  onClick={handleKeypadSubmit}
                  className="w-full py-2.5 text-xs font-semibold bg-amber-400 hover:bg-amber-300 disabled:opacity-40 text-[#0c0f16] rounded-md flex items-center justify-center gap-2 cursor-pointer"
                >
                  <KeyRound className="w-4 h-4" />
                  <span>Unlock Security Gate</span>
                </button>
              </div>
            ) : (
              <div className="space-y-3">
                {(puzzle.dialSlots ?? []).map((slot, sIdx) => (
                  <div key={slot.label} className="space-y-1">
                    <div className="text-[11px] font-mono-tabular text-amber-300">{slot.label}</div>
                    <select
                      value={dialSelections[sIdx] ?? 0}
                      onChange={(e) => {
                        audioEngine.playUiClick('tab');
                        const val = Number(e.target.value);
                        setDialSelections((prev) => prev.map((v, i) => (i === sIdx ? val : v)));
                      }}
                      className="w-full px-3 py-2 text-xs bg-[#0b0e16] border border-slate-700 rounded-md text-slate-100 focus:border-amber-400 focus:outline-none"
                    >
                      {slot.choices.map((c, cIdx) => (
                        <option key={c} value={cIdx}>
                          {c}
                        </option>
                      ))}
                    </select>
                  </div>
                ))}
                <button
                  type="button"
                  onClick={handleDialSubmit}
                  className="w-full mt-2 py-2.5 text-xs font-semibold bg-amber-400 hover:bg-amber-300 text-[#0c0f16] rounded-md flex items-center justify-center gap-2 cursor-pointer"
                >
                  <Unlock className="w-4 h-4" />
                  <span>Disengage Safe Bolts</span>
                </button>
              </div>
            )}

            {errorMsg && (
              <div className="mt-3 p-2.5 bg-rose-950/50 border border-rose-500/40 rounded text-[11px] text-rose-200 flex items-start gap-2">
                <XCircle className="w-4 h-4 text-rose-400 shrink-0 mt-0.5" />
                <span>{errorMsg}</span>
              </div>
            )}
          </div>

          {/* Right: Discovered Clues & Cipher Notes */}
          <div className="bg-[#121621] border border-slate-800 rounded-lg p-4 space-y-3">
            <div className="flex items-center justify-between text-xs font-semibold text-sky-300">
              <span className="flex items-center gap-1.5">
                <ScanEye className="w-4 h-4" />
                <span>Stage Clue Fragments ({relevantClues.length - missingClues.length}/{relevantClues.length})</span>
              </span>
            </div>

            <div className="space-y-2.5 max-h-60 overflow-y-auto pr-1">
              {relevantClues.map((clue) => {
                const found = Boolean(discoveredClues[clue.id]);
                return (
                  <div
                    key={clue.id}
                    className={`p-3 rounded-md border text-xs ${
                      found
                        ? 'bg-[#171d2c] border-violet-500/40 text-slate-200'
                        : 'bg-[#0e1118] border-slate-800 text-slate-500'
                    }`}
                  >
                    <div className="flex items-center justify-between gap-2 font-semibold">
                      <span className={found ? 'text-amber-300' : 'text-slate-500'}>{clue.title}</span>
                      <span className="font-mono-tabular text-[11px] px-1.5 py-0.5 rounded bg-violet-950/60 text-violet-300">
                        {found ? `CODE: ${clue.codeFragment}` : 'UNSCANNED'}
                      </span>
                    </div>
                    <p className="mt-1 text-[11px] leading-relaxed">
                      {found ? clue.uvHint : 'Locate this glowing Clue Terminal in the 3D scene and scan with UV Light [V] + Click / [E].'}
                    </p>
                  </div>
                );
              })}
            </div>

            {missingClues.length === 0 && (
              <div className="p-2.5 bg-amber-950/35 border border-amber-500/35 rounded text-[11px] text-amber-200 font-mono-tabular">
                Deduction Hint: {puzzle.hintFormula}
              </div>
            )}
          </div>
        </div>
      </div>
    </div>
  );
}
