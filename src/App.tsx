/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { BossEncounterModal } from './components/BossEncounterModal';
import { BottomControlDock } from './components/BottomControlDock';
import { CourtroomTrialOverlay } from './components/CourtroomTrialOverlay';
import { CutsceneOverlay } from './components/CutsceneOverlay';
import { DialogueModal } from './components/DialogueModal';
import { BriefPartyMeta, DossierDrawer, DossierTab } from './components/DossierDrawer';
import { OnboardingModal } from './components/OnboardingModal';
import { PuzzleModal } from './components/PuzzleModal';
import { SuppressionChallengeModal } from './components/SuppressionChallengeModal';
import { TopStatusBar } from './components/TopStatusBar';
import { CAMPAIGNS, STATUTES_DATABASE } from './data/campaigns';
import {
  CutsceneId,
  CutsceneShot,
  getCutscenesForCampaign
} from './data/cutscenes';
import { CourtSceneEngine, MinimapSnapshot, PerspectiveMode, StealthStatus, TrialCameraPreset } from './three/CourtSceneEngine';
import {
  BossEncounterConfig,
  CampaignId,
  EvidenceItem,
  Jurisdiction,
  LevelId,
  NpcProfile,
  PuzzleConfig,
  TrialPhase,
  TrialStage
} from './types/legal';
import { audioEngine } from './utils/audioEngine';

const STORAGE_KEY = 'juris-noir-save-v2';

interface SavedState {
  campaignId?: CampaignId;
  jurisdiction?: Jurisdiction;
  collectedIds: Record<string, boolean>;
  uvRevealedIds: Record<string, boolean>;
  uploadedExhibits: EvidenceItem[];
  credibility: number;
  selectedStatuteIds?: string[];
  selectedStatutesByCampaign?: Record<string, string[]>;
  caseNotes?: string;
  caseNotesByCampaign?: Record<string, string>;
  briefMeta?: BriefPartyMeta;
  briefMetaByCampaign?: Record<string, BriefPartyMeta>;
  suppressionGrantedByCampaign?: Record<string, boolean>;
  suppressionAttemptedByCampaign?: Record<string, boolean>;
  discoveredClues?: Record<string, boolean>;
  solvedPuzzles?: Record<string, boolean>;
  defeatedBosses?: Record<string, boolean>;
}

function defaultBriefMeta(cid: CampaignId): BriefPartyMeta {
  switch (cid) {
    case 'CA_CRIMINAL':
      return {
        filerName: 'Mateo Cruz',
        filerAddress: '1084 Orchard Way #229, San Jose, CA 95126',
        plaintiffName: 'The People of the State of California',
        defendantName: 'Mateo Cruz',
        reliefRequested: ''
      };
    case 'NV_CRIMINAL':
      return {
        filerName: 'Dante Reyes',
        filerAddress: '412 Sagebrush Way, Fernley, NV 89408',
        plaintiffName: 'The State of Nevada',
        defendantName: 'Dante Reyes',
        reliefRequested: ''
      };
    case 'NV_CIVIL':
      return {
        filerName: 'Elena Vargas',
        filerAddress: '2840 Mojave Crest Dr #214, Las Vegas, NV 89109',
        plaintiffName: 'Elena Vargas',
        defendantName: 'Mojave Crest Holdings LLC',
        reliefRequested: ''
      };
    case 'CA_CIVIL':
    default:
      return {
        filerName: 'Maya Lin',
        filerAddress: '410 Harbor Ave, Apt 4B, San Diego, CA 92101',
        plaintiffName: 'Apex Harbor Properties LLC',
        defendantName: 'Maya Lin',
        reliefRequested: ''
      };
  }
}

function loadSavedState(): SavedState | null {
  try {
    const raw = localStorage.getItem(STORAGE_KEY) || localStorage.getItem('juris-noir-save-v1');
    if (!raw) return null;
    return JSON.parse(raw) as SavedState;
  } catch {
    return null;
  }
}

function resolveInitialCampaignId(saved: SavedState | null): CampaignId {
  if (saved?.campaignId && CAMPAIGNS[saved.campaignId]) return saved.campaignId;
  if (saved?.jurisdiction === 'NV') return 'NV_CIVIL';
  return 'CA_CIVIL';
}

function defaultStatuteIdsForCampaign(cid: CampaignId): string[] {
  const c = CAMPAIGNS[cid];
  return STATUTES_DATABASE.filter(
    (s) => s.jurisdiction === c.jurisdiction && s.practiceArea === c.practiceArea
  ).map((s) => s.id);
}

function buildInitialStatutesByCampaign(
  saved: SavedState | null,
  initialCid: CampaignId
): Record<string, string[]> {
  const map: Record<string, string[]> = {};
  (Object.keys(CAMPAIGNS) as CampaignId[]).forEach((cid) => {
    const allowed = new Set(defaultStatuteIdsForCampaign(cid));
    const savedList = saved?.selectedStatutesByCampaign?.[cid];
    if (Array.isArray(savedList)) {
      map[cid] = savedList.filter((id) => allowed.has(id));
    } else if (cid === initialCid && Array.isArray(saved?.selectedStatuteIds)) {
      map[cid] = saved.selectedStatuteIds.filter((id) => allowed.has(id));
    } else {
      map[cid] = Array.from(allowed);
    }
  });
  return map;
}

