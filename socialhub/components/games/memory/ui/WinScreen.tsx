/**
 * WinScreen.tsx — Next-level, rock-solid level completion screen.
 *
 * Designed with a stable layout (no shifting or jumping after match completion),
 * sparkling coin animations, dynamic star bounce, zone themes, and crisp typography.
 */

import React, { useEffect, useState } from 'react';
import {
  View,
  Text,
  TouchableOpacity,
  StyleSheet,
  Dimensions,
} from 'react-native';
import Animated, {
  useSharedValue,
  useAnimatedStyle,
  withTiming,
  withSpring,
  withDelay,
  withSequence,
  withRepeat,
} from 'react-native-reanimated';
import { LinearGradient } from 'expo-linear-gradient';
import * as Haptics from 'expo-haptics';
import ParticleBurst from './ParticleBurst';

const { width: SW, height: SH } = Dimensions.get('window');

interface WinScreenProps {
  level: number;
  zone: number;
  zoneName: string;
  moves: number;
  bestCombo: number;
  coins: number;
  xp: number;
  stars: number;
  aiFeedback: string | null;
  isZoneComplete: boolean;
  onNext: () => void;
  onReplay: () => void;
  onMenu: () => void;
  accentColor?: string;
  bgGradient?: [string, string];
}

// Animated star with bounce and glow
function AnimatedStar({ index, earned }: { index: number; earned: boolean }) {
  const scale = useSharedValue(0);

  useEffect(() => {
    if (earned) {
      scale.value = withDelay(
        index * 200,
        withSpring(1, { damping: 6, stiffness: 300 })
      );
    }
  }, [earned, index]);

  const starStyle = useAnimatedStyle(() => ({
    transform: [{ scale: scale.value }],
    opacity: earned ? 1 : 0.25,
  }));

  return (
    <View style={styles.starWrap}>
      <Animated.Text style={[styles.star, starStyle]}>★</Animated.Text>
    </View>
  );
}

