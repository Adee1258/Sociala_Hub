import React, { useState, useEffect, useCallback } from 'react';
import {
  StyleSheet,
  View,
  Text,
  ScrollView,
  SafeAreaView,
  Alert,
  RefreshControl,
  StatusBar,
  TouchableOpacity,
  Platform,
} from 'react-native';
import { LinearGradient } from 'expo-linear-gradient';
import * as Haptics from 'expo-haptics';
import { useAuth } from '@/context/AuthContext';
import { useAppTheme } from '@/context/ThemeContext';
import apiService from '@/services/api';

import GameCard from '@/components/games/GameCard';
import StatsBar from '@/components/games/StatsBar';
import DailyReward from '@/components/games/DailyReward';
import LeaderboardSection from '@/components/games/LeaderboardSection';
import GameModal from '@/components/games/GameModal';
import GameShell from '@/components/games/GameShell';
import MemoryMatch from '@/components/games/memory/MemoryMatch';
import TicTacToe from '@/components/games/TicTacToe';
import TriviaQuiz from '@/components/games/TriviaQuiz';
import TapSpeed from '@/components/games/TapSpeed';
import SimonSays from '@/components/games/SimonSays';
import { GAME_REWARDS } from '@/components/games/constants';

const HEADER_TOP_PADDING = Platform.OS === 'android' ? 32 : 8;

const GAME_ACCENTS: Record<string, string> = {
  memoryMatch: '#7C3AED',
  ticTacToe: '#0891B2',
  trivia: '#3B82F6',
  tapSpeed: '#F59E0B',
  simonSays: '#10B981',
};

