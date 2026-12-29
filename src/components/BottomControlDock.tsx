import {
  ArrowDown,
  ArrowLeft,
  ArrowRight,
  ArrowUp,
  Camera,
  ChevronDown,
  ChevronUp,
  Coins,
  Eye,
  FileCheck2,
  FileSearch,
  Flashlight,
  FolderOpen,
  Gavel,
  Lock,
  RotateCcw,
  ScanEye,
  ShieldAlert,
  ShieldCheck,
  Volume2,
  VolumeX,
  Zap
} from 'lucide-react';
import { CutsceneId } from '../data/cutscenes';
import { LevelId } from '../types/legal';
import { PerspectiveMode, TrialCameraPreset } from '../three/CourtSceneEngine';

interface BottomControlDockProps {
  collapsed: boolean;
  onToggleCollapse: () => void;
  currentLevel: LevelId;
  onSelectLevel: (level: LevelId) => void;
  uvActive: boolean;
  onToggleUv: () => void;
  isMuted: boolean;
  onToggleMute: () => void;
  onOpenDossier: (tab: 'exhibits' | 'statutes' | 'calculator' | 'analyzer' | 'brief') => void;
  hasSuppressionChallenge: boolean;
  suppressionGranted: boolean;
  onOpenSuppression: () => void;
  onPlayCutscene: (id: CutsceneId) => void;
  onStartTrial: () => void;
  trialActive: boolean;
  cameraPreset: TrialCameraPreset;
  onChangeCameraPreset: (preset: TrialCameraPreset) => void;
  onResetCamera: () => void;
  onVirtualMove: (x: number, z: number) => void;
  stage2Unlocked: boolean;
  stage3Unlocked: boolean;
  perspectiveMode: PerspectiveMode;
  onTogglePerspective: () => void;
  strobeReady: boolean;
  onTriggerStrobe: () => void;
  flashlightActive: boolean;
  onToggleFlashlight: () => void;
  coinReady: boolean;
  onTossCoin: () => void;
  senseActive: boolean;
  onToggleSense: () => void;
  onResetProgress: () => void;
}

