/**
 * LevelGenerator.ts — Dynamic, unlimited level configuration engine.
 *
 * Produces a LevelConfig for ANY level number (1 to ∞) using a zone-based
 * system where every 10 levels introduces a new game mechanic. Difficulty
 * scales across multiple dimensions: pairs, time, grid size, and mechanics.
 *
 * Zones:
 *   1 (1-10):   Space      — basic matching
 *   2 (11-20):  Ocean      — + peek (brief reveal at start)
 *   3 (21-30):  Forest     — + trap pairs (similar-looking decoys)
 *   4 (31-40):  Desert     — + shuffle (cards swap positions)
 *   5 (41-50):  Cyberpunk  — + fog (viewed cards dim)
 *   6 (51-60):  Mystic      — + triple match (3 of a kind)
 *   7+ (61+):   AI-Generated — combo of mechanics + AI themes
 */

import type { LevelConfig, ZoneConfig, GameMechanic, CardTheme } from './types';

// ── Emoji Sets per Theme ────────────────────────────────────────────────────────

const EMOJI_SETS: Record<string, string[][]> = {
  space: [
    ['🚀', '👾', '🌙', '⭐', '🛸', '🪐', '☄️', '🌌', '🌠', '🌑'],
    ['🛰️', '👽', '🔭', '💫', '🌟', '🌞', '🌖', '✨', '🌑', '🛸'],
  ],
  ocean: [
    ['🐙', '🦀', '🐠', '🐡', '🦑', '🐬', '🐳', '🦈', '🐚', '🪼'],
    ['🐢', '🦭', '🐠', '🌊', '🦞', '🦐', '🐠', '🐡', '🐳', '🐚'],
  ],
  forest: [
    ['🍄', '🦌', '🦊', '🦉', '🌲', '🍂', '🦋', '🐝', '🪲', '🐸'],
    ['🌿', '🐌', '🪺', '🦔', '🌳', '🍁', '🐛', '🦗', '🪳', '🦢'],
  ],
  desert: [
    ['🌵', '🐪', '🏜️', '☀️', '🐍', '🦂', '🦎', '☄️', '🔥', '💀'],
    ['🌄', '🪨', '🦅', '🏜️', '🌵', '🐪', '🐍', '🦂', '☀️', '🌅'],
  ],
  cyberpunk: [
    ['🤖', '💾', '🕹️', '⚡', '🔋', '💻', '📱', '🔌', '🦿', '🧬'],
    ['👁️', '⚙️', '📡', '🛰️', '💡', '⚡', '🤖', '💾', '🎮', '🔓'],
  ],
  mystic: [
    ['🔮', '🧙', '🪄', '🐉', '🧚', '✨', '🌙', '👁️', '🦄', '🌟'],
    ['🪬', '🔮', '🧿', '📿', '🌙', '⭐', '🃏', '🦉', '🐍', '🍃'],
  ],
};

// Trap emoji pairs — similar-looking emojis that should NOT match
const TRAP_PAIRS: string[][] = [
  ['⭐', '🌟'],     // star variants
  ['🌙', '🌛'],     // moon variants
  ['☄️', '💫'],     // comet variants
  ['🌸', '🌺'],     // flower variants
  ['🐶', '🦊'],     // animal face variants
  ['⚡', '🔋'],     // energy variants
  ['🌊', '💧'],     // water variants
  ['🔥', '🌡️'],     // heat variants
  ['🪐', '🌑'],     // planet variants
  ['🤖', '👾'],     // robot variants
];

// ── Zone Definitions ────────────────────────────────────────────────────────────

