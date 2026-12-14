/**
 * MemoryMatch.tsx — Enhanced Memory Match game orchestrator.
 *
 * Replaces the old single-file MemoryMatch with a modular, zone-based,
 * AI-enhanced, unlimited-level experience with Power-Ups, Achievements,
 * Sound/Haptics, and AAA UI polish.
 */

import React, { useState, useEffect, useCallback, useRef } from 'react';
import { View, StyleSheet } from 'react-native';
import * as Haptics from 'expo-haptics';

// Hooks
import { useLevelProgress } from './hooks/useLevelProgress';
import { useAIGame } from './hooks/useAIGame';
import { useMemoryGame } from './hooks/useMemoryGame';
import { useGameShell } from '../GameShell';

// UI Components
import WorldMap from './ui/WorldMap';
import GameBoard from './ui/GameBoard';
import WinScreen from './ui/WinScreen';
import LoseScreen from './ui/LoseScreen';
import ZoneTransition from './ui/ZoneTransition';
import AchievementToast from './ui/AchievementToast';

// Achievements & Audio
import { checkAchievements, Achievement } from './AchievementEngine';
import { SoundManager } from './SoundManager';

// Utils
import { getZoneInfoForLevel, getNewMechanic, getMechanicDescription, getZoneConfig } from './LevelGenerator';
import { MAX_HINTS_PER_LEVEL } from './GameEngine';

interface MemoryMatchProps {
  onReward: (name: string, coins: number, xp: number, score?: number) => void;
}

