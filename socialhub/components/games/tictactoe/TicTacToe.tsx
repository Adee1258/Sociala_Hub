/**
 * TicTacToe.tsx — Premium Cyberpunk Neon Tic Tac Toe
 *
 * Layout matches the reference screenshot exactly:
 *   [Player 1 Card] ── [3×3 Neon Board] ── [Player 2 Card]
 *   [Restart Pill]  ── [Turn Indicator]  ── [Quit Pill]
 *
 * Features:
 * - Cyan (Player 1 / X) and Magenta (Player 2 / O) neon theming throughout
 * - Neon grid lines between cells (no flat borders, actual glowing dividers)
 * - Winning-line laser stroke animation via Animated.Value
 * - Pulsing active-card scale animation
 * - Pakistani AI opponents with live chat bubbles
 * - 3 AI difficulty modes (Casual / Competitive / Grandmaster)
 * - Victory / Draw overlay modal with Play Again / Next Player actions
 */

import React, { useState, useEffect, useCallback, useMemo, useRef } from 'react';
import {
  View,
  Text,
  TouchableOpacity,
  StyleSheet,
  Dimensions,
  Image,
  Animated,
  Modal,
} from 'react-native';
import { LinearGradient } from 'expo-linear-gradient';
import { Ionicons } from '@expo/vector-icons';
import * as Haptics from 'expo-haptics';
import { useAuth } from '@/context/AuthContext';
import { useGameShell } from '../GameShell';
import ParticleBurst from '../memory/ui/ParticleBurst';
import {
  BoardState,
  PlayerMark,
  checkWin,
  isBoardFull,
  getAIMove,
  WinResult,
} from './TicTacToeEngine';
import { OpponentProfile, getRandomOpponent } from './PakistaniOpponents';
import { NeonX, NeonO } from './NeonTokens';
import { CyberBackground } from './CyberBackground';

// ─────────────────────────────────────────────────────────────────────────────
// Constants
// ─────────────────────────────────────────────────────────────────────────────
const CYAN = '#00E5FF';
const MAGENTA = '#FF00E5';
const CARD_BG = '#080D22';

interface TicTacToeProps {
  onReward: (gameName: string, coins: number, xp: number, score: number) => void;
  onClose?: () => void;
}

