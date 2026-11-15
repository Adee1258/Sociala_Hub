/**
 * GameEngine.ts — Pure game logic for Memory Match.
 *
 * No React, no UI — just functions that build decks, check matches,
 * calculate scores, and manage hint logic. This keeps the logic
 * testable and separates it from the view layer.
 */

import type {
  CardData,
  LevelConfig,
  RewardInput,
  RewardResult,
  HintResult,
} from './types';

// ── Deck Building ──────────────────────────────────────────────────────────────

/**
 * Build a shuffled deck of cards for a level.
 * Creates `pairs` groups of `matchSize` cards each.
 * If trap mechanic is active, adds trap cards that look similar but don't match.
 */
export function buildDeck(config: LevelConfig): CardData[] {
  const { pairs, matchSize, emojis, mechanics } = config;
  const hasTraps = mechanics.includes('trap');

  // Pick the emoji for each match group
  const groupEmojis = [...emojis].sort(() => Math.random() - 0.5).slice(0, pairs);

  const cards: CardData[] = [];

  groupEmojis.forEach((emoji, groupIdx) => {
    for (let i = 0; i < matchSize; i++) {
      cards.push({
        id: cards.length,
        symbol: emoji,
        isFlipped: false,
        isMatched: false,
        isTrap: false,
        matchGroup: groupIdx,
        dimmed: false,
      });
    }
  });

  // Add trap cards — these look like they could match but have unique groups
  if (hasTraps && config.trapEmojis && config.trapEmojis.length >= 2) {
    const numTrapPairs = Math.min(Math.floor(pairs * 0.2), 3);
    const trapSet = [...config.trapEmojis].sort(() => Math.random() - 0.5);

    for (let t = 0; t < numTrapPairs && trapSet.length >= t + 1; t++) {
      // Use one trap emoji, create 2 cards with DIFFERENT matchGroups
      // so they look identical but don't match
      const trapEmoji = trapSet[t];
      const trapGroupA = pairs + t * 2;
      const trapGroupB = pairs + t * 2 + 1;

      cards.push({
        id: cards.length,
        symbol: trapEmoji,
        isFlipped: false,
        isMatched: false,
        isTrap: true,
        matchGroup: trapGroupA,
        dimmed: false,
      });
      cards.push({
        id: cards.length,
        symbol: trapEmoji,
        isFlipped: false,
        isMatched: false,
        isTrap: true,
        matchGroup: trapGroupB,
        dimmed: false,
      });
    }
  }

  // Shuffle all cards
  return cards.sort(() => Math.random() - 0.5).map((card, idx) => ({
    ...card,
    id: idx, // reassign IDs after shuffle
  }));
}

// ── Match Checking ──────────────────────────────────────────────────────────────

/**
 * Check whether two flipped cards form a valid match.
 * A match requires the same matchGroup. Trap cards with the same symbol
 * but different groups do NOT match.
 */
export function isMatch(cardA: CardData, cardB: CardData, matchSize: number = 2): boolean {
  if (matchSize === 2) {
    return cardA.matchGroup === cardB.matchGroup && cardA.id !== cardB.id;
  }
  // For triple match, all 3 cards must share the same matchGroup
  return cardA.matchGroup === cardB.matchGroup && cardA.id !== cardB.id;
}

/**
 * Check if three flipped cards form a valid triple match.
 */
export function isTripleMatch(
  cardA: CardData,
  cardB: CardData,
  cardC: CardData
): boolean {
  return (
    cardA.matchGroup === cardB.matchGroup &&
    cardB.matchGroup === cardC.matchGroup &&
    cardA.id !== cardB.id &&
    cardB.id !== cardC.id &&
    cardA.id !== cardC.id
  );
}

/**
 * Count how many cards in a set share the same matchGroup.
 */
export function countSameGroup(cards: CardData[]): number {
  if (cards.length === 0) return 0;
  const group = cards[0].matchGroup;
  return cards.filter((c) => c.matchGroup === group).length;
}

// ── Star Calculation ─────────────────────────────────────────────────────────────

/**
 * Calculate stars (1-3) based on moves efficiency.
 * - 3 stars: moves <= pairs (perfect or near-perfect)
 * - 2 stars: moves <= pairs + half pairs
 * - 1 star: more than that
 */
export function getStars(moves: number, pairs: number): 1 | 2 | 3 {
  if (moves <= pairs) return 3;
  if (moves <= pairs + Math.floor(pairs * 0.5)) return 2;
  return 1;
}

