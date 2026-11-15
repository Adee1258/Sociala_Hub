/**
 * GameBoard.tsx — Main game board with themed background, glass-morphism HUD,
 * animated stat chips, power-ups row, timer, combo indicator, card grid,
 * hint button, and story banner.
 *
 * Purely presentational — all logic is driven by parent props.
 */

import React from 'react';
import {
  View,
  Text,
  TouchableOpacity,
  StyleSheet,
  Dimensions,
  ScrollView,
} from 'react-native';
import { LinearGradient } from 'expo-linear-gradient';
import { Ionicons } from '@expo/vector-icons';
import * as Haptics from 'expo-haptics';
import FlipCard from './FlipCard';
import TimerBar from './TimerBar';
import ComboIndicator from './ComboIndicator';
import PowerUpBar from './PowerUpBar';
import type { ActivePowerUp, PowerUpType } from './PowerUpBar';
import type { CardData, LevelConfig } from '../types';

export type { ActivePowerUp, PowerUpType };

const { width: SW, height: SH } = Dimensions.get('window');

// Available height for grid calculation
const AVAIL_H = SH * 0.88 - 56 - 44 - 26 - 24;
const AVAIL_W = SW - 24;

function calcGrid(totalCards: number, cols: number): { cardSize: number } {
  const GAP = 6;
  const rows = Math.ceil(totalCards / cols);
  const cardW = Math.floor((AVAIL_W - GAP * (cols + 1)) / cols);
  const cardH = Math.floor((AVAIL_H - GAP * (rows + 1)) / rows);
  const size = Math.min(cardW, cardH);
  return { cardSize: Math.max(36, Math.min(72, size)) };
}

interface GameBoardProps {
  config: LevelConfig;
  cards: CardData[];
  moves: number;
  matchedCount: number;
  combo: number;
  bestCombo: number;
  timeLeft: number;
  hintsUsed: number;
  maxHints: number;
  hintCardIds: number[];
  onCardPress: (id: number) => void;
  onHint: () => void;
  onQuit: () => void;
  disabled: boolean;
  storyText: string | null;
  // Power-ups (optional — bar hidden when not passed)
  powerUps?: ActivePowerUp[];
  onPowerUp?: (type: PowerUpType) => void;
}

export default function GameBoard({
  config,
  cards,
  moves,
  matchedCount,
  combo,
  bestCombo,
  timeLeft,
  hintsUsed,
  maxHints,
  hintCardIds,
  onCardPress,
  onHint,
  onQuit,
  disabled,
  storyText,
  powerUps,
  onPowerUp,
}: GameBoardProps) {
  const totalCards = cards.length;
  const { cardSize } = calcGrid(totalCards, config.gridCols);
  const hintsLeft = maxHints - hintsUsed;

  return (
    <View style={{ flex: 1 }}>
      <LinearGradient colors={config.bgGradient} style={styles.container}>

        {/* ── HUD Top Bar ── glass-morphism pill ── */}
        <View
          style={[
            styles.topBar,
            {
              borderColor: config.accentColor + '30',
              shadowColor: config.accentColor,
            },
          ]}
        >
          {/* Level badge */}
          <View
            style={[
              styles.lvlBadge,
              {
                backgroundColor: config.accentColor + '28',
                borderColor: config.accentColor + '55',
              },
            ]}
          >
            <Text style={[styles.lvlTxt, { color: config.accentColor }]}>
              LVL {config.level}
            </Text>
            {config.isBossLevel && (
              <Text style={styles.bossTag}>👑 BOSS</Text>
            )}
          </View>

          {/* Stat chips */}
          <View style={styles.chips}>
            {/* Moves chip */}
            <View style={[styles.chip, { backgroundColor: 'rgba(255,255,255,0.08)' }]}>
              <Text style={styles.chipIcon}>🎯</Text>
              <Text style={styles.chipVal}>{moves}</Text>
              <Text style={styles.chipLbl}>moves</Text>
            </View>

            {/* Matched chip */}
            <View style={[styles.chip, { backgroundColor: 'rgba(255,255,255,0.08)' }]}>
              <Text style={styles.chipIcon}>✅</Text>
              <Text style={styles.chipVal}>
                {matchedCount}/{config.pairs}
              </Text>
              <Text style={styles.chipLbl}>matched</Text>
            </View>

            {/* Best Combo chip (only if > 0) */}
            {bestCombo > 0 && (
              <View
                style={[
                  styles.chip,
                  { backgroundColor: config.accentColor + '22' },
                ]}
              >
                <Text style={styles.chipIcon}>🔥</Text>
                <Text style={[styles.chipVal, { color: config.accentColor }]}>
                  {bestCombo}×
                </Text>
                <Text style={styles.chipLbl}>combo</Text>
              </View>
            )}
          </View>

          {/* Quit button — round X */}
          <TouchableOpacity
            style={[
              styles.qBtn,
              { borderColor: 'rgba(255,255,255,0.18)' },
            ]}
            onPress={() => {
              Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Light);
              onQuit();
            }}
          >
            <Text style={styles.qTxt}>✕</Text>
          </TouchableOpacity>
        </View>

        {/* ── Story Banner — glowing translucent pill ── */}
        {storyText && (
          <View
            style={[
              styles.storyBanner,
              {
                borderLeftColor: config.accentColor,
                shadowColor: config.accentColor,
              },
            ]}
          >
            <Text style={styles.storyText}>{storyText}</Text>
          </View>
        )}

        {/* Timer */}
        <TimerBar
          timeLeft={timeLeft}
          total={config.timeLimit}
          accent={config.accentColor}
        />

        {/* Combo */}
        <ComboIndicator combo={combo} accent={config.accentColor} />

        {/* Grid */}
        <View style={styles.grid}>
          {cards.map((card, idx) => (
            <FlipCard
              key={card.id}
              card={card}
              size={cardSize}
              cardBack={config.cardBack}
              cardBackPattern={config.cardBackPattern}
              accent={config.accentColor}
              onPress={onCardPress}
              disabled={disabled}
              index={idx}
              hintFlash={hintCardIds.includes(card.id)}
            />
          ))}
        </View>

        {/* ── Bottom Action Bar ── Power-ups + Hint ── */}
        <View style={styles.bottomBar}>
          {/* Power-ups row */}
          {powerUps && powerUps.length > 0 && onPowerUp && (
            <PowerUpBar
              powerUps={powerUps}
              onUse={onPowerUp}
              disabled={disabled}
              accentColor={config.accentColor}
            />
          )}

          {/* Hint Button */}
          {hintsLeft > 0 && (
            <TouchableOpacity
              style={[
                styles.hintBtn,
                {
                  borderColor: config.accentColor + '88',
                  shadowColor: config.accentColor,
                },
              ]}
              onPress={onHint}
              disabled={disabled}
              activeOpacity={0.85}
            >
              <View style={styles.hintIconOrb}>
                <Ionicons name="bulb" size={15} color="#FDE047" />
              </View>
              <Text style={styles.hintText}>
                AI Hint ({hintsLeft}/{maxHints})
              </Text>
              <View style={styles.hintCostBadge}>
                <Text style={styles.hintCost}>-20🪙</Text>
              </View>
            </TouchableOpacity>
          )}
        </View>
      </LinearGradient>
    </View>
  );
}