// ─────────────────────────────────────────────────────────────────────────────
// Component
// ─────────────────────────────────────────────────────────────────────────────
export default function TicTacToe({ onReward, onClose }: TicTacToeProps) {
  const { user } = useAuth();
  const { isPaused } = useGameShell();
  const { width: W, height: H } = Dimensions.get('window');
  const SW = W;
  const SH = H;
  const isLandscape = W > H || W >= 600;

  // Board & cell sizing
  const boardSize = useMemo(() => {
    if (isLandscape) return Math.min(H * 0.68, W * 0.44, 340);
    return Math.min(W - 40, 320);
  }, [isLandscape, W, H]);
  const cellSize = (boardSize - 24) / 3;   // 24 = total padding inside grid
  const tokenSize = Math.round(cellSize * 0.6);

  // ── Game state ──────────────────────────────────────────────────────────────
  const [board, setBoard] = useState<BoardState>(Array(9).fill(null));
  const [turn, setTurn] = useState<PlayerMark>('X');
  const [winnerResult, setWinnerResult] = useState<WinResult | null>(null);
  const [isDraw, setIsDraw] = useState(false);
  const [isAiThinking, setIsAiThinking] = useState(false);
  const [userScore, setUserScore] = useState(0);
  const [opponentScore, setOpponentScore] = useState(0);
  const [burstTrigger, setBurstTrigger] = useState(0);

  // ── Opponent & difficulty ───────────────────────────────────────────────────
  const [difficulty, setDifficulty] = useState<'casual' | 'competitive' | 'grandmaster'>('competitive');
  const [opponent, setOpponent] = useState<OpponentProfile>(() => getRandomOpponent());
  const [opponentChat, setOpponentChat] = useState('');
  const [showDiffModal, setShowDiffModal] = useState(false);

  // ── Cell entrance animations (scale in when placed) ────────────────────────
  const cellAnims = useRef(Array.from({ length: 9 }, () => new Animated.Value(0))).current;

  // ── Active-player card pulse ────────────────────────────────────────────────
  const p1Scale = useRef(new Animated.Value(1)).current;
  const p2Scale = useRef(new Animated.Value(1)).current;
  const p1PulseLoop = useRef<Animated.CompositeAnimation | null>(null);
  const p2PulseLoop = useRef<Animated.CompositeAnimation | null>(null);

  // ── Win-line laser stroke ───────────────────────────────────────────────────
  const winLineAnim = useRef(new Animated.Value(0)).current;

  // ─── Opponent start chat ──────────────────────────────────────────────────
  useEffect(() => {
    const phrases = opponent.chatPhrases.start;
    setOpponentChat(phrases[Math.floor(Math.random() * phrases.length)]);
    const t = setTimeout(() => setOpponentChat(''), 3500);
    return () => clearTimeout(t);
  }, [opponent]);

  // ─── Active-card pulse loop ───────────────────────────────────────────────
  useEffect(() => {
    p1PulseLoop.current?.stop();
    p2PulseLoop.current?.stop();

    const makePulse = (val: Animated.Value) =>
      Animated.loop(
        Animated.sequence([
          Animated.timing(val, { toValue: 1.045, duration: 520, useNativeDriver: true }),
          Animated.timing(val, { toValue: 1, duration: 520, useNativeDriver: true }),
        ])
      );

    if (!winnerResult && !isDraw) {
      if (turn === 'X') {
        p1PulseLoop.current = makePulse(p1Scale);
        p1PulseLoop.current.start();
        Animated.timing(p2Scale, { toValue: 1, duration: 180, useNativeDriver: true }).start();
      } else {
        p2PulseLoop.current = makePulse(p2Scale);
        p2PulseLoop.current.start();
        Animated.timing(p1Scale, { toValue: 1, duration: 180, useNativeDriver: true }).start();
      }
    } else {
      Animated.timing(p1Scale, { toValue: 1, duration: 180, useNativeDriver: true }).start();
      Animated.timing(p2Scale, { toValue: 1, duration: 180, useNativeDriver: true }).start();
    }
  }, [turn, winnerResult, isDraw]);

  // ─── Win-line animation trigger ───────────────────────────────────────────
  useEffect(() => {
    if (winnerResult) {
      winLineAnim.setValue(0);
      Animated.timing(winLineAnim, {
        toValue: 1,
        duration: 480,
        useNativeDriver: false,
      }).start();
    }
  }, [winnerResult]);

  // ─────────────────────────────────────────────────────────────────────────────
  // Game Logic
  // ─────────────────────────────────────────────────────────────────────────────
  const animateCell = (index: number) => {
    cellAnims[index].setValue(0);
    Animated.spring(cellAnims[index], {
      toValue: 1,
      friction: 5,
      tension: 180,
      useNativeDriver: true,
    }).start();
  };

  const handleCellPress = useCallback(
    (index: number) => {
      if (board[index] || turn !== 'X' || winnerResult || isDraw || isAiThinking || isPaused) return;

      Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Medium);
      animateCell(index);

      const nb = [...board];
      nb[index] = 'X';
      setBoard(nb);

      const win = checkWin(nb);
      if (win) {
        setWinnerResult(win);
        setUserScore(s => s + 1);
        setBurstTrigger(b => b + 1);
        Haptics.notificationAsync(Haptics.NotificationFeedbackType.Success);
        const p = opponent.chatPhrases.losing;
        setOpponentChat(p[Math.floor(Math.random() * p.length)]);
        const coins = difficulty === 'grandmaster' ? 150 : difficulty === 'competitive' ? 100 : 60;
        const xp = difficulty === 'grandmaster' ? 350 : difficulty === 'competitive' ? 250 : 150;
        onReward('Tic Tac Toe Pro', coins, xp, 100);
        return;
      }
      if (isBoardFull(nb)) {
        setIsDraw(true);
        Haptics.notificationAsync(Haptics.NotificationFeedbackType.Warning);
        const p = opponent.chatPhrases.draw;
        setOpponentChat(p[Math.floor(Math.random() * p.length)]);
        onReward('Tic Tac Toe Pro', 30, 80, 50);
        return;
      }

      setTurn('O');
      setIsAiThinking(true);
      if (Math.random() > 0.45) {
        const p = opponent.chatPhrases.thinking;
        setOpponentChat(p[Math.floor(Math.random() * p.length)]);
      }
    },
    [board, turn, winnerResult, isDraw, isAiThinking, difficulty, opponent, onReward]
  );

  // AI move
  useEffect(() => {
    if (turn !== 'O' || winnerResult || isDraw || isPaused) return;
    const delay = Math.floor(Math.random() * 500) + 650;
    const timer = setTimeout(() => {
      const aiIdx = getAIMove(board, difficulty);
      if (aiIdx === -1) return;

      Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Light);
      animateCell(aiIdx);

      const nb = [...board];
      nb[aiIdx] = 'O';
      setBoard(nb);
      setIsAiThinking(false);

      const win = checkWin(nb);
      if (win) {
        setWinnerResult(win);
        setOpponentScore(s => s + 1);
        Haptics.notificationAsync(Haptics.NotificationFeedbackType.Error);
        const p = opponent.chatPhrases.winning;
        setOpponentChat(p[Math.floor(Math.random() * p.length)]);
        return;
      }
      if (isBoardFull(nb)) {
        setIsDraw(true);
        Haptics.notificationAsync(Haptics.NotificationFeedbackType.Warning);
        const p = opponent.chatPhrases.draw;
        setOpponentChat(p[Math.floor(Math.random() * p.length)]);
        onReward('Tic Tac Toe Pro', 30, 80, 50);
        return;
      }
      setTurn('X');
    }, delay);
    return () => clearTimeout(timer);
  }, [turn, board, winnerResult, isDraw, difficulty, opponent, onReward, isPaused]);

  const handleRestart = () => {
    Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Medium);
    setBoard(Array(9).fill(null));
    setWinnerResult(null);
    setIsDraw(false);
    setIsAiThinking(false);
    setTurn('X');
    setOpponentChat('');
    cellAnims.forEach(a => a.setValue(0));
    winLineAnim.setValue(0);
  };

  const handleNextOpponent = () => {
    Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Heavy);
    setOpponent(getRandomOpponent(opponent.id));
    handleRestart();
  };

  // ─────────────────────────────────────────────────────────────────────────────
  // Win Line Overlay — draws a laser stroke across the 3 winning cells
  // ─────────────────────────────────────────────────────────────────────────────
  const renderWinLine = () => {
    if (!winnerResult) return null;

    const { direction, lineIndex } = winnerResult;
    // boardInner = boardSize - 6 (3px gradient border each side), cells fill it equally
    const innerSize = boardSize - 6;
    const slot = innerSize / 3;
    const halfSlot = slot / 2;

    type LineGeom = { x1: number; y1: number; x2: number; y2: number };

    const geom: LineGeom = (() => {
      const c = halfSlot;   // center of first cell
      const s = slot;       // step to next cell center

      switch (direction) {
        case 'row': return { x1: c, y1: c + lineIndex * s, x2: c + 2 * s, y2: c + lineIndex * s };
        case 'col': return { x1: c + lineIndex * s, y1: c, x2: c + lineIndex * s, y2: c + 2 * s };
        case 'diag-main': return { x1: c, y1: c, x2: c + 2 * s, y2: c + 2 * s };
        case 'diag-anti': return { x1: c + 2 * s, y1: c, x2: c, y2: c + 2 * s };
        default: return { x1: 0, y1: 0, x2: 0, y2: 0 };
      }
    })();

    const dx = geom.x2 - geom.x1;
    const dy = geom.y2 - geom.y1;
    const len = Math.sqrt(dx * dx + dy * dy);
    const ang = (Math.atan2(dy, dx) * 180) / Math.PI;
    const cx = (geom.x1 + geom.x2) / 2;
    const cy = (geom.y1 + geom.y2) / 2;

    const lineWidth = winLineAnim.interpolate({
      inputRange: [0, 1],
      outputRange: [0, len],
    });

    return (
      <View
        pointerEvents="box-none"
        style={[
          StyleSheet.absoluteFill,
          { alignItems: 'center', justifyContent: 'center' },
        ]}
      >
        <Animated.View
          style={{
            position: 'absolute',
            left: cx - len / 2,
            top: cy - 5,
            width: lineWidth,
            height: 10,
            borderRadius: 5,
            backgroundColor: winnerResult.winner === 'X' ? CYAN : MAGENTA,
            shadowColor: winnerResult.winner === 'X' ? CYAN : MAGENTA,
            shadowOffset: { width: 0, height: 0 },
            shadowOpacity: 1,
            shadowRadius: 14,
            transform: [
              { translateX: len / 2 },
              { rotate: `${ang}deg` },
              { translateX: -len / 2 },
            ],
          }}
        />
      </View>
    );
  };

  // ─────────────────────────────────────────────────────────────────────────────
  // Player Card
  // ─────────────────────────────────────────────────────────────────────────────
  const renderPlayerCard = (player: 1 | 2, compact: boolean) => {
    const isP1 = player === 1;
    const color = isP1 ? CYAN : MAGENTA;
    const scaleAnim = isP1 ? p1Scale : p2Scale;
    const isActive = turn === (isP1 ? 'X' : 'O') && !winnerResult && !isDraw;
    const wins = isP1 ? userScore : opponentScore;
    const name = isP1 ? (user?.name || 'You') : opponent.name;
    const avatarUri = isP1 ? user?.avatar : opponent.avatar;

    return (
      <Animated.View
        style={[
          styles.playerCard,
          compact ? styles.cardCompact : styles.cardFull,
          {
            borderColor: color,
            shadowColor: color,
            shadowOpacity: isActive ? 1 : 0.5,
            shadowRadius: isActive ? 20 : 12,
            transform: [{ scale: scaleAnim }],
          },
        ]}
      >
        {/* Avatar circle */}
        <View style={[styles.avatarRing, { borderColor: color, shadowColor: color }]}>
          {avatarUri ? (
            <Image source={{ uri: avatarUri }} style={styles.avatarImg} />
          ) : (
            <Ionicons name="person" size={compact ? 22 : 30} color="#FFFFFF" />
          )}
        </View>

        {/* Name */}
        <Text style={[styles.cardTitle, compact && styles.cardTitleCompact]} numberOfLines={1}>
          {isP1 ? 'Player 1' : 'Player 2'}
        </Text>
        <Text style={[styles.cardName, { color }]} numberOfLines={1}>
          {name}
        </Text>

        {/* Token */}
        <View style={styles.tokenBox}>
          {isP1
            ? <NeonX size={compact ? 42 : 56} />
            : <NeonO size={compact ? 42 : 56} />
          }
        </View>

        {/* Wins badge */}
        <View style={[styles.winsBadge, { borderColor: `${color}55` }]}>
          <Text style={[styles.winsText, { color }]}>{wins} Wins</Text>
        </View>

        {/* Opponent speech bubble (P2 only) */}
        {!isP1 && opponentChat !== '' && (
          <View style={styles.bubble}>
            <Text style={styles.bubbleText} numberOfLines={2}>{opponentChat}</Text>
            <View style={styles.bubbleTail} />
          </View>
        )}
      </Animated.View>
    );
  };

  // ─────────────────────────────────────────────────────────────────────────────
  // Game Board
  // ─────────────────────────────────────────────────────────────────────────────
  const renderBoard = () => (
    <View style={[styles.boardShadowWrap, { width: boardSize, height: boardSize }]}>
      {/* Outer gradient border (cyan → purple → magenta) */}
      <LinearGradient
        colors={[CYAN, '#7C3AED', MAGENTA]}
        start={{ x: 0, y: 0 }}
        end={{ x: 1, y: 1 }}
        style={[styles.boardGradientBorder, { width: boardSize, height: boardSize, borderRadius: 26 }]}
      >
        {/* Inner dark glass */}
        <View style={[styles.boardInner, { width: boardSize - 6, height: boardSize - 6 }]}>

          {/* Neon grid lines */}
          {/* Vertical lines */}
          <View style={[styles.gridLineV, { left: (boardSize - 6) / 3 - 1 }]} />
          <View style={[styles.gridLineV, { left: (boardSize - 6) / 3 * 2 - 1 }]} />
          {/* Horizontal lines */}
          <View style={[styles.gridLineH, { top: (boardSize - 6) / 3 - 1 }]} />
          <View style={[styles.gridLineH, { top: (boardSize - 6) / 3 * 2 - 1 }]} />

          {/* Cells */}
          <View style={styles.cellGrid}>
            {board.map((cell, i) => {
              const isWin = winnerResult?.line.includes(i);
              return (
                <TouchableOpacity
                  key={i}
                  activeOpacity={0.75}
                  onPress={() => handleCellPress(i)}
                  disabled={!!cell || turn !== 'X' || !!winnerResult || isDraw || isAiThinking}
                  style={[
                    styles.cell,
                    { width: cellSize, height: cellSize },
                    isWin && styles.cellWin,
                  ]}
                >
                  {cell && (
                    <Animated.View
                      style={{
                        transform: [
                          { scale: cellAnims[i] },
                        ],
                      }}
                    >
                      {cell === 'X' ? <NeonX size={tokenSize} /> : <NeonO size={tokenSize} />}
                    </Animated.View>
                  )}
                </TouchableOpacity>
              );
            })}
          </View>

          {/* Win laser line overlay */}
          {renderWinLine()}
        </View>
      </LinearGradient>
    </View>
  );

  // ─────────────────────────────────────────────────────────────────────────────
  // Bottom Controls Bar
  // ─────────────────────────────────────────────────────────────────────────────
  const renderControls = () => {
    const isTurnP1 = turn === 'X';
    return (
      <View style={styles.bottomBar}>

        {/* Restart */}
        <TouchableOpacity
          style={[styles.pill, styles.pillCyan]}
          activeOpacity={0.8}
          onPress={handleRestart}
        >
          <Ionicons name="reload" size={16} color="#FFF" style={styles.pillIcon} />
          <Text style={styles.pillText}>Restart</Text>
        </TouchableOpacity>

        {/* Turn indicator */}
        <View style={[styles.pill, styles.pillTurn, isTurnP1 ? styles.pillTurnCyan : styles.pillTurnMag]}>
          <Ionicons name="game-controller" size={17} color="#FFF" style={styles.pillIcon} />
          <Text style={styles.pillText}>Turn: </Text>
          <Text style={[styles.pillTurnValue, { color: isTurnP1 ? CYAN : MAGENTA }]}>
            {isTurnP1 ? 'Player 1 (X)' : 'Player 2 (O)'}
          </Text>
        </View>

        {/* Quit — now handled by GameShell top bar */}
        <TouchableOpacity
          style={[styles.pill, styles.pillMagenta]}
          activeOpacity={0.8}
          onPress={handleNextOpponent}
        >
          <Ionicons name="swap-horizontal" size={16} color="#FFF" style={styles.pillIcon} />
          <Text style={styles.pillText}>Next</Text>
        </TouchableOpacity>
      </View>
    );
  };

  // ─────────────────────────────────────────────────────────────────────────────
  // Render
  // ─────────────────────────────────────────────────────────────────────────────
  return (
    <View style={styles.root}>
      <CyberBackground />
      <ParticleBurst trigger={burstTrigger} count={40} width={SW} height={SH} />

      {/* ── Top badge bar ── */}
      <View style={styles.topBar}>
        <TouchableOpacity
          style={styles.diffPill}
          onPress={() => setShowDiffModal(true)}
          activeOpacity={0.8}
        >
          <Ionicons name="speedometer-outline" size={13} color={CYAN} />
          <Text style={styles.diffPillText}>{difficulty === 'casual' ? 'Casual' : difficulty === 'competitive' ? 'Competitive' : 'Grandmaster'} ▾</Text>
        </TouchableOpacity>

        <TouchableOpacity style={styles.opponentPill} onPress={handleNextOpponent} activeOpacity={0.8}>
          <Text style={styles.opponentPillText}>📍 {opponent.city} · {opponent.rank}</Text>
          <Ionicons name="swap-horizontal" size={12} color={MAGENTA} style={{ marginLeft: 4 }} />
        </TouchableOpacity>
      </View>

      {/* ── Main layout ── */}
      {isLandscape ? (
        <View style={styles.landscapeRow}>
          <View style={styles.sideCol}>{renderPlayerCard(1, false)}</View>
          <View style={styles.centerCol}>{renderBoard()}</View>
          <View style={styles.sideCol}>{renderPlayerCard(2, false)}</View>
        </View>
      ) : (
        <View style={styles.portraitCol}>
          <View style={styles.portraitCardsRow}>
            {renderPlayerCard(1, true)}
            {renderPlayerCard(2, true)}
          </View>
          <View style={styles.portraitBoardWrap}>{renderBoard()}</View>
        </View>
      )}

      {/* ── Bottom controls ── */}
      {renderControls()}

      {/* ── Victory / Defeat overlay ── */}
      {winnerResult && (
        <View style={styles.overlay}>
          <View style={[
            styles.resultCard,
            winnerResult.winner === 'X'
              ? { borderColor: CYAN, shadowColor: CYAN }
              : { borderColor: MAGENTA, shadowColor: MAGENTA },
          ]}>
            <Text style={styles.resultEmoji}>
              {winnerResult.winner === 'X' ? '👑' : '🔥'}
            </Text>
            <Text style={styles.resultTitle}>
              {winnerResult.winner === 'X' ? 'VICTORY!' : 'OPPONENT WON!'}
            </Text>
            <Text style={styles.resultSub}>
              {winnerResult.winner === 'X'
                ? `You defeated ${opponent.name}!`
                : `${opponent.name} took this round!`}
            </Text>
            <View style={styles.resultBtns}>
              <TouchableOpacity style={styles.btnPrimary} onPress={handleRestart}>
                <Text style={styles.btnPrimaryText}>Play Again</Text>
              </TouchableOpacity>
              <TouchableOpacity style={styles.btnSecondary} onPress={handleNextOpponent}>
                <Text style={styles.btnSecondaryText}>Next Player</Text>
              </TouchableOpacity>
            </View>
          </View>
        </View>
      )}

      {/* ── Draw overlay ── */}
      {isDraw && (
        <View style={styles.overlay}>
          <View style={[styles.resultCard, { borderColor: '#FACC15', shadowColor: '#FACC15' }]}>
            <Text style={styles.resultEmoji}>🤝</Text>
            <Text style={styles.resultTitle}>IT'S A DRAW!</Text>
            <Text style={styles.resultSub}>Perfectly matched battle!</Text>
            <View style={styles.resultBtns}>
              <TouchableOpacity style={styles.btnPrimary} onPress={handleRestart}>
                <Text style={styles.btnPrimaryText}>Play Again</Text>
              </TouchableOpacity>
            </View>
          </View>
        </View>
      )}

      {/* ── Difficulty modal ── */}
      <Modal visible={showDiffModal} transparent animationType="fade">
        <TouchableOpacity
          style={styles.modalBackdrop}
          activeOpacity={1}
          onPress={() => setShowDiffModal(false)}
        >
          <View style={styles.modalCard}>
            <Text style={styles.modalTitle}>Select Difficulty</Text>
            {(['casual', 'competitive', 'grandmaster'] as const).map(mode => (
              <TouchableOpacity
                key={mode}
                style={[styles.diffOption, difficulty === mode && styles.diffOptionActive]}
                onPress={() => { setDifficulty(mode); setShowDiffModal(false); handleRestart(); }}
              >
                <Text style={[styles.diffOptionText, difficulty === mode && { color: CYAN }]}>
                  {mode === 'casual' ? '🟢 Casual — Friendly Play'
                    : mode === 'competitive' ? '⚡ Ranked — Smart Heuristics'
                      : '🔥 Grandmaster — Unbeatable'}
                </Text>
              </TouchableOpacity>
            ))}
          </View>
        </TouchableOpacity>
      </Modal>
    </View>
  );
}

