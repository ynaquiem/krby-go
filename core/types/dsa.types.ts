/** URL slug identifying each of the 5 interactive DSA case studies */

export type CaseStudySlug =
  | 'stack-parking'
  | 'queue-parking'
  | 'binary-tree'
  | 'bst'
  | 'hanoi';

/** Standardized 3-mode learning workbench tabs available on all case study routes */
export type WorkbenchMode = 'visualizer' | 'challenge' | 'theory';

/**
 * Single activation record or auxiliary slot entry displayed in the Memory Inspector.
 */
export interface MemoryFrame {
  id: string;
  label: string;
  sublabel?: string;
  status: 'active' | 'waiting' | 'returning';
}

/**
 * Synchronization metadata attached to every immutable algorithm snapshot.
 */
export interface StepTraceMetadata {
  activeCodeLine: number;
  explanationTitle: string;
  explanationDetail: string;
  memoryFrames: MemoryFrame[];
}

/** Discrete vehicle movement classification for Stack & Queue parking simulations */
export type ParkingActionType =
'ARRIVE' | 'TEMP_EXIT' | 'DEPART' | 'RE_ENTER' | 'REJECTED';

/** Audit log entry emmitted on each step of a parking garage or lane simulation. */
export interface ParkingLogEntry {
    step: number;
    vehicleId: number | null;
    action: ParkingActionType;
    slotIndex: number | null;
    message: string;
    timestamp: string;
}

/** 
 * Per-vehicle entrance and exit counters displayed in the parking audit log table.
 */
export interface VehicleAuditStats {
  vehicleId: number;
  entrances: number;
  exits: number;
  currentlyParked: boolean;
}

/** Immutable state snapshot for Case Study #1 (Stack Parking) and #2 (Queue Parking). */
export interface ParkingStepSnapshot extends StepTraceMetadata {
  mainLane : number [];
  tempLane: number[];
  log: ParkingLogEntry;
}

/** Positioned tree node with SVG canvas coordinates for Case Study #3 and #4. */
export interface TreeNodeData {
  id: string;
  value: string | number;
  left: TreeNodeData | null;
  right: TreeNodeData | null;
  depth: number;
  x: number;
  y: number;
}

/** Immutable step snapshot emmitted during Inorder, Preorder, and Postorder traversals. */
export interface TraversalStep extends StepTraceMetadata {
  nodeId: string;
  value: string | number;
  orderType: 'INORDER' | 'PREORDER' | 'POSTORDER';
  visitedSoFar: (string | number)[];
}

/** Identifier for three Towers of Hanoi pegs */
export type HanoiRodId = 'A' | 'B' | 'C';

/** Immutable snapshot emitted by Towers of Hanoi recursive solver and manual gameplay. */
export interface HanoiMove extends StepTraceMetadata {
  step: number;
  disk: number | null;
  from: HanoiRodId | null;
  to: HanoiRodId | null;
  diskMovesSoFar: number;
  rodsSnapshot: Record<HanoiRodId, number[]>;
}

/** Metadata describing a guided challenge in the 15-Challenge Practice Arena. */
export interface ChallengeSpec {
  id: string;
  caseStudy: CaseStudySlug;
  difficulty: 'Beginner' | 'Intermediate' | 'Advanced';
  title: string;
  prompt: string;
  targetSummary: string;
  xpReward: number;
}

/** Automated verification outcome returned by the challenge grader. */
export interface ChallengeGradeResult {
  passed: boolean;
  feedback: string;
  xpEarned: number;
}

/** Persistent passwordless learner identity stored in browser localStorage. */
export interface LearnerProfile {
  clientId: string;
  playerName: string;
  avatarSeed: string;
  hasOnboarded: boolean;
}

/** Outcome of a personal-best score upsert on the server. */
export type ScoreUpsertStatus = 'created' | 'improved' | 'kept_best';

/** Client-side result returned after publishing a challenge score. */
export interface ScoreSubmissionResult {
  status: ScoreUpsertStatus;
  queuedOffline: boolean;
}

/** Public leaderboard entry for a Guided Challenge Arena score. */
export interface ChallengeLeaderboardEntry {
  id: string;
  playerName: string;
  challengeId: string;
  challengeTitle: string;
  caseStudy: string;
  difficulty: string;
  xpEarned: number;
  movesUsed?: number | null;
  durationSeconds: number;
  createdAt?: string;
  updatedAt?: string;
  isYou?: boolean;
}