export default function WinScreen({
  level,
  zone,
  zoneName,
  moves,
  bestCombo,
  coins,
  xp,
  stars,
  aiFeedback,
  isZoneComplete,
  onNext,
  onReplay,
  onMenu,
  accentColor = '#7C3AED',
  bgGradient,
}: WinScreenProps) {
  const overlayOpacity = useSharedValue(0);
  const trophyScale = useSharedValue(0);
  const [burstTrigger, setBurstTrigger] = useState(0);
  const [displayCoins, setDisplayCoins] = useState(coins);

  const resolvedGradient: [string, string, string] = bgGradient
    ? [bgGradient[0], bgGradient[1], '#090D16']
    : ['#0F172A', '#1E1B4B', '#090D16'];

  useEffect(() => {
    // Fade in smoothly without translation
    overlayOpacity.value = withTiming(1, { duration: 250 });
    trophyScale.value = withSpring(1, { damping: 7, stiffness: 220 });

    Haptics.notificationAsync(Haptics.NotificationFeedbackType.Success);
    setBurstTrigger(Date.now());
  }, []);

  const overlayStyle = useAnimatedStyle(() => ({
    opacity: overlayOpacity.value,
  }));

  const trophyStyle = useAnimatedStyle(() => ({
    transform: [{ scale: trophyScale.value }],
  }));

  return (
    <Animated.View style={[styles.overlay, overlayStyle]}>
      {/* Celebration Confetti */}
      <ParticleBurst
        trigger={burstTrigger}
        width={SW}
        height={SH * 0.7}
        count={28}
        emojis={['🎉', '⭐', '✨', '🎊', '🌟', '💫', '🏆', '🪙']}
      />

      <LinearGradient colors={resolvedGradient} style={styles.gradient}>
        <View style={styles.contentCard}>
          {/* Zone complete badge */}
          {isZoneComplete ? (
            <View style={[styles.zoneBadge, { backgroundColor: accentColor }]}>
              <Text style={styles.zoneBadgeText}>👑 Zone {zone} Mastered!</Text>
            </View>
          ) : (
            <View style={[styles.zoneBadge, { backgroundColor: 'rgba(255,255,255,0.1)' }]}>
              <Text style={styles.zoneBadgeText}>✨ {zoneName}</Text>
            </View>
          )}

          {/* Trophy & Title */}
          <Animated.Text style={[styles.trophy, trophyStyle]}>🏆</Animated.Text>
          <Text style={styles.title}>
            {level % 10 === 0 ? `Boss Level ${level} Cleared!` : `Level ${level} Complete!`}
          </Text>

          {/* Stars */}
          <View style={styles.starsRow}>
            {[1, 2, 3].map((s) => (
              <AnimatedStar key={s} index={s - 1} earned={s <= stars} />
            ))}
          </View>

          {/* Stats Bar (Fixed Height so no movement) */}
          <View style={styles.statsCard}>
            <View style={styles.statItem}>
              <Text style={styles.statVal}>{moves}</Text>
              <Text style={styles.statLbl}>Moves</Text>
            </View>
            <View style={styles.statSep} />
            <View style={styles.statItem}>
              <Text style={styles.statVal}>{bestCombo > 0 ? `${bestCombo}×` : '-'}</Text>
              <Text style={styles.statLbl}>Best Combo</Text>
            </View>
            <View style={styles.statSep} />
            <View style={styles.statItem}>
              <Text style={[styles.statVal, { color: '#FBBF24' }]}>+{displayCoins}🪙</Text>
              <Text style={styles.statLbl}>Coins</Text>
            </View>
          </View>

          {/* XP Banner */}
          <View style={[styles.xpBanner, { borderColor: accentColor + '55' }]}>
            <Text style={styles.xpText}>⚡ +{xp} XP Earned</Text>
          </View>

          {/* AI Feedback slot with reserved height to prevent jump */}
          <View style={styles.feedbackSlot}>
            {aiFeedback ? (
              <View style={styles.aiCard}>
                <Text style={styles.aiIcon}>🤖</Text>
                <Text style={styles.aiText} numberOfLines={2}>
                  {aiFeedback}
                </Text>
              </View>
            ) : (
              <View style={[styles.aiCard, { opacity: 0.6 }]}>
                <Text style={styles.aiIcon}>💡</Text>
                <Text style={styles.aiText} numberOfLines={2}>
                  {stars === 3 ? 'Flawless memory! Top tier execution!' : 'Great run! Aim for 3 stars next time!'}
                </Text>
              </View>
            )}
          </View>

          {/* Action Buttons */}
          <View style={styles.buttonsWrap}>
            <TouchableOpacity
              activeOpacity={0.85}
              style={[styles.nextBtn, { backgroundColor: accentColor }]}
              onPress={() => {
                Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Medium);
                onNext();
              }}
            >
              <Text style={styles.nextBtnText}>Level {level + 1}  ➔</Text>
            </TouchableOpacity>

            <View style={styles.secondaryRow}>
              <TouchableOpacity
                activeOpacity={0.7}
                style={styles.secondaryBtn}
                onPress={() => {
                  Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Light);
                  onReplay();
                }}
              >
                <Text style={styles.secondaryBtnText}>↺ Replay</Text>
              </TouchableOpacity>

              <TouchableOpacity
                activeOpacity={0.7}
                style={styles.secondaryBtn}
                onPress={() => {
                  Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Light);
                  onMenu();
                }}
              >
                <Text style={styles.secondaryBtnText}>🗺️ Map</Text>
              </TouchableOpacity>
            </View>
          </View>
        </View>
      </LinearGradient>
    </Animated.View>
  );
}

