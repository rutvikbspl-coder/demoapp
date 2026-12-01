import React, { useEffect, useState } from 'react';
import { View, Text, TouchableOpacity, StyleSheet } from 'react-native';
import { router } from 'expo-router';
import {
  AppHeader,
  Button,
  Card,
  DemoBanner,
  InputField,
  ScreenWrapper,
  StatusBanner,
  Stepper,
} from '../../../src/components/UI';
import { useAppState } from '../../../src/store/AppStateContext';
import { BrandColors, Radii, SemanticColors, Spacing, Typography } from '../../../src/theme/tokens';
import { formatInrFromPaise } from '../../../src/utils/format';

const SAMPLE_DAYS = Array.from({ length: 14 }, (_, idx) => {
  const day = idx + 1;
  return `2026-12-${String(day).padStart(2, '0')}`;
});

export default function HostCalendarScreen() {
  const {
    apartments,
    currentUser,
    toggleCalendarDayBlock,
    updateApartmentRates,
    logout,
  } = useAppState();

  const hostId = currentUser?.hostProfile?.id || 'host_01';
  const myListings = apartments.filter((a) => a.hostId === hostId);
  const [selectedAptId, setSelectedAptId] = useState(myListings[0]?.id || apartments[0].id);
  const apt = myListings.find((a) => a.id === selectedAptId) || myListings[0] || apartments[0];

  const [nightlyInr, setNightlyInr] = useState(String(Math.round(apt.nightlyRatePaise / 100)));
  const [weekendInr, setWeekendInr] = useState(String(Math.round(apt.weekendRatePaise / 100)));
  const [cleaningInr, setCleaningInr] = useState(String(Math.round(apt.cleaningFeePaise / 100)));
  const [minNights, setMinNights] = useState(apt.minNights);
  const [savedFlag, setSavedFlag] = useState(false);
  const [calNotice, setCalNotice] = useState<string | undefined>();

  useEffect(() => {
    setNightlyInr(String(Math.round(apt.nightlyRatePaise / 100)));
    setWeekendInr(String(Math.round(apt.weekendRatePaise / 100)));
    setCleaningInr(String(Math.round(apt.cleaningFeePaise / 100)));
    setMinNights(apt.minNights);
    setSavedFlag(false);
  }, [apt.id, apt.nightlyRatePaise, apt.weekendRatePaise, apt.cleaningFeePaise, apt.minNights]);

  const selectListing = (id: string) => {
    setSelectedAptId(id);
    setCalNotice(undefined);
    setSavedFlag(false);
  };

  return (
    <ScreenWrapper padded={false} keyboardAvoid>
      <DemoBanner
        roleLabel="HOST CALENDAR"
        onSwitchRole={() => {
          logout();
          router.replace('/(auth)/welcome');
        }}
      />
      <AppHeader
        title="Calendar & Pricing"
        subtitle="Tap dates to block/unblock • Edit seasonal & weekend rates"
      />

      <View style={styles.wrap}>
        {calNotice ? (
          <StatusBanner tone="info" message={calNotice} onDismiss={() => setCalNotice(undefined)} />
        ) : null}

        <View style={styles.aptPills}>
          {myListings.map((item) => (
            <TouchableOpacity
              key={item.id}
              onPress={() => selectListing(item.id)}
              style={[styles.pill, item.id === apt.id && styles.pillActive]}
            >
              <Text style={[styles.pillText, item.id === apt.id && styles.pillTextActive]}>
                {item.title}
              </Text>
            </TouchableOpacity>
          ))}
        </View>

        <Card>
          <Text style={styles.cardTitle}>December 2026 Availability (Tap to Block/Unblock)</Text>
          <View style={styles.legendRow}>
            <Text style={styles.legend}>■ Available</Text>
            <Text style={[styles.legend, { color: SemanticColors.info }]}>■ Booked</Text>
            <Text style={[styles.legend, { color: SemanticColors.danger }]}>■ Blocked</Text>
          </View>
          <View style={styles.grid}>
            {SAMPLE_DAYS.map((date) => {
              const ov = apt.calendarOverrides[date];
              const status = ov?.status || 'available';
              const bg =
                status === 'booked'
                  ? SemanticColors.infoSoft
                  : status === 'blocked'
                  ? SemanticColors.dangerSoft
                  : BrandColors.ivory;
              const border =
                status === 'booked'
                  ? SemanticColors.info
                  : status === 'blocked'
                  ? SemanticColors.danger
                  : SemanticColors.borderStrong;
              return (
                <TouchableOpacity
                  key={date}
                  disabled={status === 'booked'}
                  onPress={() => {
                    toggleCalendarDayBlock(apt.id, date);
                    setCalNotice(
                      status === 'blocked'
                        ? `Unblocked ${date} for ${apt.title}.`
                        : `Blocked ${date} for ${apt.title} (unavailable in Guest Search/Quote).`
                    );
                  }}
                  style={[styles.dayCell, { backgroundColor: bg, borderColor: border }]}
                >
                  <Text style={styles.dayNum}>{date.slice(-2)}</Text>
                  <Text style={styles.dayStatus}>
                    {status === 'booked' ? 'BKD' : status === 'blocked' ? 'BLK' : formatInrFromPaise(apt.nightlyRatePaise)}
                  </Text>
                </TouchableOpacity>
              );
            })}
          </View>
        </Card>

        <Card>
          <Text style={styles.cardTitle}>Rates & Stay Rules</Text>
          <View style={styles.row}>
            <View style={{ flex: 1 }}>
              <InputField
                label="Base Nightly (₹)"
                value={nightlyInr}
                onChangeText={(txt) => {
                  setNightlyInr(txt);
                  setSavedFlag(false);
                }}
                keyboardType="number-pad"
              />
            </View>
            <View style={{ flex: 1 }}>
              <InputField
                label="Weekend Rate (₹)"
                value={weekendInr}
                onChangeText={(txt) => {
                  setWeekendInr(txt);
                  setSavedFlag(false);
                }}
                keyboardType="number-pad"
              />
            </View>
          </View>
          <InputField
            label="Cleaning Fee (₹)"
            value={cleaningInr}
            onChangeText={(txt) => {
              setCleaningInr(txt);
              setSavedFlag(false);
            }}
            keyboardType="number-pad"
          />
          <Stepper
            label="Minimum Stay (nights)"
            value={minNights}
            min={1}
            max={14}
            onChange={(v) => {
              setMinNights(v);
              setSavedFlag(false);
            }}
          />
          <Button
            title={savedFlag ? '✓ Rates Updated' : 'Save Pricing & Rules'}
            variant="gold"
            onPress={() => {
              updateApartmentRates(
                apt.id,
                (Number(nightlyInr) || 4000) * 100,
                (Number(weekendInr) || 4600) * 100,
                (Number(cleaningInr) || 0) * 100,
                minNights
              );
              setSavedFlag(true);
            }}
          />
        </Card>
      </View>
    </ScreenWrapper>
  );
}

