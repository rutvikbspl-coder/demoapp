import React from 'react';
import { View, Text, TouchableOpacity, StyleSheet } from 'react-native';
import { router } from 'expo-router';
import { Ionicons } from '@expo/vector-icons';
import { RoamverlyWordmark } from '../../../src/components/RoamverlyLogo';
import {
  Badge,
  Button,
  Card,
  DemoBanner,
  ScreenWrapper,
  SectionHeader,
} from '../../../src/components/UI';
import { useAppState } from '../../../src/store/AppStateContext';
import { BrandColors, Radii, SemanticColors, Spacing, Typography } from '../../../src/theme/tokens';
import { formatInrFromPaise, formatShortDate, getBookingStatusMeta } from '../../../src/utils/format';

export default function HostDashboardScreen() {
  const {
    currentUser,
    apartments,
    bookings,
    notifications,
    conversations,
    reviews,
    zeroCommissionDemo,
    switchRole,
    logout,
  } = useAppState();

  const hostId = currentUser?.hostProfile?.id || 'host_01';
  const myListings = apartments.filter((a) => a.hostId === hostId);
  const myListingIds = new Set(myListings.map((a) => a.id));
  const myBookings = bookings.filter((b) => b.hostId === hostId);
  const myReviews = reviews.filter((r) => myListingIds.has(r.apartmentId));
  const avgReviewRating =
    myReviews.length > 0
      ? (myReviews.reduce((s, r) => s + r.rating, 0) / myReviews.length).toFixed(1)
      : currentUser?.hostProfile?.rating?.toFixed(1) || '4.9';

  const pendingRequests = myBookings.filter((b) => b.status === 'awaiting_host_approval');
  const activeStays = myBookings.filter((b) => b.status === 'checked_in');
  const upcomingArrivals = myBookings.filter((b) => b.status === 'confirmed');
  const paidHostBookings = myBookings.filter((b) => b.paymentStatus === 'captured');
  const commissionTotalPaise = paidHostBookings.reduce((sum, b) => sum + b.commissionPaise, 0);
  const heldPayoutPaise = paidHostBookings
    .filter((b) => b.settlementStatus !== 'settled')
    .reduce((sum, b) => sum + b.hostPayablePaise, 0);
  const settledTotalPaise = paidHostBookings
    .filter((b) => b.settlementStatus === 'settled')
    .reduce((sum, b) => sum + b.hostPayablePaise, 0);

  const unreadNotifs = notifications.filter((n) => n.recipientRole === 'host' && !n.read).length;
  const unreadChats = conversations
    .filter((c) => c.hostId === hostId)
    .reduce((s, c) => s + c.unreadForHost, 0);

  return (
    <ScreenWrapper padded={false}>
      <DemoBanner
        roleLabel="HOST"
        note={currentUser?.hostProfile?.businessName || 'Host Workspace'}
        onSwitchRole={() => {
          logout();
          router.replace('/(auth)/welcome');
        }}
      />

      <View style={styles.topBar}>
        <RoamverlyWordmark size="sm" />
        <View style={styles.topActions}>
          <TouchableOpacity
            onPress={() => {
              switchRole('guest');
              router.replace('/(guest)/explore');
            }}
            style={styles.switchPill}
          >
            <Text style={styles.switchPillText}>Guest View</Text>
          </TouchableOpacity>
          <TouchableOpacity
            onPress={() => router.push('/(host)/notifications')}
            style={styles.bellBtn}
          >
            <Ionicons name="notifications-outline" size={20} color={BrandColors.deepNavy} />
            {unreadNotifs > 0 ? <View style={styles.dot} /> : null}
          </TouchableOpacity>
        </View>
      </View>

      <View style={styles.wrap}>
        <Card style={styles.verifyCard}>
          <View style={styles.verifyRow}>
            <View style={{ flex: 1 }}>
              <Badge
                label="PROVIDER VERIFIED • ROUTE LINKED"
                bg="rgba(233,162,59,0.22)"
                fg={BrandColors.warmGold}
              />
              <Text style={styles.bizName}>
                {currentUser?.hostProfile?.businessName || 'Veranda Living Residences'}
              </Text>
              <Text style={styles.bankSub}>
                Payout Bank: {currentUser?.hostProfile?.payoutBankLabel || 'HDFC Bank •••• 4821'}
              </Text>
              <Text style={styles.bankSub}>
                Commission Deducted: {formatInrFromPaise(commissionTotalPaise)} • New Booking Rate:{' '}
                {zeroCommissionDemo ? '₹0 (Demo Config)' : '₹1,000 fixed'}
              </Text>
            </View>
          </View>
        </Card>

        <View style={styles.kpiGrid}>
          <Card onPress={() => router.push('/(host)/listings')} style={styles.kpiCard}>
            <Text style={styles.kpiVal}>{myListings.length}</Text>
            <Text style={styles.kpiLabel}>My Apartments</Text>
          </Card>
          <Card onPress={() => router.push('/(host)/bookings')} style={styles.kpiCard}>
            <Text style={styles.kpiVal}>
              {upcomingArrivals.length}/{activeStays.length}
            </Text>
            <Text style={styles.kpiLabel}>Arrivals / In-House</Text>
          </Card>
          <Card onPress={() => router.push('/(host)/earnings')} style={styles.kpiCard}>
            <Text style={styles.kpiVal}>{formatInrFromPaise(heldPayoutPaise)}</Text>
            <Text style={styles.kpiLabel}>Held Payouts (8h)</Text>
          </Card>
          <Card onPress={() => router.push('/(host)/earnings')} style={styles.kpiCard}>
            <Text style={styles.kpiVal}>{formatInrFromPaise(settledTotalPaise)}</Text>
            <Text style={styles.kpiLabel}>Settled Net</Text>
          </Card>
        </View>

        <View style={styles.quickRow}>
          <Button
            title="Earnings & Payouts"
            variant="gold"
            size="sm"
            icon="wallet-outline"
            onPress={() => router.push('/(host)/earnings')}
            style={{ flex: 1 }}
          />
          <Button
            title={`Inbox (${unreadChats})`}
            variant="outline"
            size="sm"
            icon="chatbubble-outline"
            onPress={() => router.push('/(host)/messages')}
            style={{ flex: 1 }}
          />
        </View>

        <SectionHeader
          title={`Action Queue (${pendingRequests.length + activeStays.length})`}
          actionLabel="All Bookings"
          onAction={() => router.push('/(host)/bookings')}
        />

        {[...pendingRequests, ...activeStays, ...upcomingArrivals].slice(0, 4).map((b) => {
          const meta = getBookingStatusMeta(b.status);
          return (
            <Card
              key={b.id}
              onPress={() =>
                router.push({ pathname: '/(host)/booking/[id]', params: { id: b.id } })
              }
              style={styles.bookingCard}
            >
              <View style={styles.bookingTop}>
                <Text style={styles.bookingRef}>
                  {b.reference} • {b.guestName}
                </Text>
                <Badge label={meta.label} bg={meta.bg} fg={meta.fg} />
              </View>
              <Text style={styles.bookingApt}>{b.apartmentTitle}</Text>
              <Text style={styles.bookingMeta}>
                {formatShortDate(b.checkInDate)} → {formatShortDate(b.checkOutDate)} • Unit:{' '}
                {b.unitCode || 'Unassigned'}
              </Text>
            </Card>
          );
        })}

        <Card onPress={() => router.push('/(host)/reviews')} style={styles.reviewSummary}>
          <View style={styles.bookingTop}>
            <Text style={styles.bookingRef}>Guest Ratings & Reviews</Text>
            <Text style={styles.ratingBadge}>
              ★ {avgReviewRating} ({myReviews.length})
            </Text>
          </View>
          <Text style={styles.bookingMeta}>Tap to read and reply to recent guest reviews.</Text>
        </Card>
      </View>
    </ScreenWrapper>
  );
}

