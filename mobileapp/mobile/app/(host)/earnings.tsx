import React, { useState } from 'react';
import { View, Text, Switch, StyleSheet } from 'react-native';
import { router } from 'expo-router';
import {
  AppHeader,
  Badge,
  Button,
  Card,
  DemoBanner,
  Divider,
  ScreenWrapper,
  StatusBanner,
} from '../../src/components/UI';
import { useAppState } from '../../src/store/AppStateContext';
import { BrandColors, Radii, SemanticColors, Spacing, Typography } from '../../src/theme/tokens';
import {
  formatDateTime,
  formatInrFromPaise,
  getSettlementStatusMeta,
} from '../../src/utils/format';

export default function HostEarningsScreen() {
  const {
    bookings,
    currentUser,
    zeroCommissionDemo,
    setZeroCommissionDemo,
    advanceDemoSettlementClock8h,
  } = useAppState();
  const [notice, setNotice] = useState<string | undefined>();

  const hostId = currentUser?.hostProfile?.id || 'host_01';
  const paidHostBookings = bookings.filter(
    (b) => b.hostId === hostId && b.paymentStatus === 'captured'
  );

  const grossTotal = paidHostBookings.reduce((s, b) => s + b.grossAmountPaise, 0);
  const commissionTotal = paidHostBookings.reduce((s, b) => s + b.commissionPaise, 0);
  const heldTotal = paidHostBookings
    .filter((b) => b.settlementStatus !== 'settled')
    .reduce((s, b) => s + b.hostPayablePaise, 0);
  const settledTotal = paidHostBookings
    .filter((b) => b.settlementStatus === 'settled')
    .reduce((s, b) => s + b.hostPayablePaise, 0);

  return (
    <ScreenWrapper padded={false}>
      <DemoBanner
        roleLabel="HOST EARNINGS"
        note="Checkout + 8h automated settlement • Mock Route Adapter"
      />
      <AppHeader
        title="Earnings & Settlements"
        subtitle="Booking-wise ledger, commission & Route payouts"
        onBack={() => router.back()}
      />

      <View style={styles.wrap}>
        {notice ? (
          <StatusBanner tone="success" message={notice} onDismiss={() => setNotice(undefined)} />
        ) : null}

        <Card style={styles.summaryCard}>
          <Text style={styles.summaryLabel}>Net Host Earnings Overview</Text>
          <Text style={styles.summaryHero}>{formatInrFromPaise(heldTotal + settledTotal)}</Text>
          <View style={styles.summaryGrid}>
            <View>
              <Text style={styles.miniLabel}>Gross Collected</Text>
              <Text style={styles.miniVal}>{formatInrFromPaise(grossTotal)}</Text>
            </View>
            <View>
              <Text style={styles.miniLabel}>Commission</Text>
              <Text style={styles.miniVal}>-{formatInrFromPaise(commissionTotal)}</Text>
            </View>
            <View>
              <Text style={styles.miniLabel}>Held (8h Window)</Text>
              <Text style={[styles.miniVal, { color: BrandColors.warmGold }]}>
                {formatInrFromPaise(heldTotal)}
              </Text>
            </View>
          </View>
          <Divider />
          <Text style={styles.bankNote}>
            Settlement Account: {currentUser?.hostProfile?.payoutBankLabel || 'HDFC Bank •••• 4821'}
          </Text>
          <Text style={styles.ruleNote}>
            Automated Rule: Payout initiates 8 hours after verified check-out (e.g. 11:00 AM → 7:00 PM),
            subject to no blocking disputes/refunds.
          </Text>
        </Card>

        <Card>
          <View style={styles.toggleRow}>
            <View style={{ flex: 1 }}>
              <View style={{ flexDirection: 'row', alignItems: 'center', gap: 8, flexWrap: 'wrap' }}>
                <Text style={styles.toggleTitle}>Demo Config: ₹0 Commission Mode</Text>
                <Badge
                  label={zeroCommissionDemo ? '₹0 ACTIVE' : '₹1,000 DEFAULT'}
                  bg={zeroCommissionDemo ? SemanticColors.successSoft : BrandColors.warmGoldSoft}
                  fg={zeroCommissionDemo ? SemanticColors.success : BrandColors.warmGoldDark}
                />
              </View>
              <Text style={styles.toggleSub}>
                Default Option 1 fixed commission is ₹1,000/booking; ₹0 is supported via protected backend config.
              </Text>
            </View>
            <Switch
              value={zeroCommissionDemo}
              onValueChange={(val) => {
                setZeroCommissionDemo(val);
                setNotice(
                  val
                    ? '₹0 Commission Demo Mode enabled for new bookings.'
                    : 'Default ₹1,000 fixed commission restored for new bookings.'
                );
              }}
              trackColor={{ false: '#CBD5E1', true: BrandColors.warmGold }}
              thumbColor={BrandColors.deepNavy}
            />
          </View>
        </Card>

        {paidHostBookings.map((b) => {
          const sMeta = getSettlementStatusMeta(b.settlementStatus);
          return (
            <Card key={b.id} style={styles.txCard}>
              <View style={styles.topRow}>
                <Text style={styles.ref}>
                  {b.reference} • {b.guestName}
                </Text>
                <Badge label={sMeta.label} bg={sMeta.bg} fg={sMeta.fg} />
              </View>
              <Text style={styles.apt}>{b.apartmentTitle}</Text>
              <Divider />
              <View style={styles.finLine}>
                <Text style={styles.finLabel}>Gross Booking Amount</Text>
                <Text style={styles.finVal}>{formatInrFromPaise(b.grossAmountPaise)}</Text>
              </View>
              <View style={styles.finLine}>
                <Text style={styles.finLabel}>Platform Commission</Text>
                <Text style={styles.finVal}>-{formatInrFromPaise(b.commissionPaise)}</Text>
              </View>
              <View style={styles.finLine}>
                <Text style={styles.finNetLabel}>Host Payable</Text>
                <Text style={styles.finNetVal}>{formatInrFromPaise(b.hostPayablePaise)}</Text>
              </View>
              {b.checkOutVerifiedAt ? (
                <Text style={styles.timeMeta}>
                  Checkout verified: {formatDateTime(b.checkOutVerifiedAt)}
                </Text>
              ) : null}
              {b.holdReason ? <Text style={styles.holdReason}>{b.holdReason}</Text> : null}

              {b.status === 'checked_out' && b.settlementStatus !== 'settled' ? (
                <Button
                  title="Demo: Advance Clock +8h & Settle Payout"
                  variant="gold"
                  size="sm"
                  onPress={() => {
                    advanceDemoSettlementClock8h(b.id);
                    setNotice(
                      `Settled ${formatInrFromPaise(b.hostPayablePaise)} for ${b.reference} via Route Mock.`
                    );
                  }}
                  style={{ marginTop: 10 }}
                />
              ) : null}
              <Button
                title="Open Booking & Stay Ops"
                variant="outline"
                size="sm"
                onPress={() =>
                  router.push({ pathname: '/(host)/booking/[id]', params: { id: b.id } })
                }
                style={{ marginTop: 8 }}
              />
            </Card>
          );
        })}
      </View>
    </ScreenWrapper>
  );
}

