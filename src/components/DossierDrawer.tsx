import {
  AlertTriangle,
  BookOpen,
  Calculator,
  Check,
  Download,
  ExternalLink,
  FileCheck2,
  FileText,
  ScanEye,
  Search,
  Upload,
  X
} from 'lucide-react';
import { ChangeEvent, DragEvent, useEffect, useRef, useState } from 'react';
import { CAMPAIGNS, STATUTES_DATABASE } from '../data/campaigns';
import {
  AnalyzedDocumentResult,
  CampaignId,
  EvidenceItem,
  Jurisdiction,
  LegalSearchHit,
  PracticeArea
} from '../types/legal';
import {
  ProceduralRuleType,
  calculateProceduralDeadline,
  evaluateCriminalCourtTier,
  evaluateVenueThreshold
} from '../utils/deadlineCalculator';
import {
  analyzeLegalDocumentText,
  extractReadableTextFromFile,
  SAMPLE_DOCUMENTS
} from '../utils/documentAnalyzer';
import { audioEngine } from '../utils/audioEngine';

export type DossierTab = 'exhibits' | 'statutes' | 'calculator' | 'analyzer' | 'brief';

export interface BriefPartyMeta {
  filerName: string;
  filerAddress: string;
  plaintiffName: string;
  defendantName: string;
  reliefRequested: string;
}

interface DossierDrawerProps {
  open: boolean;
  activeTab: DossierTab;
  onChangeTab: (tab: DossierTab) => void;
  onClose: () => void;
  campaignId: CampaignId;
  evidence: EvidenceItem[];
  onToggleUvReveal: (evidenceId: string) => void;
  onAddUploadedExhibit: (exhibit: EvidenceItem) => void;
  selectedStatuteIds: string[];
  onToggleStatuteForBrief: (statuteId: string) => void;
  onSelectCampaignStatutes: (jur: Jurisdiction, area: PracticeArea) => void;
  caseNotes: string;
  onChangeCaseNotes: (notes: string) => void;
  briefMeta: BriefPartyMeta;
  onChangeBriefMeta: (meta: BriefPartyMeta) => void;
  focusedExhibitId?: string | null;
  onFocusExhibit?: (exhibitId: string) => void;
}