// ─────────────────────────────────────────────────────────────────────────────
// Styles
// ─────────────────────────────────────────────────────────────────────────────
const styles = StyleSheet.create({
  root: {
    flex: 1,
    backgroundColor: '#050714',
    alignItems: 'center',
    justifyContent: 'space-between',
    paddingVertical: 10,
    paddingHorizontal: 14,
  },

  // ── Top badge bar ──────────────────────────────────────────────────────────
  topBar: {
    width: '100%',
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    marginBottom: 4,
    zIndex: 10,
  },
  diffPill: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 5,
    backgroundColor: 'rgba(0,229,255,0.1)',
    borderWidth: 1,
    borderColor: 'rgba(0,229,255,0.3)',
    borderRadius: 20,
    paddingHorizontal: 12,
    paddingVertical: 6,
  },
  diffPillText: {
    color: CYAN,
    fontSize: 11,
    fontWeight: '800',
    letterSpacing: 0.4,
  },
  opponentPill: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: 'rgba(255,0,229,0.1)',
    borderWidth: 1,
    borderColor: 'rgba(255,0,229,0.3)',
    borderRadius: 20,
    paddingHorizontal: 12,
    paddingVertical: 6,
  },
  opponentPillText: {
    color: '#FF80F5',
    fontSize: 11,
    fontWeight: '700',
  },

  // ── Layouts ───────────────────────────────────────────────────────────────
  landscapeRow: {
    flex: 1,
    width: '100%',
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-around',
  },
  sideCol: { width: '24%', alignItems: 'center' },
  centerCol: { flex: 1, alignItems: 'center', justifyContent: 'center' },

  portraitCol: {
    flex: 1,
    width: '100%',
    alignItems: 'center',
    justifyContent: 'space-evenly',
  },
  portraitCardsRow: {
    width: '100%',
    flexDirection: 'row',
    justifyContent: 'space-between',
    gap: 10,
  },
  portraitBoardWrap: {
    alignItems: 'center',
    justifyContent: 'center',
  },

  // ── Player card ───────────────────────────────────────────────────────────
  playerCard: {
    backgroundColor: CARD_BG,
    borderRadius: 22,
    borderWidth: 2.5,
    alignItems: 'center',
    justifyContent: 'center',
    shadowOffset: { width: 0, height: 0 },
    elevation: 10,
    position: 'relative',
    overflow: 'visible',
  },
  cardFull: {
    width: '100%',
    paddingVertical: 20,
    paddingHorizontal: 14,
  },
  cardCompact: {
    flex: 1,
    paddingVertical: 12,
    paddingHorizontal: 10,
  },

  avatarRing: {
    width: 56,
    height: 56,
    borderRadius: 28,
    borderWidth: 2.5,
    alignItems: 'center',
    justifyContent: 'center',
    backgroundColor: '#10163A',
    overflow: 'hidden',
    marginBottom: 7,
    shadowOffset: { width: 0, height: 0 },
    shadowOpacity: 0.9,
    shadowRadius: 10,
    elevation: 6,
  },
  avatarImg: { width: '100%', height: '100%' },

  cardTitle: {
    color: '#FFFFFF',
    fontSize: 15,
    fontWeight: '900',
    letterSpacing: 0.4,
    textAlign: 'center',
  },
  cardTitleCompact: { fontSize: 13 },
  cardName: {
    fontSize: 11,
    fontWeight: '700',
    marginBottom: 6,
    textAlign: 'center',
  },
  tokenBox: {
    marginVertical: 5,
    alignItems: 'center',
    justifyContent: 'center',
  },
  winsBadge: {
    borderRadius: 10,
    borderWidth: 1,
    paddingHorizontal: 10,
    paddingVertical: 3,
    marginTop: 4,
    backgroundColor: 'rgba(255,255,255,0.05)',
  },
  winsText: { fontSize: 11, fontWeight: '800' },

  // Speech bubble
  bubble: {
    position: 'absolute',
    top: -42,
    backgroundColor: '#12173A',
    borderRadius: 12,
    paddingHorizontal: 10,
    paddingVertical: 6,
    borderWidth: 1,
    borderColor: MAGENTA,
    maxWidth: 150,
    shadowColor: MAGENTA,
    shadowRadius: 8,
    shadowOpacity: 0.8,
  },
  bubbleText: { color: '#FDF4FF', fontSize: 10, fontWeight: '700', textAlign: 'center' },
  bubbleTail: {
    position: 'absolute',
    bottom: -6,
    alignSelf: 'center',
    width: 0, height: 0,
    borderLeftWidth: 6, borderRightWidth: 6, borderTopWidth: 6,
    borderLeftColor: 'transparent', borderRightColor: 'transparent',
    borderTopColor: MAGENTA,
  },

  // ── Board ─────────────────────────────────────────────────────────────────
  boardShadowWrap: {
    shadowColor: CYAN,
    shadowOffset: { width: 0, height: 0 },
    shadowOpacity: 0.7,
    shadowRadius: 24,
    elevation: 14,
    alignItems: 'center',
    justifyContent: 'center',
  },
  boardGradientBorder: {
    padding: 3,
    alignItems: 'center',
    justifyContent: 'center',
  },
  boardInner: {
    backgroundColor: '#080C20',
    borderRadius: 22,
    overflow: 'hidden',
    position: 'relative',
  },

  // Neon grid lines
  gridLineV: {
    position: 'absolute',
    top: 0, bottom: 0,
    width: 2,
    backgroundColor: 'rgba(100,120,255,0.25)',
    shadowColor: '#7C5FFF',
    shadowRadius: 6,
    shadowOpacity: 0.8,
    zIndex: 2,
  },
  gridLineH: {
    position: 'absolute',
    left: 0, right: 0,
    height: 2,
    backgroundColor: 'rgba(100,120,255,0.25)',
    shadowColor: '#7C5FFF',
    shadowRadius: 6,
    shadowOpacity: 0.8,
    zIndex: 2,
  },

  // Cells
  cellGrid: {
    flex: 1,
    flexDirection: 'row',
    flexWrap: 'wrap',
  },
  cell: {
    alignItems: 'center',
    justifyContent: 'center',
    backgroundColor: 'transparent',
  },
  cellWin: {
    backgroundColor: 'rgba(250,204,21,0.12)',
  },

  // ── Bottom pill controls ──────────────────────────────────────────────────
  bottomBar: {
    width: '100%',
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
    marginTop: 8,
  },
  pill: {
    height: 46,
    borderRadius: 23,
    backgroundColor: '#0A0E28',
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    borderWidth: 2,
    paddingHorizontal: 14,
    shadowOffset: { width: 0, height: 0 },
    shadowOpacity: 0.75,
    shadowRadius: 10,
    elevation: 6,
  },
  pillIcon: { marginRight: 5 },
  pillText: { color: '#FFFFFF', fontSize: 13, fontWeight: '800', letterSpacing: 0.2 },

  pillCyan: {
    borderColor: CYAN,
    shadowColor: CYAN,
  },
  pillMagenta: {
    borderColor: MAGENTA,
    shadowColor: MAGENTA,
  },
  pillTurn: {
    flex: 1,
    shadowOpacity: 0.85,
    shadowRadius: 12,
  },
  pillTurnCyan: {
    borderColor: CYAN,
    shadowColor: CYAN,
  },
  pillTurnMag: {
    borderColor: MAGENTA,
    shadowColor: MAGENTA,
  },
  pillTurnValue: {
    fontSize: 13,
    fontWeight: '900',
  },

  // ── Overlay modals ────────────────────────────────────────────────────────
  overlay: {
    ...StyleSheet.absoluteFill,
    backgroundColor: 'rgba(0,0,0,0.80)',
    alignItems: 'center',
    justifyContent: 'center',
    padding: 24,
    zIndex: 999,
  },
  resultCard: {
    width: '100%',
    maxWidth: 310,
    backgroundColor: '#090D24',
    borderRadius: 26,
    padding: 28,
    alignItems: 'center',
    borderWidth: 2,
    shadowOffset: { width: 0, height: 0 },
    shadowOpacity: 1,
    shadowRadius: 22,
    elevation: 20,
  },
  resultEmoji: { fontSize: 50, marginBottom: 6 },
  resultTitle: { fontSize: 26, fontWeight: '900', color: '#FFFFFF', letterSpacing: 1.2 },
  resultSub: { color: '#94A3B8', fontSize: 13, textAlign: 'center', marginTop: 4, marginBottom: 18 },
  resultBtns: { flexDirection: 'row', gap: 10, width: '100%' },

  btnPrimary: {
    flex: 1, paddingVertical: 13, borderRadius: 14,
    backgroundColor: CYAN, alignItems: 'center',
  },
  btnPrimaryText: { color: '#050714', fontWeight: '900', fontSize: 14 },
  btnSecondary: {
    flex: 1, paddingVertical: 13, borderRadius: 14,
    backgroundColor: MAGENTA, alignItems: 'center',
  },
  btnSecondaryText: { color: '#FFFFFF', fontWeight: '900', fontSize: 14 },

  // ── Difficulty modal ──────────────────────────────────────────────────────
  modalBackdrop: {
    flex: 1, backgroundColor: 'rgba(0,0,0,0.78)',
    justifyContent: 'center', alignItems: 'center', padding: 24,
  },
  modalCard: {
    width: '100%', maxWidth: 320,
    backgroundColor: '#090D24',
    borderRadius: 22, padding: 22,
    borderWidth: 2, borderColor: CYAN,
    gap: 10,
  },
  modalTitle: { color: '#FFFFFF', fontSize: 17, fontWeight: '900', textAlign: 'center', marginBottom: 6 },
  diffOption: {
    paddingVertical: 13, paddingHorizontal: 14,
    borderRadius: 12, backgroundColor: '#0F1638',
    borderWidth: 1, borderColor: 'rgba(255,255,255,0.08)',
  },
  diffOptionActive: {
    borderColor: CYAN,
    backgroundColor: 'rgba(0,229,255,0.12)',
  },
  diffOptionText: { color: '#94A3B8', fontSize: 13, fontWeight: '700' },
});
