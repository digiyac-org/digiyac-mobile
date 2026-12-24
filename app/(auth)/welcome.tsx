import * as Haptics from 'expo-haptics';
import { Link, useRouter } from 'expo-router';
import { Ionicons } from '@expo/vector-icons';
import { Pressable, StyleSheet, Text, View } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { colors, radii } from '../../src/theme/tokens';

export default function WelcomeScreen() {
  const router = useRouter();

  function chooseRole(intent: 'customer' | 'courier') {
    void Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Light);
    router.push({ pathname: '/(auth)/signup', params: { intent } });
  }

  return (
    <SafeAreaView style={styles.root}>
      <View style={styles.header}>
        <Text style={styles.brand}>
          DIGIYAC<Text style={styles.brandDot}>.</Text>
        </Text>
      </View>

      <View style={styles.stage}>
        <Text style={styles.title}>Welcome to DIGIYAC</Text>
        <Text style={styles.subtitle}>Which describes you best?</Text>

        <View style={styles.cards}>
          <Pressable
            onPress={() => chooseRole('customer')}
            style={({ pressed }) => [styles.card, pressed && styles.cardPressed]}
          >
            <View style={[styles.iconTile, { backgroundColor: '#efeaff' }]}>
              <Ionicons name="cube-outline" size={32} color={colors.brand} />
            </View>
            <View style={styles.cardBody}>
              <Text style={styles.cardTitle}>I want to send →</Text>
              <Text style={styles.cardDesc}>Send parcels across Takoradi &amp; Ghana</Text>
            </View>
          </Pressable>

          <Pressable
            onPress={() => chooseRole('courier')}
            style={({ pressed }) => [styles.card, pressed && styles.cardPressed]}
          >
            <View style={[styles.iconTile, { backgroundColor: '#e4f7ef' }]}>
              <Ionicons name="bicycle-outline" size={32} color={colors.ok} />
            </View>
            <View style={styles.cardBody}>
              <Text style={styles.cardTitle}>I&apos;m a courier →</Text>
              <Text style={styles.cardDesc}>Deliver locally or on inter-city trips</Text>
            </View>
          </Pressable>
        </View>

        <View style={styles.footer}>
          <Text style={styles.footerText}>Already have an account? </Text>
          <Link href="/(auth)/login" style={styles.footerLink}>
            Log in
          </Link>
        </View>
      </View>
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  root: { flex: 1, backgroundColor: colors.bg, paddingHorizontal: 24 },
  header: { paddingTop: 12, paddingBottom: 8 },
  brand: { fontSize: 22, fontWeight: '800', letterSpacing: -0.6, color: colors.ink },
  brandDot: { color: colors.brand },
  stage: { flex: 1, justifyContent: 'center', paddingBottom: 32 },
  title: { fontSize: 30, fontWeight: '800', letterSpacing: -0.8, color: colors.ink, textAlign: 'center' },
  subtitle: { fontSize: 15, color: colors.inkMuted, textAlign: 'center', marginTop: 8 },
  cards: { gap: 16, marginTop: 32 },
  card: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 16,
    padding: 18,
    borderRadius: radii.lg,
    borderWidth: 1,
    borderColor: colors.border,
    backgroundColor: colors.bg,
  },
  cardPressed: { transform: [{ scale: 0.98 }], borderColor: colors.brand },
  iconTile: { width: 64, height: 64, borderRadius: radii.md, alignItems: 'center', justifyContent: 'center' },
  cardBody: { flex: 1 },
  cardTitle: { fontSize: 17, fontWeight: '800', color: colors.ink },
  cardDesc: { fontSize: 13.5, color: colors.inkMuted, marginTop: 4 },
  footer: { flexDirection: 'row', justifyContent: 'center', marginTop: 32 },
  footerText: { fontSize: 14, color: colors.inkMuted },
  footerLink: { fontSize: 14, fontWeight: '700', color: colors.brandInk },
});
