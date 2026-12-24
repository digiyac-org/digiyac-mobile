import { useEffect, useState } from 'react';
import { ScrollView, StyleSheet, Text, View } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { api } from '../../src/api/client';
import { formatMinorCurrency, type RunnerKycResponse, type WalletSummaryResponse } from '../../src/api/types';
import { useSession } from '../../src/context/SessionContext';
import { colors, radii } from '../../src/theme/tokens';

export default function CourierTab() {
  const { session } = useSession();
  const [kyc, setKyc] = useState<RunnerKycResponse | null>(null);
  const [wallet, setWallet] = useState<WalletSummaryResponse | null>(null);

  useEffect(() => {
    void api.runners.me().then((r) => setKyc(r.data)).catch(() => setKyc(null));
    void api.wallets.me().then((w) => setWallet(w.data)).catch(() => setWallet(null));
  }, []);

  return (
    <SafeAreaView style={styles.root}>
      <ScrollView contentContainerStyle={styles.scroll}>
        <Text style={styles.title}>Courier Hub</Text>
        <Text style={styles.sub}>
          Role: {session?.user.role ?? 'CUSTOMER'} · KYC: {kyc?.kycStatus ?? 'NOT SUBMITTED'}
        </Text>

        {wallet ? (
          <View style={styles.card}>
            <Text style={styles.cardLabel}>Available Wallet Balance</Text>
            <Text style={styles.balance}>
              {formatMinorCurrency(wallet.availableBalanceMinor, wallet.currency)}
            </Text>
            <Text style={styles.meta}>
              Locked in escrow: {formatMinorCurrency(wallet.lockedBalanceMinor, wallet.currency)}
            </Text>
          </View>
        ) : null}

        <View style={styles.card}>
          <Text style={styles.cardTitle}>Next Mobile Milestones for Team</Text>
          <Text style={styles.meta}>1. Live background GPS heartbeat via expo-location + expo-task-manager</Text>
          <Text style={styles.meta}>2. Real-time STOMP dispatch wave offers + Push notifications</Text>
          <Text style={styles.meta}>3. Smile ID / Dojah native Ghana Card biometric KYC capture</Text>
        </View>
      </ScrollView>
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  root: { flex: 1, backgroundColor: colors.bg },
  scroll: { padding: 20, gap: 14 },
  title: { fontSize: 24, fontWeight: '800', color: colors.ink },
  sub: { fontSize: 13.5, color: colors.inkMuted },
  card: { padding: 18, borderRadius: radii.md, borderWidth: 1, borderColor: colors.border, backgroundColor: colors.surface, gap: 6 },
  cardLabel: { fontSize: 12.5, fontWeight: '600', color: colors.inkMuted },
  cardTitle: { fontSize: 15, fontWeight: '800', color: colors.ink, marginBottom: 4 },
  balance: { fontSize: 28, fontWeight: '800', color: colors.ink },
  meta: { fontSize: 13, color: colors.inkMuted, lineHeight: 19 },
});
