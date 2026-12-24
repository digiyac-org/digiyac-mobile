import { useEffect, useState } from 'react';
import { useRouter } from 'expo-router';
import { Pressable, ScrollView, StyleSheet, Text, View } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { api } from '../../src/api/client';
import { BrandLogo } from '../../src/components/BrandLogo';
import { formatMinorCurrency, type TravelerTripResponse } from '../../src/api/types';
import { useSession } from '../../src/context/SessionContext';
import { colors, radii } from '../../src/theme/tokens';

export default function HomeTab() {
  const router = useRouter();
  const { session, signOut } = useSession();
  const [trips, setTrips] = useState<TravelerTripResponse[]>([]);

  useEffect(() => {
    void api.corridor
      .listTrips()
      .then((res) => setTrips(res.data ?? []))
      .catch(() => setTrips([]));
  }, []);

  const firstName = session?.user.fullName.split(' ')[0] ?? 'there';

  return (
    <SafeAreaView style={styles.root}>
      <ScrollView contentContainerStyle={styles.scroll}>
        <View style={styles.topRow}>
          <View style={{ gap: 6 }}>
            <BrandLogo size="sm" />
            <Text style={styles.greeting}>Hi, {firstName}</Text>
            <Text style={styles.city}>Takoradi, Ghana · GHS</Text>
          </View>
          <Pressable
            onPress={() => {
              void signOut().then(() => router.replace('/(auth)/welcome'));
            }}
            style={styles.logoutBtn}
          >
            <Text style={styles.logoutText}>Log out</Text>
          </Pressable>
        </View>

        <Pressable
          onPress={() => router.push('/(tabs)/send')}
          style={({ pressed }) => [styles.heroCard, pressed && { opacity: 0.94 }]}
        >
          <Text style={styles.heroTitle}>Send a parcel across town</Text>
          <Text style={styles.heroSub}>
            Escrow OTP protection · Verified Ghanaian couriers · Tapered GHS pricing
          </Text>
          <View style={styles.heroPill}>
            <Text style={styles.heroPillText}>Request pickup →</Text>
          </View>
        </Pressable>

        <Text style={styles.sectionTitle}>Inter-City Crowd-Shipping</Text>
        {trips.length === 0 ? (
          <View style={styles.emptyCard}>
            <Text style={styles.emptyText}>
              No open inter-city traveler trips yet. Check back soon for Takoradi to Accra &amp; Kumasi routes.
            </Text>
          </View>
        ) : (
          trips.slice(0, 5).map((trip) => (
            <View key={trip.id} style={styles.tripCard}>
              <View style={{ flex: 1 }}>
                <Text style={styles.tripRoute}>
                  {trip.originCity} → {trip.destinationCity}
                </Text>
                <Text style={styles.tripMeta}>
                  {trip.travelerName} · {trip.availableSlots} slot(s) · {trip.acceptedSize}
                </Text>
              </View>
              <Text style={styles.tripFee}>{formatMinorCurrency(trip.feeMinor, trip.currency)}</Text>
            </View>
          ))
        )}
      </ScrollView>
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  root: { flex: 1, backgroundColor: colors.bg },
  scroll: { padding: 20, gap: 16 },
  topRow: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center' },
  greeting: { fontSize: 24, fontWeight: '800', color: colors.ink },
  city: { fontSize: 13, color: colors.inkMuted, marginTop: 2 },
  logoutBtn: { paddingHorizontal: 14, paddingVertical: 8, borderRadius: radii.pill, backgroundColor: colors.surfaceMuted },
  logoutText: { fontSize: 12.5, fontWeight: '700', color: colors.ink },
  heroCard: { padding: 22, borderRadius: radii.lg, backgroundColor: colors.brand },
  heroTitle: { fontSize: 20, fontWeight: '800', color: '#fff' },
  heroSub: { fontSize: 13, color: 'rgba(255,255,255,0.86)', marginTop: 6, lineHeight: 19 },
  heroPill: {
    alignSelf: 'flex-start',
    marginTop: 16,
    paddingHorizontal: 16,
    paddingVertical: 10,
    borderRadius: radii.pill,
    backgroundColor: '#fff',
  },
  heroPillText: { fontSize: 13.5, fontWeight: '800', color: colors.brandInk },
  sectionTitle: { fontSize: 16, fontWeight: '800', color: colors.ink, marginTop: 8 },
  emptyCard: { padding: 18, borderRadius: radii.md, backgroundColor: colors.surface, borderWidth: 1, borderColor: colors.border },
  emptyText: { fontSize: 13.5, color: colors.inkMuted, lineHeight: 20 },
  tripCard: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    padding: 16,
    borderRadius: radii.md,
    borderWidth: 1,
    borderColor: colors.border,
    backgroundColor: colors.bg,
  },
  tripRoute: { fontSize: 15, fontWeight: '700', color: colors.ink },
  tripMeta: { fontSize: 12.5, color: colors.inkMuted, marginTop: 3 },
  tripFee: { fontSize: 15, fontWeight: '800', color: colors.brandInk },
});
