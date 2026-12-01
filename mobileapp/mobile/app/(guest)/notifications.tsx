import React from 'react';
import { View, Text, StyleSheet } from 'react-native';
import { router } from 'expo-router';
import { Ionicons } from '@expo/vector-icons';
import { AppHeader, Button, Card, DemoBanner, EmptyState, ScreenWrapper } from '../../src/components/UI';
import { useAppState } from '../../src/store/AppStateContext';
import { BrandColors, Radii, SemanticColors, Spacing, Typography } from '../../src/theme/tokens';

export default function GuestNotificationsScreen() {
  const { notifications, markNotificationRead, markAllNotificationsRead } = useAppState();
  const list = notifications.filter((n) => n.recipientRole === 'guest');
  const hasUnread = list.some((n) => !n.read);

  return (
    <ScreenWrapper padded={false}>
      <DemoBanner roleLabel="GUEST ALERTS" note="Deep-linked notification center" />
      <AppHeader
        title="Notifications"
        subtitle="Booking, payment, chat & offer alerts"
        onBack={() => router.back()}
        rightAction={
          hasUnread ? (
            <Button
              title="Mark All Read"
              size="sm"
              variant="outline"
              onPress={() => markAllNotificationsRead('guest')}
            />
          ) : undefined
        }
      />
      <View style={styles.wrap}>
        {list.length === 0 ? (
          <EmptyState
            icon="notifications-off-outline"
            title="All caught up"
            message="Booking updates, payment receipts, and host messages appear here."
          />
        ) : (
          list.map((item) => (
            <Card
              key={item.id}
              onPress={() => {
                markNotificationRead(item.id);
                router.push(item.deepLink as never);
              }}
              style={[styles.card, !item.read ? styles.unreadCard : null].filter(Boolean) as any}
            >
              <View style={styles.row}>
                <View style={styles.iconCircle}>
                  <Ionicons
                    name={
                      item.category === 'payment'
                        ? 'card-outline'
                        : item.category === 'message'
                        ? 'chatbubble-outline'
                        : 'sparkles-outline'
                    }
                    size={18}
                    color={BrandColors.deepNavy}
                  />
                </View>
                <View style={styles.body}>
                  <View style={styles.topRow}>
                    <Text style={styles.title}>{item.title}</Text>
                    {!item.read ? <View style={styles.dot} /> : null}
                  </View>
                  <Text style={styles.desc}>{item.body}</Text>
                  <Text style={styles.time}>{item.createdAt} • Tap to open</Text>
                </View>
              </View>
            </Card>
          ))
        )}
      </View>
    </ScreenWrapper>
  );
}

const styles = StyleSheet.create({
  wrap: { padding: Spacing.lg, gap: 12 },
  card: { padding: Spacing.md },
  unreadCard: { borderColor: BrandColors.warmGold, backgroundColor: '#FFFDF8' },
  row: { flexDirection: 'row', gap: 12 },
  iconCircle: {
    width: 38,
    height: 38,
    borderRadius: 19,
    backgroundColor: BrandColors.warmGoldSoft,
    alignItems: 'center',
    justifyContent: 'center',
  },
  body: { flex: 1 },
  topRow: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between' },
  title: { ...Typography.bodySemi, color: BrandColors.deepNavy, flex: 1 },
  dot: {
    width: 8,
    height: 8,
    borderRadius: 4,
    backgroundColor: BrandColors.warmGold,
    marginLeft: 8,
  },
  desc: { ...Typography.body, color: SemanticColors.textSecondary, marginTop: 3 },
  time: { ...Typography.caption, color: SemanticColors.textMuted, marginTop: 6 },
});