// ── Reward Calculation ──────────────────────────────────────────────────────────

/** Hints cost 20 coins each, reduce final reward by 25% per hint. */
export const HINT_COST = 20;
export const HINT_REWARD_PENALTY = 0.25;
export const MAX_HINTS_PER_LEVEL = 2;

/**
 * Calculate the final coins, XP, and stars for a completed level.
 * Factors: base reward × stars × combo bonus × hint penalty × boss multiplier × time bonus
 */
export function calculateReward(input: RewardInput): RewardResult {
  const { pairs, bestCombo, hintsUsed, isBossLevel, level, timeLeft, timeLimit } = input;

  const stars = getStars(input.moves, pairs);

  // Base reward from level config (recomputed here for independence)
  const baseCoins = 20 + level * 10 + (Math.floor((level - 1) / 10)) * 15;
  const baseXp = 50 + level * 25 + (Math.floor((level - 1) / 10)) * 15;
  const bossMult = isBossLevel ? 3 : 1;

  // Stars multiplier: 3★=1.0, 2★=0.7, 1★=0.5
  const starsMult = stars === 3 ? 1.0 : stars === 2 ? 0.7 : 0.5;

  // Combo bonus: 5% per combo level, capped at 25%
  const comboMultiplier = Math.min(1 + bestCombo * 0.05, 1.25);

  // Hint penalty: 25% reduction per hint used
  const hintPenalty = 1 - hintsUsed * HINT_REWARD_PENALTY;

  // Time bonus
  const timeBonus = getTimeBonus(timeLeft ?? 0, timeLimit ?? 1);

  const rawCoins = Math.round(baseCoins * bossMult * starsMult * comboMultiplier * hintPenalty);
  const coins = Math.max(0, rawCoins) + timeBonus;
  const xp = Math.max(0, Math.round(baseXp * bossMult * starsMult * comboMultiplier * hintPenalty));

  return {
    coins,
    xp,
    stars,
    comboMultiplier,
    hintPenalty,
    timeBonus,
  };
}

// ── Hint Logic ───────────────────────────────────────────────────────────────────

/**
 * Find a valid unmatched pair for the hint system.
 * Returns the card IDs of the first available matching pair.
 */
export function findHintPair(cards: CardData[], matchSize: number = 2): HintResult | null {
  const unmatched = cards.filter((c) => !c.isMatched && !c.isFlipped);

  if (matchSize === 2) {
    // Find two cards with the same matchGroup
    for (let i = 0; i < unmatched.length; i++) {
      for (let j = i + 1; j < unmatched.length; j++) {
        if (unmatched[i].matchGroup === unmatched[j].matchGroup) {
          return {
            cardIds: [unmatched[i].id, unmatched[j].id],
            message: getHintMessage(),
          };
        }
      }
    }
  } else {
    // Triple match — find three cards with the same matchGroup
    const groupMap: Record<number, CardData[]> = {};
    unmatched.forEach((card) => {
      if (!groupMap[card.matchGroup]) groupMap[card.matchGroup] = [];
      groupMap[card.matchGroup].push(card);
    });
    for (const group of Object.values(groupMap)) {
      if (group.length >= 3) {
        return {
          cardIds: group.slice(0, 3).map((c) => c.id),
          message: getHintMessage(),
        };
      }
    }
  }

  return null;
}

/** Random encouraging hint messages. */
function getHintMessage(): string {
  const messages = [
    "I spotted a match for you! 👀",
    "Here's a hint — focus on these! ✨",
    "Let me help you out! 🧠",
    "Found one! Take a closer look! 🔍",
    "Here's a pair I found for you! 💡",
  ];
  return messages[Math.floor(Math.random() * messages.length)];
}

// ── Fog Mechanic ─────────────────────────────────────────────────────────────────

/**
 * Mark a card as dimmed (fog mechanic).
 * Called after a card has been viewed and flipped back.
 */
export function dimCard(card: CardData): CardData {
  return { ...card, dimmed: true };
}

/**
 * Clear dimmed state when a card is flipped face-up again.
 */
export function undimCard(card: CardData): CardData {
  return { ...card, dimmed: false };
}

// ── Shuffle Mechanic ─────────────────────────────────────────────────────────────

/**
 * Shuffle the positions of unmatched, face-down cards.
 * Returns a new array with shuffled card positions (IDs reassigned).
 */
