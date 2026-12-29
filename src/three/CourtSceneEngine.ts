import * as THREE from 'three';
import { RoomEnvironment } from 'three/addons/environments/RoomEnvironment.js';
import { CutsceneShot } from '../data/cutscenes';
import {
  BossEncounterConfig,
  ClueItem,
  EnemyPatrolConfig,
  EvidenceItem,
  Jurisdiction,
  LevelId,
  NpcProfile,
  PracticeArea,
  PuzzleConfig
} from '../types/legal';
import {
  CharacterRig,
  CharacterRolePreset,
  attachContactShadow,
  createChandelier,
  createCheckpointBeacon,
  createClueBoard,
  createCoverCrateStack,
  createEvidenceStation,
  createFilingCabinet,
  createFireEscape,
  createHideSpot,
  createJudgesBench,
  createMarbleColumn,
  createNoirCharacter,
  createNoirSedan,
  createPuzzleTerminal,
  createSecurityCamera,
  createStreetLamp,
  createVisionCone,
  createVolumetricCone
} from './proceduralModels';
import {
  createBrickFacadeTexture,
  createClueGlyphTexture,
  createContactShadowTexture,
  createDocumentTexture,
  createMahoganyWoodTexture,
  createMarbleFloorTexture,
  createMetalPlateTexture,
  createNeonSignTexture,
  createStateCourtSealTexture,
  createWetAsphaltTexture
} from './proceduralTextures';

export type TrialCameraPreset = 'explore' | 'wide' | 'judge' | 'counsel' | 'witness' | 'jury';
export type PerspectiveMode = 'third_person' | 'first_person';
export type StealthStatus = 'HIDDEN' | 'CAUTION' | 'SPOTTED';

interface InteractiveTarget {
  type: 'evidence' | 'npc' | 'clue' | 'puzzle' | 'boss' | 'hide';
  id: string;
  label: string;
  worldPos: THREE.Vector3;
  mesh: THREE.Object3D;
  beacon?: THREE.Mesh;
  folio?: THREE.Mesh;
  evidence?: EvidenceItem;
  clue?: ClueItem;
  boardMesh?: THREE.Mesh;
  ringMesh?: THREE.Mesh;
  puzzle?: PuzzleConfig;
  puzzleDoor?: THREE.Group;
  puzzleLed?: THREE.Mesh;
  puzzleWheel?: THREE.Mesh;
}

export interface MinimapSnapshot {
  player: { x: number; z: number; yaw: number };
  enemies: { x: number; z: number; state: 'PATROL' | 'SUSPICIOUS' | 'HUNT'; ko: boolean }[];
  hideSpots: { x: number; z: number }[];
  checkpoints: { x: number; z: number; reached: boolean }[];
  objectives: { x: number; z: number; kind: 'clue' | 'puzzle' | 'boss' | 'evidence' }[];
}

interface AnimatedCharacterEntry {
  name: string;
  role: string;
  group: THREE.Group;
  rig: CharacterRig;
  basePos: THREE.Vector3;
  baseRotY: number;
  phaseOffset: number;
  lookAtPlayer: boolean;
  isBoss?: boolean;
}

interface PatrolEnemyInstance {
  config: EnemyPatrolConfig;
  group: THREE.Group;
  rig: CharacterRig;
  visionCone: THREE.Mesh;
  waypointIdx: number;
  stunRemaining: number;
  knockedOutRemaining: number;
  investigatePos: THREE.Vector3 | null;
  investigateTimer: number;
  alertCooldown: number;
  walkPhase: number;
  aiState: 'PATROL' | 'SUSPICIOUS' | 'HUNT';
}

interface SecurityCameraInstance {
  group: THREE.Group;
  headGroup: THREE.Group;
  cone: THREE.Mesh;
  led: THREE.Mesh;
  baseYaw: number;
  phase: number;
  disabledTimer: number;
}

interface AABB {
  minX: number;
  maxX: number;
  minZ: number;
  maxZ: number;
}

const _forward = new THREE.Vector3();
const _right = new THREE.Vector3();
const _move = new THREE.Vector3();
const _camTargetPos = new THREE.Vector3();
const _camLookTarget = new THREE.Vector3();
const _currentLookAt = new THREE.Vector3(0, 1.5, -4);
const _enemyDir = new THREE.Vector3();

export class CourtSceneEngine {
  private container: HTMLElement;
  private renderer: THREE.WebGLRenderer;
  private scene: THREE.Scene;
  private camera: THREE.PerspectiveCamera;
  private isSoftwareGl: boolean;
  private timer = new THREE.Timer();
  private frameId = 0;
  private disposed = false;

  private levelGroup = new THREE.Group();
  private currentLevel: LevelId = 1;
  private jurisdiction: Jurisdiction = 'CA';
  private practiceArea: PracticeArea = 'civil';
  private uvActive = false;
  private flashlightActive = false;
  private trialCameraPreset: TrialCameraPreset = 'explore';
  private perspectiveMode: PerspectiveMode = 'third_person';

  // Player Avatar & Late-2000s PS2/GameCube Locomotion
  private playerGroup: THREE.Group | null = null;
  private playerRig: CharacterRig | null = null;
  private playerPos = new THREE.Vector3(0, 0, 6.2);
  private playerFacingYaw = Math.PI;
  private yaw = 0;
  private pitch = -0.18;
  private isCrouching = false;
  private dashTimer = 0;
  private dashCooldown = 0;
  private strobeCooldown = 0;
  private strobeRing: THREE.Mesh | null = null;
  private strobeTimer = 0;
  private stamina = 100;
  private suspicion = 0;
  private stealthStatus: StealthStatus = 'HIDDEN';
  private lightExposure = 20;
  private lightZones: { x: number; z: number; radius: number }[] = [];
  private securityCameras: SecurityCameraInstance[] = [];
  private isHiddenInCover = false;
  private activeHideSpotPos: THREE.Vector3 | null = null;
  private checkpoints: { id: string; x: number; z: number; reached: boolean; ring: THREE.Mesh }[] = [];
  private lastCheckpointPos = new THREE.Vector3(0, 0, 6.4);
  private coinCooldown = 0;
  private lureRing: THREE.Mesh | null = null;
  private lureTimer = 0;
  private lurePos = new THREE.Vector3();
  private detectiveSenseTimer = 0;
  private keys: Record<string, boolean> = {};
  private virtualMove = { x: 0, z: 0 };
  private pointerDownPos: { x: number; y: number } | null = null;
  private isDraggingOrbit = false;
  private lastOrbitPos = { x: 0, y: 0 };
  private strideAccum = 0;
  private walkBobPhase = 0;

  // Collision, Characters, Enemies & Raycasting
  private colliders: AABB[] = [];
  private gateCollider: AABB | null = null;
  private interactives: InteractiveTarget[] = [];
  private characterRigs: AnimatedCharacterEntry[] = [];
  private patrolEnemies: PatrolEnemyInstance[] = [];
  private activeSpeakerName: string | null = null;
  private raycaster = new THREE.Raycaster();
  private pointerNdc = new THREE.Vector2();
  private lastHoverCheck = 0;
  private nearestPrompt: string | null = null;

  // Dynamic Scene References
  private rainPoints: THREE.Points | null = null;
  private steamPoints: THREE.Points | null = null;
  private uvSpotLight: THREE.SpotLight | null = null;
  private flashlightSpot: THREE.SpotLight | null = null;
  private shadowTex: THREE.CanvasTexture;
  private maxAnisotropy = 4;
  private disposableTextures: THREE.Texture[] = [];

  // Boss Standoff & Hit Flash State
  private activeBossPos: THREE.Vector3 | null = null;
  private bossHitFlashTimer = 0;

  // Callbacks
  private onInteractEvidence: (evidenceId: string) => void;
  private onInteractNpc: (npcId: string) => void;
  private onInteractClue: (clueId: string) => void;
  private onInteractPuzzle: (puzzleId: string) => void;
  private onInteractBoss: (bossId: string) => void;
  private onEnemyAlert: (enemyName: string) => void;
  private onSilentTakedown: (enemyName: string) => void;
  private onToggleUvFromGamepad: () => void;
  private onToggleDossierFromGamepad: () => void;
  private onCheckpointReached: (label: string) => void;
  private onPlayerStateHud: (state: {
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
  }) => void;
  private prevGamepadButtons: boolean[] = [];
  private gamepadConnected = false;
  private gamepadMove = { x: 0, z: 0 };
  private gamepadLook = { x: 0, y: 0 };
  private gamepadSprint = false;
  private onHoverLabel: (label: string | null) => void;
  private onContextLostState: (lost: boolean) => void;
  private onFootstep?: (level: LevelId, sprinting: boolean, crouching: boolean) => void;
  private onAutoExplorePreset?: () => void;

  // Cached Campaign State
  private evidenceList: EvidenceItem[] = [];
  private npcList: NpcProfile[] = [];
  private clueList: ClueItem[] = [];
  private puzzleList: PuzzleConfig[] = [];
  private enemyList: EnemyPatrolConfig[] = [];
  private bossList: BossEncounterConfig[] = [];
  private solvedPuzzles: Record<string, boolean> = {};
  private defeatedBosses: Record<string, boolean> = {};
  private discoveredClues: Record<string, boolean> = {};

  // Scripted Cutscene Director
  private activeShot: CutsceneShot | null = null;
  private shotElapsedMs = 0;
  private shakeIntensity = 0;
  private lightningLight: THREE.DirectionalLight | null = null;
  private cutsceneProwler: THREE.Group | null = null;
  private cutsceneRimLight: THREE.SpotLight | null = null;

  constructor(
    container: HTMLElement,
    options: {
      jurisdiction: Jurisdiction;
      practiceArea: PracticeArea;
      evidence: EvidenceItem[];
      npcs: NpcProfile[];
      clues?: ClueItem[];
      puzzles?: PuzzleConfig[];
      enemies?: EnemyPatrolConfig[];
      bosses?: BossEncounterConfig[];
      solvedPuzzles?: Record<string, boolean>;
      defeatedBosses?: Record<string, boolean>;
      discoveredClues?: Record<string, boolean>;
      onInteractEvidence: (evidenceId: string) => void;
      onInteractNpc: (npcId: string) => void;
      onInteractClue?: (clueId: string) => void;
      onInteractPuzzle?: (puzzleId: string) => void;
      onInteractBoss?: (bossId: string) => void;
      onEnemyAlert?: (enemyName: string) => void;
      onSilentTakedown?: (enemyName: string) => void;
      onToggleUvFromGamepad?: () => void;
      onToggleDossierFromGamepad?: () => void;
      onCheckpointReached?: (label: string) => void;
      onPlayerStateHud?: (state: {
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
      }) => void;
      onHoverLabel: (label: string | null) => void;
      onContextLostState: (lost: boolean) => void;
      onFootstep?: (level: LevelId, sprinting: boolean, crouching: boolean) => void;
      onAutoExplorePreset?: () => void;
    }
  ) {
    this.container = container;
    this.jurisdiction = options.jurisdiction;
    this.practiceArea = options.practiceArea;
    this.evidenceList = options.evidence;
    this.npcList = options.npcs;
    this.cluesAssign(options);
    this.onInteractEvidence = options.onInteractEvidence;
    this.onInteractNpc = options.onInteractNpc;
    this.onInteractClue = options.onInteractClue ?? (() => {});
    this.onInteractPuzzle = options.onInteractPuzzle ?? (() => {});
    this.onInteractBoss = options.onInteractBoss ?? (() => {});
    this.onEnemyAlert = options.onEnemyAlert ?? (() => {});
    this.onSilentTakedown = options.onSilentTakedown ?? (() => {});
    this.onToggleUvFromGamepad = options.onToggleUvFromGamepad ?? (() => {});
    this.onToggleDossierFromGamepad = options.onToggleDossierFromGamepad ?? (() => {});
    this.onCheckpointReached = options.onCheckpointReached ?? (() => {});
    this.onPlayerStateHud = options.onPlayerStateHud ?? (() => {});
    this.onHoverLabel = options.onHoverLabel;
    this.onContextLostState = options.onContextLostState;
    this.onFootstep = options.onFootstep;
    this.onAutoExplorePreset = options.onAutoExplorePreset;

    this.isSoftwareGl = (() => {
      const gl = document.createElement('canvas').getContext('webgl2');
      if (!gl) return true;
      const ext = gl.getExtension('WEBGL_debug_renderer_info');
      const param = ext ? ext.UNMASKED_RENDERER_WEBGL : gl.RENDERER;
      const gpu = String(gl.getParameter(param));
      gl.getExtension('WEBGL_lose_context')?.loseContext();
      return /SwiftShader|llvmpipe|softpipe|Software|Basic Render/i.test(gpu);
    })();

    const width = container.clientWidth || window.innerWidth;
    const height = container.clientHeight || window.innerHeight;

    this.renderer = new THREE.WebGLRenderer({
      antialias: !this.isSoftwareGl,
      powerPreference: 'high-performance'
    });
    this.renderer.outputColorSpace = THREE.SRGBColorSpace;
    this.renderer.toneMapping = THREE.ACESFilmicToneMapping;
    this.renderer.toneMappingExposure = 1.12;
    this.renderer.setPixelRatio(this.isSoftwareGl ? 1 : Math.min(window.devicePixelRatio, 2));
    this.renderer.setSize(width, height);
    this.renderer.shadowMap.enabled = !this.isSoftwareGl;
    this.renderer.shadowMap.type = THREE.PCFShadowMap;
    this.timer.connect(document);
    container.appendChild(this.renderer.domElement);

    this.maxAnisotropy = this.renderer.capabilities.getMaxAnisotropy();

    this.scene = new THREE.Scene();
    this.camera = new THREE.PerspectiveCamera(58, width / height, 0.1, 140);

    const pmremGenerator = new THREE.PMREMGenerator(this.renderer);
    const roomEnv = new RoomEnvironment();
    this.scene.environment = pmremGenerator.fromScene(roomEnv, 0.04).texture;
    roomEnv.dispose();
    pmremGenerator.dispose();

    this.shadowTex = createContactShadowTexture();
    this.scene.add(this.levelGroup);

    this.buildLevel(1);

    if (!this.isSoftwareGl) {
      this.renderer.compile(this.scene, this.camera);
    }

    this.bindEvents();
    this.tick();
  }

  private cluesAssign(options: {
    clues?: ClueItem[];
    puzzles?: PuzzleConfig[];
    enemies?: EnemyPatrolConfig[];
    bosses?: BossEncounterConfig[];
    solvedPuzzles?: Record<string, boolean>;
    defeatedBosses?: Record<string, boolean>;
    discoveredClues?: Record<string, boolean>;
  }) {
    this.clueList = options.clues ?? [];
    this.puzzleList = options.puzzles ?? [];
    this.enemyList = options.enemies ?? [];
    this.bossList = options.bosses ?? [];
    this.solvedPuzzles = options.solvedPuzzles ?? {};
    this.defeatedBosses = options.defeatedBosses ?? {};
    this.discoveredClues = options.discoveredClues ?? {};
  }

  private clearLevelGroup() {
    this.interactives = [];
    this.characterRigs = [];
    this.patrolEnemies = [];
    this.securityCameras = [];
    this.lightZones = [];
    this.checkpoints = [];
    this.isHiddenInCover = false;
    this.activeHideSpotPos = null;
    this.colliders = [];
    this.gateCollider = null;
    this.rainPoints = null;
    this.steamPoints = null;
    this.uvSpotLight = null;
    this.flashlightSpot = null;
    this.playerGroup = null;
    this.playerRig = null;
    this.strobeRing = null;
    this.lureRing = null;

    this.disposableTextures.forEach((t) => t.dispose());
    this.disposableTextures = [];

    const disposeObject = (obj: THREE.Object3D) => {
      if ((obj as THREE.Mesh).isMesh || (obj as THREE.Points).isPoints) {
        const mesh = obj as THREE.Mesh;
        mesh.geometry?.dispose();
        if (Array.isArray(mesh.material)) {
          mesh.material.forEach((m) => m.dispose());
        } else if (mesh.material) {
          mesh.material.dispose();
        }
      }
    };

    this.levelGroup.traverse(disposeObject);
    while (this.levelGroup.children.length > 0) {
      this.levelGroup.remove(this.levelGroup.children[0]);
    }
  }