const ZONE_DEFS: Omit<ZoneConfig, 'startLevel' | 'endLevel'>[] = [
  {
    zone: 1,
    name: 'Cosmic Beginnings',
    theme: 'space',
    emojiSets: EMOJI_SETS.space,
    mechanics: ['basic'],
    bgGradient: ['#1a1a2e', '#16213e'],
    accentColor: '#7C3AED',
    cardBack: '#4C1D95',
    cardBackPattern: '⭐',
  },
  {
    zone: 2,
    name: 'Deep Ocean',
    theme: 'ocean',
    emojiSets: EMOJI_SETS.ocean,
    mechanics: ['basic', 'peek'],
    bgGradient: ['#042F2E', '#0d2137'],
    accentColor: '#06B6D4',
    cardBack: '#164E63',
    cardBackPattern: '🌊',
  },
  {
    zone: 3,
    name: 'Enchanted Forest',
    theme: 'forest',
    emojiSets: EMOJI_SETS.forest,
    mechanics: ['basic', 'peek', 'trap'],
    bgGradient: ['#0d2818', '#1a3a2e'],
    accentColor: '#10B981',
    cardBack: '#065F46',
    cardBackPattern: '🍃',
  },
  {
    zone: 4,
    name: 'Scorching Desert',
    theme: 'desert',
    emojiSets: EMOJI_SETS.desert,
    mechanics: ['basic', 'peek', 'trap', 'shuffle'],
    bgGradient: ['#3D1500', '#7C2D12'],
    accentColor: '#F59E0B',
    cardBack: '#92400E',
    cardBackPattern: '🏜️',
  },
  {
    zone: 5,
    name: 'Neon Cyberpunk',
    theme: 'cyberpunk',
    emojiSets: EMOJI_SETS.cyberpunk,
    mechanics: ['basic', 'peek', 'trap', 'shuffle', 'fog'],
    bgGradient: ['#1f0035', '#0f1923'],
    accentColor: '#EC4899',
    cardBack: '#3B0764',
    cardBackPattern: '⚡',
  },
  {
    zone: 6,
    name: 'Mystic Realm',
    theme: 'mystic',
    emojiSets: EMOJI_SETS.mystic,
    mechanics: ['basic', 'peek', 'trap', 'shuffle', 'fog', 'triple'],
    bgGradient: ['#1a0533', '#2D0066'],
    accentColor: '#8B5CF6',
    cardBack: '#3B0764',
    cardBackPattern: '🔮',
  },
];

// ── Helpers ──────────────────────────────────────────────────────────────────────

/** Returns the zone number for a given level (1-based). */
export function getZoneForLevel(level: number): number {
  return Math.floor((level - 1) / 10) + 1;
}

/** Returns whether a level is a boss level (every 10th level). */
export function isBossLevel(level: number): boolean {
  return level % 10 === 0;
}

/** Returns the ZoneConfig for a given zone number. */
export function getZoneConfig(zone: number): ZoneConfig {
  // Zones 1-6 use predefined configs
  if (zone <= ZONE_DEFS.length) {
    const def = ZONE_DEFS[zone - 1];
    return {
      ...def,
      startLevel: (zone - 1) * 10 + 1,
      endLevel: zone * 10,
    };
  }

  // Zone 7+ — cycle through themes with all mechanics + AI theme marker
  const cycleIdx = (zone - 7) % ZONE_DEFS.length;
  const baseDef = ZONE_DEFS[cycleIdx];
  return {
    ...baseDef,
    zone,
    theme: 'ai_generated' as CardTheme,
    mechanics: ['basic', 'peek', 'trap', 'shuffle', 'fog', 'triple'],
    startLevel: (zone - 1) * 10 + 1,
    endLevel: zone * 10,
  };
}

/** Calculate pairs for a level — logarithmic growth, caps at 20. */
function calcPairs(level: number, zone: number): number {
  const base = 3 + Math.floor(Math.log2(level + 1) * 2.5);
  // Boss levels get 2 extra pairs
  const bossBonus = isBossLevel(level) ? 2 : 0;
  // Triple-match levels (zone 6+) effectively need fewer groups but 3x cards
  const isTriple = zone >= 6;
  const rawPairs = isTriple ? Math.min(base + bossBonus, 10) : Math.min(base + bossBonus, 20);
  return Math.max(3, rawPairs);
}

/** Calculate time limit — scales with pairs, decreases slightly per zone. */
function calcTimeLimit(level: number, pairs: number, zone: number): number {
  const baseTime = pairs * 6 + 20;  // more pairs = more time
  const zonePenalty = (zone - 1) * 2;  // each zone slightly harder
  return Math.max(20, baseTime - zonePenalty);
}

/** Calculate grid dimensions based on total card count. */
function calcGrid(totalCards: number): { cols: number; rows: number } {
  // Try to find a grid that's as square as possible
  let best = { cols: 4, rows: 3, waste: Infinity };
  for (let c = 3; c <= 6; c++) {
    const r = Math.ceil(totalCards / c);
    const waste = c * r - totalCards;
    if (waste < best.waste || (waste === best.waste && Math.abs(c - r) < Math.abs(best.cols - best.rows))) {
      best = { cols: c, rows: r, waste };
    }
  }
  return { cols: best.cols, rows: best.rows };
}

/** Pick a random emoji set from the zone's available sets. */
function pickEmojis(zoneConfig: ZoneConfig, pairs: number, aiThemeEmojis?: string[]): string[] {
  // Use AI-generated emojis if available
  if (aiThemeEmojis && aiThemeEmojis.length >= pairs) {
    return aiThemeEmojis.slice(0, pairs);
  }
  const setIdx = Math.floor(Math.random() * zoneConfig.emojiSets.length);
  const set = zoneConfig.emojiSets[setIdx];
  // Shuffle and slice
  return [...set].sort(() => Math.random() - 0.5).slice(0, pairs);
}

