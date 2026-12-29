export type Jurisdiction = 'CA' | 'NV';

export type PracticeArea = 'civil' | 'criminal';

export type CampaignId = 'CA_CIVIL' | 'CA_CRIMINAL' | 'NV_CIVIL' | 'NV_CRIMINAL';

export type CourtTier = 'Superior Court' | 'District Court' | 'Justice Court';

export type TrialStage = 'Pretrial' | 'Bench' | 'Jury';

export type LevelId = 1 | 2 | 3;

export type ObjectionGround =
  | 'Statutory Bar'
  | 'Improper Service'
  | 'Hearsay'
  | 'Foundation'
  | 'Illegal Search (4th Am.)'
  | 'Brady / Chain of Custody'
  | 'Confrontation / Miranda'
  | 'Speedy Trial Bar'
  | 'Bias / Impeachment'
  | 'Lack of Knowledge';

export interface EvidenceItem {
  id: string;
  title: string;
  level: LevelId;
  campaignId?: CampaignId;
  jurisdiction: Jurisdiction | 'ALL';
  practiceArea?: PracticeArea | 'ALL';
  category: 'Notice' | 'Financial' | 'Service' | 'Forensic' | 'Uploaded';
  summary: string;
  uvSecret: string;
  uvRevealed: boolean;
  collected: boolean;
  contradictsClaimId?: string;
  statuteRef: string;
  authenticity: 'Verified' | 'Tampered' | 'Defective' | 'Needs Review';
  position?: [number, number, number];
}

export interface ClueItem {
  id: string;
  level: LevelId;
  title: string;
  summary: string;
  uvHint: string;
  codeFragment: string;
  statuteAnchor: string;
  requiresUv?: boolean;
  position: [number, number, number];
  choices?: string[];
  correctChoiceIndex?: number;
  rewardEvidenceId?: string;
}

export interface PuzzleDialSlot {
  label: string;
  choices: string[];
  correctIndex: number;
}

export interface PuzzleConfig {
  id: string;
  level: 1 | 2;
  title: string;
  subtitle: string;
  prompt: string;
  lockType: 'keypad' | 'cipher_dial';
  targetCode: string;
  hintFormula: string;
  requiredClueIds: string[];
  dialSlots?: PuzzleDialSlot[];
  rewardSummary: string;
  position: [number, number, number];
}

export interface EnemyPatrolConfig {
  id: string;
  name: string;
  role: string;
  level: LevelId;
  waypoints: [number, number, number][];
  speed: number;
  visionRange: number;
  visionAngleDeg: number;
  coatColor: number;
  accentColor: number;
}

export interface BossChoice {
  id: string;
  label: string;
  isCorrect: boolean;
  damage: number;
  feedback: string;
}

export interface BossAttackTurn {
  id: string;
  claimTitle: string;
  bossQuote: string;
  timerSec: number;
  statuteRef: string;
  choices: BossChoice[];
}

export interface BossEncounterConfig {
  id: string;
  level: 1 | 2;
  name: string;
  title: string;
  role: string;
  maxHp: number;
  coatColor: number;
  accentColor: number;
  position: [number, number, number];
  rotationY: number;
  introLine: string;
  defeatLine: string;
  requiresPuzzleId?: string;
  rewardExhibitId?: string;
  turns: BossAttackTurn[];
}

export interface StatuteCard {
  id: string;
  jurisdiction: Jurisdiction;
  practiceArea: PracticeArea;
  courtTier: CourtTier | 'District & Justice Courts' | 'All Courts';
  code: string;
  title: string;
  summary: string;
  trapWarning: string;
  monetaryCap?: string;
  deadlineRule?: string;
  tags: string[];
}

export interface DialogueChoice {
  label: string;
  nextNodeId: string;
  requiresEvidenceId?: string;
  unlocksEvidenceId?: string;
  unlocksClueId?: string;
  credibilityDelta?: number;
  feedback?: string;
}

export interface DialogueNode {
  id: string;
  speaker: string;
  role: string;
  text: string;
  choices: DialogueChoice[];
  isTerminal?: boolean;
}

export interface NpcProfile {
  id: string;
  name: string;
  role: string;
  level: LevelId;
  position: [number, number, number];
  rotationY: number;
  coatColor: number;
  accentColor: number;
  startNodeId: string;
  nodes: Record<string, DialogueNode>;
}

export interface TrialPhase {
  id: string;
  phaseNumber: number;
  trialStage: TrialStage;
  speaker: string;
  speakerRole: 'Opposing Counsel' | 'Prosecutor' | 'Witness' | 'Judge' | 'Jury';
  statement: string;
  claimId: string;
  timeLimitSec: number;
  availableObjections: ObjectionGround[];
  correctObjection: ObjectionGround;
  correctEvidenceId: string;
  statuteCitation: string;
  sustainedResponse: string;
  overruledResponse: string;
  hint: string;
}

export interface SuppressionStepChoice {
  id: string;
  label: string;
  isCorrect: boolean;
  explanation: string;
}

export interface SuppressionChallengeStep {
  id: string;
  stepNumber: number;
  doctrineTitle: string;
  issuePrompt: string;
  policeClaim: string;
  defenseCounter: string;
  choices: SuppressionStepChoice[];
  statuteCitation: string;
}

export interface SuppressionChallengeConfig {
  statuteCode: string;
  title: string;
  filingDeadlineRule: string;
  burdenSummary: string;
  taintedItems: string[];
  steps: SuppressionChallengeStep[];
}

export interface CampaignConfig {
  id: CampaignId;
  jurisdiction: Jurisdiction;
  practiceArea: PracticeArea;
  courtTier: CourtTier;
  trialProceedings: TrialStage[];
  caseNumber: string;
  title: string;
  subtitle: string;
  courtName: string;
  disputedAmount: number;
  disputedLabel: string;
  venueTrack: string;
  summary: string;
  proSeChecklist: string[];
  evidence: EvidenceItem[];
  clues: ClueItem[];
  puzzles: PuzzleConfig[];
  enemies: EnemyPatrolConfig[];
  bosses: BossEncounterConfig[];
  npcs: NpcProfile[];
  trialPhases: TrialPhase[];
  suppressionChallenge?: SuppressionChallengeConfig;
}

export interface AnalyzedDocumentResult {
  fileName: string;
  detectedJurisdiction: Jurisdiction | 'UNKNOWN';
  detectedPracticeArea: PracticeArea;
  detectedAmounts: number[];
  venueRecommendation: string;
  detectedDeadlines: string[];
  riskFlags: string[];
  excerpt: string;
  generatedExhibit: EvidenceItem;
}

export interface LegalSearchHit {
  id: string;
  caseName: string;
  citation: string;
  court: string;
  dateFiled: string;
  snippet: string;
  url: string;
  source: 'CourtListener' | 'Statutory Index';
}