export default function MemoryMatch({ onReward }: MemoryMatchProps) {
  const { isPaused } = useGameShell();
  // ── Hooks ──────────────────────────────────────────────────────────────────────────

  const {
    progress,
    loading: progressLoading,
    isUnlocked,
    recordWin,
    recordLoss,
    recordNewAchievements,
    cacheTheme,
    getCachedTheme,
  } = useLevelProgress();

  const ai = useAIGame();

  // ── Local UI State ────────────────────────────────────────────────────────────────────

  const [aiFeedback, setAiFeedback] = useState<string | null>(null);
  const [aiLoseMessage, setAiLoseMessage] = useState<string | null>(null);
  const [activeAchievement, setActiveAchievement] = useState<{
    id: string;
    name: string;
    description: string;
    icon: string;
    reward: string;
  } | null>(null);

  const [zoneTransition, setZoneTransition] = useState<{
    visible: boolean;
    zoneName: string;
    theme: string;
    bgGradient: [string, string];
    accentColor: string;
    emoji: string;
    narrative: string | null;
  } | null>(null);

  // Track which zones we've already shown the transition for
  const shownZoneTransitions = useRef<Set<number>>(new Set());

  // ── Game Logic ─────────────────────────────────────────────────────────────────────────

  const game = useMemoryGame(
    onReward,
    recordWin,
    recordLoss,
    progress.recentResults,
    aiFeedback,
    isPaused
  );

  // ── Handle Level Selection ─────────────────────────────────────────────────────────────

  const handleSelectLevel = useCallback(
    async (level: number) => {
      if (!isUnlocked(level)) {
        Haptics.notificationAsync(Haptics.NotificationFeedbackType.Warning);
        return;
      }

      const zoneInfo = getZoneInfoForLevel(level);
      let aiThemeEmojis: string[] | undefined;

      // Zone 7+ — generate or retrieve AI theme
      if (zoneInfo.zone >= 7) {
        const cached = getCachedTheme(zoneInfo.zone);
        if (cached) {
          aiThemeEmojis = cached.emojis;
        } else {
          const theme = await ai.getTheme(zoneInfo.zone);
          if (theme) {
            await cacheTheme(zoneInfo.zone, theme);
            aiThemeEmojis = theme.emojis;
          }
        }
      }

      // Show zone transition if entering a new zone for the first time
      if (
        zoneInfo.isNewZone &&
        !shownZoneTransitions.current.has(zoneInfo.zone)
      ) {
        shownZoneTransitions.current.add(zoneInfo.zone);

        // Play zone transition sound
        SoundManager.play('zoneTransition');

        // Get AI narrative for the zone
        const newMech = getNewMechanic(zoneInfo.zone);
        const mechName = newMech ? getMechanicDescription(newMech) : '';
        const narrative = await ai.getNarrative(
          zoneInfo.name,
          zoneInfo.theme,
          mechName
        );

        const zoneConfig = getZoneConfig(zoneInfo.zone);
        setZoneTransition({
          visible: true,
          zoneName: zoneInfo.name,
          theme: zoneInfo.theme,
          bgGradient: zoneInfo.bgGradient,
          accentColor: zoneInfo.accentColor,
          emoji: zoneConfig.cardBackPattern,
          narrative,
        });
      }

      // Start the level
      game.startLevel(level, aiThemeEmojis);
    },
    [isUnlocked, getCachedTheme, ai, cacheTheme, game]
  );

  // ── Check Achievements on Win ─────────────────────────────────────────────────────────

  useEffect(() => {
    if (game.screen === 'won' && game.config && game.earnedReward) {
      const cfg = game.config;
      const reward = game.earnedReward;

      const alreadyEarned = (progress.achievements || []).map((a) => a.id);
      const totalThreeStars = Object.values(progress.starsPerLevel || {}).filter(
        (s) => s?.stars === 3
      ).length;

      const newlyEarned = checkAchievements(
        {
          timeLeft: game.timeLeft,
          timeLimit: cfg.timeLimit,
          stars: reward.stars,
          bestCombo: game.bestCombo,
          hintsUsed: game.hintsUsed,
          level: cfg.level,
          isBossLevel: cfg.isBossLevel,
          totalLevelsPlayed: (progress.totalLevelsPlayed || 0) + 1,
          totalThreeStarLevels: totalThreeStars + (reward.stars === 3 ? 1 : 0),
          perfectGame: game.moves <= cfg.pairs,
          moves: game.moves,
          pairs: cfg.pairs,
        },
        alreadyEarned
      );

      if (newlyEarned.length > 0) {
        const ach = newlyEarned[0];
        setActiveAchievement({
          id: ach.id,
          name: ach.name,
          description: ach.description,
          icon: ach.icon,
          reward: `+${ach.reward} 🪙`,
        });

        // Award bonus coins for achievement
        onReward(`Achievement: ${ach.name}`, ach.reward, 50);

        // Record achievements in progress
        recordNewAchievements(newlyEarned.map((a) => a.id));
      }
    }
  }, [game.screen]);

  // ── Generate AI Feedback on Win ──────────────────────────────────────────────────────────

  useEffect(() => {
    if (game.screen === 'won' && game.config && game.earnedReward) {
      const cfg = game.config;
      const reward = game.earnedReward;
      setAiFeedback(null); // Reset
      (async () => {
        const feedback = await ai.getFeedback(
          cfg.level,
          game.moves,
          cfg.pairs,
          game.bestCombo,
          game.timeLeft,
          cfg.timeLimit,
          game.hintsUsed,
          reward.stars
        );
        setAiFeedback(feedback);
      })();
    }
  }, [game.screen]);

  // ── Generate AI Lose Message ───────────────────────────────────────────────────────────

  useEffect(() => {
    if (game.screen === 'lost' && game.config) {
      const cfg = game.config;
      setAiLoseMessage(null);
      (async () => {
        const msg = await ai.getLoseMessage(
          cfg.zoneName,
          cfg.level,
          cfg.isBossLevel
        );
        setAiLoseMessage(msg);
      })();
    }
  }, [game.screen]);

  // ── Handle Hint ─────────────────────────────────────────────────────────────────────────

  const handleHint = useCallback(() => {
    SoundManager.play('hint');
    game.handleHint();
  }, [game]);

  // ── Handle Continue Revive (deduct 50 coins) ───────────────────────────────────────────

  const handleRevive = useCallback(() => {
    onReward('Memory Match Revive', -50, 0);
    game.handleContinueRevive();
  }, [onReward, game]);

  // ── Render ──────────────────────────────────────────────────────────────────────────────

  if (progressLoading) {
    return <View style={styles.loadingContainer} />;
  }

  // Level Select Screen
  if (game.screen === 'levelSelect') {
    return (
      <View style={styles.container}>
        <WorldMap progress={progress} onSelectLevel={handleSelectLevel} />
      </View>
    );
  }

  // Playing / Won / Lost — all need the game board as base
  return (
    <View style={styles.container}>
      {/* Game Board */}
      {game.config && (
        <GameBoard
          config={game.config}
          cards={game.cards}
          moves={game.moves}
          matchedCount={game.matchedCount}
          combo={game.combo}
          bestCombo={game.bestCombo}
          timeLeft={game.timeLeft}
          hintsUsed={game.hintsUsed}
          maxHints={MAX_HINTS_PER_LEVEL}
          hintCardIds={game.hintCardIds}
          onCardPress={isPaused ? () => { } : game.handleCardPress}
          onHint={handleHint}
          onQuit={game.handleQuit}
          disabled={game.isProcessing || game.screen !== 'playing' || isPaused}
          storyText={game.storyText}
          powerUps={game.activePowerUps}
          onPowerUp={game.usePowerUp}
        />
      )}

      {/* Win Screen */}
      {game.screen === 'won' && game.config && game.earnedReward && (
        <WinScreen
          level={game.config.level}
          zone={game.config.zone}
          zoneName={game.config.zoneName}
          moves={game.moves}
          bestCombo={game.bestCombo}
          coins={game.earnedReward.coins}
          xp={game.earnedReward.xp}
          stars={game.earnedReward.stars}
          aiFeedback={aiFeedback}
          isZoneComplete={game.config.level % 10 === 0}
          onNext={game.handleWinContinue}
          onReplay={game.handleReplay}
          onMenu={game.backToMenu}
          accentColor={game.config.accentColor}
          bgGradient={game.config.bgGradient}
        />
      )}

      {/* Lose Screen */}
      {game.screen === 'lost' && game.config && (
        <LoseScreen
          level={game.config.level}
          zoneName={game.config.zoneName}
          aiMessage={aiLoseMessage}
          userCoins={progress.totalCoinsEarned}
          onRetry={game.handleRetry}
          onContinue={handleRevive}
          onMenu={game.backToMenu}
          pairsRemaining={game.config.pairs - game.matchedCount}
          totalPairs={game.config.pairs}
        />
      )}

      {/* Zone Transition Overlay */}
      {zoneTransition && (
        <ZoneTransition
          visible={zoneTransition.visible}
          zoneName={zoneTransition.zoneName}
          theme={zoneTransition.theme}
          bgGradient={zoneTransition.bgGradient}
          accentColor={zoneTransition.accentColor}
          emoji={zoneTransition.emoji}
          narrative={zoneTransition.narrative}
          onDismiss={() => setZoneTransition(null)}
        />
      )}

      {/* Achievement Unlock Toast */}
      <AchievementToast
        visible={!!activeAchievement}
        achievement={activeAchievement}
        onDismiss={() => setActiveAchievement(null)}
      />
    </View>
  );
}

// ── Styles ──────────────────────────────────────────────────────────────────────────────────

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: '#070A13',
  },
  loadingContainer: {
    flex: 1,
    backgroundColor: '#070A13',
  },
});