/** Pick trap emojis for trap mechanic levels. */
function pickTrapEmojis(pairs: number): string[] {
  const numTraps = Math.min(Math.floor(pairs * 0.2), 3); // 20% of pairs, max 3
  const shuffled = [...TRAP_PAIRS].sort(() => Math.random() - 0.5).slice(0, numTraps);
  return shuffled.flat();
}

// ── Main: Get Level Config ──────────────────────────────────────────────────────

/**
 * Generate a full LevelConfig for any level number.
 * Pass aiThemeEmojis for zones 7+ where AI generates custom themes.
 */
export function getLevelConfig(
  level: number,
  aiThemeEmojis?: string[]
): LevelConfig {
  const zone = getZoneForLevel(level);
  const zoneConfig = getZoneConfig(zone);
  const pairs = calcPairs(level, zone);
  const matchSize = zone >= 6 ? 3 : 2;
  const totalCards = pairs * matchSize;
  const grid = calcGrid(totalCards);
  const timeLimit = calcTimeLimit(level, pairs, zone);
  const emojis = pickEmojis(zoneConfig, pairs, aiThemeEmojis);
  const trapEmojis = zoneConfig.mechanics.includes('trap') ? pickTrapEmojis(pairs) : undefined;
  const boss = isBossLevel(level);

  // Reward scaling: base + level bonus + zone bonus + boss multiplier
  const baseCoins = 20 + level * 10;
  const baseXp = 50 + level * 25;
  const zoneBonus = (zone - 1) * 15;
  const coinReward = Math.round((baseCoins + zoneBonus) * (boss ? 3 : 1));
  const xpReward = Math.round((baseXp + zoneBonus) * (boss ? 3 : 1));

  return {
    level,
    zone,
    zoneName: zoneConfig.name,
    zoneTheme: zoneConfig.theme,
    pairs,
    matchSize,
    timeLimit,
    gridCols: grid.cols,
    gridRows: grid.rows,
    mechanics: zoneConfig.mechanics,
    emojis,
    trapEmojis,
    bgGradient: zoneConfig.bgGradient,
    accentColor: zoneConfig.accentColor,
    cardBack: zoneConfig.cardBack,
    cardBackPattern: zoneConfig.cardBackPattern,
    coinReward,
    xpReward,
    isBossLevel: boss,
    specialRule: boss ? `Boss Level — Zone ${zone}` : undefined,
  };
}

// ── Zone Info for UI ─────────────────────────────────────────────────────────────

export interface ZoneInfo {
  zone: number;
  name: string;
  theme: CardTheme;
  startLevel: number;
  endLevel: number;
  bgGradient: [string, string];
  accentColor: string;
  cardBackPattern: string;
  mechanics: GameMechanic[];
  isNewZone: boolean;  // true for the first level of a zone
}

/** Returns zone info for a range of levels (for the world map). */
export function getZoneInfoForLevel(level: number): ZoneInfo {
  const zone = getZoneForLevel(level);
  const config = getZoneConfig(zone);
  return {
    zone,
    name: config.name,
    theme: config.theme,
    startLevel: config.startLevel,
    endLevel: config.endLevel,
    bgGradient: config.bgGradient,
    accentColor: config.accentColor,
    cardBackPattern: config.cardBackPattern,
    mechanics: config.mechanics,
    isNewZone: level === config.startLevel,
  };
}

/** Returns the total number of unique mechanics introduced up to a zone. */
export function getMechanicCount(zone: number): number {
  const config = getZoneConfig(zone);
  return config.mechanics.length;
}

/** Returns a human-readable description for a mechanic. */
export function getMechanicDescription(mechanic: GameMechanic): string {
  const descriptions: Record<GameMechanic, string> = {
    basic: 'Flip cards and find matching pairs',
    peek: 'All cards briefly revealed at start',
    trap: 'Watch out for similar-looking decoy cards',
    shuffle: 'Unmatched cards swap positions over time',
    fog: 'Viewed cards dim — remember their positions!',
    triple: 'Match 3 of a kind instead of 2',
  };
  return descriptions[mechanic];
}

/** Returns the newest mechanic for a zone (the one just introduced). */
export function getNewMechanic(zone: number): GameMechanic | null {
  if (zone <= 1) return null;
  const config = getZoneConfig(zone);
  return config.mechanics[config.mechanics.length - 1] ?? null;
}
