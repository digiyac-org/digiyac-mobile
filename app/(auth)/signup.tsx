import * as Haptics from 'expo-haptics';
import { Ionicons } from '@expo/vector-icons';
import { Link, useLocalSearchParams, useRouter } from 'expo-router';
import { useState } from 'react';
import {
  ActivityIndicator,
  KeyboardAvoidingView,
  Modal,
  Platform,
  Pressable,
  ScrollView,
  StyleSheet,
  Switch,
  Text,
  TextInput,
  View,
} from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { api } from '../../src/api/client';
import { DEFAULT_UNIVERSITY_ID, type AuthSession } from '../../src/api/types';
import { BrandLogo } from '../../src/components/BrandLogo';
import { useSession } from '../../src/context/SessionContext';
import { colors, radii } from '../../src/theme/tokens';

type WizardStep = 1 | 2 | 3 | 4 | 5;
type LegalDoc = 'terms' | 'privacy' | null;

const POPULAR_CITIES = [
  'Accra, Ghana',
  'Kumasi, Ghana',
  'Takoradi, Ghana',
  'Cape Coast, Ghana',
  'Tamale, Ghana',
  'Tema, Ghana',
] as const;

export default function SignupScreen() {
  const router = useRouter();
  const { intent } = useLocalSearchParams<{ intent?: string }>();
  const [roleIntent, setRoleIntent] = useState<'customer' | 'courier'>(
    intent === 'courier' ? 'courier' : 'customer',
  );
  const isCourier = roleIntent === 'courier';
  const { signIn } = useSession();

  const [step, setStep] = useState<WizardStep>(1);
  const [phone, setPhone] = useState('');
  const [email, setEmail] = useState('');
  const [firstName, setFirstName] = useState('');
  const [lastName, setLastName] = useState('');
  const [password, setPassword] = useState('');
  const [showPassword, setShowPassword] = useState(false);
  const [city, setCity] = useState<string>(POPULAR_CITIES[0]);
  const [agreed, setAgreed] = useState(false);
  const [legalDoc, setLegalDoc] = useState<LegalDoc>(null);
  const [completedSession, setCompletedSession] = useState<AuthSession | null>(null);
  const [focusedField, setFocusedField] = useState<string | null>(null);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const hasMixed =
    password.length >= 8 && /[A-Za-z]/.test(password) && /[^A-Za-z\s]/.test(password);
  const strength =
    password.length === 0 ? 0 : password.length < 8 ? 1 : hasMixed ? 3 : 2;
  const strengthColor =
    strength === 1 ? '#d97706' : strength === 2 ? colors.brand : colors.ok;

  function nextStep(target: WizardStep) {
    void Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Light);
    setError(null);
    setStep(target);
  }

  async function handleCreateAccount() {
    if (!agreed || busy) return;
    setBusy(true);
    setError(null);
    try {
      const res = await api.auth.register({
        fullName: `${firstName.trim()} ${lastName.trim()}`.trim(),
        phone: phone.trim(),
        email: email.trim(),
        password,
        universityId: DEFAULT_UNIVERSITY_ID,
      });
      if (res.data) {
        void Haptics.notificationAsync(Haptics.NotificationFeedbackType.Success);
        setCompletedSession(res.data);
        setStep(5);
      }
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Unable to create account. Check your details.');
    } finally {
      setBusy(false);
    }
  }

  async function handleFinish() {
    if (!completedSession) return;
    await signIn(completedSession);
    router.replace(isCourier ? '/(tabs)/courier' : '/(tabs)');
  }

  const progressPct = `${(Math.min(step, 4) / 4) * 100}%` as const;

  return (
    <SafeAreaView style={styles.root}>
      <View style={styles.topbar}>
        <BrandLogo size="sm" />
        <Pressable
          hitSlop={12}
          accessibilityRole="button"
          onPress={() => setRoleIntent((prev) => (prev === 'courier' ? 'customer' : 'courier'))}
        >
          <Text style={styles.switchLink}>
            {isCourier ? 'Sign up to send' : 'Apply as courier'}
          </Text>
        </Pressable>
      </View>

      <View style={styles.progressTrack}>
        <View style={[styles.progressFill, { width: progressPct }]} />
      </View>

      <KeyboardAvoidingView
        behavior={Platform.OS === 'ios' ? 'padding' : undefined}
        style={{ flex: 1 }}
      >
        <ScrollView
          contentContainerStyle={styles.scroll}
          keyboardShouldPersistTaps="handled"
          showsVerticalScrollIndicator={false}
        >
          {step === 1 && (
            <View style={styles.stage}>
              <Text style={styles.title}>What&apos;s your phone number and email?</Text>

              <View style={styles.fields}>
                <View>
                  <Text style={styles.label}>WhatsApp phone</Text>
                  <TextInput
                    value={phone}
                    onChangeText={setPhone}
                    onFocus={() => setFocusedField('phone')}
                    onBlur={() => setFocusedField(null)}
                    placeholder="+233241234567"
                    placeholderTextColor={colors.inkMuted}
                    keyboardType="phone-pad"
                    style={[styles.input, focusedField === 'phone' && styles.inputFocused]}
                  />
                </View>

                <View>
                  <Text style={styles.label}>Email address</Text>
                  <TextInput
                    value={email}
                    onChangeText={setEmail}
                    onFocus={() => setFocusedField('email')}
                    onBlur={() => setFocusedField(null)}
                    placeholder="ama@example.com"
                    placeholderTextColor={colors.inkMuted}
                    keyboardType="email-address"
                    autoCapitalize="none"
                    style={[styles.input, focusedField === 'email' && styles.inputFocused]}
                  />
                </View>

                <Pressable
                  disabled={!phone.trim() || !email.trim()}
                  onPress={() => nextStep(2)}
                  style={({ pressed }) => [
                    styles.primaryBtn,
                    (!phone.trim() || !email.trim()) && styles.primaryBtnDisabled,
                    pressed && styles.btnPressed,
                  ]}
                >
                  <Text
                    style={[
                      styles.primaryBtnText,
                      (!phone.trim() || !email.trim()) && styles.primaryBtnTextDisabled,
                    ]}
                  >
                    Continue
                  </Text>
                </Pressable>
              </View>

              <View style={styles.dividerRow}>
                <View style={styles.dividerLine} />
                <Text style={styles.dividerText}>or</Text>
                <View style={styles.dividerLine} />
              </View>

              <View style={styles.socialGroup}>
                <View style={styles.socialBtn}>
                  <Ionicons name="logo-google" size={18} color={colors.inkMuted} />
                  <Text style={styles.socialBtnText}>Continue with Google</Text>
                </View>
                <View style={styles.socialBtn}>
                  <Ionicons name="logo-apple" size={18} color={colors.inkMuted} />
                  <Text style={styles.socialBtnText}>Continue with Apple</Text>
                </View>
                <Text style={styles.socialNote}>
                  Social sign-up is coming soon. Continue with your phone and email above.
                </Text>
              </View>

              <View style={styles.footer}>
                <Text style={styles.footerText}>Already have an account? </Text>
                <Link href="/(auth)/login" asChild>
                  <Pressable hitSlop={13} accessibilityRole="link">
                    <Text style={styles.footerLink}>Log in</Text>
                  </Pressable>
                </Link>
              </View>

              <Pressable
                hitSlop={10}
                accessibilityRole="button"
                onPress={() => router.back()}
                style={styles.changeRoleBtn}
              >
                <Text style={styles.changeRoleText}>← Change account type</Text>
              </Pressable>
            </View>
          )}

          {step === 2 && (
            <View style={styles.stage}>
              <Text style={styles.title}>What&apos;s your name?</Text>
              <Text style={styles.subtitle}>Let us know how to properly address you</Text>

              <View style={styles.fields}>
                <View>
                  <Text style={styles.label}>First name</Text>
                  <TextInput
                    value={firstName}
                    onChangeText={setFirstName}
                    onFocus={() => setFocusedField('firstName')}
                    onBlur={() => setFocusedField(null)}
                    placeholder="Please enter first name"
                    placeholderTextColor={colors.inkMuted}
                    style={[styles.input, focusedField === 'firstName' && styles.inputFocused]}
                  />
                </View>

                <View>
                  <Text style={styles.label}>Last name</Text>
                  <TextInput
                    value={lastName}
                    onChangeText={setLastName}
                    onFocus={() => setFocusedField('lastName')}
                    onBlur={() => setFocusedField(null)}
                    placeholder="Please enter surname"
                    placeholderTextColor={colors.inkMuted}
                    style={[styles.input, focusedField === 'lastName' && styles.inputFocused]}
                  />
                </View>

                <Text style={styles.notice}>
                  By continuing, you agree to receive delivery updates via WhatsApp or SMS from DIGIYAC.
                </Text>
              </View>

              <View style={styles.wizardNav}>
                <Pressable
                  accessibilityRole="button"
                  accessibilityLabel="Back"
                  onPress={() => nextStep(1)}
                  style={styles.backCircle}
                >
                  <Ionicons name="arrow-back" size={20} color={colors.ink} />
                </Pressable>
                <Pressable
                  disabled={!firstName.trim() || !lastName.trim()}
                  onPress={() => nextStep(3)}
                  style={[
                    styles.nextPill,
                    (!firstName.trim() || !lastName.trim()) && styles.nextPillDisabled,
                  ]}
                >
                  <Text
                    style={[
                      styles.nextPillText,
                      (!firstName.trim() || !lastName.trim()) && styles.nextPillTextDisabled,
                    ]}
                  >
                    Next →
                  </Text>
                </Pressable>
              </View>
            </View>
          )}

          {step === 3 && (
            <View style={styles.stage}>
              <Text style={styles.title}>Create your password</Text>
              <Text style={styles.subtitle}>Use 8 or more characters and choose your city</Text>

              <View style={styles.fields}>
                <View>
                  <Text style={styles.label}>Password</Text>
                  <View style={styles.passwordWrap}>
                    <TextInput
                      value={password}
                      onChangeText={setPassword}
                      onFocus={() => setFocusedField('password')}
                      onBlur={() => setFocusedField(null)}
                      placeholder="Password (8 or more characters)"
                      placeholderTextColor={colors.inkMuted}
                      secureTextEntry={!showPassword}
                      style={[
                        styles.input,
                        focusedField === 'password' && styles.inputFocused,
                        { paddingRight: 48 },
                      ]}
                    />
                    <Pressable
                      hitSlop={10}
                      accessibilityRole="button"
                      onPress={() => setShowPassword((prev) => !prev)}
                      style={styles.eyeBtn}
                      accessibilityLabel={showPassword ? 'Hide password' : 'Show password'}
                    >
                      <Ionicons
                        name={showPassword ? 'eye-off-outline' : 'eye-outline'}
                        size={20}
                        color={colors.inkMuted}
                      />
                    </Pressable>
                  </View>

                  <View style={styles.strengthRow}>
                    {[1, 2, 3].map((seg) => (
                      <View
                        key={seg}
                        style={[
                          styles.strengthSeg,
                          strength >= seg && { backgroundColor: strengthColor },
                        ]}
                      />
                    ))}
                  </View>
                </View>

                <View>
                  <Text style={styles.label}>City or town in Ghana</Text>
                  <TextInput
                    value={city}
                    onChangeText={setCity}
                    onFocus={() => setFocusedField('city')}
                    onBlur={() => setFocusedField(null)}
                    placeholder="Enter your city or town"
                    placeholderTextColor={colors.inkMuted}
                    style={[styles.input, focusedField === 'city' && styles.inputFocused]}
                  />
                  <View style={[styles.cityChips, { marginTop: 10 }]}>
                    {POPULAR_CITIES.map((c) => {
                      const active = city === c;
                      return (
                        <Pressable
                          key={c}
                          hitSlop={4}
                          accessibilityRole="button"
                          accessibilityState={{ selected: active }}
                          onPress={() => setCity(c)}
                          style={[styles.cityChip, active && styles.cityChipActive]}
                        >
                          <Text style={[styles.cityChipText, active && styles.cityChipTextActive]}>
                            {c.replace(', Ghana', '')}
                          </Text>
                        </Pressable>
                      );
                    })}
                  </View>
                </View>
              </View>

              <View style={styles.wizardNav}>
                <Pressable
                  accessibilityRole="button"
                  accessibilityLabel="Back"
                  onPress={() => nextStep(2)}
                  style={styles.backCircle}
                >
                  <Ionicons name="arrow-back" size={20} color={colors.ink} />
                </Pressable>
                <Pressable
                  disabled={password.length < 8}
                  onPress={() => nextStep(4)}
                  style={[styles.nextPill, password.length < 8 && styles.nextPillDisabled]}
                >
                  <Text
                    style={[
                      styles.nextPillText,
                      password.length < 8 && styles.nextPillTextDisabled,
                    ]}
                  >
                    Next →
                  </Text>
                </Pressable>
              </View>
            </View>
          )}

          {step === 4 && (
            <View style={styles.stage}>
              <Text style={styles.title}>Accept DIGIYAC&apos;s Terms &amp; Review Privacy Notice</Text>
              <Text style={styles.termsCopy}>
                By selecting &quot;I agree&quot; below, I have reviewed and agree to the{' '}
                <Text style={styles.inlineLink} onPress={() => setLegalDoc('terms')}>
                  Terms of Service
                </Text>{' '}
                and acknowledge the{' '}
                <Text style={styles.inlineLink} onPress={() => setLegalDoc('privacy')}>
                  Privacy Policy
                </Text>
                . I am at least 18 years of age.
              </Text>

              <View style={styles.rule} />

              <View style={styles.agreeRow}>
                <Text style={styles.agreeLabel}>I agree</Text>
                <Switch
                  value={agreed}
                  onValueChange={(val) => {
                    void Haptics.selectionAsync();
                    setAgreed(val);
                  }}
                  trackColor={{ false: '#d5d3e2', true: colors.brand }}
                  thumbColor="#ffffff"
                />
              </View>

              {error ? <Text style={styles.error}>{error}</Text> : null}

              <View style={styles.wizardNav}>
                <Pressable
                  disabled={busy}
                  accessibilityRole="button"
                  accessibilityLabel="Back"
                  onPress={() => nextStep(3)}
                  style={styles.backCircle}
                >
                  <Ionicons name="arrow-back" size={20} color={colors.ink} />
                </Pressable>
                <Pressable
                  disabled={!agreed || busy}
                  onPress={() => void handleCreateAccount()}
                  style={[styles.nextPill, (!agreed || busy) && styles.nextPillDisabled]}
                >
                  {busy ? (
                    <ActivityIndicator color="#fff" size="small" />
                  ) : (
                    <Text
                      style={[
                        styles.nextPillText,
                        !agreed && styles.nextPillTextDisabled,
                      ]}
                    >
                      Create account →
                    </Text>
                  )}
                </Pressable>
              </View>
            </View>
          )}

          {step === 5 && (
            <View style={styles.stage}>
              <View style={styles.doneBadge}>
                <Ionicons name="checkmark" size={28} color="#ffffff" />
              </View>

              <Text style={styles.title}>
                You&apos;re all set{firstName.trim() ? `, ${firstName.trim()}` : ''}!
              </Text>
              <Text style={styles.subtitle}>
                {isCourier
                  ? 'Your DIGIYAC account is ready. Complete your quick courier KYC next to start earning on deliveries.'
                  : 'Your DIGIYAC account is ready. Start sending parcels locally and across cities in Ghana.'}
              </Text>

              <View style={styles.summaryBox}>
                <View style={styles.summaryRow}>
                  <Text style={styles.summaryKey}>Email</Text>
                  <Text style={styles.summaryVal}>{email.trim()}</Text>
                </View>
                <View style={styles.summaryRow}>
                  <Text style={styles.summaryKey}>WhatsApp</Text>
                  <Text style={styles.summaryVal}>{phone.trim()}</Text>
                </View>
                <View style={styles.summaryRow}>
                  <Text style={styles.summaryKey}>City</Text>
                  <Text style={styles.summaryVal}>{city}</Text>
                </View>
              </View>

              <Pressable
                onPress={() => void handleFinish()}
                style={({ pressed }) => [styles.primaryBtn, { borderRadius: radii.pill, marginTop: 24 }, pressed && styles.btnPressed]}
              >
                <Text style={styles.primaryBtnText}>
                  {isCourier ? 'Continue to courier KYC →' : 'Start sending parcels →'}
                </Text>
              </Pressable>
            </View>
          )}
        </ScrollView>
      </KeyboardAvoidingView>

      <Modal
        visible={legalDoc !== null}
        animationType="slide"
        presentationStyle="pageSheet"
        onRequestClose={() => setLegalDoc(null)}
      >
        <SafeAreaView style={styles.modalRoot}>
          <View style={styles.modalHeader}>
            <Text style={styles.modalTitle}>
              {legalDoc === 'privacy' ? 'DIGIYAC Privacy Policy' : 'DIGIYAC Terms of Service'}
            </Text>
            <Pressable
              hitSlop={10}
              accessibilityRole="button"
              accessibilityLabel="Close"
              onPress={() => setLegalDoc(null)}
              style={styles.modalClose}
            >
              <Ionicons name="close" size={22} color={colors.ink} />
            </Pressable>
          </View>
          <ScrollView contentContainerStyle={styles.modalBody}>
            {legalDoc === 'privacy' ? (
              <>
                <Text style={styles.modalPara}>
                  DIGIYAC collects your name, WhatsApp number, email, delivery coordinates, and (for couriers) Ghana Card KYC details strictly to fulfill deliveries, protect parcels, and prevent fraud under Ghana&apos;s Data Protection Act (Act 843).
                </Text>
                <Text style={styles.modalPara}>
                  We never sell your personal data to third parties. You may request account deletion at any time via support.
                </Text>
              </>
            ) : (
              <>
                <Text style={styles.modalPara}>
                  DIGIYAC connects senders with verified couriers and inter-city travelers across Ghana in Ghana Cedis (GHS).
                </Text>
                <Text style={styles.modalPara}>
                  Prohibited, illegal, hazardous, or undeclared high-value items are strictly banned. Escrow orders release funds upon verified 4-digit OTP handoff.
                </Text>
              </>
            )}
          </ScrollView>
        </SafeAreaView>
      </Modal>
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  root: { flex: 1, backgroundColor: colors.bg },
  topbar: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    paddingHorizontal: 20,
    paddingVertical: 12,
  },
  switchLink: { fontSize: 13.5, fontWeight: '700', color: colors.brandInk },
  progressTrack: { height: 2, backgroundColor: '#efedf6', width: '100%' },
  progressFill: { height: 2, backgroundColor: colors.brand },
  scroll: { flexGrow: 1, paddingHorizontal: 22, paddingTop: 28, paddingBottom: 40 },
  stage: { flex: 1 },
  title: { fontSize: 25, fontWeight: '800', letterSpacing: -0.6, color: colors.ink, lineHeight: 32 },
  subtitle: { fontSize: 14.5, color: colors.inkMuted, marginTop: 8, lineHeight: 21 },
  fields: { marginTop: 24, gap: 16 },
  label: { fontSize: 13, fontWeight: '600', color: colors.ink, marginBottom: 6 },
  input: {
    height: 48,
    borderRadius: radii.sm,
    borderWidth: 1.5,
    borderColor: 'transparent',
    backgroundColor: colors.surfaceMuted,
    paddingHorizontal: 14,
    fontSize: 15,
    color: colors.ink,
  },
  inputFocused: {
    borderColor: colors.brand,
    backgroundColor: colors.bg,
  },
  passwordWrap: { position: 'relative', justifyContent: 'center' },
  eyeBtn: { position: 'absolute', right: 12, padding: 4 },
  strengthRow: { flexDirection: 'row', gap: 6, marginTop: 8, height: 3 },
  strengthSeg: { flex: 1, borderRadius: 999, backgroundColor: '#eceaf4' },
  cityChips: { flexDirection: 'row', flexWrap: 'wrap', gap: 8 },
  cityChip: {
    paddingHorizontal: 14,
    paddingVertical: 10,
    borderRadius: radii.pill,
    borderWidth: 1,
    borderColor: 'transparent',
    backgroundColor: colors.surfaceMuted,
  },
  cityChipActive: {
    backgroundColor: colors.brandTint,
    borderColor: colors.brand,
  },
  cityChipText: { fontSize: 13, fontWeight: '600', color: colors.inkMuted },
  cityChipTextActive: { color: colors.brandInk },
  primaryBtn: {
    height: 48,
    borderRadius: radii.sm,
    backgroundColor: colors.brand,
    alignItems: 'center',
    justifyContent: 'center',
    marginTop: 6,
  },
  primaryBtnDisabled: { backgroundColor: '#eceaf4' },
  primaryBtnText: { color: '#fff', fontSize: 15, fontWeight: '700' },
  primaryBtnTextDisabled: { color: '#626173' },
  btnPressed: { opacity: 0.92, transform: [{ scale: 0.985 }] },
  dividerRow: { flexDirection: 'row', alignItems: 'center', gap: 12, marginVertical: 20 },
  dividerLine: { flex: 1, height: 1, backgroundColor: colors.border },
  dividerText: { fontSize: 13, color: colors.inkMuted },
  socialGroup: { gap: 10 },
  socialBtn: {
    height: 46,
    borderRadius: radii.sm,
    backgroundColor: colors.surfaceMuted,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 10,
    opacity: 0.72,
  },
  socialBtnText: { fontSize: 14, fontWeight: '600', color: colors.ink },
  socialNote: { fontSize: 12, color: colors.inkMuted, textAlign: 'center', marginTop: 2 },
  footer: { flexDirection: 'row', justifyContent: 'center', marginTop: 22 },
  footerText: { fontSize: 14, color: colors.inkMuted },
  footerLink: { fontSize: 14, fontWeight: '700', color: colors.brandInk, textDecorationLine: 'underline' },
  changeRoleBtn: { alignSelf: 'center', marginTop: 14, padding: 6 },
  changeRoleText: { fontSize: 13, fontWeight: '600', color: colors.inkMuted },
  notice: { fontSize: 12.5, color: colors.inkMuted, lineHeight: 19, marginTop: 4 },
  wizardNav: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    marginTop: 36,
  },
  backCircle: {
    width: 46,
    height: 46,
    borderRadius: 999,
    backgroundColor: '#f1f0f7',
    alignItems: 'center',
    justifyContent: 'center',
  },
  nextPill: {
    height: 46,
    paddingHorizontal: 24,
    borderRadius: radii.pill,
    backgroundColor: colors.brand,
    alignItems: 'center',
    justifyContent: 'center',
  },
  nextPillDisabled: { backgroundColor: '#eceaf4' },
  nextPillText: { color: '#fff', fontSize: 15, fontWeight: '700' },
  nextPillTextDisabled: { color: '#626173' },
  termsCopy: { fontSize: 14.5, color: colors.inkMuted, lineHeight: 22, marginTop: 14 },
  inlineLink: { color: colors.brandInk, fontWeight: '700', textDecorationLine: 'underline' },
  rule: { height: 1, backgroundColor: colors.border, marginVertical: 22 },
  agreeRow: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between' },
  agreeLabel: { fontSize: 16, fontWeight: '700', color: colors.ink },
  error: {
    backgroundColor: colors.dangerTint,
    color: colors.danger,
    padding: 12,
    borderRadius: radii.sm,
    fontSize: 13,
    fontWeight: '600',
    marginTop: 16,
  },
  doneBadge: {
    width: 56,
    height: 56,
    borderRadius: 16,
    backgroundColor: colors.brand,
    alignItems: 'center',
    justifyContent: 'center',
    marginBottom: 20,
  },
  summaryBox: {
    marginTop: 22,
    padding: 16,
    borderRadius: radii.md,
    borderWidth: 1,
    borderColor: colors.border,
    backgroundColor: colors.surface,
    gap: 10,
  },
  summaryRow: { flexDirection: 'row', justifyContent: 'space-between', gap: 12 },
  summaryKey: { fontSize: 13.5, color: colors.inkMuted, fontWeight: '500' },
  summaryVal: { fontSize: 13.5, color: colors.ink, fontWeight: '700', flexShrink: 1, textAlign: 'right' },
  modalRoot: { flex: 1, backgroundColor: colors.bg },
  modalHeader: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    paddingHorizontal: 20,
    paddingVertical: 16,
    borderBottomWidth: 1,
    borderBottomColor: colors.border,
  },
  modalTitle: { fontSize: 18, fontWeight: '800', color: colors.ink },
  modalClose: { padding: 4 },
  modalBody: { padding: 20, gap: 14 },
  modalPara: { fontSize: 14.5, color: colors.inkMuted, lineHeight: 22 },
});