const styles = StyleSheet.create({
  wrap: { padding: Spacing.lg, gap: 14 },
  summaryCard: { backgroundColor: BrandColors.deepNavy, borderColor: BrandColors.deepNavy },
  summaryLabel: { ...Typography.caption, color: '#CBD5E1' },
  summaryHero: { ...Typography.hero, color: BrandColors.white, marginTop: 4 },
  summaryGrid: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    marginTop: 14,
  },
  miniLabel: { fontSize: 11, color: '#CBD5E1' },
  miniVal: { ...Typography.h3, color: BrandColors.white, marginTop: 2 },
  bankNote: { ...Typography.caption, color: BrandColors.warmGold, fontWeight: '700' },
  ruleNote: { ...Typography.caption, color: '#CBD5E1', marginTop: 4 },
  toggleRow: { flexDirection: 'row', alignItems: 'center', gap: 12 },
  toggleTitle: { ...Typography.bodySemi, color: BrandColors.deepNavy },
  toggleSub: { ...Typography.caption, color: SemanticColors.textSecondary, marginTop: 2 },
  txCard: { padding: Spacing.md },
  topRow: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center' },
  ref: { ...Typography.bodySemi, color: BrandColors.deepNavy },
  apt: { ...Typography.caption, color: SemanticColors.textSecondary, marginTop: 2 },
  finLine: { flexDirection: 'row', justifyContent: 'space-between', paddingVertical: 2 },
  finLabel: { ...Typography.body, color: SemanticColors.textSecondary },
  finVal: { ...Typography.bodySemi, color: BrandColors.deepNavy },
  finNetLabel: { ...Typography.h3, color: BrandColors.deepNavy, marginTop: 3 },
  finNetVal: { ...Typography.h3, color: SemanticColors.success, marginTop: 3 },
  timeMeta: { ...Typography.caption, color: SemanticColors.info, marginTop: 6 },
  holdReason: {
    ...Typography.caption,
    color: BrandColors.deepNavy,
    backgroundColor: SemanticColors.background,
    padding: 8,
    borderRadius: Radii.sm,
    marginTop: 6,
  },
});

