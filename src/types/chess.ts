import type { Color, PieceSymbol, Square } from 'chess.js';

export type GameMode = 'bot' | 'local' | 'explorer' | 'online';

export type BotDifficulty = 'beginner' | 'casual' | 'club' | 'master';

export type BoardTheme = 'green' | 'wood' | 'ice' | 'slate';

export type VfxIntensity = 'full' | 'subtle' | 'off';

export type SidePreference = 'white' | 'black' | 'random';

export type NavTab = 'play' | 'gambits' | 'local' | 'online';

export type GambitCategory =
  | 'royal'
  | 'fire'
  | 'trap'
  | 'solar'
  | 'frost'
  | 'cavalry'
  | 'siege'
  | 'storm'
  | 'eclipse'
  | 'phantom'
  | 'blade'
  | 'piston'
  | 'seismic';

export interface GambitDefinition {
  id: string;
  name: string;
  eco: string;
  color: Color;
  category: GambitCategory;
  /** Exact SAN move sequence that triggers the gambit signature animation */
  moves: string[];
  /** Optional continuation line illustrating the accepted/critical line */
  acceptedContinuation: string[];
  /** Optional alternate trigger move orders (e.g., transpositions) */
  aliases?: string[][];
  /** Primary squares used to anchor the Canvas VFX */
  focusSquares: Square[];
  /** Secondary squares (e.g., diagonals, targets, threat squares) */
  targetSquares?: Square[];
  /** Visual palette for banner, particles, and canvas overlays */
  accentPrimary: string;
  accentSecondary: string;
  glowColor: string;
  /** Short dramatic tagline shown in the banner */
  tagline: string;
  /** Educational summary shown in the Gambit Explorer */
  description: string;
  difficulty: 'Beginner' | 'Intermediate' | 'Sharp';
  /** Approximate engine eval after the gambit move (from White's POV) */
  evalHint: string;
  /** Shake strength when full VFX is enabled */
  shake: 'none' | 'light' | 'medium' | 'heavy';
  /** Sound sting preset played via Web Audio */
  soundProfile: GambitCategory;
  /** Dramatic announcer voice-over script spoken on trigger */
  voiceLine: string;
  /** Short follow-up voice line when the gambit sacrifice is accepted */
  acceptedVoiceLine: string;
  /** Badge emoji / label icon key */
  iconKey:
    | 'crown'
    | 'flame'
    | 'venom'
    | 'sun'
    | 'snare'
    | 'cannon'
    | 'snowflake'
    | 'horse'
    | 'shield'
    | 'bolt'
    | 'moon'
    | 'ghost'
    | 'sword'
    | 'cog'
    | 'mountain';
}

export type OpeningFamily =
  | 'classical'
  | 'aggressive'
  | 'solid'
  | 'hypermodern'
  | 'sharp'
  | 'meme';

export interface OpeningDefinition {
  id: string;
  name: string;
  eco: string;
  family: OpeningFamily;
  moves: string[];
  focusSquares: Square[];
  accentColor: string;
  tagline: string;
  voiceLine: string;
}

export interface ActiveOpeningInfo {
  id: string;
  name: string;
  eco: string;
  isGambit: boolean;
  accentColor: string;
  tagline: string;
  plyLength: number;
  voiceLine: string;
  focusSquares: Square[];
}

export interface TriggeredGambit {
  gambit: GambitDefinition;
  plyIndex: number; // 0-based index in history
  isAcceptedFollowUp: boolean;
  triggerId: string; // unique id for React/Canvas dedupe
}

export interface MoveRecord {
  ply: number;
  san: string;
  uci: string;
  from: Square;
  to: Square;
  color: Color;
  piece: PieceSymbol;
  captured?: PieceSymbol;
  promotion?: PieceSymbol;
  flags: string;
  fen: string;
  gambitTrigger?: {
    gambitId: string;
    gambitName: string;
    eco: string;
    color: string;
    isAcceptedFollowUp: boolean;
  };
}

export interface ClockConfig {
  label: string;
  initialSeconds: number; // 0 = untimed
  incrementSeconds: number;
}

