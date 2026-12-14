/**
 * useMemoryGame.ts — Core game state management hook.
 *
 * Encapsulates all game logic: deck building, card flipping, matching,
 * timer, combo tracking, hints, shuffle/fog mechanics, reward
 * calculation, and power-up system.
 *
 * Power-ups:
 *   freeze    — pause timer for 5 seconds
 *   bomb      — auto-match the first unmatched pair
 *   reveal    — flip all cards face-up for 2 seconds then flip back
 *   reshuffle — shuffle unmatched cards positions
 */

import { useState, useRef, useCallback, useEffect } from 'react';
import * as Haptics from 'expo-haptics';
import { SoundManager } from '../SoundManager';
import {
  buildDeck,
  isMatch,
  isTripleMatch,
  isLevelComplete,
  countMatchedPairs,
  getStars,
  calculateReward,
  findHintPair,
  HINT_COST,
  HINT_REWARD_PENALTY,
  MAX_HINTS_PER_LEVEL,
  getDifficultyAdjustment,
  shuffleUnmatchedCards,
} from '../GameEngine';
import { getLevelConfig } from '../LevelGenerator';
import type {
  CardData,
  LevelConfig,
  GameState,
  RewardResult,
  HintResult,
} from '../types';

// ── Power-up types ──────────────────────────────────────────────────────────────

export type PowerUpType = 'freeze' | 'bomb' | 'reveal' | 'reshuffle';

export interface ActivePowerUp {
  type: PowerUpType;
  usesLeft: number;
}

// Default power-ups given at the start of every level
const DEFAULT_POWER_UPS: ActivePowerUp[] = [
  { type: 'freeze', usesLeft: 1 },
  { type: 'bomb', usesLeft: 1 },
  { type: 'reveal', usesLeft: 1 },
  { type: 'reshuffle', usesLeft: 1 },
];

// ── Hook return type ─────────────────────────────────────────────────────────────

interface UseMemoryGameReturn {
  // Game state
  screen: GameState;
  config: LevelConfig | null;
  cards: CardData[];
  moves: number;
  matchedCount: number;
  combo: number;
  bestCombo: number;
  timeLeft: number;
  hintsUsed: number;
  hintCardIds: number[];
  isProcessing: boolean;
  earnedReward: RewardResult | null;
  storyText: string | null;

  // Power-ups
  activePowerUps: ActivePowerUp[];
  usePowerUp: (type: PowerUpType) => void;

  // Actions
  startLevel: (level: number, aiThemeEmojis?: string[]) => void;
  handleCardPress: (cardId: number) => void;
  handleHint: () => void;
  handleWinContinue: () => void;
  handleReplay: () => void;
  handleQuit: () => void;
  handleRetry: () => void;
  handleContinueRevive: () => void; // lose → continue with coins
  backToMenu: () => void;

  // Story / AI
  setStoryText: (text: string | null) => void;
}