  public setActiveSpeaker(speakerName: string | null) {
    this.activeSpeakerName = speakerName;
  }

  public setBossEncounterPos(pos: [number, number, number] | null) {
    this.activeBossPos = pos ? new THREE.Vector3(pos[0], pos[1], pos[2]) : null;
  }

  public triggerBossHitFlash() {
    this.bossHitFlashTimer = 0.28;
    this.shakeIntensity = 0.16;
  }

  public toggleCameraPerspective() {
    this.perspectiveMode =
      this.perspectiveMode === 'third_person' ? 'first_person' : 'third_person';
    if (this.playerGroup) {
      this.playerGroup.visible = this.perspectiveMode === 'third_person' || this.activeShot !== null;
    }
  }

  public toggleFlashlight() {
    this.flashlightActive = !this.flashlightActive;
    if (this.flashlightSpot) {
      this.flashlightSpot.intensity = this.flashlightActive ? 6.5 : 0;
    }
    this.emitHudState(false);
  }

  public tossDistractionCoin() {
    if (this.coinCooldown > 0 || this.activeShot || this.currentLevel === 3) return;
    this.coinCooldown = 5.0;
    this.lureTimer = 1.1;
    const dist = 5.5;
    this.lurePos.set(
      THREE.MathUtils.clamp(this.playerPos.x + Math.sin(this.playerFacingYaw) * dist, -7.2, 7.2),
      0.06,
      THREE.MathUtils.clamp(this.playerPos.z + Math.cos(this.playerFacingYaw) * dist, -9.0, 9.0)
    );
    if (this.lureRing) {
      this.lureRing.position.copy(this.lurePos);
      this.lureRing.scale.setScalar(0.3);
      this.lureRing.visible = true;
    }
    this.patrolEnemies.forEach((en) => {
      if (en.knockedOutRemaining <= 0 && en.group.position.distanceTo(this.lurePos) < 10.5) {
        en.investigatePos = this.lurePos.clone();
        en.investigateTimer = 5.0;
      }
    });
    this.emitHudState(false);
  }

  public toggleDetectiveSense() {
    if (this.detectiveSenseTimer > 0) {
      this.detectiveSenseTimer = 0;
    } else {
      this.detectiveSenseTimer = 5.5;
    }
    this.emitHudState(false);
  }

  private emitHudState(sprinting: boolean) {
    const minimap: MinimapSnapshot = {
      player: { x: this.playerPos.x, z: this.playerPos.z, yaw: this.playerFacingYaw },
      enemies: this.patrolEnemies.map((e) => ({
        x: e.group.position.x,
        z: e.group.position.z,
        state: e.aiState,
        ko: e.knockedOutRemaining > 0
      })),
      hideSpots: this.interactives
        .filter((i) => i.type === 'hide')
        .map((i) => ({ x: i.worldPos.x, z: i.worldPos.z })),
      checkpoints: this.checkpoints.map((c) => ({ x: c.x, z: c.z, reached: c.reached })),
      objectives: this.interactives
        .filter((i) => i.type === 'clue' || i.type === 'puzzle' || i.type === 'boss' || i.type === 'evidence')
        .map((i) => ({
          x: i.worldPos.x,
          z: i.worldPos.z,
          kind: i.type as 'clue' | 'puzzle' | 'boss' | 'evidence'
        }))
    };

    this.onPlayerStateHud({
      crouching: this.isCrouching,
      sprinting,
      strobeReady: this.strobeCooldown <= 0,
      flashlightActive: this.flashlightActive,
      coinReady: this.coinCooldown <= 0,
      senseActive: this.detectiveSenseTimer > 0,
      hiddenInCover: this.isHiddenInCover,
      stamina: Math.round(this.stamina),
      suspicion: Math.round(this.suspicion),
      stealthStatus: this.stealthStatus,
      lightExposure: Math.round(this.lightExposure),
      nearestAction: this.nearestPrompt,
      perspective: this.perspectiveMode,
      gamepadConnected: this.gamepadConnected,
      minimap
    });
  }

  private pollXboxGamepad() {
    if (typeof navigator === 'undefined' || !navigator.getGamepads) return;
    const pads = navigator.getGamepads();
    const pad = Array.from(pads).find((p) => p && p.connected) ?? null;

    if (!pad) {
      if (this.gamepadConnected) {
        this.gamepadConnected = false;
        this.gamepadMove = { x: 0, z: 0 };
        this.gamepadLook = { x: 0, y: 0 };
        this.gamepadSprint = false;
        this.emitHudState(false);
      }
      return;
    }

    if (!this.gamepadConnected) {
      this.gamepadConnected = true;
      this.emitHudState(false);
    }

    const deadzone = (v: number) => (Math.abs(v) < 0.18 ? 0 : (v - Math.sign(v) * 0.18) / 0.82);
    this.gamepadMove.x = deadzone(pad.axes[0] ?? 0);
    this.gamepadMove.z = -deadzone(pad.axes[1] ?? 0);
    this.gamepadLook.x = -deadzone(pad.axes[2] ?? 0);
    this.gamepadLook.y = -deadzone(pad.axes[3] ?? 0);
    this.gamepadSprint = (pad.buttons[7]?.value ?? 0) > 0.35;

    const justPressed = (idx: number) =>
      Boolean(pad.buttons[idx]?.pressed) && !this.prevGamepadButtons[idx];

    if (!this.activeShot) {
      if (justPressed(0)) this.interactNearest(); // A = Interact / Takedown
      if (justPressed(1) && this.dashCooldown <= 0 && this.stamina >= 25) {
        // B = Dodge Roll
        this.dashTimer = 0.24;
        this.dashCooldown = 1.1;
        this.stamina = Math.max(0, this.stamina - 25);
      }
      if (justPressed(2)) this.tossDistractionCoin(); // X = Coin Lure
      if (justPressed(3)) this.onToggleUvFromGamepad(); // Y = UV Scan
      if (justPressed(4)) this.toggleDetectiveSense(); // LB = Detective Sense
      if (justPressed(5)) this.triggerUvStrobe(); // RB = UV Strobe Stun
      if (justPressed(6)) this.toggleFlashlight(); // LT = Flashlight
      if (justPressed(8)) this.resetCameraView(); // View/Back = Reset Cam
      if (justPressed(9)) this.onToggleDossierFromGamepad(); // Menu/Start = Dossier
      if (justPressed(10)) this.isCrouching = !this.isCrouching; // L3 = Crouch
      if (justPressed(11)) this.toggleCameraPerspective(); // R3 = 3rd/1st Cam
    }

    this.prevGamepadButtons = pad.buttons.map((b) => Boolean(b.pressed));
  }

  public triggerUvStrobe() {
    if (this.strobeCooldown > 0 || this.activeShot) return;
    this.strobeCooldown = 6.0;
    this.strobeTimer = 0.45;
    if (this.strobeRing) {
      this.strobeRing.visible = true;
      this.strobeRing.scale.setScalar(0.2);
    }
    this.patrolEnemies.forEach((en) => {
      if (en.group.position.distanceTo(this.playerPos) < 6.5) {
        en.stunRemaining = 4.8;
      }
    });
    // EMP / UV Strobe also temporarily shorts out nearby security cameras!
    this.securityCameras.forEach((cam) => {
      if (cam.group.position.distanceTo(this.playerPos) < 8.5) {
        cam.disabledTimer = 8.0;
      }
    });
  }

  public interactNearest() {
    if (this.activeShot) return;

    if (this.isHiddenInCover) {
      this.isHiddenInCover = false;
      this.activeHideSpotPos = null;
      this.emitHudState(false);
      return;
    }

    // Priority 1: Silent Takedown on nearby unaware or stunned enemy
    for (const en of this.patrolEnemies) {
      if (en.knockedOutRemaining > 0) continue;
      const dist = en.group.position.distanceTo(this.playerPos);
      if (dist < 2.15 && (en.stunRemaining > 0 || this.suspicion < 65)) {
        en.knockedOutRemaining = 18.0;
        en.stunRemaining = 0;
        en.investigatePos = null;
        this.suspicion = Math.max(0, this.suspicion - 35);
        this.shakeIntensity = 0.08;
        this.onSilentTakedown(en.config.name);
        return;
      }
    }

    let best: InteractiveTarget | null = null;
    let bestDist = 3.1;
    for (const item of this.interactives) {
      const d = Math.hypot(
        item.worldPos.x - this.playerPos.x,
        item.worldPos.z - this.playerPos.z
      );
      if (d < bestDist) {
        bestDist = d;
        best = item;
      }
    }
    if (!best) return;
    this.dispatchInteraction(best.type, best.id);
  }

  private dispatchInteraction(type: InteractiveTarget['type'], id: string) {
    if (type === 'evidence') this.onInteractEvidence(id);
    else if (type === 'npc') this.onInteractNpc(id);
    else if (type === 'clue') this.onInteractClue(id);
    else if (type === 'puzzle') this.onInteractPuzzle(id);
    else if (type === 'boss') this.onInteractBoss(id);
    else if (type === 'hide') {
      const target = this.interactives.find((i) => i.id === id);
      if (target) {
        this.isHiddenInCover = !this.isHiddenInCover;
        this.activeHideSpotPos = this.isHiddenInCover ? target.worldPos.clone() : null;
        if (this.isHiddenInCover) {
          this.isCrouching = true;
          this.flashlightActive = false;
          if (this.flashlightSpot) this.flashlightSpot.intensity = 0;
        }
        this.emitHudState(false);
      }
    }
  }

  public syncProgressionFlags(flags: {
    solvedPuzzles: Record<string, boolean>;
    defeatedBosses: Record<string, boolean>;
    discoveredClues: Record<string, boolean>;
  }) {
    this.solvedPuzzles = flags.solvedPuzzles;
    this.defeatedBosses = flags.defeatedBosses;
    this.discoveredClues = flags.discoveredClues;

    this.interactives.forEach((item) => {
      if (item.type === 'puzzle' && item.puzzle) {
        const solved = Boolean(this.solvedPuzzles[item.puzzle.id]);
        if (item.puzzleLed) {
          (item.puzzleLed.material as THREE.MeshBasicMaterial).color.setHex(
            solved ? 0x10b981 : 0xef4444
          );
        }
        if (item.puzzleDoor) {
          if (this.currentLevel === 1) {
            item.puzzleDoor.position.x = solved ? -2.2 : 0;
            if (solved && this.gateCollider) {
              this.colliders = this.colliders.filter((c) => c !== this.gateCollider);
              this.gateCollider = null;
            }
          } else {
            item.puzzleDoor.rotation.y = solved ? -1.1 : 0;
            item.puzzleDoor.position.set(solved ? -0.55 : 0, 0, solved ? 0.45 : 0);
          }
        }
      }
    });
  }

  public resetStageState() {
    this.suspicion = 0;
    this.stealthStatus = 'HIDDEN';
    this.stamina = 100;
    this.isHiddenInCover = false;
    this.activeHideSpotPos = null;
    this.playerPos.copy(this.lastCheckpointPos);
    this.playerFacingYaw = Math.PI;
    this.buildLevel(this.currentLevel);
    this.emitHudState(false);
  }

  private registerCharacterRig(
    name: string,
    role: string,
    group: THREE.Group,
    lookAtPlayer: boolean,
    phaseOffset: number,
    isBoss = false
  ) {
    const rig = group.userData.rig as CharacterRig | undefined;
    if (!rig) return;
    this.characterRigs.push({
      name,
      role,
      group,
      rig,
      basePos: group.position.clone(),
      baseRotY: group.rotation.y,
      phaseOffset,
      lookAtPlayer,
      isBoss
    });
  }

  public updateCampaignData(
    jurisdiction: Jurisdiction,
    practiceArea: PracticeArea,
    evidence: EvidenceItem[],
    npcs: NpcProfile[],
    rebuild = true,
    extras?: {
      clues?: ClueItem[];
      puzzles?: PuzzleConfig[];
      enemies?: EnemyPatrolConfig[];
      bosses?: BossEncounterConfig[];
      solvedPuzzles?: Record<string, boolean>;
      defeatedBosses?: Record<string, boolean>;
      discoveredClues?: Record<string, boolean>;
    }
  ) {
    this.jurisdiction = jurisdiction;
    this.practiceArea = practiceArea;
    this.evidenceList = evidence;
    this.npcList = npcs;
    if (extras) {
      this.cluesAssign(extras);
    }
    if (rebuild) {
      this.buildLevel(this.currentLevel);
    }
  }

  public setLevel(level: LevelId) {
    if (this.currentLevel === level) return;
    this.currentLevel = level;
    this.trialCameraPreset = level === 3 ? 'wide' : 'explore';
    this.buildLevel(level);
  }

  public setTrialCameraPreset(preset: TrialCameraPreset) {
    this.trialCameraPreset = preset;
  }

  public resetCameraView() {
    this.playerPos.set(0, 0, this.currentLevel === 3 ? 5.8 : 6.4);
    this.playerFacingYaw = Math.PI;
    this.yaw = 0;
    this.pitch = -0.18;
    if (this.currentLevel === 3) {
      this.trialCameraPreset = 'explore';
    }
  }

  public setVirtualMove(x: number, z: number) {
    this.virtualMove.x = x;
    this.virtualMove.z = z;
  }

  private clearCutsceneProps() {
    if (this.lightningLight) {
      this.levelGroup.remove(this.lightningLight);
      this.lightningLight = null;
    }
    if (this.cutsceneProwler) {
      this.levelGroup.remove(this.cutsceneProwler);
      this.cutsceneProwler = null;
    }
    if (this.cutsceneRimLight) {
      this.levelGroup.remove(this.cutsceneRimLight);
      this.cutsceneRimLight = null;
    }
  }

  public setCutsceneShot(shot: CutsceneShot | null) {
    if (!shot) {
      this.stopCutscene();
      return;
    }

    if (this.currentLevel !== shot.level) {
      this.buildLevel(shot.level);
    }
    this.clearCutsceneProps();

    this.activeShot = shot;
    this.shotElapsedMs = 0;
    this.shakeIntensity = shot.fx === 'slam' || shot.fx === 'gavel' ? 0.14 : 0;

    if (this.playerGroup) {
      this.playerGroup.visible = true;
    }

    if (!this.isSoftwareGl) {
      this.renderer.setPixelRatio(0.8);
    }

    if (shot.fx === 'lightning') {
      this.lightningLight = new THREE.DirectionalLight(0xbcd6ff, 0);
      this.lightningLight.position.set(-8, 14, 6);
      this.levelGroup.add(this.lightningLight);
    }

    if (shot.actorPose === 'prowler_post') {
      this.cutsceneProwler = createNoirCharacter({
        coatColor: 0x0d0f14,
        accentColor: 0x7f1d1d,
        rolePreset: 'prowler',
        hairStyle: 'fedora',
        shadowTex: this.shadowTex
      });
      this.cutsceneProwler.position.set(-4.3, 0, -3.6);
      this.cutsceneProwler.rotation.y = Math.PI;
      this.levelGroup.add(this.cutsceneProwler);
    }

    this.cutsceneRimLight = new THREE.SpotLight(
      shot.mood === 'triumph' ? 0xffd17a : shot.mood === 'action' ? 0xff6b5a : 0x7aa8ff,
      3.8,
      18,
      Math.PI / 5,
      0.55,
      1.2
    );
    this.cutsceneRimLight.position.set(shot.camEnd[0] + 2, shot.camEnd[1] + 2.4, shot.camEnd[2] + 1);
    this.cutsceneRimLight.target.position.set(shot.lookAtEnd[0], shot.lookAtEnd[1], shot.lookAtEnd[2]);
    this.levelGroup.add(this.cutsceneRimLight);
    this.levelGroup.add(this.cutsceneRimLight.target);

    if (shot.fx === 'uv_flash') {
      this.setUvMode(true);
    }
  }

