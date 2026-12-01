import React, { useState } from 'react';
import { View, Text, TouchableOpacity, StyleSheet } from 'react-native';
import { router, useLocalSearchParams } from 'expo-router';
import {
  AppHeader,
  Badge,
  Button,
  Card,
  DemoBanner,
  Divider,
  ScreenWrapper,
  StatusBanner,
} from '../../../src/components/UI';
import { useAppState } from '../../../src/store/AppStateContext';
import { BrandColors, Radii, SemanticColors, Spacing, Typography } from '../../../src/theme/tokens';
import {
  formatDateTime,
  formatFullDate,
  formatInrFromPaise,
  getBookingStatusMeta,
  getSettlementStatusMeta,
} from '../../../src/utils/format';

export default function HostBookingDetailScreen() {
  const { id } = useLocalSearchParams<{ id: string }>();
  const {
    bookings,
    apartments,
    respondToBookingRequest,
    assignUnitToBooking,
    verifyCheckIn,
    verifyCheckOut,
    markNoShow,
    startConversationForBooking,
  } = useAppState();
  const [notice, setNotice] = useState<string | undefined>();

  const booking = bookings.find((b) => b.id === id);
  const apt = apartments.find((a) => a.id === booking?.apartmentId);

  if (!booking || !apt) {
    return (
      <ScreenWrapper>
        <AppHeader title="Reservation" onBack={() => router.back()} />
        <Text style={{ padding: 20 }}>Booking not found.</Text>
      </ScreenWrapper>
    );
  }

  const bMeta = getBookingStatusMeta(booking.status);
  const sMeta = getSettlementStatusMeta(booking.settlementStatus);

  return (
    <ScreenWrapper>
      <DemoBanner roleLabel="HOST STAY OPS" note="Unit assignment, arrival & checkout timestamps" />
      <AppHeader
        title={booking.reference}
        subtitle={`${booking.guestName} • ${booking.apartmentTitle}`}
        onBack={() => router.back()}
      />

      <View style={styles.wrap}>
        {notice ? (
          <StatusBanner tone="success" message={notice} onDismiss={() => setNotice(undefined)} />
        ) : null}

        <Card>
          <View style={styles.badges}>
            <Badge label={bMeta.label} bg={bMeta.bg} fg={bMeta.fg} />
            <Badge label={`Payout: ${sMeta.label}`} bg={sMeta.bg} fg={sMeta.fg} />
          </View>
          <Text style={styles.guestName}>{booking.guestName}</Text>
          <Text style={styles.meta}>
            {booking.guestEmail} • {booking.guestPhone}
          </Text>
          <Text style={styles.meta}>
            {formatFullDate(booking.checkInDate)} → {formatFullDate(booking.checkOutDate)} ({booking.nights}{' '}
            nights) • {booking.adults} adults
          </Text>
          {booking.specialRequests ? (
            <Text style={styles.reqNote}>Guest Note: “{booking.specialRequests}”</Text>
          ) : null}

          <Divider />
          <View style={styles.finRow}>
            <Text style={styles.finLabel}>Guest Paid (Gross)</Text>
            <Text style={styles.finVal}>{formatInrFromPaise(booking.grossAmountPaise)}</Text>
          </View>
          <View style={styles.finRow}>
            <Text style={styles.finLabel}>Platform Commission</Text>
            <Text style={styles.finVal}>-{formatInrFromPaise(booking.commissionPaise)}</Text>
          </View>
          <View style={styles.finRow}>
            <Text style={styles.finNetLabel}>Host Payable (Net)</Text>
            <Text style={styles.finNetVal}>{formatInrFromPaise(booking.hostPayablePaise)}</Text>
          </View>
        </Card>

        {booking.status === 'awaiting_host_approval' ? (
          <Card style={styles.reqCard}>
            <Text style={styles.sectionTitle}>Pending Request to Book</Text>
            <Text style={styles.meta}>
              Accepting notifies the guest and opens their payment window.
            </Text>
            <View style={styles.btnRow}>
              <Button
                title="Decline"
                variant="danger"
                onPress={() => {
                  respondToBookingRequest(booking.id, 'decline');
                  setNotice('Booking request declined and inventory released.');
                }}
                style={{ flex: 1 }}
              />
              <Button
                title="Accept Request"
                variant="gold"
                onPress={() => {
                  respondToBookingRequest(booking.id, 'accept');
                  setNotice('Request accepted — guest notified to complete payment.');
                }}
                style={{ flex: 1 }}
              />
            </View>
          </Card>
        ) : null}

        <Card>
          <Text style={styles.sectionTitle}>Assign Physical Apartment Unit</Text>
          <View style={styles.unitPills}>
            {apt.units.map((u) => {
              const selected = booking.unitId === u.id;
              return (
                <TouchableOpacity
                  key={u.id}
                  onPress={() => {
                    assignUnitToBooking(booking.id, u.id);
                    setNotice(`Assigned physical unit ${u.unitCode}.`);
                  }}
                  style={[styles.unitChip, selected && styles.unitChipActive]}
                >
                  <Text style={[styles.unitText, selected && styles.unitTextActive]}>
                    {u.unitCode}
                  </Text>
                </TouchableOpacity>
              );
            })}
          </View>
        </Card>

        <Card style={styles.opsCard}>
          <Text style={styles.sectionTitle}>Guest Stay Verification (Timestamps)</Text>
          <Text style={styles.meta}>
            Check-in: {booking.checkInVerifiedAt ? formatDateTime(booking.checkInVerifiedAt) : 'Not verified yet'}
          </Text>
          <Text style={styles.meta}>
            Check-out: {booking.checkOutVerifiedAt ? formatDateTime(booking.checkOutVerifiedAt) : 'Not verified yet'}
          </Text>
          {booking.settlementEligibleAt ? (
            <Text style={styles.eligibleText}>
              8h Settlement Eligible: {formatDateTime(booking.settlementEligibleAt)}
            </Text>
          ) : null}

          <View style={styles.opsBtns}>
            {booking.status === 'confirmed' ? (
              <>
                <Button
                  title="Verify Guest Arrival (Check-In)"
                  variant="primary"
                  onPress={() => {
                    verifyCheckIn(booking.id);
                    setNotice('Guest check-in timestamp verified.');
                  }}
                />
                <Button
                  title="Mark No-Show"
                  variant="outline"
                  onPress={() => {
                    markNoShow(booking.id);
                    setNotice('Booking marked as No-Show.');
                  }}
                />
              </>
            ) : null}

            {booking.status === 'checked_in' ? (
              <Button
                title="Verify Departure (Check-Out & Start 8h Timer)"
                variant="gold"
                onPress={() => {
                  verifyCheckOut(booking.id);
                  setNotice('Check-out verified! 8-hour settlement countdown started.');
                }}
              />
            ) : null}

            {booking.status === 'checked_out' ? (
              <Button
                title="View Checkout + 8h Settlement in Earnings"
                variant="outline"
                onPress={() => router.push('/(host)/earnings')}
              />
            ) : null}
          </View>
        </Card>

        <Button
          title={`Message ${booking.guestName}`}
          variant="outline"
          icon="chatbubble-outline"
          onPress={() => {
            const cid = startConversationForBooking(booking.id);
            router.push({ pathname: '/(host)/chat/[id]', params: { id: cid } });
          }}
        />
      </View>
    </ScreenWrapper>
  );
}

