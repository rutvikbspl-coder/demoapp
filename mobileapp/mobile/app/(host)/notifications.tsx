import React from 'react';
import { View, Text, StyleSheet } from 'react-native';
import { router } from 'expo-router';
import { Ionicons } from '@expo/vector-icons';
import { AppHeader, Button, Card, DemoBanner, EmptyState, ScreenWrapper } from '../../src/components/UI';
import { useAppState } from '../../src/store/AppStateContext';
import { BrandColors, SemanticColors, Spacing, Typography } from '../../src/theme/tokens';

export default function HostNotificationsScreen() {
  const { notifications, markNotificationRead, markAllNotificationsRead } = useAppState();
  const list = notifications.filter((n) => n.recipientRole === 'host');
  const hasUnread = list.some((n) => !n.read);

  return (
    <ScreenWrapper padded={false}>
      <DemoBanner roleLabel="HOST ALERTS" note="Bookings, verification & payout updates" />
      <AppHeader
        title="Host Notifications"
        subtitle="Tap an alert to jump straight to the record"
        onBack={() => router.back()}
        rightAction={
          hasUnread ? (
            <Button
              title="Mark All Read"
              size="sm"
              variant="outline"
              onPress={() => markAllNotificationsRead('host')}
            />
          ) : undefined
        }
      />
      <View style={styles.wrap}>
        {list.length === 0 ? (
          <EmptyState
            icon="notifications-off-outline"
            title="No alerts"
            message="Booking requests and payout releases will show here."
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
                    name={item.category === 'payout' ? 'wallet-outline' : 'calendar-outline'}
                    size={18}
                    color={BrandColors.deepNavy}
                  />
                </View>
                <View style={{ flex: 1 }}>
                  <Text style={styles.title}>{item.title}</Text>
                  <Text style={styles.desc}>{item.body}</Text>
                  <Text style={styles.time}>{item.createdAt}</Text>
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
  title: { ...Typography.bodySemi, color: BrandColors.deepNavy },
  desc: { ...Typography.body, color: SemanticColors.textSecondary, marginTop: 3 },
  time: { ...Typography.caption, color: SemanticColors.textMuted, marginTop: 5 },
});