export default function GamesScreen() {
  const { user, updateUser } = useAuth();
  const { colors, isDark } = useAppTheme();

  const [stats, setStats] = useState({
    coins: user?.coins || 0,
    xp: user?.xp || 0,
    level: user?.level || 1,
    streakCount: user?.streakCount || 0,
    todayRewardClaimed: user?.todayRewardClaimed || false,
  });

  const [leaderboard, setLeaderboard] = useState<any[]>([]);
  const [loading, setLoading] = useState(false);
  const [refreshing, setRefreshing] = useState(false);
  const [claiming, setClaiming] = useState(false);
  const [activeGame, setActiveGame] = useState<string | null>(null);
  const [activePeriod, setActivePeriod] = useState('alltime');
  const [restartKey, setRestartKey] = useState(0);

  const loadData = useCallback(async (period = 'alltime', isPullRefresh = false) => {
    try {
      if (isPullRefresh) {
        setRefreshing(true);
      } else {
        setLoading(true);
      }
      const [dailyRes, leadRes] = await Promise.all([
        apiService.getDailyStatus(),
        apiService.getLeaderboard(period),
      ]);
      if (dailyRes.success) {
        setStats((prev) => ({
          ...prev,
          coins: dailyRes.coins,
          xp: dailyRes.xp,
          level: dailyRes.level,
          streakCount: dailyRes.streakCount,
          todayRewardClaimed: dailyRes.todayRewardClaimed,
        }));
      }
      if (leadRes.success) setLeaderboard(leadRes.leaderboard || []);
    } catch (err) {
      console.error('Games data load error:', err);
    } finally {
      setLoading(false);
      setRefreshing(false);
    }
  }, []);

  useEffect(() => {
    loadData(activePeriod, false);
  }, [loadData, activePeriod]);

  const handleClaimDaily = async () => {
    if (stats.todayRewardClaimed) return;
    await Haptics.notificationAsync(Haptics.NotificationFeedbackType.Success);
    setClaiming(true);
    try {
      const res = await apiService.claimDailyReward();
      if (res.success) {
        setStats((prev) => ({
          ...prev,
          coins: res.user.coins,
          xp: res.user.xp,
          level: res.user.level,
          streakCount: res.user.streakCount,
          todayRewardClaimed: true,
        }));
        Alert.alert('🎉 Daily Bonus Claimed!', res.message);
        updateUser(res.user);
      }
    } catch (err: any) {
      Alert.alert('Notice', err.message || 'Already claimed today');
    } finally {
      setClaiming(false);
    }
  };

  const handleGameReward = async (gameName: string, coins: number, xp: number, score: number = 0) => {
    try {
      const res = await apiService.playGameReward(gameName, coins, xp, score);
      if (res.success) {
        if (res.rewardLimitReached) Alert.alert('Daily Limit Reached', res.message);
        setStats((prev) => ({ ...prev, coins: res.user.coins, xp: res.user.xp, level: res.user.level }));
        updateUser(res.user);
      }
    } catch (_e) {
      console.error('Reward error:', _e);
    }
  };

  const closeGame = () => setActiveGame(null);
  const handleRestart = () => setRestartKey((k) => k + 1);

  const getGameComponent = () => {
    switch (activeGame) {
      case 'memoryMatch':
        return <MemoryMatch key={restartKey} onReward={handleGameReward} />;
      case 'ticTacToe':
        return <TicTacToe key={restartKey} onReward={handleGameReward} onClose={closeGame} />;
      case 'trivia':
        return <TriviaQuiz key={restartKey} onReward={handleGameReward} />;
      case 'tapSpeed':
        return <TapSpeed key={restartKey} onReward={handleGameReward} />;
      case 'simonSays':
        return <SimonSays key={restartKey} onReward={handleGameReward} />;
      default:
        return null;
    }
  };

  const openGame = (key: string) => {
    Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Medium);
    setActiveGame(key);
  };

  return (
    <View style={[styles.root, { backgroundColor: colors.bgSecondary }]}>
      <StatusBar barStyle={colors.statusBarStyle} backgroundColor={colors.bgSecondary} />

      <SafeAreaView style={styles.safe}>
        <ScrollView
          contentContainerStyle={styles.scrollContent}
          refreshControl={
            <RefreshControl
              refreshing={refreshing}
              onRefresh={() => loadData(activePeriod, true)}
              tintColor="#7C3AED"
              colors={['#7C3AED']}
            />
          }
          showsVerticalScrollIndicator={false}
        >
          {/* ── Header ── */}
          <View style={styles.headerRow}>
            <View style={{ flex: 1 }}>
              <Text style={[styles.title, { color: colors.text }]}>🎮 Mini Games</Text>
              <Text style={[styles.subtitle, { color: colors.textMuted }]}>
                Play • Earn Coins • Climb the Board
              </Text>
            </View>
            <View
              style={[
                styles.gamesBadge,
                {
                  backgroundColor: isDark ? 'rgba(124,58,237,0.18)' : '#EDE9FE',
                  borderColor: isDark ? 'rgba(124,58,237,0.35)' : '#DDD6FE',
                },
              ]}
            >
              <Text style={styles.gamesBadgeText}>5 Games</Text>
            </View>
          </View>

          {/* ── Stats Bar ── */}
          <StatsBar
            coins={stats.coins}
            streakCount={stats.streakCount}
            level={stats.level}
            xp={stats.xp}
          />

          {/* ── Daily Reward ── */}
          <DailyReward
            claimed={stats.todayRewardClaimed}
            claiming={claiming}
            onClaim={handleClaimDaily}
          />

          {/* ── Featured Game Banner ── */}
          <TouchableOpacity
            activeOpacity={0.88}
            onPress={() => openGame('ticTacToe')}
            style={[
              styles.featuredCard,
              {
                backgroundColor: isDark ? '#0B162C' : '#0F172A',
                borderColor: isDark ? 'rgba(0,229,255,0.35)' : '#1E293B',
              },
            ]}
          >
            <LinearGradient
              colors={isDark ? ['#0F203D', '#091124'] : ['#0F172A', '#1E293B']}
              start={{ x: 0, y: 0 }}
              end={{ x: 1, y: 1 }}
              style={StyleSheet.absoluteFill}
            />
            <View style={styles.featuredContent}>
              <View style={styles.featuredTextCol}>
                <Text style={styles.featuredBadge}>🔥 FEATURED</Text>
                <Text style={styles.featuredTitle}>Tic Tac Toe Pro</Text>
                <Text style={styles.featuredDesc}>Neon PvP · AI opponents from Pakistan</Text>
                <View style={styles.featuredMeta}>
                  <Text style={styles.featuredReward}>🪙 Up to +350 Coins</Text>
                  <View style={styles.featuredPlayPill}>
                    <Text style={styles.featuredPlayText}>Play Now ▶</Text>
                  </View>
                </View>
              </View>
              <View style={styles.featuredIconWrap}>
                <Text style={styles.featuredIcon}>⚔️</Text>
              </View>
            </View>
          </TouchableOpacity>

          {/* ── Game Cards (excluding featured Tic Tac Toe to avoid duplicate) ── */}
          <Text style={[styles.sectionTitle, { color: colors.text }]}>All Games</Text>
          <View style={styles.gamesGrid}>
            {Object.entries(GAME_REWARDS)
              .filter(([key]) => key !== 'ticTacToe')
              .map(([key, config]) => (
                <GameCard
                  key={key}
                  icon={config.icon}
                  iconBg={config.iconBg}
                  title={config.name}
                  description={config.description}
                  maxReward={String(config.maxCoins)}
                  accentColor={GAME_ACCENTS[key]}
                  onPress={() => openGame(key)}
                />
              ))}
          </View>

          {/* ── Leaderboard ── */}
          <LeaderboardSection
            leaderboard={leaderboard}
            loading={loading}
            onRefresh={(period) => setActivePeriod(period)}
          />
        </ScrollView>
      </SafeAreaView>

      {/* ── Game Modal ── */}
      <GameModal visible={activeGame !== null} onClose={closeGame}>
        <GameShell
          title={activeGame ? GAME_REWARDS[activeGame as keyof typeof GAME_REWARDS]?.name ?? '' : ''}
          accentColor={activeGame ? GAME_ACCENTS[activeGame] : '#7C3AED'}
          onExit={closeGame}
          onRestart={handleRestart}
        >
          {getGameComponent()}
        </GameShell>
      </GameModal>
    </View>
  );
}