export function useMemoryGame(
  onReward: (gameName: string, coins: number, xp: number, score: number) => void,
  onWin: (level: number, stars: 1 | 2 | 3, moves: number, coins: number, xp: number, zone: number) => void,
  onLose: (level: number) => void,
  recentResults: boolean[],
  aiFeedback: string | null,
  isPaused: boolean = false,
): UseMemoryGameReturn {
  const [screen, setScreen] = useState<GameState>('levelSelect');
  const [config, setConfig] = useState<LevelConfig | null>(null);
  const [cards, setCards] = useState<CardData[]>([]);
  const [moves, setMoves] = useState(0);
  const [matchedCount, setMatchedCount] = useState(0);
  const [combo, setCombo] = useState(0);
  const [bestCombo, setBestCombo] = useState(0);
  const [timeLeft, setTimeLeft] = useState(60);
  const [hintsUsed, setHintsUsed] = useState(0);
  const [hintCardIds, setHintCardIds] = useState<number[]>([]);
  const [isProcessing, setIsProcessing] = useState(false);
  const [earnedReward, setEarnedReward] = useState<RewardResult | null>(null);
  const [storyText, setStoryText] = useState<string | null>(null);
  const [activePowerUps, setActivePowerUps] = useState<ActivePowerUp[]>([]);

  const timerRef = useRef<ReturnType<typeof setInterval> | null>(null);
  const rewardGiven = useRef(false);
  const currentLevelRef = useRef(1);
  /** Timestamp (ms) until which the timer is frozen. 0 = not frozen. */
  const frozenUntilRef = useRef<number>(0);

  // ── Start Level ──────────────────────────────────────────────────────────────────

  const startLevel = useCallback((level: number, aiThemeEmojis?: string[]) => {
    let cfg = getLevelConfig(level, aiThemeEmojis);

    // Apply difficulty adjustment based on recent results
    const adj = getDifficultyAdjustment(recentResults, cfg.pairs);
    if (adj.timeBonus !== 0 || adj.pairReduction > 0) {
      cfg = {
        ...cfg,
        timeLimit: Math.max(20, cfg.timeLimit + adj.timeBonus),
        pairs: Math.max(3, cfg.pairs - adj.pairReduction),
      };
    }

    currentLevelRef.current = level;
    setConfig(cfg);
    setCards(buildDeck(cfg));
    setMoves(0);
    setMatchedCount(0);
    setCombo(0);
    setBestCombo(0);
    setTimeLeft(cfg.timeLimit);
    setHintsUsed(0);
    setHintCardIds([]);
    setIsProcessing(false);
    setEarnedReward(null);
    setStoryText(null);
    // Reset power-ups for every new level
    setActivePowerUps(DEFAULT_POWER_UPS.map((p) => ({ ...p })));
    frozenUntilRef.current = 0;
    rewardGiven.current = false;
    setScreen('playing');
  }, [recentResults]);

  // ── Timer ─────────────────────────────────────────────────────────────────────────

  useEffect(() => {
    if (screen !== 'playing' || isPaused) {
      if (timerRef.current) {
        clearInterval(timerRef.current);
        timerRef.current = null;
      }
      return;
    }

    timerRef.current = setInterval(() => {
      // Check freeze: skip decrement while frozen
      if (frozenUntilRef.current > Date.now()) {
        return;
      }

      setTimeLeft((t) => {
        if (t <= 1) {
          clearInterval(timerRef.current!);
          timerRef.current = null;
          setScreen('lost');
          return 0;
        }
        return t - 1;
      });
    }, 1000);

    return () => {
      if (timerRef.current) clearInterval(timerRef.current);
    };
  }, [screen, isPaused]);

  // ── Card Press ─────────────────────────────────────────────────────────────────────

  const handleCardPress = useCallback((cardId: number) => {
    if (isProcessing) return;
    if (screen !== 'playing') return;

    const card = cards.find((c) => c.id === cardId);
    if (!card || card.isFlipped || card.isMatched) return;

    SoundManager.play('cardFlip');

    // Flip the card
    setCards((prev) =>
      prev.map((c) => (c.id === cardId ? { ...c, isFlipped: true, dimmed: false } : c))
    );

    const flippedCards = cards.filter((c) => c.isFlipped && !c.isMatched);
    const matchSize = config?.matchSize ?? 2;

    if (matchSize === 2) {
      // Standard pair matching
      const otherFlipped = flippedCards.find((c) => c.id !== cardId);

      if (otherFlipped) {
        // Two cards flipped — check match
        setIsProcessing(true);
        setMoves((m) => m + 1);

        setTimeout(() => {
          setCards((cur) => {
            const a = cur.find((c) => c.id === cardId)!;
            const b = cur.find((c) => c.id === otherFlipped.id)!;

            if (isMatch(a, b, 2)) {
              // Match!
              const upd = cur.map((c) =>
                c.id === cardId || c.id === otherFlipped.id
                  ? { ...c, isMatched: true, isFlipped: true }
                  : c
              );
              setMatchedCount(countMatchedPairs(upd, 2));
              setCombo((co) => {
                const nc = co + 1;
                setBestCombo((bc) => Math.max(bc, nc));
                SoundManager.play('match', nc);
                return nc;
              });
              if (isLevelComplete(upd)) {
                setScreen('won');
                SoundManager.play('win');
              }
              setHintCardIds([]);
              setIsProcessing(false);
              return upd;
            } else {
              // Mismatch
              SoundManager.play('mismatch');
              setCombo(0);
              setTimeout(() => {
                setCards((c2) =>
                  c2.map((c) =>
                    c.id === cardId || c.id === otherFlipped.id
                      ? { ...c, isFlipped: false, dimmed: c.dimmed || !!(config?.mechanics.includes('fog')) }
                      : c
                  )
                );
                setHintCardIds([]);
                setIsProcessing(false);
              }, 520);
              return cur;
            }
          });
        }, 200);
      }
    } else {
      // Triple match (zone 6+)
      const flippedCount = flippedCards.length;

      if (flippedCount < 2) {
        // Need at least 3 cards to check
        return;
      }

      if (flippedCount === 2) {
        // Third card just flipped — check all three
        setIsProcessing(true);
        setMoves((m) => m + 1);

        setTimeout(() => {
          setCards((cur) => {
            const threeFlipped = cur.filter((c) => c.isFlipped && !c.isMatched);
            if (threeFlipped.length >= 3) {
              const [a, b, c] = threeFlipped;

              if (isTripleMatch(a, b, c)) {
                const upd = cur.map((card) =>
                  card.id === a.id || card.id === b.id || card.id === c.id
                    ? { ...card, isMatched: true, isFlipped: true }
                    : card
                );
                setMatchedCount(countMatchedPairs(upd, 3));
                setCombo((co) => {
                  const nc = co + 1;
                  setBestCombo((bc) => Math.max(bc, nc));
                  SoundManager.play('match', nc);
                  return nc;
                });
                if (isLevelComplete(upd)) {
                  setScreen('won');
                  SoundManager.play('win');
                }
                setHintCardIds([]);
                setIsProcessing(false);
                return upd;
              } else {
                SoundManager.play('mismatch');
                setCombo(0);
                setTimeout(() => {
                  setCards((c2) =>
                    c2.map((card) =>
                      card.isFlipped && !card.isMatched
                        ? { ...card, isFlipped: false, dimmed: card.dimmed || !!(config?.mechanics.includes('fog')) }
                        : card
                    )
                  );
                  setHintCardIds([]);
                  setIsProcessing(false);
                }, 520);
                return cur;
              }
            }
            return cur;
          });
        }, 200);
      }
    }
  }, [cards, isProcessing, screen, config]);

  // ── Hint ────────────────────────────────────────────────────────────────────────────

  const handleHint = useCallback(() => {
    if (hintsUsed >= MAX_HINTS_PER_LEVEL) return;
    if (isProcessing || screen !== 'playing') return;

    const matchSize = config?.matchSize ?? 2;
    const result: HintResult | null = findHintPair(cards, matchSize);

    if (result) {
      setHintCardIds(result.cardIds);
      setHintsUsed((h) => h + 1);
      Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Light);

      // Clear hint flash after 1.5s
      setTimeout(() => {
        setHintCardIds([]);
      }, 1500);
    }
  }, [hintsUsed, isProcessing, screen, cards, config]);

  // ── Power-ups ────────────────────────────────────────────────────────────────────────

  const usePowerUp = useCallback((type: PowerUpType) => {
    if (screen !== 'playing') return;

    // Consume one use
    setActivePowerUps((prev) => {
      const pu = prev.find((p) => p.type === type);
      if (!pu || pu.usesLeft <= 0) return prev;
      return prev.map((p) =>
        p.type === type ? { ...p, usesLeft: p.usesLeft - 1 } : p
      );
    });

    SoundManager.play('powerUp');

    switch (type) {
      case 'freeze': {
        // Freeze timer for 5 seconds
        frozenUntilRef.current = Date.now() + 5000;
        break;
      }

      case 'bomb': {
        // Auto-match the first unmatched pair
        setCards((cur) => {
          const matchSize = config?.matchSize ?? 2;
          const unmatched = cur.filter((c) => !c.isMatched && !c.isTrap);
          // Group by matchGroup
          const groups = new Map<number, CardData[]>();
          for (const card of unmatched) {
            const key = card.matchGroup;
            if (!groups.has(key)) groups.set(key, []);
            groups.get(key)!.push(card);
          }
          let pairIds: number[] = [];
          for (const [, group] of groups) {
            if (group.length >= matchSize) {
              pairIds = group.slice(0, matchSize).map((c) => c.id);
              break;
            }
          }
          if (pairIds.length === 0) return cur;

          const upd = cur.map((c) =>
            pairIds.includes(c.id)
              ? { ...c, isMatched: true, isFlipped: true }
              : c
          );
          // Update matched count and check win
          setMatchedCount(countMatchedPairs(upd, matchSize));
          setCombo((co) => {
            const nc = co + 1;
            setBestCombo((bc) => Math.max(bc, nc));
            SoundManager.play('match', nc);
            return nc;
          });
          if (isLevelComplete(upd)) {
            setScreen('won');
            SoundManager.play('win');
          }
          return upd;
        });
        break;
      }

      case 'reveal': {
        // Flip all cards face-up for 2 seconds then flip unmatched back
        setCards((cur) =>
          cur.map((c) => ({ ...c, isFlipped: true }))
        );
        setTimeout(() => {
          setCards((cur) =>
            cur.map((c) =>
              c.isMatched ? c : { ...c, isFlipped: false }
            )
          );
        }, 2000);
        break;
      }

      case 'reshuffle': {
        // Shuffle positions of unmatched cards
        setCards((cur) => shuffleUnmatchedCards(cur));
        break;
      }
    }
  }, [screen, config]);

  // ── Win Reward ────────────────────────────────────────────────────────────────────────

  useEffect(() => {
    if (screen === 'won' && config && !rewardGiven.current) {
      rewardGiven.current = true;

      const reward = calculateReward({
        level: config.level,
        moves,
        pairs: config.pairs,
        bestCombo,
        timeLeft,
        timeLimit: config.timeLimit,
        hintsUsed,
        isBossLevel: config.isBossLevel,
      });

      setEarnedReward(reward);

      // Report to parent (for API call to award coins/XP)
      onReward('Memory Match', reward.coins, reward.xp, moves);

      // Save progress
      onWin(config.level, reward.stars, moves, reward.coins, reward.xp, config.zone);
    }
  }, [screen]);

  // ── Lose ──────────────────────────────────────────────────────────────────────────────

  useEffect(() => {
    if (screen === 'lost' && config) {
      onLose(config.level);
    }
  }, [screen]);

  // ── Actions ────────────────────────────────────────────────────────────────────────────

  const handleWinContinue = useCallback(() => {
    if (config) {
      startLevel(config.level + 1);
    }
  }, [config, startLevel]);

  const handleReplay = useCallback(() => {
    if (config) {
      startLevel(config.level);
    }
  }, [config, startLevel]);

  const handleRetry = useCallback(() => {
    if (config) {
      startLevel(config.level);
    }
  }, [config, startLevel]);

  const handleContinueRevive = useCallback(() => {
    // Revive with +15s
    setTimeLeft((t) => t + 15);
    setScreen('playing');
  }, []);

  const handleQuit = useCallback(() => {
    setScreen('levelSelect');
    if (timerRef.current) {
      clearInterval(timerRef.current);
      timerRef.current = null;
    }
  }, []);

  const backToMenu = useCallback(() => {
    setScreen('levelSelect');
    if (timerRef.current) {
      clearInterval(timerRef.current);
      timerRef.current = null;
    }
  }, []);

  return {
    screen,
    config,
    cards,
    moves,
    matchedCount,
    combo,
    bestCombo,
    timeLeft,
    hintsUsed,
    hintCardIds,
    isProcessing,
    earnedReward,
    storyText,
    activePowerUps,
    usePowerUp,
    startLevel,
    handleCardPress,
    handleHint,
    handleWinContinue,
    handleReplay,
    handleQuit,
    handleRetry,
    handleContinueRevive,
    backToMenu,
    setStoryText,
  };
}
