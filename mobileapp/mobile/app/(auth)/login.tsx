import React, { useEffect, useState } from 'react';
import { View, Text, TouchableOpacity, StyleSheet } from 'react-native';
import { router } from 'expo-router';
import { z } from 'zod';
import { AppHeader, Button, Card, DemoBanner, InputField, ScreenWrapper, StatusBanner } from '../../src/components/UI';
import { useAppState } from '../../src/store/AppStateContext';
import { BrandColors, Radii, SemanticColors, Spacing, Typography } from '../../src/theme/tokens';

const emailSchema = z.string().email('Enter a valid email address');

export default function EmailOtpLoginScreen() {
  const { appMode, setAppMode, requestOtpLive, verifyOtpLive } = useAppState();
  const [email, setEmail] = useState('traveler.demo@roamverly.example');
  const [otp, setOtp] = useState('');
  const [step, setStep] = useState<'email' | 'otp'>('email');
  const [error, setError] = useState<string | undefined>();
  const [resendNotice, setResendNotice] = useState<string | undefined>();
  const [loading, setLoading] = useState(false);
  const [secondsLeft, setSecondsLeft] = useState(45);
  const [simulateExpired, setSimulateExpired] = useState(false);

  useEffect(() => {
    if (step !== 'otp' || secondsLeft <= 0) return;
    const timer = setInterval(() => setSecondsLeft((s) => Math.max(0, s - 1)), 1000);
    return () => clearInterval(timer);
  }, [step, secondsLeft]);

  const handleSendOtp = async () => {
    const parsed = emailSchema.safeParse(email.trim());
    if (!parsed.success) {
      setError(parsed.error.issues[0]?.message || 'Invalid email');
      return;
    }
    setError(undefined);
    setResendNotice(undefined);
    if (appMode === 'live') {
      setLoading(true);
      try {
        const res = await requestOtpLive(email.trim());
        setStep('otp');
        setSecondsLeft(45);
        setOtp(res.devOtpHint || '');
      } catch {
        setError('Could not reach Roamverly API. Switch to Demo Mode or start backend.');
      } finally {
        setLoading(false);
      }
      return;
    }
    setStep('otp');
    setSecondsLeft(45);
    setSimulateExpired(false);
    setOtp('123456');
  };

  const handleVerifyOtp = async () => {
    if (simulateExpired) {
      setError('This OTP has expired (demo simulation). Tap Resend OTP to continue.');
      return;
    }
    if (otp.trim().length !== 6) {
      setError('Enter the 6-digit code sent to your email.');
      return;
    }
    setError(undefined);
    if (appMode === 'live') {
      setLoading(true);
      try {
        await verifyOtpLive(email.trim(), otp.trim());
        router.replace('/(guest)/explore');
      } catch {
        setError('OTP invalid or expired on server.');
      } finally {
        setLoading(false);
      }
      return;
    }
    router.push({
      pathname: '/(auth)/profile-setup',
      params: { email: email.trim() },
    });
  };

  return (
    <ScreenWrapper keyboardAvoid>
      <DemoBanner
        roleLabel={appMode === 'demo' ? 'EMAIL OTP' : 'LIVE API OTP'}
        note={appMode === 'demo' ? 'Brevo email OTP simulated locally (code 123456)' : 'Connected to live backend'}
      />
      <AppHeader
        title="Sign in or Register"
        subtitle="Passwordless Email OTP"
        onBack={() => (step === 'otp' ? setStep('email') : router.back())}
      />
      <View style={styles.body}>
        {resendNotice ? (
          <View style={{ marginBottom: Spacing.md }}>
            <StatusBanner tone="info" message={resendNotice} onDismiss={() => setResendNotice(undefined)} />
          </View>
        ) : null}
        <Card>
          {step === 'email' ? (
            <>
              <Text style={styles.title}>Enter your email</Text>
              <Text style={styles.sub}>
                We will send a 6-digit verification code via Brevo Email API (no SMS required).
              </Text>
              <InputField
                label="Email Address"
                value={email}
                onChangeText={setEmail}
                keyboardType="email-address"
                autoCapitalize="none"
                autoComplete="email"
                placeholder="you@example.com"
                error={error}
              />
              <Button
                title="Send 6-Digit Email OTP"
                variant="primary"
                loading={loading}
                onPress={handleSendOtp}
              />
              {appMode === 'live' && error ? (
                <Button
                  title="Switch to Demo Mode & Continue"
                  variant="gold"
                  size="sm"
                  onPress={() => {
                    setAppMode('demo');
                    setError(undefined);
                    setStep('otp');
                    setSecondsLeft(45);
                    setOtp('123456');
                  }}
                  style={{ marginTop: Spacing.md }}
                />
              ) : null}
            </>
          ) : (
            <>
              <Text style={styles.title}>Verify your email</Text>
              <Text style={styles.sub}>
                Code sent to <Text style={styles.bold}>{email}</Text>.{' '}
                {appMode === 'demo' ? (
                  <>
                    Demo OTP: <Text style={styles.bold}>123456</Text>
                  </>
                ) : null}
              </Text>
              <InputField
                label="6-Digit OTP"
                value={otp}
                onChangeText={setOtp}
                keyboardType="number-pad"
                maxLength={6}
                textContentType="oneTimeCode"
                autoComplete="one-time-code"
                placeholder="123456"
                error={error}
              />

              <View style={styles.otpMetaRow}>
                <Text style={styles.timerText}>
                  {secondsLeft > 0 ? `Resend in ${secondsLeft}s` : 'Code ready to resend'}
                </Text>
                <TouchableOpacity
                  disabled={secondsLeft > 0 && !simulateExpired}
                  onPress={() => {
                    setSimulateExpired(false);
                    setSecondsLeft(45);
                    setError(undefined);
                    setOtp('123456');
                    setResendNotice('Fresh 6-digit OTP issued (Demo code: 123456).');
                  }}
                >
                  <Text
                    style={[
                      styles.resendText,
                      secondsLeft > 0 && !simulateExpired && { opacity: 0.45 },
                    ]}
                  >
                    Resend OTP
                  </Text>
                </TouchableOpacity>
              </View>

              <Button
                title="Verify & Continue"
                variant="gold"
                loading={loading}
                onPress={handleVerifyOtp}
              />

              <TouchableOpacity
                onPress={() => {
                  setSimulateExpired((v) => !v);
                  setError(undefined);
                }}
                style={styles.demoToggle}
              >
                <Text style={styles.demoToggleText}>
                  {simulateExpired
                    ? '✓ Simulating Expired OTP (tap to reset)'
                    : 'Demo Test: Simulate Expired OTP'}
                </Text>
              </TouchableOpacity>
            </>
          )}
        </Card>
      </View>
    </ScreenWrapper>
  );
}

const styles = StyleSheet.create({
  body: { paddingTop: Spacing.lg },
  title: { ...Typography.h1, color: BrandColors.deepNavy, marginBottom: 6 },
  sub: { ...Typography.body, color: SemanticColors.textSecondary, marginBottom: Spacing.lg },
  bold: { fontWeight: '700', color: BrandColors.deepNavy },
  otpMetaRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    marginBottom: Spacing.lg,
  },
  timerText: { ...Typography.caption, color: SemanticColors.textMuted },
  resendText: { ...Typography.caption, color: BrandColors.warmGoldDark, fontWeight: '700' },
  demoToggle: {
    marginTop: Spacing.md,
    padding: Spacing.sm,
    borderRadius: Radii.sm,
    backgroundColor: SemanticColors.background,
    alignItems: 'center',
  },
  demoToggleText: { ...Typography.caption, color: BrandColors.deepNavy, fontWeight: '600' },
});

