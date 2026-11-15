/**
 * game.prompts.ts — AI prompt templates for the Memory Match game.
 *
 * All prompts are designed to return short, structured responses that
 * can be parsed or used directly. Each prompt has a corresponding
 * fallback in AIGameService for when the API is unavailable.
 */

import type { CardTheme } from './types';

// ── Theme Generation (Zone 7+) ───────────────────────────────────────────────────

/**
 * Generate a custom emoji theme for AI-generated zones (zone 7+).
 * Returns 8-12 emoji pairs that form the card set for that zone.
 */
export function buildThemePrompt(concept: string): string {
  return `You are designing a themed emoji set for a memory matching game.

Theme concept: "${concept}"

Generate exactly 16 unique emojis that fit this theme. These will be used as
pairs (8 pairs of 2) in a memory card game.

Rules:
- Return ONLY the emojis, comma-separated, nothing else
- All 16 emojis must be unique
- Emojis should be visually distinct from each other (easy to tell apart)
- All emojis should thematically fit the concept
- No words, no explanations, just emojis separated by commas

Example output for "Tropical Paradise":
🌴,🥥,🐠,🐚,🍹,🌺,🦜,☀️,🏝️,🥭,🏄,🦈,🪸,🦐,🌊,🥁`;
}

// ── Zone Narrator ──────────────────────────────────────────────────────────────────

/**
 * Generate a dramatic 1-2 sentence intro for a zone.
 * Shown as a banner before the first level of a zone.
 */
export function buildNarratorPrompt(zoneName: string, theme: CardTheme, mechanic: string): string {
  const themeNames: Record<string, string> = {
    space: 'cosmic/space',
    ocean: 'ocean/underwater',
    forest: 'forest/nature',
    desert: 'desert/arid',
    cyberpunk: 'cyberpunk/neon',
    mystic: 'mystical/magic',
    ai_generated: theme,
  };

  return `Write a dramatic 1-2 sentence intro for a memory matching game zone.

Zone name: "${zoneName}"
Theme: ${themeNames[theme] ?? theme}
New mechanic: ${mechanic}

Rules:
- Maximum 25 words
- Dramatic, exciting tone
- Mention the new challenge subtly
- No emojis in the intro text
- Return ONLY the intro text, nothing else

Example:
"Welcome to the Deep Ocean. The cards hide beneath the waves — but beware, some are not what they seem."`;
}

// ── Post-Game Feedback ─────────────────────────────────────────────────────────────

/**
 * Generate personalized feedback after completing a level.
 */
export function buildFeedbackPrompt(
  level: number,
  moves: number,
  pairs: number,
  bestCombo: number,
  timeLeft: number,
  timeLimit: number,
  hintsUsed: number,
  stars: number
): string {
  const efficiency = Math.round((pairs / moves) * 100);
  const timeUsed = timeLimit - timeLeft;

  return `Give ONE sentence of personalized feedback for a player who just completed a memory match level.

Player stats:
- Level ${level} (${pairs} pairs)
- Moves: ${moves} (${efficiency}% efficiency)
- Best combo: ${bestCombo}x
- Time used: ${timeUsed}s of ${timeLimit}s
- Hints used: ${hintsUsed}
- Stars earned: ${stars}/3

Rules:
- Maximum 20 words
- Be specific about their performance
- Encouraging tone
- No emojis in the text
- Return ONLY the feedback sentence, nothing else

Examples:
"Excellent memory! You matched with 85% efficiency and a 4x combo streak."
"Solid work! Try to use fewer moves next time to earn 3 stars."
"Incredible speed — you finished with 20 seconds to spare!"`;
}

// ── Boss Level Challenge Rule ──────────────────────────────────────────────────────

/**
 * Generate a special challenge rule for a boss level.
 */
export function buildBossRulePrompt(zoneName: string, zone: number): string {
  return `Create a special rule for a BOSS level in a memory matching game.

Zone: ${zone} ("${zoneName}")

Rules:
- Return a JSON object with two fields: "rule" and "description"
- "rule": a short catchy name (max 5 words)
- "description": one sentence explaining the rule (max 20 words)
- The rule should be challenging but fair
- It should relate to memory matching mechanics

Return ONLY the JSON, no other text.

Example:
{"rule": "Time Loop", "description": "Each correct match adds 3 seconds, each wrong match removes 5 seconds."}`;
}

// ── Lose Screen Encouragement ──────────────────────────────────────────────────────

/**
 * Generate an encouraging message for the lose screen.
 */
export function buildLoseMessagePrompt(zoneName: string, level: number, isBoss: boolean): string {
  return `Write a short encouraging message for a player who just lost a memory match level.

Level: ${level}
Zone: "${zoneName}"
${isBoss ? 'This is a boss level.' : ''}

Rules:
- Maximum 15 words
- Encouraging, not condescending
- Mention they can try again
- No emojis
- Return ONLY the message

Examples:
"So close! The cards were tricky — give it another shot!"
"The boss level got you this time. You'll get it next try!"`;
}

// ── Random Concepts for AI Themes ─────────────────────────────────────────────────

/**
 * A pool of creative concepts for AI-generated themes (zone 7+).
 * One is randomly picked and sent to the AI for theme generation.
 */
export const AI_THEME_CONCEPTS: string[] = [
  'Ancient Egypt',
  'Japanese Garden',
  'Pirate Adventure',
  'Winter Wonderland',
  'Volcanic Eruption',
  'Enchanted Library',
  'Carnival Festival',
  'Dinosaur Era',
  'Atlantis Lost City',
  'Halloween Night',
  'Space Station',
  'Coral Reef',
  'Medieval Castle',
  'Amazon Rainforest',
  'Northern Lights',
  'Steampunk Factory',
  'Fairy Tale Village',
  'Mars Colony',
  'Sahara Caravan',
  'Arctic Expedition',
  'Crystal Caverns',
  'Sky Temple',
  'Underground Mine',
  'Cherry Blossom',
  'Savanna Safari',
  'Ghost Town',
  'Robot Factory',
  'Ice Palace',
  'Jungle Ruins',
  'Phantom Circus',
];

/** Pick a random theme concept. */
export function getRandomThemeConcept(): string {
  return AI_THEME_CONCEPTS[Math.floor(Math.random() * AI_THEME_CONCEPTS.length)];
}