const styles = StyleSheet.create({
  wrap: { padding: Spacing.lg, gap: 14 },
  aptPills: { flexDirection: 'row', flexWrap: 'wrap', gap: 8 },
  pill: {
    paddingHorizontal: 12,
    paddingVertical: 8,
    borderRadius: Radii.pill,
    backgroundColor: BrandColors.white,
    borderWidth: 1,
    borderColor: SemanticColors.borderStrong,
  },
  pillActive: { backgroundColor: BrandColors.deepNavy, borderColor: BrandColors.deepNavy },
  pillText: { fontSize: 12, fontWeight: '700', color: BrandColors.deepNavy },
  pillTextActive: { color: BrandColors.white },
  cardTitle: { ...Typography.h3, color: BrandColors.deepNavy, marginBottom: 8 },
  legendRow: { flexDirection: 'row', gap: 14, marginBottom: 10 },
  legend: { ...Typography.caption, color: SemanticColors.textSecondary },
  grid: { flexDirection: 'row', flexWrap: 'wrap', gap: 8 },
  dayCell: {
    width: '22.8%',
    paddingVertical: 10,
    paddingHorizontal: 4,
    borderRadius: Radii.sm,
    borderWidth: 1,
    alignItems: 'center',
  },
  dayNum: { ...Typography.bodySemi, color: BrandColors.deepNavy },
  dayStatus: { fontSize: 10, fontWeight: '700', color: SemanticColors.textSecondary, marginTop: 2 },
  row: { flexDirection: 'row', gap: 10 },
});

