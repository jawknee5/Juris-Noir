import { Scale } from 'lucide-react';
import { CourtTier, Jurisdiction, LevelId, PracticeArea } from '../types/legal';

interface TopStatusBarProps {
  caseTitle: string;
  caseNumber: string;
  jurisdiction: Jurisdiction;
  practiceArea: PracticeArea;
  courtTier: CourtTier;
  currentLevel: LevelId;
  collectedCount: number;
  totalEvidenceCount: number;
  credibility: number;
  onOpenBriefing: () => void;
}

const LEVEL_NAMES: Record<LevelId, string> = {
  1: 'Midnight Alley Scene',
  2: 'Courthouse Records Vault',
  3: 'Department 402 Trial'
};

export function TopStatusBar({
  caseTitle,
  caseNumber,
  jurisdiction,
  practiceArea,
  courtTier,
  currentLevel,
  collectedCount,
  totalEvidenceCount,
  credibility,
  onOpenBriefing
}: TopStatusBarProps) {
  return (
    <header className="fixed top-0 left-0 right-0 z-20 flex items-center justify-between gap-8 px-6 py-3 bg-[#0c0f16]/90 border-b border-amber-500/20 pointer-events-auto">
      {/* Zone 1: Single-line Wordmark */}
      <div className="flex items-center gap-2.5 shrink-0">
        <Scale className="w-4 h-4 text-amber-400" aria-hidden="true" />
        <span className="font-display text-base font-semibold tracking-tight text-[#f4efe4] whitespace-nowrap">
          Juris Noir
        </span>
      </div>

      {/* Zone 2: Unboxed Metadata Strip with typographic separators */}
      <div className="hidden md:flex items-center gap-3 text-xs text-slate-300 truncate">
        <span className="text-amber-300 font-medium truncate">{caseTitle}</span>
        <span aria-hidden="true" className="text-slate-600">·</span>
        <span className="font-mono-tabular text-slate-400 whitespace-nowrap">{caseNumber}</span>
        <span aria-hidden="true" className="text-slate-600">·</span>
        <span className="whitespace-nowrap">
          {jurisdiction} {courtTier} ({practiceArea === 'criminal' ? 'Criminal' : 'Civil'})
        </span>
        <span aria-hidden="true" className="text-slate-600">·</span>
        <span className="whitespace-nowrap">Stage {currentLevel}: {LEVEL_NAMES[currentLevel]}</span>
        <span aria-hidden="true" className="text-slate-600">·</span>
        <span className="font-mono-tabular whitespace-nowrap">
          Exhibits {collectedCount}/{totalEvidenceCount}
        </span>
        <span aria-hidden="true" className="text-slate-600">·</span>
        <span className="font-mono-tabular text-emerald-300 whitespace-nowrap">
          Credibility {credibility}%
        </span>
      </div>

      {/* Zone 3: Single Primary Action */}
      <div className="shrink-0">
        <button
          type="button"
          onClick={onOpenBriefing}
          className="px-4 py-1.5 text-xs font-medium text-[#0c0f16] bg-amber-400 hover:bg-amber-300 rounded-md transition-colors whitespace-nowrap shrink-0 cursor-pointer"
        >
          Case Briefing
        </button>
      </div>
    </header>
  );
}
