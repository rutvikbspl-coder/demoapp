import React, { useState } from 'react';
import { View, Text, TouchableOpacity, StyleSheet } from 'react-native';
import { router } from 'expo-router';
import { Ionicons } from '@expo/vector-icons';
import { RoamverlyWordmark } from '../../src/components/RoamverlyLogo';
import { Badge, Button, Card, ScreenWrapper, StatusBanner } from '../../src/components/UI';
import { useAppState } from '../../src/store/AppStateContext';
import {
  BrandColors,
  BrandMeta,
  Radii,
  SemanticColors,
  Spacing,
  Typography,
} from '../../src/theme/tokens';

export default function WelcomeScreen() {
  const { loginAsDemoRole, appMode, setAppMode, resetDemoData, apartments, bookings } = useAppState();
  const [resetNotice, setResetNotice] = useState(false);

  const handleDemo = (role: 'guest' | 'host' | 'admin') => {
    setAppMode('demo');
    loginAsDemoRole(role);
    if (role === 'guest') router.replace('/(guest)/explore');
    else if (role === 'host') router.replace('/(host)/dashboard');
    else router.replace('/(admin)/payments');
  };

  return (
    <ScreenWrapper>
      <View style={styles.heroCard}>
        <RoamverlyWordmark size="lg" showTagline inverted />
        <Text style={styles.heroHeadline}>
          Curated serviced apartments, seamless bookings & transparent stays.
        </Text>
        <View style={styles.statsRow}>
          <View style={styles.statPill}>
            <Text style={styles.statText}>{apartments.length} Demo Stays</Text>
          </View>
          <View style={styles.statPill}>
            <Text style={styles.statText}>{bookings.length} Sample Bookings</Text>
          </View>
          <View style={styles.statPill}>
            <Text style={styles.statText}>3 Roles Ready</Text>
          </View>
        </View>
        <View style={styles.modeSwitchRow}>
          <TouchableOpacity
            onPress={() => setAppMode('demo')}
            style={[styles.modeChip, appMode === 'demo' && styles.modeChipActive]}
          >
            <Text style={[styles.modeChipText, appMode === 'demo' && styles.modeChipTextActive]}>
              Demo Data Mode
            </Text>
          </TouchableOpacity>
          <TouchableOpacity
            onPress={() => setAppMode('live')}
            style={[styles.modeChip, appMode === 'live' && styles.modeChipActive]}
          >
            <Text style={[styles.modeChipText, appMode === 'live' && styles.modeChipTextActive]}>
              Live Backend API
            </Text>
          </TouchableOpacity>
        </View>
      </View>

      {resetNotice ? (
        <View style={{ marginBottom: Spacing.md }}>
          <StatusBanner
            tone="success"
            message="All demo apartments, bookings, chats, and settlements have been reset to defaults."
            onDismiss={() => setResetNotice(false)}
          />
        </View>
      ) : null}

      <View style={styles.section}>
        <Button
          title="Continue with Email OTP"
          icon="mail-outline"
          variant="gold"
          size="lg"
          onPress={() => router.push('/(auth)/login')}
        />
        <Text style={styles.emailNote}>
          {appMode === 'demo'
            ? 'Demo OTP uses code 123456 with profile setup & Guest-to-Host onboarding.'
            : 'Email OTP authentication via Brevo API. Connect your local/staging backend.'}
        </Text>
      </View>

      <View style={styles.demoHeader}>
        <Text style={styles.demoTitle}>Role-Specific Demo Login</Text>
        <View style={styles.demoBadge}>
          <Text style={styles.demoBadgeText}>INTERACTIVE DEMO</Text>
        </View>
      </View>
      <Text style={styles.demoSubtitle}>
        Tap any role below to launch all screens and buttons with isolated demo data.
      </Text>

      <Card onPress={() => handleDemo('guest')} style={styles.roleCard}>
        <View style={styles.roleRow}>
          <View style={[styles.roleIcon, { backgroundColor: BrandColors.deepNavy }]}>
            <Ionicons name="compass-outline" size={22} color={BrandColors.warmGold} />
          </View>
          <View style={styles.roleBody}>
            <View style={styles.roleTopLine}>
              <Text style={styles.roleName}>Demo Guest — Aarav Kulkarni</Text>
              <Badge label="GUEST" bg={BrandColors.warmGoldSoft} fg={BrandColors.warmGoldDark} />
            </View>
            <Text style={styles.roleDesc}>
              Explore & search (List/Map), save collections, book with promo ROAM500, Razorpay demo checkout, check-in guide, cancel/refund & review.
            </Text>
          </View>
          <Ionicons name="chevron-forward" size={20} color={SemanticColors.textMuted} />
        </View>
      </Card>

      <Card onPress={() => handleDemo('host')} style={styles.roleCard}>
        <View style={styles.roleRow}>
          <View style={[styles.roleIcon, { backgroundColor: BrandColors.warmGoldSoft }]}>
            <Ionicons name="key-outline" size={22} color={BrandColors.deepNavy} />
          </View>
          <View style={styles.roleBody}>
            <View style={styles.roleTopLine}>
              <Text style={styles.roleName}>Demo Host — Meera Nair</Text>
              <Badge label="HOST" bg={SemanticColors.infoSoft} fg={SemanticColors.info} />
            </View>
            <Text style={styles.roleDesc}>
              Listings & unit mapping, calendar blocks & pricing, accept/decline requests, walk-in bookings, check-in/out & Checkout+8h payouts.
            </Text>
          </View>
          <Ionicons name="chevron-forward" size={20} color={SemanticColors.textMuted} />
        </View>
      </Card>

      <Card onPress={() => handleDemo('admin')} style={styles.roleCard}>
        <View style={styles.roleRow}>
          <View style={[styles.roleIcon, { backgroundColor: '#E7ECF3' }]}>
            <Ionicons name="lock-closed-outline" size={22} color={BrandColors.deepNavy} />
          </View>
          <View style={styles.roleBody}>
            <View style={styles.roleTopLine}>
              <Text style={styles.roleName}>Demo Admin — Finance Viewer</Text>
              <Badge label="READ-ONLY" bg={SemanticColors.surfaceMuted} fg={BrandColors.deepNavy} />
            </View>
            <Text style={styles.roleDesc}>
              Option 1 read-only payment KPIs, status filters, ledger breakdown & provider IDs. Zero mutation controls.
            </Text>
          </View>
          <Ionicons name="chevron-forward" size={20} color={SemanticColors.textMuted} />
        </View>
      </Card>

      <Button
        title="Reset Demo Data to Defaults"
        variant="outline"
        size="sm"
        icon="refresh-outline"
        onPress={() => {
          resetDemoData();
          setResetNotice(true);
        }}
        style={{ marginTop: 4 }}
      />

      <Text style={styles.footerLegal}>
        {BrandMeta.name} ({BrandMeta.pronunciation}) • Provisional brand pending trademark clearance.
      </Text>
    </ScreenWrapper>
  );
}

