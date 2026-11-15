/**
 * WorldMap.tsx — Serpentine path level select screen.
 *
 * Visual world map with:
 * - Deep dark futuristic theme
 * - Sticky header with coin & star wallet
 * - Zigzag path of level nodes with connecting line segments
 * - Zone headers with completion badges
 * - Smooth scroll to current level
 */

import React, { useRef, useEffect } from 'react';
import {
  StyleSheet,
  View,
  Text,
  ScrollView,
  Dimensions,
} from 'react-native';
import { LinearGradient } from 'expo-linear-gradient';
import LevelNode from './LevelNode';
import {
  getZoneConfig,
  getZoneInfoForLevel,
  getMechanicDescription,
  getNewMechanic,
} from '../LevelGenerator';
import type { GameProgress } from '../types';

interface WorldMapProps {
  progress: GameProgress;
  onSelectLevel: (level: number) => void;
}

const { width: SW } = Dimensions.get('window');

// Number of levels to show ahead of max unlocked
const PREVIEW_AHEAD = 5;

export default function WorldMap({ progress, onSelectLevel }: WorldMapProps) {
  const scrollRef = useRef<ScrollView>(null);
  const maxUnlocked = progress.maxUnlockedLevel;
  const visibleLevels = maxUnlocked + PREVIEW_AHEAD;
  const currentLevel = maxUnlocked;

  // Scroll to current level on mount
  useEffect(() => {
    const timeout = setTimeout(() => {
      const y = Math.max(0, (currentLevel - 2) * 88);
      scrollRef.current?.scrollTo({ y, animated: false });
    }, 120);
    return () => clearTimeout(timeout);
  }, [currentLevel]);

  // Group levels by zone for headers
  const renderZones: React.ReactNode[] = [];
  let lastZone = 0;

  for (let level = 1; level <= visibleLevels; level++) {
    const zoneInfo = getZoneInfoForLevel(level);

    // Insert zone header when entering a new zone
    if (zoneInfo.zone !== lastZone) {
      lastZone = zoneInfo.zone;
      const zoneConfig = getZoneConfig(zoneInfo.zone);
      const newMechanic = getNewMechanic(zoneInfo.zone);
      const starsInZone = getStarsInZone(progress, zoneInfo.startLevel, zoneInfo.endLevel);
      const totalStarsInZone = (zoneInfo.endLevel - zoneInfo.startLevel + 1) * 3;
      const isZoneMastered = starsInZone === totalStarsInZone && totalStarsInZone > 0;

      renderZones.push(
        <View key={`zone-${zoneInfo.zone}`} style={styles.zoneHeaderWrapper}>
          <LinearGradient
            colors={zoneInfo.bgGradient}
            start={{ x: 0, y: 0 }}
            end={{ x: 1, y: 1 }}
            style={styles.zoneHeader}
          >
            <Text style={styles.zoneEmoji}>{zoneConfig.cardBackPattern}</Text>
            <View style={styles.zoneHeaderText}>
              <View style={styles.zoneTitleRow}>
                <Text style={styles.zoneTitle}>{zoneInfo.name}</Text>
                {isZoneMastered && (
                  <View style={styles.masteredBadge}>
                    <Text style={styles.masteredText}>👑 Mastered</Text>
                  </View>
                )}
              </View>
              <Text style={styles.zoneSubtitle}>
                Levels {zoneInfo.startLevel}–{zoneInfo.endLevel}  •  {starsInZone}/{totalStarsInZone} ★
              </Text>
              {newMechanic && (
                <Text style={styles.zoneMechanic}>
                  ✨ New Mechanic: {getMechanicDescription(newMechanic)}
                </Text>
              )}
            </View>
          </LinearGradient>
        </View>
      );
    }

    // Alternating serpentine side (0 = left, 1 = right)
    const posInZone = level - zoneInfo.startLevel;
    const sideOffset = posInZone % 2 === 0 ? 0 : 1;
    const stars = (progress.starsPerLevel[level]?.stars ?? 0) as 0 | 1 | 2 | 3;
    const unlocked = level <= maxUnlocked;

    renderZones.push(
      <LevelNode
        key={`level-${level}`}
        level={level}
        unlocked={unlocked}
        isCurrent={level === currentLevel}
        stars={stars}
        onPress={onSelectLevel}
        sideOffset={sideOffset}
      />
    );
  }

  const totalStars = getTotalStars(progress);

  return (
    <View style={styles.container}>
      {/* Wallet / Stats Top Strip */}
      <View style={styles.walletBar}>
        <View style={styles.walletItem}>
          <Text style={styles.walletIcon}>🧠</Text>
          <Text style={styles.walletTitle}>Memory Match</Text>
        </View>

        <View style={styles.walletStats}>
          <View style={styles.walletChip}>
            <Text style={styles.chipText}>🪙 {progress.totalCoinsEarned.toLocaleString()}</Text>
          </View>
          <View style={[styles.walletChip, { borderColor: '#FDE04744' }]}>
            <Text style={[styles.chipText, { color: '#FDE047' }]}>★ {totalStars}</Text>
          </View>
        </View>
      </View>

      <ScrollView
        ref={scrollRef}
        showsVerticalScrollIndicator={false}
        contentContainerStyle={styles.scrollContent}
        bounces
      >
        {/* Path & Level Nodes */}
        <View style={styles.pathContainer}>
          {renderZones}
        </View>

        {/* Footer */}
        <View style={styles.footer}>
          <Text style={styles.footerText}>
            🌟 Reach Level {visibleLevels} to unlock the next chapter!
          </Text>
        </View>
      </ScrollView>
    </View>
  );
}