const styles = StyleSheet.create({
  wrap: { paddingTop: Spacing.md, gap: 14 },
  badges: { flexDirection: 'row', flexWrap: 'wrap', gap: 8, marginBottom: 8 },
  guestName: { ...Typography.h2, color: BrandColors.deepNavy },
  meta: { ...Typography.caption, color: SemanticColors.textSecondary, marginTop: 3 },
  reqNote: {
    ...Typography.caption,
    color: BrandColors.deepNavy,
    marginTop: 8,
    backgroundColor: BrandColors.ivory,
    padding: 8,
    borderRadius: Radii.sm,
  },
  finRow: { flexDirection: 'row', justifyContent: 'space-between', paddingVertical: 3 },
  finLabel: { ...Typography.body, color: SemanticColors.textSecondary },
  finVal: { ...Typography.bodySemi, color: BrandColors.deepNavy },
  finNetLabel: { ...Typography.h3, color: BrandColors.deepNavy, marginTop: 4 },
  finNetVal: { ...Typography.h2, color: SemanticColors.success, marginTop: 4 },
  reqCard: { gap: 10, borderColor: BrandColors.warmGold },
  sectionTitle: { ...Typography.h3, color: BrandColors.deepNavy, marginBottom: 6 },
  btnRow: { flexDirection: 'row', gap: 10 },
  unitPills: { flexDirection: 'row', flexWrap: 'wrap', gap: 8 },
  unitChip: {
    paddingHorizontal: 12,
    paddingVertical: 8,
    borderRadius: Radii.md,
    borderWidth: 1,
    borderColor: SemanticColors.borderStrong,
    backgroundColor: BrandColors.white,
  },
  unitChipActive: { backgroundColor: BrandColors.deepNavy, borderColor: BrandColors.deepNavy },
  unitText: { fontSize: 12, fontWeight: '700', color: BrandColors.deepNavy },
  unitTextActive: { color: BrandColors.warmGold },
  opsCard: { gap: 4 },
  eligibleText: { ...Typography.caption, color: SemanticColors.info, fontWeight: '700', marginTop: 4 },
  opsBtns: { gap: 8, marginTop: 10 },
});