  public stopCutscene() {
    this.activeShot = null;
    this.shotElapsedMs = 0;
    this.shakeIntensity = 0;
    this.clearCutsceneProps();
    if (this.playerGroup) {
      this.playerGroup.visible = this.perspectiveMode === 'third_person';
    }
    if (!this.isSoftwareGl) {
      this.renderer.setPixelRatio(Math.min(window.devicePixelRatio, 2));
    }
    this.camera.fov = 58;
    this.camera.rotation.z = 0;
    this.camera.updateProjectionMatrix();
  }

  public setUvMode(active: boolean) {
    this.uvActive = active;
    if (this.uvSpotLight) {
      this.uvSpotLight.intensity = active ? 7.5 : 0;
    }
    if (this.playerGroup) {
      this.playerGroup.traverse((child) => {
        if (child.name === 'trifocal_lens') {
          ((child as THREE.Mesh).material as THREE.MeshBasicMaterial).color.setHex(
            active ? 0xa855f7 : 0x22c55e
          );
        }
      });
    }
    this.interactives.forEach((item) => {
      if (item.type === 'evidence' && item.folio && item.evidence) {
        const mesh = item.folio as THREE.Mesh;
        const mat = mesh.material as THREE.MeshStandardMaterial;
        const newTex = createDocumentTexture(
          item.evidence.title,
          item.evidence.uvSecret,
          active,
          this.maxAnisotropy
        );
        this.disposableTextures.push(newTex);
        mat.map = newTex;
        mat.emissive.setHex(active ? 0x8b5cf6 : 0xd4a359);
        mat.emissiveIntensity = active ? 0.58 : item.evidence.collected ? 0.05 : 0.22;
        mat.needsUpdate = true;
      } else if (item.type === 'clue' && item.boardMesh && item.clue) {
        const mat = item.boardMesh.material as THREE.MeshStandardMaterial;
        const newTex = createClueGlyphTexture(
          item.clue.title,
          item.clue.codeFragment,
          active,
          this.maxAnisotropy
        );
        this.disposableTextures.push(newTex);
        mat.map = newTex;
        mat.emissive.setHex(active ? 0xa855f7 : 0x38bdf8);
        mat.emissiveIntensity = active ? 0.72 : 0.22;
        mat.needsUpdate = true;
        if (item.ringMesh) {
          (item.ringMesh.material as THREE.MeshBasicMaterial).color.setHex(
            active ? 0xa855f7 : 0x38bdf8
          );
        }
      }
    });
  }

  public buildLevel(level: LevelId) {
    this.currentLevel = level;
    this.clearLevelGroup();

    this.playerPos.set(0, 0, level === 3 ? 5.6 : 6.4);
    this.lastCheckpointPos.copy(this.playerPos);
    this.playerFacingYaw = Math.PI;
    this.yaw = 0;
    this.pitch = -0.18;
    this.isCrouching = false;

    // Spawn Visible Late-2000s Splinter Cell Tactical Operative Avatar
    this.playerGroup = createNoirCharacter({
      coatColor: 0x161b24,
      accentColor: 0x22c55e,
      rolePreset: 'player',
      hairStyle: 'tousled',
      shadowTex: this.shadowTex
    });
    this.playerGroup.position.copy(this.playerPos);
    this.playerGroup.rotation.y = this.playerFacingYaw;
    this.playerGroup.visible = this.perspectiveMode === 'third_person';
    this.levelGroup.add(this.playerGroup);
    this.playerRig = (this.playerGroup.userData.rig as CharacterRig) ?? null;

    // UV Strobe Flash Shockwave Ring attached around player
    this.strobeRing = new THREE.Mesh(
      new THREE.RingGeometry(0.6, 0.95, 24),
      new THREE.MeshBasicMaterial({
        color: 0xa855f7,
        side: THREE.DoubleSide,
        transparent: true,
        opacity: 0.85
      })
    );
    this.strobeRing.rotation.x = -Math.PI / 2;
    this.strobeRing.position.y = 0.12;
    this.strobeRing.visible = false;
    this.playerGroup.add(this.strobeRing);

    // Distraction Coin Audio Lure Ring
    this.lureRing = new THREE.Mesh(
      new THREE.RingGeometry(0.35, 0.55, 24),
      new THREE.MeshBasicMaterial({
        color: 0xfacc15,
        side: THREE.DoubleSide,
        transparent: true,
        opacity: 0.85
      })
    );
    this.lureRing.rotation.x = -Math.PI / 2;
    this.lureRing.visible = false;
    this.levelGroup.add(this.lureRing);

    // Handheld UV SpotLight beam projecting forward from player
    this.uvSpotLight = new THREE.SpotLight(
      0x9333ea,
      this.uvActive ? 7.5 : 0,
      14,
      Math.PI / 4.5,
      0.55,
      1.2
    );
    this.uvSpotLight.position.set(0, 1.35, 0);
    this.levelGroup.add(this.uvSpotLight);
    this.levelGroup.add(this.uvSpotLight.target);

    // Standard Warm-White Flashlight SpotLight toggled via [F]
    this.flashlightSpot = new THREE.SpotLight(
      0xfff3d6,
      this.flashlightActive ? 6.5 : 0,
      18,
      Math.PI / 4.2,
      0.5,
      1.1
    );
    this.flashlightSpot.position.set(0, 1.35, 0);
    this.levelGroup.add(this.flashlightSpot);
    this.levelGroup.add(this.flashlightSpot.target);

    if (level === 1) {
      this.buildLevel1Alley();
    } else if (level === 2) {
      this.buildLevel2Vault();
    } else {
      this.buildLevel3Courtroom();
    }

    this.spawnLevelEntities(level);
  }

  private buildLevel1Alley() {
    this.scene.background = new THREE.Color(0x090c14);
    this.scene.fog = new THREE.FogExp2(0x090c14, 0.036);

    const hemi = new THREE.HemisphereLight(0x5b7db3, 0x161922, 0.9);
    this.levelGroup.add(hemi);

    const moonKey = new THREE.DirectionalLight(0xc2d4ff, 1.2);
    moonKey.position.set(8, 16, 10);
    moonKey.castShadow = !this.isSoftwareGl;
    moonKey.shadow.mapSize.set(1024, 1024);
    moonKey.shadow.camera.left = -14;
    moonKey.shadow.camera.right = 14;
    moonKey.shadow.camera.top = 14;
    moonKey.shadow.camera.bottom = -14;
    moonKey.shadow.bias = -0.0005;
    this.levelGroup.add(moonKey);

    const { map: asphaltMap, roughnessMap: asphaltRough } = createWetAsphaltTexture(this.maxAnisotropy);
    this.disposableTextures.push(asphaltMap, asphaltRough);
    const ground = new THREE.Mesh(
      new THREE.PlaneGeometry(140, 140),
      new THREE.MeshStandardMaterial({
        map: asphaltMap,
        roughnessMap: asphaltRough,
        roughness: 0.4,
        metalness: 0.22
      })
    );
    ground.rotation.x = -Math.PI / 2;
    ground.receiveShadow = true;
    this.levelGroup.add(ground);

    const curbMat = new THREE.MeshStandardMaterial({ color: 0x262b36, roughness: 0.85, metalness: 0.05 });
    [-7.5, 7.5].forEach((x) => {
      const curb = new THREE.Mesh(new THREE.BoxGeometry(3.2, 0.16, 36), curbMat);
      curb.position.set(x, 0.08, -4);
      curb.receiveShadow = true;
      this.levelGroup.add(curb);
    });

    const brickTex = createBrickFacadeTexture(this.maxAnisotropy);
    this.disposableTextures.push(brickTex);
    const brickMat = new THREE.MeshStandardMaterial({
      map: brickTex,
      roughness: 0.8,
      metalness: 0.05
    });

    if (this.practiceArea === 'criminal') {
      // Outdoor Trailhead / Dry Creek Embankment (CA) or Rural Fernley Perimeter (NV)
      const earthMat = new THREE.MeshStandardMaterial({ color: 0x26211c, roughness: 0.92, metalness: 0.02 });
      const creekBed = new THREE.Mesh(new THREE.BoxGeometry(4.2, 0.08, 36), earthMat);
      creekBed.position.set(-5.2, 0.04, -4);
      creekBed.receiveShadow = true;
      this.levelGroup.add(creekBed);

      const postMat = new THREE.MeshStandardMaterial({ color: 0x3b2a1e, roughness: 0.85 });
      [-7.8, 7.8].forEach((fx) => {
        for (let fz = -10; fz <= 6; fz += 4) {
          const post = new THREE.Mesh(new THREE.CylinderGeometry(0.11, 0.13, 1.35, 6), postMat);
          post.position.set(fx, 0.675, fz);
          post.castShadow = true;
          this.levelGroup.add(post);
        }
        const rail = new THREE.Mesh(new THREE.BoxGeometry(0.12, 0.1, 18), postMat);
        rail.position.set(fx, 1.05, -2);
        this.levelGroup.add(rail);
      });

      // Low-poly PS2 Pine / Brush Silhouettes flanking the trailhead
      const foliageMat = new THREE.MeshPhongMaterial({ color: 0x16261c, shininess: 6 });
      const trunkMat = new THREE.MeshPhongMaterial({ color: 0x2b1d14, shininess: 4 });
      [
        [-9.6, -8],
        [-10.2, 0],
        [9.6, -10],
        [10.1, -2],
        [-9.5, 5]
      ].forEach(([tx, tz]) => {
        const trunk = new THREE.Mesh(new THREE.CylinderGeometry(0.18, 0.25, 2.2, 6), trunkMat);
        trunk.position.set(tx, 1.1, tz);
        this.levelGroup.add(trunk);
        const crown = new THREE.Mesh(new THREE.ConeGeometry(1.45, 3.8, 7), foliageMat);
        crown.position.set(tx, 3.6, tz);
        this.levelGroup.add(crown);
      });

      // Substation / Trailhead Brick Outpost on left flank for Neon Sign mount
      const outpost = new THREE.Mesh(new THREE.BoxGeometry(3.2, 4.8, 8), brickMat);
      outpost.position.set(-9.5, 2.4, -3.5);
      outpost.castShadow = true;
      this.levelGroup.add(outpost);
    } else {
      const leftBuilding = new THREE.Mesh(new THREE.BoxGeometry(6, 9.5, 28), brickMat);
      leftBuilding.position.set(-10.8, 4.75, -5);
      leftBuilding.castShadow = true;
      leftBuilding.receiveShadow = true;
      this.levelGroup.add(leftBuilding);

      const rightBuilding = new THREE.Mesh(new THREE.BoxGeometry(6, 9.5, 28), brickMat);
      rightBuilding.position.set(10.8, 4.75, -5);
      rightBuilding.castShadow = true;
      rightBuilding.receiveShadow = true;
      this.levelGroup.add(rightBuilding);

      // Fire Escape Stairs on Brick Walls (Late-2000s PS2 Urban Noir)
      const fireEscLeft = createFireEscape();
      fireEscLeft.position.set(-7.6, 0, -2.5);
      this.levelGroup.add(fireEscLeft);

      const fireEscRight = createFireEscape();
      fireEscRight.position.set(7.6, 0, -6.5);
      fireEscRight.rotation.y = Math.PI;
      this.levelGroup.add(fireEscRight);
    }

    // Parked Noir Sedan / Patrol Cruiser
    const sedan = createNoirSedan(this.shadowTex, this.practiceArea === 'criminal');
    sedan.position.set(5.1, 0, 4.2);
    sedan.rotation.y = -0.18;
    this.levelGroup.add(sedan);

    // Distant skyline
    const horizonMat = new THREE.MeshStandardMaterial({ color: 0x10141e, roughness: 0.9 });
    [
      [-18, -34, 8, 16],
      [-5, -38, 9, 22],
      [8, -36, 7, 18],
      [20, -32, 10, 14]
    ].forEach(([x, z, w, h]) => {
      const tower = new THREE.Mesh(new THREE.BoxGeometry(w, h, 8), horizonMat);
      tower.position.set(x, h / 2, z);
      this.levelGroup.add(tower);
    });

    // Neon Sign Marquees
    const alleySignSubtitle =
      this.practiceArea === 'criminal'
        ? this.jurisdiction === 'CA'
          ? 'PC § 1538.5 · BRADY / JURY'
          : 'NRS 179.085 · DISTRICT / JC'
        : this.jurisdiction === 'CA'
        ? 'CCP § 1167 · AB 2347'
        : 'NRS 40.253 · JUSTICE CT';
    const sign1Tex = createNeonSignTexture(
      this.practiceArea === 'criminal' ? 'CRIMINAL DEFENSE' : 'PRO SE LEGAL AID',
      alleySignSubtitle,
      this.practiceArea === 'criminal' ? '#ef4444' : '#f59e0b',
      this.maxAnisotropy
    );
    this.disposableTextures.push(sign1Tex);
    const sign1 = new THREE.Mesh(
      new THREE.BoxGeometry(0.18, 1.35, 3.6),
      new THREE.MeshStandardMaterial({
        map: sign1Tex,
        emissive: 0xf59e0b,
        emissiveMap: sign1Tex,
        emissiveIntensity: 0.9,
        roughness: 0.3
      })
    );
    sign1.position.set(-7.75, 3.6, -3.5);
    this.levelGroup.add(sign1);

    const sign1Light = new THREE.PointLight(0xf59e0b, 2.4, 9, 1.5);
    sign1Light.position.set(-6.5, 3.4, -3.5);
    this.levelGroup.add(sign1Light);

    // Expanded Streetlamps + Volumetric Cones + Light Zones for Shadow-Stealth Meter
    [
      [-6.3, 4.5],
      [6.3, -1.5],
      [-6.3, -8.5],
      [6.3, -12.0]
    ].forEach(([x, z]) => {
      const lamp = createStreetLamp(this.shadowTex);
      lamp.position.set(x, 0, z);
      if (x > 0) lamp.rotation.y = Math.PI;
      this.levelGroup.add(lamp);

      const light = new THREE.PointLight(0xffb86c, 2.6, 11, 1.5);
      const lx = x + (x < 0 ? 0.74 : -0.74);
      light.position.set(lx, 3.55, z);
      this.levelGroup.add(light);

      const cone = createVolumetricCone(0xffc97a, 3.5, 1.45, 0.11);
      cone.position.set(lx, 1.8, z);
      this.levelGroup.add(cone);

      this.lightZones.push({ x: lx, z, radius: 3.1 });
    });

    // Tactical Stealth Cover Crate Stacks & Wall-Mounted Security Camera
    [
      [-3.4, 2.2],
      [2.8, -0.8],
      [-3.6, -4.4]
    ].forEach(([cx, cz]) => {
      const crates = createCoverCrateStack(this.shadowTex);
      crates.position.set(cx, 0, cz);
      this.levelGroup.add(crates);
      this.colliders.push({ minX: cx - 0.7, maxX: cx + 0.7, minZ: cz - 0.7, maxZ: cz + 0.7 });
    });

    const cam1 = createSecurityCamera();
    cam1.group.position.set(-7.3, 3.3, -5.2);
    this.levelGroup.add(cam1.group);
    this.securityCameras.push({ ...cam1, baseYaw: Math.PI / 2, phase: 0.4, disabledTimer: 0 });

    // Hiding Booths / Shadow Lockers + Stage 1 Checkpoints
    [
      [-5.8, 3.8],
      [5.8, -3.2]
    ].forEach(([hx, hz], idx) => {
      const booth = createHideSpot(false, this.shadowTex);
      booth.position.set(hx, 0, hz);
      booth.rotation.y = hx < 0 ? Math.PI / 2 : -Math.PI / 2;
      const label = 'Hide in Shadow Booth [Space]';
      booth.traverse((c) => {
        c.userData.interactType = 'hide';
        c.userData.interactId = `s1-hide-${idx}`;
        c.userData.interactLabel = label;
      });
      this.levelGroup.add(booth);
      this.interactives.push({
        type: 'hide',
        id: `s1-hide-${idx}`,
        label,
        worldPos: new THREE.Vector3(hx, 0, hz),
        mesh: booth
      });
    });

    [
      [0, -2.5],
      [0, -6.8]
    ].forEach(([cpx, cpz], idx) => {
      const { group, ring } = createCheckpointBeacon();
      group.position.set(cpx, 0, cpz);
      this.levelGroup.add(group);
      this.checkpoints.push({ id: `s1-cp-${idx}`, x: cpx, z: cpz, reached: false, ring });
    });

    // Alley Dumpster
    const dumpsterGroup = new THREE.Group();
    const steelMat = new THREE.MeshStandardMaterial({ color: 0x24342d, roughness: 0.55, metalness: 0.45 });
    const lidMat = new THREE.MeshStandardMaterial({ color: 0x15181e, roughness: 0.7, metalness: 0.2 });
    const binBody = new THREE.Mesh(new THREE.BoxGeometry(2.1, 1.15, 1.3), steelMat);
    binBody.position.y = 0.58;
    binBody.castShadow = true;
    dumpsterGroup.add(binBody);
    const lid = new THREE.Mesh(new THREE.BoxGeometry(2.16, 0.12, 1.36), lidMat);
    lid.position.set(0, 1.18, -0.05);
    lid.rotation.x = -0.15;
    dumpsterGroup.add(lid);
    attachContactShadow(dumpsterGroup, this.shadowTex, 1.2);
    dumpsterGroup.position.set(6.4, 0, -6.4);
    this.levelGroup.add(dumpsterGroup);

    // Rising Steam Vent Particles near Alley Grate
    const steamCount = 48;
    const steamPos = new Float32Array(steamCount * 3);
    for (let i = 0; i < steamCount; i++) {
      steamPos[i * 3] = -2.2 + (Math.random() - 0.5) * 0.8;
      steamPos[i * 3 + 1] = Math.random() * 2.4;
      steamPos[i * 3 + 2] = 1.6 + (Math.random() - 0.5) * 0.8;
    }
    const steamGeo = new THREE.BufferGeometry();
    steamGeo.setAttribute('position', new THREE.BufferAttribute(steamPos, 3));
    this.steamPoints = new THREE.Points(
      steamGeo,
      new THREE.PointsMaterial({ color: 0x94a3b8, size: 0.22, transparent: true, opacity: 0.18 })
    );
    this.steamPoints.frustumCulled = false;
    this.levelGroup.add(this.steamPoints);

    // Rain Particles
    const rainCount = this.isSoftwareGl ? 320 : 850;
    const positions = new Float32Array(rainCount * 3);
    for (let i = 0; i < rainCount; i++) {
      positions[i * 3] = (Math.random() - 0.5) * 26;
      positions[i * 3 + 1] = Math.random() * 11;
      positions[i * 3 + 2] = (Math.random() - 0.5) * 26 - 2;
    }
    const rainGeo = new THREE.BufferGeometry();
    rainGeo.setAttribute('position', new THREE.BufferAttribute(positions, 3));
    this.rainPoints = new THREE.Points(
      rainGeo,
      new THREE.PointsMaterial({ color: 0x9bb8d8, size: 0.08, transparent: true, opacity: 0.55 })
    );
    this.rainPoints.frustumCulled = false;
    this.levelGroup.add(this.rainPoints);

    this.colliders.push(
      { minX: -14, maxX: -7.6, minZ: -20, maxZ: 14 },
      { minX: 7.6, maxX: 14, minZ: -20, maxZ: 14 },
      { minX: -10, maxX: 10, minZ: -15, maxZ: -13 },
      { minX: -10, maxX: 10, minZ: 10.5, maxZ: 12 },
      { minX: 5.2, maxX: 7.6, minZ: -7.2, maxZ: -5.6 },
      { minX: 4.0, maxX: 6.2, minZ: 1.9, maxZ: 6.4 }
    );
  }

