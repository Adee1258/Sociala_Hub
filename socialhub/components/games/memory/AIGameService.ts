/**
 * AIGameService.ts — AI integration for the Memory Match game.
 *
 * Uses the existing OpenRouter infrastructure (same API key, same free models)
 * to power: theme generation (zone 7+), zone narration, post-game feedback,
 * boss level challenge rules, and lose screen encouragement.
 *
 * Design principles:
 * - AI calls NEVER block gameplay — all are async with fallbacks
 * - Max 2 API calls per gaming session
 * - Themes cached permanently in AsyncStorage via ProgressManager
 * - Every feature has pre-written fallback content
 * - Uses same free models as Vexora (zero cost)
 */

import { callClaude } from '../../../ai/ai.client';
import { AI_CONFIG } from '../../../ai/ai.config';
import {
  buildThemePrompt,
  buildNarratorPrompt,
  buildFeedbackPrompt,
  buildBossRulePrompt,
  buildLoseMessagePrompt,
  getRandomThemeConcept,
} from './game.prompts';
import { getZoneConfig } from './LevelGenerator';
import type {
  AIThemeResult,
  AIFeedbackResult,
  AINarrativeResult,
  AIBossRuleResult,
  CardTheme,
  AIGameResponse,
} from './types';

// ── Fallback Content ─────────────────────────────────────────────────────────────

const FALLBACK_THEMES: Record<string, { name: string; emojis: string[] }> = {
  'Ancient Egypt': { name: 'Ancient Egypt', emojis: ['🐪', '🏜️', '🐍', '☀️', '🪬', '🏺', '🦅', '🌅', '🐫', '🦂', '💀', '🔥', '⭐', '🌙', '🐊', '🪔'] },
  'Japanese Garden': { name: 'Japanese Garden', emojis: ['🌸', '🎋', '🏯', '🍵', '🎑', '🦌', '🌊', '🍃', '🎍', '☁️', '🍂', '🦢', '🎐', '🌙', '🪷', '🕊️'] },
  'Pirate Adventure': { name: 'Pirate Adventure', emojis: ['🏴‍☠️', '💰', '🗺️', '⚓', '🦜', '⛵', '💣', '🍺', '🪙', '🗡️', '🦈', '🏝️', '🐚', '🧭', '💀', '🌊'] },
  'Winter Wonderland': { name: 'Winter Wonderland', emojis: ['❄️', '⛄', '🐧', '🦌', '🏔️', '🧣', '⭐', '🌨️', '🦊', '🦉', '🎅', '🎁', '🕯️', '🌙', '☃️', '🧊'] },
  'Volcanic Eruption': { name: 'Volcanic Eruption', emojis: ['🌋', '🔥', '🪨', '💀', '☄️', '⚡', '🦎', '🌋', '🌡️', '🧨', '💥', '🌫️', '🌑', '🦅', '⛰️', '🔥'] },
  default: { name: 'Mystic Realm', emojis: ['🔮', '🧙', '🪄', '🐉', '🧚', '✨', '🌙', '👁️', '🦄', '🌟', '🪬', '🧿', '📿', '⭐', '🃏', '🦉'] },
};

const FALLBACK_NARRATIVES: Record<string, string> = {
  space: 'Welcome to the Cosmic Beginnings. Stars and planets await — match them before they fade into the void.',
  ocean: 'Dive into the Deep Ocean. The cards shimmer beneath the waves — but some may not be what they seem.',
  forest: 'Step into the Enchanted Forest. Nature hides its secrets among the leaves and shadows.',
  desert: 'Enter the Scorching Desert. The heat distorts your vision as cards shift across the dunes.',
  cyberpunk: 'Welcome to Neon Cyberpunk. The city pulses with light — but the fog of data clouds your memory.',
  mystic: 'The Mystic Realm beckons. Ancient magic demands you match three, not two, to break the seal.',
  ai_generated: 'A new realm awaits. Trust your memory and embrace the unknown.',
};

const FALLBACK_FEEDBACK: string[] = [
  'Great work! Your memory is getting sharper.',
  'Nice combo streak — you are in the zone!',
  'Solid performance. Try fewer moves for 3 stars next time.',
  'Well done! You are mastering this level.',
  'Impressive speed — you finished with time to spare!',
];

const FALLBACK_LOSE_MESSAGES: string[] = [
  'So close! The cards were tricky — give it another shot!',
  'Almost there! One more try and you will nail it.',
  'The level got you this time. You will get it next try!',
  'Do not give up! Memory improves with practice.',
];

// ── API Call Helper ───────────────────────────────────────────────────────────────

/**
 * Call the AI with retry/fallback support (reuses Vexora's approach).
 * Tries primary model, then fallback models.
 */
async function callAI(
  systemPrompt: string,
  userPrompt: string,
  maxTokens: number = AI_CONFIG.maxTokens.chat,
  temperature: number = AI_CONFIG.temperature.chat
): Promise<string | null> {
  const allModels = [AI_CONFIG.model, ...AI_CONFIG.fallbackModels];

  for (const model of allModels) {
    const res = await callClaude(
      systemPrompt,
      [{ role: 'user', content: userPrompt }],
      maxTokens,
      temperature,
      model
    );

    if (res.success && res.text.trim()) {
      return res.text.trim();
    }

    // If rate-limited or model not found, try next model
    const statusCode = (res.data as any)?.statusCode as number | undefined;
    if (statusCode === 429 || statusCode === 404) continue;

    // Network error — wait briefly and try next
    await new Promise((r) => setTimeout(r, 500));
  }

  return null;
}

