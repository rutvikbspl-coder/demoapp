import React from 'react';
import { View, Text, TouchableOpacity, StyleSheet } from 'react-native';
import { router } from 'expo-router';
import { Ionicons } from '@expo/vector-icons';
import {
  AppHeader,
  Badge,
  Button,
  Card,
  DemoBanner,
  Divider,
  ScreenWrapper,
} from '../../../src/components/UI';
import { useAppState } from '../../../src/store/AppStateContext';
import { BrandColors, BrandMeta, SemanticColors, Spacing, Typography } from '../../../src/theme/tokens';

export default function HostMoreScreen() {
  const { currentUser, switchRole, logout, conversations } = useAppState();
  const hostId = currentUser?.hostProfile?.id || 'host_01';
  const unreadChats = conversations
    .filter((c) => c.hostId === hostId)
    .reduce((s, c) => s + c.unreadForHost, 0);

  return (
    <ScreenWrapper padded={false}>
      <DemoBanner
        roleLabel="HOST ACCOUNT"
        onSwitchRole={() => {
          logout();
          router.replace('/(auth)/welcome');
        }}
      />
      <AppHeader
        title="More & Host Account"
        subtitle={currentUser?.hostProfile?.businessName || currentUser?.name}
      />

      <View style={styles.wrap}>
        <Card>
          <View style={styles.profileRow}>
            <View style={styles.avatar}>
              <Text style={styles.avatarText}>{currentUser?.initials || 'MN'}</Text>
            </View>
            <View style={{ flex: 1 }}>
              <Text style={styles.name}>{currentUser?.name}</Text>
              <Text style={styles.sub}>{currentUser?.hostProfile?.address}</Text>
              <Badge
                label={
                  currentUser?.hostProfile?.verificationStatus === 'verified'
                    ? 'Provider Verified • Route Active'
                    : 'Pending Verification'
                }
                bg={SemanticColors.successSoft}
                fg={SemanticColors.success}
              />
            </View>
          </View>
          <Divider />
          <Text style={styles.bankLabel}>
            Payout Account: {currentUser?.hostProfile?.payoutBankLabel}
          </Text>
        </Card>

        <Card style={styles.menuCard}>
          <TouchableOpacity onPress={() => router.push('/(host)/earnings')} style={styles.menuRow}>
            <Ionicons name="wallet-outline" size={20} color={BrandColors.deepNavy} />
            <Text style={styles.menuText}>Earnings & Payout Statements</Text>
            <Ionicons name="chevron-forward" size={18} color={SemanticColors.textMuted} />
          </TouchableOpacity>
          <Divider />
          <TouchableOpacity onPress={() => router.push('/(host)/messages')} style={styles.menuRow}>
            <Ionicons name="chatbubble-ellipses-outline" size={20} color={BrandColors.deepNavy} />
            <Text style={styles.menuText}>
              Guest Messages {unreadChats > 0 ? `(${unreadChats} unread)` : ''}
            </Text>
            <Ionicons name="chevron-forward" size={18} color={SemanticColors.textMuted} />
          </TouchableOpacity>
          <Divider />
          <TouchableOpacity onPress={() => router.push('/(host)/notifications')} style={styles.menuRow}>
            <Ionicons name="notifications-outline" size={20} color={BrandColors.deepNavy} />
            <Text style={styles.menuText}>Host Notifications</Text>
            <Ionicons name="chevron-forward" size={18} color={SemanticColors.textMuted} />
          </TouchableOpacity>
          <Divider />
          <TouchableOpacity onPress={() => router.push('/(host)/reviews')} style={styles.menuRow}>
            <Ionicons name="star-outline" size={20} color={BrandColors.deepNavy} />
            <Text style={styles.menuText}>Reviews & Replies</Text>
            <Ionicons name="chevron-forward" size={18} color={SemanticColors.textMuted} />
          </TouchableOpacity>
          <Divider />
          <TouchableOpacity onPress={() => router.push('/(host)/units')} style={styles.menuRow}>
            <Ionicons name="layers-outline" size={20} color={BrandColors.deepNavy} />
            <Text style={styles.menuText}>Units & Property Mapping</Text>
            <Ionicons name="chevron-forward" size={18} color={SemanticColors.textMuted} />
          </TouchableOpacity>
        </Card>

        <Card style={styles.supportCard}>
          <Text style={styles.supportTitle}>External Support Contact (Option 1)</Text>
          <Text style={styles.supportText}>
            {BrandMeta.supportEmail} • {BrandMeta.supportPhone}
          </Text>
          <Text style={styles.supportHint}>
            Host verification & payout exceptions are handled via secure operational review outside the app in Option 1.
          </Text>
        </Card>

        <Button
          title="Switch to Guest Mode"
          variant="gold"
          icon="compass-outline"
          onPress={() => {
            switchRole('guest');
            router.replace('/(guest)/explore');
          }}
        />

        <Button
          title="Log Out / Switch Demo Role"
          variant="outline"
          icon="log-out-outline"
          onPress={() => {
            logout();
            router.replace('/(auth)/welcome');
          }}
        />
      </View>
    </ScreenWrapper>
  );
}

const styles = StyleSheet.create({
  wrap: { padding: Spacing.lg, gap: 14 },
  profileRow: { flexDirection: 'row', alignItems: 'center', gap: 12 },
  avatar: {
    width: 50,
    height: 50,
    borderRadius: 25,
    backgroundColor: BrandColors.warmGoldSoft,
    alignItems: 'center',
    justifyContent: 'center',
  },
  avatarText: { color: BrandColors.deepNavy, fontWeight: '800', fontSize: 17 },
  name: { ...Typography.h2, color: BrandColors.deepNavy },
  sub: { ...Typography.caption, color: SemanticColors.textSecondary, marginVertical: 3 },
  bankLabel: { ...Typography.caption, color: BrandColors.deepNavy, fontWeight: '700' },
  menuCard: { paddingVertical: 10 },
  menuRow: { flexDirection: 'row', alignItems: 'center', gap: 12, paddingVertical: 6 },
  menuText: { ...Typography.bodySemi, color: BrandColors.deepNavy, flex: 1 },
  supportCard: { backgroundColor: '#EEF2F8' },
  supportTitle: { ...Typography.bodySemi, color: BrandColors.deepNavy },
  supportText: { ...Typography.caption, color: SemanticColors.textSecondary, marginTop: 4 },
  supportHint: { ...Typography.caption, color: SemanticColors.textMuted, marginTop: 4 },
});

