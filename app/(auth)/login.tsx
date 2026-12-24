import { useState } from 'react';
import { Link, useRouter } from 'expo-router';
import {
  ActivityIndicator,
  KeyboardAvoidingView,
  Platform,
  Pressable,
  StyleSheet,
  Text,
  TextInput,
  View,
} from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { api } from '../../src/api/client';
import { BrandLogo } from '../../src/components/BrandLogo';
import { useSession } from '../../src/context/SessionContext';
import { colors, radii } from '../../src/theme/tokens';

export default function LoginScreen() {
  const router = useRouter();
  const { signIn } = useSession();
  const [identifier, setIdentifier] = useState('');
  const [password, setPassword] = useState('');
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);

  async function handleLogin() {
    if (!identifier.trim() || !password) return;
    setBusy(true);
    setError(null);
    try {
      const res = await api.auth.login({ identifier: identifier.trim(), password });
      if (res.data) {
        await signIn(res.data);
        router.replace(res.data.user.role === 'RUNNER' ? '/(tabs)/courier' : '/(tabs)');
      }
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Unable to sign in');
    } finally {
      setBusy(false);
    }
  }

  return (
    <SafeAreaView style={styles.root}>
      <KeyboardAvoidingView
        behavior={Platform.OS === 'ios' ? 'padding' : undefined}
        style={styles.inner}
      >
        <View style={{ marginBottom: 24 }}>
          <BrandLogo />
        </View>
        <Text style={styles.title}>Welcome back</Text>
        <Text style={styles.subtitle}>Sign in with your email or WhatsApp number</Text>

        <View style={styles.form}>
          <Text style={styles.label}>Email or phone</Text>
          <TextInput
            value={identifier}
            onChangeText={setIdentifier}
            placeholder="+233241234567 or ama@example.com"
            placeholderTextColor={colors.inkMuted}
            autoCapitalize="none"
            style={styles.input}
          />

          <Text style={styles.label}>Password</Text>
          <TextInput
            value={password}
            onChangeText={setPassword}
            placeholder="Enter your password"
            placeholderTextColor={colors.inkMuted}
            secureTextEntry
            style={styles.input}
          />

          {error ? <Text style={styles.error}>{error}</Text> : null}

          <Pressable
            disabled={busy}
            onPress={() => void handleLogin()}
            style={({ pressed }) => [styles.cta, pressed && styles.ctaPressed]}
          >
            {busy ? (
              <ActivityIndicator color="#fff" />
            ) : (
              <Text style={styles.ctaText}>Log in</Text>
            )}
          </Pressable>
        </View>

        <View style={styles.footer}>
          <Text style={styles.footerText}>New to DIGIYAC? </Text>
          <Link href="/(auth)/welcome" style={styles.footerLink}>
            Create account
          </Link>
        </View>
      </KeyboardAvoidingView>
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  root: { flex: 1, backgroundColor: colors.bg, paddingHorizontal: 24 },
  inner: { flex: 1, justifyContent: 'center' },
  title: { fontSize: 28, fontWeight: '800', letterSpacing: -0.6, color: colors.ink },
  subtitle: { fontSize: 14.5, color: colors.inkMuted, marginTop: 6 },
  form: { marginTop: 28, gap: 12 },
  label: { fontSize: 13, fontWeight: '600', color: colors.ink },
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
  footer: { flexDirection: 'row', justifyContent: 'center', marginTop: 24 },
  footerText: { fontSize: 14, color: colors.inkMuted },
  footerLink: { fontSize: 14, fontWeight: '700', color: colors.brandInk },
});
