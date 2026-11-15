import React, { useState, useEffect, useCallback, useRef } from 'react';
import {
  StyleSheet, View, Text, ScrollView, SafeAreaView,
  Alert, RefreshControl, StatusBar, Animated, TouchableOpacity, Dimensions,
} from 'react-native';
import { LinearGradient } from 'expo-linear-gradient';
import { Ionicons } from '@expo/vector-icons';
import * as Haptics from 'expo-haptics';
import { useAuth } from '@/context/AuthContext';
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

const { width: SW } = Dimensions.get('window');

// Game accent colors matching each game's neon theme
const GAME_ACCENTS: Record<string, string> = {
  memoryMatch: '#7C3AED',
  ticTacToe: '#00E5FF',
  trivia: '#3B82F6',
  tapSpeed: '#F59E0B',
  simonSays: '#10B981',
};

// Live player counts (simulated for realism)
const LIVE_COUNTS: Record<string, number> = {
  memoryMatch: 847,
  ticTacToe: 1204,
  trivia: 632,
  tapSpeed: 981,
  simonSays: 445,
};

// Dark games that need the modal to hide its white header
const DARK_MODE_GAMES = ['ticTacToe', 'trivia', 'tapSpeed', 'simonSays'];

export default function GamesScreen() {
  const { user, updateUser } = useAuth();

  const [stats, setStats] = useState({
    coins: user?.coins || 0,
    xp: user?.xp || 0,
    level: user?.level || 1,
    streakCount: user?.streakCount || 0,
    todayRewardClaimed: user?.todayRewardClaimed || false,
  });

  const [leaderboard, setLeaderboard] = useState<any[]>([]);
  const [loading, setLoading] = useState(false);
  const [claiming, setClaiming] = useState(false);
  const [activeGame, setActiveGame] = useState<string | null>(null);
  const [activePeriod, setActivePeriod] = useState('alltime');
  const [restartKey, setRestartKey] = useState(0);

  // Header ambient glow animation
  const glowAnim = useRef(new Animated.Value(0)).current;

  useEffect(() => {
    Animated.loop(
      Animated.sequence([
        Animated.timing(glowAnim, { toValue: 1, duration: 3000, useNativeDriver: false }),
        Animated.timing(glowAnim, { toValue: 0, duration: 3000, useNativeDriver: false }),
      ])
    ).start();
  }, []);

  const headerGlow = glowAnim.interpolate({ inputRange: [0, 1], outputRange: ['rgba(124,58,237,0.15)', 'rgba(124,58,237,0.35)'] });

  const loadData = useCallback(async (period = 'alltime') => {
    try {
      setLoading(true);
      const [dailyRes, leadRes] = await Promise.all([
        apiService.getDailyStatus(),
        apiService.getLeaderboard(period),
      ]);
      if (dailyRes.success) {
        setStats(prev => ({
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
    }
  }, []);

  useEffect(() => { loadData(activePeriod); }, [loadData, activePeriod]);

  const handleClaimDaily = async () => {
    if (stats.todayRewardClaimed) return;
    await Haptics.notificationAsync(Haptics.NotificationFeedbackType.Success);
    setClaiming(true);
    try {
      const res = await apiService.claimDailyReward();
      if (res.success) {
        setStats(prev => ({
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
        setStats(prev => ({ ...prev, coins: res.user.coins, xp: res.user.xp, level: res.user.level }));
        updateUser(res.user);
      }
    } catch (_e) { console.error('Reward error:', _e); }
  };

  const closeGame = () => setActiveGame(null);
  const handleRestart = () => setRestartKey(k => k + 1);

  const getGameComponent = () => {
    switch (activeGame) {
      case 'memoryMatch': return <MemoryMatch key={restartKey} onReward={handleGameReward} />;
      case 'ticTacToe': return <TicTacToe key={restartKey} onReward={handleGameReward} onClose={closeGame} />;
      case 'trivia': return <TriviaQuiz key={restartKey} onReward={handleGameReward} />;
      case 'tapSpeed': return <TapSpeed key={restartKey} onReward={handleGameReward} />;
      case 'simonSays': return <SimonSays key={restartKey} onReward={handleGameReward} />;
      default: return null;
    }
  };

  const openGame = (key: string) => {
    Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Medium);
    setActiveGame(key);
  };

  return (
    <View style={styles.root}>
      <StatusBar barStyle="light-content" backgroundColor="#060A1E" />

      {/* Full-screen dark background */}
      <LinearGradient
        colors={['#060A1E', '#080C22', '#060A1E']}
        style={StyleSheet.absoluteFillObject}
      />

      {/* Ambient top glow */}
      <Animated.View style={[styles.ambientGlow, { backgroundColor: headerGlow }]} pointerEvents="none" />

      <SafeAreaView style={styles.safe}>
        <ScrollView
          contentContainerStyle={styles.scrollContent}
          refreshControl={
            <RefreshControl
              refreshing={loading}
              onRefresh={() => loadData(activePeriod)}
              tintColor="#7C3AED"
              colors={['#7C3AED']}
            />
          }
          showsVerticalScrollIndicator={false}
        >
          {/* ── Header ── */}
          <View style={styles.headerRow}>
            <View>
              <Text style={styles.title}>🎮 Mini Games</Text>
              <Text style={styles.subtitle}>Play • Earn Coins • Climb the Board</Text>
            </View>
            <View style={styles.headerRight}>
              <View style={styles.onlineBadge}>
                <View style={styles.onlineDot} />
                <Text style={styles.onlineText}>
                  {Object.values(LIVE_COUNTS).reduce((a, b) => a + b, 0).toLocaleString()} online
                </Text>
              </View>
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
            style={styles.featuredCard}
          >
            <LinearGradient
              colors={['#0A1428', '#060A1E']}
              start={{ x: 0, y: 0 }}
              end={{ x: 1, y: 1 }}
              style={StyleSheet.absoluteFillObject}
            />
            {/* Neon border glow */}
            <View style={styles.featuredBorder} />
            <View style={styles.featuredContent}>
              <View>
                <Text style={styles.featuredBadge}>🔥 FEATURED</Text>
                <Text style={styles.featuredTitle}>Tic Tac Toe Pro</Text>
                <Text style={styles.featuredDesc}>Neon PvP · AI opponents from Pakistan</Text>
                <View style={styles.featuredMeta}>
                  <Text style={styles.featuredReward}>🪙 Up to +350 Coins</Text>
                  <View style={styles.featuredLive}>
                    <View style={styles.liveDotGreen} />
                    <Text style={styles.featuredLiveText}>1,204 playing</Text>
                  </View>
                </View>
              </View>
              <View style={styles.featuredIconWrap}>
                <Text style={styles.featuredIcon}>⚔️</Text>
              </View>
            </View>
          </TouchableOpacity>

          {/* ── Game Cards ── */}
          <Text style={styles.sectionTitle}>All Games</Text>
          <View style={styles.gamesGrid}>
            {Object.entries(GAME_REWARDS).map(([key, config]) => (
              <GameCard
                key={key}
                icon={config.icon}
                iconBg={config.iconBg}
                title={config.name}
                description={config.description}
                maxReward={String(config.maxCoins)}
                accentColor={GAME_ACCENTS[key]}
                playersOnline={LIVE_COUNTS[key]}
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
      <GameModal
        visible={activeGame !== null}
        onClose={closeGame}
      >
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
  root: { flex: 1, backgroundColor: '#060A1E' },
  safe: { flex: 1 },
  ambientGlow: {
    position: 'absolute', top: -60, left: -60,
    width: SW + 120, height: 280, borderRadius: 140,
  },

  scrollContent: { padding: 16, paddingBottom: 40 },

  headerRow: {
    flexDirection: 'row', alignItems: 'flex-start',
    justifyContent: 'space-between', marginBottom: 20, paddingTop: 4,
  },
  title: { fontSize: 26, fontWeight: '900', color: '#FFFFFF' },
  subtitle: { fontSize: 12, color: '#475569', marginTop: 2, fontWeight: '600' },
  headerRight: { alignItems: 'flex-end', paddingTop: 4 },
  onlineBadge: {
    flexDirection: 'row', alignItems: 'center', gap: 5,
    backgroundColor: 'rgba(16,185,129,0.12)', borderRadius: 14,
    paddingHorizontal: 10, paddingVertical: 5,
    borderWidth: 1, borderColor: 'rgba(16,185,129,0.3)',
  },
  onlineDot: { width: 7, height: 7, borderRadius: 4, backgroundColor: '#10B981' },
  onlineText: { color: '#10B981', fontSize: 11, fontWeight: '800' },

  // Featured card
  featuredCard: {
    borderRadius: 24, overflow: 'hidden', marginBottom: 24,
    borderWidth: 1.5, borderColor: 'rgba(0,229,255,0.3)',
    shadowColor: '#00E5FF', shadowOffset: { width: 0, height: 0 },
    shadowOpacity: 0.5, shadowRadius: 20, elevation: 12,
    minHeight: 120,
  },
  featuredBorder: {
    ...StyleSheet.absoluteFillObject,
    borderRadius: 24,
    borderWidth: 1,
    borderColor: 'rgba(0,229,255,0.15)',
  },
  featuredContent: {
    flexDirection: 'row', alignItems: 'center',
    justifyContent: 'space-between', padding: 20,
  },
  featuredBadge: {
    fontSize: 10, fontWeight: '900', color: '#F59E0B',
    letterSpacing: 1.2, marginBottom: 6,
  },
  featuredTitle: { fontSize: 20, fontWeight: '900', color: '#FFFFFF', marginBottom: 4 },
  featuredDesc: { fontSize: 12, color: '#64748B', fontWeight: '500', marginBottom: 10 },
  featuredMeta: { flexDirection: 'row', alignItems: 'center', gap: 12 },
  featuredReward: { fontSize: 12, fontWeight: '800', color: '#00E5FF' },
  featuredLive: { flexDirection: 'row', alignItems: 'center', gap: 4 },
  liveDotGreen: { width: 6, height: 6, borderRadius: 3, backgroundColor: '#10B981' },
  featuredLiveText: { fontSize: 11, color: '#10B981', fontWeight: '700' },
  featuredIconWrap: {
    width: 72, height: 72, borderRadius: 22,
    backgroundColor: 'rgba(0,229,255,0.1)',
    borderWidth: 2, borderColor: 'rgba(0,229,255,0.3)',
    alignItems: 'center', justifyContent: 'center',
    shadowColor: '#00E5FF', shadowOffset: { width: 0, height: 0 },
    shadowOpacity: 0.6, shadowRadius: 12, elevation: 8,
  },
  featuredIcon: { fontSize: 36 },

  sectionTitle: { fontSize: 16, fontWeight: '900', color: '#FFFFFF', marginBottom: 12 },
  gamesGrid: { gap: 10, marginBottom: 24 },
});