  private buildLevel2Vault() {
    this.scene.background = new THREE.Color(0x11151f);
    this.scene.fog = new THREE.FogExp2(0x11151f, 0.024);

    const hemi = new THREE.HemisphereLight(0xdce6f5, 0x262933, 0.95);
    this.levelGroup.add(hemi);

    const keyLight = new THREE.DirectionalLight(0xffe9c7, 1.35);
    keyLight.position.set(4, 9, 6);
    keyLight.castShadow = !this.isSoftwareGl;
    keyLight.shadow.mapSize.set(1024, 1024);
    keyLight.shadow.bias = -0.0005;
    this.levelGroup.add(keyLight);

    const marbleTex = createMarbleFloorTexture(this.maxAnisotropy);
    this.disposableTextures.push(marbleTex);
    const floor = new THREE.Mesh(
      new THREE.PlaneGeometry(24, 24),
      new THREE.MeshStandardMaterial({ map: marbleTex, roughness: 0.22, metalness: 0.14 })
    );
    floor.rotation.x = -Math.PI / 2;
    floor.receiveShadow = true;
    this.levelGroup.add(floor);

    const wallMat = new THREE.MeshStandardMaterial({ color: 0x1d2330, roughness: 0.72, metalness: 0.08 });
    const backWall = new THREE.Mesh(new THREE.BoxGeometry(22, 6, 0.5), wallMat);
    backWall.position.set(0, 3, -9.5);
    this.levelGroup.add(backWall);

    [-9.5, 9.5].forEach((x) => {
      const sideWall = new THREE.Mesh(new THREE.BoxGeometry(0.5, 6, 22), wallMat);
      sideWall.position.set(x, 3, 0);
      this.levelGroup.add(sideWall);
    });

    [-6.2, 6.2].forEach((x) => {
      [-6.5, -1.5, 3.5].forEach((z) => {
        const col = createMarbleColumn(5.6);
        col.position.set(x, 0, z);
        this.levelGroup.add(col);
      });
    });

    // Vault Volumetric Overhead Spot Shafts & Light Zones
    [-3.2, 3.2].forEach((x) => {
      const shaft = createVolumetricCone(0x60a5fa, 4.8, 1.7, 0.08);
      shaft.position.set(x, 2.4, -2.5);
      this.levelGroup.add(shaft);
      this.lightZones.push({ x, z: -2.5, radius: 2.8 });
    });

    // Vault Stealth Cover Crates & Security Cameras
    [
      [-3.5, 1.4],
      [3.5, 1.4]
    ].forEach(([cx, cz]) => {
      const crates = createCoverCrateStack(this.shadowTex);
      crates.position.set(cx, 0, cz);
      this.levelGroup.add(crates);
      this.colliders.push({ minX: cx - 0.7, maxX: cx + 0.7, minZ: cz - 0.7, maxZ: cz + 0.7 });
    });

    const vCam = createSecurityCamera();
    vCam.group.position.set(0, 3.8, -8.8);
    this.levelGroup.add(vCam.group);
    this.securityCameras.push({ ...vCam, baseYaw: 0, phase: 1.1, disabledTimer: 0 });

    // Vault Hiding Alcoves & Stage 2 Checkpoints
    [
      [-7.2, -3.0],
      [7.2, -3.0]
    ].forEach(([hx, hz], idx) => {
      const booth = createHideSpot(true, this.shadowTex);
      booth.position.set(hx, 0, hz);
      booth.rotation.y = hx < 0 ? Math.PI / 2 : -Math.PI / 2;
      const label = 'Hide in Archive Alcove [Space]';
      booth.traverse((c) => {
        c.userData.interactType = 'hide';
        c.userData.interactId = `s2-hide-${idx}`;
        c.userData.interactLabel = label;
      });
      this.levelGroup.add(booth);
      this.interactives.push({
        type: 'hide',
        id: `s2-hide-${idx}`,
        label,
        worldPos: new THREE.Vector3(hx, 0, hz),
        mesh: booth
      });
    });

    [
      [0, 0.5],
      [0, -5.8]
    ].forEach(([cpx, cpz], idx) => {
      const { group, ring } = createCheckpointBeacon();
      group.position.set(cpx, 0, cpz);
      this.levelGroup.add(group);
      this.checkpoints.push({ id: `s2-cp-${idx}`, x: cpx, z: cpz, reached: false, ring });
    });

    const woodTex = createMahoganyWoodTexture(this.maxAnisotropy);
    this.disposableTextures.push(woodTex);
    const counterMat = new THREE.MeshStandardMaterial({ map: woodTex, roughness: 0.42, metalness: 0.08 });
    const brassMat = new THREE.MeshStandardMaterial({ color: 0xd4a359, roughness: 0.25, metalness: 0.85 });

    const counter = new THREE.Mesh(new THREE.BoxGeometry(6.8, 1.15, 1.0), counterMat);
    counter.position.set(0, 0.575, -4.1);
    counter.castShadow = true;
    counter.receiveShadow = true;
    this.levelGroup.add(counter);

    const counterTop = new THREE.Mesh(new THREE.BoxGeometry(7.0, 0.08, 1.15), brassMat);
    counterTop.position.set(0, 1.18, -4.1);
    this.levelGroup.add(counterTop);

    [-8.2, 8.2].forEach((x) => {
      [-6.5, -4.2, -1.9].forEach((z) => {
        const cab = createFilingCabinet(this.shadowTex);
        cab.position.set(x, 0, z);
        cab.rotation.y = x < 0 ? Math.PI / 2 : -Math.PI / 2;
        this.levelGroup.add(cab);
      });
    });

    const vaultSubtitle =
      this.practiceArea === 'criminal'
        ? this.jurisdiction === 'CA'
          ? 'PC § 1382 · 60-DAY CLOCK'
          : 'NRS 171.196 · NRS 178.556'
        : this.jurisdiction === 'CA'
        ? 'AB 2049 · 81-DAY MSJ RULE'
        : 'NRS 73.010 · $10K CAP';
    const vaultSignTex = createNeonSignTexture(
      'RECORDS VAULT',
      vaultSubtitle,
      '#38bdf8',
      this.maxAnisotropy
    );
    this.disposableTextures.push(vaultSignTex);
    const vaultSign = new THREE.Mesh(
      new THREE.BoxGeometry(4.4, 1.1, 0.16),
      new THREE.MeshStandardMaterial({
        map: vaultSignTex,
        emissive: 0x38bdf8,
        emissiveMap: vaultSignTex,
        emissiveIntensity: 0.7
      })
    );
    vaultSign.position.set(0, 3.6, -9.15);
    this.levelGroup.add(vaultSign);

    this.colliders.push(
      { minX: -9.5, maxX: -8.6, minZ: -10, maxZ: 10 },
      { minX: 8.6, maxX: 9.5, minZ: -10, maxZ: 10 },
      { minX: -9.5, maxX: 9.5, minZ: -9.5, maxZ: -8.6 },
      { minX: -9.5, maxX: 9.5, minZ: 9.2, maxZ: 10.5 },
      { minX: -3.6, maxX: 3.6, minZ: -4.75, maxZ: -3.45 }
    );
  }

