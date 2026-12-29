import { CheckSquare, Scale, ShieldAlert, X } from 'lucide-react';
import { useEffect, useState } from 'react';
import { CAMPAIGNS } from '../data/campaigns';
import { CampaignId, PracticeArea } from '../types/legal';

interface OnboardingModalProps {
  open: boolean;
  activeCampaignId: CampaignId;
  onSelectCampaign: (campaignId: CampaignId) => void;
  onClose: () => void;
}

export function OnboardingModal({
  open,
  activeCampaignId,
  onSelectCampaign,
  onClose
}: OnboardingModalProps) {
  const activeCampaign = CAMPAIGNS[activeCampaignId];
  const [filterArea, setFilterArea] = useState<PracticeArea>(activeCampaign.practiceArea);

  useEffect(() => {
    setFilterArea(activeCampaign.practiceArea);
  }, [activeCampaign.practiceArea]);

  if (!open) return null;

  const visibleIds: CampaignId[] =
    filterArea === 'criminal'
      ? ['CA_CRIMINAL', 'NV_CRIMINAL']
      : ['CA_CIVIL', 'NV_CIVIL'];

  return (
    <div className="fixed inset-0 z-40 flex items-center justify-center p-4 bg-black/75">
      <div className="w-full max-w-4xl max-h-[90vh] overflow-y-auto bg-[#0f131c] border border-amber-500/30 rounded-xl shadow-2xl p-6 md:p-8 text-[#ece8df]">
        <div className="flex items-start justify-between gap-4 pb-5 border-b border-slate-800">
          <div>
            <div className="flex items-center gap-2 text-xs font-mono-tabular text-amber-400 mb-1.5">
              <Scale className="w-4 h-4" aria-hidden="true" />
              <span>PRO SE LITIGATION · DISTRICT, SUPERIOR &amp; JUSTICE COURTS</span>
            </div>
            <h1 className="font-display text-2xl md:text-3xl font-semibold text-[#f8f4ec]">
              Select Jurisdiction, Court &amp; Case Track
            </h1>
          </div>
          <button
            type="button"
            onClick={onClose}
            aria-label="Close briefing"
            className="p-2 text-slate-400 hover:text-white rounded-md hover:bg-slate-800 cursor-pointer"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        {/* Educational Disclaimer */}
        <div className="mt-5 p-4 bg-[#171c27] border border-amber-500/25 rounded-lg flex items-start gap-3">
          <ShieldAlert className="w-5 h-5 text-amber-400 shrink-0 mt-0.5" aria-hidden="true" />
          <div className="text-xs leading-relaxed text-slate-300">
            <strong className="text-amber-300">Educational Simulation Notice:</strong> Juris Noir teaches real California &amp; Nevada criminal and civil procedure across Superior, District, and Justice Courts—covering Pretrial motions (PC § 1538.5, NRS 179.085, AB 2049), Bench rulings, and 12-Person Jury trials alongside Small Claims and eviction deadlines. It does not constitute legal advice.
          </div>
        </div>

        {/* Practice Area Switcher (Civil vs Criminal) */}
        <div className="mt-5 flex flex-wrap items-center justify-between gap-3">
          <div className="flex items-center gap-1 p-1 bg-[#141925] border border-slate-800 rounded-lg">
            <button
              type="button"
              onClick={() => {
                setFilterArea('civil');
                if (activeCampaign.practiceArea !== 'civil') {
                  onSelectCampaign(activeCampaign.jurisdiction === 'NV' ? 'NV_CIVIL' : 'CA_CIVIL');
                }
              }}
              className={`px-4 py-2 text-xs font-semibold rounded-md transition-colors cursor-pointer ${
                filterArea === 'civil'
                  ? 'bg-amber-400 text-[#0c0f16]'
                  : 'text-slate-300 hover:text-white'
              }`}
            >
              Civil &amp; Eviction (CA / NV)
            </button>
            <button
              type="button"
              onClick={() => {
                setFilterArea('criminal');
                if (activeCampaign.practiceArea !== 'criminal') {
                  onSelectCampaign(activeCampaign.jurisdiction === 'NV' ? 'NV_CRIMINAL' : 'CA_CRIMINAL');
                }
              }}
              className={`px-4 py-2 text-xs font-semibold rounded-md transition-colors cursor-pointer ${
                filterArea === 'criminal'
                  ? 'bg-rose-500 text-white'
                  : 'text-slate-300 hover:text-white'
              }`}
            >
              Criminal Defense: Pretrial · Bench · Jury (CA / NV)
            </button>
          </div>
          <span className="text-[11px] font-mono-tabular text-slate-400">
            Active Track: {activeCampaign.courtTier} · {activeCampaign.trialProceedings.join(' -> ')}
          </span>
        </div>

        {/* Dual State Campaign Selector for Active Track */}
        <div className="grid grid-cols-1 md:grid-cols-2 gap-4 mt-4">
          {visibleIds.map((cid) => {
            const c = CAMPAIGNS[cid];
            const selected = activeCampaignId === cid;
            return (
              <button
                key={cid}
                type="button"
                onClick={() => onSelectCampaign(cid)}
                className={`text-left p-5 rounded-lg border transition-colors cursor-pointer ${
                  selected
                    ? c.practiceArea === 'criminal'
                      ? 'bg-[#21161f] border-rose-400'
                      : 'bg-[#1a202e] border-amber-400'
                    : 'bg-[#131722] border-slate-800 hover:border-slate-600'
                }`}
              >
                <div className="flex items-center justify-between gap-2 text-xs text-slate-400 font-mono-tabular mb-2">
                  <span>{c.jurisdiction === 'CA' ? 'CA Superior Court' : c.practiceArea === 'criminal' ? 'NV Justice Ct (Canal Twp)' : 'NV Justice Court'}</span>
                  <span>{c.caseNumber}</span>
                </div>
                <h2 className="font-display text-lg font-semibold text-white">{c.title}</h2>
                <p className={`text-xs mt-1 ${c.practiceArea === 'criminal' ? 'text-rose-300' : 'text-amber-300'}`}>
                  {c.subtitle}
                </p>
                <p className="text-xs text-slate-300 mt-3 leading-relaxed">{c.summary}</p>
                <div className="mt-3 pt-3 border-t border-slate-800 text-[11px] font-mono-tabular text-slate-400">
                  {c.disputedLabel} · Proceedings: {c.trialProceedings.join(' · ')}
                </div>
              </button>
            );
          })}
        </div>

        {/* Pro Se Readiness Checklist & Controls */}
        <div className="grid grid-cols-1 md:grid-cols-2 gap-6 mt-6 pt-6 border-t border-slate-800">
          <div>
            <h3 className="text-sm font-semibold text-amber-300 mb-3 flex items-center gap-2">
              <CheckSquare className="w-4 h-4" aria-hidden="true" />
              <span>Pro Se Readiness Checklist ({activeCampaign.jurisdiction} {activeCampaign.practiceArea === 'criminal' ? 'Criminal' : 'Civil'})</span>
            </h3>
            <ul className="space-y-2 text-xs text-slate-300">
              {activeCampaign.proSeChecklist.map((item, idx) => (
                <li key={idx} className="flex items-start gap-2">
                  <span className="font-mono-tabular text-amber-400">{idx + 1}.</span>
                  <span>{item}</span>
                </li>
              ))}
            </ul>
          </div>

          <div className="flex flex-col justify-between bg-[#131722] border border-slate-800 rounded-lg p-4">
            <div>
              <h3 className="text-sm font-semibold text-white mb-2">Field Investigation &amp; Combat Controls</h3>
              <ul className="space-y-1.5 text-xs text-slate-300">
                <li>Move / Sprint / Dodge: <span className="font-mono-tabular text-amber-300">W A S D · Shift · Space+WASD</span></li>
                <li>Interact &amp; Silent Takedown: <span className="font-mono-tabular text-amber-300">Space</span> (when close / behind enemy)</li>
                <li>Look Around / Orbit Camera: <span className="font-mono-tabular text-amber-300">Arrow Keys</span> or <span className="font-mono-tabular text-amber-300">Drag Canvas</span></li>
                <li>Flashlight, UV &amp; Sense: <span className="font-mono-tabular text-amber-300">F (Light) · V (UV) · X (Sense)</span></li>
                <li>Stealth &amp; Tactical: <span className="font-mono-tabular text-amber-300">C (Crouch) · G (Coin Lure) · ⌘ (Strobe) · Q (Cam)</span></li>
                <li className="pt-1 text-emerald-300 font-mono-tabular">
                  Xbox Pad: L-Stick Move · R-Stick Look · A Interact · B Dodge · X Lure · Y UV · LB Sense · RB Strobe · LT Light · RT Sprint · L3 Crouch · R3 Cam · Menu Dossier
                </li>
              </ul>
            </div>

            <button
              type="button"
              onClick={onClose}
              className="mt-5 w-full py-2.5 px-4 text-sm font-semibold text-[#0c0f16] bg-amber-400 hover:bg-amber-300 rounded-md transition-colors cursor-pointer"
            >
              Enter Simulation ({activeCampaign.title})
            </button>
          </div>
        </div>
      </div>
    </div>
  );
}
