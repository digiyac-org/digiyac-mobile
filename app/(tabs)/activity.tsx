import { useEffect, useState } from 'react';
import { RefreshControl, ScrollView, StyleSheet, Text, View } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { api } from '../../src/api/client';
import { formatMinorCurrency, type DeliveryOrderResponse } from '../../src/api/types';
import { colors, radii } from '../../src/theme/tokens';

export default function ActivityTab() {
  const [orders, setOrders] = useState<DeliveryOrderResponse[]>([]);
  const [refreshing, setRefreshing] = useState(false);

  async function load() {
    setRefreshing(true);
    try {
      const res = await api.deliveries.listMine();
      setOrders(res.data ?? []);
    } catch {
      setOrders([]);
    } finally {
      setRefreshing(false);
    }
  }

  useEffect(() => {
    void load();
  }, []);

  return (
    <SafeAreaView style={styles.root}>
      <ScrollView
        contentContainerStyle={styles.scroll}
        refreshControl={<RefreshControl refreshing={refreshing} onRefresh={() => void load()} />}
      >
        <Text style={styles.title}>Activity</Text>
        {orders.length === 0 ? (
          <View style={styles.emptyCard}>
            <Text style={styles.emptyText}>No deliveries yet. Pull down to refresh.</Text>
          </View>
        ) : (
          orders.map((order) => (
            <View key={order.id} style={styles.card}>
              <View style={styles.row}>
                <Text style={styles.code}>{order.trackingCode}</Text>
                <Text style={styles.badge}>{order.status}</Text>
              </View>
              <Text style={styles.route}>
                {order.pickupLabel} → {order.dropoffLabel}
              </Text>
              <Text style={styles.fee}>
                {formatMinorCurrency(order.deliveryFeeMinor, order.currency)} · {order.paymentMode}
              </Text>
            </View>
          ))
        )}
      </ScrollView>
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  root: { flex: 1, backgroundColor: colors.bg },
  scroll: { padding: 20, gap: 12 },
  title: { fontSize: 24, fontWeight: '800', color: colors.ink },
  emptyCard: { padding: 20, borderRadius: radii.md, backgroundColor: colors.surface },
  emptyText: { fontSize: 14, color: colors.inkMuted },
  card: { padding: 16, borderRadius: radii.md, borderWidth: 1, borderColor: colors.border, gap: 6 },
  row: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center' },
  code: { fontSize: 14, fontWeight: '800', color: colors.ink },
  badge: { fontSize: 11.5, fontWeight: '700', color: colors.brandInk, backgroundColor: colors.brandTint, paddingHorizontal: 10, paddingVertical: 4, borderRadius: radii.pill },
  route: { fontSize: 14, color: colors.ink },
  fee: { fontSize: 13, fontWeight: '600', color: colors.inkMuted },
});
