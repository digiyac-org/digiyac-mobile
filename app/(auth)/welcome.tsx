import * as Haptics from 'expo-haptics';
import { Link, useRouter } from 'expo-router';
import { Image, Pressable, StyleSheet, Text, View } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { BrandLogo } from '../../src/components/BrandLogo';
import { colors } from '../../src/theme/tokens';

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
        <BrandLogo size="sm" />
      </View>

      <View style={styles.stage}>
        <Text style={styles.title}>Welcome to DIGIYAC</Text>
        <Text style={styles.subtitle}>Which describes you best?</Text>

        <View style={styles.grid}>
          <Pressable
            onPress={() => chooseRole('customer')}
            accessibilityRole="button"
            accessibilityLabel="I want to send. Send parcels anywhere in Ghana."
            style={({ pressed }) => [styles.card, pressed && styles.cardPressed]}
          >
            <View style={[styles.artWrap, { backgroundColor: '#efeaff' }]}>
              <Image source={senderArt} style={styles.art} resizeMode="cover" />
            </View>
            <Text style={styles.cardTitle}>
              I want to send <Text style={styles.arrow}>→</Text>
            </Text>
            <Text style={styles.cardDesc}>Send parcels anywhere in Ghana</Text>
          </Pressable>

          <Pressable
            onPress={() => chooseRole('courier')}
            accessibilityRole="button"
            accessibilityLabel="I'm a courier. Deliver locally or on inter-city trips."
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

        <View style={styles.footerRow}>
          <Text style={styles.footerText}>Already have an account? </Text>
          <Link href="/(auth)/login" asChild>
            <Pressable hitSlop={13} accessibilityRole="link">
              <Text style={styles.footerLink}>Log in</Text>
            </Pressable>
          </Link>
        </View>
      </View>

      <Text style={styles.footnote}>Ghana · Fast local &amp; inter-city delivery · GHS</Text>
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  root: {
    flex: 1,
    backgroundColor: colors.bg,
    paddingHorizontal: 20,
  },
  header: {
    paddingTop: 10,
    paddingBottom: 6,
  },
  stage: {
    flex: 1,
    justifyContent: 'center',
    paddingBottom: 24,
  },
  title: {
    fontSize: 26,
    fontWeight: '800',
    letterSpacing: -0.65,
    color: colors.ink,
    textAlign: 'center',
  },
  subtitle: {
    fontSize: 14.5,
    color: colors.inkMuted,
    textAlign: 'center',
    marginTop: 6,
  },
  grid: {
    flexDirection: 'row',
    gap: 12,
    marginTop: 28,
  },
  card: {
    flex: 1,
    alignItems: 'center',
    padding: 10,
    paddingBottom: 16,
    borderRadius: 16,
    borderWidth: 1,
    borderColor: colors.border,
    backgroundColor: colors.bg,
  },
  cardPressed: {
    transform: [{ scale: 0.97 }],
    borderColor: colors.brand,
    backgroundColor: '#faf9ff',
  },
  artWrap: {
    width: '100%',
    aspectRatio: 4 / 3,
    borderRadius: 11,
    overflow: 'hidden',
  },
  art: {
    width: '100%',
    height: '100%',
  },
  cardTitle: {
    fontSize: 14.5,
    fontWeight: '800',
    letterSpacing: -0.25,
    color: colors.ink,
    marginTop: 12,
    textAlign: 'center',
  },
  arrow: {
    color: colors.brand,
  },
  cardDesc: {
    fontSize: 12,
    lineHeight: 16.5,
    color: colors.inkMuted,
    marginTop: 4,
    textAlign: 'center',
    paddingHorizontal: 2,
  },
  footerRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    marginTop: 28,
  },
  footerText: {
    fontSize: 14,
    color: colors.inkMuted,
  },
  footerLink: {
    fontSize: 14,
    fontWeight: '700',
    color: colors.brandInk,
    textDecorationLine: 'underline',
  },
  footnote: {
    fontSize: 11.5,
    color: '#6b7280',
    textAlign: 'center',
    paddingBottom: 12,
  },
});