function getStarsInZone(
  progress: GameProgress,
  startLevel: number,
  endLevel: number
): number {
  let total = 0;
  for (let l = startLevel; l <= endLevel; l++) {
    total += progress.starsPerLevel[l]?.stars ?? 0;
  }
  return total;
}

function getTotalStars(progress: GameProgress): number {
  return Object.values(progress.starsPerLevel || {}).reduce(
    (sum, p) => sum + (p?.stars ?? 0),
    0
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: '#070A13',
  },
  walletBar: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    paddingHorizontal: 16,
    paddingVertical: 10,
    backgroundColor: '#0F172A',
    borderBottomWidth: 1,
    borderBottomColor: 'rgba(255, 255, 255, 0.08)',
    zIndex: 10,
  },
  walletItem: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
  },
  walletIcon: {
    fontSize: 20,
  },
  walletTitle: {
    fontSize: 16,
    fontWeight: '900',
    color: '#F8FAFC',
    letterSpacing: 0.3,
  },
  walletStats: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
  },
  walletChip: {
    backgroundColor: 'rgba(255, 255, 255, 0.08)',
    borderRadius: 12,
    paddingHorizontal: 10,
    paddingVertical: 4,
    borderWidth: 1,
    borderColor: 'rgba(255, 255, 255, 0.1)',
  },
  chipText: {
    fontSize: 12,
    fontWeight: '800',
    color: '#F1F5F9',
  },
  scrollContent: {
    paddingBottom: 50,
    paddingTop: 10,
  },
  pathContainer: {
    alignItems: 'center',
    paddingHorizontal: 16,
  },
  zoneHeaderWrapper: {
    width: '100%',
    marginTop: 20,
    marginBottom: 10,
    borderRadius: 18,
    overflow: 'hidden',
    borderWidth: 1,
    borderColor: 'rgba(255, 255, 255, 0.12)',
  },
  zoneHeader: {
    flexDirection: 'row',
    alignItems: 'center',
    paddingVertical: 14,
    paddingHorizontal: 16,
    gap: 12,
  },
  zoneEmoji: {
    fontSize: 32,
  },
  zoneHeaderText: {
    flex: 1,
  },
  zoneTitleRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
  },
  zoneTitle: {
    fontSize: 16,
    fontWeight: '900',
    color: '#FFFFFF',
  },
  masteredBadge: {
    backgroundColor: '#F59E0B',
    borderRadius: 8,
    paddingHorizontal: 8,
    paddingVertical: 2,
  },
  masteredText: {
    color: '#000',
    fontSize: 9,
    fontWeight: '900',
  },
  zoneSubtitle: {
    fontSize: 11,
    color: 'rgba(255,255,255,0.7)',
    marginTop: 2,
  },
  zoneMechanic: {
    fontSize: 11,
    color: 'rgba(255,255,255,0.9)',
    marginTop: 4,
    fontStyle: 'italic',
  },
  footer: {
    alignItems: 'center',
    marginTop: 24,
    paddingHorizontal: 20,
  },
  footerText: {
    fontSize: 12,
    fontWeight: '700',
    color: '#64748B',
    textAlign: 'center',
  },
});
