/**
 * ProgressManager.ts — AsyncStorage-based persistence for Memory Match.
 *
 * Stores: max unlocked level, stars per level, best moves per level,
 * zones completed, AI-generated themes cache, settings, achievements,
 * total levels played, and recent results for difficulty adjustment.
 *
 * All operations are wrapped in try/catch — corruption never crashes the game.
 */

import AsyncStorage from '@react-native-async-storage/async-storage';
import type { GameProgress, LevelProgress, AICachedTheme, AchievementRecord } from './types';

const STORAGE_KEY = 'memory_match_progress';
const PROGRESS_VERSION = 1;

export const DEFAULT_PROGRESS: GameProgress = {
  version: PROGRESS_VERSION,
  maxUnlockedLevel: 1,
  starsPerLevel: {},
  zonesCompleted: 0,
  totalCoinsEarned: 0,
  totalXpEarned: 0,
  lastPlayedLevel: 1,
  aiThemes: {},
  settings: {
    sound: true,
    haptics: true,
  },
  recentResults: [],
  achievements: [],
  totalLevelsPlayed: 0,
};

// ── Load ──────────────────────────────────────────────────────────────────────────

/** Load the full progress object from AsyncStorage. Falls back to defaults. */
export async function loadProgress(): Promise<GameProgress> {
  try {
    const raw = await AsyncStorage.getItem(STORAGE_KEY);
    if (!raw) return { ...DEFAULT_PROGRESS };

    const parsed = JSON.parse(raw) as Partial<GameProgress>;

    return {
      ...DEFAULT_PROGRESS,
      ...parsed,
      starsPerLevel: parsed.starsPerLevel ?? {},
      aiThemes: parsed.aiThemes ?? {},
      achievements: parsed.achievements ?? [],
      totalLevelsPlayed: parsed.totalLevelsPlayed ?? 0,
      settings: { ...DEFAULT_PROGRESS.settings, ...(parsed.settings ?? {}) },
    };
  } catch {
    return { ...DEFAULT_PROGRESS };
  }
}

// ── Save ──────────────────────────────────────────────────────────────────────────

/** Save the full progress object to AsyncStorage. */
export async function saveProgress(progress: GameProgress): Promise<void> {
  try {
    await AsyncStorage.setItem(STORAGE_KEY, JSON.stringify(progress));
  } catch (err) {
    console.error('[ProgressManager] Failed to save progress:', err);
  }
}

// ── Level Results ─────────────────────────────────────────────────────────────────

/**
 * Record a level completion. Updates stars, best moves, max unlocked level,
 * zones completed, totals, and recent results.
 */
export async function recordLevelResult(
  progress: GameProgress,
  level: number,
  stars: 1 | 2 | 3,
  moves: number,
  coinsEarned: number,
  xpEarned: number,
  zone: number
): Promise<GameProgress> {
  const existing = progress.starsPerLevel[level];
  const updated: GameProgress = {
    ...progress,
    // Only update best stars/moves
    starsPerLevel: {
      ...progress.starsPerLevel,
      [level]: {
        stars: Math.max(existing?.stars ?? 0, stars) as 1 | 2 | 3,
        bestMoves: existing?.bestMoves ? Math.min(existing.bestMoves, moves) : moves,
        completed: true,
      } as LevelProgress,
    },
    // Unlock next level
    maxUnlockedLevel: Math.max(progress.maxUnlockedLevel, level + 1),
    // Update totals
    totalCoinsEarned: progress.totalCoinsEarned + coinsEarned,
    totalXpEarned: progress.totalXpEarned + xpEarned,
    lastPlayedLevel: level,
    totalLevelsPlayed: (progress.totalLevelsPlayed || 0) + 1,
    // Track zone completion
    zonesCompleted: Math.max(progress.zonesCompleted, Math.floor(level / 10)),
    // Track recent results for difficulty adjustment
    recentResults: [...(progress.recentResults || []), true].slice(-5),
  };

  await saveProgress(updated);
  return updated;
}

/**
 * Record a level loss (for difficulty adjustment tracking only).
 */
export async function recordLevelLoss(
  progress: GameProgress,
  level: number
): Promise<GameProgress> {
  const updated: GameProgress = {
    ...progress,
    lastPlayedLevel: level,
    totalLevelsPlayed: (progress.totalLevelsPlayed || 0) + 1,
    recentResults: [...(progress.recentResults || []), false].slice(-5),
  };

  await saveProgress(updated);
  return updated;
}

// ── Achievement Tracking ──────────────────────────────────────────────────────────

/**
 * Record newly unlocked achievements.
 */
export async function recordAchievements(
  progress: GameProgress,
  newAchievementIds: string[]
): Promise<GameProgress> {
  if (newAchievementIds.length === 0) return progress;

  const currentRecords = progress.achievements || [];
  const existingSet = new Set(currentRecords.map((a) => a.id));

  const additions: AchievementRecord[] = newAchievementIds
    .filter((id) => !existingSet.has(id))
    .map((id) => ({ id, unlockedAt: Date.now() }));

  const updated: GameProgress = {
    ...progress,
    achievements: [...currentRecords, ...additions],
  };

  await saveProgress(updated);
  return updated;
}

// ── AI Theme Cache ────────────────────────────────────────────────────────────────

/**
 * Cache an AI-generated theme for a zone.
 */
export async function cacheAITheme(
  progress: GameProgress,
  zone: number,
  theme: AICachedTheme
): Promise<GameProgress> {
  const updated: GameProgress = {
    ...progress,
    aiThemes: { ...progress.aiThemes, [zone]: theme },
  };

  await saveProgress(updated);
  return updated;
}

/**
 * Get a cached AI theme for a zone (if exists).
 */
export function getCachedAITheme(
  progress: GameProgress,
  zone: number
): AICachedTheme | null {
  return progress.aiThemes[zone] ?? null;
}

// ── Settings ──────────────────────────────────────────────────────────────────────

export async function updateSettings(
  progress: GameProgress,
  settings: Partial<GameProgress['settings']>
): Promise<GameProgress> {
  const updated: GameProgress = {
    ...progress,
    settings: { ...progress.settings, ...settings },
  };

  await saveProgress(updated);
  return updated;
}

// ── Reset ──────────────────────────────────────────────────────────────────────────

export async function resetProgress(): Promise<GameProgress> {
  const fresh = { ...DEFAULT_PROGRESS };
  await saveProgress(fresh);
  return fresh;
}