export default function App() {
  const saved = useMemo(() => loadSavedState(), []);
  const initialCampaignId = useMemo(() => resolveInitialCampaignId(saved), [saved]);

  const [campaignId, setCampaignId] = useState<CampaignId>(initialCampaignId);
  const [currentLevel, setCurrentLevel] = useState<LevelId>(1);
  const [uvActive, setUvActive] = useState(false);
  const [isMuted, setIsMuted] = useState(false);
  const [dockCollapsed, setDockCollapsed] = useState(false);
  const [cameraPreset, setCameraPreset] = useState<TrialCameraPreset>('explore');

  const [collectedIds, setCollectedIds] = useState<Record<string, boolean>>(saved?.collectedIds ?? {});
  const [uvRevealedIds, setUvRevealedIds] = useState<Record<string, boolean>>(saved?.uvRevealedIds ?? {});
  const [uploadedExhibits, setUploadedExhibits] = useState<EvidenceItem[]>(saved?.uploadedExhibits ?? []);
  const [credibility, setCredibility] = useState<number>(saved?.credibility ?? 55);
  const [selectedStatutesByCampaign, setSelectedStatutesByCampaign] = useState<
    Record<string, string[]>
  >(() => buildInitialStatutesByCampaign(saved, initialCampaignId));
  const [caseNotesByCampaign, setCaseNotesByCampaign] = useState<Record<string, string>>(() => ({
    ...(saved?.caseNotesByCampaign ?? {}),
    ...(!saved?.caseNotesByCampaign && saved?.caseNotes
      ? { [initialCampaignId]: saved.caseNotes }
      : {})
  }));
  const [briefMetaByCampaign, setBriefMetaByCampaign] = useState<
    Record<string, BriefPartyMeta>
  >(() => ({
    ...(saved?.briefMetaByCampaign ?? {}),
    ...(!saved?.briefMetaByCampaign && saved?.briefMeta
      ? { [initialCampaignId]: saved.briefMeta }
      : {})
  }));

  const [onboardingOpen, setOnboardingOpen] = useState(true);
  const [dossierOpen, setDossierOpen] = useState(false);
  const [dossierTab, setDossierTab] = useState<DossierTab>('exhibits');
  const [focusedExhibitId, setFocusedExhibitId] = useState<string | null>(null);
  const [activeNpc, setActiveNpc] = useState<NpcProfile | null>(null);
  const [trialActive, setTrialActive] = useState(false);
  const [hoverLabel, setHoverLabel] = useState<string | null>(null);
  const [toastMessage, setToastMessage] = useState<string | null>(null);
  const [contextLost, setContextLost] = useState(false);
  const [activeCutsceneId, setActiveCutsceneId] = useState<CutsceneId | null>(null);
  const [seenCutscenes, setSeenCutscenes] = useState<Record<string, boolean>>({});
  const [pendingStartTrialAfterCutscene, setPendingStartTrialAfterCutscene] = useState(false);
  const [suppressionGrantedByCampaign, setSuppressionGrantedByCampaign] = useState<
    Record<string, boolean>
  >(saved?.suppressionGrantedByCampaign ?? {});
  const [suppressionAttemptedByCampaign, setSuppressionAttemptedByCampaign] = useState<
    Record<string, boolean>
  >(saved?.suppressionAttemptedByCampaign ?? {});
  const [suppressionOpen, setSuppressionOpen] = useState(false);
  const [startTrialAfterSuppression, setStartTrialAfterSuppression] = useState(false);

  const [discoveredClues, setDiscoveredClues] = useState<Record<string, boolean>>(
    saved?.discoveredClues ?? {}
  );
  const [solvedPuzzles, setSolvedPuzzles] = useState<Record<string, boolean>>(
    saved?.solvedPuzzles ?? {}
  );
  const [defeatedBosses, setDefeatedBosses] = useState<Record<string, boolean>>(
    saved?.defeatedBosses ?? {}
  );
  const [activePuzzle, setActivePuzzle] = useState<PuzzleConfig | null>(null);
  const [activeBoss, setActiveBoss] = useState<BossEncounterConfig | null>(null);
  const [pendingBossAfterCutscene, setPendingBossAfterCutscene] = useState<BossEncounterConfig | null>(null);
  const [playerHud, setPlayerHud] = useState<{
    crouching: boolean;
    sprinting: boolean;
    strobeReady: boolean;
    flashlightActive: boolean;
    coinReady: boolean;
    senseActive: boolean;
    hiddenInCover: boolean;
    stamina: number;
    suspicion: number;
    stealthStatus: StealthStatus;
    lightExposure: number;
    nearestAction: string | null;
    perspective: PerspectiveMode;
    gamepadConnected: boolean;
    minimap: MinimapSnapshot;
  }>({
    crouching: false,
    sprinting: false,
    strobeReady: true,
    flashlightActive: false,
    coinReady: true,
    senseActive: false,
    hiddenInCover: false,
    stamina: 100,
    suspicion: 0,
    stealthStatus: 'HIDDEN',
    lightExposure: 20,
    nearestAction: null,
    perspective: 'third_person',
    gamepadConnected: false,
    minimap: {
      player: { x: 0, z: 6.4, yaw: Math.PI },
      enemies: [],
      hideSpots: [],
      checkpoints: [],
      objectives: []
    }
  });
  const [bypassPromptLevel, setBypassPromptLevel] = useState<LevelId | null>(null);
  const [bustedOpen, setBustedOpen] = useState(false);

  // Trigger Fail/Mistrial Checkpoint when Credibility hits 0
  useEffect(() => {
    if (credibility <= 0 && !activeCutsceneId && !bustedOpen) {
      setActiveBoss(null);
      setActivePuzzle(null);
      setTrialActive(false);
      engineRef.current?.setBossEncounterPos(null);
      setBustedOpen(true);
    }
  }, [activeCutsceneId, bustedOpen, credibility]);

  const canvasMountRef = useRef<HTMLDivElement | null>(null);
  const engineRef = useRef<CourtSceneEngine | null>(null);
  const toastTimerRef = useRef<number | null>(null);

  const activeCampaign = CAMPAIGNS[campaignId];
  const jurisdiction = activeCampaign.jurisdiction;
  const practiceArea = activeCampaign.practiceArea;

  const selectedStatuteIds = useMemo(() => {
    const allowed = new Set(defaultStatuteIdsForCampaign(campaignId));
    const list = selectedStatutesByCampaign[campaignId] ?? Array.from(allowed);
    return list.filter((id) => allowed.has(id));
  }, [campaignId, selectedStatutesByCampaign]);

  const caseNotes = caseNotesByCampaign[campaignId] ?? '';
  const briefMeta = useMemo(
    () => briefMetaByCampaign[campaignId] ?? defaultBriefMeta(campaignId),
    [briefMetaByCampaign, campaignId]
  );

  const mergedEvidence = useMemo<EvidenceItem[]>(() => {
    const campaignItems = activeCampaign.evidence.map((ev) => ({
      ...ev,
      collected: Boolean(collectedIds[ev.id]),
      uvRevealed: Boolean(uvRevealedIds[ev.id])
    }));
    const relevantUploads = uploadedExhibits.filter((u) =>
      u.campaignId
        ? u.campaignId === campaignId
        : u.jurisdiction === jurisdiction && (u.practiceArea ?? practiceArea) === practiceArea
    );
    return [...campaignItems, ...relevantUploads];
  }, [
    activeCampaign.evidence,
    campaignId,
    collectedIds,
    jurisdiction,
    practiceArea,
    uploadedExhibits,
    uvRevealedIds
  ]);

  const collectedCount = useMemo(
    () => mergedEvidence.filter((e) => e.collected).length,
    [mergedEvidence]
  );

  // Persist progress in localStorage
  useEffect(() => {
    try {
      const payload: SavedState = {
        campaignId,
        jurisdiction,
        collectedIds,
        uvRevealedIds,
        uploadedExhibits,
        credibility,
        selectedStatutesByCampaign,
        caseNotesByCampaign,
        briefMetaByCampaign,
        suppressionGrantedByCampaign,
        suppressionAttemptedByCampaign,
        discoveredClues,
        solvedPuzzles,
        defeatedBosses
      };
      localStorage.setItem(STORAGE_KEY, JSON.stringify(payload));
    } catch {
      // Ignore storage quota errors
    }
  }, [
    briefMetaByCampaign,
    campaignId,
    caseNotesByCampaign,
    collectedIds,
    credibility,
    defeatedBosses,
    discoveredClues,
    jurisdiction,
    selectedStatutesByCampaign,
    solvedPuzzles,
    suppressionAttemptedByCampaign,
    suppressionGrantedByCampaign,
    uploadedExhibits,
    uvRevealedIds
  ]);

  const showToast = useCallback((msg: string) => {
    setToastMessage(msg);
    if (toastTimerRef.current) {
      clearTimeout(toastTimerRef.current);
    }
    toastTimerRef.current = window.setTimeout(() => {
      setToastMessage(null);
    }, 4200);
  }, []);

  // Stable refs for Three.js engine callbacks
  const callbacksRef = useRef({
    onInteractEvidence: (_id: string) => {},
    onInteractNpc: (_id: string) => {},
    onInteractClue: (_id: string) => {},
    onInteractPuzzle: (_id: string) => {},
    onInteractBoss: (_id: string) => {},
    onEnemyAlert: (_name: string) => {},
    onSilentTakedown: (_name: string) => {},
    onToggleUv: () => {},
    onToggleDossier: () => {}
  });

  callbacksRef.current.onInteractEvidence = (evidenceId: string) => {
    const target = mergedEvidence.find((e) => e.id === evidenceId);
    if (!target) return;
    audioEngine.startAmbient();
    audioEngine.playEvidenceChime();
    audioEngine.playPaperRustle();
    setCollectedIds((prev) => ({ ...prev, [evidenceId]: true }));
    if (uvActive) {
      setUvRevealedIds((prev) => ({ ...prev, [evidenceId]: true }));
      showToast(`Collected & UV Scanned: ${target.title}`);
    } else {
      showToast(`Opened in Case Dossier: ${target.title}`);
    }
    setFocusedExhibitId(evidenceId);
    setDossierTab('exhibits');
    setDossierOpen(true);
  };

  callbacksRef.current.onInteractNpc = (npcId: string) => {
    const npc = activeCampaign.npcs.find((n) => n.id === npcId);
    if (!npc) return;
    audioEngine.startAmbient();
    setActiveNpc(npc);
  };

  callbacksRef.current.onInteractClue = (clueId: string) => {
    const clue = activeCampaign.clues.find((c) => c.id === clueId);
    if (!clue) return;
    audioEngine.startAmbient();
    if (clue.requiresUv && !uvActive) {
      audioEngine.playUiClick('tab');
      showToast(`${clue.title}: Activate UV Scan [V] to decode hidden cipher fragment!`);
      return;
    }
    audioEngine.playEvidenceChime();
    setDiscoveredClues((prev) => ({ ...prev, [clueId]: true }));
    showToast(`UV Clue Decoded [${clue.codeFragment}]: ${clue.title} — ${clue.uvHint}`);
  };

  callbacksRef.current.onInteractPuzzle = (puzzleId: string) => {
    const puz = activeCampaign.puzzles.find((p) => p.id === puzzleId);
    if (!puz) return;
    audioEngine.startAmbient();
    audioEngine.playUiClick('confirm');
    setActivePuzzle(puz);
  };

  callbacksRef.current.onInteractBoss = (bossId: string) => {
    const boss = activeCampaign.bosses.find((b) => b.id === bossId);
    if (!boss || defeatedBosses[boss.id]) return;
    audioEngine.startAmbient();
    if (boss.requiresPuzzleId && !solvedPuzzles[boss.requiresPuzzleId]) {
      const reqPuz = activeCampaign.puzzles.find((p) => p.id === boss.requiresPuzzleId);
      audioEngine.playObjectionSting(false);
      showToast(`Gate Locked! Solve "${reqPuz?.title ?? 'Stage Puzzle'}" first using UV Clues.`);
      return;
    }
    const csId: CutsceneId = boss.level === 1 ? 'boss_alley' : 'boss_vault';
    if (!seenCutscenes[`${campaignId}-${csId}`]) {
      setPendingBossAfterCutscene(boss);
      setActiveCutsceneId(csId);
    } else {
      setActiveBoss(boss);
      engineRef.current?.setBossEncounterPos(boss.position);
    }
  };

  callbacksRef.current.onEnemyAlert = (enemyName: string) => {
    audioEngine.playObjectionSting(false);
    setCredibility((c) => Math.max(0, c - 6));
    showToast(`Spotted by ${enemyName} (-6 Credibility)! Crouch [C], Dodge [Space+WASD], or Stun [⌘ Cmd]!`);
  };

  callbacksRef.current.onSilentTakedown = (enemyName: string) => {
    audioEngine.playEvidenceChime();
    handleCredibilityChange(5);
    showToast(`Silent Takedown: ${enemyName} neutralized for 18s (+5 Credibility)!`);
  };

  // Initialize Three.js Engine once
  useEffect(() => {
    const mount = canvasMountRef.current;
    if (!mount) return;

    const engine = new CourtSceneEngine(mount, {
      jurisdiction,
      practiceArea,
      evidence: mergedEvidence,
      npcs: activeCampaign.npcs,
      clues: activeCampaign.clues,
      puzzles: activeCampaign.puzzles,
      enemies: activeCampaign.enemies,
      bosses: activeCampaign.bosses,
      solvedPuzzles,
      defeatedBosses,
      discoveredClues,
      onInteractEvidence: (id) => callbacksRef.current.onInteractEvidence(id),
      onInteractNpc: (id) => callbacksRef.current.onInteractNpc(id),
      onInteractClue: (id) => callbacksRef.current.onInteractClue(id),
      onInteractPuzzle: (id) => callbacksRef.current.onInteractPuzzle(id),
      onInteractBoss: (id) => callbacksRef.current.onInteractBoss(id),
      onEnemyAlert: (name) => callbacksRef.current.onEnemyAlert(name),
      onSilentTakedown: (name) => callbacksRef.current.onSilentTakedown(name),
      onToggleUvFromGamepad: () => callbacksRef.current.onToggleUv(),
      onToggleDossierFromGamepad: () => callbacksRef.current.onToggleDossier(),
      onCheckpointReached: (label) => {
        audioEngine.playEvidenceChime();
        showToast(`Checkpoint Saved: ${label}`);
      },
      onPlayerStateHud: (hud) => setPlayerHud(hud),
      onHoverLabel: (label) => setHoverLabel(label),
      onContextLostState: (lost) => setContextLost(lost),
      onFootstep: (lvl, sprint, crouch) => audioEngine.playFootstep(lvl, sprint, crouch),
      onAutoExplorePreset: () => setCameraPreset('explore')
    });
    engineRef.current = engine;

    return () => {
      engine.dispose();
      engineRef.current = null;
      audioEngine.dispose();
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  // Sync stage/trial adaptive music context
  useEffect(() => {
    audioEngine.setSceneContext(currentLevel, trialActive || Boolean(activeBoss));
  }, [activeBoss, currentLevel, trialActive]);

  // Sync campaign changes into Three.js engine without tearing down canvas
  useEffect(() => {
    engineRef.current?.updateCampaignData(
      jurisdiction,
      practiceArea,
      mergedEvidence,
      activeCampaign.npcs,
      false,
      {
        clues: activeCampaign.clues,
        puzzles: activeCampaign.puzzles,
        enemies: activeCampaign.enemies,
        bosses: activeCampaign.bosses,
        solvedPuzzles,
        defeatedBosses,
        discoveredClues
      }
    );
  }, [
    activeCampaign.bosses,
    activeCampaign.clues,
    activeCampaign.enemies,
    activeCampaign.npcs,
    activeCampaign.puzzles,
    defeatedBosses,
    discoveredClues,
    jurisdiction,
    mergedEvidence,
    practiceArea,
    solvedPuzzles
  ]);

  const campaignCutscenes = useMemo(() => getCutscenesForCampaign(activeCampaign), [activeCampaign]);
  const activeCutsceneScript = activeCutsceneId ? campaignCutscenes[activeCutsceneId] : null;

  const triggerCutscene = useCallback((id: CutsceneId) => {
    audioEngine.startAmbient();
    setDossierOpen(false);
    setActiveNpc(null);
    setActiveCutsceneId(id);
  }, []);

  const handleCutsceneShotChange = useCallback((shot: CutsceneShot | null) => {
    engineRef.current?.setCutsceneShot(shot);
  }, []);

  const handleCutsceneShotAudio = useCallback((shot: CutsceneShot) => {
    audioEngine.playDramaticSwell(shot.mood);
    audioEngine.playDialogVoice(shot.speaker, shot.speakerRole, shot.dialogue, shot.mood);
    if (shot.fx === 'lightning') audioEngine.playThunderCrack();
    else if (shot.fx === 'heartbeat') audioEngine.playHeartbeatPulse();
    else if (shot.fx === 'slam') audioEngine.playTableSlam();
    else if (shot.fx === 'gavel') audioEngine.playGavelSlam();
    else if (shot.fx === 'uv_flash') audioEngine.playUvToggle(true);
  }, []);

  const handleCutsceneComplete = useCallback(
    (id: CutsceneId) => {
      audioEngine.stopDialogVoice();
      setSeenCutscenes((prev) => ({ ...prev, [`${campaignId}-${id}`]: true }));
      setActiveCutsceneId(null);
      engineRef.current?.stopCutscene();
      engineRef.current?.setActiveSpeaker(null);
      if ((id === 'boss_alley' || id === 'boss_vault') && pendingBossAfterCutscene) {
        const b = pendingBossAfterCutscene;
        setPendingBossAfterCutscene(null);
        setActiveBoss(b);
        engineRef.current?.setBossEncounterPos(b.position);
      } else if (id === 'courtroom_entry' && pendingStartTrialAfterCutscene) {
        setPendingStartTrialAfterCutscene(false);
        setCurrentLevel(3);
        if (activeCampaign.suppressionChallenge && !suppressionAttemptedByCampaign[campaignId]) {
          setStartTrialAfterSuppression(true);
          setSuppressionOpen(true);
        } else {
          setTrialActive(true);
          setCameraPreset('counsel');
          engineRef.current?.setTrialCameraPreset('counsel');
        }
      } else if (id === 'outro_victory') {
        showToast('Case Closed: Open Brief PDF in the dock to download your signed court filing!');
      } else if (id === 'outro_defeat') {
        showToast('Gather missing UV exhibits in Stages 1 & 2, then press Begin Hearing to retry.');
      }
    },
    [
      activeCampaign.suppressionChallenge,
      campaignId,
      pendingBossAfterCutscene,
      pendingStartTrialAfterCutscene,
      showToast,
      suppressionAttemptedByCampaign
    ]
  );

  const stage1Boss = activeCampaign.bosses.find((b) => b.level === 1);
  const stage2Boss = activeCampaign.bosses.find((b) => b.level === 2);
  const stage2Unlocked = !stage1Boss || Boolean(defeatedBosses[stage1Boss.id]);
  const stage3Unlocked = !stage2Boss || Boolean(defeatedBosses[stage2Boss.id]);

  const handleSelectCampaign = (nextId: CampaignId) => {
    const nextCampaign = CAMPAIGNS[nextId];
    setCampaignId(nextId);
    setTrialActive(false);
    setSuppressionOpen(false);
    setStartTrialAfterSuppression(false);
    setActiveNpc(null);
    setActiveCutsceneId(null);
    setFocusedExhibitId(null);
    setCurrentLevel(1);
    setCameraPreset('explore');
    const nextCampaignEvidence = nextCampaign.evidence.map((ev) => ({
      ...ev,
      collected: Boolean(collectedIds[ev.id]),
      uvRevealed: Boolean(uvRevealedIds[ev.id])
    }));
    const nextUploads = uploadedExhibits.filter((u) =>
      u.campaignId
        ? u.campaignId === nextId
        : u.jurisdiction === nextCampaign.jurisdiction &&
          (u.practiceArea ?? nextCampaign.practiceArea) === nextCampaign.practiceArea
    );
    engineRef.current?.updateCampaignData(
      nextCampaign.jurisdiction,
      nextCampaign.practiceArea,
      [...nextCampaignEvidence, ...nextUploads],
      nextCampaign.npcs,
      false,
      {
        clues: nextCampaign.clues,
        puzzles: nextCampaign.puzzles,
        enemies: nextCampaign.enemies,
        bosses: nextCampaign.bosses,
        solvedPuzzles,
        defeatedBosses,
        discoveredClues
      }
    );
    engineRef.current?.buildLevel(1);
  };

  const handleSelectLevel = (level: LevelId) => {
    const isLocked = (level === 2 && !stage2Unlocked) || (level === 3 && !stage3Unlocked);
    if (isLocked && bypassPromptLevel !== level) {
      setBypassPromptLevel(level);
      audioEngine.playUiClick('tab');
      showToast(
        level === 2
          ? 'Stage 2 Locked: Solve Stage 1 Puzzle & defeat the Alley Boss (or click 2. Vault again to skip ahead).'
          : 'Dept. 402 Locked: Solve Stage 2 Vault Safe & defeat the Vault Boss (or click 3. Dept. 402 again to skip ahead).'
      );
      return;
    }
    setBypassPromptLevel(null);
    audioEngine.startAmbient();
    audioEngine.playStageTransition(level);
    setCurrentLevel(level);
    setActiveNpc(null);
    setActivePuzzle(null);
    setActiveBoss(null);
    engineRef.current?.setBossEncounterPos(null);
    if (level !== 3) {
      setTrialActive(false);
      setCameraPreset('explore');
    } else {
      setCameraPreset('wide');
    }
    engineRef.current?.setLevel(level);

    if (level === 2 && !seenCutscenes[`${campaignId}-vault_ambush`]) {
      triggerCutscene('vault_ambush');
    } else if (level === 3 && !seenCutscenes[`${campaignId}-courtroom_entry`]) {
      triggerCutscene('courtroom_entry');
    }
  };

  const handleToggleUv = useCallback(() => {
    audioEngine.startAmbient();
    setUvActive((prev) => {
      const next = !prev;
      audioEngine.playUvToggle(next);
      engineRef.current?.setUvMode(next);
      return next;
    });
  }, []);

  callbacksRef.current.onToggleUv = handleToggleUv;
  callbacksRef.current.onToggleDossier = () => setDossierOpen((prev) => !prev);

  const handleToggleMute = () => {
    audioEngine.startAmbient();
    const next = !isMuted;
    setIsMuted(next);
    audioEngine.setMuted(next);
  };

  // Global hotkeys (V = UV Scan, Tab = Dossier, H = Hide/Show Dock)
  useEffect(() => {
    const onKeyDown = (e: KeyboardEvent) => {
      const tag = (e.target as HTMLElement)?.tagName;
      if (tag === 'INPUT' || tag === 'TEXTAREA' || tag === 'SELECT') return;

      if (e.code === 'KeyV') {
        handleToggleUv();
      } else if (e.code === 'Tab') {
        e.preventDefault();
        setDossierOpen((prev) => !prev);
      } else if (e.code === 'KeyH') {
        setDockCollapsed((prev) => !prev);
      }
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [handleToggleUv]);

  const handleCredibilityChange = (delta: number) => {
    setCredibility((c) => Math.max(0, Math.min(100, c + delta)));
  };

  const handleSpeakerCamera = useCallback(
    (role: TrialPhase['speakerRole'], trialStage: TrialStage) => {
      let preset: TrialCameraPreset = 'counsel';
      if (trialStage === 'Jury' || role === 'Jury') {
        preset = 'jury';
      } else if (trialStage === 'Bench' && role === 'Judge') {
        preset = 'judge';
      } else if (role === 'Witness') {
        preset = 'witness';
      } else if (role === 'Judge') {
        preset = 'judge';
      }
      setCameraPreset(preset);
      engineRef.current?.setTrialCameraPreset(preset);
    },
    []
  );

  return (
    <div className="relative w-screen h-screen overflow-hidden bg-[#0a0c10] select-none">
      {/* Dedicated WebGL Mount Container */}
      <div ref={canvasMountRef} className="fixed inset-0 z-0" />

      {/* Subtle Splinter Cell Night-Vision / UV Scan Edge Tint when UV Active */}
      {uvActive && (
        <div
          aria-hidden="true"
          className="fixed inset-0 z-10 pointer-events-none border-4 border-emerald-400/45 bg-emerald-950/15 shadow-[inset_0_0_110px_rgba(16,185,129,0.28)]"
        />
      )}

      {/* WebGL Context Lost Banner */}
      {contextLost && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-[#0a0c10]/95 p-6 text-center">
          <div className="max-w-md p-6 bg-[#141824] border border-amber-500/35 rounded-xl">
            <h2 className="font-display text-lg font-semibold text-white">
              3D Graphics Context Paused
            </h2>
            <p className="text-xs text-slate-300 mt-2">
              Your browser suspended WebGL rendering. You can still inspect the Case Dossier, Statutes, and Document Analyzer while WebGL restores.
            </p>
          </div>
        </div>
      )}

      {/* Top Status Bar (hidden during letterbox cutscenes) */}
      {!activeCutsceneScript && (
        <TopStatusBar
          caseTitle={activeCampaign.title}
          caseNumber={activeCampaign.caseNumber}
          jurisdiction={jurisdiction}
          practiceArea={practiceArea}
          courtTier={activeCampaign.courtTier}
          currentLevel={currentLevel}
          collectedCount={collectedCount}
          totalEvidenceCount={mergedEvidence.length}
          credibility={credibility}
          onOpenBriefing={() => setOnboardingOpen(true)}
        />
      )}

      {/* OPSAT Tactical Level Minimap & Themed Equipment Strip */}
      {!activeCutsceneScript && !onboardingOpen && !dossierOpen && (
        <div className="fixed top-16 right-4 z-20 pointer-events-none flex flex-col items-end gap-2">
          <div className="w-32 h-32 rounded-lg bg-[#090d14]/90 border border-emerald-500/40 shadow-xl p-1.5">
            <div className="flex items-center justify-between text-[9px] font-mono-tabular text-emerald-300 mb-0.5 px-0.5">
              <span>OPSAT MAP</span>
              <span>S{currentLevel}</span>
            </div>
            <svg viewBox="-10 -14 20 24" className="w-full h-[104px] bg-[#06090e] rounded border border-slate-800">
              {playerHud.minimap.hideSpots.map((h, i) => (
                <rect key={`h-${i}`} x={h.x - 0.55} y={h.z - 0.55} width={1.1} height={1.1} fill="#10b981" opacity={0.55} />
              ))}
              {playerHud.minimap.checkpoints.map((c, i) => (
                <circle key={`cp-${i}`} cx={c.x} cy={c.z} r={0.55} fill="none" stroke={c.reached ? '#10b981' : '#38bdf8'} strokeWidth={0.25} />
              ))}
              {playerHud.minimap.objectives.map((o, i) => (
                <circle
                  key={`o-${i}`}
                  cx={o.x}
                  cy={o.z}
                  r={0.45}
                  fill={o.kind === 'boss' ? '#ef4444' : o.kind === 'puzzle' ? '#f59e0b' : o.kind === 'clue' ? '#a855f7' : '#38bdf8'}
                />
              ))}
              {playerHud.minimap.enemies.map((e, i) => (
                <circle
                  key={`e-${i}`}
                  cx={e.x}
                  cy={e.z}
                  r={0.52}
                  fill={e.ko ? '#64748b' : e.state === 'HUNT' ? '#ef4444' : e.state === 'SUSPICIOUS' ? '#f97316' : '#facc15'}
                />
              ))}
              <circle cx={playerHud.minimap.player.x} cy={playerHud.minimap.player.z} r={0.62} fill="#22c55e" stroke="#ffffff" strokeWidth={0.22} />
            </svg>
          </div>
        </div>
      )}

      {/* Interactive Raycast Hover Prompt, PS2 Stance & Story Objective Strip */}
      {!dossierOpen && !onboardingOpen && !activeCutsceneScript && (
        <div className="fixed bottom-24 left-1/2 -translate-x-1/2 z-20 pointer-events-none flex flex-col items-center gap-1.5">
          {toastMessage && (
            <div className="px-4 py-2 text-xs font-medium bg-[#111622]/95 border border-emerald-500/40 text-emerald-200 rounded-md shadow-lg max-w-xl text-center">
              {toastMessage}
            </div>
          )}
          {(hoverLabel || playerHud.nearestAction) && !activeBoss && !activePuzzle && (
            <div className="px-3.5 py-1.5 text-xs font-medium bg-[#0e121b]/95 border border-amber-400/50 text-amber-200 rounded-md shadow-lg">
              {playerHud.nearestAction ? `[Space] / Click · ${playerHud.nearestAction}` : `Click · ${hoverLabel}`}
            </div>
          )}
          {!trialActive && !activeBoss && !activePuzzle && (
            <div className="hidden sm:flex items-center gap-2.5 px-3 py-1 text-[10px] font-mono-tabular bg-[#0a0d14]/90 border border-slate-800 text-slate-300 rounded-full">
              <span
                className={`font-semibold ${
                  playerHud.stealthStatus === 'SPOTTED'
                    ? 'text-rose-400'
                    : playerHud.stealthStatus === 'CAUTION'
                    ? 'text-amber-300'
                    : 'text-emerald-300'
                }`}
              >
                {playerHud.stealthStatus} {playerHud.suspicion > 0 ? `${playerHud.suspicion}%` : ''}
              </span>
              <span className="text-slate-600">·</span>
              <span className={playerHud.hiddenInCover ? 'text-emerald-300 font-semibold' : playerHud.crouching ? 'text-sky-300 font-semibold' : 'text-slate-400'}>
                {playerHud.hiddenInCover ? 'IN COVER [Space Exit]' : playerHud.crouching ? 'CROUCH [C]' : playerHud.sprinting ? 'SPRINT' : 'STAND'}
              </span>
              <span className="text-slate-600">·</span>
              <span className={playerHud.lightExposure < 35 ? 'text-emerald-300 font-semibold' : 'text-amber-300'}>
                {playerHud.lightExposure < 35 ? `SHADOW ${playerHud.lightExposure}%` : `LIT ${playerHud.lightExposure}%`}
              </span>
              <span className="text-slate-600">·</span>
              <span className="text-slate-400">STM {playerHud.stamina}%</span>
              {playerHud.gamepadConnected && (
                <>
                  <span className="text-slate-600">·</span>
                  <span className="text-emerald-300 font-semibold">XBOX PAD</span>
                </>
              )}
              <span className="text-slate-600">·</span>
              <span className="text-amber-300">
                {currentLevel === 1
                  ? stage2Unlocked
                    ? 'Stage 1 Cleared · Enter 2. Vault'
                    : solvedPuzzles[activeCampaign.puzzles[0]?.id ?? '']
                    ? `Gate Open · Defeat ${stage1Boss?.name ?? 'Alley Boss'}`
                    : `Alley: ${activeCampaign.clues.filter((c) => c.level === 1 && discoveredClues[c.id]).length}/2 UV Clues -> Keypad`
                  : currentLevel === 2
                  ? stage3Unlocked
                    ? 'Stage 2 Cleared · Enter 3. Dept. 402'
                    : solvedPuzzles[activeCampaign.puzzles[1]?.id ?? '']
                    ? `Safe Open · Defeat ${stage2Boss?.name ?? 'Vault Boss'}`
                    : `Vault: ${activeCampaign.clues.filter((c) => c.level === 2 && discoveredClues[c.id]).length}/2 UV Clues -> Safe`
                  : 'Final Boss: Victor Sterling · Press Begin Hearing'}
              </span>
            </div>
          )}
        </div>
      )}

      {/* Collapsible Bottom Control Dock (hidden during cutscenes) */}
      {!activeCutsceneScript && (
        <BottomControlDock
          collapsed={dockCollapsed}
          onToggleCollapse={() => setDockCollapsed((c) => !c)}
          currentLevel={currentLevel}
          onSelectLevel={handleSelectLevel}
          uvActive={uvActive}
          onToggleUv={handleToggleUv}
          isMuted={isMuted}
          onToggleMute={handleToggleMute}
          onOpenDossier={(tab) => {
            audioEngine.startAmbient();
            audioEngine.playPaperRustle();
            setDossierTab(tab);
            setDossierOpen(true);
          }}
          hasSuppressionChallenge={Boolean(activeCampaign.suppressionChallenge)}
          suppressionGranted={Boolean(suppressionGrantedByCampaign[campaignId])}
          onOpenSuppression={() => {
            audioEngine.startAmbient();
            setDossierOpen(false);
            setActiveNpc(null);
            setStartTrialAfterSuppression(false);
            setSuppressionOpen(true);
          }}
          onPlayCutscene={(id) => {
            if (id === 'intro' || id === 'boss_alley') setCurrentLevel(1);
            else if (id === 'vault_ambush' || id === 'boss_vault') setCurrentLevel(2);
            else setCurrentLevel(3);
            setTrialActive(false);
            triggerCutscene(id);
          }}
          onStartTrial={() => {
            audioEngine.startAmbient();
            if (!seenCutscenes[`${campaignId}-courtroom_entry`]) {
              setPendingStartTrialAfterCutscene(true);
              triggerCutscene('courtroom_entry');
            } else if (
              activeCampaign.suppressionChallenge &&
              !suppressionAttemptedByCampaign[campaignId]
            ) {
              setStartTrialAfterSuppression(true);
              setSuppressionOpen(true);
            } else {
              audioEngine.playGavelSlam();
              setTrialActive(true);
              setCameraPreset('counsel');
              engineRef.current?.setTrialCameraPreset('counsel');
            }
          }}
          trialActive={trialActive}
          cameraPreset={cameraPreset}
          onChangeCameraPreset={(preset) => {
            setCameraPreset(preset);
            engineRef.current?.setTrialCameraPreset(preset);
          }}
          onResetCamera={() => {
            setCameraPreset('explore');
            engineRef.current?.resetCameraView();
          }}
          onVirtualMove={(x, z) => engineRef.current?.setVirtualMove(x, z)}
          stage2Unlocked={stage2Unlocked}
          stage3Unlocked={stage3Unlocked}
          perspectiveMode={playerHud.perspective}
          onTogglePerspective={() => engineRef.current?.toggleCameraPerspective()}
          strobeReady={playerHud.strobeReady}
          onTriggerStrobe={() => engineRef.current?.triggerUvStrobe()}
          flashlightActive={playerHud.flashlightActive}
          onToggleFlashlight={() => engineRef.current?.toggleFlashlight()}
          coinReady={playerHud.coinReady}
          onTossCoin={() => engineRef.current?.tossDistractionCoin()}
          senseActive={playerHud.senseActive}
          onToggleSense={() => engineRef.current?.toggleDetectiveSense()}
          onResetProgress={() => {
            const stageClueIds = new Set(
              activeCampaign.clues.filter((c) => c.level === currentLevel).map((c) => c.id)
            );
            const stagePuzIds = new Set(
              activeCampaign.puzzles.filter((p) => p.level === currentLevel).map((p) => p.id)
            );
            const stageBossIds = new Set(
              activeCampaign.bosses.filter((b) => b.level === currentLevel).map((b) => b.id)
            );
            setDiscoveredClues((prev) => {
              const next = { ...prev };
              stageClueIds.forEach((id) => delete next[id]);
              return next;
            });
            setSolvedPuzzles((prev) => {
              const next = { ...prev };
              stagePuzIds.forEach((id) => delete next[id]);
              return next;
            });
            setDefeatedBosses((prev) => {
              const next = { ...prev };
              stageBossIds.forEach((id) => delete next[id]);
              return next;
            });
            setCredibility((c) => Math.max(55, c));
            setActiveBoss(null);
            setActivePuzzle(null);
            engineRef.current?.resetStageState();
            showToast(`Stage ${currentLevel} reset: clues, locks, and patrols restored.`);
          }}
        />
      )}

      {/* PS2-Era Scripted Cutscene Overlay */}
      <CutsceneOverlay
        key={`${campaignId}-${activeCutsceneId ?? 'none'}`}
        script={activeCutsceneScript}
        onShotChange={handleCutsceneShotChange}
        onTriggerShotAudio={handleCutsceneShotAudio}
        onComplete={handleCutsceneComplete}
      />

      {/* NPC Dialogue Modal */}
      {!activeCutsceneScript && (
        <DialogueModal
          npc={activeNpc}
          onClose={() => setActiveNpc(null)}
          onCredibilityChange={handleCredibilityChange}
          onSpeakerChange={(speakerName) => engineRef.current?.setActiveSpeaker(speakerName)}
        />
      )}

      {/* Department 402 Courtroom Trial Battle */}
      {!activeCutsceneScript && (
        <CourtroomTrialOverlay
          active={trialActive && currentLevel === 3 && !suppressionOpen}
          practiceArea={practiceArea}
          courtName={activeCampaign.courtName}
          trialProceedings={activeCampaign.trialProceedings}
          phases={activeCampaign.trialPhases}
          evidence={mergedEvidence}
          credibility={credibility}
          onCredibilityChange={handleCredibilityChange}
          onPlayObjectionAudio={(sustained) => audioEngine.playObjectionSting(sustained)}
          onPlayGavelAudio={() => audioEngine.playGavelSlam()}
          onExitTrial={() => {
            setTrialActive(false);
            setCameraPreset('wide');
            engineRef.current?.setTrialCameraPreset('wide');
            engineRef.current?.setActiveSpeaker(null);
          }}
          onTrialOutcome={(victory) => {
            setTrialActive(false);
            engineRef.current?.setActiveSpeaker(null);
            triggerCutscene(victory ? 'outro_victory' : 'outro_defeat');
          }}
          onSelectCameraForSpeaker={handleSpeakerCamera}
          onSpeakerChange={(speakerName) => engineRef.current?.setActiveSpeaker(speakerName)}
          onBossHit={() => engineRef.current?.triggerBossHitFlash()}
          suppressionGranted={Boolean(suppressionGrantedByCampaign[campaignId])}
          suppressionCode={activeCampaign.suppressionChallenge?.statuteCode}
        />
      )}

      {/* Stage 1 & Stage 2 Story Puzzle Modal */}
      {!activeCutsceneScript && (
        <PuzzleModal
          puzzle={activePuzzle}
          discoveredClues={discoveredClues}
          allClues={activeCampaign.clues}
          alreadySolved={Boolean(activePuzzle && solvedPuzzles[activePuzzle.id])}
          onSolve={(puzId) => {
            const nextSolved = { ...solvedPuzzles, [puzId]: true };
            setSolvedPuzzles(nextSolved);
            handleCredibilityChange(10);
            engineRef.current?.syncProgressionFlags({
              solvedPuzzles: nextSolved,
              defeatedBosses,
              discoveredClues
            });
            showToast('Lock Disengaged (+10 Credibility)! Confront the Stage Gatekeeper Boss!');
          }}
          onClose={() => setActivePuzzle(null)}
        />
      )}

      {/* Stage 1 & Stage 2 Boss Encounter Modal */}
      {!activeCutsceneScript && (
        <BossEncounterModal
          boss={activeBoss}
          onBossHit={() => engineRef.current?.triggerBossHitFlash()}
          onCredibilityChange={handleCredibilityChange}
          onVictory={(boss) => {
            const nextDefeated = { ...defeatedBosses, [boss.id]: true };
            setDefeatedBosses(nextDefeated);
            if (boss.rewardExhibitId) {
              setCollectedIds((prev) => ({ ...prev, [boss.rewardExhibitId!]: true }));
              setUvRevealedIds((prev) => ({ ...prev, [boss.rewardExhibitId!]: true }));
            }
            handleCredibilityChange(15);
            setActiveBoss(null);
            engineRef.current?.setBossEncounterPos(null);
            const nextLvl: LevelId = boss.level === 1 ? 2 : 3;
            engineRef.current?.syncProgressionFlags({
              solvedPuzzles,
              defeatedBosses: nextDefeated,
              discoveredClues
            });
            showToast(
              `${boss.name} Defeated (+15 Credibility)! Advancing to Stage ${nextLvl}...`
            );
            setCurrentLevel(nextLvl);
            setCameraPreset(nextLvl === 3 ? 'wide' : 'explore');
            engineRef.current?.setLevel(nextLvl);
            if (nextLvl === 2 && !seenCutscenes[`${campaignId}-vault_ambush`]) {
              triggerCutscene('vault_ambush');
            } else if (nextLvl === 3 && !seenCutscenes[`${campaignId}-courtroom_entry`]) {
              triggerCutscene('courtroom_entry');
            }
          }}
          onClose={() => {
            setActiveBoss(null);
            engineRef.current?.setBossEncounterPos(null);
          }}
        />
      )}

      {/* Pretrial Fourth Amendment Motion to Suppress Challenge */}
      {!activeCutsceneScript && activeCampaign.suppressionChallenge && (
        <SuppressionChallengeModal
          open={suppressionOpen}
          caseTitle={activeCampaign.title}
          caseNumber={activeCampaign.caseNumber}
          courtName={activeCampaign.courtName}
          config={activeCampaign.suppressionChallenge}
          alreadyGranted={Boolean(suppressionGrantedByCampaign[campaignId])}
          startTrialAfterFinish={startTrialAfterSuppression}
          onAudioResult={(sustained) => audioEngine.playObjectionSting(sustained)}
          onPlayGavel={() => audioEngine.playGavelSlam()}
          onComplete={(granted, proceedToTrial) => {
            setSuppressionAttemptedByCampaign((prev) => ({ ...prev, [campaignId]: true }));
            if (granted) {
              if (!suppressionGrantedByCampaign[campaignId]) {
                handleCredibilityChange(15);
              }
              setSuppressionGrantedByCampaign((prev) => ({ ...prev, [campaignId]: true }));
              showToast(
                `Pretrial ${activeCampaign.suppressionChallenge?.statuteCode} Motion GRANTED — 4th Amendment tainted fruits suppressed!`
              );
            } else {
              showToast('Pretrial suppression denied without prejudice; preserve objections at trial.');
            }
            setSuppressionOpen(false);
            setStartTrialAfterSuppression(false);
            if (proceedToTrial) {
              audioEngine.playGavelSlam();
              setCurrentLevel(3);
              setTrialActive(true);
              setCameraPreset('counsel');
              engineRef.current?.setTrialCameraPreset('counsel');
            }
          }}
          onClose={() => {
            setSuppressionOpen(false);
            setStartTrialAfterSuppression(false);
          }}
        />
      )}

      {/* Case Dossier, Statutes, Calculator, Document Analyzer & Legal Brief PDF */}
      <DossierDrawer
        open={dossierOpen}
        activeTab={dossierTab}
        onChangeTab={setDossierTab}
        onClose={() => {
          setDossierOpen(false);
          setFocusedExhibitId(null);
        }}
        campaignId={campaignId}
        evidence={mergedEvidence}
        onToggleUvReveal={(id) => {
          audioEngine.playUvToggle(true);
          setUvRevealedIds((prev) => ({ ...prev, [id]: true }));
        }}
        onAddUploadedExhibit={(exhibit) => {
          audioEngine.playEvidenceChime();
          setUploadedExhibits((prev) => [exhibit, ...prev]);
          setFocusedExhibitId(exhibit.id);
          showToast(`Imported Exhibit: ${exhibit.title}`);
        }}
        selectedStatuteIds={selectedStatuteIds}
        onToggleStatuteForBrief={(id) => {
          setSelectedStatutesByCampaign((prev) => {
            const cur = prev[campaignId] ?? defaultStatuteIdsForCampaign(campaignId);
            const next = cur.includes(id) ? cur.filter((item) => item !== id) : [...cur, id];
            return { ...prev, [campaignId]: next };
          });
        }}
        onSelectCampaignStatutes={(jur, area) => {
          setSelectedStatutesByCampaign((prev) => ({
            ...prev,
            [campaignId]: STATUTES_DATABASE.filter(
              (s) => s.jurisdiction === jur && s.practiceArea === area
            ).map((s) => s.id)
          }));
        }}
        caseNotes={caseNotes}
        onChangeCaseNotes={(notes) =>
          setCaseNotesByCampaign((prev) => ({ ...prev, [campaignId]: notes }))
        }
        briefMeta={briefMeta}
        onChangeBriefMeta={(meta) =>
          setBriefMetaByCampaign((prev) => ({ ...prev, [campaignId]: meta }))
        }
        focusedExhibitId={focusedExhibitId}
        onFocusExhibit={(id) => setFocusedExhibitId(id)}
      />

      {/* Credibility 0% Fail / Mistrial Checkpoint Modal */}
      {bustedOpen && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/85">
          <div className="max-w-md w-full bg-[#12141e] border-2 border-rose-500/60 rounded-xl p-6 text-center shadow-2xl space-y-4">
            <div className="text-xs font-mono-tabular text-rose-400 tracking-wider">
              CREDIBILITY DEPLETED · 0%
            </div>
            <h2 className="font-display text-2xl font-semibold text-white">
              Blown Cover / Mistrial
            </h2>
            <p className="text-xs text-slate-300 leading-relaxed">
              Repeated detection or overruled arguments dropped your Judicial Credibility to 0%. Your collected exhibits remain safe—restore your checkpoint to retry Stage {currentLevel}.
            </p>
            <button
              type="button"
              onClick={() => {
                setCredibility(55);
                setBustedOpen(false);
                engineRef.current?.resetStageState();
                showToast(`Checkpoint Restored (55% Credibility) — Stage ${currentLevel} Ready.`);
              }}
              className="w-full py-2.5 text-xs font-semibold bg-amber-400 hover:bg-amber-300 text-[#0c0f16] rounded-md cursor-pointer"
            >
              Restore Checkpoint (55% Credibility)
            </button>
          </div>
        </div>
      )}

      {/* Onboarding & Campaign Briefing Modal */}
      <OnboardingModal
        open={onboardingOpen}
        activeCampaignId={campaignId}
        onSelectCampaign={handleSelectCampaign}
        onClose={() => {
          audioEngine.startAmbient();
          setOnboardingOpen(false);
          if (!seenCutscenes[`${campaignId}-intro`]) {
            setCurrentLevel(1);
            triggerCutscene('intro');
          }
        }}
      />
    </div>
  );
}
