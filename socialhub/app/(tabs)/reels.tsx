import React, { useState, useEffect, useRef, useCallback } from 'react';
import {
  StyleSheet,
  View,
  Text,
  TouchableOpacity,
  Dimensions,
  FlatList,
  ActivityIndicator,
  Modal,
  TextInput,
  StatusBar,
  KeyboardAvoidingView,
  Platform,
  Alert,
} from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { useFocusEffect, useRouter } from 'expo-router';
import { Image } from 'expo-image';
import { VideoView, useVideoPlayer } from 'expo-video';
import { IconSymbol } from '@/components/ui/icon-symbol';
import { Ionicons } from '@expo/vector-icons';
import { CreatePostModal } from '@/components/CreatePostModal';
import { ShareModal } from '@/components/ShareModal';
import { useAuth } from '@/context/AuthContext';
import { useAppTheme } from '@/context/ThemeContext';
import apiService from '@/services/api';
import * as Haptics from 'expo-haptics';
import { getOptimizedImageUrl, getOptimizedVideoUrl, DEFAULT_BLURHASH } from '@/utils/cdn';
import Animated, {
  useSharedValue,
  useAnimatedStyle,
  withSequence,
  withSpring,
  withTiming,
  withDelay,
} from 'react-native-reanimated';

const { width: WINDOW_WIDTH, height: WINDOW_HEIGHT } = Dimensions.get('window');

// ── Reel double-tap heart overlay ───────────────────────────────────────
function ReelDoubleTapHeart({
  reelId,
  likedByMe,
  onLike,
  onSingleTap,
  children,
}: {
  reelId: string;
  likedByMe: boolean;
  onLike: (id: string, liked: boolean) => void;
  onSingleTap: () => void;
  children: React.ReactNode;
}) {
  const lastTap = useRef(0);
  const singleTapTimer = useRef<ReturnType<typeof setTimeout> | null>(null);
  const heartScale = useSharedValue(0);
  const heartOpacity = useSharedValue(0);
  // Position of the heart (relative to the container)
  const heartX = useSharedValue(WINDOW_WIDTH / 2 - 45);
  const heartY = useSharedValue(WINDOW_HEIGHT / 2 - 45);

  const heartStyle = useAnimatedStyle(() => ({
    position: 'absolute',
    left: heartX.value,
    top: heartY.value,
    transform: [{ scale: heartScale.value }],
    opacity: heartOpacity.value,
  }));

  const handleTap = useCallback((evt: any) => {
    const now = Date.now();
    const { locationX, locationY } = evt.nativeEvent;

    if (now - lastTap.current < 350) {
      // ── Double tap ───────────────────────────────────────────────
      // Cancel the pending single-tap action
      if (singleTapTimer.current) {
        clearTimeout(singleTapTimer.current);
        singleTapTimer.current = null;
      }

      if (!likedByMe) {
        onLike(reelId, false);
      }

      // Position heart at tap location (offset by half the heart size ~45px)
      heartX.value = (locationX ?? WINDOW_WIDTH / 2) - 45;
      heartY.value = (locationY ?? WINDOW_HEIGHT / 2) - 45;

      heartScale.value = 0;
      heartOpacity.value = 1;
      heartScale.value = withSequence(
        withSpring(1.3, { damping: 6, stiffness: 180 }),
        withSpring(1.0, { damping: 10 }),
      );
      heartOpacity.value = withDelay(700, withTiming(0, { duration: 300 }));
      Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Medium);
    } else {
      // ── Single tap — wait 350ms to confirm it's not a double tap ──
      singleTapTimer.current = setTimeout(() => {
        singleTapTimer.current = null;
        onSingleTap();
      }, 350);
    }

    lastTap.current = now;
  }, [likedByMe, reelId, onLike, onSingleTap]);

  return (
    <TouchableOpacity
      activeOpacity={1}
      onPress={handleTap}
      style={StyleSheet.absoluteFill}>
      {children}
      <Animated.View
        pointerEvents="none"
        style={[heartStyle, {
          shadowColor: '#FF2D55',
          shadowOffset: { width: 0, height: 0 },
          shadowOpacity: 1,
          shadowRadius: 24,
        }]}>
        <Ionicons name="heart" size={90} color="#FF2D55" />
      </Animated.View>
    </TouchableOpacity>
  );
}

// ── Reel Video Item ──────────────────────────────────────────────────────
// isFocused controls play/pause, isScreenFocused pauses on tab switch
// isPaused allows single-tap play/pause toggle on top of focus logic
function ReelVideoItem({
  url,
  isFocused,
  isMuted,
  isScreenFocused,
  isPaused,
}: {
  url: string;
  isFocused: boolean;
  isMuted: boolean;
  isScreenFocused: boolean;
  isPaused: boolean;
}) {
  const player = useVideoPlayer({ uri: url }, (p) => {
    p.loop = true;
    p.muted = isMuted;
  });

  // Play only when focused + screen visible + user hasn't manually paused
  useEffect(() => {
    try {
      if (isFocused && isScreenFocused && !isPaused) {
        player.play();
      } else {
        player.pause();
      }
    } catch (_e) { }
  }, [isFocused, isScreenFocused, isPaused]);

  useEffect(() => {
    try {
      player.muted = isMuted;
    } catch (_e) { }
  }, [isMuted]);

  return (
    <VideoView
      player={player}
      style={styles.videoPlayer}
      contentFit="cover"
      nativeControls={false}
    />
  );
}

