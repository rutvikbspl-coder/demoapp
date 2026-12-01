import React from 'react';
import { View, Text, StyleSheet } from 'react-native';
import { router } from 'expo-router';
import { AppHeader, Badge, Card, DemoBanner, EmptyState, ScreenWrapper } from '../../src/components/UI';
import { useAppState } from '../../src/store/AppStateContext';
import { BrandColors, SemanticColors, Spacing, Typography } from '../../src/theme/tokens';
import { formatDateTime } from '../../src/utils/format';

export default function HostMessagesScreen() {
  const { conversations, currentUser } = useAppState();
  const hostId = currentUser?.hostProfile?.id || 'host_01';
  const hostThreads = conversations.filter((c) => c.hostId === hostId);

  return (
    <ScreenWrapper padded={false}>
      <DemoBanner roleLabel="HOST INBOX" note="Real-time booking-linked guest chats" />
      <AppHeader title="Guest Messages" subtitle="Respond to inquiries & arrivals" onBack={() => router.back()} />

      <View style={styles.wrap}>
        {hostThreads.length === 0 ? (
          <EmptyState
            icon="chatbubbles-outline"
            title="No guest messages yet"
            message="Booking-linked guest threads will appear here."
          />
        ) : (
          hostThreads.map((conv) => {
            const last = conv.messages[conv.messages.length - 1];
            return (
              <Card
                key={conv.id}
                onPress={() =>
                  router.push({ pathname: '/(host)/chat/[id]', params: { id: conv.id } })
                }
                style={styles.card}
              >
                <View style={styles.row}>
                  <View style={styles.avatar}>
                    <Text style={styles.avatarText}>
                      {conv.guestName
                        .split(' ')
                        .map((s) => s[0])
                        .join('')
                        .slice(0, 2)}
                    </Text>
                  </View>
                  <View style={styles.body}>
                    <View style={styles.topRow}>
                      <Text style={styles.name}>{conv.guestName}</Text>
                      <Text style={styles.time}>
                        {last ? formatDateTime(last.createdAt) : ''}
                      </Text>
                    </View>
                    <Text style={styles.apt}>
                      {conv.apartmentTitle}
                      {conv.bookingReference ? ` • ${conv.bookingReference}` : ''}
                    </Text>
                    <View style={styles.msgRow}>
                      <Text style={styles.preview} numberOfLines={1}>
                        {last?.text}
                      </Text>
                      {conv.unreadForHost > 0 ? (
                        <Badge
                          label={`${conv.unreadForHost} new`}
                          bg={BrandColors.warmGoldSoft}
                          fg={BrandColors.warmGoldDark}
                        />
                      ) : null}
                    </View>
                  </View>
                </View>
              </Card>
            );
          })
        )}
      </View>
    </ScreenWrapper>
  );
}

const styles = StyleSheet.create({
  wrap: { padding: Spacing.lg, gap: 12 },
  card: { padding: Spacing.md },
  row: { flexDirection: 'row', gap: 12, alignItems: 'center' },
  avatar: {
    width: 44,
    height: 44,
    borderRadius: 22,
    backgroundColor: BrandColors.deepNavy,
    alignItems: 'center',
    justifyContent: 'center',
  },
  avatarText: { color: BrandColors.warmGold, fontWeight: '800' },
  body: { flex: 1 },
  topRow: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center' },
  name: { ...Typography.h3, color: BrandColors.deepNavy },
  time: { ...Typography.caption, color: SemanticColors.textMuted },
  apt: { ...Typography.caption, color: BrandColors.warmGoldDark, fontWeight: '700' },
  msgRow: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', gap: 8, marginTop: 4 },
  preview: { ...Typography.body, color: SemanticColors.textSecondary, flex: 1 },
});