  private buildLevel3Courtroom() {
    this.scene.background = new THREE.Color(0x121015);
    this.scene.fog = new THREE.FogExp2(0x121015, 0.02);

    const hemi = new THREE.HemisphereLight(0xf3dfb8, 0x211815, 0.9);
    this.levelGroup.add(hemi);

    const keyLight = new THREE.DirectionalLight(0xffdfb0, 1.45);
    keyLight.position.set(3, 10, 5);
    keyLight.castShadow = !this.isSoftwareGl;
    keyLight.shadow.mapSize.set(1024, 1024);
    keyLight.shadow.bias = -0.0005;
    this.levelGroup.add(keyLight);

    const rimLight = new THREE.PointLight(0xd4a359, 2.4, 16, 1.4);
    rimLight.position.set(0, 5.2, -5.5);
    this.levelGroup.add(rimLight);

    const mahoganyTex = createMahoganyWoodTexture(this.maxAnisotropy);
    const marbleTex = createMarbleFloorTexture(this.maxAnisotropy);
    const sealTex = createStateCourtSealTexture(this.jurisdiction, this.practiceArea, this.maxAnisotropy);
    this.disposableTextures.push(mahoganyTex, marbleTex, sealTex);

    const floor = new THREE.Mesh(
      new THREE.PlaneGeometry(24, 24),
      new THREE.MeshStandardMaterial({ map: marbleTex, roughness: 0.32, metalness: 0.1 })
    );
    floor.rotation.x = -Math.PI / 2;
    floor.receiveShadow = true;
    this.levelGroup.add(floor);

    const panelMat = new THREE.MeshStandardMaterial({ map: mahoganyTex, roughness: 0.45, metalness: 0.06 });
    const backWall = new THREE.Mesh(new THREE.BoxGeometry(22, 6.5, 0.5), panelMat);
    backWall.position.set(0, 3.25, -8.8);
    this.levelGroup.add(backWall);

    [-9.5, 9.5].forEach((x) => {
      const side = new THREE.Mesh(new THREE.BoxGeometry(0.5, 6.5, 22), panelMat);
      side.position.set(x, 3.25, 0);
      this.levelGroup.add(side);
    });

    // Ornate Brass Chandeliers with Volumetric Cones
    [-2.8, 2.8].forEach((cx) => {
      const chand = createChandelier();
      chand.position.set(cx, 5.1, -2.2);
      this.levelGroup.add(chand);

      const warmCone = createVolumetricCone(0xffdf9e, 4.2, 1.85, 0.075);
      warmCone.position.set(cx, 2.7, -2.2);
      this.levelGroup.add(warmCone);
    });

    const { group: benchGroup } = createJudgesBench(mahoganyTex, sealTex, this.shadowTex);
    benchGroup.position.set(0, 0, -6.1);
    this.levelGroup.add(benchGroup);

    const judge = createNoirCharacter({
      coatColor: 0x111319,
      accentColor: 0xe2e8f0,
      isJudge: true,
      rolePreset: 'judge',
      hasGlasses: true,
      shadowTex: this.shadowTex
    });
    judge.position.set(0, 0.4, -6.25);
    this.levelGroup.add(judge);
    this.registerCharacterRig('Hon. Catherine Vance', 'Judge', judge, true, 0.4);

    const witnessStand = new THREE.Mesh(new THREE.BoxGeometry(1.7, 1.25, 1.5), panelMat);
    witnessStand.position.set(-4.3, 0.625, -4.6);
    witnessStand.castShadow = true;
    this.levelGroup.add(witnessStand);

    const witnessPreset: CharacterRolePreset =
      this.practiceArea === 'criminal' ? 'defendant_male' : 'defendant_female';
    const witnessNpc = createNoirCharacter({
      coatColor: 0x3b4d63,
      accentColor: 0xd4a359,
      rolePreset: witnessPreset,
      shadowTex: this.shadowTex
    });
    witnessNpc.position.set(-4.3, 0.15, -4.65);
    witnessNpc.rotation.y = 0.5;
    this.levelGroup.add(witnessNpc);
    const witnessName =
      this.practiceArea === 'criminal'
        ? this.jurisdiction === 'CA'
          ? 'Mateo Cruz'
          : 'Dante Reyes'
        : this.jurisdiction === 'CA'
        ? 'Maya Lin'
        : 'Elena Vargas';
    this.registerCharacterRig(witnessName, 'Witness', witnessNpc, true, 1.3);

    const brassMat = new THREE.MeshStandardMaterial({ color: 0xd4a359, roughness: 0.25, metalness: 0.85 });
    [-3.1, 3.1].forEach((x) => {
      const tableTop = new THREE.Mesh(new THREE.BoxGeometry(3.1, 0.12, 1.35), panelMat);
      tableTop.position.set(x, 0.85, -1.35);
      tableTop.castShadow = true;
      this.levelGroup.add(tableTop);

      [-1.3, 1.3].forEach((lx) => {
        const leg = new THREE.Mesh(new THREE.BoxGeometry(0.14, 0.82, 1.1), panelMat);
        leg.position.set(x + lx, 0.41, -1.35);
        this.levelGroup.add(leg);
      });

      const lampShade = new THREE.Mesh(new THREE.CylinderGeometry(0.18, 0.24, 0.15, 12), brassMat);
      lampShade.position.set(x, 1.22, -1.45);
      this.levelGroup.add(lampShade);
    });

    const sterling = createNoirCharacter({
      coatColor: 0x1c1c22,
      accentColor: 0x991b1b,
      rolePreset: 'prosecutor',
      hairStyle: 'slick',
      shadowTex: this.shadowTex
    });
    sterling.position.set(3.1, 0, -2.35);
    sterling.rotation.y = 0;
    this.levelGroup.add(sterling);
    this.registerCharacterRig('Victor Sterling', 'Prosecutor', sterling, true, 2.1, true);

    // 12-Seat Jury Box
    const juryBase = new THREE.Mesh(new THREE.BoxGeometry(2.1, 0.38, 4.2), panelMat);
    juryBase.position.set(-7.7, 0.19, -1.4);
    juryBase.receiveShadow = true;
    this.levelGroup.add(juryBase);

    const juryFrontRail = new THREE.Mesh(new THREE.BoxGeometry(0.16, 1.05, 4.2), panelMat);
    juryFrontRail.position.set(-6.68, 0.525, -1.4);
    juryFrontRail.castShadow = true;
    this.levelGroup.add(juryFrontRail);

    const juryBrassTop = new THREE.Mesh(new THREE.BoxGeometry(0.2, 0.06, 4.24), brassMat);
    juryBrassTop.position.set(-6.68, 1.08, -1.4);
    this.levelGroup.add(juryBrassTop);

    const jurySignTex = createNeonSignTexture(
      '12-JUROR BOX',
      this.practiceArea === 'criminal' ? 'CRIMINAL JURY EMPANELED' : 'BENCH / JURY DOCKET',
      '#d4a359',
      this.maxAnisotropy
    );
    this.disposableTextures.push(jurySignTex);
    const juryPlaque = new THREE.Mesh(
      new THREE.BoxGeometry(0.06, 0.52, 1.85),
      new THREE.MeshStandardMaterial({ map: jurySignTex, roughness: 0.45 })
    );
    juryPlaque.position.set(-6.58, 0.62, -1.4);
    this.levelGroup.add(juryPlaque);

    if (this.practiceArea === 'criminal') {
      const jurorColors = [0x334155, 0x3f3f46, 0x1e293b, 0x475569, 0x2d3748, 0x374151];
      const jurorSkins = [0xd8b195, 0xc99672, 0xe4c2a8, 0xb78462, 0xd4a688, 0xc38e6b];
      for (let row = 0; row < 2; row++) {
        for (let seat = 0; seat < 6; seat++) {
          const jIdx = row * 6 + seat;
          const juror = createNoirCharacter({
            coatColor: jurorColors[jIdx % jurorColors.length],
            accentColor: 0xd4a359,
            rolePreset: jIdx % 2 === 0 ? 'defendant_female' : 'juror',
            skinTone: jurorSkins[jIdx % jurorSkins.length],
            hairStyle: jIdx % 3 === 0 ? 'bun' : jIdx % 2 === 0 ? 'bob' : 'short',
            hasGlasses: jIdx % 4 === 1,
            shadowTex: this.shadowTex
          });
          juror.scale.setScalar(0.84);
          juror.position.set(-7.35 - row * 0.65, row * 0.18, -3.0 + seat * 0.64);
          juror.rotation.y = Math.PI / 2;
          this.levelGroup.add(juror);
          this.registerCharacterRig(`Juror #${jIdx + 1}`, 'Jury', juror, false, jIdx * 0.55);
        }
      }
    }

    const rail = new THREE.Mesh(new THREE.BoxGeometry(14, 0.95, 0.2), panelMat);
    rail.position.set(0, 0.475, 1.5);
    this.levelGroup.add(rail);

    [3.4, 5.4].forEach((z) => {
      [-3.5, 3.5].forEach((x) => {
        const pew = new THREE.Mesh(new THREE.BoxGeometry(4.6, 0.9, 0.75), panelMat);
        pew.position.set(x, 0.45, z);
        pew.castShadow = true;
        this.levelGroup.add(pew);
      });
    });

    this.colliders.push(
      { minX: -9.5, maxX: -8.6, minZ: -9, maxZ: 9 },
      { minX: 8.6, maxX: 9.5, minZ: -9, maxZ: 9 },
      { minX: -9.5, maxX: 9.5, minZ: -8.8, maxZ: -7.8 },
      { minX: -9.5, maxX: 9.5, minZ: 8.5, maxZ: 10 },
      { minX: -3.6, maxX: 3.6, minZ: -7.5, maxZ: -4.4 },
      { minX: -4.8, maxX: -1.4, minZ: -2.2, maxZ: -0.5 },
      { minX: 1.4, maxX: 4.8, minZ: -2.2, maxZ: -0.5 },
      { minX: -8.8, maxX: -6.4, minZ: -3.6, maxZ: 0.8 }
    );
  }

  private resolveNpcPreset(npc: NpcProfile): CharacterRolePreset {
    const lower = `${npc.name} ${npc.role}`.toLowerCase();
    if (lower.includes('evelyn') || lower.includes('clerk')) return 'clerk';
    if (lower.includes('sterling') || lower.includes('prosecutor') || lower.includes('opposing')) {
      return 'prosecutor';
    }
    if (lower.includes('maya') || lower.includes('elena')) return 'defendant_female';
    return 'defendant_male';
  }

  private spawnLevelEntities(level: LevelId) {
    // 1. Evidence Stations
    const levelEvidence = this.evidenceList.filter((e) => e.level === level && e.position);
    levelEvidence.forEach((ev) => {
      const pos = ev.position!;
      const tex = createDocumentTexture(ev.title, ev.uvSecret, this.uvActive, this.maxAnisotropy);
      this.disposableTextures.push(tex);
      const { group, folioMesh, beaconRing } = createEvidenceStation({
        docTexture: tex,
        uvColor: ev.collected ? 0x10b981 : this.uvActive ? 0x8b5cf6 : 0xf59e0b,
        shadowTex: this.shadowTex
      });
      group.position.set(pos[0], 0, pos[2]);
      const label = `Inspect ${ev.title}`;
      group.traverse((child) => {
        child.userData.interactType = 'evidence';
        child.userData.interactId = ev.id;
        child.userData.interactLabel = label;
      });
      this.levelGroup.add(group);
      this.interactives.push({
        type: 'evidence',
        id: ev.id,
        label,
        worldPos: new THREE.Vector3(pos[0], 0, pos[2]),
        mesh: group,
        folio: folioMesh,
        beacon: beaconRing,
        evidence: ev
      });
    });

    // 2. Story Clue Boards (Stages 1 & 2)
    const levelClues = this.clueList.filter((c) => c.level === level);
    levelClues.forEach((clue) => {
      const tex = createClueGlyphTexture(
        clue.title,
        clue.codeFragment,
        this.uvActive,
        this.maxAnisotropy
      );
      this.disposableTextures.push(tex);
      const { group, boardMesh, ringMesh } = createClueBoard(tex, this.uvActive, this.shadowTex);
      group.position.set(clue.position[0], 0, clue.position[2]);
      group.rotation.y = clue.position[0] < 0 ? 0.55 : -0.55;
      const label = `Scan Clue: ${clue.title}`;
      group.traverse((child) => {
        child.userData.interactType = 'clue';
        child.userData.interactId = clue.id;
        child.userData.interactLabel = label;
      });
      this.levelGroup.add(group);
      this.interactives.push({
        type: 'clue',
        id: clue.id,
        label,
        worldPos: new THREE.Vector3(clue.position[0], 0, clue.position[2]),
        mesh: group,
        clue,
        boardMesh,
        ringMesh
      });
    });

    // 3. Puzzle Locks / Security Gate / Vault Safe (Stages 1 & 2)
    const levelPuzzles = this.puzzleList.filter((p) => p.level === level);
    levelPuzzles.forEach((puz) => {
      const solved = Boolean(this.solvedPuzzles[puz.id]);
      const plateTex = createMetalPlateTexture(
        puz.level === 1 ? 'GATE KEYPAD' : 'VAULT SAFE',
        solved ? 'UNLOCKED' : 'CODE LOCKED',
        solved ? '#10b981' : '#f59e0b',
        this.maxAnisotropy
      );
      this.disposableTextures.push(plateTex);
      const { group, statusLed, doorGroup, wheel } = createPuzzleTerminal(
        plateTex,
        solved,
        puz.level === 2,
        this.shadowTex
      );
      group.position.set(puz.position[0], 0, puz.position[2]);
      const label = solved ? `${puz.title} (Unlocked)` : `Unlock ${puz.title}`;
      group.traverse((child) => {
        child.userData.interactType = 'puzzle';
        child.userData.interactId = puz.id;
        child.userData.interactLabel = label;
      });
      this.levelGroup.add(group);
      if (puz.level === 1 && !solved) {
        this.gateCollider = {
          minX: puz.position[0] - 1.6,
          maxX: puz.position[0] + 1.6,
          minZ: puz.position[2] - 0.35,
          maxZ: puz.position[2] + 0.35
        };
        this.colliders.push(this.gateCollider);
      }
      this.interactives.push({
        type: 'puzzle',
        id: puz.id,
        label,
        worldPos: new THREE.Vector3(puz.position[0], 0, puz.position[2]),
        mesh: group,
        puzzle: puz,
        puzzleDoor: doorGroup,
        puzzleLed: statusLed,
        puzzleWheel: wheel
      });
    });

    // 4. Patrolling Enemies (Stages 1 & 2)
    const levelEnemies = this.enemyList.filter((en) => en.level === level);
    levelEnemies.forEach((en) => {
      const charGroup = createNoirCharacter({
        coatColor: en.coatColor,
        accentColor: en.accentColor,
        rolePreset: level === 1 ? 'enforcer' : 'vault_guard',
        shadowTex: this.shadowTex
      });
      const start = en.waypoints[0] ?? [0, 0, -2];
      charGroup.position.set(start[0], 0, start[2]);

      const visionCone = createVisionCone(en.visionRange, en.visionAngleDeg);
      charGroup.add(visionCone);

      this.levelGroup.add(charGroup);
      const rig = charGroup.userData.rig as CharacterRig;
      this.patrolEnemies.push({
        config: en,
        group: charGroup,
        rig,
        visionCone,
        waypointIdx: 1 % en.waypoints.length,
        stunRemaining: 0,
        knockedOutRemaining: 0,
        investigatePos: null,
        investigateTimer: 0,
        alertCooldown: 0,
        walkPhase: 0,
        aiState: 'PATROL'
      });
    });

    // 5. Stage 1 & Stage 2 Boss Characters
    const levelBosses = this.bossList.filter((b) => b.level === level);
    levelBosses.forEach((boss) => {
      const defeated = Boolean(this.defeatedBosses[boss.id]);
      const bossGroup = createNoirCharacter({
        coatColor: boss.coatColor,
        accentColor: boss.accentColor,
        rolePreset: boss.level === 1 ? 'boss_alley' : 'boss_vault',
        shadowTex: this.shadowTex
      });
      bossGroup.position.set(boss.position[0], 0, boss.position[2]);
      bossGroup.rotation.y = boss.rotationY;
      if (defeated) {
        bossGroup.visible = false;
      }
      const label = defeated
        ? `${boss.name} (Defeated)`
        : `Confront Boss: ${boss.name}`;
      bossGroup.traverse((child) => {
        child.userData.interactType = 'boss';
        child.userData.interactId = boss.id;
        child.userData.interactLabel = label;
      });
      this.levelGroup.add(bossGroup);
      if (!defeated) {
        this.registerCharacterRig(boss.name, boss.role, bossGroup, true, 0.5, true);
        this.interactives.push({
          type: 'boss',
          id: boss.id,
          label,
          worldPos: new THREE.Vector3(boss.position[0], 0, boss.position[2]),
          mesh: bossGroup
        });
      }
    });

    // 6. NPCs
    const levelNpcs = this.npcList.filter((n) => n.level === level);
    levelNpcs.forEach((npc, idx) => {
      const rolePreset = this.resolveNpcPreset(npc);
      const charGroup = createNoirCharacter({
        coatColor: npc.coatColor,
        accentColor: npc.accentColor,
        rolePreset,
        hasGlasses: rolePreset === 'clerk',
        shadowTex: this.shadowTex
      });
      charGroup.position.set(npc.position[0], 0, npc.position[2]);
      charGroup.rotation.y = npc.rotationY;
      const label = `Talk to ${npc.name} (${npc.role})`;
      charGroup.traverse((child) => {
        child.userData.interactType = 'npc';
        child.userData.interactId = npc.id;
        child.userData.interactLabel = label;
      });
      this.levelGroup.add(charGroup);
      this.registerCharacterRig(npc.name, npc.role, charGroup, true, idx * 0.9 + 0.7);
      this.interactives.push({
        type: 'npc',
        id: npc.id,
        label,
        worldPos: new THREE.Vector3(npc.position[0], 0, npc.position[2]),
        mesh: charGroup
      });
    });
  }

  private isPositionBlocked(x: number, z: number): boolean {
    const pad = 0.45;
    for (const box of this.colliders) {
      if (x >= box.minX - pad && x <= box.maxX + pad && z >= box.minZ - pad && z <= box.maxZ + pad) {
        return true;
      }
    }
    return false;
  }

  private bindEvents() {
    window.addEventListener('resize', this.handleResize);
    window.addEventListener('keydown', this.handleKeyDown);
    window.addEventListener('keyup', this.handleKeyUp);
    window.addEventListener('blur', this.handleWindowBlur);

    const canvas = this.renderer.domElement;
    canvas.addEventListener('pointerdown', this.handlePointerDown);
    canvas.addEventListener('pointerleave', this.handlePointerLeave);
    window.addEventListener('pointermove', this.handlePointerMove);
    window.addEventListener('pointerup', this.handlePointerUp);
    canvas.addEventListener('webglcontextlost', this.handleContextLost);
    canvas.addEventListener('webglcontextrestored', this.handleContextRestored);
  }

  private handleContextLost = (e: Event) => {
    e.preventDefault();
    this.onContextLostState(true);
  };

  private handleContextRestored = () => {
    this.onContextLostState(false);
    this.buildLevel(this.currentLevel);
  };

  private handleResize = () => {
    if (this.disposed) return;
    const width = this.container.clientWidth || window.innerWidth;
    const height = this.container.clientHeight || window.innerHeight;
    this.camera.aspect = width / height;
    this.camera.updateProjectionMatrix();
    this.renderer.setSize(width, height);
  };

  private handleWindowBlur = () => {
    this.keys = {};
    this.virtualMove.x = 0;
    this.virtualMove.z = 0;
    this.isDraggingOrbit = false;
  };

