import { useState } from 'react';
import { Alert, Pressable, ScrollView, StyleSheet, Text, TextInput, View } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { api } from '../../src/api/client';
import {
  DEFAULT_UNIVERSITY_ID,
  estimateDeliveryFeeMinor,
  formatMinorCurrency,
  TAKORADI_LANDMARKS,
} from '../../src/api/types';
import { colors, radii } from '../../src/theme/tokens';

export default function SendTab() {
  const [pickup, setPickup] = useState(TAKORADI_LANDMARKS[0]);
  const [dropoff, setDropoff] = useState(TAKORADI_LANDMARKS[1]);
  const [description, setDescription] = useState('');
  const [recipientPhone, setRecipientPhone] = useState('');
  const [busy, setBusy] = useState(false);

  const estimatedFee = estimateDeliveryFeeMinor(1800);

  async function handleBook() {
    if (!description.trim() || !recipientPhone.trim()) {
      Alert.alert('Missing details', 'Enter a parcel description and recipient WhatsApp phone.');
      return;
    }
    setBusy(true);
    try {
      const res = await api.deliveries.create({
        universityId: DEFAULT_UNIVERSITY_ID,
        pickupLabel: pickup.name,
        pickupLat: pickup.lat,
        pickupLng: pickup.lng,
        dropoffLabel: dropoff.name,
        dropoffLat: dropoff.lat,
        dropoffLng: dropoff.lng,
        packageDescription: description.trim(),
        recipientPhone: recipientPhone.trim(),
        paymentMode: 'ESCROW',
      });
      Alert.alert('Order created', `Tracking code: ${res.data?.trackingCode ?? 'Assigned'}`);
      setDescription('');
      setRecipientPhone('');
    } catch (err) {
      Alert.alert('Could not create order', err instanceof Error ? err.message : 'Try again');
    } finally {
      setBusy(false);
    }
  }

  return (
    <SafeAreaView style={styles.root}>
      <ScrollView contentContainerStyle={styles.scroll}>
        <Text style={styles.title}>Send a parcel</Text>
        <Text style={styles.sub}>Select quick locations below or integrate Mapbox Ghana search next.</Text>

        <Text style={styles.label}>Pickup</Text>
        <View style={styles.chips}>
          {TAKORADI_LANDMARKS.map((lm) => (
            <Pressable
              key={`p-${lm.id}`}
              onPress={() => setPickup(lm)}
              style={[styles.chip, pickup.id === lm.id && styles.chipActive]}
            >
              <Text style={[styles.chipText, pickup.id === lm.id && styles.chipTextActive]}>
                {lm.name}
              </Text>
            </Pressable>
          ))}
        </View>

        <Text style={styles.label}>Dropoff</Text>
        <View style={styles.chips}>
          {TAKORADI_LANDMARKS.map((lm) => (
            <Pressable
              key={`d-${lm.id}`}
              onPress={() => setDropoff(lm)}
              style={[styles.chip, dropoff.id === lm.id && styles.chipActive]}
            >
              <Text style={[styles.chipText, dropoff.id === lm.id && styles.chipTextActive]}>
                {lm.name}
              </Text>
            </Pressable>
          ))}
        </View>

        <Text style={styles.label}>What are you sending?</Text>
        <TextInput
          value={description}
          onChangeText={setDescription}
          placeholder="Documents, keys, small box..."
          placeholderTextColor={colors.inkMuted}
          style={styles.input}
        />

        <Text style={styles.label}>Recipient WhatsApp phone</Text>
        <TextInput
          value={recipientPhone}
          onChangeText={setRecipientPhone}
          placeholder="+233241234567"
          placeholderTextColor={colors.inkMuted}
          keyboardType="phone-pad"
          style={styles.input}
        />

        <Pressable
          disabled={busy}
          onPress={() => void handleBook()}
          style={({ pressed }) => [styles.cta, pressed && { opacity: 0.9 }]}
        >
          <Text style={styles.ctaText}>
            {busy ? 'Creating...' : `Request courier · Est. ${formatMinorCurrency(estimatedFee)}`}
          </Text>
        </Pressable>
      </ScrollView>
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  root: { flex: 1, backgroundColor: colors.bg },
  scroll: { padding: 20, gap: 12, paddingBottom: 40 },
  title: { fontSize: 24, fontWeight: '800', color: colors.ink },
  sub: { fontSize: 13.5, color: colors.inkMuted },
  label: { fontSize: 13, fontWeight: '700', color: colors.ink, marginTop: 6 },
  chips: { flexDirection: 'row', flexWrap: 'wrap', gap: 8 },
  chip: { paddingHorizontal: 12, paddingVertical: 8, borderRadius: radii.pill, backgroundColor: colors.surfaceMuted },
  chipActive: { backgroundColor: colors.brandTint, borderWidth: 1, borderColor: colors.brand },
  chipText: { fontSize: 12.5, fontWeight: '600', color: colors.inkMuted },
  chipTextActive: { color: colors.brandInk },
  input: { height: 48, borderRadius: radii.sm, backgroundColor: colors.surfaceMuted, paddingHorizontal: 14, fontSize: 15, color: colors.ink },
  cta: { height: 50, borderRadius: radii.pill, backgroundColor: colors.brand, alignItems: 'center', justifyContent: 'center', marginTop: 12 },
  ctaText: { color: '#fff', fontSize: 15, fontWeight: '700' },
});