// ── Comment Item ─────────────────────────────────────────────────────────
function ReelCommentItem({
  item,
  currentUserId,
  onLike,
  onReply,
  onUserPress,
  isReply,
}: {
  item: any;
  currentUserId?: string;
  onLike: (commentId: string, liked: boolean) => void;
  onReply: (username: string, commentId: string) => void;
  onUserPress: (id?: string, username?: string) => void;
  isReply?: boolean;
}) {
  const { colors } = useAppTheme();
  const avatarUri = getOptimizedImageUrl(
    item.user?.profilePicture ||
    `https://ui-avatars.com/api/?name=${encodeURIComponent(
      item.user?.firstName || 'U',
    )}&background=EDE9FE&color=7C3AED`,
    { avatar: true, width: 100 },
  );

  return (
    <View style={[styles.commentItem, isReply && styles.reelReplyItem]}>
      {/* Avatar */}
      <TouchableOpacity
        onPress={() => onUserPress(item.user?.id, item.user?.username)}
        activeOpacity={0.8}>
        <Image
          source={{ uri: avatarUri }}
          style={[styles.commentAvatar, isReply && { width: 28, height: 28, borderRadius: 14 }]}
          contentFit="cover"
          cachePolicy="memory-disk"
          placeholder={{ blurhash: DEFAULT_BLURHASH }}
          transition={100}
        />
      </TouchableOpacity>

      {/* Body */}
      <View style={styles.commentBody}>
        <TouchableOpacity
          onPress={() => onUserPress(item.user?.id, item.user?.username)}
          activeOpacity={0.7}>
          <Text style={[styles.commentUser, { color: colors.text }]}>
            {item.user?.firstName || ''}{item.user?.lastName ? ` ${item.user.lastName}` : ''}
            <Text style={styles.commentUsername}> @{item.user?.username || 'user'}</Text>
          </Text>
        </TouchableOpacity>
        <Text style={[styles.commentText, { color: colors.textSecondary }]}>{item.text}</Text>

        {/* Actions row — time + reply only */}
        <View style={styles.commentActions}>
          <Text style={styles.commentTime}>
            {timeAgo(item.createdAt)}
          </Text>
          {/* Reply button — not shown on replies */}
          {!isReply && (
            <TouchableOpacity
              style={styles.commentActionBtn}
              onPress={() => onReply(item.user?.username || '', item.id)}
              activeOpacity={0.7}>
              <Text style={styles.commentActionText}>Reply</Text>
            </TouchableOpacity>
          )}
        </View>
      </View>

      {/* Like button — far right, TikTok style */}
      <TouchableOpacity
        style={styles.commentLikeBtn}
        onPress={() => onLike(item.id, !!item.likedByMe)}
        activeOpacity={0.7}>
        <Ionicons
          name={item.likedByMe ? 'heart' : 'heart-outline'}
          size={18}
          color={item.likedByMe ? '#EF4444' : '#94A3B8'}
        />
        {(item.likesCount ?? 0) > 0 && (
          <Text style={[styles.commentLikeCount, item.likedByMe && { color: '#EF4444' }]}>
            {item.likesCount}
          </Text>
        )}
      </TouchableOpacity>
    </View>
  );
}

// ── Time helper ──────────────────────────────────────────────────────────
function timeAgo(dateString: string): string {
  if (!dateString) return '';
  const seconds = Math.floor((Date.now() - new Date(dateString).getTime()) / 1000);
  if (seconds < 60) return 'Just now';
  const m = Math.floor(seconds / 60);
  if (m < 60) return `${m}m`;
  const h = Math.floor(m / 60);
  if (h < 24) return `${h}h`;
  const d = Math.floor(h / 24);
  if (d < 7) return `${d}d`;
  return `${Math.floor(d / 7)}w`;
}