const styles = StyleSheet.create({
  heroCard: {
    backgroundColor: BrandColors.deepNavy,
    borderRadius: Radii.xl,
    padding: Spacing.xl,
    marginBottom: Spacing.xl,
  },
  heroHeadline: {
    ...Typography.h2,
    color: BrandColors.ivory,
    marginTop: Spacing.lg,
    lineHeight: 25,
  },
  statsRow: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: 8,
    marginTop: Spacing.md,
  },
  statPill: {
    backgroundColor: 'rgba(248,247,242,0.1)',
    paddingHorizontal: 10,
    paddingVertical: 4,
    borderRadius: Radii.pill,
  },
  statText: {
    color: BrandColors.ivory,
    fontSize: 11,
    fontWeight: '600',
  },
  modeSwitchRow: {
    flexDirection: 'row',
    gap: 8,
    marginTop: Spacing.md,
  },
  modeChip: {
    paddingHorizontal: 12,
    paddingVertical: 6,
    borderRadius: Radii.pill,
    backgroundColor: 'rgba(255,255,255,0.12)',
  },
  modeChipActive: {
    backgroundColor: BrandColors.warmGold,
  },
  modeChipText: {
    color: BrandColors.ivory,
    fontSize: 11,
    fontWeight: '700',
  },
  modeChipTextActive: {
    color: BrandColors.deepNavy,
  },
  section: {
    marginBottom: Spacing.xl,
  },
  emailNote: {
    ...Typography.caption,
    color: SemanticColors.textSecondary,
    marginTop: 8,
    textAlign: 'center',
  },
  demoHeader: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    marginBottom: 4,
  },
  demoTitle: {
    ...Typography.h2,
    color: BrandColors.deepNavy,
  },
  demoBadge: {
    backgroundColor: BrandColors.warmGoldSoft,
    paddingHorizontal: 8,
    paddingVertical: 3,
    borderRadius: Radii.pill,
  },
  demoBadgeText: {
    color: BrandColors.warmGoldDark,
    fontSize: 10,
    fontWeight: '800',
  },
  demoSubtitle: {
    ...Typography.body,
    color: SemanticColors.textSecondary,
    marginBottom: Spacing.md,
  },
  roleCard: {
    marginBottom: Spacing.md,
    padding: Spacing.md,
  },
  roleRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 12,
  },
  roleIcon: {
    width: 46,
    height: 46,
    borderRadius: Radii.md,
    alignItems: 'center',
    justifyContent: 'center',
  },
  roleBody: {
    flex: 1,
  },
  roleTopLine: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    gap: 6,
    flexWrap: 'wrap',
  },
  roleName: {
    ...Typography.h3,
    color: BrandColors.deepNavy,
    flexShrink: 1,
  },
  roleDesc: {
    ...Typography.caption,
    color: SemanticColors.textSecondary,
    marginTop: 3,
    lineHeight: 17,
  },
  footerLegal: {
    ...Typography.caption,
    color: SemanticColors.textMuted,
    textAlign: 'center',
    marginTop: Spacing.lg,
  },
});