const GAME_SYSTEM_PROMPT = `You are the AI companion for a memory matching game in SocialHub. You provide engaging, thematic content to enhance the player's experience. Keep all responses short, creative, and fitting the game's tone.`;

// ── Public API ─────────────────────────────────────────────────────────────────────

/**
 * Generate a custom emoji theme for AI-generated zones (zone 7+).
 * Falls back to a pre-defined theme if the API fails.
 */
export async function generateAITheme(
  zone: number,
  customConcept?: string
): Promise<AIGameResponse<AIThemeResult>> {
  const concept = customConcept ?? getRandomThemeConcept();

  try {
    const prompt = buildThemePrompt(concept);
    const text = await callAI(GAME_SYSTEM_PROMPT, prompt, 256, 0.8);

    if (text) {
      // Parse comma-separated emojis
      const emojis = text
        .split(',')
        .map((e) => e.trim())
        .filter((e) => e.length > 0 && e.length <= 4) // emoji-ish length
        .slice(0, 16);

      if (emojis.length >= 8) {
        return {
          success: true,
          data: { name: concept, emojis },
        };
      }
    }
  } catch (err) {
    console.error('[AIGameService] Theme generation failed:', err);
  }

  // Fallback
  const fallback = FALLBACK_THEMES[concept] ?? FALLBACK_THEMES.default;
  return {
    success: true,
    data: { name: fallback.name, emojis: fallback.emojis },
  };
}

/**
 * Generate a dramatic zone intro narrative.
 * Falls back to a pre-written narrative if the API fails.
 */
export async function generateNarrative(
  zoneName: string,
  theme: CardTheme,
  mechanicName: string
): Promise<AIGameResponse<AINarrativeResult>> {
  try {
    const prompt = buildNarratorPrompt(zoneName, theme, mechanicName);
    const text = await callAI(GAME_SYSTEM_PROMPT, prompt, 128, 0.8);

    if (text && text.length < 200) {
      return { success: true, data: { text } };
    }
  } catch (err) {
    console.error('[AIGameService] Narrative generation failed:', err);
  }

  // Fallback
  return {
    success: true,
    data: { text: FALLBACK_NARRATIVES[theme] ?? FALLBACK_NARRATIVES.ai_generated },
  };
}

/**
 * Generate personalized post-game feedback.
 * Falls back to a pre-written message if the API fails.
 */
export async function generateFeedback(
  level: number,
  moves: number,
  pairs: number,
  bestCombo: number,
  timeLeft: number,
  timeLimit: number,
  hintsUsed: number,
  stars: number
): Promise<AIGameResponse<AIFeedbackResult>> {
  try {
    const prompt = buildFeedbackPrompt(
      level, moves, pairs, bestCombo, timeLeft, timeLimit, hintsUsed, stars
    );
    const text = await callAI(GAME_SYSTEM_PROMPT, prompt, 128, 0.7);

    if (text && text.length < 200) {
      return { success: true, data: { text } };
    }
  } catch (err) {
    console.error('[AIGameService] Feedback generation failed:', err);
  }

  // Fallback
  return {
    success: true,
    data: { text: FALLBACK_FEEDBACK[Math.floor(Math.random() * FALLBACK_FEEDBACK.length)] },
  };
}

/**
 * Generate a special boss level challenge rule.
 * Falls back to a pre-defined rule if the API fails.
 */
export async function generateBossRule(
  zoneName: string,
  zone: number
): Promise<AIGameResponse<AIBossRuleResult>> {
  const fallbackRules = [
    { rule: 'Time Loop', description: 'Each correct match adds 3 seconds, each wrong match removes 5 seconds.' },
    { rule: 'Double Trouble', description: 'Two pairs are hidden as traps. Find the real matches!' },
    { rule: 'Speed Demon', description: 'The timer ticks faster every 15 seconds. Match quickly!' },
    { rule: 'Mirror Match', description: 'Cards are mirrored — left side matches the right side.' },
  ];

  try {
    const prompt = buildBossRulePrompt(zoneName, zone);
    const text = await callAI(GAME_SYSTEM_PROMPT, prompt, 128, 0.8);

    if (text) {
      // Try to parse JSON
      const jsonMatch = text.match(/\{[\s\S]*\}/);
      if (jsonMatch) {
        const parsed = JSON.parse(jsonMatch[0]);
        if (parsed.rule && parsed.description) {
          return { success: true, data: { rule: parsed.rule, description: parsed.description } };
        }
      }
    }
  } catch (err) {
    console.error('[AIGameService] Boss rule generation failed:', err);
  }

  // Fallback
  const rule = fallbackRules[(zone - 1) % fallbackRules.length];
  return { success: true, data: rule };
}

/**
 * Generate an encouraging message for the lose screen.
 * Falls back to a pre-written message if the API fails.
 */
export async function generateLoseMessage(
  zoneName: string,
  level: number,
  isBoss: boolean
): Promise<AIGameResponse<AIFeedbackResult>> {
  try {
    const prompt = buildLoseMessagePrompt(zoneName, level, isBoss);
    const text = await callAI(GAME_SYSTEM_PROMPT, prompt, 64, 0.7);

    if (text && text.length < 150) {
      return { success: true, data: { text } };
    }
  } catch (err) {
    console.error('[AIGameService] Lose message generation failed:', err);
  }

  // Fallback
  return {
    success: true,
    data: { text: FALLBACK_LOSE_MESSAGES[Math.floor(Math.random() * FALLBACK_LOSE_MESSAGES.length)] },
  };
}