const styles = StyleSheet.create({
  topBar: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    paddingHorizontal: Spacing.lg,
    paddingVertical: Spacing.md,
    backgroundColor: BrandColors.white,
    borderBottomWidth: 1,
    borderBottomColor: SemanticColors.border,
  },
  topActions: { flexDirection: 'row', alignItems: 'center', gap: 10 },
  switchPill: {
    backgroundColor: BrandColors.warmGoldSoft,
    paddingHorizontal: 11,
    paddingVertical: 6,
    borderRadius: Radii.pill,
  },
  switchPillText: { fontSize: 12, fontWeight: '700', color: BrandColors.deepNavy },
  bellBtn: {
    width: 38,
    height: 38,
    borderRadius: 19,
    backgroundColor: SemanticColors.background,
    alignItems: 'center',
    justifyContent: 'center',
    position: 'relative',
  },
  dot: {
    position: 'absolute',
    top: 7,
    right: 7,
    width: 8,
    height: 8,
    borderRadius: 4,
    backgroundColor: SemanticColors.danger,
  },
  wrap: { padding: Spacing.lg, gap: 14 },
  verifyCard: { backgroundColor: BrandColors.deepNavy, borderColor: BrandColors.deepNavy },
  verifyRow: { flexDirection: 'row', alignItems: 'center' },
  bizName: { ...Typography.h2, color: BrandColors.white, marginTop: 8 },
  bankSub: { ...Typography.caption, color: '#CBD5E1', marginTop: 3 },
  kpiGrid: { flexDirection: 'row', flexWrap: 'wrap', gap: 10 },
  kpiCard: { width: '48.4%', padding: Spacing.md },
  kpiVal: { ...Typography.h2, color: BrandColors.deepNavy },
  kpiLabel: { ...Typography.caption, color: SemanticColors.textSecondary, marginTop: 4 },
  quickRow: { flexDirection: 'row', gap: 10 },
  bookingCard: { padding: Spacing.md },
  bookingTop: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center', gap: 8 },
  bookingRef: { ...Typography.bodySemi, color: BrandColors.deepNavy },
  bookingApt: { ...Typography.bodyMedium, color: BrandColors.charcoal, marginTop: 4 },
  bookingMeta: { ...Typography.caption, color: SemanticColors.textSecondary, marginTop: 3 },
  reviewSummary: { padding: Spacing.md },
  ratingBadge: { ...Typography.bodySemi, color: BrandColors.warmGoldDark },
});