  private handleKeyDown = (e: KeyboardEvent) => {
    const tag = (e.target as HTMLElement)?.tagName;
    if (tag === 'INPUT' || tag === 'TEXTAREA' || tag === 'SELECT') return;
    if (e.code.startsWith('Arrow') || e.code === 'Space') {
      e.preventDefault();
    }
    if (e.code === 'KeyC' && !e.repeat) {
      this.isCrouching = !this.isCrouching;
    } else if (e.code === 'Space' && !e.repeat && !this.activeShot) {
      const hasMoveDir =
        this.keys['KeyW'] || this.keys['KeyS'] || this.keys['KeyA'] || this.keys['KeyD'];
      if (hasMoveDir) {
        if (this.dashCooldown <= 0 && this.stamina >= 25) {
          this.dashTimer = 0.24;
          this.dashCooldown = 1.1;
          this.stamina = Math.max(0, this.stamina - 25);
        }
      } else {
        this.interactNearest();
      }
    } else if ((e.code === 'MetaLeft' || e.code === 'MetaRight') && !e.repeat) {
      this.triggerUvStrobe();
    } else if (e.code === 'KeyF' && !e.repeat) {
      this.toggleFlashlight();
    } else if (e.code === 'KeyG' && !e.repeat) {
      this.tossDistractionCoin();
    } else if (e.code === 'KeyX' && !e.repeat) {
      this.toggleDetectiveSense();
    } else if (e.code === 'KeyQ' && !e.repeat) {
      this.toggleCameraPerspective();
    }
    this.keys[e.code] = true;
  };

  private handleKeyUp = (e: KeyboardEvent) => {
    this.keys[e.code] = false;
  };

  private handlePointerLeave = () => {
    this.pointerDownPos = null;
    this.isDraggingOrbit = false;
    this.onHoverLabel(null);
  };

  private handlePointerDown = (e: PointerEvent) => {
    if (e.target !== this.renderer.domElement) return;
    this.pointerDownPos = { x: e.clientX, y: e.clientY };
    this.lastOrbitPos = { x: e.clientX, y: e.clientY };
    this.isDraggingOrbit = true;
  };

  private handlePointerMove = (e: PointerEvent) => {
    if (this.activeShot !== null) return;

    if (this.isDraggingOrbit && this.pointerDownPos) {
      const dx = e.clientX - this.lastOrbitPos.x;
      const dy = e.clientY - this.lastOrbitPos.y;
      this.lastOrbitPos = { x: e.clientX, y: e.clientY };
      if (Math.hypot(e.clientX - this.pointerDownPos.x, e.clientY - this.pointerDownPos.y) > 6) {
        this.yaw -= dx * 0.0055;
        this.pitch = THREE.MathUtils.clamp(this.pitch - dy * 0.0045, -0.68, 0.35);
        if (this.currentLevel === 3 && this.trialCameraPreset !== 'explore') {
          this.trialCameraPreset = 'explore';
          this.onAutoExplorePreset?.();
        }
        return;
      }
    }

    const isCanvasTarget = e.target === this.renderer.domElement;
    if (!isCanvasTarget) {
      this.onHoverLabel(null);
      return;
    }

    const now = performance.now();
    if (now - this.lastHoverCheck < 55) return;
    this.lastHoverCheck = now;

    const rect = this.renderer.domElement.getBoundingClientRect();
    this.pointerNdc.x = ((e.clientX - rect.left) / rect.width) * 2 - 1;
    this.pointerNdc.y = -((e.clientY - rect.top) / rect.height) * 2 + 1;
    this.raycaster.setFromCamera(this.pointerNdc, this.camera);

    const targets = this.interactives.map((i) => i.mesh);
    const hits = this.raycaster.intersectObjects(targets, true);
    if (hits.length > 0 && hits[0].distance < 18) {
      const label = hits[0].object.userData.interactLabel as string | undefined;
      this.renderer.domElement.style.cursor = 'pointer';
      this.onHoverLabel(label || 'Inspect');
    } else {
      this.renderer.domElement.style.cursor = 'crosshair';
      this.onHoverLabel(null);
    }
  };

  private handlePointerUp = (e: PointerEvent) => {
    const downPos = this.pointerDownPos;
    this.pointerDownPos = null;
    this.isDraggingOrbit = false;
    if (!downPos || this.activeShot !== null) return;

    const dx = e.clientX - downPos.x;
    const dy = e.clientY - downPos.y;
    if (dx * dx + dy * dy > 100) return;

    const rect = this.renderer.domElement.getBoundingClientRect();
    if (
      e.clientX < rect.left ||
      e.clientX > rect.right ||
      e.clientY < rect.top ||
      e.clientY > rect.bottom
    ) {
      return;
    }

    this.pointerNdc.x = ((e.clientX - rect.left) / rect.width) * 2 - 1;
    this.pointerNdc.y = -((e.clientY - rect.top) / rect.height) * 2 + 1;
    this.raycaster.setFromCamera(this.pointerNdc, this.camera);

    const targets = this.interactives.map((i) => i.mesh);
    const hits = this.raycaster.intersectObjects(targets, true);
    if (hits.length > 0 && hits[0].distance < 18) {
      const type = hits[0].object.userData.interactType as InteractiveTarget['type'] | undefined;
      const id = hits[0].object.userData.interactId as string | undefined;
      if (type && id) {
        this.dispatchInteraction(type, id);
      }
    }
  };

  private afterDraw(cb: () => void) {
    const gl = this.renderer.getContext() as WebGL2RenderingContext;
    if (!gl || typeof gl.fenceSync !== 'function') {
      this.frameId = window.setTimeout(cb, 80);
      return;
    }
    const sync = gl.fenceSync(gl.SYNC_GPU_COMMANDS_COMPLETE, 0);
    gl.flush();
    const poll = () => {
      if (this.disposed) return;
      const state = sync && gl.getSyncParameter(sync, gl.SYNC_STATUS);
      if (state === gl.UNSIGNALED) {
        this.frameId = window.setTimeout(poll, 5);
      } else {
        if (sync) gl.deleteSync(sync);
        this.frameId = window.setTimeout(cb, 80);
      }
    };
    this.frameId = window.setTimeout(poll, 5);
  }

  private animatePlayerRig(elapsed: number, delta: number, moveSpeedNorm: number, sprinting: boolean) {
    const rig = this.playerRig;
    const grp = this.playerGroup;
    if (!rig || !grp) return;

    grp.position.set(this.playerPos.x, 0, this.playerPos.z);

    // Smooth yaw turn toward facing
    let diff = this.playerFacingYaw - grp.rotation.y;
    while (diff > Math.PI) diff -= Math.PI * 2;
    while (diff < -Math.PI) diff += Math.PI * 2;
    grp.rotation.y += diff * Math.min(1, delta * 12);

    // Crouch vs Standing pelvis height
    const targetPelvisY = this.isCrouching ? 0.54 : 0.80;
    rig.pelvis.position.y = THREE.MathUtils.damp(rig.pelvis.position.y, targetPelvisY, 10, delta);

    if (this.dashTimer > 0) {
      rig.torso.rotation.x = 0.55;
      rig.leftLeg.rotation.x = -0.7;
      rig.rightLeg.rotation.x = 0.7;
    } else if (moveSpeedNorm > 0.05) {
      const freq = sprinting ? 13.5 : this.isCrouching ? 7.2 : 9.6;
      const strideAmp = sprinting ? 0.68 : this.isCrouching ? 0.35 : 0.52;
      const swing = Math.sin(elapsed * freq);

      rig.leftLeg.rotation.x = swing * strideAmp;
      rig.rightLeg.rotation.x = -swing * strideAmp;
      rig.leftKnee.rotation.x = (this.isCrouching ? 0.55 : 0.1) + Math.max(0, -swing) * 0.55;
      rig.rightKnee.rotation.x = (this.isCrouching ? 0.55 : 0.1) + Math.max(0, swing) * 0.55;

      rig.torso.rotation.x = THREE.MathUtils.damp(
        rig.torso.rotation.x,
        this.isCrouching ? 0.28 : sprinting ? 0.2 : 0.08,
        10,
        delta
      );
      rig.torso.rotation.y = swing * 0.08;
      rig.leftShoulder.rotation.x = -swing * strideAmp * 0.75;
      rig.leftElbow.rotation.x = -0.35;

      if (!this.uvActive && !this.flashlightActive) {
        rig.rightShoulder.rotation.x = swing * strideAmp * 0.75;
        rig.rightElbow.rotation.x = -0.35;
      }

      // Trenchcoat tail physics sway!
      const tailFlare = sprinting ? 0.42 : 0.22;
      if (rig.coatLeftTail) rig.coatLeftTail.rotation.x = tailFlare + Math.abs(swing) * 0.16;
      if (rig.coatRightTail) rig.coatRightTail.rotation.x = tailFlare + Math.abs(-swing) * 0.16;
    } else {
      const breath = Math.sin(elapsed * 2.2);
      rig.leftLeg.rotation.x = THREE.MathUtils.damp(rig.leftLeg.rotation.x, this.isCrouching ? -0.45 : 0, 10, delta);
      rig.rightLeg.rotation.x = THREE.MathUtils.damp(rig.rightLeg.rotation.x, this.isCrouching ? -0.45 : 0, 10, delta);
      rig.leftKnee.rotation.x = THREE.MathUtils.damp(rig.leftKnee.rotation.x, this.isCrouching ? 0.85 : 0, 10, delta);
      rig.rightKnee.rotation.x = THREE.MathUtils.damp(rig.rightKnee.rotation.x, this.isCrouching ? 0.85 : 0, 10, delta);
      rig.torso.rotation.x = THREE.MathUtils.damp(rig.torso.rotation.x, this.isCrouching ? 0.22 : 0, 10, delta);
      rig.torso.rotation.y = THREE.MathUtils.damp(rig.torso.rotation.y, 0, 10, delta);
      rig.torso.position.y = 0.06 + breath * 0.008;
      rig.leftShoulder.rotation.x = THREE.MathUtils.damp(rig.leftShoulder.rotation.x, 0.04, 8, delta);
      if (!this.uvActive && !this.flashlightActive) {
        rig.rightShoulder.rotation.x = THREE.MathUtils.damp(rig.rightShoulder.rotation.x, -0.04, 8, delta);
        rig.rightElbow.rotation.x = THREE.MathUtils.damp(rig.rightElbow.rotation.x, -0.22, 8, delta);
      }
      if (rig.coatLeftTail) rig.coatLeftTail.rotation.x = THREE.MathUtils.damp(rig.coatLeftTail.rotation.x, 0.05, 8, delta);
      if (rig.coatRightTail) rig.coatRightTail.rotation.x = THREE.MathUtils.damp(rig.coatRightTail.rotation.x, 0.05, 8, delta);
    }

    // Torch Aiming Pose when UV or Flashlight Active or Cutscene Hero Pose
    if (this.uvActive || this.flashlightActive || this.activeShot?.actorPose === 'player_hero_pose') {
      rig.rightShoulder.rotation.x = THREE.MathUtils.damp(rig.rightShoulder.rotation.x, -1.28, 12, delta);
      rig.rightElbow.rotation.x = THREE.MathUtils.damp(rig.rightElbow.rotation.x, -0.15, 12, delta);
    }
  }

  private animateEnemies(elapsed: number, delta: number, sprinting: boolean) {
    let seenThisFrame = false;

    // 0. Compute Player Shadow/Light Exposure (Splinter Cell Light Meter)
    if (this.isHiddenInCover && this.activeHideSpotPos) {
      this.lightExposure = 0;
      this.suspicion = Math.max(0, this.suspicion - 60 * delta);
      this.stealthStatus = 'HIDDEN';
    } else {
      let rawLight = this.currentLevel === 1 ? 18 : 26;
      for (const lz of this.lightZones) {
        const d = Math.hypot(this.playerPos.x - lz.x, this.playerPos.z - lz.z);
        if (d < lz.radius) {
          rawLight = Math.max(rawLight, Math.round((1 - d / lz.radius) * 85 + 15));
        }
      }
      if (this.flashlightActive) rawLight = Math.min(100, rawLight + 55);
      if (this.isCrouching) rawLight = Math.max(8, rawLight - 18);
      this.lightExposure = THREE.MathUtils.damp(this.lightExposure, rawLight, 8, delta);
    }

    // Checkpoints activation when player steps on pad
    this.checkpoints.forEach((cp, idx) => {
      cp.ring.rotation.z = elapsed * 0.9 + idx;
      if (!cp.reached && Math.hypot(this.playerPos.x - cp.x, this.playerPos.z - cp.z) < 1.15) {
        cp.reached = true;
        this.lastCheckpointPos.set(cp.x, 0, cp.z);
        (cp.ring.material as THREE.MeshBasicMaterial).color.setHex(0x10b981);
        this.onCheckpointReached(`Stage ${this.currentLevel} Checkpoint #${idx + 1}`);
      }
    });

    // 0b. Update Sweeping Security Cameras
    this.securityCameras.forEach((cam) => {
      const coneMat = cam.cone.material as THREE.MeshBasicMaterial;
      const ledMat = cam.led.material as THREE.MeshBasicMaterial;
      if (cam.disabledTimer > 0) {
        cam.disabledTimer -= delta;
        coneMat.opacity = 0.02;
        ledMat.color.setHex(0x64748b);
        return;
      }
      ledMat.color.setHex(0xef4444);
      coneMat.opacity = 0.12;
      const sweepYaw = cam.baseYaw + Math.sin(elapsed * 0.85 + cam.phase) * 0.72;
      cam.headGroup.rotation.y = sweepYaw;

      if (!this.activeShot && !this.activeBossPos && !this.isHiddenInCover) {
        const dx = this.playerPos.x - cam.group.position.x;
        const dz = this.playerPos.z - cam.group.position.z;
        const dist = Math.hypot(dx, dz);
        if (dist < 6.0 && dist > 0.2) {
          const camDirX = Math.sin(sweepYaw);
          const camDirZ = Math.cos(sweepYaw);
          const dot = (camDirX * dx + camDirZ * dz) / dist;
          if (dot > Math.cos(0.42)) {
            seenThisFrame = true;
            this.suspicion = Math.min(100, this.suspicion + 58 * delta);
            coneMat.opacity = 0.28;
          }
        }
      }
    });

    this.patrolEnemies.forEach((en) => {
      if (en.alertCooldown > 0) en.alertCooldown -= delta;

      if (en.knockedOutRemaining > 0) {
        en.knockedOutRemaining -= delta;
        en.group.rotation.x = THREE.MathUtils.damp(en.group.rotation.x, -Math.PI / 2, 10, delta);
        en.group.position.y = 0.25;
        en.visionCone.visible = false;
        if (en.knockedOutRemaining <= 0) {
          en.group.rotation.x = 0;
          en.group.position.y = 0;
          en.visionCone.visible = true;
        }
        return;
      }

      if (en.stunRemaining > 0) {
        en.stunRemaining -= delta;
        en.rig.head.rotation.y = Math.sin(elapsed * 18) * 0.35;
        en.rig.leftShoulder.rotation.x = -1.2;
        en.rig.rightShoulder.rotation.x = -1.2;
        (en.visionCone.material as THREE.MeshBasicMaterial).color.setHex(0x8b5cf6);
        (en.visionCone.material as THREE.MeshBasicMaterial).opacity = 0.08;
        return;
      }

      // Movement: Investigate coin lure / last-known-position OR follow patrol waypoints
      const targetPt = en.investigatePos
        ? [en.investigatePos.x, 0, en.investigatePos.z]
        : en.config.waypoints[en.waypointIdx];

      if (en.investigatePos) {
        en.investigateTimer -= delta;
        en.aiState = 'SUSPICIOUS';
        if (en.investigateTimer <= 0) {
          en.investigatePos = null;
          en.aiState = 'PATROL';
        }
      } else {
        en.aiState = 'PATROL';
      }

      if (targetPt) {
        const dx = targetPt[0] - en.group.position.x;
        const dz = targetPt[2] - en.group.position.z;
        const dist = Math.hypot(dx, dz);

        if (dist < 0.3) {
          if (!en.investigatePos && en.config.waypoints.length > 1) {
            en.waypointIdx = (en.waypointIdx + 1) % en.config.waypoints.length;
          } else {
            en.rig.head.rotation.y = Math.sin(elapsed * 3.5) * 0.45;
          }
        } else {
          const moveSpd = en.aiState === 'SUSPICIOUS' ? en.config.speed * 1.25 : en.config.speed;
          const step = Math.min(dist, moveSpd * delta);
          en.group.position.x += (dx / dist) * step;
          en.group.position.z += (dz / dist) * step;
          const desiredYaw = Math.atan2(dx, dz);
          let yDiff = desiredYaw - en.group.rotation.y;
          while (yDiff > Math.PI) yDiff -= Math.PI * 2;
          while (yDiff < -Math.PI) yDiff += Math.PI * 2;
          en.group.rotation.y += yDiff * Math.min(1, delta * 8);

          en.walkPhase += step * 4.5;
          const sw = Math.sin(en.walkPhase);
          en.rig.leftLeg.rotation.x = sw * 0.45;
          en.rig.rightLeg.rotation.x = -sw * 0.45;
          en.rig.leftShoulder.rotation.x = -sw * 0.35;
        }
      }

      // Splinter Cell Shadow-Scaled Visibility & Sound Detection
      if (!this.activeShot && !this.activeBossPos && !this.isHiddenInCover) {
        const toPlayerX = this.playerPos.x - en.group.position.x;
        const toPlayerZ = this.playerPos.z - en.group.position.z;
        const distToPlayer = Math.hypot(toPlayerX, toPlayerZ);
        const shadowFactor = this.lightExposure < 35 ? 0.55 : 0.55 + (this.lightExposure / 100) * 0.7;
        const effRange = (this.isCrouching ? en.config.visionRange * 0.65 : en.config.visionRange) * shadowFactor;

        const coneMat = en.visionCone.material as THREE.MeshBasicMaterial;
        const heardSprint = sprinting && distToPlayer < 4.5;
        let inCone = false;
        if (distToPlayer < effRange && distToPlayer > 0.05) {
          _enemyDir.set(Math.sin(en.group.rotation.y), 0, Math.cos(en.group.rotation.y));
          const dot = (_enemyDir.x * toPlayerX + _enemyDir.z * toPlayerZ) / distToPlayer;
          const halfRad = THREE.MathUtils.degToRad(en.config.visionAngleDeg * 0.5);
          inCone = dot > Math.cos(halfRad);
        }

        if (inCone || heardSprint) {
          seenThisFrame = true;
          en.investigatePos = this.playerPos.clone();
          en.investigateTimer = 4.5;
          const rate = heardSprint ? 65 : this.isCrouching ? 45 : 85;
          this.suspicion = Math.min(100, this.suspicion + rate * delta);
          if (this.suspicion >= 100) {
            en.aiState = 'HUNT';
            coneMat.color.setHex(0xef4444);
            coneMat.opacity = 0.38;
            if (en.alertCooldown <= 0) {
              en.alertCooldown = 3.2;
              this.shakeIntensity = 0.11;
              this.onEnemyAlert(en.config.name);
            }
          } else {
            coneMat.color.setHex(0xf97316);
            coneMat.opacity = 0.28;
          }
        } else {
          coneMat.color.setHex(this.detectiveSenseTimer > 0 ? 0x38bdf8 : 0xfacc15);
          coneMat.opacity = this.detectiveSenseTimer > 0 ? 0.3 : 0.18;
        }
      }
    });

    if (!seenThisFrame && this.suspicion > 0) {
      this.suspicion = Math.max(0, this.suspicion - 28 * delta);
    }
    this.stealthStatus =
      this.suspicion >= 95 ? 'SPOTTED' : this.suspicion >= 35 ? 'CAUTION' : 'HIDDEN';
  }

