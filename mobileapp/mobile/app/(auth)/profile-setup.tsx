import React, { useState } from 'react';
import { View, Text, Switch, StyleSheet } from 'react-native';
import { router, useLocalSearchParams } from 'expo-router';
import { AppHeader, Button, Card, DemoBanner, InputField, ScreenWrapper } from '../../src/components/UI';
import { useAppState } from '../../src/store/AppStateContext';
import { BrandColors, SemanticColors, Spacing, Typography } from '../../src/theme/tokens';

export default function ProfileSetupScreen() {
  const { email } = useLocalSearchParams<{ email?: string }>();
  const { loginWithEmailOtp } = useAppState();

  const [name, setName] = useState('Riya Deshpande');
  const [city, setCity] = useState('Bengaluru');
  const [alsoHost, setAlsoHost] = useState(false);
  const [businessName, setBusinessName] = useState('Deshpande Serviced Homes');
  const [error, setError] = useState<string | undefined>();

  const handleComplete = () => {
    if (!name.trim()) {
      setError('Full name is required');
      return;
    }
    if (alsoHost) {
      loginWithEmailOtp(email || 'traveler.demo@roamverly.example', name, city, {
        businessName,
        address: `${city.trim() || 'Bengaluru'}, India`,
        payoutBankLabel: 'ICICI Bank •••• 1044 (Demo Route)',
      });
      router.replace('/(host)/dashboard');
    } else {
      loginWithEmailOtp(email || 'traveler.demo@roamverly.example', name, city);
      router.replace('/(guest)/explore');
    }
  };

  return (
    <ScreenWrapper keyboardAvoid>
      <DemoBanner roleLabel="ONBOARDING" note="Create demo Guest or Guest+Host profile" />
      <AppHeader title="Complete Profile" subtitle={email || 'New Roamverly Account'} onBack={() => router.back()} />
      <View style={styles.wrap}>
        <Card>
          <InputField
            label="Full Name"
            value={name}
            onChangeText={setName}
            placeholder="Your full name"
            error={error}
          />
          <InputField
            label="Home City"
            value={city}
            onChangeText={setCity}
            placeholder="e.g., Bengaluru"
          />
          <View style={styles.switchRow}>
            <View style={styles.switchText}>
              <Text style={styles.switchTitle}>Also apply to become a Host</Text>
              <Text style={styles.switchSub}>
                Use the same account to list apartments & receive automated payouts.
              </Text>
            </View>
            <Switch
              value={alsoHost}
              onValueChange={setAlsoHost}
              trackColor={{ false: '#CBD5E1', true: BrandColors.warmGold }}
              thumbColor={BrandColors.deepNavy}
            />
          </View>
          {alsoHost ? (
            <InputField
              label="Host / Residence Name"
              value={businessName}
              onChangeText={setBusinessName}
              placeholder="e.g., Veranda Living Residences"
            />
          ) : null}
          <Button
            title={alsoHost ? 'Finish & Open Host Dashboard' : 'Finish & Explore Apartments'}
            variant="primary"
            onPress={handleComplete}
          />
        </Card>
      </View>
    </ScreenWrapper>
  );
}

const styles = StyleSheet.create({
  wrap: { paddingTop: Spacing.lg },
  switchRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    gap: 12,
    paddingVertical: Spacing.md,
    marginBottom: Spacing.md,
    borderTopWidth: 1,
    borderBottomWidth: 1,
    borderColor: SemanticColors.border,
  },
  switchText: { flex: 1 },
  switchTitle: { ...Typography.bodySemi, color: BrandColors.deepNavy },
  switchSub: { ...Typography.caption, color: SemanticColors.textSecondary, marginTop: 2 },
});