const styles = StyleSheet.create({
  overlay: {
    position: 'absolute',
    top: 0,
    left: 0,
    right: 0,
    bottom: 0,
    zIndex: 999,
  },
  gradient: {
    flex: 1,
    justifyContent: 'center',
    alignItems: 'center',
    paddingHorizontal: 20,
  },
  contentCard: {
    width: '100%',
    maxWidth: 380,
    backgroundColor: 'rgba(15, 23, 42, 0.88)',
    borderRadius: 24,
    padding: 24,
    alignItems: 'center',
    borderWidth: 1.5,
    borderColor: 'rgba(255, 255, 255, 0.12)',
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 10 },
    shadowOpacity: 0.5,
    shadowRadius: 20,
    elevation: 15,
  },
  zoneBadge: {
    paddingHorizontal: 14,
    paddingVertical: 5,
    borderRadius: 12,
    marginBottom: 8,
  },
  zoneBadgeText: {
    color: '#FFF',
    fontSize: 12,
    fontWeight: '800',
    letterSpacing: 0.5,
  },
  trophy: {
    fontSize: 54,
    marginVertical: 4,
  },
  title: {
    fontSize: 22,
    fontWeight: '900',
    color: '#F8FAFC',
    textAlign: 'center',
    marginBottom: 10,
  },
  starsRow: {
    flexDirection: 'row',
    gap: 12,
    marginBottom: 14,
  },
  starWrap: {
    alignItems: 'center',
    justifyContent: 'center',
  },
  star: {
    fontSize: 42,
    color: '#FDE047',
    textShadowColor: 'rgba(253, 224, 71, 0.6)',
    textShadowOffset: { width: 0, height: 0 },
    textShadowRadius: 10,
  },
  statsCard: {
    flexDirection: 'row',
    backgroundColor: 'rgba(255,255,255,0.06)',
    borderRadius: 14,
    paddingVertical: 10,
    paddingHorizontal: 16,
    width: '100%',
    justifyContent: 'space-around',
    alignItems: 'center',
    borderWidth: 1,
    borderColor: 'rgba(255,255,255,0.08)',
    marginBottom: 10,
  },
  statItem: {
    alignItems: 'center',
  },
  statVal: {
    fontSize: 17,
    fontWeight: '800',
    color: '#F1F5F9',
  },
  statLbl: {
    fontSize: 10,
    color: '#94A3B8',
    fontWeight: '600',
    marginTop: 2,
  },
  statSep: {
    width: 1,
    height: 24,
    backgroundColor: 'rgba(255,255,255,0.1)',
  },
  xpBanner: {
    backgroundColor: 'rgba(124, 58, 237, 0.18)',
    borderRadius: 10,
    paddingVertical: 6,
    paddingHorizontal: 14,
    borderWidth: 1,
    marginBottom: 12,
  },
  xpText: {
    color: '#DDD6FE',
    fontSize: 12,
    fontWeight: '700',
  },
  feedbackSlot: {
    width: '100%',
    minHeight: 46,
    justifyContent: 'center',
    marginBottom: 14,
  },
  aiCard: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
    backgroundColor: 'rgba(16, 185, 129, 0.12)',
    borderRadius: 10,
    paddingHorizontal: 12,
    paddingVertical: 8,
    borderWidth: 1,
    borderColor: '#10B98133',
    width: '100%',
  },
  aiIcon: {
    fontSize: 16,
  },
  aiText: {
    color: '#6EE7B7',
    fontSize: 12,
    fontWeight: '600',
    flex: 1,
  },
  buttonsWrap: {
    width: '100%',
    gap: 10,
  },
  nextBtn: {
    width: '100%',
    borderRadius: 14,
    paddingVertical: 14,
    alignItems: 'center',
    justifyContent: 'center',
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 4 },
    shadowOpacity: 0.3,
    shadowRadius: 6,
    elevation: 4,
  },
  nextBtnText: {
    color: '#FFFFFF',
    fontSize: 16,
    fontWeight: '900',
    letterSpacing: 0.5,
  },
  secondaryRow: {
    flexDirection: 'row',
    gap: 10,
  },
  secondaryBtn: {
    flex: 1,
    backgroundColor: 'rgba(255,255,255,0.08)',
    borderRadius: 12,
    paddingVertical: 11,
    alignItems: 'center',
    justifyContent: 'center',
    borderWidth: 1,
    borderColor: 'rgba(255,255,255,0.12)',
  },
  secondaryBtnText: {
    color: '#CBD5E1',
    fontSize: 13,
    fontWeight: '700',
  },
});