// ── Main Screen ──────────────────────────────────────────────────────────
export default function ReelsScreen() {
  const router = useRouter();
  const insets = useSafeAreaInsets();
  const topInset = Math.max(
    insets.top,
    Platform.OS === 'android' ? (StatusBar.currentHeight || 24) : 0,
  );
  const { user: currentUser } = useAuth();
  const { colors } = useAppTheme();

  const [reels, setReels] = useState<any[]>([]);
  const [currentIndex, setCurrentIndex] = useState(0);
  const [loading, setLoading] = useState(true);
  const [isMuted, setIsMuted] = useState(false);
  const [showCreateReel, setShowCreateReel] = useState(false);
  const [shareItem, setShareItem] = useState<any>(null);
  // Single-tap play/pause toggle — resets when scrolling to a new reel
  const [isPaused, setIsPaused] = useState(false);
  const prevIndexRef = useRef(0);

  // Fix: track whether THIS tab/screen is actually focused
  const [isScreenFocused, setIsScreenFocused] = useState(true);

  // Comment sheet state
  const [showComments, setShowComments] = useState(false);
  const [selectedReel, setSelectedReel] = useState<any>(null);
  const [commentText, setCommentText] = useState('');
  const [commentsList, setCommentsList] = useState<any[]>([]);
  const [postingComment, setPostingComment] = useState(false);
  const commentsListRef = useRef<FlatList>(null);
  // Reply expand/collapse for reel comments
  const [expandedReelReplies, setExpandedReelReplies] = useState<Set<string>>(new Set());
  // Track which comment we're replying to in reels
  const [reelReplyTo, setReelReplyTo] = useState<{ commentId: string; username: string } | null>(null);
  const reelCommentInputRef = useRef<TextInput>(null);

  // Fix: pause all videos when tab loses focus, resume when back
  useFocusEffect(
    useCallback(() => {
      setIsScreenFocused(true);
      return () => {
        setIsScreenFocused(false);
      };
    }, []),
  );

  const fetchReels = useCallback(async () => {
    try {
      setLoading(true);
      const res = await apiService.getReels(1, 20);
      if (res.success && res.reels) {
        setReels(res.reels);
      }
    } catch (err) {
      console.error('Fetch reels error:', err);
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    fetchReels();
  }, [fetchReels]);

  // ── Follow / Unfollow ────────────────────────────────────────────────
  const handleToggleFollow = useCallback(
    async (userId: string, isCurrentlyFollowing: boolean) => {
      if (!userId || userId.startsWith('system-')) return;
      await Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Light);

      setReels((prev) =>
        prev.map((r) =>
          r.user?.id === userId ? { ...r, isFollowing: !isCurrentlyFollowing } : r,
        ),
      );

      try {
        if (isCurrentlyFollowing) {
          await apiService.unfollowUser(userId);
        } else {
          await apiService.followUser(userId);
        }
      } catch (_e) {
        // Revert on failure
        setReels((prev) =>
          prev.map((r) =>
            r.user?.id === userId ? { ...r, isFollowing: isCurrentlyFollowing } : r,
          ),
        );
        Alert.alert('Error', 'Could not update follow. Please try again.');
      }
    },
    [],
  );

  // ── Like reel ────────────────────────────────────────────────────────
  const handleLike = useCallback(async (reelId: string, likedByMe: boolean) => {
    await Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Medium);
    setReels((prev) =>
      prev.map((r) =>
        r.id === reelId
          ? {
            ...r,
            likedByMe: !likedByMe,
            likesCount: likedByMe ? r.likesCount - 1 : r.likesCount + 1,
          }
          : r,
      ),
    );
    try {
      if (likedByMe) {
        await apiService.unlikePost(reelId);
      } else {
        await apiService.likePost(reelId);
      }
    } catch (_e) {
      setReels((prev) =>
        prev.map((r) => (r.id === reelId ? { ...r, likedByMe, likesCount: r.likesCount + (likedByMe ? 1 : -1) } : r)),
      );
    }
  }, []);

  // ── Share ────────────────────────────────────────────────────────────
  const handleShare = useCallback((item: any) => {
    Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Light);
    setShareItem(item);
  }, []);

  // ── Open comments ────────────────────────────────────────────────────
  const handleOpenComments = useCallback(async (reel: any) => {
    setSelectedReel(reel);
    // Restore cached comments if already fetched for this reel
    setCommentsList(reel._cachedComments || reel.comments || []);
    setShowComments(true);
    try {
      const res = await apiService.getComments(reel.id);
      if (res?.comments) {
        setCommentsList(res.comments);
        // Cache fetched comments on the reel so reopening shows them instantly
        setReels((prev) =>
          prev.map((r) => (r.id === reel.id ? { ...r, _cachedComments: res.comments } : r))
        );
      }
    } catch (_e) { }
  }, []);

  // ── Like a comment ───────────────────────────────────────────────────
  const handleCommentLike = useCallback((commentId: string, liked: boolean) => {
    setCommentsList((prev) =>
      prev.map((c) =>
        c.id === commentId
          ? {
            ...c,
            likedByMe: !liked,
            likesCount: (c.likesCount || 0) + (liked ? -1 : 1),
          }
          : c,
      ),
    );
    // Fire-and-forget — no API for comment likes yet, optimistic only
    Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Light);
  }, []);

  // ── Post comment ─────────────────────────────────────────────────────
  const handleAddComment = useCallback(async () => {
    const text = commentText.trim();
    if (!text || !selectedReel || postingComment) return;

    const targetReplyTo = reelReplyTo;
    setPostingComment(true);
    const tempId = `temp-${Date.now()}`;
    const optimistic = {
      id: tempId,
      text,
      createdAt: new Date().toISOString(),
      likedByMe: false,
      likesCount: 0,
      isReply: !!targetReplyTo,
      parentCommentId: targetReplyTo?.commentId ?? null,
      user: {
        id: currentUser?.id || 'me',
        firstName: currentUser?.firstName || 'You',
        lastName: currentUser?.lastName || '',
        username: currentUser?.username || 'me',
        profilePicture: currentUser?.profilePicture || '',
      },
    };

    setCommentsList((prev) => {
      if (targetReplyTo?.commentId) {
        const idx = prev.findIndex((c) => c.id === targetReplyTo.commentId);
        if (idx !== -1) {
          const next = [...prev];
          next.splice(idx + 1, 0, optimistic);
          return next;
        }
      }
      return [...prev, optimistic];
    });
    // Auto-expand the parent's replies
    if (targetReplyTo?.commentId) {
      setExpandedReelReplies((prev) => new Set(prev).add(targetReplyTo.commentId));
    }
    setSelectedReel((prev: any) =>
      prev ? { ...prev, commentsCount: (prev.commentsCount || 0) + 1 } : prev,
    );
    setReels((prev) =>
      prev.map((r) => {
        if (r.id !== selectedReel.id) return r;
        const baseComments = r._cachedComments || r.comments || [];
        return {
          ...r,
          commentsCount: (r.commentsCount || 0) + 1,
          _cachedComments: [...baseComments, optimistic],
        };
      }),
    );
    setCommentText('');
    setReelReplyTo(null);
    Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Light);

    // Scroll to bottom
    setTimeout(() => commentsListRef.current?.scrollToEnd({ animated: true }), 60);

    try {
      const res = await apiService.addComment(selectedReel.id, text, targetReplyTo?.commentId ?? null);
      if (res?.comment) {
        const resolvedParentId = res.comment.parentCommentId ?? targetReplyTo?.commentId ?? null;
        const realComment = {
          ...res.comment,
          likedByMe: false,
          likesCount: 0,
          parentCommentId: resolvedParentId,
          isReply: Boolean(resolvedParentId),
        };
        setCommentsList((prev) =>
          prev.map((c) => (c.id === tempId ? realComment : c)),
        );
        setReels((prev) =>
          prev.map((r) =>
            r.id === selectedReel.id
              ? {
                  ...r,
                  _cachedComments: r._cachedComments
                    ? r._cachedComments.map((c: any) => (c.id === tempId ? realComment : c))
                    : undefined,
                }
              : r,
          ),
        );
      }
    } catch (_e) {
      setCommentsList((prev) => prev.filter((c) => c.id !== tempId));
      setSelectedReel((prev: any) =>
        prev ? { ...prev, commentsCount: Math.max(0, (prev.commentsCount || 1) - 1) } : prev,
      );
      setReels((prev) =>
        prev.map((r) =>
          r.id === selectedReel.id
            ? {
                ...r,
                commentsCount: Math.max(0, (r.commentsCount || 1) - 1),
                _cachedComments: r._cachedComments
                  ? r._cachedComments.filter((c: any) => c.id !== tempId)
                  : undefined,
              }
            : r,
        ),
      );
      setCommentText(text);
      Alert.alert('Error', 'Could not post comment. Please try again.');
    } finally {
      setPostingComment(false);
    }
  }, [commentText, selectedReel, postingComment, currentUser, reelReplyTo]);

  const onViewableItemsChanged = useRef(({ viewableItems }: any) => {
    if (viewableItems.length > 0) {
      const newIndex = viewableItems[0].index ?? 0;
      if (newIndex !== prevIndexRef.current) {
        prevIndexRef.current = newIndex;
        setIsPaused(false); // auto-resume when swiping to a new reel
      }
      setCurrentIndex(newIndex);
    }
  }).current;

  const viewabilityConfig = useRef({ itemVisiblePercentThreshold: 70 }).current;

  // ── Toggle reply visibility in reel comments ──────────────────────
  const toggleReelReplies = useCallback((commentId: string) => {
    setExpandedReelReplies((prev) => {
      const next = new Set(prev);
      if (next.has(commentId)) {
        next.delete(commentId);
      } else {
        next.add(commentId);
      }
      return next;
    });
    Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Light);
  }, []);

  // ── Handle reply tap in reel comments ─────────────────────────────
  const handleReelReplyTap = useCallback((username: string, commentId: string) => {
    setReelReplyTo({ commentId, username });
    setCommentText(`@${username} `);
    setTimeout(() => reelCommentInputRef.current?.focus(), 100);
    Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Light);
  }, []);

  // ── Build grouped display list for reel comments ───────────────────
  const displayReelComments = React.useMemo(() => {
    const topLevelIds = new Set<string>();
    const topLevel: any[] = [];
    const repliesMap = new Map<string, any[]>();
    const orphanReplies: any[] = [];

    commentsList.forEach((c) => {
      const pid = c.parentCommentId;
      if (!pid && !c.isReply) {
        topLevel.push(c);
        topLevelIds.add(c.id);
      }
    });

    commentsList.forEach((c) => {
      const pid = c.parentCommentId;
      if (pid) {
        if (topLevelIds.has(pid)) {
          if (!repliesMap.has(pid)) repliesMap.set(pid, []);
          repliesMap.get(pid)!.push({ ...c, isReply: true });
        } else {
          orphanReplies.push(c);
        }
      } else if (c.isReply) {
        orphanReplies.push(c);
      }
    });

    const result: any[] = [];
    topLevel.forEach((c) => {
      result.push(c);
      const replies = repliesMap.get(c.id) || [];
      if (replies.length > 0) {
        if (expandedReelReplies.has(c.id)) {
          replies.forEach((r) => result.push(r));
        }
        result.push({ __replyToggle: true, parentId: c.id, count: replies.length, id: `__toggle__${c.id}` });
      }
    });
    orphanReplies.forEach((r) => result.push(r));
    return result;
  }, [commentsList, expandedReelReplies]);

  // ── Render single reel ───────────────────────────────────────────────
  const renderReelItem = ({ item, index }: { item: any; index: number }) => {
    const isFocused = index === currentIndex;
    const rawVideoUrl =
      item.media?.length > 0
        ? item.media[0].url
        : 'https://commondatastorage.googleapis.com/gtv-videos-bucket/sample/ForBiggerBlazes.mp4';
    const videoUrl = getOptimizedVideoUrl(rawVideoUrl, { width: 720 });

    const authorAvatar = getOptimizedImageUrl(
      item.user?.profilePicture ||
      `https://ui-avatars.com/api/?name=${encodeURIComponent(
        item.user?.firstName || 'User',
      )}&background=EDE9FE&color=7C3AED`,
      { avatar: true, width: 120 },
    );

    // Fix: hide follow button on own posts
    const isOwnPost =
      currentUser?.id && (item.userId === currentUser.id || item.user?.id === currentUser.id);

    return (
      <View style={styles.reelContainer}>
        <ReelDoubleTapHeart
          reelId={item.id}
          likedByMe={!!item.likedByMe}
          onLike={handleLike}
          onSingleTap={() => setIsPaused((p) => !p)}>
          <ReelVideoItem
            url={videoUrl}
            isFocused={isFocused}
            isMuted={isMuted}
            isScreenFocused={isScreenFocused}
            isPaused={isPaused}
          />
        </ReelDoubleTapHeart>

        {/* Play/Pause indicator overlay — visible when paused by single tap */}
        {isPaused && isFocused && (
          <View style={styles.pauseOverlay} pointerEvents="none">
            <View style={styles.pauseIconCircle}>
              <View style={styles.pauseBars}>
                <View style={styles.pauseBar} />
                <View style={styles.pauseBar} />
              </View>
            </View>
          </View>
        )}

        <View
          style={[
            styles.overlayContainer,
            { paddingTop: topInset + (Platform.OS === 'ios' ? 10 : 16) },
          ]}>
          {/* Top row */}
          <View style={styles.topRow}>
            <Text style={styles.reelsTitle}>Reels</Text>
            <View style={styles.topActions}>
              <TouchableOpacity
                style={styles.createReelBtn}
                onPress={async () => {
                  await Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Light);
                  setShowCreateReel(true);
                }}>
                <IconSymbol size={22} name="plus.circle.fill" color="#FFFFFF" />
              </TouchableOpacity>
              <TouchableOpacity
                style={styles.muteBtn}
                onPress={() => setIsMuted((m) => !m)}>
                <IconSymbol
                  size={22}
                  name={isMuted ? 'speaker.slash.fill' : 'speaker.wave.2.fill'}
                  color="#FFFFFF"
                />
              </TouchableOpacity>
            </View>
          </View>

          {/* Bottom left info */}
          <View style={styles.bottomInfo}>
            <View style={styles.authorRow}>
              <TouchableOpacity
                style={{ flexDirection: 'row', alignItems: 'center', gap: 8 }}
                onPress={() => {
                  const targetId = item.userId || item.user?.id || item.user?.username;
                  if (targetId) router.push(`/user/${targetId}` as any);
                }}
                activeOpacity={0.7}>
                <Image
                  source={{ uri: authorAvatar }}
                  style={styles.authorAvatar}
                  cachePolicy="memory-disk"
                  contentFit="cover"
                  placeholder={{ blurhash: DEFAULT_BLURHASH }}
                  transition={150}
                />
                <Text style={styles.authorName}>@{item.user?.username || 'creator'}</Text>
              </TouchableOpacity>

              {/* Fix: show Follow button only on other people's posts */}
              {!isOwnPost && (
                <TouchableOpacity
                  style={[
                    styles.followBadge,
                    item.isFollowing && styles.followingBadge,
                  ]}
                  onPress={() => handleToggleFollow(item.user?.id, !!item.isFollowing)}>
                  <Text
                    style={[
                      styles.followBadgeText,
                      item.isFollowing && styles.followingBadgeText,
                    ]}>
                    {item.isFollowing ? 'Following' : 'Follow'}
                  </Text>
                </TouchableOpacity>
              )}
            </View>

            {item.content ? (
              <Text style={styles.reelCaption} numberOfLines={2}>
                {item.content}
              </Text>
            ) : null}
          </View>

          {/* Right sidebar */}
          <View style={styles.rightSidebar}>
            <TouchableOpacity
              style={styles.actionItem}
              onPress={() => handleLike(item.id, !!item.likedByMe)}>
              <IconSymbol
                size={32}
                name={item.likedByMe ? 'heart.fill' : 'heart'}
                color={item.likedByMe ? '#EF4444' : '#FFFFFF'}
              />
              <Text style={styles.actionText}>{item.likesCount || 0}</Text>
            </TouchableOpacity>

            <TouchableOpacity
              style={styles.actionItem}
              onPress={() => handleOpenComments(item)}>
              <IconSymbol size={30} name="bubble.right.fill" color="#FFFFFF" />
              <Text style={styles.actionText}>{item.commentsCount || 0}</Text>
            </TouchableOpacity>

            <TouchableOpacity
              style={styles.actionItem}
              onPress={() => handleShare(item)}>
              <IconSymbol size={30} name="paperplane.fill" color="#FFFFFF" />
              <Text style={styles.actionText}>Share</Text>
            </TouchableOpacity>
          </View>
        </View>
      </View>
    );
  };

  return (
    <View style={styles.container}>
      <StatusBar barStyle="light-content" />

      {loading ? (
        <View style={styles.centerLoading}>
          <ActivityIndicator size="large" color="#7C3AED" />
          <Text style={styles.loadingText}>Loading Reels...</Text>
        </View>
      ) : (
        <FlatList
          data={reels}
          renderItem={renderReelItem}
          keyExtractor={(item) => item.id}
          pagingEnabled
          showsVerticalScrollIndicator={false}
          snapToInterval={WINDOW_HEIGHT}
          snapToAlignment="start"
          decelerationRate="fast"
          onViewableItemsChanged={onViewableItemsChanged}
          viewabilityConfig={viewabilityConfig}
        />
      )}

      {/* ── Comments Sheet ─────────────────────────────────────────── */}
      <Modal visible={showComments} animationType="slide" transparent>
        <KeyboardAvoidingView
          behavior={Platform.OS === 'ios' ? 'padding' : 'height'}
          style={{ flex: 1 }}>
          <View style={styles.modalOverlay}>
            <TouchableOpacity style={{ flex: 1 }} onPress={() => setShowComments(false)} />
            <View style={[styles.modalSheet, { backgroundColor: colors.card }]}>
              {/* Handle */}
              <View style={[styles.modalHandle, { backgroundColor: colors.border }]} />

              {/* Header */}
              <View style={[styles.modalHeader, { borderBottomColor: colors.borderSubtle }]}>
                <Text style={[styles.modalTitle, { color: colors.text }]}>
                  Comments{selectedReel?.commentsCount > 0 ? ` (${selectedReel.commentsCount})` : ''}
                </Text>
                <TouchableOpacity
                  onPress={() => setShowComments(false)}
                  hitSlop={12}>
                  <Ionicons name="close" size={24} color={colors.textSecondary} />
                </TouchableOpacity>
              </View>

              {/* Comments list */}
              <FlatList
                ref={commentsListRef}
                data={displayReelComments}
                keyExtractor={(c) => c.id}
                style={{ flex: 1 }}
                keyboardShouldPersistTaps="handled"
                contentContainerStyle={{ paddingVertical: 8, paddingHorizontal: 16 }}
                ItemSeparatorComponent={() => <View style={{ height: 4 }} />}
                ListEmptyComponent={
                  <View style={styles.emptyComments}>
                    <Ionicons name="chatbubble-outline" size={36} color="#CBD5E1" />
                    <Text style={styles.emptyCommentsText}>No comments yet. Be the first!</Text>
                  </View>
                }
                renderItem={({ item }) => {
                  // Reply toggle row
                  if (item.__replyToggle) {
                    const isExpanded = expandedReelReplies.has(item.parentId);
                    return (
                      <TouchableOpacity
                        style={styles.replyToggleRow}
                        onPress={() => toggleReelReplies(item.parentId)}
                        activeOpacity={0.7}>
                        <View style={styles.replyToggleLine} />
                        <Text style={styles.replyToggleText}>
                          {isExpanded ? 'Hide replies' : `View ${item.count} ${item.count === 1 ? 'reply' : 'replies'}`}
                        </Text>
                        <Ionicons
                          name={isExpanded ? 'chevron-up' : 'chevron-down'}
                          size={13}
                          color="#7C3AED"
                        />
                      </TouchableOpacity>
                    );
                  }
                  return (
                    <ReelCommentItem
                      item={item}
                      currentUserId={currentUser?.id}
                      onLike={handleCommentLike}
                      onReply={(username) => handleReelReplyTap(username, item.id)}
                      isReply={!!(item.isReply || item.parentCommentId)}
                      onUserPress={(id, username) => {
                        setShowComments(false);
                        const target = id || username;
                        if (target) router.push(`/user/${target}` as any);
                      }}
                    />
                  );
                }}
              />

              {/* Reply banner */}
              {reelReplyTo && (
                <View style={[styles.replyBannerRow, { backgroundColor: colors.cardMuted, borderTopColor: colors.border }]}>
                  <Text style={[styles.replyBannerText, { color: colors.textSecondary }]}>
                    Replying to{' '}
                    <Text style={{ color: '#7C3AED', fontWeight: '700' }}>@{reelReplyTo.username}</Text>
                  </Text>
                  <TouchableOpacity
                    onPress={() => { setReelReplyTo(null); setCommentText(''); }}
                    hitSlop={8}>
                    <Ionicons name="close" size={16} color={colors.textSecondary} />
                  </TouchableOpacity>
                </View>
              )}

              {/* Input row */}
              <View style={[styles.commentInputRow, { borderTopColor: colors.borderSubtle }]}>
                <Image
                  source={{
                    uri: getOptimizedImageUrl(
                      currentUser?.profilePicture ||
                      `https://ui-avatars.com/api/?name=${encodeURIComponent(
                        currentUser?.firstName || 'Me',
                      )}&background=EDE9FE&color=7C3AED`,
                      { avatar: true, width: 80 },
                    ),
                  }}
                  style={styles.inputAvatar}
                  contentFit="cover"
                  cachePolicy="memory-disk"
                  placeholder={{ blurhash: DEFAULT_BLURHASH }}
                />
                <TextInput
                  ref={reelCommentInputRef}
                  style={[styles.commentInput, { backgroundColor: colors.inputBg, color: colors.text }]}
                  placeholder={reelReplyTo ? `Reply to @${reelReplyTo.username}...` : 'Add a comment...'}
                  placeholderTextColor={colors.textMuted}
                  value={commentText}
                  onChangeText={setCommentText}
                  returnKeyType="send"
                  onSubmitEditing={handleAddComment}
                  editable={!postingComment}
                />
                <TouchableOpacity
                  style={[styles.sendBtn, (!commentText.trim() || postingComment) && styles.sendBtnDisabled]}
                  onPress={handleAddComment}
                  disabled={!commentText.trim() || postingComment}
                  activeOpacity={0.7}>
                  {postingComment ? (
                    <ActivityIndicator size="small" color="#7C3AED" />
                  ) : (
                    <Ionicons name="send" size={20} color="#7C3AED" />
                  )}
                </TouchableOpacity>
              </View>
            </View>
          </View>
        </KeyboardAvoidingView>
      </Modal>

      {/* Create Reel */}
      <CreatePostModal
        visible={showCreateReel}
        onClose={() => setShowCreateReel(false)}
        onPosted={() => {
          setShowCreateReel(false);
          fetchReels();
        }}
        defaultIsReel={true}
      />

      {/* Share Sheet */}
      <ShareModal
        visible={!!shareItem}
        post={shareItem}
        onClose={() => setShareItem(null)}
      />
    </View>
  );
}

