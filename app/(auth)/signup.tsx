import { useState } from 'react';
import { useLocalSearchParams, useRouter } from 'expo-router';
import {
  ActivityIndicator,
  KeyboardAvoidingView,
  Platform,
  Pressable,
  ScrollView,
  StyleSheet,
  Text,
  TextInput,
  View,
} from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { api } from '../../src/api/client';
import { BrandLogo } from '../../src/components/BrandLogo';
import { DEFAULT_UNIVERSITY_ID } from '../../src/api/types';
import { useSession } from '../../src/context/SessionContext';
import { colors, radii } from '../../src/theme/tokens';

export default function SignupScreen() {
  const router = useRouter();
  const { intent } = useLocalSearchParams<{ intent?: string }>();
  const isCourier = intent === 'courier';
  const { signIn } = useSession();

  const [firstName, setFirstName] = useState('');
  const [lastName, setLastName] = useState('');
  const [phone, setPhone] = useState('');
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);

  async function handleSignup() {
    if (!firstName.trim() || !lastName.trim() || !phone.trim() || !email.trim() || password.length < 8) {
      setError('Please complete all fields (password must be 8+ characters).');
      return;
    }
    setBusy(true);
    setError(null);
    try {
      const res = await api.auth.register({
        fullName: `${firstName.trim()} ${lastName.trim()}`,
        phone: phone.trim(),
        email: email.trim(),
        password,
        universityId: DEFAULT_UNIVERSITY_ID,
      });
      if (res.data) {
        await signIn(res.data);
        router.replace(isCourier ? '/(tabs)/courier' : '/(tabs)');
      }
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Unable to create account');
    } finally {
      setBusy(false);
    }
  }

  return (
    <SafeAreaView style={styles.root}>
      <KeyboardAvoidingView
        behavior={Platform.OS === 'ios' ? 'padding' : undefined}
        style={{ flex: 1 }}
      >
        <ScrollView contentContainerStyle={styles.scroll} keyboardShouldPersistTaps="handled">
          <View style={{ marginBottom: 16 }}>
            <BrandLogo size="sm" />
          </View>
          <Pressable onPress={() => router.back()} style={styles.backBtn}>
            <Text style={styles.backText}>← Change role</Text>
          </Pressable>

          <Text style={styles.title}>
            {isCourier ? 'Apply as a DIGIYAC courier' : 'Create your account'}
          </Text>
          <Text style={styles.subtitle}>
            {isCourier
              ? 'Create your account first, then finish Ghana Card KYC.'
              : 'Send parcels across Takoradi and Ghana.'}
          </Text>

          <View style={styles.form}>
            <View style={styles.row}>
              <View style={{ flex: 1 }}>
                <Text style={styles.label}>First name</Text>
                <TextInput
                  value={firstName}
                  onChangeText={setFirstName}
                  placeholder="Ama"
                  placeholderTextColor={colors.inkMuted}
                  style={styles.input}
                />
              </View>
              <View style={{ flex: 1 }}>
                <Text style={styles.label}>Last name</Text>
                <TextInput
                  value={lastName}
                  onChangeText={setLastName}
                  placeholder="Mensah"
                  placeholderTextColor={colors.inkMuted}
                  style={styles.input}
                />
              </View>
            </View>

            <Text style={styles.label}>WhatsApp phone</Text>
            <TextInput
              value={phone}
              onChangeText={setPhone}
              placeholder="+233241234567"
              placeholderTextColor={colors.inkMuted}
              keyboardType="phone-pad"
              style={styles.input}
            />

            <Text style={styles.label}>Email address</Text>
            <TextInput
              value={email}
              onChangeText={setEmail}
              placeholder="ama@example.com"
              placeholderTextColor={colors.inkMuted}
              keyboardType="email-address"
              autoCapitalize="none"
              style={styles.input}
            />

            <Text style={styles.label}>Password</Text>
            <TextInput
              value={password}
              onChangeText={setPassword}
              placeholder="8 or more characters"
              placeholderTextColor={colors.inkMuted}
              secureTextEntry
              style={styles.input}
            />

            {error ? <Text style={styles.error}>{error}</Text> : null}

            <Pressable
              disabled={busy}
              onPress={() => void handleSignup()}
              style={({ pressed }) => [styles.cta, pressed && styles.ctaPressed]}
            >
              {busy ? (
                <ActivityIndicator color="#fff" />
              ) : (
                <Text style={styles.ctaText}>
                  {isCourier ? 'Continue to courier KYC' : 'Create account'}
                </Text>
              )}
            </Pressable>
          </View>
        </ScrollView>
      </KeyboardAvoidingView>
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  root: { flex: 1, backgroundColor: colors.bg },
  scroll: { padding: 24, paddingBottom: 48 },
  backBtn: { alignSelf: 'flex-start', paddingVertical: 6, marginBottom: 12 },
  backText: { fontSize: 13.5, fontWeight: '600', color: colors.inkMuted },
  title: { fontSize: 26, fontWeight: '800', letterSpacing: -0.6, color: colors.ink },
  subtitle: { fontSize: 14, color: colors.inkMuted, marginTop: 6 },
  form: { marginTop: 24, gap: 12 },
  row: { flexDirection: 'row', gap: 12 },
  label: { fontSize: 13, fontWeight: '600', color: colors.ink, marginBottom: 4 },
  input: {
    height: 48,
    borderRadius: radii.sm,
    backgroundColor: colors.surfaceMuted,
    paddingHorizontal: 14,
    fontSize: 15,
    color: colors.ink,
  },
  error: {
    backgroundColor: colors.dangerTint,
    color: colors.danger,
    padding: 12,
    borderRadius: radii.sm,
    fontSize: 13,
    fontWeight: '600',
  },
  cta: {
    height: 50,
    borderRadius: radii.pill,
    backgroundColor: colors.brand,
    alignItems: 'center',
    justifyContent: 'center',
    marginTop: 8,
  },
  ctaPressed: { opacity: 0.9, transform: [{ scale: 0.98 }] },
  ctaText: { color: '#fff', fontSize: 15, fontWeight: '700' },
});