export function DossierDrawer({
  open,
  activeTab,
  onChangeTab,
  onClose,
  campaignId,
  evidence,
  onToggleUvReveal,
  onAddUploadedExhibit,
  selectedStatuteIds,
  onToggleStatuteForBrief,
  onSelectCampaignStatutes,
  caseNotes,
  onChangeCaseNotes,
  briefMeta,
  onChangeBriefMeta,
  focusedExhibitId,
  onFocusExhibit
}: DossierDrawerProps) {
  const activeCampaign = CAMPAIGNS[campaignId];
  const jurisdiction = activeCampaign.jurisdiction;
  const practiceArea = activeCampaign.practiceArea;

  // Statute search & live CourtListener lookup state (locked strictly to active campaign)
  const [statuteQuery, setStatuteQuery] = useState('');
  const [liveResults, setLiveResults] = useState<LegalSearchHit[]>([]);
  const [liveLoading, setLiveLoading] = useState(false);
  const [liveError, setLiveError] = useState<string | null>(null);

  // Deadline & Court Evaluator state (locked strictly to active campaign)
  const [calcRule, setCalcRule] = useState<ProceduralRuleType>(
    practiceArea === 'criminal'
      ? 'CRIM_SUPPRESS_MOTION'
      : jurisdiction === 'CA'
      ? 'UD_ANSWER'
      : 'NV_PAY_OR_QUIT'
  );
  const [anchorDate, setAnchorDate] = useState('2026-12-14');
  const [serviceOffset, setServiceOffset] = useState(0);

  const [venueAmount, setVenueAmount] = useState(activeCampaign.disputedAmount || 9450);
  const [partyType, setPartyType] = useState<'individual' | 'business'>('individual');
  const [offenseLevel, setOffenseLevel] = useState<
    'infraction' | 'misdemeanor' | 'gross_misdemeanor' | 'felony'
  >(campaignId === 'NV_CRIMINAL' ? 'misdemeanor' : 'felony');
  const [trialModePref, setTrialModePref] = useState<'bench' | 'jury'>('jury');

  // Document Analyzer state & Exhibit refs
  const [analysisResult, setAnalysisResult] = useState<AnalyzedDocumentResult | null>(null);
  const [analyzing, setAnalyzing] = useState(false);
  const exhibitRefs = useRef<Record<string, HTMLDivElement | null>>({});

  // Auto-scroll to focused/clicked exhibit when opening Dossier
  useEffect(() => {
    if (!open || activeTab !== 'exhibits' || !focusedExhibitId) return;
    const timer = window.setTimeout(() => {
      exhibitRefs.current[focusedExhibitId]?.scrollIntoView({
        behavior: 'smooth',
        block: 'center'
      });
    }, 60);
    return () => clearTimeout(timer);
  }, [open, activeTab, focusedExhibitId]);

  // Reset campaign-specific research UI & rule defaults when switching campaign
  useEffect(() => {
    setStatuteQuery('');
    setLiveResults([]);
    setLiveError(null);
    setAnalysisResult(null);
    setServiceOffset(0);
    setOffenseLevel(campaignId === 'NV_CRIMINAL' ? 'misdemeanor' : 'felony');
    setCalcRule(
      practiceArea === 'criminal'
        ? 'CRIM_SUPPRESS_MOTION'
        : jurisdiction === 'CA'
        ? 'UD_ANSWER'
        : 'NV_PAY_OR_QUIT'
    );
    if (activeCampaign.disputedAmount > 0) {
      setVenueAmount(activeCampaign.disputedAmount);
    }
  }, [activeCampaign.disputedAmount, campaignId, jurisdiction, practiceArea]);

  if (!open) return null;

  const campaignStatutes = STATUTES_DATABASE.filter(
    (st) => st.jurisdiction === jurisdiction && st.practiceArea === practiceArea
  );

  const filteredStatutes = campaignStatutes.filter((st) => {
    if (!statuteQuery.trim()) return true;
    const q = statuteQuery.toLowerCase();
    return (
      st.code.toLowerCase().includes(q) ||
      st.title.toLowerCase().includes(q) ||
      st.summary.toLowerCase().includes(q) ||
      st.courtTier.toLowerCase().includes(q) ||
      st.tags.some((t) => t.includes(q))
    );
  });

  const handleLiveSearch = async () => {
    const fallbackQuery =
      practiceArea === 'criminal'
        ? jurisdiction === 'NV'
          ? 'NRS 178.556 179.085 speedy trial'
          : 'Penal Code 1538.5 suppression'
        : jurisdiction === 'NV'
        ? 'NRS 40.253 eviction'
        : 'CCP 437c summary judgment';
    const q = statuteQuery.trim() || fallbackQuery;
    setLiveLoading(true);
    setLiveError(null);
    try {
      const resp = await fetch(
        `/api/legal-search?q=${encodeURIComponent(q)}&jurisdiction=${encodeURIComponent(
          jurisdiction
        )}&practiceArea=${encodeURIComponent(practiceArea)}`
      );
      if (!resp.ok) throw new Error('Search service unavailable');
      const data = await resp.json();
      setLiveResults(data.hits || []);
    } catch {
      setLiveError('Unable to reach live precedent endpoint; showing local statutory database.');
      setLiveResults([]);
    } finally {
      setLiveLoading(false);
    }
  };

  const deadlineCalc = calculateProceduralDeadline(jurisdiction, calcRule, anchorDate, serviceOffset);
  const venueCalc = evaluateVenueThreshold(jurisdiction, venueAmount, partyType);
  const criminalCalc = evaluateCriminalCourtTier(jurisdiction, offenseLevel, trialModePref);

  const campaignContext = { campaignId, jurisdiction, practiceArea };

  const handleFile = async (file: File) => {
    setAnalyzing(true);
    try {
      const text = await extractReadableTextFromFile(file);
      const result = analyzeLegalDocumentText(file.name, text, campaignContext);
      setAnalysisResult(result);
      onAddUploadedExhibit(result.generatedExhibit);
    } finally {
      setAnalyzing(false);
    }
  };

  const handleFileInput = (e: ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (file) handleFile(file);
  };

  const handleDrop = (e: DragEvent<HTMLDivElement>) => {
    e.preventDefault();
    const file = e.dataTransfer.files?.[0];
    if (file) handleFile(file);
  };

  const activeSampleConfig: {
    key: 'CA_PACKET' | 'NV_PACKET' | 'CA_CRIMINAL_PACKET' | 'NV_CRIMINAL_PACKET';
    label: string;
  } =
    campaignId === 'CA_CRIMINAL'
      ? { key: 'CA_CRIMINAL_PACKET', label: 'Load Sample CA Criminal Packet (§ 1538.5 / Morales)' }
      : campaignId === 'NV_CRIMINAL'
      ? { key: 'NV_CRIMINAL_PACKET', label: 'Load Sample NV Criminal Packet (Fernley BWC / TPO)' }
      : campaignId === 'NV_CIVIL'
      ? { key: 'NV_PACKET', label: 'Load Sample NV Civil Summary Packet (NRS 40.253)' }
      : { key: 'CA_PACKET', label: 'Load Sample CA Civil Packet (AB 2347 / AB 2049)' };

  const loadSample = () => {
    const sample = SAMPLE_DOCUMENTS[activeSampleConfig.key];
    const result = analyzeLegalDocumentText(sample.name, sample.content, campaignContext);
    setAnalysisResult(result);
    onAddUploadedExhibit(result.generatedExhibit);
  };

  return (
    <div className="fixed inset-0 z-30 flex items-center justify-center p-4 bg-black/75">
      <div className="w-full max-w-5xl h-[86vh] flex flex-col bg-[#0e121b] border border-amber-500/30 rounded-xl shadow-2xl overflow-hidden text-[#ece8df]">
        {/* Header */}
        <div className="flex flex-wrap items-center justify-between gap-4 px-6 py-4 bg-[#121723] border-b border-slate-800">
          <div>
            <h2 className="font-display text-xl font-semibold text-white">
              Case Dossier &amp; Legal Research Terminal
            </h2>
            <p className="text-xs text-slate-400 mt-0.5">
              {activeCampaign.courtName} · {practiceArea === 'criminal' ? 'Criminal (Pretrial · Bench · Jury)' : 'Civil & Eviction'}
            </p>
          </div>
          <button
            type="button"
            onClick={onClose}
            aria-label="Close Case Dossier"
            className="p-2 text-slate-400 hover:text-white rounded-md hover:bg-slate-800 cursor-pointer"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        {/* Segmented Tab Bar */}
        <div className="flex items-center gap-2 px-6 py-3 bg-[#10141f] border-b border-slate-800 overflow-x-auto">
          {[
            { id: 'exhibits' as DossierTab, label: 'Exhibits & UV Forensics', icon: ScanEye },
            { id: 'statutes' as DossierTab, label: 'Statutes & Precedent', icon: BookOpen },
            { id: 'calculator' as DossierTab, label: 'Deadline & Court Calc', icon: Calculator },
            { id: 'analyzer' as DossierTab, label: 'Document Analyzer', icon: FileText },
            { id: 'brief' as DossierTab, label: 'Legal Brief PDF', icon: FileCheck2 }
          ].map((tab) => {
            const Icon = tab.icon;
            const active = activeTab === tab.id;
            return (
              <button
                key={tab.id}
                type="button"
                onClick={() => {
                  audioEngine.playPaperRustle();
                  onChangeTab(tab.id);
                }}
                className={`flex items-center gap-2 px-3.5 py-2 text-xs font-medium rounded-md transition-colors whitespace-nowrap shrink-0 cursor-pointer ${
                  active
                    ? 'bg-amber-400 text-[#0c0f16]'
                    : 'bg-[#171d2b] text-slate-300 hover:text-white'
                }`}
              >
                <Icon className="w-3.5 h-3.5" aria-hidden="true" />
                <span>{tab.label}</span>
              </button>
            );
          })}
        </div>

        {/* Scrollable Content Body */}
        <div className="flex-1 overflow-y-auto p-6">
          {/* TAB 1: EXHIBITS */}
          {activeTab === 'exhibits' && (
            <div className="space-y-4">
              <p className="text-xs text-slate-400">
                Collect exhibits for {activeCampaign.title} in Stage 1 (Midnight Alley) and Stage 2 (Records Vault), or upload filings in Document Analyzer. Run UV Forensics to uncover hidden defects before {activeCampaign.courtName}.
              </p>
              <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                {evidence.map((item) => {
                  const isFocused = focusedExhibitId === item.id;
                  return (
                    <div
                      key={item.id}
                      ref={(el) => {
                        exhibitRefs.current[item.id] = el;
                      }}
                      className={`p-4 rounded-lg border transition-all ${
                        isFocused
                          ? 'bg-[#1a2234] border-amber-400 ring-2 ring-amber-400/60'
                          : item.collected
                          ? 'bg-[#151b28] border-amber-500/35'
                          : 'bg-[#11151f] border-slate-800 opacity-75'
                      }`}
                    >
                      <div className="flex items-start justify-between gap-3">
                        <div>
                          <div className="text-[11px] font-mono-tabular text-slate-400">
                            Stage {item.level} · {item.category} · {item.authenticity}
                          </div>
                          <h3 className="font-display text-base font-semibold text-white mt-0.5">
                            {item.title}
                          </h3>
                        </div>
                        <span
                          className={`text-xs font-mono-tabular shrink-0 ${
                            isFocused ? 'text-amber-300 font-semibold' : 'text-amber-300'
                          }`}
                        >
                          {isFocused ? 'Selected Exhibit' : item.collected ? 'Collected' : 'Uncollected'}
                        </span>
                      </div>

                    <p className="text-xs text-slate-300 mt-2.5 leading-relaxed">
                      {item.collected
                        ? item.summary
                        : 'Locate and click this exhibit pedestal in the 3D scene to log it into your Case Dossier.'}
                    </p>

                    <div className="mt-3 text-[11px] font-mono-tabular text-sky-300">
                      Authority: {item.statuteRef}
                    </div>

                    {item.collected && (
                      <div className="mt-3 pt-3 border-t border-slate-800">
                        {item.uvRevealed ? (
                          <div className="p-2.5 bg-violet-950/50 border border-violet-500/40 rounded text-xs text-violet-200">
                            {item.uvSecret}
                          </div>
                        ) : (
                          <button
                            type="button"
                            onClick={() => onToggleUvReveal(item.id)}
                            className="flex items-center gap-1.5 px-3 py-1.5 text-xs font-medium bg-violet-600 hover:bg-violet-500 text-white rounded transition-colors cursor-pointer"
                          >
                            <ScanEye className="w-3.5 h-3.5" aria-hidden="true" />
                            <span>Run UV Forensic Scan</span>
                          </button>
                        )}
                      </div>
                    )}
                    </div>
                  );
                })}
              </div>
            </div>
          )}

          {/* TAB 2: STATUTES & LIVE COURT SEARCH */}
          {activeTab === 'statutes' && (
            <div className="space-y-6">
              <div className="flex flex-wrap items-center justify-between gap-3">
                <div className="text-xs font-mono-tabular text-amber-300">
                  {jurisdiction === 'CA' ? 'California' : 'Nevada'}{' '}
                  {practiceArea === 'criminal' ? 'Criminal' : 'Civil'} Authorities · {activeCampaign.courtTier}
                </div>

                <div className="flex-1 min-w-[240px] flex items-center gap-2">
                  <div className="relative flex-1">
                    <Search className="w-4 h-4 text-slate-400 absolute left-3 top-1/2 -translate-y-1/2" />
                    <input
                      type="text"
                      value={statuteQuery}
                      onChange={(e) => setStatuteQuery(e.target.value)}
                      placeholder={
                        campaignId === 'NV_CRIMINAL'
                          ? 'Search NRS 200.485, 174.235, 50.085, 52.015, Andersen...'
                          : campaignId === 'CA_CRIMINAL'
                          ? 'Search PC § 1538.5, Morales, Trombetta, PC § 1054.1...'
                          : campaignId === 'NV_CIVIL'
                          ? 'Search NRS 40.253, NRS 118A.242, NRS 73.010, NRS 4.370...'
                          : 'Search AB 2347, AB 2049, Civ. Code § 1950.5, CCP § 116.220...'
                      }
                      className="w-full pl-9 pr-3 py-2 text-xs bg-[#161c28] text-white border border-slate-700 rounded-md focus:outline-none focus:border-amber-400"
                    />
                  </div>
                  <button
                    type="button"
                    onClick={handleLiveSearch}
                    disabled={liveLoading}
                    className="px-4 py-2 text-xs font-semibold bg-sky-500 hover:bg-sky-400 disabled:opacity-60 text-[#07111a] rounded-md whitespace-nowrap cursor-pointer"
                  >
                    {liveLoading ? 'Searching...' : 'Search Case Law'}
                  </button>
                </div>
              </div>

              {/* Live CourtListener / Public Precedent Results */}
              {(liveResults.length > 0 || liveError) && (
                <div className="p-4 bg-[#131926] border border-sky-500/30 rounded-lg space-y-3">
                  <div className="flex items-center justify-between">
                    <h3 className="text-sm font-semibold text-sky-300">
                      Precedent &amp; Statutory Lookup Results
                    </h3>
                    <span className="text-[11px] font-mono-tabular text-slate-400">
                      {liveResults.length} matches
                    </span>
                  </div>
                  {liveError && <p className="text-xs text-amber-300">{liveError}</p>}
                  <div className="space-y-2.5">
                    {liveResults.map((hit) => (
                      <div key={hit.id} className="p-3 bg-[#0e121b] border border-slate-800 rounded-md">
                        <div className="flex items-start justify-between gap-3">
                          <div>
                            <div className="text-xs font-semibold text-white">{hit.caseName}</div>
                            <div className="text-[11px] font-mono-tabular text-slate-400 mt-0.5">
                              {hit.citation} · {hit.court} · {hit.dateFiled} · {hit.source}
                            </div>
                          </div>
                          {hit.url && (
                            <a
                              href={hit.url}
                              target="_blank"
                              rel="noreferrer"
                              className="flex items-center gap-1 text-xs text-sky-400 hover:text-sky-300 shrink-0"
                            >
                              <span>Open</span>
                              <ExternalLink className="w-3 h-3" />
                            </a>
                          )}
                        </div>
                        <p className="text-xs text-slate-300 mt-2 leading-relaxed">{hit.snippet}</p>
                      </div>
                    ))}
                  </div>
                </div>
              )}

              {/* Local Verified Statute Cards */}
              <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                {filteredStatutes.map((st) => {
                  const cited = selectedStatuteIds.includes(st.id);
                  return (
                    <div
                      key={st.id}
                      className={`p-4 rounded-lg border ${
                        cited ? 'bg-[#171d2c] border-emerald-500/40' : 'bg-[#141925] border-slate-800'
                      }`}
                    >
                      <div className="flex items-start justify-between gap-2">
                        <div className="text-[11px] font-mono-tabular text-amber-400">
                          {st.jurisdiction} {st.courtTier} ({st.practiceArea === 'criminal' ? 'Criminal' : 'Civil'}) · {st.code}
                        </div>
                        <button
                          type="button"
                          onClick={() => {
                            audioEngine.playUiClick('confirm');
                            onToggleStatuteForBrief(st.id);
                          }}
                          className={`flex items-center gap-1 px-2.5 py-1 text-[11px] font-medium rounded border transition-colors cursor-pointer shrink-0 ${
                            cited
                              ? 'bg-emerald-500/20 text-emerald-300 border-emerald-500/40'
                              : 'bg-[#0e121b] text-slate-300 border-slate-700 hover:border-amber-400/50'
                          }`}
                        >
                          {cited && <Check className="w-3 h-3" aria-hidden="true" />}
                          <span>{cited ? 'Cited in Brief' : 'Cite in Brief'}</span>
                        </button>
                      </div>
                      <h3 className="font-display text-base font-semibold text-white mt-1">{st.title}</h3>
                      <p className="text-xs text-slate-300 mt-2 leading-relaxed">{st.summary}</p>
                      {(st.monetaryCap || st.deadlineRule) && (
                        <div className="mt-3 text-[11px] font-mono-tabular text-sky-300">
                          {[st.monetaryCap, st.deadlineRule].filter(Boolean).join(' · ')}
                        </div>
                      )}
                      <div className="mt-3 p-2.5 bg-amber-950/35 border border-amber-500/25 rounded text-xs text-amber-200 flex items-start gap-2">
                        <AlertTriangle className="w-4 h-4 text-amber-400 shrink-0 mt-0.5" />
                        <span>{st.trapWarning}</span>
                      </div>
                    </div>
                  );
                })}
              </div>
            </div>
          )}

          {/* TAB 3: DEADLINE & COURT EVALUATOR (Active Campaign Only) */}
          {activeTab === 'calculator' && (
            <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
              {/* Statutory Deadline Calculator */}
              <div className="p-5 bg-[#141925] border border-slate-800 rounded-lg space-y-4">
                <h3 className="font-display text-lg font-semibold text-white">
                  {jurisdiction === 'CA' ? 'California' : 'Nevada'}{' '}
                  {practiceArea === 'criminal' ? 'Criminal' : 'Civil'} Deadline Calculator
                </h3>
                <div className="grid grid-cols-2 gap-3">
                  <div>
                    <label className="block text-xs text-slate-400 mb-1">Active Jurisdiction</label>
                    <div className="w-full px-3 py-2 text-xs bg-[#0e121b] text-amber-300 border border-slate-800 rounded-md">
                      {jurisdiction === 'CA'
                        ? `California (${practiceArea === 'criminal' ? 'Penal Code' : 'CCP / Civ. Code'})`
                        : `Nevada (NRS ${practiceArea === 'criminal' ? 'Criminal' : 'Civil'})`}
                    </div>
                  </div>
                  <div>
                    <label className="block text-xs text-slate-400 mb-1">Anchor / Hearing Date</label>
                    <input
                      type="date"
                      value={anchorDate}
                      onChange={(e) => setAnchorDate(e.target.value)}
                      className="w-full px-3 py-2 text-xs font-mono-tabular bg-[#0e121b] text-white border border-slate-700 rounded-md"
                    />
                  </div>
                </div>

                <div>
                  <label className="block text-xs text-slate-400 mb-1">Statutory Rule</label>
                  <select
                    value={calcRule}
                    onChange={(e) => setCalcRule(e.target.value as ProceduralRuleType)}
                    className="w-full px-3 py-2 text-xs bg-[#0e121b] text-white border border-slate-700 rounded-md"
                  >
                    {jurisdiction === 'CA' && practiceArea === 'criminal' && (
                      <>
                        <option value="CRIM_SUPPRESS_MOTION">PC § 1538.5 Motion to Suppress Notice (10 Court Days Prior)</option>
                        <option value="CRIM_PRELIM">PC § 859b Felony Preliminary Hearing (10 Court Days)</option>
                        <option value="CRIM_SPEEDY_MISD">PC § 1382 Misdemeanor Speedy Trial (30/45 Days)</option>
                        <option value="CRIM_SPEEDY_FELONY">PC § 1382 Felony Speedy Trial (60 Days)</option>
                      </>
                    )}
                    {jurisdiction === 'CA' && practiceArea === 'civil' && (
                      <>
                        <option value="UD_ANSWER">AB 2347 Unlawful Detainer Answer (10 Court Days)</option>
                        <option value="MSJ_NOTICE">AB 2049 Summary Judgment Cutoff (81 Calendar Days)</option>
                        <option value="DEPOSIT_RETURN">Civ. Code § 1950.5 Deposit Return (21 Days)</option>
                      </>
                    )}
                    {jurisdiction === 'NV' && practiceArea === 'criminal' && (
                      <>
                        <option value="CRIM_SUPPRESS_MOTION">NRS 179.085 District/Justice Suppression Motion (15 Days Prior)</option>
                        <option value="CRIM_PRELIM">NRS 171.196 Justice Court Preliminary Hearing (15 Days)</option>
                        <option value="CRIM_SPEEDY_FELONY">NRS 178.556 District/Justice Speedy Trial (60 Days)</option>
                      </>
                    )}
                    {jurisdiction === 'NV' && practiceArea === 'civil' && (
                      <>
                        <option value="NV_PAY_OR_QUIT">NRS 40.253 7-Day Pay-or-Quit / Tenant Affidavit</option>
                        <option value="DEPOSIT_RETURN">NRS 118A.242 Security Deposit Return (30 Days)</option>
                        <option value="MSJ_NOTICE">JCRCP/NRCP 56 Dispositive Motion</option>
                      </>
                    )}
                  </select>
                </div>

                {calcRule === 'MSJ_NOTICE' && practiceArea === 'civil' && (
                  <div>
                    <label className="block text-xs text-slate-400 mb-1">Service Method Extension</label>
                    <select
                      value={serviceOffset}
                      onChange={(e) => setServiceOffset(Number(e.target.value))}
                      className="w-full px-3 py-2 text-xs bg-[#0e121b] text-white border border-slate-700 rounded-md"
                    >
                      <option value={0}>Personal Service (+0 days)</option>
                      <option value={2}>Electronic Service (+2 court days approx.)</option>
                      {jurisdiction === 'CA' && (
                        <option value={5}>California Mail Service (+5 calendar days)</option>
                      )}
                    </select>
                  </div>
                )}

                <div className="p-4 bg-[#0e121b] border border-amber-500/30 rounded-lg space-y-2">
                  <div className="text-[11px] font-mono-tabular text-amber-400">{deadlineCalc.statute}</div>
                  <div className="text-sm font-semibold text-white">{deadlineCalc.ruleTitle}</div>
                  <div className="text-2xl font-mono-tabular font-semibold text-emerald-300">
                    {deadlineCalc.dueDate}
                  </div>
                  <p className="text-xs text-slate-300">{deadlineCalc.breakdown}</p>
                  <p className="text-xs text-amber-200 pt-1">{deadlineCalc.warning}</p>
                </div>
              </div>

              {/* Court Tier Evaluator (Locked to Active Campaign Jurisdiction & Track) */}
              <div className="p-5 bg-[#141925] border border-slate-800 rounded-lg space-y-4">
                <div className="flex items-center justify-between gap-2">
                  <h3 className="font-display text-lg font-semibold text-white">
                    {jurisdiction === 'CA' ? 'CA' : 'NV'} Court Tier &amp; Trial Mode Evaluator
                  </h3>
                  <span className="text-[11px] font-mono-tabular text-amber-300">
                    {practiceArea === 'criminal' ? 'Criminal Docket' : 'Civil Docket'}
                  </span>
                </div>

                {practiceArea === 'criminal' ? (
                  <>
                    <div className="grid grid-cols-2 gap-3">
                      <div>
                        <label className="block text-xs text-slate-400 mb-1">Offense Classification</label>
                        <select
                          value={offenseLevel}
                          onChange={(e) =>
                            setOffenseLevel(
                              e.target.value as 'infraction' | 'misdemeanor' | 'gross_misdemeanor' | 'felony'
                            )
                          }
                          className="w-full px-3 py-2 text-xs bg-[#0e121b] text-white border border-slate-700 rounded-md"
                        >
                          <option value="infraction">Infraction / Citation</option>
                          <option value="misdemeanor">Misdemeanor</option>
                          {jurisdiction === 'NV' && (
                            <option value="gross_misdemeanor">Gross Misdemeanor (NV)</option>
                          )}
                          <option value="felony">Felony</option>
                        </select>
                      </div>
                      <div>
                        <label className="block text-xs text-slate-400 mb-1">Trial Proceeding</label>
                        <select
                          value={trialModePref}
                          onChange={(e) => setTrialModePref(e.target.value as 'bench' | 'jury')}
                          className="w-full px-3 py-2 text-xs bg-[#0e121b] text-white border border-slate-700 rounded-md"
                        >
                          <option value="jury">
                            {jurisdiction === 'NV' && offenseLevel === 'misdemeanor'
                              ? 'Andersen Jury Trial'
                              : '12-Person Jury Trial'}
                          </option>
                          <option value="bench">Bench Trial (Judge Only)</option>
                        </select>
                      </div>
                    </div>

                    <div className="p-4 bg-[#0e121b] border border-rose-500/35 rounded-lg space-y-2.5">
                      <div className="text-xs font-mono-tabular text-rose-300">{criminalCalc.statuteAnchor}</div>
                      <div className="text-base font-semibold text-white">{criminalCalc.courtName}</div>
                      <p className="text-xs text-slate-300">
                        <strong className="text-amber-300">Pretrial Path:</strong> {criminalCalc.pretrialPath}
                      </p>
                      <p className="text-xs text-emerald-200">
                        <strong className="text-emerald-300">Bench vs. Jury:</strong> {criminalCalc.trialModeSummary}
                      </p>
                    </div>

                    <div className="text-xs text-slate-400 pt-2 border-t border-slate-800">
                      {jurisdiction === 'CA'
                        ? 'California: Unified Superior Court hears all infractions (bench), misdemeanors & felonies (12-juror or waived bench).'
                        : 'Nevada: Justice Court tries misdemeanors (bench / Andersen jury) & felony prelims; District Court conducts felony bench/jury trials.'}
                    </div>
                  </>
                ) : (
                  <>
                    <div className="grid grid-cols-2 gap-3">
                      <div>
                        <label className="block text-xs text-slate-400 mb-1">Claim Amount (USD)</label>
                        <input
                          type="number"
                          min={0}
                          step={50}
                          value={venueAmount}
                          onChange={(e) => setVenueAmount(Number(e.target.value) || 0)}
                          className="w-full px-3 py-2 text-xs font-mono-tabular bg-[#0e121b] text-white border border-slate-700 rounded-md"
                        />
                      </div>
                      <div>
                        <label className="block text-xs text-slate-400 mb-1">Filing Party Type</label>
                        <select
                          value={partyType}
                          onChange={(e) => setPartyType(e.target.value as 'individual' | 'business')}
                          className="w-full px-3 py-2 text-xs bg-[#0e121b] text-white border border-slate-700 rounded-md"
                        >
                          <option value="individual">Natural Person / Individual</option>
                          <option value="business">Corporation / LLC</option>
                        </select>
                      </div>
                    </div>

                    <div className="p-4 bg-[#0e121b] border border-sky-500/30 rounded-lg space-y-2.5">
                      <div className="text-xs font-mono-tabular text-sky-400">
                        {jurisdiction === 'CA' ? 'Cal. CCP §§ 116.220 / 85' : 'Nev. NRS 73.010 / 4.370'}
                      </div>
                      <div className="text-base font-semibold text-white">{venueCalc.recommendedCourt}</div>
                      <p className="text-xs text-slate-300">{venueCalc.attorneyAllowed}</p>
                      <p className="text-xs text-amber-200">{venueCalc.filingWarning}</p>
                    </div>

                    <div className="text-xs text-slate-400 pt-2 border-t border-slate-800">
                      {jurisdiction === 'CA'
                        ? 'California Superior Ct: $12,500 Small Claims · $6,250 Business · $35,000 Limited Civil'
                        : 'Nevada: $10,000 Justice Small Claims · $15,000 Justice Civil · >$15,000 District Court'}
                    </div>
                  </>
                )}
              </div>
            </div>
          )}

          {/* TAB 4: DOCUMENT ANALYZER (Active Campaign Sample & Rules Only) */}
          {activeTab === 'analyzer' && (
            <div className="space-y-6">
              <div
                onDragOver={(e) => e.preventDefault()}
                onDrop={handleDrop}
                className="p-6 border-2 border-dashed border-slate-700 hover:border-amber-400/70 rounded-xl bg-[#131824] text-center transition-colors"
              >
                <Upload className="w-8 h-8 text-amber-400 mx-auto mb-2" aria-hidden="true" />
                <h3 className="font-display text-base font-semibold text-white">
                  {practiceArea === 'criminal'
                    ? `Upload ${jurisdiction === 'CA' ? 'California' : 'Nevada'} Criminal Complaint, Police Report, or Discovery File`
                    : `Upload ${jurisdiction === 'CA' ? 'California' : 'Nevada'} Eviction Notice, Service Log, or Deposit Ledger`}
                </h3>
                <p className="text-xs text-slate-400 mt-1">
                  Drag and drop .txt, .csv, .json, .md, or .pdf files to audit against{' '}
                  {jurisdiction === 'CA' ? 'California Superior Court' : 'Nevada Justice & District Court'}{' '}
                  rules and import directly into your {activeCampaign.title} dossier.
                </p>

                <div className="mt-4 flex flex-wrap items-center justify-center gap-2.5">
                  <label className="px-4 py-2 text-xs font-semibold bg-amber-400 hover:bg-amber-300 text-[#0c0f16] rounded-md cursor-pointer">
                    <span>{analyzing ? 'Analyzing...' : 'Select File'}</span>
                    <input
                      type="file"
                      accept=".txt,.csv,.json,.md,.pdf"
                      onChange={handleFileInput}
                      className="hidden"
                    />
                  </label>
                  <button
                    type="button"
                    onClick={loadSample}
                    className={`px-3.5 py-2 text-xs font-medium border rounded-md cursor-pointer ${
                      practiceArea === 'criminal'
                        ? 'bg-[#221822] hover:bg-[#312131] text-rose-200 border-rose-500/40'
                        : 'bg-[#1a2233] hover:bg-[#232d42] text-slate-200 border-slate-700'
                    }`}
                  >
                    {activeSampleConfig.label}
                  </button>
                </div>
              </div>

              {analysisResult && (
                <div className="p-5 bg-[#141925] border border-amber-500/35 rounded-lg space-y-4">
                  <div className="flex flex-wrap items-center justify-between gap-2 pb-3 border-b border-slate-800">
                    <div>
                      <div className="text-[11px] font-mono-tabular text-emerald-400">
                        Exhibit Added · Track: {analysisResult.detectedPracticeArea.toUpperCase()}
                      </div>
                      <h4 className="font-display text-base font-semibold text-white">
                        {analysisResult.fileName}
                      </h4>
                    </div>
                    <div className="text-xs font-mono-tabular text-amber-300">
                      Jurisdiction: {analysisResult.detectedJurisdiction} · {analysisResult.venueRecommendation}
                    </div>
                  </div>

                  <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                    <div>
                      <div className="text-xs font-semibold text-sky-300 mb-1.5">Detected Statutory Deadlines</div>
                      <ul className="space-y-1 text-xs text-slate-300">
                        {analysisResult.detectedDeadlines.map((d, i) => (
                          <li key={i}>• {d}</li>
                        ))}
                      </ul>
                    </div>
                    <div>
                      <div className="text-xs font-semibold text-amber-300 mb-1.5">Evidentiary &amp; Constitutional Flags</div>
                      <ul className="space-y-1 text-xs text-amber-200">
                        {analysisResult.riskFlags.map((f, i) => (
                          <li key={i}>• {f}</li>
                        ))}
                      </ul>
                    </div>
                  </div>

                  {analysisResult.detectedAmounts.length > 0 && (
                    <div className="text-xs font-mono-tabular text-slate-300">
                      Detected Monetary Figures:{' '}
                      {analysisResult.detectedAmounts.map((a) => `$${a.toLocaleString()}`).join(', ')}
                    </div>
                  )}

                  <div className="p-3 bg-[#0e121b] border border-slate-800 rounded text-xs font-mono-tabular text-slate-400">
                    {analysisResult.excerpt}
                  </div>

                  {onFocusExhibit && (
                    <div className="flex justify-end">
                      <button
                        type="button"
                        onClick={() => {
                          audioEngine.playPaperRustle();
                          onFocusExhibit(analysisResult.generatedExhibit.id);
                          onChangeTab('exhibits');
                        }}
                        className="px-4 py-2 text-xs font-semibold bg-amber-400 hover:bg-amber-300 text-[#0c0f16] rounded-md transition-colors cursor-pointer"
                      >
                        View Added Document in Exhibits
                      </button>
                    </div>
                  )}
                </div>
              )}
            </div>
          )}

          {/* TAB 5: LEGAL BRIEF PDF COMPILER */}
          {activeTab === 'brief' && (() => {
            const collectedExhibits = evidence.filter((e) => e.collected);
            const selectedStatutes = campaignStatutes.filter((s) => selectedStatuteIds.includes(s.id));

            const handleDownloadPdf = async () => {
              audioEngine.playBriefSuccess();
              const { generateCourtBriefPdf } = await import('../utils/pdfBriefGenerator');
              generateCourtBriefPdf({
                jurisdiction,
                practiceArea,
                courtTier: activeCampaign.courtTier,
                caseNumber: activeCampaign.caseNumber,
                courtName: activeCampaign.courtName,
                caseTitle: activeCampaign.title,
                filerName: briefMeta.filerName,
                filerAddress: briefMeta.filerAddress,
                plaintiffName: briefMeta.plaintiffName,
                defendantName: briefMeta.defendantName,
                disputedAmount: activeCampaign.disputedAmount,
                disputedLabel: activeCampaign.disputedLabel,
                reliefRequested: briefMeta.reliefRequested,
                caseNotes,
                exhibits: evidence,
                selectedStatutes
              });
            };

            return (
              <div className="grid grid-cols-1 lg:grid-cols-12 gap-6">
                {/* Left Column: Filing Details, Case Notes & Statute Selection */}
                <div className="lg:col-span-7 space-y-5">
                  <div className="p-5 bg-[#141925] border border-slate-800 rounded-lg space-y-3.5">
                    <div className="flex items-center justify-between gap-2">
                      <h3 className="font-display text-base font-semibold text-white">
                        {jurisdiction === 'CA'
                          ? `California 28-Line Pleading Header (CRC 2.111 · ${practiceArea === 'criminal' ? 'Criminal' : 'Civil'})`
                          : `Nevada ${activeCampaign.courtTier} Pleading Header (${practiceArea === 'criminal' ? 'Criminal' : 'Civil'})`}
                      </h3>
                      <span className="text-[11px] font-mono-tabular text-amber-300">
                        {activeCampaign.caseNumber}
                      </span>
                    </div>

                    <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                      <div>
                        <label className="block text-xs text-slate-400 mb-1">Pro Se Filer Name</label>
                        <input
                          type="text"
                          value={briefMeta.filerName}
                          onChange={(e) => onChangeBriefMeta({ ...briefMeta, filerName: e.target.value })}
                          className="w-full px-3 py-2 text-xs bg-[#0e121b] text-white border border-slate-700 rounded-md focus:outline-none focus:border-amber-400"
                        />
                      </div>
                      <div>
                        <label className="block text-xs text-slate-400 mb-1">Mailing Address &amp; Contact</label>
                        <input
                          type="text"
                          value={briefMeta.filerAddress}
                          onChange={(e) => onChangeBriefMeta({ ...briefMeta, filerAddress: e.target.value })}
                          className="w-full px-3 py-2 text-xs bg-[#0e121b] text-white border border-slate-700 rounded-md focus:outline-none focus:border-amber-400"
                        />
                      </div>
                      <div>
                        <label className="block text-xs text-slate-400 mb-1">
                          {practiceArea === 'criminal' ? 'Prosecuting Authority / State' : 'Plaintiff / Moving Party'}
                        </label>
                        <input
                          type="text"
                          value={briefMeta.plaintiffName}
                          onChange={(e) => onChangeBriefMeta({ ...briefMeta, plaintiffName: e.target.value })}
                          className="w-full px-3 py-2 text-xs bg-[#0e121b] text-white border border-slate-700 rounded-md focus:outline-none focus:border-amber-400"
                        />
                      </div>
                      <div>
                        <label className="block text-xs text-slate-400 mb-1">Defendant / Respondent</label>
                        <input
                          type="text"
                          value={briefMeta.defendantName}
                          onChange={(e) => onChangeBriefMeta({ ...briefMeta, defendantName: e.target.value })}
                          className="w-full px-3 py-2 text-xs bg-[#0e121b] text-white border border-slate-700 rounded-md focus:outline-none focus:border-amber-400"
                        />
                      </div>
                    </div>

                    <div>
                      <label className="block text-xs text-slate-400 mb-1">
                        Case Notes &amp; Factual Proffer (Included in Section IV)
                      </label>
                      <textarea
                        rows={4}
                        value={caseNotes}
                        onChange={(e) => onChangeCaseNotes(e.target.value)}
                        placeholder={
                          practiceArea === 'criminal'
                            ? jurisdiction === 'NV'
                              ? 'Record BWC 25LY43787 withholding, expired Ring link, missing EXIF metadata, and Dec 17 / TPO impeachment dates...'
                              : 'Record Holloway vs. Thorne pat-search contradiction, unlogged book safe items, landline serial check, and Morales creek facts...'
                            : jurisdiction === 'NV'
                            ? 'Record 7-judicial-day notice math, Tenant Affidavit filing date, and 30-day deposit accounting audit...'
                            : 'Record UD-105 service defects, 81-day MSJ cutoff math, and 21-day Civ. Code § 1950.5 deposit accounting...'
                        }
                        className="w-full px-3 py-2 text-xs bg-[#0e121b] text-white border border-slate-700 rounded-md focus:outline-none focus:border-amber-400 leading-relaxed"
                      />
                    </div>

                    <div>
                      <label className="block text-xs text-slate-400 mb-1">
                        Prayer for Relief (Optional Override)
                      </label>
                      <textarea
                        rows={2}
                        value={briefMeta.reliefRequested}
                        onChange={(e) => onChangeBriefMeta({ ...briefMeta, reliefRequested: e.target.value })}
                        placeholder={
                          practiceArea === 'criminal'
                            ? `Leave blank to auto-generate ${jurisdiction} suppression, exclusion, & acquittal relief...`
                            : `Leave blank to auto-generate ${jurisdiction} eviction dismissal & statutory restitution relief...`
                        }
                        className="w-full px-3 py-2 text-xs bg-[#0e121b] text-white border border-slate-700 rounded-md focus:outline-none focus:border-amber-400"
                      />
                    </div>
                  </div>

                  {/* Statutory Authorities Selector (Active Campaign Only) */}
                  <div className="p-5 bg-[#141925] border border-slate-800 rounded-lg space-y-3">
                    <div className="flex items-center justify-between gap-2">
                      <h3 className="font-display text-base font-semibold text-white">
                        Selected {jurisdiction} {practiceArea === 'criminal' ? 'Criminal' : 'Civil'} Statutes ({selectedStatutes.length})
                      </h3>
                      <button
                        type="button"
                        onClick={() => onSelectCampaignStatutes(jurisdiction, practiceArea)}
                        className="px-2.5 py-1 text-[11px] font-medium text-amber-300 bg-[#0e121b] border border-amber-500/30 hover:border-amber-400 rounded cursor-pointer"
                      >
                        Select All {jurisdiction} {practiceArea === 'criminal' ? 'Criminal' : 'Civil'}
                      </button>
                    </div>
                    <div className="grid grid-cols-1 sm:grid-cols-2 gap-2 max-h-48 overflow-y-auto pr-1">
                      {campaignStatutes.map((st) => {
                        const checked = selectedStatuteIds.includes(st.id);
                        return (
                          <button
                            key={st.id}
                            type="button"
                            onClick={() => onToggleStatuteForBrief(st.id)}
                            className={`text-left p-2.5 rounded border text-xs transition-colors cursor-pointer ${
                              checked
                                ? 'bg-emerald-500/15 border-emerald-500/45 text-emerald-100'
                                : 'bg-[#0e121b] border-slate-800 text-slate-300 hover:border-slate-600'
                            }`}
                          >
                            <div className="flex items-center justify-between gap-2">
                              <span className="font-mono-tabular text-[11px] text-amber-300 truncate">
                                {st.code}
                              </span>
                              {checked && <Check className="w-3.5 h-3.5 text-emerald-400 shrink-0" />}
                            </div>
                            <div className="font-medium mt-0.5 truncate">{st.title}</div>
                          </button>
                        );
                      })}
                    </div>
                  </div>
                </div>

                {/* Right Column: Live Court Format Preview & Download CTA */}
                <div className="lg:col-span-5 flex flex-col justify-between p-5 bg-[#141925] border border-amber-500/30 rounded-lg space-y-4">
                  <div className="space-y-3">
                    <div className="flex items-center justify-between">
                      <h3 className="font-display text-base font-semibold text-white">
                        Filing Packet Preview
                      </h3>
                      <span className="text-[11px] font-mono-tabular text-emerald-300">
                        {collectedExhibits.length} Exhibits · {selectedStatutes.length} Statutes
                      </span>
                    </div>

                    {/* Simulated Pleading Paper Sheet */}
                    <div className="p-4 bg-[#f5f0e6] text-[#1a1d24] rounded border border-amber-900/25 font-serif text-[11px] leading-snug space-y-2.5 max-h-[360px] overflow-y-auto shadow-inner">
                      <div className="border-b border-slate-400 pb-2">
                        <div className="font-bold">{briefMeta.filerName || 'Self-Represented Litigant'}</div>
                        <div>{briefMeta.filerAddress || 'Address on File with Clerk'}</div>
                        <div className="italic">
                          {jurisdiction === 'CA' ? 'In Pro Per' : 'In Proper Person'}
                        </div>
                      </div>

                      <div className="text-center font-bold uppercase tracking-wide py-1">
                        {activeCampaign.courtName}
                      </div>

                      <div className="grid grid-cols-2 gap-2 border-y border-slate-400 py-2">
                        <div>
                          <div className="font-bold">{briefMeta.plaintiffName}</div>
                          <div className="text-[10px]">vs.</div>
                          <div className="font-bold">{briefMeta.defendantName}</div>
                        </div>
                        <div className="border-l border-slate-400 pl-2 text-[10px]">
                          <div className="font-bold">Case No. {activeCampaign.caseNumber}</div>
                          <div>
                            {practiceArea === 'criminal'
                              ? 'PRETRIAL SUPPRESSION, BENCH & JURY BRIEF'
                              : 'TRIAL BRIEF & POINTS OF AUTHORITIES'}
                          </div>
                          <div>{activeCampaign.disputedLabel}</div>
                        </div>
                      </div>

                      <div>
                        <div className="font-bold text-center">II. CONTROLLING STATUTES</div>
                        {selectedStatutes.length === 0 ? (
                          <div className="italic text-slate-600">Select statutes on the left to include citations.</div>
                        ) : (
                          <ul className="list-disc pl-4 space-y-0.5">
                            {selectedStatutes.map((s) => (
                              <li key={s.id}>
                                <strong>{s.code}</strong>: {s.title}
                              </li>
                            ))}
                          </ul>
                        )}
                      </div>

                      <div>
                        <div className="font-bold text-center">III. 3D INVENTORY EXHIBITS ({collectedExhibits.length})</div>
                        {collectedExhibits.length === 0 ? (
                          <div className="italic text-slate-600">No 3D exhibits collected yet.</div>
                        ) : (
                          <ul className="list-disc pl-4 space-y-0.5">
                            {collectedExhibits.map((ex, i) => (
                              <li key={ex.id}>
                                <strong>Ex. {i + 1}:</strong> {ex.title} ({ex.authenticity})
                                {ex.uvRevealed ? ` — UV: ${ex.uvSecret}` : ''}
                              </li>
                            ))}
                          </ul>
                        )}
                      </div>

                      <div>
                        <div className="font-bold text-center">IV. CASE NOTES</div>
                        <p className="whitespace-pre-wrap text-[10px]">
                          {caseNotes.trim() || 'Add notes in the editor to embed your factual proffer.'}
                        </p>
                      </div>
                    </div>
                  </div>

                  <button
                    type="button"
                    onClick={handleDownloadPdf}
                    className="w-full flex items-center justify-center gap-2 py-3 px-4 text-sm font-semibold bg-emerald-500 hover:bg-emerald-400 text-[#07150e] rounded-md transition-colors cursor-pointer"
                  >
                    <Download className="w-4 h-4" aria-hidden="true" />
                    <span>Download {jurisdiction} {practiceArea === 'criminal' ? 'Criminal' : 'Civil'} Brief (.pdf)</span>
                  </button>
                </div>
              </div>
            );
          })()}
        </div>
      </div>
    </div>
  );
}