export function BottomControlDock({
  collapsed,
  onToggleCollapse,
  currentLevel,
  onSelectLevel,
  uvActive,
  onToggleUv,
  isMuted,
  onToggleMute,
  onOpenDossier,
  hasSuppressionChallenge,
  suppressionGranted,
  onOpenSuppression,
  onPlayCutscene,
  onStartTrial,
  trialActive,
  cameraPreset,
  onChangeCameraPreset,
  onResetCamera,
  onVirtualMove,
  stage2Unlocked,
  stage3Unlocked,
  perspectiveMode,
  onTogglePerspective,
  strobeReady,
  onTriggerStrobe,
  flashlightActive,
  onToggleFlashlight,
  coinReady,
  onTossCoin,
  senseActive,
  onToggleSense,
  onResetProgress
}: BottomControlDockProps) {
  return (
    <div
      className={`fixed bottom-4 left-1/2 -translate-x-1/2 z-20 flex flex-col items-center transition-transform duration-200 pointer-events-auto max-w-[96vw] ${
        collapsed ? 'translate-y-[calc(100%-34px)]' : 'translate-y-0'
      }`}
    >
      {/* Collapse / Expand Handle */}
      <button
        type="button"
        onClick={onToggleCollapse}
        className="flex items-center gap-1.5 px-3 py-1 text-[11px] font-medium text-slate-300 bg-[#0e121b]/95 border border-b-0 border-amber-500/25 rounded-t-md hover:text-amber-300 transition-colors whitespace-nowrap cursor-pointer"
        title="Toggle Control Dock (H)"
      >
        {collapsed ? (
          <>
            <ChevronUp className="w-3.5 h-3.5" aria-hidden="true" />
            <span>Show Controls</span>
          </>
        ) : (
          <>
            <ChevronDown className="w-3.5 h-3.5" aria-hidden="true" />
            <span>Hide Controls</span>
          </>
        )}
      </button>

      {/* Main Dock Bar */}
      <div className="flex flex-wrap items-center justify-center gap-2 px-3 py-2.5 bg-[#0e121b]/95 border border-amber-500/25 rounded-lg shadow-2xl">
        {/* Level Switcher */}
        <div className="flex items-center gap-1 p-1 bg-[#161c28] rounded-md border border-slate-800">
          {([1, 2, 3] as LevelId[]).map((lvl) => {
            const isLocked = (lvl === 2 && !stage2Unlocked) || (lvl === 3 && !stage3Unlocked);
            return (
              <button
                key={lvl}
                type="button"
                onClick={() => onSelectLevel(lvl)}
                className={`flex items-center gap-1 px-2.5 py-1.5 text-xs font-medium rounded transition-colors whitespace-nowrap shrink-0 cursor-pointer ${
                  currentLevel === lvl
                    ? 'bg-amber-400 text-[#0c0f16]'
                    : isLocked
                    ? 'text-slate-500 hover:text-slate-300 hover:bg-slate-800'
                    : 'text-slate-300 hover:text-white hover:bg-slate-800'
                }`}
              >
                {isLocked && <Lock className="w-3 h-3" aria-hidden="true" />}
                <span>{lvl === 1 ? '1. Alley' : lvl === 2 ? '2. Vault' : '3. Dept. 402'}</span>
              </button>
            );
          })}
        </div>

        {/* UV Scanner & Case Dossier Tools */}
        <button
          type="button"
          onClick={onToggleUv}
          className={`flex items-center gap-1.5 px-3 py-1.5 text-xs font-medium rounded-md border transition-colors whitespace-nowrap shrink-0 cursor-pointer ${
            uvActive
              ? 'bg-violet-600 text-white border-violet-400'
              : 'bg-[#161c28] text-slate-200 border-slate-700 hover:border-violet-400/60'
          }`}
          title="Toggle Forensic UV Tri-Focal Goggles (V / Y)"
        >
          <ScanEye className="w-3.5 h-3.5" aria-hidden="true" />
          <span>{uvActive ? 'NV/UV Active' : 'UV Goggles'}</span>
        </button>

        <button
          type="button"
          onClick={() => onOpenDossier('exhibits')}
          className="flex items-center gap-1.5 px-3 py-1.5 text-xs font-medium bg-[#161c28] text-slate-200 border border-slate-700 hover:border-amber-400/60 rounded-md transition-colors whitespace-nowrap shrink-0 cursor-pointer"
          title="Open Case Dossier (Tab)"
        >
          <FolderOpen className="w-3.5 h-3.5 text-amber-400" aria-hidden="true" />
          <span>Case Dossier</span>
        </button>

        <button
          type="button"
          onClick={() => onOpenDossier('analyzer')}
          className="flex items-center gap-1.5 px-3 py-1.5 text-xs font-medium bg-[#161c28] text-slate-200 border border-slate-700 hover:border-sky-400/60 rounded-md transition-colors whitespace-nowrap shrink-0 cursor-pointer"
        >
          <FileSearch className="w-3.5 h-3.5 text-sky-400" aria-hidden="true" />
          <span>Doc Analyzer</span>
        </button>

        <button
          type="button"
          onClick={() => onOpenDossier('brief')}
          className="flex items-center gap-1.5 px-3 py-1.5 text-xs font-medium bg-[#161c28] text-slate-200 border border-slate-700 hover:border-emerald-400/60 rounded-md transition-colors whitespace-nowrap shrink-0 cursor-pointer"
        >
          <FileCheck2 className="w-3.5 h-3.5 text-emerald-400" aria-hidden="true" />
          <span>Brief PDF</span>
        </button>

        {hasSuppressionChallenge && (
          <button
            type="button"
            onClick={onOpenSuppression}
            className={`flex items-center gap-1.5 px-3 py-1.5 text-xs font-medium rounded-md border transition-colors whitespace-nowrap shrink-0 cursor-pointer ${
              suppressionGranted
                ? 'bg-emerald-950/60 text-emerald-200 border-emerald-500/50 hover:border-emerald-400'
                : 'bg-[#25151e] text-rose-200 border-rose-500/50 hover:border-rose-400'
            }`}
            title="Pretrial Fourth Amendment Motion to Suppress Challenge"
          >
            {suppressionGranted ? (
              <ShieldCheck className="w-3.5 h-3.5 text-emerald-400" aria-hidden="true" />
            ) : (
              <ShieldAlert className="w-3.5 h-3.5 text-rose-400" aria-hidden="true" />
            )}
            <span>{suppressionGranted ? 'Suppressed (4th Am.)' : 'Motion to Suppress'}</span>
          </button>
        )}

        <button
          type="button"
          onClick={onToggleFlashlight}
          className={`flex items-center gap-1 px-2.5 py-1.5 text-xs font-medium rounded-md border transition-colors whitespace-nowrap shrink-0 cursor-pointer ${
            flashlightActive
              ? 'bg-amber-400 text-[#0c0f16] border-amber-300'
              : 'bg-[#161c28] text-slate-200 border-slate-700 hover:border-amber-400/60'
          }`}
          title="Toggle Tactical Mag-Lite (F / LT)"
        >
          <Flashlight className="w-3.5 h-3.5" aria-hidden="true" />
          <span>{flashlightActive ? 'Mag-Lite On' : 'Mag-Lite [F]'}</span>
        </button>

        <button
          type="button"
          onClick={onTriggerStrobe}
          disabled={!strobeReady}
          className={`flex items-center gap-1 px-2.5 py-1.5 text-xs font-medium rounded-md border transition-colors whitespace-nowrap shrink-0 cursor-pointer ${
            strobeReady
              ? 'bg-[#1a162a] text-violet-200 border-violet-500/50 hover:border-violet-400'
              : 'bg-[#131722] text-slate-500 border-slate-800 opacity-60'
          }`}
          title="EMP / UV Strobe — Disrupt Cameras & Stun Guards (⌘ Cmd / RB)"
        >
          <Zap className="w-3.5 h-3.5 text-violet-400" aria-hidden="true" />
          <span>{strobeReady ? 'EMP Strobe [⌘]' : 'Recharging'}</span>
        </button>

        <button
          type="button"
          onClick={onTossCoin}
          disabled={!coinReady}
          className={`flex items-center gap-1 px-2.5 py-1.5 text-xs font-medium rounded-md border transition-colors whitespace-nowrap shrink-0 cursor-pointer ${
            coinReady
              ? 'bg-[#161c28] text-amber-200 border-amber-500/40 hover:border-amber-400'
              : 'bg-[#131722] text-slate-500 border-slate-800 opacity-60'
          }`}
          title="Toss Subpoena Brass Coin Decoy to Lure Guards (G / X)"
        >
          <Coins className="w-3.5 h-3.5 text-amber-400" aria-hidden="true" />
          <span>{coinReady ? 'Coin Decoy [G]' : 'Cooldown'}</span>
        </button>

        <button
          type="button"
          onClick={onToggleSense}
          className={`flex items-center gap-1 px-2.5 py-1.5 text-xs font-medium rounded-md border transition-colors whitespace-nowrap shrink-0 cursor-pointer ${
            senseActive
              ? 'bg-sky-500 text-[#07111a] border-sky-300'
              : 'bg-[#161c28] text-slate-200 border-slate-700 hover:border-sky-400/60'
          }`}
          title="OPSAT Sonar — Highlight Patrol Cones (X / LB)"
        >
          <Eye className="w-3.5 h-3.5" aria-hidden="true" />
          <span>{senseActive ? 'OPSAT On' : 'OPSAT [X]'}</span>
        </button>

        <button
          type="button"
          onClick={onTogglePerspective}
          className="flex items-center gap-1 px-2.5 py-1.5 text-xs font-medium bg-[#161c28] text-slate-200 border border-slate-700 hover:border-amber-400/60 rounded-md transition-colors whitespace-nowrap shrink-0 cursor-pointer"
          title="Toggle 3rd-Person / 1st-Person Camera (Q)"
        >
          <Camera className="w-3.5 h-3.5 text-amber-300" aria-hidden="true" />
          <span>{perspectiveMode === 'third_person' ? '3rd Cam' : '1st Cam'}</span>
        </button>

        <select
          aria-label="Replay Story Cutscenes"
          value=""
          onChange={(e) => {
            const val = e.target.value as CutsceneId | '';
            if (val) onPlayCutscene(val);
          }}
          className="px-2.5 py-1.5 text-xs bg-[#161c28] text-amber-300 border border-slate-700 hover:border-amber-400/60 rounded-md focus:outline-none cursor-pointer"
        >
          <option value="" disabled>
            Cutscenes
          </option>
          <option value="intro">Act I: Alley Intro</option>
          <option value="boss_alley">Act I Boss: Gatekeeper</option>
          <option value="vault_ambush">Act II: Vault Ambush</option>
          <option value="boss_vault">Act II Boss: Vault Fixer</option>
          <option value="courtroom_entry">Act III: Dept. 402 Entry</option>
          <option value="outro_victory">Outro: Victory</option>
          <option value="outro_defeat">Outro: Retrial</option>
        </select>

        {/* Courtroom Trial Trigger / Camera Presets */}
        {currentLevel === 3 && (
          <div className="flex items-center gap-1.5">
            {!trialActive && (
              <button
                type="button"
                onClick={onStartTrial}
                className="flex items-center gap-1.5 px-3 py-1.5 text-xs font-semibold bg-emerald-500 hover:bg-emerald-400 text-[#09120e] rounded-md transition-colors whitespace-nowrap shrink-0 cursor-pointer"
              >
                <Gavel className="w-3.5 h-3.5" aria-hidden="true" />
                <span>Begin Hearing</span>
              </button>
            )}
            <select
              aria-label="Courtroom Camera Angle"
              value={cameraPreset}
              onChange={(e) => onChangeCameraPreset(e.target.value as TrialCameraPreset)}
              className="px-2.5 py-1.5 text-xs bg-[#161c28] text-slate-200 border border-slate-700 rounded-md focus:outline-none focus:border-amber-400"
            >
              <option value="wide">Wide Bench</option>
              <option value="judge">Judge View</option>
              <option value="counsel">Opposing / DA</option>
              <option value="jury">12-Juror Box</option>
              <option value="witness">Witness Stand</option>
              <option value="explore">Free Walk</option>
            </select>
          </div>
        )}

        {/* Compact Touch/Iframe Movement Pad */}
        <div className="flex items-center gap-1 pl-1 border-l border-slate-800">
          <button
            type="button"
            aria-label="Move Left"
            onPointerDown={() => onVirtualMove(-1, 0)}
            onPointerUp={() => onVirtualMove(0, 0)}
            onPointerLeave={() => onVirtualMove(0, 0)}
            className="p-1.5 text-slate-300 bg-[#161c28] hover:text-white border border-slate-700 rounded cursor-pointer"
          >
            <ArrowLeft className="w-3.5 h-3.5" />
          </button>
          <button
            type="button"
            aria-label="Move Forward"
            onPointerDown={() => onVirtualMove(0, 1)}
            onPointerUp={() => onVirtualMove(0, 0)}
            onPointerLeave={() => onVirtualMove(0, 0)}
            className="p-1.5 text-slate-300 bg-[#161c28] hover:text-white border border-slate-700 rounded cursor-pointer"
          >
            <ArrowUp className="w-3.5 h-3.5" />
          </button>
          <button
            type="button"
            aria-label="Move Backward"
            onPointerDown={() => onVirtualMove(0, -1)}
            onPointerUp={() => onVirtualMove(0, 0)}
            onPointerLeave={() => onVirtualMove(0, 0)}
            className="p-1.5 text-slate-300 bg-[#161c28] hover:text-white border border-slate-700 rounded cursor-pointer"
          >
            <ArrowDown className="w-3.5 h-3.5" />
          </button>
          <button
            type="button"
            aria-label="Move Right"
            onPointerDown={() => onVirtualMove(1, 0)}
            onPointerUp={() => onVirtualMove(0, 0)}
            onPointerLeave={() => onVirtualMove(0, 0)}
            className="p-1.5 text-slate-300 bg-[#161c28] hover:text-white border border-slate-700 rounded cursor-pointer"
          >
            <ArrowRight className="w-3.5 h-3.5" />
          </button>
          <button
            type="button"
            aria-label="Reset Camera"
            onClick={onResetCamera}
            title="Reset Camera Position"
            className="p-1.5 text-slate-300 bg-[#161c28] hover:text-amber-300 border border-slate-700 rounded cursor-pointer"
          >
            <RotateCcw className="w-3.5 h-3.5" />
          </button>
          <button
            type="button"
            onClick={onResetProgress}
            title="Reset Stage Enemies & Puzzles"
            className="px-2 py-1 text-[11px] font-medium text-rose-300 bg-[#161c28] hover:bg-rose-950/50 border border-slate-700 hover:border-rose-500/50 rounded cursor-pointer"
          >
            Reset
          </button>
          <button
            type="button"
            aria-label={isMuted ? 'Unmute Audio' : 'Mute Audio'}
            onClick={onToggleMute}
            title={isMuted ? 'Unmute Audio' : 'Mute Audio'}
            className="p-1.5 text-slate-300 bg-[#161c28] hover:text-amber-300 border border-slate-700 rounded cursor-pointer"
          >
            {isMuted ? <VolumeX className="w-3.5 h-3.5" /> : <Volume2 className="w-3.5 h-3.5" />}
          </button>
        </div>
      </div>
    </div>
  );
}