// ── Styles ───────────────────────────────────────────────────────────────────────

const styles = StyleSheet.create({
  container: {
    flex: 1,
    padding: 12,
    paddingTop: 8,
  },

  // ── HUD ──
  topBar: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    backgroundColor: 'rgba(15,23,42,0.52)',
    borderRadius: 20,
    borderWidth: 1,
    paddingHorizontal: 10,
    paddingVertical: 7,
    marginBottom: 8,
    shadowOffset: { width: 0, height: 2 },
    shadowOpacity: 0.3,
    shadowRadius: 8,
    elevation: 4,
  },
  lvlBadge: {
    paddingHorizontal: 9,
    paddingVertical: 4,
    borderRadius: 10,
    borderWidth: 1,
    flexDirection: 'row',
    alignItems: 'center',
    gap: 4,
  },
  lvlTxt: {
    fontSize: 11,
    fontWeight: '900',
    letterSpacing: 0.5,
  },
  bossTag: {
    fontSize: 8,
    fontWeight: '900',
    color: '#FDE047',
    letterSpacing: 0.5,
  },
  chips: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 5,
    flex: 1,
    justifyContent: 'center',
  },
  chip: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 3,
    borderRadius: 10,
    paddingHorizontal: 7,
    paddingVertical: 4,
    borderWidth: 1,
    borderColor: 'rgba(255,255,255,0.1)',
  },
  chipIcon: {
    fontSize: 11,
  },
  chipVal: {
    fontSize: 13,
    fontWeight: '800',
    color: '#F1F5F9',
  },
  chipLbl: {
    fontSize: 9,
    color: '#94A3B8',
    fontWeight: '600',
  },

  // ── Quit button ──
  qBtn: {
    width: 30,
    height: 30,
    borderRadius: 15,
    backgroundColor: 'rgba(255,255,255,0.1)',
    borderWidth: 1,
    justifyContent: 'center',
    alignItems: 'center',
  },
  qTxt: {
    color: '#CBD5E1',
    fontSize: 13,
    fontWeight: '800',
  },

  // ── Story banner ──
  storyBanner: {
    backgroundColor: 'rgba(255,255,255,0.07)',
    borderRadius: 12,
    paddingHorizontal: 14,
    paddingVertical: 8,
    marginBottom: 8,
    borderWidth: 1,
    borderColor: 'rgba(255,255,255,0.1)',
    borderLeftWidth: 3,
    shadowOffset: { width: 0, height: 0 },
    shadowOpacity: 0.4,
    shadowRadius: 8,
    elevation: 3,
  },
  storyText: {
    color: 'rgba(255,255,255,0.88)',
    fontSize: 11,
    fontStyle: 'italic',
    textAlign: 'left',
    lineHeight: 16,
  },

  // ── Grid ──
  grid: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    justifyContent: 'center',
    alignContent: 'center',
    flex: 1,
  },

  // ── Bottom action bar ──
  bottomBar: {
    paddingTop: 6,
    gap: 6,
    alignItems: 'stretch',
  },
  hintBtn: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 8,
    backgroundColor: 'rgba(15, 23, 42, 0.75)',
    borderRadius: 20,
    paddingHorizontal: 16,
    paddingVertical: 9,
    borderWidth: 1.5,
    shadowOffset: { width: 0, height: 2 },
    shadowOpacity: 0.45,
    shadowRadius: 6,
    elevation: 4,
    alignSelf: 'center',
  },
  hintIconOrb: {
    width: 22,
    height: 22,
    borderRadius: 11,
    backgroundColor: 'rgba(253, 224, 71, 0.15)',
    alignItems: 'center',
    justifyContent: 'center',
  },
  hintText: {
    color: '#F8FAFC',
    fontSize: 12,
    fontWeight: '800',
    letterSpacing: 0.3,
  },
  hintCostBadge: {
    backgroundColor: 'rgba(239, 68, 68, 0.2)',
    paddingHorizontal: 6,
    paddingVertical: 2,
    borderRadius: 6,
    borderWidth: 0.5,
    borderColor: 'rgba(239, 68, 68, 0.4)',
  },
  hintCost: {
    color: '#FCA5A5',
    fontSize: 10,
    fontWeight: '800',
  },
});