export interface ClockState {
  w: number;
  b: number;
  active: Color | null;
  enabled: boolean;
}

export type OutcomeReason =
  | 'checkmate'
  | 'stalemate'
  | 'draw'
  | 'threefold'
  | 'insufficient'
  | 'fifty-move'
  | 'resignation'
  | 'timeout'
  | 'agreement';

export interface GameOutcome {
  winner: Color | 'draw';
  reason: OutcomeReason;
  message: string;
}

export interface SessionConfig {
  mode: GameMode;
  playerColor: Color;
  botDifficulty: BotDifficulty;
  botLovesGambits: boolean;
  timeControl: ClockConfig;
  autoFlipLocal: boolean;
}

export interface GameSettings {
  boardTheme: BoardTheme;
  vfxIntensity: VfxIntensity;
  cinematicCutscenes: boolean;
  soundEnabled: boolean;
  volume: number; // 0..1
  voiceEnabled: boolean;
  voiceVolume: number; // 0..1
  voiceURI: string; // '' = auto-pick best dramatic voice
  openingVoiceEnabled: boolean; // speak non-gambit opening names too
  showEvalBar: boolean;
  showLegalMoves: boolean;
  showCoordinates: boolean;
  autoFlipLocal: boolean;
  animationSpeed: 'fast' | 'normal' | 'cinematic';
}

export interface EvalResult {
  /** Centipawns from White's perspective */
  cp: number;
  /** If forced mate detected, moves to mate (+ for White, - for Black) */
  mateIn: number | null;
}

export interface BotProfile {
  id: BotDifficulty;
  name: string;
  rating: number;
  subtitle: string;
  depth: number;
  randomnessCp: number;
  blunderChance: number;
  timeBudgetMs: number;
  accent: string;
}

export const BOT_PROFILES: Record<BotDifficulty, BotProfile> = {
  beginner: {
    id: 'beginner',
    name: 'Pip',
    rating: 450,
    subtitle: 'Friendly beginner who plays fast',
    depth: 1,
    randomnessCp: 190,
    blunderChance: 0.25,
    timeBudgetMs: 350,
    accent: '#81b64c',
  },
  casual: {
    id: 'casual',
    name: 'Clara',
    rating: 950,
    subtitle: 'Solid club novice with tactical flair',
    depth: 2,
    randomnessCp: 75,
    blunderChance: 0.08,
    timeBudgetMs: 550,
    accent: '#38bdf8',
  },
  club: {
    id: 'club',
    name: 'Viktor',
    rating: 1450,
    subtitle: 'Sharp gambit hunter & tactician',
    depth: 3,
    randomnessCp: 22,
    blunderChance: 0.02,
    timeBudgetMs: 900,
    accent: '#f59e0b',
  },
  master: {
    id: 'master',
    name: 'Aurelia',
    rating: 1950,
    subtitle: 'Deep tactical calculation & precision',
    depth: 4,
    randomnessCp: 4,
    blunderChance: 0,
    timeBudgetMs: 1400,
    accent: '#e879f9',
  },
};

export const TIME_CONTROLS: ClockConfig[] = [
  { label: 'Untimed', initialSeconds: 0, incrementSeconds: 0 },
  { label: '3 + 0', initialSeconds: 180, incrementSeconds: 0 },
  { label: '3 + 2', initialSeconds: 180, incrementSeconds: 2 },
  { label: '5 + 0', initialSeconds: 300, incrementSeconds: 0 },
  { label: '10 + 0', initialSeconds: 600, incrementSeconds: 0 },
  { label: '10 + 5', initialSeconds: 600, incrementSeconds: 5 },
];

export const DEFAULT_SETTINGS: GameSettings = {
  boardTheme: 'wood',
  vfxIntensity: 'full',
  cinematicCutscenes: true,
  soundEnabled: true,
  volume: 0.72,
  voiceEnabled: true,
  voiceVolume: 0.95,
  voiceURI: '',
  openingVoiceEnabled: false,
  showEvalBar: true,
  showLegalMoves: true,
  showCoordinates: true,
  autoFlipLocal: false,
  animationSpeed: 'normal',
};