  private animateCharacters(elapsed: number, delta: number) {
    const activeLower = this.activeSpeakerName?.toLowerCase() ?? '';
    if (this.bossHitFlashTimer > 0) {
      this.bossHitFlashTimer = Math.max(0, this.bossHitFlashTimer - delta);
    }

    this.characterRigs.forEach((entry) => {
      const { rig, group, basePos, baseRotY, phaseOffset, lookAtPlayer, name, role, isBoss } = entry;
      const t = elapsed + phaseOffset;

      // Hit-flash emissive pulse on Bosses when struck
      if (isBoss && rig.hitFlashMats) {
        const flashHex = this.bossHitFlashTimer > 0 ? 0xff4d4d : 0x1a080c;
        rig.hitFlashMats.forEach((m) => m.emissive.setHex(flashHex));
      }

      const breath = Math.sin(t * 2.1);
      rig.torso.position.y = 0.06 + breath * 0.008;
      rig.torso.scale.y = 1 + breath * 0.012;
      rig.pelvis.rotation.z = Math.sin(t * 0.95) * 0.015;

      const blinkPhase = t % 3.8;
      const blinkAmt = blinkPhase < 0.14 ? Math.sin((blinkPhase / 0.14) * Math.PI) : 0;
      rig.leftEyelid.scale.y = 0.04 + blinkAmt * 0.96;
      rig.rightEyelid.scale.y = 0.04 + blinkAmt * 0.96;

      const speakerHint = this.activeShot ? this.activeShot.speaker.toLowerCase() : activeLower;
      const isSpeaking =
        speakerHint.length > 0 &&
        (speakerHint.includes(name.toLowerCase()) ||
          name.toLowerCase().includes(speakerHint) ||
          (role === 'Judge' && speakerHint.includes('vance')) ||
          (role === 'Prosecutor' && speakerHint.includes('sterling')));

      if (isSpeaking) {
        const talkPulse =
          Math.abs(Math.sin(elapsed * 14.5 + phaseOffset)) * 0.65 +
          Math.abs(Math.sin(elapsed * 23.0)) * 0.35;
        rig.jaw.rotation.x = 0.03 + talkPulse * 0.14;
        if (rig.mouthMesh && rig.mouthTextures) {
          const mat = rig.mouthMesh.material as THREE.MeshPhongMaterial;
          const idx = talkPulse > 0.62 ? 2 : talkPulse > 0.25 ? 1 : 0;
          if (mat.map !== rig.mouthTextures[idx]) {
            mat.map = rig.mouthTextures[idx];
            mat.needsUpdate = true;
          }
        }
        rig.head.rotation.x = THREE.MathUtils.damp(rig.head.rotation.x, Math.sin(elapsed * 4.2) * 0.07, 8, delta);
        rig.leftBrow.position.y = 0.044 + Math.sin(elapsed * 6.5) * 0.004;
        rig.rightBrow.position.y = 0.044 + Math.sin(elapsed * 6.5) * 0.004;
        rig.leftShoulder.rotation.x = THREE.MathUtils.damp(rig.leftShoulder.rotation.x, -0.25 + Math.sin(elapsed * 3.8) * 0.18, 7, delta);
        rig.leftElbow.rotation.x = THREE.MathUtils.damp(rig.leftElbow.rotation.x, -0.55 + Math.cos(elapsed * 4.5) * 0.2, 7, delta);
        if (!rig.gavelProp) {
          rig.rightShoulder.rotation.x = THREE.MathUtils.damp(rig.rightShoulder.rotation.x, -0.22 + Math.cos(elapsed * 3.4) * 0.16, 7, delta);
          rig.rightElbow.rotation.x = THREE.MathUtils.damp(rig.rightElbow.rotation.x, -0.5 + Math.sin(elapsed * 4.8) * 0.2, 7, delta);
        }
      } else {
        rig.jaw.rotation.x = THREE.MathUtils.damp(rig.jaw.rotation.x, 0, 10, delta);
        if (rig.mouthMesh && rig.mouthTextures) {
          const mat = rig.mouthMesh.material as THREE.MeshPhongMaterial;
          if (mat.map !== rig.mouthTextures[0]) {
            mat.map = rig.mouthTextures[0];
            mat.needsUpdate = true;
          }
        }
        rig.leftBrow.position.y = 0.044;
        rig.rightBrow.position.y = 0.044;
        rig.leftShoulder.rotation.x = THREE.MathUtils.damp(rig.leftShoulder.rotation.x, Math.sin(t * 1.1) * 0.04, 6, delta);
        rig.leftElbow.rotation.x = THREE.MathUtils.damp(rig.leftElbow.rotation.x, -0.15, 6, delta);
        if (!rig.gavelProp) {
          rig.rightShoulder.rotation.x = THREE.MathUtils.damp(rig.rightShoulder.rotation.x, -Math.sin(t * 1.1) * 0.04, 6, delta);
          rig.rightElbow.rotation.x = THREE.MathUtils.damp(rig.rightElbow.rotation.x, -0.18, 6, delta);
        }
      }

      if (this.activeShot?.actorPose === 'judge_gavel' && role === 'Judge') {
        const slamWave = Math.max(0, Math.sin(elapsed * 7.5));
        rig.rightShoulder.rotation.x = -0.35 - slamWave * 0.65;
        rig.rightElbow.rotation.x = -0.55 + slamWave * 0.45;
      } else if (this.activeShot?.actorPose === 'sterling_slam' && role === 'Prosecutor') {
        rig.torso.rotation.x = 0.14;
        rig.rightShoulder.rotation.x = -0.75;
        rig.leftShoulder.rotation.x = -0.68;
      } else if (this.activeShot?.actorPose === 'boss_confront' && isBoss) {
        rig.rightShoulder.rotation.x = -0.95;
        rig.rightElbow.rotation.x = -0.15;
        rig.torso.rotation.x = 0.08;
      } else if (
        this.activeShot?.actorPose === 'victory_cheer' &&
        (role === 'Witness' || name.includes('Cruz') || name.includes('Reyes') || name.includes('Maya') || name.includes('Elena'))
      ) {
        rig.leftShoulder.rotation.z = -0.35;
        rig.rightShoulder.rotation.z = 0.35;
        rig.leftShoulder.rotation.x = -0.85;
        rig.rightShoulder.rotation.x = -0.85;
      } else {
        rig.torso.rotation.x = THREE.MathUtils.damp(rig.torso.rotation.x, 0, 6, delta);
        rig.leftShoulder.rotation.z = THREE.MathUtils.damp(rig.leftShoulder.rotation.z, 0.04, 6, delta);
        rig.rightShoulder.rotation.z = THREE.MathUtils.damp(rig.rightShoulder.rotation.z, -0.04, 6, delta);
      }

      if (!this.activeShot && lookAtPlayer) {
        const dx = this.playerPos.x - basePos.x;
        const dz = this.playerPos.z - basePos.z;
        const distSq = dx * dx + dz * dz;
        if (distSq < 64) {
          const targetWorldYaw = Math.atan2(dx, dz);
          let relYaw = targetWorldYaw - baseRotY;
          while (relYaw > Math.PI) relYaw -= Math.PI * 2;
          while (relYaw < -Math.PI) relYaw += Math.PI * 2;
          const clampedYaw = THREE.MathUtils.clamp(relYaw, -0.65, 0.65);
          rig.head.rotation.y = THREE.MathUtils.damp(rig.head.rotation.y, clampedYaw, 5, delta);
        } else {
          rig.head.rotation.y = THREE.MathUtils.damp(rig.head.rotation.y, Math.sin(t * 0.7) * 0.14, 4, delta);
        }
      } else if (!this.activeShot) {
        rig.head.rotation.y = Math.sin(t * 0.65) * 0.12;
      }
      group.position.y = basePos.y;
    });

    if (this.cutsceneProwler) {
      const prowlerRig = this.cutsceneProwler.userData.rig as CharacterRig | undefined;
      if (prowlerRig) {
        const stride = elapsed * 9.5;
        const swing = Math.sin(stride);
        prowlerRig.leftLeg.rotation.x = swing * 0.55;
        prowlerRig.rightLeg.rotation.x = -swing * 0.55;
        prowlerRig.leftKnee.rotation.x = Math.max(0, -swing) * 0.55;
        prowlerRig.rightKnee.rotation.x = Math.max(0, swing) * 0.55;
        prowlerRig.leftShoulder.rotation.x = -swing * 0.42;
        prowlerRig.rightShoulder.rotation.x = swing * 0.42;
        prowlerRig.torso.rotation.y = swing * 0.06;
      }
    }
  }