export function shuffleUnmatchedCards(cards: CardData[]): CardData[] {
  const unmatched = cards.filter((c) => !c.isMatched);
  const matched = cards.filter((c) => cMatched(c));

  // Shuffle the unmatched cards
  const shuffled = [...unmatched].sort(() => Math.random() - 0.5);

  // Reassign IDs to all cards (matched keep their positions)
  const result = [...matched, ...shuffled];
  return result.map((card, idx) => ({
    ...card,
    id: idx,
    isFlipped: false,
  }));
}

function cMatched(card: CardData): boolean {
  return card.isMatched;
}

// ── Difficulty Adjustment ────────────────────────────────────────────────────────

/**
 * Suggest difficulty adjustments based on recent results.
 * Returns a modifier to apply to the level config.
 */
export interface DifficultyAdjustment {
  timeBonus: number;     // extra seconds to add
  pairReduction: number;  // pairs to remove (0 if no reduction)
}

export function getDifficultyAdjustment(
  recentResults: boolean[],
  currentPairs: number
): DifficultyAdjustment {
  if (recentResults.length < 3) {
    return { timeBonus: 0, pairReduction: 0 };
  }

  const last5 = recentResults.slice(-5);
  const winRate = last5.filter((r) => r).length / last5.length;

  // Struggling — make it easier
  if (winRate < 0.4) {
    return {
      timeBonus: 10,
      pairReduction: currentPairs > 4 ? 1 : 0,
    };
  }

  // Breezing — make it harder
  if (winRate > 0.8) {
    return {
      timeBonus: -5,
      pairReduction: 0,
    };
  }

  return { timeBonus: 0, pairReduction: 0 };
}

// ── Utility ──────────────────────────────────────────────────────────────────────

/** Check if all cards are matched (level complete). */
export function isLevelComplete(cards: CardData[]): boolean {
  return cards.length > 0 && cards.every((c) => c.isMatched);
}

/** Count matched pairs. */
export function countMatchedPairs(cards: CardData[], matchSize: number = 2): number {
  const matched = cards.filter((c) => c.isMatched);
  return Math.floor(matched.length / matchSize);
}

// ── New: Perfect Game ────────────────────────────────────────────────────────────

/**
 * Check if the player achieved a perfect game (no mismatches).
 * Every move was a successful match — moves <= pairs.
 */
export function isPerfectGame(moves: number, pairs: number, matchSize: number): boolean {
  return moves <= pairs; // every move was a successful match
}

// ── New: Time Bonus ──────────────────────────────────────────────────────────────

/**
 * Calculate a bonus coin reward based on how much time the player had left.
 */
export function getTimeBonus(timeLeft: number, timeLimit: number): number {
  const pct = timeLeft / timeLimit;
  if (pct > 0.6) return 50;
  if (pct > 0.4) return 25;
  if (pct > 0.2) return 10;
  return 0;
}

// ── New: Speed Run Check ─────────────────────────────────────────────────────────

/**
 * Returns true if the player completed the level within 10 seconds (Speed Demon achievement).
 */
export function isSpeedRun(timeLeft: number, timeLimit: number): boolean {
  return timeLeft >= timeLimit - 10; // completed in <= 10 seconds
}

// ── New: Level Modifier System ───────────────────────────────────────────────────

export type LevelModifier = 'no_hints' | 'under_30s' | 'no_power_ups';

export interface ModifierBonus {
  modifier: LevelModifier;
  multiplier: number;
  label: string;
}

export const LEVEL_MODIFIERS: ModifierBonus[] = [
  { modifier: 'no_hints', multiplier: 1.5, label: 'No Hints (+50%)' },
  { modifier: 'under_30s', multiplier: 1.3, label: 'Under 30s (+30%)' },
  { modifier: 'no_power_ups', multiplier: 1.2, label: 'No Power-Ups (+20%)' },
];

/**
 * Apply self-imposed challenge multipliers to a base coin amount.
 * Each active modifier compounds on top of the previous total.
 */
export function applyModifierBonuses(
  baseCoins: number,
  activeModifiers: LevelModifier[]
): number {
  let total = baseCoins;
  for (const mod of activeModifiers) {
    const def = LEVEL_MODIFIERS.find(m => m.modifier === mod);
    if (def) total = Math.round(total * def.multiplier);
  }
  return total;
}