// ── Styles ───────────────────────────────────────────────────────────────
const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: '#000000',
  },
  centerLoading: {
    flex: 1,
    justifyContent: 'center',
    alignItems: 'center',
    backgroundColor: '#0F172A',
  },
  loadingText: {
    marginTop: 12,
    color: '#94A3B8',
    fontSize: 14,
  },
  reelContainer: {
    width: WINDOW_WIDTH,
    height: WINDOW_HEIGHT,
    position: 'relative',
  },
  videoPlayer: {
    width: WINDOW_WIDTH,
    height: WINDOW_HEIGHT,
  },
  overlayContainer: {
    ...StyleSheet.absoluteFill,
    justifyContent: 'space-between',
    paddingHorizontal: 16,
    paddingBottom: 90,
  },
  topRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
  },
  reelsTitle: {
    color: '#FFFFFF',
    fontSize: 20,
    fontWeight: '800',
    letterSpacing: 0.5,
    textShadowColor: 'rgba(0,0,0,0.5)',
    textShadowOffset: { width: 0, height: 1 },
    textShadowRadius: 4,
  },
  topActions: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 12,
  },
  createReelBtn: {
    backgroundColor: 'rgba(124,58,237,0.85)',
    padding: 8,
    borderRadius: 20,
  },
  muteBtn: {
    backgroundColor: 'rgba(0,0,0,0.5)',
    padding: 8,
    borderRadius: 20,
  },
  bottomInfo: {
    maxWidth: '78%',
  },
  authorRow: {
    flexDirection: 'row',
    alignItems: 'center',
    marginBottom: 8,
    flexWrap: 'wrap',
    gap: 8,
  },
  authorAvatar: {
    width: 38,
    height: 38,
    borderRadius: 19,
    borderWidth: 2,
    borderColor: '#7C3AED',
  },
  authorName: {
    color: '#FFFFFF',
    fontWeight: '700',
    fontSize: 15,
  },
  followBadge: {
    backgroundColor: '#7C3AED',
    paddingHorizontal: 10,
    paddingVertical: 4,
    borderRadius: 12,
  },
  followBadgeText: {
    color: '#FFFFFF',
    fontSize: 11,
    fontWeight: '700',
  },
  followingBadge: {
    backgroundColor: 'rgba(255,255,255,0.2)',
    borderWidth: 1,
    borderColor: 'rgba(255,255,255,0.6)',
  },
  followingBadgeText: {
    color: '#FFFFFF',
  },
  reelCaption: {
    color: '#F8FAFC',
    fontSize: 14,
    lineHeight: 20,
  },
  rightSidebar: {
    position: 'absolute',
    right: 16,
    bottom: 100,
    alignItems: 'center',
    gap: 20,
  },
  actionItem: {
    alignItems: 'center',
  },
  actionText: {
    color: '#FFFFFF',
    fontSize: 12,
    fontWeight: '600',
    marginTop: 4,
  },
  // ── Comments Modal ───────────────────────────────────────────────────
  modalOverlay: {
    flex: 1,
    backgroundColor: 'rgba(0,0,0,0.5)',
    justifyContent: 'flex-end',
  },
  modalSheet: {
    height: WINDOW_HEIGHT * 0.65,
    backgroundColor: '#FFFFFF',
    borderTopLeftRadius: 24,
    borderTopRightRadius: 24,
    paddingTop: 8,
    shadowColor: '#000',
    shadowOffset: { width: 0, height: -4 },
    shadowOpacity: 0.12,
    shadowRadius: 16,
    elevation: 20,
  },
  modalHandle: {
    width: 40,
    height: 4,
    borderRadius: 2,
    backgroundColor: '#E2E8F0',
    alignSelf: 'center',
    marginBottom: 12,
  },
  modalHeader: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    paddingHorizontal: 16,
    paddingBottom: 12,
    borderBottomWidth: 1,
    borderBottomColor: '#F1F5F9',
  },
  modalTitle: {
    fontSize: 16,
    fontWeight: '700',
    color: '#0F172A',
  },
  // Comment item
  commentItem: {
    flexDirection: 'row',
    alignItems: 'flex-start',
    paddingVertical: 10,
    gap: 10,
  },
  commentAvatar: {
    width: 36,
    height: 36,
    borderRadius: 18,
    backgroundColor: '#EDE9FE',
    flexShrink: 0,
  },
  commentBody: {
    flex: 1,
  },
  commentUser: {
    fontSize: 13,
    fontWeight: '700',
    color: '#1E293B',
  },
  commentUsername: {
    fontWeight: '500',
    color: '#7C3AED',
    fontSize: 12,
  },
  commentText: {
    fontSize: 14,
    color: '#334155',
    marginTop: 2,
    lineHeight: 19,
  },
  commentActions: {
    flexDirection: 'row',
    alignItems: 'center',
    marginTop: 6,
    gap: 14,
  },
  commentTime: {
    fontSize: 11,
    color: '#94A3B8',
  },
  commentActionBtn: {
    paddingVertical: 2,
  },
  commentActionText: {
    fontSize: 12,
    fontWeight: '600',
    color: '#64748B',
  },
  commentLikeBtn: {
    alignItems: 'center',
    justifyContent: 'center',
    paddingLeft: 8,
    paddingTop: 4,
    gap: 3,
    minWidth: 32,
    alignSelf: 'flex-start',
    marginTop: 2,
  },
  commentLikeCount: {
    fontSize: 11,
    color: '#94A3B8',
    fontWeight: '600',
  },
  // Input row
  commentInputRow: {
    flexDirection: 'row',
    alignItems: 'center',
    paddingHorizontal: 12,
    paddingTop: 10,
    paddingBottom: Platform.OS === 'ios' ? 28 : 14,
    borderTopWidth: 1,
    borderTopColor: '#F1F5F9',
    gap: 8,
  },
  inputAvatar: {
    width: 32,
    height: 32,
    borderRadius: 16,
    backgroundColor: '#EDE9FE',
    flexShrink: 0,
  },
  commentInput: {
    flex: 1,
    backgroundColor: '#F1F5F9',
    borderRadius: 20,
    paddingHorizontal: 14,
    height: 40,
    fontSize: 14,
    color: '#1E293B',
  },
  sendBtn: {
    width: 38,
    height: 38,
    borderRadius: 19,
    backgroundColor: '#EDE9FE',
    justifyContent: 'center',
    alignItems: 'center',
  },
  sendBtnDisabled: {
    opacity: 0.4,
  },
  emptyComments: {
    alignItems: 'center',
    paddingVertical: 40,
    gap: 10,
  },
  emptyCommentsText: {
    color: '#94A3B8',
    fontSize: 15,
  },
  // Pause overlay
  pauseOverlay: {
    ...StyleSheet.absoluteFill,
    justifyContent: 'center',
    alignItems: 'center',
    backgroundColor: 'transparent',
    zIndex: 5,
  },
  pauseIconCircle: {
    width: 72,
    height: 72,
    borderRadius: 36,
    backgroundColor: 'rgba(0,0,0,0.35)',
    justifyContent: 'center',
    alignItems: 'center',
  },
  pauseBars: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
  },
  pauseBar: {
    width: 5,
    height: 28,
    borderRadius: 3,
    backgroundColor: '#FFFFFF',
  },
  // Reply toggle row
  replyToggleRow: {
    flexDirection: 'row',
    alignItems: 'center',
    paddingLeft: 52,
    paddingVertical: 6,
    gap: 6,
  },
  replyToggleLine: {
    width: 24,
    height: 1,
    backgroundColor: '#CBD5E1',
  },
  replyToggleText: {
    fontSize: 12,
    fontWeight: '600',
    color: '#7C3AED',
  },
  // Indented reply item
  reelReplyItem: {
    paddingLeft: 36,
  },
  // Inline like inside comment actions row
  commentInlineLike: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 3,
  },
  // Reply banner above input
  replyBannerRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    backgroundColor: '#F1F5F9',
    paddingHorizontal: 16,
    paddingVertical: 8,
    borderTopWidth: 1,
    borderTopColor: '#E2E8F0',
  },
  replyBannerText: {
    fontSize: 13,
    color: '#475569',
    flex: 1,
  },
});