const styles = StyleSheet.create({
  root: { flex: 1 },
  safe: { flex: 1 },
  scrollContent: { padding: 16, paddingBottom: 40 },

  headerRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    marginBottom: 18,
    paddingTop: HEADER_TOP_PADDING,
  },
  title: { fontSize: 26, fontWeight: '900' },
  subtitle: { fontSize: 12, marginTop: 2, fontWeight: '600' },
  gamesBadge: {
    borderRadius: 14,
    paddingHorizontal: 12,
    paddingVertical: 6,
    borderWidth: 1,
  },
  gamesBadgeText: { color: '#7C3AED', fontSize: 12, fontWeight: '800' },

  // Featured card — solid container background prevents Android elevation/transparency box artifacts
  featuredCard: {
    borderRadius: 22,
    overflow: 'hidden',
    marginBottom: 22,
    borderWidth: 1.5,
    minHeight: 120,
    elevation: 4,
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 4 },
    shadowOpacity: 0.16,
    shadowRadius: 10,
  },
  featuredContent: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    padding: 20,
  },
  featuredTextCol: {
    flex: 1,
    marginRight: 14,
  },
  featuredBadge: {
    fontSize: 10,
    fontWeight: '900',
    color: '#F59E0B',
    letterSpacing: 1.2,
    marginBottom: 6,
  },
  featuredTitle: { fontSize: 20, fontWeight: '900', color: '#FFFFFF', marginBottom: 4 },
  featuredDesc: { fontSize: 12, color: '#94A3B8', fontWeight: '500', marginBottom: 12 },
  featuredMeta: { flexDirection: 'row', alignItems: 'center', gap: 10, flexWrap: 'wrap' },
  featuredReward: { fontSize: 12, fontWeight: '800', color: '#22D3EE' },
  featuredPlayPill: {
    backgroundColor: 'rgba(34,211,238,0.16)',
    borderRadius: 10,
    paddingHorizontal: 10,
    paddingVertical: 4,
    borderWidth: 1,
    borderColor: 'rgba(34,211,238,0.35)',
  },
  featuredPlayText: { fontSize: 11, color: '#22D3EE', fontWeight: '800' },
  featuredIconWrap: {
    width: 68,
    height: 68,
    borderRadius: 20,
    backgroundColor: 'rgba(34,211,238,0.12)',
    borderWidth: 1.5,
    borderColor: 'rgba(34,211,238,0.35)',
    alignItems: 'center',
    justifyContent: 'center',
  },
  featuredIcon: { fontSize: 34 },

  sectionTitle: { fontSize: 16, fontWeight: '900', marginBottom: 12 },
  gamesGrid: { gap: 10, marginBottom: 24 },
});