  private tick = () => {
    if (this.disposed) return;
    this.timer.update();
    const delta = Math.min(this.timer.getDelta(), 0.1);
    const elapsed = this.timer.getElapsed();

    if (this.dashCooldown > 0) this.dashCooldown = Math.max(0, this.dashCooldown - delta);
    if (this.dashTimer > 0) this.dashTimer = Math.max(0, this.dashTimer - delta);
    if (this.strobeCooldown > 0) this.strobeCooldown = Math.max(0, this.strobeCooldown - delta);
    if (this.coinCooldown > 0) this.coinCooldown = Math.max(0, this.coinCooldown - delta);
    if (this.detectiveSenseTimer > 0) this.detectiveSenseTimer = Math.max(0, this.detectiveSenseTimer - delta);

    if (this.lureRing && this.lureTimer > 0) {
      this.lureTimer -= delta;
      const lp = 1 - Math.max(0, this.lureTimer) / 1.1;
      this.lureRing.scale.setScalar(0.5 + lp * 6.5);
      (this.lureRing.material as THREE.MeshBasicMaterial).opacity = (1 - lp) * 0.85;
      if (this.lureTimer <= 0) this.lureRing.visible = false;
    }

    if (this.strobeRing && this.strobeTimer > 0) {
      this.strobeTimer -= delta;
      const pct = 1 - Math.max(0, this.strobeTimer) / 0.45;
      this.strobeRing.scale.setScalar(0.4 + pct * 7.5);
      (this.strobeRing.material as THREE.MeshBasicMaterial).opacity = (1 - pct) * 0.85;
      if (this.strobeTimer <= 0) this.strobeRing.visible = false;
    }

    // 1. Animate beacon rings, puzzle wheels, rain & steam
    this.interactives.forEach((item, idx) => {
      if (item.beacon) {
        item.beacon.rotation.z = elapsed * 1.4 + idx;
        item.beacon.position.y = 1.02 + Math.sin(elapsed * 2.5 + idx) * 0.04;
      }
      if (item.ringMesh) {
        item.ringMesh.scale.setScalar(1 + Math.sin(elapsed * 3.2 + idx) * 0.08);
      }
      if (item.puzzleWheel && this.solvedPuzzles[item.id]) {
        item.puzzleWheel.rotation.z = elapsed * 1.2;
      }
    });

    if (this.rainPoints) {
      const posAttr = this.rainPoints.geometry.getAttribute('position') as THREE.BufferAttribute;
      const arr = posAttr.array as Float32Array;
      for (let i = 0; i < arr.length; i += 3) {
        arr[i + 1] -= delta * 14.5;
        if (arr[i + 1] < 0) arr[i + 1] = 10.5;
      }
      posAttr.needsUpdate = true;
    }

    if (this.steamPoints) {
      const sAttr = this.steamPoints.geometry.getAttribute('position') as THREE.BufferAttribute;
      const sArr = sAttr.array as Float32Array;
      for (let i = 0; i < sArr.length; i += 3) {
        sArr[i + 1] += delta * 1.15;
        if (sArr[i + 1] > 2.6) sArr[i + 1] = 0.1;
      }
      sAttr.needsUpdate = true;
    }

    // 2. Poll Xbox Gamepad, Animate characters & patrolling enemies
    this.pollXboxGamepad();
    const isSprintingNow =
      (Boolean(this.keys['ShiftLeft'] || this.keys['ShiftRight']) || this.gamepadSprint) &&
      !this.isCrouching &&
      this.stamina > 2;
    this.animateCharacters(elapsed, delta);
    this.animateEnemies(elapsed, delta, isSprintingNow);

    // 3. Camera, Player Locomotion & Boss Standoff Framing
    if (this.activeShot) {
      this.shotElapsedMs += delta * 1000;
      const rawT = Math.min(1, this.shotElapsedMs / Math.max(1, this.activeShot.durationMs));
      const t = rawT * rawT * (3 - 2 * rawT);

      const cs = this.activeShot.camStart;
      const ce = this.activeShot.camEnd;
      const ls = this.activeShot.lookAtStart;
      const le = this.activeShot.lookAtEnd;

      this.camera.position.set(
        THREE.MathUtils.lerp(cs[0], ce[0], t),
        THREE.MathUtils.lerp(cs[1], ce[1], t),
        THREE.MathUtils.lerp(cs[2], ce[2], t)
      );

      if (this.shakeIntensity > 0.002) {
        this.camera.position.x += (Math.random() - 0.5) * this.shakeIntensity;
        this.camera.position.y += (Math.random() - 0.5) * this.shakeIntensity;
        this.shakeIntensity *= Math.exp(-delta * 6.5);
      }

      _camLookTarget.set(
        THREE.MathUtils.lerp(ls[0], le[0], t),
        THREE.MathUtils.lerp(ls[1], le[1], t),
        THREE.MathUtils.lerp(ls[2], le[2], t)
      );
      this.camera.lookAt(_camLookTarget);

      this.camera.fov = THREE.MathUtils.lerp(
        this.activeShot.fovStart ?? 54,
        this.activeShot.fovEnd ?? 44,
        t
      );
      this.camera.updateProjectionMatrix();

      if (this.activeShot.rollDeg) {
        this.camera.rotation.z += THREE.MathUtils.degToRad(this.activeShot.rollDeg) * t;
      }

      if (this.lightningLight) {
        this.lightningLight.intensity =
          (rawT > 0.08 && rawT < 0.16) || (rawT > 0.48 && rawT < 0.54) ? 4.8 : 0;
      }

      if (this.cutsceneProwler) {
        this.cutsceneProwler.position.z = THREE.MathUtils.lerp(-3.6, -12.5, t);
        this.cutsceneProwler.position.y = Math.abs(Math.sin(elapsed * 9.5)) * 0.05;
      }
      this.animatePlayerRig(elapsed, delta, 0, false);
    } else if (this.activeBossPos) {
      // Dramatic PS2-style 2-shot Boss Standoff Camera
      _camTargetPos.set(
        this.activeBossPos.x + 1.4,
        1.75,
        this.activeBossPos.z + 3.6
      );
      _camLookTarget.set(this.activeBossPos.x, 1.45, this.activeBossPos.z);

      this.camera.position.x = THREE.MathUtils.damp(this.camera.position.x, _camTargetPos.x, 6, delta);
      this.camera.position.y = THREE.MathUtils.damp(this.camera.position.y, _camTargetPos.y, 6, delta);
      this.camera.position.z = THREE.MathUtils.damp(this.camera.position.z, _camTargetPos.z, 6, delta);
      if (this.shakeIntensity > 0.002) {
        this.camera.position.x += (Math.random() - 0.5) * this.shakeIntensity;
        this.camera.position.y += (Math.random() - 0.5) * this.shakeIntensity;
        this.shakeIntensity *= Math.exp(-delta * 7);
      }
      _currentLookAt.lerp(_camLookTarget, Math.min(1, delta * 7));
      this.camera.lookAt(_currentLookAt);
      this.animatePlayerRig(elapsed, delta, 0, false);
    } else {
      const lookYawInput =
        (this.keys['ArrowLeft'] ? 1 : 0) - (this.keys['ArrowRight'] ? 1 : 0) + this.gamepadLook.x;
      const lookPitchInput =
        (this.keys['ArrowUp'] ? 1 : 0) - (this.keys['ArrowDown'] ? 1 : 0) + this.gamepadLook.y;

      let moveForward = (this.keys['KeyW'] ? 1 : 0) - (this.keys['KeyS'] ? 1 : 0);
      let moveStrafe = (this.keys['KeyD'] ? 1 : 0) - (this.keys['KeyA'] ? 1 : 0);
      moveForward += this.virtualMove.z + this.gamepadMove.z;
      moveStrafe += this.virtualMove.x + this.gamepadMove.x;

      if (
        this.currentLevel === 3 &&
        this.trialCameraPreset !== 'explore' &&
        (lookYawInput !== 0 || lookPitchInput !== 0 || moveForward !== 0 || moveStrafe !== 0)
      ) {
        this.trialCameraPreset = 'explore';
        this.onAutoExplorePreset?.();
      }

      if (this.currentLevel === 3 && this.trialCameraPreset !== 'explore') {
        if (this.trialCameraPreset === 'wide') {
          _camTargetPos.set(0, 2.8, 3.8);
          _camLookTarget.set(0, 1.4, -4.5);
        } else if (this.trialCameraPreset === 'judge') {
          _camTargetPos.set(0, 2.35, -1.8);
          _camLookTarget.set(0, 2.0, -6.2);
        } else if (this.trialCameraPreset === 'counsel') {
          _camTargetPos.set(0.2, 2.1, 0.8);
          _camLookTarget.set(3.1, 1.35, -2.3);
        } else if (this.trialCameraPreset === 'jury') {
          _camTargetPos.set(-2.2, 2.25, -0.4);
          _camLookTarget.set(-7.1, 1.4, -1.5);
        } else {
          _camTargetPos.set(-1.1, 2.1, -1.2);
          _camLookTarget.set(-4.3, 1.45, -4.6);
        }

        this.camera.position.x = THREE.MathUtils.damp(this.camera.position.x, _camTargetPos.x, 4.5, delta);
        this.camera.position.y = THREE.MathUtils.damp(this.camera.position.y, _camTargetPos.y, 4.5, delta);
        this.camera.position.z = THREE.MathUtils.damp(this.camera.position.z, _camTargetPos.z, 4.5, delta);
        if (this.shakeIntensity > 0.002) {
          this.camera.position.x += (Math.random() - 0.5) * this.shakeIntensity;
          this.camera.position.y += (Math.random() - 0.5) * this.shakeIntensity;
          this.shakeIntensity *= Math.exp(-delta * 6.5);
        }

        _currentLookAt.x = THREE.MathUtils.damp(_currentLookAt.x, _camLookTarget.x, 4.5, delta);
        _currentLookAt.y = THREE.MathUtils.damp(_currentLookAt.y, _camLookTarget.y, 4.5, delta);
        _currentLookAt.z = THREE.MathUtils.damp(_currentLookAt.z, _camLookTarget.z, 4.5, delta);
        this.camera.lookAt(_currentLookAt);

        // Position player avatar at Pro Se Plaintiff/Defense Table during Stage 3 Presets
        this.playerPos.set(-3.1, 0, -2.35);
        this.playerFacingYaw = 0;
        this.animatePlayerRig(elapsed, delta, 0, false);
      } else {
        if (lookYawInput !== 0) {
          this.yaw += lookYawInput * 2.0 * delta;
        }
        if (lookPitchInput !== 0) {
          this.pitch = THREE.MathUtils.clamp(
            this.pitch + lookPitchInput * 1.35 * delta,
            -0.65,
            0.35
          );
        }

        const isSprinting =
          (this.keys['ShiftLeft'] || this.keys['ShiftRight'] || this.gamepadSprint) &&
          !this.isCrouching &&
          this.stamina > 2;
        let movedDist = 0;
        if (!this.isHiddenInCover && (moveForward !== 0 || moveStrafe !== 0 || this.dashTimer > 0)) {
          if (isSprinting) {
            this.stamina = Math.max(0, this.stamina - 24 * delta);
          } else {
            this.stamina = Math.min(100, this.stamina + 18 * delta);
          }
          const baseSpeed = this.dashTimer > 0 ? 11.5 : isSprinting ? 7.8 : this.isCrouching ? 3.2 : 5.2;
          const speed = baseSpeed * delta;
          _forward.set(-Math.sin(this.yaw), 0, -Math.cos(this.yaw)).normalize();
          _right.set(Math.cos(this.yaw), 0, -Math.sin(this.yaw)).normalize();

          if (this.dashTimer > 0 && moveForward === 0 && moveStrafe === 0) {
            _move.set(Math.sin(this.playerFacingYaw), 0, Math.cos(this.playerFacingYaw));
          } else {
            _move.set(0, 0, 0).addScaledVector(_forward, moveForward).addScaledVector(_right, moveStrafe);
          }

          if (_move.lengthSq() > 0.0001) {
            _move.normalize();
            this.playerFacingYaw = Math.atan2(_move.x, _move.z);
            _move.multiplyScalar(speed);

            const prevX = this.playerPos.x;
            const prevZ = this.playerPos.z;
            const nextX = prevX + _move.x;
            const nextZ = prevZ + _move.z;
            if (!this.isPositionBlocked(nextX, prevZ)) {
              this.playerPos.x = nextX;
            }
            if (!this.isPositionBlocked(this.playerPos.x, nextZ)) {
              this.playerPos.z = nextZ;
            }
            movedDist = Math.hypot(this.playerPos.x - prevX, this.playerPos.z - prevZ);
          }
        } else {
          this.stamina = Math.min(100, this.stamina + 24 * delta);
        }

        if (movedDist > 0.001) {
          this.strideAccum += movedDist;
          this.walkBobPhase += movedDist * 3.1;
          if (this.strideAccum >= (isSprinting ? 1.2 : 1.35)) {
            this.strideAccum = 0;
            this.onFootstep?.(this.currentLevel, Boolean(isSprinting), this.isCrouching);
          }
        }

        this.animatePlayerRig(elapsed, delta, movedDist / Math.max(0.001, delta), Boolean(isSprinting));

        if (this.perspectiveMode === 'first_person') {
          const eyeHeight = this.isCrouching ? 1.08 : 1.56;
          const stepBob = movedDist > 0.001 ? Math.sin(this.walkBobPhase) * 0.025 : 0;
          this.camera.position.x = THREE.MathUtils.damp(this.camera.position.x, this.playerPos.x, 14, delta);
          this.camera.position.y = THREE.MathUtils.damp(this.camera.position.y, eyeHeight + stepBob, 14, delta);
          this.camera.position.z = THREE.MathUtils.damp(this.camera.position.z, this.playerPos.z, 14, delta);
          this.camera.rotation.order = 'YXZ';
          this.camera.rotation.y = this.yaw;
          this.camera.rotation.x = this.pitch;
          this.camera.rotation.z = 0;
        } else {
          // Iconic Late-2000s PS2/GameCube 3rd-Person Over-Shoulder Trailing Camera
          const camDist = 3.15;
          const shoulderOffset = 0.42;
          const targetCamY = (this.isCrouching ? 1.48 : 1.88) - Math.sin(this.pitch) * 1.45;
          const backX = Math.sin(this.yaw) * camDist + Math.cos(this.yaw) * shoulderOffset;
          const backZ = Math.cos(this.yaw) * camDist - Math.sin(this.yaw) * shoulderOffset;

          const desiredX = THREE.MathUtils.clamp(this.playerPos.x + backX, -8.8, 8.8);
          const desiredZ = THREE.MathUtils.clamp(this.playerPos.z + backZ, -12.5, 9.8);
          const desiredY = THREE.MathUtils.clamp(targetCamY, 0.75, 4.4);

          this.camera.position.x = THREE.MathUtils.damp(this.camera.position.x, desiredX, 9, delta);
          this.camera.position.y = THREE.MathUtils.damp(this.camera.position.y, desiredY, 9, delta);
          this.camera.position.z = THREE.MathUtils.damp(this.camera.position.z, desiredZ, 9, delta);

          if (this.shakeIntensity > 0.002) {
            this.camera.position.x += (Math.random() - 0.5) * this.shakeIntensity;
            this.camera.position.y += (Math.random() - 0.5) * this.shakeIntensity;
            this.shakeIntensity *= Math.exp(-delta * 6.5);
          }

          _camLookTarget.set(
            this.playerPos.x - Math.sin(this.yaw) * 1.8,
            (this.isCrouching ? 0.95 : 1.38) + Math.sin(this.pitch) * 1.5,
            this.playerPos.z - Math.cos(this.yaw) * 1.8
          );
          _currentLookAt.lerp(_camLookTarget, Math.min(1, delta * 12));
          this.camera.lookAt(_currentLookAt);
        }

        // Nearest interaction or Silent Takedown prompt & HUD sync
        let bestLabel: string | null = null;
        for (const en of this.patrolEnemies) {
          if (en.knockedOutRemaining <= 0 && en.group.position.distanceTo(this.playerPos) < 2.15 && (en.stunRemaining > 0 || this.suspicion < 65)) {
            bestLabel = `Silent Takedown (${en.config.name})`;
            break;
          }
        }
        if (!bestLabel) {
          let bestDist = 3.1;
          for (const item of this.interactives) {
            const d = Math.hypot(
              item.worldPos.x - this.playerPos.x,
              item.worldPos.z - this.playerPos.z
            );
            if (d < bestDist) {
              bestDist = d;
              bestLabel = item.label;
            }
          }
        }
        if (bestLabel !== this.nearestPrompt || Math.floor(elapsed * 5) !== Math.floor((elapsed - delta) * 5)) {
          this.nearestPrompt = bestLabel;
          this.emitHudState(Boolean(isSprinting && movedDist > 0.001));
        }
      }
    }

    if (this.uvSpotLight) {
      this.uvSpotLight.position.set(this.playerPos.x, this.isCrouching ? 0.95 : 1.35, this.playerPos.z);
      this.uvSpotLight.target.position.set(
        this.playerPos.x + Math.sin(this.playerFacingYaw) * 5,
        0.5,
        this.playerPos.z + Math.cos(this.playerFacingYaw) * 5
      );
      this.uvSpotLight.target.updateMatrixWorld();
    }

    if (this.flashlightSpot) {
      this.flashlightSpot.position.set(this.playerPos.x, this.isCrouching ? 0.95 : 1.35, this.playerPos.z);
      this.flashlightSpot.target.position.set(
        this.playerPos.x + Math.sin(this.playerFacingYaw) * 7,
        0.4,
        this.playerPos.z + Math.cos(this.playerFacingYaw) * 7
      );
      this.flashlightSpot.target.updateMatrixWorld();
    }

    this.renderer.render(this.scene, this.camera);

    if (this.isSoftwareGl) {
      this.afterDraw(this.tick);
    } else {
      this.frameId = requestAnimationFrame(this.tick);
    }
  };

  public dispose() {
    this.disposed = true;
    cancelAnimationFrame(this.frameId);
    clearTimeout(this.frameId);

    window.removeEventListener('resize', this.handleResize);
    window.removeEventListener('keydown', this.handleKeyDown);
    window.removeEventListener('keyup', this.handleKeyUp);
    window.removeEventListener('blur', this.handleWindowBlur);
    window.removeEventListener('pointermove', this.handlePointerMove);
    window.removeEventListener('pointerup', this.handlePointerUp);

    const canvas = this.renderer.domElement;
    canvas.removeEventListener('pointerdown', this.handlePointerDown);
    canvas.removeEventListener('pointerleave', this.handlePointerLeave);
    canvas.removeEventListener('webglcontextlost', this.handleContextLost);
    canvas.removeEventListener('webglcontextrestored', this.handleContextRestored);

    this.timer.dispose();
    this.clearLevelGroup();
    this.shadowTex.dispose();
    this.scene.environment?.dispose();
    this.renderer.dispose();
    if (canvas.parentElement) {
      canvas.parentElement.removeChild(canvas);
    }
  }
}
