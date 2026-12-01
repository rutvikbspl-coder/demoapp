import React, { useState } from 'react';
import { View, Text, TouchableOpacity, Switch, StyleSheet } from 'react-native';
import { router, useLocalSearchParams } from 'expo-router';
import {
  AppHeader,
  Button,
  Card,
  DemoBanner,
  InputField,
  ScreenWrapper,
  Stepper,
} from '../../src/components/UI';
import { useAppState } from '../../src/store/AppStateContext';
import { BrandColors, Radii, SemanticColors, Spacing, Typography } from '../../src/theme/tokens';
import { CancellationPolicy, PropertyCategory } from '../../src/types/models';

const CATEGORIES: PropertyCategory[] = [
  'Serviced Loft',
  'Boutique Studio',
  'Family Suite',
  'Skyline Penthouse',
  'Heritage Home',
  'Workation Flat',
];

const POLICIES: CancellationPolicy[] = ['Flexible', 'Moderate', 'Strict'];

export default function HostListingFormScreen() {
  const { id } = useLocalSearchParams<{ id?: string }>();
  const { apartments, saveListing } = useAppState();
  const existing = id ? apartments.find((a) => a.id === id) : undefined;

  const [title, setTitle] = useState(existing?.title || '');
  const [subtitle, setSubtitle] = useState(existing?.subtitle || '');
  const [city, setCity] = useState(existing?.city || 'Bengaluru');
  const [neighborhood, setNeighborhood] = useState(existing?.neighborhood || 'Indiranagar');
  const [buildingName, setBuildingName] = useState(existing?.buildingName || 'Veranda Suites');
  const [category, setCategory] = useState<PropertyCategory>(existing?.category || 'Serviced Loft');
  const [policy, setPolicy] = useState<CancellationPolicy>(existing?.cancellationPolicy || 'Flexible');
  const [nightlyRupees, setNightlyRupees] = useState(
    String(Math.round((existing?.nightlyRatePaise || 450000) / 100))
  );
  const [cleaningRupees, setCleaningRupees] = useState(
    String(Math.round((existing?.cleaningFeePaise ?? 50000) / 100))
  );
  const [description, setDescription] = useState(
    existing?.description || 'Thoughtfully furnished serviced apartment with fast fiber Wi-Fi and keyless self check-in.'
  );
  const [accessCode, setAccessCode] = useState(existing?.checkInGuide?.accessCode || '1209#');
  const [wifiName, setWifiName] = useState(existing?.checkInGuide?.wifiName || 'Roamverly_Guest');
  const [wifiPassword, setWifiPassword] = useState(
    existing?.checkInGuide?.wifiPassword || 'StayWelcome26'
  );
  const [maxGuests, setMaxGuests] = useState(existing?.maxGuests || 3);
  const [bedrooms, setBedrooms] = useState(existing?.bedrooms || 1);
  const [bathrooms, setBathrooms] = useState(existing?.bathrooms || 1);
  const [instantBook, setInstantBook] = useState(existing?.instantBook ?? true);
  const [error, setError] = useState<string | undefined>();

  const handleSave = () => {
    if (!title.trim()) {
      setError('Apartment title is required');
      return;
    }
    const rateInr = Math.max(500, Number(nightlyRupees) || 4500);
    const cleaningInr = Math.max(0, Number(cleaningRupees) || 0);
    saveListing({
      id: existing?.id,
      title: title.trim(),
      subtitle: subtitle.trim() || `${category} in ${neighborhood}`,
      city: city.trim() || 'Bengaluru',
      neighborhood: neighborhood.trim() || 'Central',
      buildingName: buildingName.trim() || 'Roamverly Suites',
      description: description.trim() || 'Thoughtfully furnished serviced apartment.',
      category,
      cancellationPolicy: policy,
      nightlyRatePaise: rateInr * 100,
      weekendRatePaise: Math.round(rateInr * 1.15) * 100,
      cleaningFeePaise: cleaningInr * 100,
      maxGuests,
      bedrooms,
      bathrooms,
      rooms: bedrooms + 1,
      instantBook,
      checkInGuide: {
        accessCode: accessCode.trim() || '1209#',
        wifiName: wifiName.trim() || 'Roamverly_Guest',
        wifiPassword: wifiPassword.trim() || 'StayWelcome26',
        arrivalNotes:
          existing?.checkInGuide?.arrivalNotes ||
          'Self check-in keypad instructions sent upon booking.',
      },
    });
    router.back();
  };

  return (
    <ScreenWrapper
      keyboardAvoid
      footer={<Button title={existing ? 'Save Changes' : 'Create & Publish Listing'} variant="gold" onPress={handleSave} />}
    >
      <DemoBanner roleLabel="LISTING EDITOR" note="Option 1 host-eligible publishing" />
      <AppHeader
        title={existing ? 'Edit Apartment' : 'Add Apartment'}
        subtitle="Property details, capacity & rules"
        onBack={() => router.back()}
      />

      <View style={styles.wrap}>
        <Card>
          <InputField
            label="Apartment Title"
            placeholder="e.g., Indiranagar Sky Loft"
            value={title}
            onChangeText={setTitle}
            error={error}
          />
          <InputField
            label="Short Subtitle"
            placeholder="Sunlit 2BHK with fiber Wi-Fi"
            value={subtitle}
            onChangeText={setSubtitle}
          />
          <View style={styles.row}>
            <View style={{ flex: 1 }}>
              <InputField label="City" value={city} onChangeText={setCity} />
            </View>
            <View style={{ flex: 1 }}>
              <InputField label="Neighborhood" value={neighborhood} onChangeText={setNeighborhood} />
            </View>
          </View>
          <InputField label="Building / Complex Name" value={buildingName} onChangeText={setBuildingName} />
          <View style={styles.row}>
            <View style={{ flex: 1 }}>
              <InputField
                label="Base Nightly Rate (INR)"
                value={nightlyRupees}
                onChangeText={setNightlyRupees}
                keyboardType="number-pad"
              />
            </View>
            <View style={{ flex: 1 }}>
              <InputField
                label="Cleaning Fee (INR)"
                value={cleaningRupees}
                onChangeText={setCleaningRupees}
                keyboardType="number-pad"
              />
            </View>
          </View>
          <InputField
            label="Check-In Door Access Code"
            value={accessCode}
            onChangeText={setAccessCode}
            placeholder="e.g., 4829#"
          />
          <View style={styles.row}>
            <View style={{ flex: 1 }}>
              <InputField label="Wi-Fi Network" value={wifiName} onChangeText={setWifiName} />
            </View>
            <View style={{ flex: 1 }}>
              <InputField label="Wi-Fi Password" value={wifiPassword} onChangeText={setWifiPassword} />
            </View>
          </View>
          <InputField
            label="Description"
            value={description}
            onChangeText={setDescription}
            multiline
          />
        </Card>

        <Card>
          <Text style={styles.label}>Category</Text>
          <View style={styles.chips}>
            {CATEGORIES.map((c) => (
              <TouchableOpacity
                key={c}
                onPress={() => setCategory(c)}
                style={[styles.chip, category === c && styles.chipActive]}
              >
                <Text style={[styles.chipText, category === c && styles.chipTextActive]}>{c}</Text>
              </TouchableOpacity>
            ))}
          </View>

          <Text style={[styles.label, { marginTop: 14 }]}>Cancellation Policy</Text>
          <View style={styles.chips}>
            {POLICIES.map((p) => (
              <TouchableOpacity
                key={p}
                onPress={() => setPolicy(p)}
                style={[styles.chip, policy === p && styles.chipActive]}
              >
                <Text style={[styles.chipText, policy === p && styles.chipTextActive]}>{p}</Text>
              </TouchableOpacity>
            ))}
          </View>
        </Card>

        <Card>
          <Stepper label="Max Guests" value={maxGuests} min={1} max={10} onChange={setMaxGuests} />
          <Stepper label="Bedrooms" value={bedrooms} min={1} max={6} onChange={setBedrooms} />
          <Stepper label="Bathrooms" value={bathrooms} min={1} max={6} onChange={setBathrooms} />
          <View style={styles.switchRow}>
            <Text style={styles.switchLabel}>Allow Instant Booking</Text>
            <Switch
              value={instantBook}
              onValueChange={setInstantBook}
              trackColor={{ false: '#CBD5E1', true: BrandColors.warmGold }}
              thumbColor={BrandColors.deepNavy}
            />
          </View>
        </Card>
      </View>
    </ScreenWrapper>
  );
}

const styles = StyleSheet.create({
  wrap: { paddingTop: Spacing.md, gap: 14 },
  row: { flexDirection: 'row', gap: 10 },
  label: { ...Typography.caption, color: BrandColors.deepNavy, fontWeight: '700', marginBottom: 8 },
  chips: { flexDirection: 'row', flexWrap: 'wrap', gap: 8 },
  chip: {
    paddingHorizontal: 12,
    paddingVertical: 7,
    borderRadius: Radii.pill,
    borderWidth: 1,
    borderColor: SemanticColors.borderStrong,
    backgroundColor: BrandColors.white,
  },
  chipActive: { backgroundColor: BrandColors.deepNavy, borderColor: BrandColors.deepNavy },
  chipText: { fontSize: 12, fontWeight: '700', color: BrandColors.deepNavy },
  chipTextActive: { color: BrandColors.white },
  switchRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    paddingTop: 10,
  },
  switchLabel: { ...Typography.bodySemi, color: BrandColors.deepNavy },
});

