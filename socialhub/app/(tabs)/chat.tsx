import React, { useState, useCallback, useEffect, useRef } from 'react';
import {
  View,
  StyleSheet,
  FlatList,
  Pressable,
  RefreshControl,
  ScrollView,
  TextInput,
  Animated,
  Alert,
  TouchableOpacity,
  Platform,
  StatusBar,
} from 'react-native';
import { Text, Avatar, FAB, Badge, ActivityIndicator, Menu } from 'react-native-paper';
import { useRouter, Stack, useFocusEffect } from 'expo-router';
import { MaterialCommunityIcons, Ionicons } from '@expo/vector-icons';
import { LinearGradient } from 'expo-linear-gradient';
import apiService from '@/services/api';
import { useAuth } from '@/context/AuthContext';
import { useAppTheme } from '@/context/ThemeContext';
import * as ImagePicker from 'expo-image-picker';
import AsyncStorage from '@react-native-async-storage/async-storage';
import { getOptimizedImageUrl } from '@/utils/cdn';

type ChatTab = 'chats' | 'status' | 'calls';

export default function ChatListScreen() {
  const [activeTab, setActiveTab] = useState<ChatTab>('chats');
  const [conversations, setConversations] = useState<any[]>([]);
  const [searchQuery, setSearchQuery] = useState('');
  const [isLoading, setIsLoading] = useState(true);
  const [isRefreshing, setIsRefreshing] = useState(false);
  const [menuVisible, setMenuVisible] = useState(false);
  const [isSearching, setIsSearching] = useState(false);
  const [pinnedIds, setPinnedIds] = useState<string[]>([]);
  const searchInputRef = useRef<TextInput>(null);
  const searchAnim = useRef(new Animated.Value(0)).current;
  const lastFetchRef = useRef<number>(0);

  const { user, socket } = useAuth();
  const { colors } = useAppTheme();
  const router = useRouter();
  const [myStatusUri, setMyStatusUri] = useState<string | null>(null);

  // Load pinned chats and cached conversations from AsyncStorage on mount
  useEffect(() => {
    AsyncStorage.getItem('pinnedChats').then(val => {
      if (val) setPinnedIds(JSON.parse(val));
    });

    AsyncStorage.getItem('socialhub_cached_chats').then(val => {
      if (val) {
        try {
          const parsed = JSON.parse(val);
          if (Array.isArray(parsed) && parsed.length > 0) {
            setConversations(parsed);
            setIsLoading(false);
          }
        } catch (_e) { }
      }
    });
  }, []);

  const savePinned = async (ids: string[]) => {
    setPinnedIds(ids);
    await AsyncStorage.setItem('pinnedChats', JSON.stringify(ids));
  };

  const togglePin = (id: string) => {
    const newPinned = pinnedIds.includes(id)
      ? pinnedIds.filter(p => p !== id)
      : [id, ...pinnedIds];
    savePinned(newPinned);
  };

  const fetchConversations = async (force: boolean = false) => {
    const now = Date.now();
    if (!force && lastFetchRef.current > 0 && now - lastFetchRef.current < 15000) {
      return;
    }
    lastFetchRef.current = now;
    try {
      const data = await apiService.getConversations();
      if (Array.isArray(data)) {
        setConversations(data);
        if (data.length > 0) {
          AsyncStorage.setItem('socialhub_cached_chats', JSON.stringify(data.slice(0, 25))).catch(() => { });
        }
      }
    } catch (error) {
      console.error('Fetch conversations error:', error);
    } finally {
      setIsLoading(false);
      setIsRefreshing(false);
    }
  };

  useEffect(() => {
    if (socket) {
      const handleStatusChange = ({ userId, isOnline }: { userId: string; isOnline: boolean }) => {
        setConversations(prev =>
          prev.map(conv => {
            if (!conv.isGroup) {
              const updatedParticipants = conv.participants.map((p: any) =>
                p.user?._id === userId || p.user?.id === userId ? { ...p, user: { ...p.user, isOnline } } : p
              );
              return { ...conv, participants: updatedParticipants };
            }
            return conv;
          })
        );
      };

      const handleReceiveMessage = (data: any) => {
        setConversations(prev =>
          prev.map(conv =>
            conv.id === data.conversationId || conv._id === data.conversationId
              ? { ...conv, lastMessage: data.message, updatedAt: new Date().toISOString() }
              : conv
          )
        );
      };

      socket.on('user_status_changed', handleStatusChange);
      socket.on('receive_message', handleReceiveMessage);

      return () => {
        // Remove only the specific handlers registered here
        socket.off('user_status_changed', handleStatusChange);
        socket.off('receive_message', handleReceiveMessage);
      };
    }
  }, [socket]);

  useFocusEffect(
    useCallback(() => {
      fetchConversations(false);
    }, [])
  );

  const handleDeleteConversation = async (convId: string, displayName: string) => {
    Alert.alert(
      'Delete Chat',
      `Delete your conversation with ${displayName}? This cannot be undone.`,
      [
        { text: 'Cancel', style: 'cancel' },
        {
          text: 'Delete',
          style: 'destructive',
          onPress: async () => {
            setConversations(prev => prev.filter(c => (c.id || c._id) !== convId));
            setPinnedIds(prev => {
              const next = prev.filter(id => id !== convId);
              AsyncStorage.setItem('pinnedChats', JSON.stringify(next)).catch(() => { });
              return next;
            });
            try {
              await apiService.deleteConversation(convId);
            } catch (_e) {
              // Conversation may already be gone on server; local removal is fine
            }
          },
        },
      ]
    );
  };

  const onRefresh = () => {
    setIsRefreshing(true);
    fetchConversations(true);
  };

const openSearch = () => {
  setIsSearching(true);
  Animated.timing(searchAnim, { toValue: 1, duration: 250, useNativeDriver: false }).start(() => {
    searchInputRef.current?.focus();
  });
};

const closeSearch = () => {
  setIsSearching(false);
  setSearchQuery('');
  Animated.timing(searchAnim, { toValue: 0, duration: 200, useNativeDriver: false }).start();
};

const getRecipient = (conv: any) => {
  if (!conv.participants) return null;
  const me = user?.id || user?._id;
  const participant = conv.participants.find(
    (p: any) => p.user?.id !== me && p.user?._id !== me
  );
  return participant?.user || conv.participants[0]?.user;
};

const getDisplayName = (conv: any) => {
  if (conv.isGroup) return conv.groupName || 'Group Chat';
  const rec = getRecipient(conv);
  if (!rec) return 'Unknown';
  return `${rec.firstName || ''} ${rec.lastName || ''}`.trim();
};

const getLastMessageText = (conv: any) => {
  const msg = conv.lastMessage;
  if (!msg) return 'Say hello! 👋';
  if (msg.text) return msg.text;
  if (msg.media?.length) return '📷 Media';
  return 'No messages yet';
};

const filteredConversations = conversations.filter(conv => {
  if (!searchQuery) return true;
  const name = getDisplayName(conv).toLowerCase();
  return name.includes(searchQuery.toLowerCase());
});

const pinnedConvs = filteredConversations.filter(c => pinnedIds.includes(c.id || c._id));
const unpinnedConvs = filteredConversations.filter(c => !pinnedIds.includes(c.id || c._id));

const renderChatItem = ({ item }: { item: any }) => {
  const convId = item.id || item._id;
  const isPinned = pinnedIds.includes(convId);
  const recipient = getRecipient(item);
  const displayName = getDisplayName(item);
  const lastMsg = getLastMessageText(item);
  const time = item.updatedAt
    ? new Date(item.updatedAt).toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' })
    : '';
  const isOnline = !item.isGroup && recipient?.isOnline;

  return (
    <Pressable
      style={({ pressed }) => [styles.chatItem, pressed && styles.chatItemPressed]}
      onPress={() => router.push(`/chat/${convId}` as any)}
      onLongPress={() => {
        Alert.alert(
          displayName,
          'Chat options',
          [
            { text: isPinned ? 'Unpin Chat' : 'Pin Chat', onPress: () => togglePin(convId) },
            { text: 'Delete Chat', style: 'destructive', onPress: () => handleDeleteConversation(convId, displayName) },
            { text: 'Cancel', style: 'cancel' },
          ]
        );
      }}
    >
      {/* Avatar with status ring */}
      <View style={styles.avatarWrapper}>
        <LinearGradient
          colors={isOnline ? ['#7C3AED', '#EC4899', '#F59E0B'] : ['transparent', 'transparent']}
          style={[styles.statusRing, !isOnline && { padding: 0 }]}
          start={{ x: 0, y: 0 }}
          end={{ x: 1, y: 1 }}
        >
          <View style={[styles.avatarInner, { borderColor: isOnline ? '#0F172A' : 'transparent' }]}>
            {(recipient?.profilePicture || item.groupPicture) ? (
              <Avatar.Image
                size={50}
                source={{
                  uri: getOptimizedImageUrl(recipient?.profilePicture || item.groupPicture, {
                    avatar: true,
                    width: 100,
                  }),
                }}
              />
            ) : (
              <Avatar.Text
                size={50}
                label={displayName.substring(0, 2).toUpperCase()}
                style={{ backgroundColor: '#4C1D95' }}
                labelStyle={{ color: '#E9D5FF', fontWeight: '800' }}
              />
            )}
          </View>
        </LinearGradient>
        {isOnline && <View style={styles.onlineDot} />}
        {isPinned && (
          <View style={styles.pinBadge}>
            <MaterialCommunityIcons name="pin" size={10} color="#FFF" />
          </View>
        )}
      </View>

      {/* Chat info */}
      <View style={styles.chatInfo}>
        <View style={styles.chatHeaderRow}>
          <Text style={[styles.chatName, { color: colors.text }]} numberOfLines={1}>
            {displayName}
            {item.isGroup && (
              <Text style={styles.groupBadge}>  👥</Text>
            )}
          </Text>
          <Text style={[styles.chatTime, { color: item.unread > 0 ? '#A78BFA' : '#64748B' }]}>
            {time}
          </Text>
        </View>
        <View style={styles.chatFooterRow}>
          <Text style={[styles.lastMessage, item.unread > 0 && styles.unreadMsg]} numberOfLines={1}>
            {lastMsg}
          </Text>
          {item.unread > 0 && (
            <Badge style={styles.unreadBadge}>{item.unread > 99 ? '99+' : item.unread}</Badge>
          )}
        </View>
      </View>
    </Pressable>
  );
};

  const handleAddStatus = async () => {
    try {
      const result = await ImagePicker.launchImageLibraryAsync({
        mediaTypes: ['images'],
        allowsEditing: true,
        quality: 0.8,
      });
      if (!result.canceled && result.assets?.[0]?.uri) {
        setMyStatusUri(result.assets[0].uri);
        Alert.alert('Status Updated', 'Your status photo is set.');
      }
    } catch {
      Alert.alert('Status', 'Could not open image picker.');
    }
  };

// ── Status Tab ──────────────────────────────────────────────────────
const renderStatus = () => (
  <ScrollView style={[styles.fill, { backgroundColor: colors.bg }]} showsVerticalScrollIndicator={false}>
    {/* My status */}
    <TouchableOpacity style={styles.myStatusRow} activeOpacity={0.7} onPress={handleAddStatus}>
      <View style={styles.addStatusWrapper}>
        <Avatar.Image
          size={56}
          source={{
            uri: myStatusUri || getOptimizedImageUrl(user?.profilePicture || 'https://ui-avatars.com/api/?name=' + encodeURIComponent(user?.firstName || 'Me') + '&background=EDE9FE&color=7C3AED', {
              avatar: true,
              width: 120,
            }),
          }}
        />
        <View style={[styles.addStatusIcon, { borderColor: colors.bg }]}>
          <MaterialCommunityIcons name="plus" size={14} color="#FFF" />
        </View>
      </View>
      <View style={{ marginLeft: 15 }}>
        <Text style={[styles.myStatusTitle, { color: colors.text }]}>My Status</Text>
        <Text style={[styles.myStatusSub, { color: colors.textMuted }]}>
          {myStatusUri ? 'Status active · Tap to change' : 'Tap to add status update'}
        </Text>
      </View>
    </TouchableOpacity>

    <View style={[styles.sectionDivider, { backgroundColor: colors.borderSubtle }]} />
    <Text style={styles.sectionLabel}>RECENT UPDATES</Text>

    <View style={styles.emptyContainer}>
      <MaterialCommunityIcons name="circle-slice-8" size={56} color={colors.textMuted} />
      <Text style={[styles.emptyTitle, { color: colors.text }]}>No recent updates</Text>
      <Text style={[styles.emptySubtitle, { color: colors.textMuted }]}>
        Status updates from your contacts will appear here
      </Text>
    </View>
  </ScrollView>
);

// ── Calls Tab ───────────────────────────────────────────────────────
const renderCalls = () => (
  <ScrollView style={[styles.fill, { backgroundColor: colors.bg }]} showsVerticalScrollIndicator={false}>
    {/* Create call link */}
    <TouchableOpacity
      style={styles.callLinkRow}
      activeOpacity={0.8}
      onPress={() => router.push('/select-contact' as any)}
    >
      <View style={[styles.callLinkIcon, { backgroundColor: colors.accentSoft }]}>
        <MaterialCommunityIcons name="link-variant" size={22} color="#7C3AED" />
      </View>
      <View>
        <Text style={[styles.callLinkTitle, { color: colors.text }]}>Start a call</Text>
        <Text style={[styles.callLinkSub, { color: colors.textMuted }]}>Select a contact from your chats</Text>
      </View>
    </TouchableOpacity>

    <Text style={styles.sectionLabel}>RECENT</Text>

    <View style={styles.emptyContainer}>
      <MaterialCommunityIcons name="phone-outline" size={56} color={colors.textMuted} />
      <Text style={[styles.emptyTitle, { color: colors.text }]}>No recent calls</Text>
      <Text style={[styles.emptySubtitle, { color: colors.textMuted }]}>
        Your audio and video call history will show up here
      </Text>
    </View>
  </ScrollView>
);

return (
  <View style={[styles.container, { backgroundColor: colors.bg }]}>
    <StatusBar barStyle={colors.statusBarStyle} backgroundColor={colors.bg} />
    <Stack.Screen options={{ headerShown: false }} />

    {/* ── Modern Header ─────────────────────────────────────────── */}
    <View style={[styles.header, { backgroundColor: colors.bg, borderBottomColor: colors.borderSubtle }]}>
      {isSearching ? (
        <View style={[styles.searchBar, { backgroundColor: colors.inputBg }]}>
          <Ionicons name="search" size={20} color="#7C3AED" />
          <TextInput
            ref={searchInputRef}
            value={searchQuery}
            onChangeText={setSearchQuery}
            placeholder="Search conversations..."
            placeholderTextColor={colors.textMuted}
            style={[styles.searchInput, { color: colors.text }]}
            autoFocus
          />
          <Pressable onPress={closeSearch}>
            <Ionicons name="close" size={22} color={colors.textSecondary} />
          </Pressable>
        </View>
      ) : (
        <View style={styles.headerTop}>
          <View>
            <Text style={[styles.headerTitle, { color: colors.text }]}>Messages</Text>
            <Text style={[styles.headerSub, { color: colors.textMuted }]}>
              {conversations.length} conversation{conversations.length !== 1 ? 's' : ''}
            </Text>
          </View>
          <View style={styles.headerActions}>
            <Pressable style={[styles.headerIconBtn, { backgroundColor: colors.iconBg, borderColor: colors.borderSubtle }]} onPress={openSearch}>
              <Ionicons name="search" size={20} color="#7C3AED" />
            </Pressable>
            <Menu
              visible={menuVisible}
              onDismiss={() => setMenuVisible(false)}
              contentStyle={[styles.menuContent, { backgroundColor: colors.card, borderColor: colors.border }]}
              anchor={
                <Pressable style={[styles.headerIconBtn, { backgroundColor: colors.iconBg, borderColor: colors.borderSubtle }]} onPress={() => setMenuVisible(true)}>
                  <MaterialCommunityIcons name="dots-vertical" size={22} color="#7C3AED" />
                </Pressable>
              }
            >
              <Menu.Item
                onPress={() => { setMenuVisible(false); router.push('/select-contact' as any); }}
                title="New Chat"
                leadingIcon="message-plus-outline"
                titleStyle={[styles.menuItem, { color: colors.text }]}
              />
              <Menu.Item onPress={() => { setMenuVisible(false); router.push('/(tabs)/menu'); }} title="Settings" leadingIcon="cog-outline" titleStyle={[styles.menuItem, { color: colors.text }]} />
            </Menu>
          </View>
        </View>
      )}

      {/* ── Tab Bar ─────────────────────────────────────────────── */}
      <View style={styles.tabBar}>
        {(['chats', 'status', 'calls'] as ChatTab[]).map(tab => (
          <Pressable
            key={tab}
            style={[styles.tabItem, activeTab === tab && styles.activeTabItem]}
            onPress={() => setActiveTab(tab)}
          >
            <MaterialCommunityIcons
              name={tab === 'chats' ? 'message-text-outline' : tab === 'status' ? 'circle-outline' : 'phone-outline'}
              size={18}
              color={activeTab === tab ? '#7C3AED' : colors.textSecondary}
            />
            <Text style={[styles.tabLabel, { color: colors.textSecondary }, activeTab === tab && styles.activeTabLabel]}>
              {tab.charAt(0).toUpperCase() + tab.slice(1)}
            </Text>
            {tab === 'chats' && conversations.length > 0 && (
              <View style={styles.tabCountBadge}>
                <Text style={styles.tabCountText}>{conversations.length}</Text>
              </View>
            )}
          </Pressable>
        ))}
      </View>
    </View>

    {/* ── Content ────────────────────────────────────────────────── */}
    {activeTab === 'chats' && (
      <View style={[styles.fill, { backgroundColor: colors.bg }]}>
        {isLoading ? (
          <View style={styles.centered}>
            <ActivityIndicator color="#7C3AED" size="large" />
          </View>
        ) : (
          <FlatList
            data={[
              ...pinnedConvs.map(c => ({ ...c, _sectionPin: true })),
              ...unpinnedConvs,
            ]}
            renderItem={({ item, index }) => {
              const isFirstPinned = item._sectionPin && index === 0;
              const isFirstUnpinned = !item._sectionPin && (pinnedConvs.length === 0 ? index === 0 : index === pinnedConvs.length);
              return (
                <>
                  {isFirstPinned && (
                    <View style={styles.sectionHeaderRow}>
                      <MaterialCommunityIcons name="pin" size={14} color="#A78BFA" />
                      <Text style={styles.sectionHeaderText}>PINNED</Text>
                    </View>
                  )}
                  {isFirstUnpinned && pinnedConvs.length > 0 && (
                    <View style={styles.sectionHeaderRow}>
                      <MaterialCommunityIcons name="message-text-outline" size={14} color="#64748B" />
                      <Text style={[styles.sectionHeaderText, { color: '#64748B' }]}>ALL CHATS</Text>
                    </View>
                  )}
                  {renderChatItem({ item })}
                </>
              );
            }}
            keyExtractor={(item) => item.id || item._id}
            contentContainerStyle={[styles.listContent, !filteredConversations.length && styles.emptyList]}
            showsVerticalScrollIndicator={false}
            refreshControl={
              <RefreshControl refreshing={isRefreshing} onRefresh={onRefresh} colors={['#7C3AED']} tintColor="#7C3AED" />
            }
            ListEmptyComponent={
              <View style={styles.emptyContainer}>
                <MaterialCommunityIcons name="message-text-outline" size={70} color="#1E1B4B" />
                <Text style={styles.emptyTitle}>No conversations yet</Text>
                <Text style={styles.emptySubtitle}>Start a new chat by tapping the button below</Text>
              </View>
            }
          />
        )}

        <FAB
          icon="message-plus"
          style={styles.fab}
          color="#FFF"
          onPress={() => router.push('/select-contact' as any)}
        />
      </View>
    )}

    {activeTab === 'status' && renderStatus()}
    {activeTab === 'calls' && renderCalls()}
  </View>
);
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: '#FFFFFF',
  },
  fill: {
    flex: 1,
    backgroundColor: '#FFFFFF',
  },
  centered: {
    flex: 1,
    justifyContent: 'center',
    alignItems: 'center',
  },
  // ── Header ──────────────────────────────────────────────────────────
  header: {
    paddingTop: Platform.OS === 'ios' ? 52 : 36,
    paddingBottom: 0,
    paddingHorizontal: 16,
    backgroundColor: '#FFFFFF',
    borderBottomWidth: 1,
    borderBottomColor: '#F1F5F9',
  },
  headerTop: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    marginBottom: 12,
  },
  headerTitle: {
    fontSize: 26,
    fontWeight: '900',
    color: '#0F172A',
    letterSpacing: -0.5,
  },
  headerSub: {
    fontSize: 12,
    color: '#94A3B8',
    marginTop: 2,
    fontWeight: '500',
  },
  headerActions: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
  },
  headerIconBtn: {
    width: 38,
    height: 38,
    borderRadius: 19,
    backgroundColor: '#F8FAFC',
    borderWidth: 1,
    borderColor: '#F1F5F9',
    justifyContent: 'center',
    alignItems: 'center',
  },
  menuContent: {
    backgroundColor: '#FFFFFF',
    borderRadius: 16,
    borderWidth: 1,
    borderColor: '#E2E8F0',
    elevation: 8,
  },
  menuItem: {
    color: '#0F172A',
    fontWeight: '600',
  },
  searchBar: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: '#F1F5F9',
    borderRadius: 16,
    paddingHorizontal: 14,
    paddingVertical: 10,
    marginBottom: 12,
    gap: 10,
  },
  searchInput: {
    flex: 1,
    color: '#0F172A',
    fontSize: 15,
  },
  // ── Tab Bar ─────────────────────────────────────────────────────────
  tabBar: {
    flexDirection: 'row',
    marginTop: 2,
  },
  tabItem: {
    flex: 1,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    paddingVertical: 10,
    gap: 6,
    borderBottomWidth: 2,
    borderBottomColor: 'transparent',
  },
  activeTabItem: {
    borderBottomColor: '#7C3AED',
  },
  tabLabel: {
    fontSize: 13,
    fontWeight: '700',
    color: '#64748B',
    letterSpacing: 0.3,
  },
  activeTabLabel: {
    color: '#7C3AED',
  },
  tabCountBadge: {
    backgroundColor: '#EDE9FE',
    borderRadius: 10,
    paddingHorizontal: 6,
    paddingVertical: 1,
    minWidth: 18,
    alignItems: 'center',
  },
  tabCountText: {
    color: '#7C3AED',
    fontSize: 10,
    fontWeight: '800',
  },
  // ── Chat List ────────────────────────────────────────────────────────
  listContent: {
    paddingBottom: 100,
    backgroundColor: '#FFFFFF',
  },
  emptyList: {
    flexGrow: 1,
  },
  sectionHeaderRow: {
    flexDirection: 'row',
    alignItems: 'center',
    paddingHorizontal: 16,
    paddingVertical: 8,
    backgroundColor: '#F8FAFC',
    gap: 6,
  },
  sectionHeaderText: {
    fontSize: 11,
    fontWeight: '800',
    color: '#7C3AED',
    letterSpacing: 0.8,
  },
  chatItem: {
    flexDirection: 'row',
    paddingHorizontal: 16,
    paddingVertical: 12,
    alignItems: 'center',
    backgroundColor: '#FFFFFF',
  },
  chatItemPressed: {
    backgroundColor: '#F8FAFC',
  },
  avatarWrapper: {
    position: 'relative',
    marginRight: 14,
  },
  statusRing: {
    borderRadius: 33,
    padding: 2,
  },
  avatarInner: {
    borderRadius: 27,
    borderWidth: 2,
    borderColor: '#FFFFFF',
    overflow: 'hidden',
  },
  onlineDot: {
    position: 'absolute',
    bottom: 1,
    right: 1,
    width: 13,
    height: 13,
    borderRadius: 7,
    backgroundColor: '#10B981',
    borderWidth: 2,
    borderColor: '#FFFFFF',
  },
  pinBadge: {
    position: 'absolute',
    top: -2,
    right: -2,
    backgroundColor: '#7C3AED',
    borderRadius: 8,
    width: 16,
    height: 16,
    justifyContent: 'center',
    alignItems: 'center',
  },
  chatInfo: {
    flex: 1,
    borderBottomWidth: 1,
    borderBottomColor: '#F1F5F9',
    paddingBottom: 12,
  },
  chatHeaderRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    marginBottom: 4,
  },
  chatName: {
    fontSize: 15.5,
    fontWeight: '700',
    color: '#0F172A',
    flex: 1,
  },
  groupBadge: {
    fontSize: 13,
  },
  chatTime: {
    fontSize: 11.5,
    color: '#94A3B8',
  },
  chatFooterRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
  },
  lastMessage: {
    fontSize: 13.5,
    color: '#64748B',
    flex: 1,
    marginRight: 8,
  },
  unreadMsg: {
    color: '#0F172A',
    fontWeight: '700',
  },
  unreadBadge: {
    backgroundColor: '#7C3AED',
    fontSize: 11,
  },
  // ── FAB ─────────────────────────────────────────────────────────────
  fab: {
    position: 'absolute',
    margin: 20,
    right: 0,
    bottom: 20,
    backgroundColor: '#7C3AED',
    borderRadius: 18,
  },
  // ── Empty state ──────────────────────────────────────────────────────
  emptyContainer: {
    flex: 1,
    justifyContent: 'center',
    alignItems: 'center',
    paddingTop: 80,
    gap: 12,
  },
  emptyTitle: {
    fontSize: 20,
    fontWeight: '800',
    color: '#0F172A',
  },
  emptySubtitle: {
    fontSize: 14,
    color: '#64748B',
    textAlign: 'center',
    paddingHorizontal: 40,
  },
  // ── Status Tab ───────────────────────────────────────────────────────
  myStatusRow: {
    flexDirection: 'row',
    alignItems: 'center',
    padding: 16,
    backgroundColor: '#FFFFFF',
  },
  addStatusWrapper: {
    position: 'relative',
  },
  addStatusIcon: {
    position: 'absolute',
    bottom: 0,
    right: 0,
    backgroundColor: '#10B981',
    width: 22,
    height: 22,
    borderRadius: 11,
    borderWidth: 2,
    borderColor: '#FFFFFF',
    justifyContent: 'center',
    alignItems: 'center',
  },
  myStatusTitle: {
    fontSize: 15.5,
    fontWeight: '700',
    color: '#0F172A',
  },
  myStatusSub: {
    fontSize: 13,
    color: '#94A3B8',
    marginTop: 2,
  },
  sectionDivider: {
    height: 8,
    backgroundColor: '#F8FAFC',
  },
  sectionLabel: {
    fontSize: 11,
    fontWeight: '800',
    color: '#64748B',
    letterSpacing: 1,
    paddingHorizontal: 16,
    paddingVertical: 8,
    backgroundColor: '#F8FAFC',
  },
  statusItem: {
    flexDirection: 'row',
    alignItems: 'center',
    paddingHorizontal: 16,
    paddingVertical: 12,
    backgroundColor: '#FFFFFF',
    borderBottomWidth: 1,
    borderBottomColor: '#F1F5F9',
  },
  statusRingGradient: {
    borderRadius: 30,
    padding: 2.5,
  },
  statusAvatarInner: {
    borderRadius: 26,
    borderWidth: 2.5,
    borderColor: '#FFFFFF',
    overflow: 'hidden',
  },
  statusName: {
    fontSize: 15.5,
    fontWeight: '700',
    color: '#0F172A',
  },
  statusTime: {
    fontSize: 13,
    color: '#94A3B8',
    marginTop: 2,
  },
  // ── Calls Tab ────────────────────────────────────────────────────────
  callLinkRow: {
    flexDirection: 'row',
    alignItems: 'center',
    padding: 16,
    gap: 16,
    borderBottomWidth: 1,
    borderBottomColor: '#F1F5F9',
    backgroundColor: '#FFFFFF',
  },
  callLinkIcon: {
    width: 50,
    height: 50,
    borderRadius: 25,
    backgroundColor: '#EDE9FE',
    justifyContent: 'center',
    alignItems: 'center',
  },
  callLinkTitle: {
    fontSize: 15.5,
    fontWeight: '700',
    color: '#0F172A',
  },
  callLinkSub: {
    fontSize: 13,
    color: '#94A3B8',
    marginTop: 2,
  },
  callItem: {
    flexDirection: 'row',
    alignItems: 'center',
    paddingHorizontal: 16,
    paddingVertical: 12,
    gap: 14,
    borderBottomWidth: 1,
    borderBottomColor: '#F1F5F9',
    backgroundColor: '#FFFFFF',
  },
  callInfo: {
    flex: 1,
  },
  callName: {
    fontSize: 15.5,
    fontWeight: '700',
    color: '#0F172A',
  },
  callMeta: {
    flexDirection: 'row',
    alignItems: 'center',
    marginTop: 4,
    gap: 4,
  },
  callTime: {
    fontSize: 13,
    color: '#94A3B8',
    marginLeft: 4,
  },
  callDuration: {
    fontSize: 13,
    color: '#94A3B8',
  },
});
