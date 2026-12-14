/**
 * types.ts — Shared types for the enhanced Memory Match game.
 *
 * Covers: level config, game mechanics, card data, progress,
 * AI-related types, and reward calculation inputs/outputs.
 */

// ── Card Mechanics ────────────────────────────────────────────────────────────

export type GameMechanic =
  | 'basic'    // standard flip-and-match
  | 'peek'     // all cards revealed for 3s at start
  | 'trap'     // similar-looking emojis that do NOT match
  | 'shuffle'  // unmatched cards swap positions periodically
  | 'fog'      // viewed cards dim after a few seconds
  | 'triple';  // need to match 3 of a kind instead of 2

export type CardTheme = 'space' | 'ocean' | 'forest' | 'desert' | 'cyberpunk' | 'mystic' | 'ai_generated';

// ── Zone Configuration ──────────────────────────────────────────────────────────

export interface ZoneConfig {
  zone: number;
  startLevel: number;
  endLevel: number;
  name: string;
  theme: CardTheme;
  emojiSets: string[][];   // multiple sets to draw from
  mechanics: GameMechanic[];
  bgGradient: [string, string];
  accentColor: string;
  cardBack: string;
  cardBackPattern: string;  // emoji used in the card back pattern
}

// ── Enhanced Level Config ──────────────────────────────────────────────────────

export interface LevelConfig {
  level: number;
  zone: number;
  zoneName: string;
  zoneTheme: CardTheme;
  pairs: number;
  matchSize: number;        // 2 for normal, 3 for triple-match levels
  timeLimit: number;        // seconds
  gridCols: number;
  gridRows: number;
  mechanics: GameMechanic[];
  emojis: string[];         // the actual emoji set for this level
  trapEmojis?: string[];    // similar-looking decoy emojis (for trap mechanic)
  bgGradient: [string, string];
  accentColor: string;
  cardBack: string;
  cardBackPattern: string;
  coinReward: number;
  xpReward: number;
  isBossLevel: boolean;
  specialRule?: string;     // AI-generated for boss levels
}

// ── Card Data ──────────────────────────────────────────────────────────────────

export interface CardData {
  id: number;
  symbol: string;
  isFlipped: boolean;
  isMatched: boolean;
  isTrap: boolean;          // trap cards look like they match but don't
  matchGroup: number;       // cards with the same matchGroup are a valid match
  dimmed: boolean;          // for fog mechanic — card has been viewed and dimmed
}

// ── Game State ──────────────────────────────────────────────────────────────────

export type GameState = 'levelSelect' | 'playing' | 'won' | 'lost';

// ── Reward Calculation ──────────────────────────────────────────────────────────

export interface RewardInput {
  level: number;
  moves: number;
  pairs: number;
  bestCombo: number;
  timeLeft: number;
  timeLimit: number;
  hintsUsed: number;
  isBossLevel: boolean;
}

export interface RewardResult {
  coins: number;
  xp: number;
  stars: 1 | 2 | 3;
  comboMultiplier: number;
  hintPenalty: number;
  timeBonus?: number;
}

// ── Progress ────────────────────────────────────────────────────────────────────

export interface LevelProgress {
  stars: 1 | 2 | 3;
  bestMoves: number;
  completed: boolean;
}

export interface AICachedTheme {
  zone: number;
  name: string;
  emojis: string[];
  createdAt: number;
}

// ── Achievement Types ───────────────────────────────────────────────────────────

export interface AchievementRecord {
  id: string;
  unlockedAt: number; // timestamp (ms since epoch)
}

export interface GameProgress {
  version: number;
  maxUnlockedLevel: number;
  starsPerLevel: Record<number, LevelProgress>;
  zonesCompleted: number;
  totalCoinsEarned: number;
  totalXpEarned: number;
  lastPlayedLevel: number;
  aiThemes: Record<number, AICachedTheme>;
  settings: {
    sound: boolean;
    haptics: boolean;
  };
  recentResults: boolean[];  // last 5 win/loss for difficulty adjustment
  achievements: AchievementRecord[];
  totalLevelsPlayed: number;
}

// ── AI Types ────────────────────────────────────────────────────────────────────

export interface AIThemeResult {
  name: string;
  emojis: string[];
}

export interface AIFeedbackResult {
  text: string;
}

export interface AINarrativeResult {
  text: string;
}

export interface AIBossRuleResult {
  rule: string;
  description: string;
}

export interface AIGameResponse<T = unknown> {
  success: boolean;
  data?: T;
  error?: string;
}

// ── Hint ────────────────────────────────────────────────────────────────────────

export interface HintResult {
  cardIds: number[];    // the pair of card ids to reveal
  message: string;       // AI-generated encouragement
}
