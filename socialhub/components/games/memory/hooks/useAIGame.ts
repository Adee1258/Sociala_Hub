/**
 * useAIGame.ts — React hook for AI features in Memory Match.
 *
 * Wraps AIGameService with React state, caching, and loading indicators.
 * Ensures AI calls don't block gameplay and gracefully fall back.
 */

import { useState, useCallback } from 'react';
import {
  generateAITheme,
  generateNarrative,
  generateFeedback,
  generateBossRule,
  generateLoseMessage,
} from '../AIGameService';
import type { AICachedTheme } from '../types';

export interface UseAIGameReturn {
  loading: boolean;
  /** Generate (or retrieve cached) AI theme for a zone. */
  getTheme: (zone: number, cachedTheme?: AICachedTheme | null) => Promise<AICachedTheme | null>;
  /** Generate zone narrative. */
  getNarrative: (zoneName: string, theme: string, mechanicName: string) => Promise<string>;
  /** Generate post-game feedback. */
  getFeedback: (
    level: number, moves: number, pairs: number, bestCombo: number,
    timeLeft: number, timeLimit: number, hintsUsed: number, stars: number
  ) => Promise<string>;
  /** Generate boss level challenge rule. */
  getBossRule: (zoneName: string, zone: number) => Promise<{ rule: string; description: string }>;
  /** Generate lose screen encouragement. */
  getLoseMessage: (zoneName: string, level: number, isBoss: boolean) => Promise<string>;
}

export function useAIGame(): UseAIGameReturn {
  const [loading, setLoading] = useState(false);

  const getTheme = useCallback(
    async (zone: number, cachedTheme?: AICachedTheme | null): Promise<AICachedTheme | null> => {
      // Return cached theme if available
      if (cachedTheme && cachedTheme.emojis.length >= 8) {
        return cachedTheme;
      }

      setLoading(true);
      try {
        const res = await generateAITheme(zone);
        if (res.success && res.data) {
          return {
            zone,
            name: res.data.name,
            emojis: res.data.emojis,
            createdAt: Date.now(),
          };
        }
      } catch (err) {
        console.error('[useAIGame] Theme generation failed:', err);
      } finally {
        setLoading(false);
      }
      return null;
    },
    []
  );

  const getNarrative = useCallback(
    async (zoneName: string, theme: string, mechanicName: string): Promise<string> => {
      try {
        const res = await generateNarrative(zoneName, theme as any, mechanicName);
        return res.success && res.data ? res.data.text : '';
      } catch {
        return '';
      }
    },
    []
  );

  const getFeedback = useCallback(
    async (
      level: number, moves: number, pairs: number, bestCombo: number,
      timeLeft: number, timeLimit: number, hintsUsed: number, stars: number
    ): Promise<string> => {
      try {
        const res = await generateFeedback(
          level, moves, pairs, bestCombo, timeLeft, timeLimit, hintsUsed, stars
        );
        return res.success && res.data ? res.data.text : '';
      } catch {
        return '';
      }
    },
    []
  );

  const getBossRule = useCallback(
    async (zoneName: string, zone: number): Promise<{ rule: string; description: string }> => {
      try {
        const res = await generateBossRule(zoneName, zone);
        return res.success && res.data ? res.data : { rule: '', description: '' };
      } catch {
        return { rule: '', description: '' };
      }
    },
    []
  );

  const getLoseMessage = useCallback(
    async (zoneName: string, level: number, isBoss: boolean): Promise<string> => {
      try {
        const res = await generateLoseMessage(zoneName, level, isBoss);
        return res.success && res.data ? res.data.text : '';
      } catch {
        return '';
      }
    },
    []
  );

  return {
    loading,
    getTheme,
    getNarrative,
    getFeedback,
    getBossRule,
    getLoseMessage,
  };
}
