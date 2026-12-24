import * as Haptics from 'expo-haptics';
import { Link, useRouter } from 'expo-router';
import { Image, Pressable, ScrollView, StyleSheet, Text, View } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { BrandLogo } from '../../src/components/BrandLogo';
import { colors, radii } from '../../src/theme/tokens';

const senderArt = require('../../assets/signup-sender.jpg');
const courierArt = require('../../assets/signup-courier.jpg');

export default function WelcomeScreen() {
  const router = useRouter();

  function chooseRole(intent: 'customer' | 'courier') {
    void Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Light);
    router.push({ pathname: '/(auth)/signup', params: { intent } });
  }

  return (
    <SafeAreaView style={styles.root}>
      <View style={styles.header}>
        <BrandLogo />
      </View>

      <ScrollView
        contentContainerStyle={styles.stage}
        showsVerticalScrollIndicator={false}
      >
        <Text style={styles.title}>Welcome to DIGIYAC</Text>
        <Text style={styles.subtitle}>Which describes you best?</Text>

        <View style={styles.cards}>
          <Pressable
            onPress={() => chooseRole('customer')}
            style={({ pressed }) => [styles.card, pressed && styles.cardPressed]}
          >
            <View style={[styles.artWrap, { backgroundColor: '#efeaff' }]}>
              <Image source={senderArt} style={styles.art} resizeMode="cover" />
            </View>
            <Text style={styles.cardTitle}>
              I want to send <Text style={styles.arrow}>→</Text>
            </Text>
            <Text style={styles.cardDesc}>Send parcels across Takoradi &amp; Ghana</Text>
          </Pressable>

          <Pressable
            onPress={() => chooseRole('courier')}
            style={({ pressed }) => [styles.card, pressed && styles.cardPressed]}
          >
            <View style={[styles.artWrap, { backgroundColor: '#e4f7ef' }]}>
              <Image source={courierArt} style={styles.art} resizeMode="cover" />
            </View>
            <Text style={styles.cardTitle}>
              I&apos;m a courier <Text style={styles.arrow}>→</Text>
            </Text>
            <Text style={styles.cardDesc}>Deliver locally or on inter-city trips</Text>
          </Pressable>
        </View>

        <View style={styles.footer}>
          <Text style={styles.footerText}>Already have an account? </Text>
          <Link href="/(auth)/login" style={styles.footerLink}>
            Log in
          </Link>
        </View>
      </ScrollView>
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  root: { flex: 1, backgroundColor: colors.bg },
  header: { paddingHorizontal: 20, paddingTop: 10, paddingBottom: 6 },
  stage: {
    flexGrow: 1,
    justifyContent: 'center',
    paddingHorizontal: 20,
    paddingTop: 8,
    paddingBottom: 28,
  },
  title: {
    fontSize: 28,
    fontWeight: '800',
    letterSpacing: -0.7,
    color: colors.ink,
    textAlign: 'center',
  },
  subtitle: {
    fontSize: 14.5,
    color: colors.inkMuted,
    textAlign: 'center',
    marginTop: 6,
  },
  cards: { gap: 14, marginTop: 22 },
  card: {
    alignItems: 'center',
    padding: 12,
    paddingBottom: 18,
    borderRadius: radii.lg,
    borderWidth: 1,
    borderColor: colors.border,
    backgroundColor: colors.bg,
  },
  cardPressed: {
    transform: [{ scale: 0.98 }],
    borderColor: colors.brand,
  },
  artWrap: {
    width: '100%',
    aspectRatio: 16 / 9.5,
    borderRadius: 12,
    overflow: 'hidden',
  },
  art: {
    width: '100%',
    height: '100%',
  },
  cardTitle: {
    fontSize: 17,
    fontWeight: '800',
    letterSpacing: -0.3,
    color: colors.ink,
    marginTop: 14,
  },
  arrow: {
    color: colors.brand,
  },
  cardDesc: {
    fontSize: 13.5,
    color: colors.inkMuted,
    marginTop: 4,
    textAlign: 'center',
  },
  footer: {
    flexDirection: 'row',
    justifyContent: 'center',
    marginTop: 22,
  },
  footerText: { fontSize: 14, color: colors.inkMuted },
  footerLink: {
    fontSize: 14,
    fontWeight: '700',
    color: colors.brandInk,
    textDecorationLine: 'underline',
  },
});
