/**
 * LoseScreen.tsx — Premium defeat/retry screen with revive option,
 * stable layout, and encouraging AI tips.
 */

import React, { useEffect } from 'react';
import { View, Text, TouchableOpacity, StyleSheet } from 'react-native';
import { LinearGradient } from 'expo-linear-gradient';
import * as Haptics from 'expo-haptics';

interface LoseScreenProps {
  level: number;
  zoneName: string;
  aiMessage: string | null;
  userCoins: number;
  onRetry: () => void;
  onContinue?: () => void;
  onMenu: () => void;
  pairsRemaining?: number;
  totalPairs?: number;
}

export default function LoseScreen({
  level,
  zoneName,
  aiMessage,
  userCoins,
  onRetry,
  onContinue,
  onMenu,
  pairsRemaining,
}: LoseScreenProps) {
  useEffect(() => {
    Haptics.notificationAsync(Haptics.NotificationFeedbackType.Error);
  }, []);

  return (
    <View style={styles.overlay}>
      <LinearGradient colors={['#1A0707', '#330808', '#0F0303']} style={styles.gradient}>
        <View style={styles.card}>
          <Text style={styles.icon}>⏰</Text>
          <Text style={styles.head}>Time's Up!</Text>
          <Text style={styles.sub}>
            Level {level} • {zoneName}
          </Text>

          {typeof pairsRemaining === 'number' && pairsRemaining > 0 && (
            <View style={styles.missedBadge}>
              <Text style={styles.missedText}>
                Almost had it! Only {pairsRemaining} pair{pairsRemaining > 1 ? 's' : ''} left!
              </Text>
            </View>
          )}

          {/* AI tip */}
          <View style={styles.tipBox}>
            <Text style={styles.tipIcon}>💡</Text>
            <Text style={styles.tipText} numberOfLines={2}>
              {aiMessage || 'Try memorizing the corners first, they are easiest to lock in!'}
            </Text>
          </View>

          {/* Continue with coins (Revive) */}
          {onContinue && userCoins >= 50 && (
            <TouchableOpacity
              activeOpacity={0.85}
              style={styles.continueBtn}
              onPress={() => {
                Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Medium);
                onContinue();
              }}
            >
              <Text style={styles.continueTxt}>💎 Revive with +15s (50 🪙)</Text>
            </TouchableOpacity>
          )}

          <TouchableOpacity
            activeOpacity={0.85}
            style={styles.retryBtn}
            onPress={() => {
              Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Medium);
              onRetry();
            }}
          >
            <Text style={styles.retryBtnTxt}>⚡ Try Again</Text>
          </TouchableOpacity>

          <TouchableOpacity
            activeOpacity={0.7}
            style={styles.menuBtn}
            onPress={() => {
              Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Light);
              onMenu();
            }}
          >
            <Text style={styles.menuTxt}>🗺️ Back to Map</Text>
          </TouchableOpacity>
        </View>
      </LinearGradient>
    </View>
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
  card: {
    width: '100%',
    maxWidth: 380,
    backgroundColor: 'rgba(20, 10, 10, 0.92)',
    borderRadius: 24,
    padding: 24,
    alignItems: 'center',
    borderWidth: 1.5,
    borderColor: 'rgba(239, 68, 68, 0.25)',
    shadowColor: '#EF4444',
    shadowOffset: { width: 0, height: 6 },
    shadowOpacity: 0.3,
    shadowRadius: 16,
    elevation: 12,
  },
  icon: {
    fontSize: 52,
    marginBottom: 4,
  },
  head: {
    fontSize: 22,
    fontWeight: '900',
    color: '#FEF2F2',
    textAlign: 'center',
  },
  sub: {
    color: '#F87171',
    fontSize: 13,
    fontWeight: '600',
    marginTop: 4,
    marginBottom: 12,
  },
  missedBadge: {
    backgroundColor: 'rgba(239, 68, 68, 0.15)',
    borderRadius: 10,
    paddingHorizontal: 12,
    paddingVertical: 5,
    borderWidth: 1,
    borderColor: 'rgba(239, 68, 68, 0.3)',
    marginBottom: 12,
  },
  missedText: {
    color: '#FCA5A5',
    fontSize: 12,
    fontWeight: '700',
  },
  tipBox: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
    backgroundColor: 'rgba(255, 255, 255, 0.06)',
    borderRadius: 12,
    paddingHorizontal: 12,
    paddingVertical: 10,
    borderWidth: 1,
    borderColor: 'rgba(255, 255, 255, 0.08)',
    width: '100%',
    marginBottom: 16,
  },
  tipIcon: {
    fontSize: 16,
  },
  tipText: {
    color: '#CBD5E1',
    fontSize: 12,
    fontWeight: '500',
    flex: 1,
    lineHeight: 16,
  },
  continueBtn: {
    width: '100%',
    backgroundColor: 'rgba(245, 158, 11, 0.18)',
    borderRadius: 14,
    paddingVertical: 12,
    alignItems: 'center',
    borderWidth: 1.5,
    borderColor: '#F59E0B',
    marginBottom: 10,
  },
  continueTxt: {
    color: '#FBBF24',
    fontSize: 14,
    fontWeight: '800',
  },
  retryBtn: {
    width: '100%',
    backgroundColor: '#DC2626',
    borderRadius: 14,
    paddingVertical: 13,
    alignItems: 'center',
    marginBottom: 10,
    shadowColor: '#DC2626',
    shadowOffset: { width: 0, height: 4 },
    shadowOpacity: 0.4,
    shadowRadius: 8,
    elevation: 4,
  },
  retryBtnTxt: {
    color: '#FFFFFF',
    fontSize: 15,
    fontWeight: '800',
  },
  menuBtn: {
    width: '100%',
    backgroundColor: 'rgba(255, 255, 255, 0.08)',
    borderRadius: 12,
    paddingVertical: 11,
    alignItems: 'center',
    borderWidth: 1,
    borderColor: 'rgba(255, 255, 255, 0.1)',
  },
  menuTxt: {
    color: '#94A3B8',
    fontSize: 13,
    fontWeight: '700',
  },
});
