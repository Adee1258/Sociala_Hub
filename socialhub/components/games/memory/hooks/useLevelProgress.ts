/**
 * useLevelProgress.ts — React hook for loading and saving Memory Match progress.
 *
 * Wraps ProgressManager with React state so the UI can react to changes.
 * Exposes helpers to get stars for a level, check if a level is unlocked, etc.
 */

import { useState, useCallback, useEffect } from 'react';
import {
  loadProgress,
  saveProgress,
  recordLevelResult,
  recordLevelLoss,
  recordAchievements,
  cacheAITheme,
} from '../ProgressManager';
import type { GameProgress, LevelProgress, AICachedTheme } from '../types';

export interface UseLevelProgressReturn {
  progress: GameProgress;
  loading: boolean;
  /** Get stars earned for a level (0 if not played). */
  getStars: (level: number) => 0 | 1 | 2 | 3;
  /** Get full level progress record. */
  getLevelProgress: (level: number) => LevelProgress | null;
  /** Check if a level is unlocked. */
  isUnlocked: (level: number) => boolean;
  /** Record a win — updates stars, moves, unlocks, totals. */
  recordWin: (
    level: number,
    stars: 1 | 2 | 3,
    moves: number,
    coinsEarned: number,
    xpEarned: number,
    zone: number
  ) => Promise<void>;
  /** Record a loss — tracks for difficulty adjustment. */
  recordLoss: (level: number) => Promise<void>;
  /** Record unlocked achievements */
  recordNewAchievements: (ids: string[]) => Promise<void>;
  /** Cache an AI-generated theme for a zone. */
  cacheTheme: (zone: number, theme: AICachedTheme) => Promise<void>;
  /** Get a cached AI theme for a zone. */
  getCachedTheme: (zone: number) => AICachedTheme | null;
}

export function useLevelProgress(): UseLevelProgressReturn {
  const [progress, setProgress] = useState<GameProgress | null>(null);
  const [loading, setLoading] = useState(true);

  // Load on mount
  useEffect(() => {
    let mounted = true;
    (async () => {
      const loaded = await loadProgress();
      if (mounted) {
        setProgress(loaded);
        setLoading(false);
      }
    })();
    return () => { mounted = false; };
  }, []);

  const getStars = useCallback(
    (level: number): 0 | 1 | 2 | 3 => {
      if (!progress) return 0;
      return progress.starsPerLevel[level]?.stars ?? 0;
    },
    [progress]
  );

  const getLevelProgress = useCallback(
    (level: number): LevelProgress | null => {
      if (!progress) return null;
      return progress.starsPerLevel[level] ?? null;
    },
    [progress]
  );

  const isUnlocked = useCallback(
    (level: number): boolean => {
      if (!progress) return level === 1;
      return level <= progress.maxUnlockedLevel;
    },
    [progress]
  );

  const recordWin = useCallback(
    async (
      level: number,
      stars: 1 | 2 | 3,
      moves: number,
      coinsEarned: number,
      xpEarned: number,
      zone: number
    ) => {
      if (!progress) return;
      const updated = await recordLevelResult(
        progress,
        level,
        stars,
        moves,
        coinsEarned,
        xpEarned,
        zone
      );
      setProgress(updated);
    },
    [progress]
  );

  const recordLoss = useCallback(
    async (level: number) => {
      if (!progress) return;
      const updated = await recordLevelLoss(progress, level);
      setProgress(updated);
    },
    [progress]
  );

  const recordNewAchievements = useCallback(
    async (ids: string[]) => {
      if (!progress || ids.length === 0) return;
      const updated = await recordAchievements(progress, ids);
      setProgress(updated);
    },
    [progress]
  );

  const cacheTheme = useCallback(
    async (zone: number, theme: AICachedTheme) => {
      if (!progress) return;
      const updated = await cacheAITheme(progress, zone, theme);
      setProgress(updated);
    },
    [progress]
  );

  const getCachedTheme = useCallback(
    (zone: number): AICachedTheme | null => {
      if (!progress) return null;
      return progress.aiThemes[zone] ?? null;
    },
    [progress]
  );

  return {
    progress: progress ?? {
      version: 1,
      maxUnlockedLevel: 1,
      starsPerLevel: {},
      zonesCompleted: 0,
      totalCoinsEarned: 0,
      totalXpEarned: 0,
      lastPlayedLevel: 1,
      aiThemes: {},
      settings: { sound: true, haptics: true },
      recentResults: [],
      achievements: [],
      totalLevelsPlayed: 0,
    },
    loading,
    getStars,
    getLevelProgress,
    isUnlocked,
    recordWin,
    recordLoss,
    recordNewAchievements,
    cacheTheme,
    getCachedTheme,
  };
}
