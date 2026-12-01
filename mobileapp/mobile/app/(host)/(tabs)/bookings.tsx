import React, { useMemo, useState } from 'react';
import { View, Text, TouchableOpacity, StyleSheet } from 'react-native';
import { router } from 'expo-router';
import {
  AppHeader,
  Badge,
  Button,
  Card,
  DemoBanner,
  EmptyState,
  InputField,
  ScreenWrapper,
  StatusBanner,
} from '../../../src/components/UI';
import { useAppState } from '../../../src/store/AppStateContext';
import { BrandColors, Radii, SemanticColors, Spacing, Typography } from '../../../src/theme/tokens';
import {
  formatInrFromPaise,
  formatShortDate,
  getBookingStatusMeta,
  isValidIsoDateRange,
} from '../../../src/utils/format';

type HostFilter = 'all' | 'requests' | 'in_house' | 'upcoming' | 'past';

export default function HostBookingsScreen() {
  const {
    bookings,
    apartments,
    currentUser,
    createOfflineWalkInBooking,
    logout,
  } = useAppState();

  const hostId = currentUser?.hostProfile?.id || 'host_01';
  const myListings = apartments.filter((a) => a.hostId === hostId);
  const [filter, setFilter] = useState<HostFilter>('all');
  const [query, setQuery] = useState('');
  const [showWalkIn, setShowWalkIn] = useState(false);
  const [walkAptId, setWalkAptId] = useState(myListings[0]?.id || apartments[0].id);
  const [walkGuest, setWalkGuest] = useState('Karan Mehta');
  const [walkPhone, setWalkPhone] = useState('+91 98451 99001');
  const [walkInDate, setWalkInDate] = useState('2026-12-15');
  const [walkOutDate, setWalkOutDate] = useState('2026-12-16');
  const [walkAmountInr, setWalkAmountInr] = useState('6000');
  const [walkError, setWalkError] = useState<string | undefined>();
  const [notice, setNotice] = useState<string | undefined>();

  const filtered = useMemo(() => {
    return bookings
      .filter((b) => b.hostId === hostId)
      .filter((b) => {
        if (filter === 'requests') return b.status === 'awaiting_host_approval';
        if (filter === 'in_house') return b.status === 'checked_in';
        if (filter === 'upcoming') return ['confirmed', 'awaiting_payment'].includes(b.status);
        if (filter === 'past') return ['checked_out', 'completed', 'cancelled_by_guest', 'declined', 'no_show'].includes(b.status);
        return true;
      })
      .filter((b) => {
        if (!query.trim()) return true;
        return `${b.reference} ${b.guestName} ${b.apartmentTitle}`
          .toLowerCase()
          .includes(query.trim().toLowerCase());
      });
  }, [bookings, hostId, filter, query]);

  return (
    <ScreenWrapper padded={false} keyboardAvoid>
      <DemoBanner
        roleLabel="HOST BOOKINGS"
        onSwitchRole={() => {
          logout();
          router.replace('/(auth)/welcome');
        }}
      />
      <AppHeader
        title="Booking Management"
        subtitle="Requests, arrivals, unit assignment & walk-ins"
        rightAction={
          <Button
            title={showWalkIn ? 'Close' : '+ Walk-In'}
            size="sm"
            variant="outline"
            onPress={() => setShowWalkIn((v) => !v)}
          />
        }
      />

      <View style={styles.wrap}>
        {notice ? (
          <StatusBanner tone="success" message={notice} onDismiss={() => setNotice(undefined)} />
        ) : null}

        {showWalkIn ? (
          <Card style={styles.walkInCard}>
            <Text style={styles.walkTitle}>Add Permitted Offline / Walk-In Booking</Text>
            <View style={styles.tabs}>
              {myListings.map((apt) => (
                <TouchableOpacity
                  key={apt.id}
                  onPress={() => setWalkAptId(apt.id)}
                  style={[styles.tabPill, walkAptId === apt.id && styles.tabPillActive]}
                >
                  <Text style={[styles.tabText, walkAptId === apt.id && styles.tabTextActive]}>
                    {apt.title}
                  </Text>
                </TouchableOpacity>
              ))}
            </View>
            <InputField label="Guest Name" value={walkGuest} onChangeText={setWalkGuest} />
            <InputField
              label="Guest Phone"
              value={walkPhone}
              onChangeText={setWalkPhone}
              keyboardType="phone-pad"
            />
            <View style={{ flexDirection: 'row', gap: 10 }}>
              <View style={{ flex: 1 }}>
                <InputField label="Check-in" value={walkInDate} onChangeText={setWalkInDate} />
              </View>
              <View style={{ flex: 1 }}>
                <InputField label="Check-out" value={walkOutDate} onChangeText={setWalkOutDate} />
              </View>
            </View>
            <InputField
              label="Walk-In Amount (INR)"
              value={walkAmountInr}
              onChangeText={setWalkAmountInr}
              keyboardType="number-pad"
              error={walkError}
            />
            <Button
              title="Record Offline Booking"
              variant="gold"
              onPress={() => {
                if (!walkGuest.trim() || !walkPhone.trim()) {
                  setWalkError('Guest name and phone are required.');
                  return;
                }
                if (!isValidIsoDateRange(walkInDate, walkOutDate)) {
                  setWalkError('Enter valid YYYY-MM-DD dates with Check-out after Check-in.');
                  return;
                }
                setWalkError(undefined);
                const chosenApt = myListings.find((a) => a.id === walkAptId) || myListings[0];
                if (chosenApt) {
                  const created = createOfflineWalkInBooking({
                    apartmentId: chosenApt.id,
                    guestName: walkGuest.trim(),
                    guestPhone: walkPhone.trim(),
                    checkInDate: walkInDate.trim(),
                    checkOutDate: walkOutDate.trim(),
                    grossAmountPaise: Math.max(500, Number(walkAmountInr) || 6000) * 100,
                  });
                  setNotice(`Recorded walk-in booking ${created.reference} for ${created.guestName}.`);
                  setShowWalkIn(false);
                }
              }}
            />
          </Card>
        ) : null}

        <InputField
          placeholder="Search guest name, ref (RV-2026...), or listing"
          value={query}
          onChangeText={setQuery}
        />

        <View style={styles.tabs}>
          {(
            [
              ['all', 'All'],
              ['requests', 'Requests'],
              ['upcoming', 'Arrivals'],
              ['in_house', 'In-House'],
              ['past', 'Past'],
            ] as [HostFilter, string][]
          ).map(([key, label]) => (
            <TouchableOpacity
              key={key}
              onPress={() => setFilter(key)}
              style={[styles.tabPill, filter === key && styles.tabPillActive]}
            >
              <Text style={[styles.tabText, filter === key && styles.tabTextActive]}>{label}</Text>
            </TouchableOpacity>
          ))}
        </View>

        {filtered.length === 0 ? (
          <EmptyState
            icon="receipt-outline"
            title="No matching reservations"
            message="Switch tabs or clear your search filter."
          />
        ) : (
          filtered.map((b) => {
            const meta = getBookingStatusMeta(b.status);
            return (
              <Card
                key={b.id}
                onPress={() =>
                  router.push({ pathname: '/(host)/booking/[id]', params: { id: b.id } })
                }
                style={styles.card}
              >
                <View style={styles.topRow}>
                  <Text style={styles.ref}>
                    {b.reference} {b.isOfflineWalkIn ? '• WALK-IN' : ''}
                  </Text>
                  <Badge label={meta.label} bg={meta.bg} fg={meta.fg} />
                </View>
                <Text style={styles.guest}>{b.guestName}</Text>
                <Text style={styles.apt}>{b.apartmentTitle}</Text>
                <View style={styles.bottomRow}>
                  <Text style={styles.meta}>
                    {formatShortDate(b.checkInDate)} → {formatShortDate(b.checkOutDate)} •{' '}
                    {b.unitCode || 'Assign Unit'}
                  </Text>
                  <Text style={styles.amount}>{formatInrFromPaise(b.grossAmountPaise)}</Text>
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
  wrap: { padding: Spacing.lg, gap: 10 },
  walkInCard: { marginBottom: 6, backgroundColor: BrandColors.warmGoldSoft },
  walkTitle: { ...Typography.h3, color: BrandColors.deepNavy, marginBottom: 8 },
  tabs: { flexDirection: 'row', flexWrap: 'wrap', gap: 8, marginBottom: 6 },
  tabPill: {
    paddingHorizontal: 12,
    paddingVertical: 7,
    borderRadius: Radii.pill,
    backgroundColor: BrandColors.white,
    borderWidth: 1,
    borderColor: SemanticColors.borderStrong,
  },
  tabPillActive: { backgroundColor: BrandColors.deepNavy, borderColor: BrandColors.deepNavy },
  tabText: { fontSize: 12, fontWeight: '700', color: BrandColors.deepNavy },
  tabTextActive: { color: BrandColors.white },
  card: { padding: Spacing.md, gap: 4 },
  topRow: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center' },
  ref: { ...Typography.caption, color: SemanticColors.textMuted, fontWeight: '700' },
  guest: { ...Typography.h3, color: BrandColors.deepNavy },
  apt: { ...Typography.body, color: SemanticColors.textSecondary },
  bottomRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    marginTop: 6,
    paddingTop: 6,
    borderTopWidth: 1,
    borderTopColor: SemanticColors.border,
  },
  meta: { ...Typography.caption, color: SemanticColors.textSecondary },
  amount: { ...Typography.bodySemi, color: BrandColors.deepNavy },
});

