import * as Haptics from 'expo-haptics';
import * as Linking from 'expo-linking';
import * as Location from 'expo-location';
import { Ionicons } from '@expo/vector-icons';
import { useEffect, useRef, useState } from 'react';
import {
  AccessibilityInfo,
  ActivityIndicator,
  Animated,
  Easing,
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
import {
  DEFAULT_UNIVERSITY_ID,
  distanceMeters,
  estimateDeliveryFeeMinor,
  formatMinorCurrency,
  GHANA_LANDMARKS,
  type Coordinates,
  type DeliveryOrderResponse,
  type LandmarkPreset,
  type OrderCreatedResponse,
  type OrderStatus,
  type PaymentChannel,
  type PaymentMode,
  type PaymentTransactionResponse,
} from '../../src/api/types';
import { useSession } from '../../src/context/SessionContext';
import { colors, radii } from '../../src/theme/tokens';

const PACKAGE_PRESETS = [
  'Documents',
  'Small parcel',
  'Food & groceries',
  'Electronics',
] as const;

const PAYMENT_CHANNELS: ReadonlyArray<{
  id: PaymentChannel;
  label: string;
  hint: string;
  icon: keyof typeof Ionicons.glyphMap;
}> = [
  { id: 'MTN_MOMO', label: 'MTN MoMo', hint: 'Instant prompt', icon: 'phone-portrait-outline' },
  { id: 'TELECEL_CASH', label: 'Telecel Cash', hint: 'Mobile Money', icon: 'phone-portrait-outline' },
  { id: 'AT_MONEY', label: 'AT Money', hint: 'AirtelTigo', icon: 'phone-portrait-outline' },
  { id: 'CARD', label: 'Card', hint: 'Visa / Mastercard', icon: 'card-outline' },
];

const PROHIBITED_ITEMS_POLICY =
  'You may not send illegal substances, weapons, explosives, flammable or hazardous materials, stolen property, counterfeit currency, live animals, or any item restricted under Ghanaian law. Couriers may inspect exterior packaging and refuse any parcel that appears unsafe, unsealed, or unlawful.';

const ASSIGNED_OR_LATER_STATUSES: ReadonlySet<OrderStatus> = new Set([
  'ASSIGNED',
  'ARRIVED_PICKUP',
  'PICKED_UP',
  'IN_TRANSIT',
  'ARRIVED_DROPOFF',
  'ARRIVED_AT_DROPOFF',
  'DELIVERED',
]);

function isSafeHttpsUrl(url: string | null | undefined): url is string {
  if (!url) return false;
  try {
    return new URL(url).protocol === 'https:';
  } catch {
    return false;
  }
}

function normalizeGhanaPhone(raw: string): string | null {
  const digits = raw.replace(/\D/g, '');
  if (digits.startsWith('233') && digits.length === 12) {
    return `0${digits.slice(3)}`;
  }
  if (digits.startsWith('0') && digits.length === 10) {
    return digits;
  }
  return null;
}

function formatDistance(meters: number): string {
  if (!Number.isFinite(meters) || meters <= 0) return '0 m';
  if (meters < 1000) return `${Math.round(meters)} m`;
  return `${(meters / 1000).toFixed(1)} km`;
}

function formatElapsed(seconds: number): string {
  const mins = Math.floor(seconds / 60);
  const secs = seconds % 60;
  return `${mins}:${String(secs).padStart(2, '0')}`;
}

function statusHeadingFor(status: OrderStatus): string {
  switch (status) {
    case 'DELIVERED':
      return 'Parcel Delivered';
    case 'ARRIVED_DROPOFF':
    case 'ARRIVED_AT_DROPOFF':
      return 'Courier at Drop-off';
    case 'PICKED_UP':
    case 'IN_TRANSIT':
      return 'Parcel in Transit';
    case 'ARRIVED_PICKUP':
      return 'Courier at Pickup';
    default:
      return 'Courier Assigned';
  }
}

function humanStatusLabel(status: OrderStatus): string {
  return status.replace(/_/g, ' ');
}

function MatchingRadar({ reduceMotion }: { reduceMotion: boolean }) {
  const ringA = useRef(new Animated.Value(0)).current;
  const ringB = useRef(new Animated.Value(0)).current;

  useEffect(() => {
    if (reduceMotion) {
      ringA.setValue(0.35);
      ringB.setValue(0.75);
      return;
    }

    ringA.setValue(0);
    ringB.setValue(0);

    const loopA = Animated.loop(
      Animated.timing(ringA, {
        toValue: 1,
        duration: 1800,
        easing: Easing.out(Easing.cubic),
        useNativeDriver: true,
      }),
    );

    const loopB = Animated.loop(
      Animated.timing(ringB, {
        toValue: 1,
        duration: 1800,
        easing: Easing.out(Easing.cubic),
        useNativeDriver: true,
      }),
    );

    loopA.start();
    const delayTimer = setTimeout(() => {
      loopB.start();
    }, 900);

    return () => {
      clearTimeout(delayTimer);
      loopA.stop();
      loopB.stop();
      ringA.setValue(0);
      ringB.setValue(0);
    };
  }, [reduceMotion, ringA, ringB]);

  const ringAStyle = reduceMotion
    ? { transform: [{ scale: 1.18 }], opacity: 0.22 }
    : {
        transform: [
          {
            scale: ringA.interpolate({
              inputRange: [0, 1],
              outputRange: [0.76, 1.56],
            }),
          },
        ],
        opacity: ringA.interpolate({
          inputRange: [0, 0.2, 1],
          outputRange: [0.42, 0.34, 0],
        }),
      };

  const ringBStyle = reduceMotion
    ? { transform: [{ scale: 1.44 }], opacity: 0.12 }
    : {
        transform: [
          {
            scale: ringB.interpolate({
              inputRange: [0, 1],
              outputRange: [0.76, 1.56],
            }),
          },
        ],
        opacity: ringB.interpolate({
          inputRange: [0, 0.2, 1],
          outputRange: [0.36, 0.28, 0],
        }),
      };

  return (
    <View style={styles.radarStage} accessible accessibilityLabel="Searching for nearby couriers">
      <Animated.View style={[styles.radarRing, ringAStyle]} />
      <Animated.View style={[styles.radarRing, ringBStyle]} />
      <View style={styles.radarCore}>
        <Ionicons name="cube-outline" size={28} color="#ffffff" />
      </View>
    </View>
  );
}

function RouteTimeline({
  pickupLabel,
  dropoffLabel,
  receiverLabel,
}: {
  pickupLabel: string;
  dropoffLabel: string;
  receiverLabel: string;
}) {
  return (
    <View style={styles.timelineCard}>
      <View style={styles.timelineRow}>
        <View style={styles.timelineTrack}>
          <View style={styles.dotPickup} />
          <View style={styles.timelineConnector} />
        </View>
        <View style={styles.timelineCopy}>
          <Text style={styles.timelineEyebrow}>PICKUP</Text>
          <Text style={styles.timelineValue}>{pickupLabel}</Text>
        </View>
      </View>
      <View style={styles.timelineRow}>
        <View style={styles.timelineTrack}>
          <View style={styles.dotDropoff} />
        </View>
        <View style={styles.timelineCopy}>
          <Text style={styles.timelineEyebrow}>
            DROP-OFF{receiverLabel ? ` · ${receiverLabel}` : ''}
          </Text>
          <Text style={styles.timelineValue}>{dropoffLabel}</Text>
        </View>
      </View>
    </View>
  );
}

export default function SendTab() {
  const { session } = useSession();

  const defaultPickup = GHANA_LANDMARKS[0];
  const defaultDropoff = GHANA_LANDMARKS[1];

  const [pickupLandmarkId, setPickupLandmarkId] = useState<string | null>(defaultPickup.id);
  const [pickupLabel, setPickupLabel] = useState(defaultPickup.name);
  const [pickupCoords, setPickupCoords] = useState<Coordinates>({
    lat: defaultPickup.lat,
    lng: defaultPickup.lng,
  });

  const [dropoffLandmarkId, setDropoffLandmarkId] = useState<string | null>(defaultDropoff.id);
  const [dropoffLabel, setDropoffLabel] = useState(defaultDropoff.name);
  const [dropoffCoords, setDropoffCoords] = useState<Coordinates>({
    lat: defaultDropoff.lat,
    lng: defaultDropoff.lng,
  });

  const [receiverName, setReceiverName] = useState('');
  const [receiverPhone, setReceiverPhone] = useState('');
  const [description, setDescription] = useState('');
  const [paymentMode, setPaymentMode] = useState<PaymentMode>('ESCROW');
  const [prohibitedItemsConfirmed, setProhibitedItemsConfirmed] = useState(false);
  const [attestationError, setAttestationError] = useState<string | null>(null);

  const [gpsTarget, setGpsTarget] = useState<'pickup' | 'dropoff' | null>(null);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const [createdOrder, setCreatedOrder] = useState<OrderCreatedResponse | null>(null);
  const [liveOrder, setLiveOrder] = useState<DeliveryOrderResponse | null>(null);
  const [elapsedSec, setElapsedSec] = useState(0);
  const [orderActionBusy, setOrderActionBusy] = useState(false);

  const [channel, setChannel] = useState<PaymentChannel>('MTN_MOMO');
  const [checkoutEmail, setCheckoutEmail] = useState(session?.user.email ?? '');
  const [checkoutPhone, setCheckoutPhone] = useState(session?.user.phone ?? '');
  const [paymentTx, setPaymentTx] = useState<PaymentTransactionResponse | null>(null);
  const [paymentBusy, setPaymentBusy] = useState(false);
  const [verifyingPayment, setVerifyingPayment] = useState(false);
  const [paymentError, setPaymentError] = useState<string | null>(null);
  const [paymentNotice, setPaymentNotice] = useState<string | null>(null);

  const [reduceMotion, setReduceMotion] = useState(false);

  const mountedRef = useRef(true);
  const pollSeqRef = useRef(0);
  const assignedHapticFiredRef = useRef(false);

  useEffect(() => {
    mountedRef.current = true;
    return () => {
      mountedRef.current = false;
    };
  }, []);

  useEffect(() => {
    let active = true;
    void AccessibilityInfo.isReduceMotionEnabled()
      .then((enabled) => {
        if (active) setReduceMotion(Boolean(enabled));
      })
      .catch(() => undefined);

    const sub = AccessibilityInfo.addEventListener('reduceMotionChanged', (enabled) => {
      if (active) setReduceMotion(Boolean(enabled));
    });

    return () => {
      active = false;
      sub.remove();
    };
  }, []);

  useEffect(() => {
    if (!session) {
      pollSeqRef.current += 1;
      assignedHapticFiredRef.current = false;
      setCreatedOrder(null);
      setLiveOrder(null);
      setPaymentTx(null);
      setPaymentError(null);
      setPaymentNotice(null);
      setElapsedSec(0);
      setCheckoutEmail('');
      setCheckoutPhone('');
      return;
    }

    setCheckoutEmail((prev) => prev || session.user.email || '');
    setCheckoutPhone((prev) => prev || session.user.phone || '');
  }, [session]);

  const liveOrderId = liveOrder?.id ?? null;
  const liveOrderStatus = liveOrder?.status ?? null;

  useEffect(() => {
    if (
      !session ||
      !liveOrderId ||
      (liveOrderStatus !== 'AWAITING_PAYMENT' && liveOrderStatus !== 'SEARCHING_RUNNER')
    ) {
      return;
    }

    let cancelled = false;

    const poll = async () => {
      const seq = ++pollSeqRef.current;
      try {
        const res = await api.deliveries.getById(liveOrderId);
        if (!cancelled && mountedRef.current && seq === pollSeqRef.current && res.data) {
          setLiveOrder(res.data);
        }
      } catch {
        // Ignore transient polling failures
      }
    };

    const interval = setInterval(() => {
      void poll();
    }, 3_000);

    return () => {
      cancelled = true;
      clearInterval(interval);
    };
  }, [session, liveOrderId, liveOrderStatus]);

  useEffect(() => {
    if (liveOrderStatus !== 'SEARCHING_RUNNER') {
      setElapsedSec(0);
      return;
    }

    setElapsedSec(0);
    const interval = setInterval(() => {
      setElapsedSec((prev) => prev + 1);
    }, 1_000);

    return () => {
      clearInterval(interval);
    };
  }, [liveOrderId, liveOrderStatus]);

  useEffect(() => {
    if (liveOrderStatus && ASSIGNED_OR_LATER_STATUSES.has(liveOrderStatus)) {
      if (!assignedHapticFiredRef.current) {
        assignedHapticFiredRef.current = true;
        void Haptics.notificationAsync(Haptics.NotificationFeedbackType.Success);
      }
    }
  }, [liveOrderStatus]);

  const meters = distanceMeters(pickupCoords, dropoffCoords);
  const baseFeeMinor = 500;
  const estimatedFee = estimateDeliveryFeeMinor(meters);
  const distanceFeeMinor = Math.max(0, estimatedFee - baseFeeMinor);
  const isMoMoChannel = channel !== 'CARD';

  function selectLandmark(target: 'pickup' | 'dropoff', lm: LandmarkPreset) {
    void Haptics.selectionAsync();
    if (target === 'pickup') {
      setPickupLandmarkId(lm.id);
      setPickupLabel(lm.name);
      setPickupCoords({ lat: lm.lat, lng: lm.lng });
    } else {
      setDropoffLandmarkId(lm.id);
      setDropoffLabel(lm.name);
      setDropoffCoords({ lat: lm.lat, lng: lm.lng });
    }
  }

  function swapRoute() {
    void Haptics.selectionAsync();
    const prevPickupId = pickupLandmarkId;
    const prevPickupLabel = pickupLabel;
    const prevPickupCoords = pickupCoords;

    setPickupLandmarkId(dropoffLandmarkId);
    setPickupLabel(dropoffLabel);
    setPickupCoords(dropoffCoords);

    setDropoffLandmarkId(prevPickupId);
    setDropoffLabel(prevPickupLabel);
    setDropoffCoords(prevPickupCoords);
  }

  async function handleUseGps(target: 'pickup' | 'dropoff') {
    if (gpsTarget !== null) return;
    setError(null);
    setGpsTarget(target);
    try {
      const permission = await Location.requestForegroundPermissionsAsync();
      if (!mountedRef.current) return;
      if (permission.status !== 'granted') {
        setError('Location permission was denied. Pick a landmark or enter a location label instead.');
        return;
      }

      const pos = await Location.getCurrentPositionAsync({
        accuracy: Location.Accuracy.Balanced,
      });
      if (!mountedRef.current) return;

      const coords: Coordinates = {
        lat: pos.coords.latitude,
        lng: pos.coords.longitude,
      };
      if (target === 'pickup') {
        setPickupLandmarkId(null);
        setPickupCoords(coords);
        setPickupLabel('Current GPS location');
      } else {
        setDropoffLandmarkId(null);
        setDropoffCoords(coords);
        setDropoffLabel('Current GPS location');
      }
      void Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Light);
    } catch {
      if (mountedRef.current) {
        setError('Unable to read your current GPS location. Select a landmark or try again.');
      }
    } finally {
      if (mountedRef.current) {
        setGpsTarget(null);
      }
    }
  }

  async function handleBook() {
    if (busy) return;
    setError(null);

    if (!session) {
      setError('Please sign in to send a parcel.');
      return;
    }

    const cleanPickup = pickupLabel.trim();
    const cleanDropoff = dropoffLabel.trim();
    const cleanReceiverName = receiverName.trim();
    const cleanReceiverPhone = receiverPhone.trim();
    const cleanDescription = description.trim();

    if (!cleanPickup || !cleanDropoff) {
      setError('Enter both a pickup location and a drop-off location.');
      return;
    }
    if (!cleanReceiverName || !cleanReceiverPhone || !cleanDescription) {
      setError('Enter the receiver name, phone number (+233...), and parcel description.');
      return;
    }
    if (cleanReceiverPhone.replace(/\D/g, '').length < 9) {
      setError('Enter a valid Ghanaian phone number (for example +233 24 123 4567).');
      return;
    }

    if (!prohibitedItemsConfirmed) {
      setAttestationError(
        'Please confirm the parcel contains no prohibited items before sending.',
      );
      void Haptics.notificationAsync(Haptics.NotificationFeedbackType.Warning);
      return;
    }

    setAttestationError(null);
    setBusy(true);
    try {
      const res = await api.deliveries.create({
        universityId: session.user.universityId || DEFAULT_UNIVERSITY_ID,
        pickupLabel: cleanPickup,
        pickupLat: pickupCoords.lat,
        pickupLng: pickupCoords.lng,
        dropoffLabel: cleanDropoff,
        dropoffLat: dropoffCoords.lat,
        dropoffLng: dropoffCoords.lng,
        receiverName: cleanReceiverName,
        receiverPhone: cleanReceiverPhone,
        packageDescription: cleanDescription,
        paymentMode,
        prohibitedItemsConfirmed: true,
      });

      if (!mountedRef.current) return;
      if (!res.data?.order) {
        throw new Error('Order response was incomplete. Please check Activity.');
      }

      pollSeqRef.current += 1;
      assignedHapticFiredRef.current = false;
      setPaymentTx(null);
      setPaymentError(null);
      setPaymentNotice(null);
      setCheckoutEmail(session.user.email ?? '');
      setCheckoutPhone(session.user.phone ?? '');
      setCreatedOrder(res.data);
      setLiveOrder(res.data.order);
      void Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Light);
    } catch (err) {
      if (mountedRef.current) {
        setError(err instanceof Error ? err.message : 'Could not create order. Please try again.');
      }
    } finally {
      if (mountedRef.current) {
        setBusy(false);
      }
    }
  }

  async function handleInitializeEscrow() {
    if (!liveOrder || paymentBusy) return;
    setPaymentError(null);
    setPaymentNotice(null);

    const cleanEmail = checkoutEmail.trim().toLowerCase();
    if (!cleanEmail || !cleanEmail.includes('@')) {
      setPaymentError('Enter a valid email address for your Paystack receipt.');
      return;
    }

    let normalizedPhone: string | undefined;
    if (isMoMoChannel) {
      const parsed = normalizeGhanaPhone(checkoutPhone);
      if (!parsed) {
        setPaymentError('Enter a valid 10-digit Ghana mobile money number (for example 0241234567).');
        return;
      }
      normalizedPhone = parsed;
    }

    setPaymentBusy(true);
    try {
      const res = await api.payments.fundOrderEscrow(liveOrder.id, {
        channel,
        email: cleanEmail,
        ...(normalizedPhone ? { phoneNumber: normalizedPhone } : {}),
      });
      if (!mountedRef.current) return;
      if (!res.data) {
        throw new Error('Paystack did not return a payment transaction.');
      }
      setPaymentTx(res.data);
      void Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Light);

      if (res.data.channel === 'CARD') {
        if (res.data.authorizationUrl && !isSafeHttpsUrl(res.data.authorizationUrl)) {
          setPaymentError('Checkout link was blocked because it does not use a secure https URL.');
        } else if (res.data.authorizationUrl) {
          setPaymentNotice('Tap Open Paystack Checkout to complete your card payment, then verify status.');
        }
      } else {
        setPaymentNotice(
          res.data.displayText ||
            'Approve the Mobile Money prompt on your phone, then tap Verify payment status.',
        );
      }
    } catch (err) {
      if (mountedRef.current) {
        setPaymentError(
          err instanceof Error ? err.message : 'Unable to start Paystack payment. Please try again.',
        );
      }
    } finally {
      if (mountedRef.current) {
        setPaymentBusy(false);
      }
    }
  }

  async function handleOpenPaystackUrl(url: string | null) {
    setPaymentError(null);
    if (!isSafeHttpsUrl(url)) {
      setPaymentError('Checkout link was blocked because it is not a valid https URL.');
      return;
    }
    try {
      await Linking.openURL(url);
    } catch {
      if (mountedRef.current) {
        setPaymentError('Unable to open Paystack checkout in your browser.');
      }
    }
  }

  async function handleVerifyPayment() {
    if (!liveOrder || !paymentTx || verifyingPayment) return;
    setPaymentError(null);
    setPaymentNotice(null);
    setVerifyingPayment(true);
    try {
      const verifySeq = ++pollSeqRef.current;
      const res = await api.payments.verify(paymentTx.reference);
      if (!mountedRef.current || verifySeq !== pollSeqRef.current) return;
      const updatedTx = res.data;
      if (!updatedTx) {
        throw new Error('Verification returned an empty response.');
      }
      setPaymentTx(updatedTx);

      if (updatedTx.status === 'SUCCESS') {
        const orderSeq = ++pollSeqRef.current;
        void Haptics.notificationAsync(Haptics.NotificationFeedbackType.Success);
        const orderRes = await api.deliveries.getById(liveOrder.id).catch(() => null);
        if (!mountedRef.current || orderSeq !== pollSeqRef.current) return;
        if (orderRes?.data) {
          setLiveOrder(orderRes.data);
        } else {
          setLiveOrder((prev) => (prev ? { ...prev, status: 'SEARCHING_RUNNER' } : prev));
        }
      } else if (updatedTx.status === 'CREDITED_TO_WALLET') {
        const orderSeq = ++pollSeqRef.current;
        setPaymentNotice(
          updatedTx.gatewayResponse ||
            'Payment succeeded and was credited to your DIGIYAC wallet balance.',
        );
        const orderRes = await api.deliveries.getById(liveOrder.id).catch(() => null);
        if (mountedRef.current && orderSeq === pollSeqRef.current && orderRes?.data) {
          setLiveOrder(orderRes.data);
        }
      } else if (updatedTx.status === 'PENDING' || updatedTx.status === 'INITIALIZED') {
        setPaymentNotice(
          'Payment is still awaiting confirmation from Paystack. Complete the prompt and check again.',
        );
      } else {
        setPaymentError(
          updatedTx.failureReason ||
            updatedTx.gatewayResponse ||
            'Payment was not completed. Please try again.',
        );
      }
    } catch (err) {
      if (mountedRef.current) {
        setPaymentError(
          err instanceof Error ? err.message : 'Could not verify payment status. Try again.',
        );
      }
    } finally {
      if (mountedRef.current) {
        setVerifyingPayment(false);
      }
    }
  }

  async function handleCancelOrder() {
    if (!liveOrder || orderActionBusy) return;
    const cancelSeq = ++pollSeqRef.current;
    setOrderActionBusy(true);
    setError(null);
    setPaymentError(null);
    try {
      const res = await api.deliveries.cancel(liveOrder.id);
      if (!mountedRef.current || cancelSeq !== pollSeqRef.current) return;
      pollSeqRef.current += 1;
      if (res.data) {
        setLiveOrder(res.data);
      } else {
        setLiveOrder((prev) => (prev ? { ...prev, status: 'CANCELLED' } : prev));
      }
      void Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Medium);
    } catch (err) {
      if (mountedRef.current && cancelSeq === pollSeqRef.current) {
        setError(err instanceof Error ? err.message : 'Unable to cancel request.');
      }
    } finally {
      if (mountedRef.current) {
        setOrderActionBusy(false);
      }
    }
  }

  function resetToNewRequest() {
    pollSeqRef.current += 1;
    assignedHapticFiredRef.current = false;
    setCreatedOrder(null);
    setLiveOrder(null);
    setElapsedSec(0);
    setError(null);
    setPaymentTx(null);
    setPaymentError(null);
    setPaymentNotice(null);
    setReceiverName('');
    setReceiverPhone('');
    setDescription('');
    setProhibitedItemsConfirmed(false);
    setAttestationError(null);
    void Haptics.selectionAsync();
  }

  if (createdOrder && liveOrder) {
    const order = liveOrder;
    const receiverDisplay = order.receiverName || receiverName.trim();
    const isTerminalCancelled = order.status === 'CANCELLED' || order.status === 'REFUNDED';
    const isAssignedOrLater = ASSIGNED_OR_LATER_STATUSES.has(order.status);
    const showCodes = isAssignedOrLater;
    const elapsedFormatted = formatElapsed(elapsedSec);
    const searchingStageCopy =
      elapsedSec < 15
        ? 'Notifying verified couriers closest to your pickup point.'
        : elapsedSec < 45
          ? 'Expanding search radius to nearby riders and couriers.'
          : 'Still scanning active couriers around your pickup area.';

    const paymentBadgeLabel =
      order.paymentMode === 'ESCROW' ? 'Escrow protected' : 'Pay on delivery';

    const canInitializePayment =
      !paymentTx || paymentTx.status === 'FAILED' || paymentTx.status === 'ABANDONED';
    const safeCheckoutUrl = isSafeHttpsUrl(paymentTx?.authorizationUrl)
      ? paymentTx.authorizationUrl
      : null;

    return (
      <SafeAreaView style={styles.root} edges={['top']}>
        <KeyboardAvoidingView
          behavior={Platform.OS === 'ios' ? 'padding' : undefined}
          style={styles.flex1}
        >
          <ScrollView
            contentContainerStyle={styles.scroll}
            keyboardShouldPersistTaps="handled"
            showsVerticalScrollIndicator={false}
          >
            {error ? (
              <View accessibilityRole="alert" style={styles.errorBanner}>
                <Ionicons name="alert-circle-outline" size={18} color={colors.danger} />
                <Text style={styles.errorBannerText}>{error}</Text>
              </View>
            ) : null}

            {order.status === 'AWAITING_PAYMENT' && (
              <View style={styles.statusShell}>
                <View style={styles.statusHero}>
                  <View style={styles.heroMetaRow}>
                    <View style={styles.stepPill}>
                      <Text style={styles.stepPillText}>Step 1 of 2 · Escrow</Text>
                    </View>
                    <Text style={[styles.trackingMono, styles.tabular]}>{order.trackingCode}</Text>
                  </View>
                  <Text style={styles.statusTitle}>Complete escrow payment</Text>
                  <Text style={styles.statusSub}>
                    Funds stay protected in escrow and release only after the 4-digit delivery OTP is verified. Nearby couriers are alerted the moment payment confirms.
                  </Text>
                </View>

                <View style={styles.statusBody}>
                  <RouteTimeline
                    pickupLabel={order.pickupLabel}
                    dropoffLabel={order.dropoffLabel}
                    receiverLabel={receiverDisplay}
                  />

                  <View style={styles.totalRow}>
                    <Text style={styles.totalLabel}>Escrow total</Text>
                    <Text style={[styles.totalValue, styles.tabular]}>
                      {formatMinorCurrency(order.deliveryFeeMinor, order.currency)}
                    </Text>
                  </View>

                  <View style={styles.sectionBlock}>
                    <Text style={styles.fieldLabel}>Payment channel</Text>
                    <View style={styles.channelGrid}>
                      {PAYMENT_CHANNELS.map((item) => {
                        const selected = channel === item.id;
                        return (
                          <Pressable
                            key={item.id}
                            accessibilityRole="button"
                            accessibilityState={{ selected }}
                            disabled={paymentBusy || verifyingPayment}
                            onPress={() => {
                              void Haptics.selectionAsync();
                              setChannel(item.id);
                              setPaymentError(null);
                              if (
                                paymentTx &&
                                paymentTx.status !== 'CREDITED_TO_WALLET' &&
                                paymentTx.status !== 'SUCCESS'
                              ) {
                                setPaymentTx(null);
                                setPaymentNotice(null);
                              }
                            }}
                            style={({ pressed }) => [
                              styles.channelCard,
                              selected && styles.channelCardActive,
                              pressed && styles.pressed,
                            ]}
                          >
                            <Ionicons
                              name={item.icon}
                              size={18}
                              color={selected ? colors.brand : colors.inkMuted}
                            />
                            <Text style={[styles.channelTitle, selected && styles.channelTitleActive]}>
                              {item.label}
                            </Text>
                            <Text style={styles.channelHint}>{item.hint}</Text>
                          </Pressable>
                        );
                      })}
                    </View>
                  </View>

                  <View style={styles.sectionBlock}>
                    <Text style={styles.fieldLabel}>Receipt email</Text>
                    <TextInput
                      value={checkoutEmail}
                      onChangeText={setCheckoutEmail}
                      placeholder="you@example.com"
                      placeholderTextColor={colors.inkMuted}
                      keyboardType="email-address"
                      autoCapitalize="none"
                      autoCorrect={false}
                      style={styles.input}
                    />
                  </View>

                  {isMoMoChannel && (
                    <View style={styles.sectionBlock}>
                      <Text style={styles.fieldLabel}>Mobile Money number</Text>
                      <TextInput
                        value={checkoutPhone}
                        onChangeText={setCheckoutPhone}
                        placeholder="+233 24 123 4567"
                        placeholderTextColor={colors.inkMuted}
                        keyboardType="phone-pad"
                        style={styles.input}
                      />
                    </View>
                  )}

                  {paymentError ? (
                    <View accessibilityRole="alert" style={styles.errorBanner}>
                      <Ionicons name="alert-circle-outline" size={18} color={colors.danger} />
                      <Text style={styles.errorBannerText}>{paymentError}</Text>
                    </View>
                  ) : null}

                  {paymentNotice ? (
                    <View
                      style={[
                        styles.noticeBanner,
                        paymentTx?.status === 'CREDITED_TO_WALLET' && styles.noticeBannerOk,
                      ]}
                    >
                      <Ionicons
                        name={
                          paymentTx?.status === 'CREDITED_TO_WALLET'
                            ? 'wallet-outline'
                            : 'information-circle-outline'
                        }
                        size={18}
                        color={
                          paymentTx?.status === 'CREDITED_TO_WALLET'
                            ? colors.ok
                            : colors.brandInk
                        }
                      />
                      <Text
                        style={[
                          styles.noticeBannerText,
                          paymentTx?.status === 'CREDITED_TO_WALLET' && styles.noticeBannerTextOk,
                        ]}
                      >
                        {paymentNotice}
                      </Text>
                    </View>
                  ) : null}

                  {paymentTx ? (
                    <View style={styles.txCard}>
                      <View style={styles.txTopRow}>
                        <Text style={styles.txLabel}>Paystack reference</Text>
                        <Text style={[styles.txRef, styles.tabular]}>{paymentTx.reference}</Text>
                      </View>
                      <View style={styles.txTopRow}>
                        <Text style={styles.txLabel}>Status</Text>
                        <View
                          style={[
                            styles.txStatusBadge,
                            (paymentTx.status === 'SUCCESS' ||
                              paymentTx.status === 'CREDITED_TO_WALLET') &&
                              styles.txStatusBadgeOk,
                            (paymentTx.status === 'FAILED' ||
                              paymentTx.status === 'ABANDONED') &&
                              styles.txStatusBadgeDanger,
                          ]}
                        >
                          <Text
                            style={[
                              styles.txStatusText,
                              (paymentTx.status === 'SUCCESS' ||
                                paymentTx.status === 'CREDITED_TO_WALLET') &&
                                styles.txStatusTextOk,
                              (paymentTx.status === 'FAILED' ||
                                paymentTx.status === 'ABANDONED') &&
                                styles.txStatusTextDanger,
                            ]}
                          >
                            {paymentTx.status.replace(/_/g, ' ')}
                          </Text>
                        </View>
                      </View>

                      {paymentTx.channel === 'CARD' && safeCheckoutUrl && (
                        <Pressable
                          accessibilityRole="button"
                          onPress={() => void handleOpenPaystackUrl(safeCheckoutUrl)}
                          style={({ pressed }) => [styles.secondaryVioletBtn, pressed && styles.pressed]}
                        >
                          <Ionicons name="open-outline" size={16} color={colors.brandInk} />
                          <Text style={styles.secondaryVioletBtnText}>Open Paystack Checkout</Text>
                        </Pressable>
                      )}

                      {paymentTx.channel !== 'CARD' && paymentTx.displayText ? (
                        <View style={styles.momoPromptBox}>
                          <Text style={styles.momoPromptTitle}>Mobile Money prompt</Text>
                          <Text style={styles.momoPromptCopy}>{paymentTx.displayText}</Text>
                        </View>
                      ) : null}

                      <Pressable
                        accessibilityRole="button"
                        disabled={verifyingPayment}
                        onPress={() => void handleVerifyPayment()}
                        style={({ pressed }) => [
                          canInitializePayment ? styles.outlineBtn : styles.cta,
                          verifyingPayment && styles.btnBusy,
                          pressed && styles.pressed,
                        ]}
                      >
                        {verifyingPayment ? (
                          <ActivityIndicator
                            color={canInitializePayment ? colors.ink : '#ffffff'}
                            size="small"
                          />
                        ) : (
                          <Text
                            style={
                              canInitializePayment ? styles.outlineBtnText : styles.ctaText
                            }
                          >
                            Verify payment status
                          </Text>
                        )}
                      </Pressable>
                    </View>
                  ) : null}

                  {canInitializePayment ? (
                    <Pressable
                      accessibilityRole="button"
                      disabled={paymentBusy || orderActionBusy}
                      onPress={() => void handleInitializeEscrow()}
                      style={({ pressed }) => [
                        styles.cta,
                        paymentBusy && styles.btnBusy,
                        pressed && styles.pressed,
                      ]}
                    >
                      {paymentBusy ? (
                        <ActivityIndicator color="#ffffff" size="small" />
                      ) : (
                        <Text style={[styles.ctaText, styles.tabular]}>
                          Pay {formatMinorCurrency(order.deliveryFeeMinor, order.currency)} with Paystack
                        </Text>
                      )}
                    </Pressable>
                  ) : (
                    <Pressable
                      accessibilityRole="button"
                      disabled={paymentBusy || verifyingPayment}
                      onPress={() => void handleInitializeEscrow()}
                      style={({ pressed }) => [styles.outlineBtn, pressed && styles.pressed]}
                    >
                      <Text style={styles.outlineBtnText}>
                        {paymentBusy ? 'Re-sending...' : 'Start a new payment prompt'}
                      </Text>
                    </Pressable>
                  )}

                  <Pressable
                    accessibilityRole="button"
                    disabled={orderActionBusy}
                    onPress={() => void handleCancelOrder()}
                    style={({ pressed }) => [styles.dangerGhostBtn, pressed && styles.pressed]}
                  >
                    <Text style={styles.dangerGhostBtnText}>
                      {orderActionBusy ? 'Cancelling...' : 'Cancel request'}
                    </Text>
                  </Pressable>
                </View>
              </View>
            )}

            {(order.status === 'SEARCHING_RUNNER' || order.status === 'CREATED') && (
              <View style={styles.statusShell}>
                <View style={styles.radarHero}>
                  <MatchingRadar reduceMotion={reduceMotion} />

                  <View style={styles.livePill}>
                    <View style={styles.liveDot} />
                    <Text style={[styles.livePillText, styles.tabular]}>
                      Live dispatch · {elapsedFormatted}
                    </Text>
                  </View>

                  <Text style={[styles.statusTitle, styles.centered]}>
                    Matching you with a courier
                  </Text>
                  <Text style={[styles.statusSub, styles.centered]}>{searchingStageCopy}</Text>

                  <View style={styles.progressGrid}>
                    <View style={styles.progressStep}>
                      <View style={styles.progressStepHead}>
                        <Ionicons name="checkmark-circle" size={14} color={colors.ok} />
                        <Text style={[styles.progressStepTitle, { color: colors.ok }]}>Booked</Text>
                      </View>
                      <Text style={styles.progressStepSub}>Request live</Text>
                    </View>
                    <View style={[styles.progressStep, styles.progressStepActive]}>
                      <View style={styles.progressStepHead}>
                        <View style={styles.liveDot} />
                        <Text style={[styles.progressStepTitle, { color: colors.brandInk }]}>
                          Matching
                        </Text>
                      </View>
                      <Text style={styles.progressStepSub}>Pinging nearby</Text>
                    </View>
                    <View style={[styles.progressStep, { opacity: 0.65 }]}>
                      <Text style={styles.progressStepTitle}>Pickup</Text>
                      <Text style={styles.progressStepSub}>OTP ready</Text>
                    </View>
                  </View>
                </View>

                <View style={styles.statusBody}>
                  <RouteTimeline
                    pickupLabel={order.pickupLabel}
                    dropoffLabel={order.dropoffLabel}
                    receiverLabel={receiverDisplay}
                  />

                  <View style={styles.summaryStrip}>
                    <View style={styles.summaryStripLeft}>
                      <Text style={[styles.trackingMono, styles.tabular]}>{order.trackingCode}</Text>
                      <View style={styles.metaChip}>
                        <Text style={styles.metaChipText}>{paymentBadgeLabel}</Text>
                      </View>
                    </View>
                    <Text style={[styles.summaryStripFee, styles.tabular]}>
                      {formatMinorCurrency(order.deliveryFeeMinor, order.currency)}
                    </Text>
                  </View>

                  <Text style={styles.helperCaption}>
                    Your 4-digit pickup code unlocks automatically as soon as a courier accepts.
                  </Text>

                  <Pressable
                    accessibilityRole="button"
                    disabled={orderActionBusy}
                    onPress={() => void handleCancelOrder()}
                    style={({ pressed }) => [styles.dangerTintBtn, pressed && styles.pressed]}
                  >
                    <Text style={styles.dangerTintBtnText}>
                      {orderActionBusy ? 'Cancelling...' : 'Cancel request'}
                    </Text>
                  </Pressable>
                </View>
              </View>
            )}

            {showCodes && (
              <View style={styles.statusBody}>
                <View style={styles.okHero}>
                  <View style={styles.okHeroRow}>
                    <Ionicons name="checkmark-circle" size={18} color={colors.ok} />
                    <Text style={styles.okEyebrow}>{statusHeadingFor(order.status)}</Text>
                  </View>
                  <Text style={[styles.okTracking, styles.tabular]}>{order.trackingCode}</Text>
                  <Text style={styles.statusSub}>
                    {order.pickupLabel} to {order.dropoffLabel}. Keep these one-time 4-digit codes safe.
                  </Text>
                </View>

                <View style={styles.codeGrid}>
                  <View style={styles.codeCard}>
                    <Text style={styles.codeLabel}>Pickup Code</Text>
                    <Text style={[styles.codeDigits, styles.tabular]}>
                      {createdOrder.pickupCode}
                    </Text>
                    <Text style={styles.codeHint}>Give to courier</Text>
                  </View>
                  <View style={[styles.codeCard, styles.codeCardAccent]}>
                    <Text style={styles.codeLabel}>Delivery OTP</Text>
                    <Text style={[styles.codeDigits, styles.codeDigitsBrand, styles.tabular]}>
                      {createdOrder.deliveryOtp}
                    </Text>
                    <Text style={styles.codeHint} numberOfLines={2}>
                      Share with {receiverDisplay || 'receiver'}
                    </Text>
                  </View>
                </View>

                <View style={styles.detailCard}>
                  <View style={styles.detailRow}>
                    <Text style={styles.detailKey}>Status</Text>
                    <Text style={styles.detailVal}>{humanStatusLabel(order.status)}</Text>
                  </View>
                  <View style={styles.detailRow}>
                    <Text style={styles.detailKey}>Payment</Text>
                    <Text style={styles.detailVal}>{paymentBadgeLabel}</Text>
                  </View>
                  <View style={styles.detailRow}>
                    <Text style={styles.detailKey}>Delivery fee</Text>
                    <Text style={[styles.detailVal, styles.tabular]}>
                      {formatMinorCurrency(order.deliveryFeeMinor, order.currency)}
                    </Text>
                  </View>
                </View>

                <Pressable
                  accessibilityRole="button"
                  onPress={resetToNewRequest}
                  style={({ pressed }) => [styles.cta, pressed && styles.pressed]}
                >
                  <Text style={styles.ctaText}>Send another parcel</Text>
                </Pressable>
              </View>
            )}

            {isTerminalCancelled && (
              <View style={styles.statusBody}>
                <View style={styles.terminalCard}>
                  <Text style={styles.dangerEyebrow}>
                    {order.status === 'REFUNDED' ? 'REQUEST REFUNDED' : 'REQUEST CANCELLED'}
                  </Text>
                  <Text style={[styles.statusTitle, styles.tabular]}>{order.trackingCode}</Text>
                  <Text style={styles.statusSub}>
                    This delivery request was cancelled or timed out with no available courier nearby. Any held escrow amount is returned automatically.
                  </Text>
                </View>
                <Pressable
                  accessibilityRole="button"
                  onPress={resetToNewRequest}
                  style={({ pressed }) => [styles.cta, pressed && styles.pressed]}
                >
                  <Text style={styles.ctaText}>Create new request</Text>
                </Pressable>
              </View>
            )}

            {order.status === 'DISPUTED' && (
              <View style={styles.statusBody}>
                <View style={styles.disputedCard}>
                  <Text style={styles.warnEyebrow}>DELIVERY DISPUTED</Text>
                  <Text style={[styles.statusTitle, styles.tabular]}>{order.trackingCode}</Text>
                  <Text style={styles.statusSub}>
                    This delivery is currently under review. Support will resolve the dispute and update your escrow status.
                  </Text>
                </View>
                <Pressable
                  accessibilityRole="button"
                  onPress={resetToNewRequest}
                  style={({ pressed }) => [styles.cta, pressed && styles.pressed]}
                >
                  <Text style={styles.ctaText}>Create new request</Text>
                </Pressable>
              </View>
            )}
          </ScrollView>
        </KeyboardAvoidingView>
      </SafeAreaView>
    );
  }

  return (
    <SafeAreaView style={styles.root} edges={['top']}>
      <KeyboardAvoidingView
        behavior={Platform.OS === 'ios' ? 'padding' : undefined}
        style={styles.flex1}
      >
        <ScrollView
          contentContainerStyle={styles.scroll}
          keyboardShouldPersistTaps="handled"
          showsVerticalScrollIndicator={false}
        >
          <View style={styles.headerBlock}>
            <Text style={styles.title}>Send a parcel</Text>
            <Text style={styles.sub}>
              Deliver across Accra, Kumasi, Takoradi, Cape Coast, and beyond with 4-digit OTP protection.
            </Text>
          </View>

          {error ? (
            <View accessibilityRole="alert" style={styles.errorBanner}>
              <Ionicons name="alert-circle-outline" size={18} color={colors.danger} />
              <Text style={styles.errorBannerText}>{error}</Text>
            </View>
          ) : null}

          <View style={styles.card}>
            <View style={styles.cardHeaderRow}>
              <Text style={styles.cardTitle}>Route</Text>
              <View style={styles.routeMetaRight}>
                <Text style={[styles.distanceBadge, styles.tabular]}>
                  {formatDistance(meters)}
                </Text>
                <Pressable
                  accessibilityRole="button"
                  accessibilityLabel="Swap pickup and drop-off"
                  hitSlop={8}
                  onPress={swapRoute}
                  style={({ pressed }) => [styles.swapBtn, pressed && styles.pressed]}
                >
                  <Ionicons name="swap-vertical" size={16} color={colors.brandInk} />
                </Pressable>
              </View>
            </View>

            <View style={styles.locationBlock}>
              <View style={styles.locationLabelRow}>
                <View style={styles.inlineLabel}>
                  <View style={styles.dotPickupSmall} />
                  <Text style={styles.fieldLabel}>Pickup</Text>
                </View>
                <Pressable
                  accessibilityRole="button"
                  disabled={gpsTarget !== null}
                  onPress={() => void handleUseGps('pickup')}
                  style={({ pressed }) => [styles.gpsBtn, pressed && styles.pressed]}
                >
                  {gpsTarget === 'pickup' ? (
                    <ActivityIndicator size="small" color={colors.brandInk} />
                  ) : (
                    <>
                      <Ionicons name="locate-outline" size={14} color={colors.brandInk} />
                      <Text style={styles.gpsBtnText}>Use my GPS</Text>
                    </>
                  )}
                </Pressable>
              </View>
              <TextInput
                value={pickupLabel}
                onChangeText={(text) => {
                  setPickupLabel(text);
                  setPickupLandmarkId(null);
                }}
                placeholder="Enter pickup address or landmark"
                placeholderTextColor={colors.inkMuted}
                style={styles.input}
              />
              <ScrollView
                horizontal
                showsHorizontalScrollIndicator={false}
                contentContainerStyle={styles.chipRow}
              >
                {GHANA_LANDMARKS.map((lm) => {
                  const active = pickupLandmarkId === lm.id;
                  return (
                    <Pressable
                      key={`p-${lm.id}`}
                      accessibilityRole="button"
                      accessibilityState={{ selected: active }}
                      onPress={() => selectLandmark('pickup', lm)}
                      style={({ pressed }) => [
                        styles.landmarkChip,
                        active && styles.landmarkChipActive,
                        pressed && styles.pressed,
                      ]}
                    >
                      <Text style={[styles.landmarkName, active && styles.landmarkNameActive]}>
                        {lm.name}
                      </Text>
                      <Text style={[styles.landmarkCity, active && styles.landmarkCityActive]}>
                        {lm.city}
                      </Text>
                    </Pressable>
                  );
                })}
              </ScrollView>
            </View>

            <View style={styles.cardDivider} />

            <View style={styles.locationBlock}>
              <View style={styles.locationLabelRow}>
                <View style={styles.inlineLabel}>
                  <View style={styles.dotDropoffSmall} />
                  <Text style={styles.fieldLabel}>Drop-off</Text>
                </View>
                <Pressable
                  accessibilityRole="button"
                  disabled={gpsTarget !== null}
                  onPress={() => void handleUseGps('dropoff')}
                  style={({ pressed }) => [styles.gpsBtn, pressed && styles.pressed]}
                >
                  {gpsTarget === 'dropoff' ? (
                    <ActivityIndicator size="small" color={colors.brandInk} />
                  ) : (
                    <>
                      <Ionicons name="locate-outline" size={14} color={colors.brandInk} />
                      <Text style={styles.gpsBtnText}>Use my GPS</Text>
                    </>
                  )}
                </Pressable>
              </View>
              <TextInput
                value={dropoffLabel}
                onChangeText={(text) => {
                  setDropoffLabel(text);
                  setDropoffLandmarkId(null);
                }}
                placeholder="Enter drop-off address or landmark"
                placeholderTextColor={colors.inkMuted}
                style={styles.input}
              />
              <ScrollView
                horizontal
                showsHorizontalScrollIndicator={false}
                contentContainerStyle={styles.chipRow}
              >
                {GHANA_LANDMARKS.map((lm) => {
                  const active = dropoffLandmarkId === lm.id;
                  return (
                    <Pressable
                      key={`d-${lm.id}`}
                      accessibilityRole="button"
                      accessibilityState={{ selected: active }}
                      onPress={() => selectLandmark('dropoff', lm)}
                      style={({ pressed }) => [
                        styles.landmarkChip,
                        active && styles.landmarkChipActive,
                        pressed && styles.pressed,
                      ]}
                    >
                      <Text style={[styles.landmarkName, active && styles.landmarkNameActive]}>
                        {lm.name}
                      </Text>
                      <Text style={[styles.landmarkCity, active && styles.landmarkCityActive]}>
                        {lm.city}
                      </Text>
                    </Pressable>
                  );
                })}
              </ScrollView>
            </View>
          </View>

          <View style={styles.card}>
            <Text style={styles.cardTitle}>Receiver &amp; parcel</Text>

            <View style={styles.sectionBlock}>
              <Text style={styles.fieldLabel}>Receiver name</Text>
              <TextInput
                value={receiverName}
                onChangeText={setReceiverName}
                placeholder="Kwame Mensah"
                placeholderTextColor={colors.inkMuted}
                style={styles.input}
              />
            </View>

            <View style={styles.sectionBlock}>
              <Text style={styles.fieldLabel}>Receiver phone</Text>
              <TextInput
                value={receiverPhone}
                onChangeText={setReceiverPhone}
                placeholder="+233 24 123 4567"
                placeholderTextColor={colors.inkMuted}
                keyboardType="phone-pad"
                style={styles.input}
              />
            </View>

            <View style={styles.sectionBlock}>
              <Text style={styles.fieldLabel}>What are you sending?</Text>
              <TextInput
                value={description}
                onChangeText={setDescription}
                placeholder="Sealed envelope, shoes, charger..."
                placeholderTextColor={colors.inkMuted}
                style={styles.input}
              />
              <View style={styles.presetRow}>
                {PACKAGE_PRESETS.map((preset) => {
                  const active = description.trim() === preset;
                  return (
                    <Pressable
                      key={preset}
                      accessibilityRole="button"
                      accessibilityState={{ selected: active }}
                      onPress={() => {
                        void Haptics.selectionAsync();
                        setDescription(preset);
                      }}
                      style={({ pressed }) => [
                        styles.presetChip,
                        active && styles.presetChipActive,
                        pressed && styles.pressed,
                      ]}
                    >
                      <Text style={[styles.presetText, active && styles.presetTextActive]}>
                        {preset}
                      </Text>
                    </Pressable>
                  );
                })}
              </View>
            </View>
          </View>

          <View style={styles.card}>
            <Text style={styles.cardTitle}>Payment &amp; fare estimate</Text>

            <View style={styles.modeRow}>
              <Pressable
                accessibilityRole="button"
                accessibilityState={{ selected: paymentMode === 'ESCROW' }}
                onPress={() => {
                  void Haptics.selectionAsync();
                  setPaymentMode('ESCROW');
                }}
                style={({ pressed }) => [
                  styles.modeCard,
                  paymentMode === 'ESCROW' && styles.modeCardActive,
                  pressed && styles.pressed,
                ]}
              >
                <View style={styles.modeTopRow}>
                  <Ionicons
                    name="shield-checkmark-outline"
                    size={18}
                    color={paymentMode === 'ESCROW' ? colors.brand : colors.inkMuted}
                  />
                  <Text
                    style={[
                      styles.modeTitle,
                      paymentMode === 'ESCROW' && styles.modeTitleActive,
                    ]}
                  >
                    Escrow OTP
                  </Text>
                </View>
                <Text style={styles.modeHint}>Paystack MoMo or Card. Released on OTP.</Text>
              </Pressable>

              <Pressable
                accessibilityRole="button"
                accessibilityState={{ selected: paymentMode === 'PAY_ON_DELIVERY' }}
                onPress={() => {
                  void Haptics.selectionAsync();
                  setPaymentMode('PAY_ON_DELIVERY');
                }}
                style={({ pressed }) => [
                  styles.modeCard,
                  paymentMode === 'PAY_ON_DELIVERY' && styles.modeCardActive,
                  pressed && styles.pressed,
                ]}
              >
                <View style={styles.modeTopRow}>
                  <Ionicons
                    name="cash-outline"
                    size={18}
                    color={paymentMode === 'PAY_ON_DELIVERY' ? colors.brand : colors.inkMuted}
                  />
                  <Text
                    style={[
                      styles.modeTitle,
                      paymentMode === 'PAY_ON_DELIVERY' && styles.modeTitleActive,
                    ]}
                  >
                    Pay on delivery
                  </Text>
                </View>
                <Text style={styles.modeHint}>Settle directly with your courier.</Text>
              </Pressable>
            </View>

            <View style={styles.fareBreakdown}>
              <View style={styles.fareRow}>
                <Text style={styles.fareKey}>Base fee</Text>
                <Text style={[styles.fareVal, styles.tabular]}>
                  {formatMinorCurrency(baseFeeMinor)}
                </Text>
              </View>
              <View style={styles.fareRow}>
                <Text style={[styles.fareKey, styles.tabular]}>
                  Distance ({formatDistance(meters)})
                </Text>
                <Text style={[styles.fareVal, styles.tabular]}>
                  {formatMinorCurrency(distanceFeeMinor)}
                </Text>
              </View>
              <View style={styles.fareDivider} />
              <View style={styles.fareRow}>
                <Text style={styles.fareTotalKey}>Estimated total</Text>
                <Text style={[styles.fareTotalVal, styles.tabular]}>
                  {formatMinorCurrency(estimatedFee)}
                </Text>
              </View>
            </View>
          </View>

          <View
            style={[
              styles.attestationCard,
              Boolean(attestationError) && styles.attestationCardError,
            ]}
          >
            <Text style={styles.attestationTitle}>Prohibited items declaration</Text>
            <Text style={styles.attestationPolicy}>{PROHIBITED_ITEMS_POLICY}</Text>

            <Pressable
              accessibilityRole="checkbox"
              accessibilityState={{ checked: prohibitedItemsConfirmed }}
              onPress={() => {
                void Haptics.selectionAsync();
                setProhibitedItemsConfirmed((prev) => {
                  const next = !prev;
                  if (next) setAttestationError(null);
                  return next;
                });
              }}
              style={({ pressed }) => [
                styles.checkboxRow,
                prohibitedItemsConfirmed && styles.checkboxRowChecked,
                pressed && styles.pressed,
              ]}
            >
              <View
                style={[
                  styles.checkboxBox,
                  prohibitedItemsConfirmed && styles.checkboxBoxChecked,
                ]}
              >
                {prohibitedItemsConfirmed ? (
                  <Ionicons name="checkmark" size={14} color="#ffffff" />
                ) : null}
              </View>
              <Text style={styles.checkboxLabel}>
                I confirm this parcel contains no prohibited or illegal items under Ghanaian law, and the courier may inspect exterior packaging at pickup.
              </Text>
            </Pressable>

            {attestationError ? (
              <Text accessibilityRole="alert" style={styles.attestationErrorText}>
                {attestationError}
              </Text>
            ) : null}
          </View>

          <Pressable
            accessibilityRole="button"
            disabled={busy}
            onPress={() => void handleBook()}
            style={({ pressed }) => [
              styles.cta,
              busy && styles.btnBusy,
              pressed && styles.pressed,
            ]}
          >
            {busy ? (
              <ActivityIndicator color="#ffffff" size="small" />
            ) : (
              <Text style={[styles.ctaText, styles.tabular]}>
                Request courier · {formatMinorCurrency(estimatedFee)}
              </Text>
            )}
          </Pressable>
        </ScrollView>
      </KeyboardAvoidingView>
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  root: { flex: 1, backgroundColor: colors.bg },
  flex1: { flex: 1 },
  scroll: { padding: 20, gap: 14, paddingBottom: 44 },
  tabular: { fontVariant: ['tabular-nums'] },
  centered: { textAlign: 'center' },
  pressed: { opacity: 0.9, transform: [{ scale: 0.985 }] },
  btnBusy: { opacity: 0.72 },

  headerBlock: { gap: 4 },
  title: { fontSize: 26, fontWeight: '800', letterSpacing: -0.5, color: colors.ink },
  sub: { fontSize: 13.5, color: colors.inkMuted, lineHeight: 20 },

  errorBanner: {
    flexDirection: 'row',
    alignItems: 'flex-start',
    gap: 8,
    padding: 12,
    borderRadius: radii.sm,
    backgroundColor: colors.dangerTint,
    borderWidth: 1,
    borderColor: '#fecaca',
  },
  errorBannerText: { flex: 1, fontSize: 13, fontWeight: '600', color: colors.danger, lineHeight: 18 },

  noticeBanner: {
    flexDirection: 'row',
    alignItems: 'flex-start',
    gap: 8,
    padding: 12,
    borderRadius: radii.sm,
    backgroundColor: colors.brandTint,
    borderWidth: 1,
    borderColor: '#d9d0ff',
  },
  noticeBannerOk: {
    backgroundColor: colors.okTint,
    borderColor: '#bbf7d0',
  },
  noticeBannerText: {
    flex: 1,
    fontSize: 13,
    fontWeight: '600',
    color: colors.brandInk,
    lineHeight: 18,
  },
  noticeBannerTextOk: { color: colors.ok },

  card: {
    borderRadius: radii.lg,
    borderWidth: 1,
    borderColor: colors.border,
    backgroundColor: colors.bg,
    padding: 16,
    gap: 14,
  },
  cardHeaderRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
  },
  cardTitle: { fontSize: 15, fontWeight: '800', color: colors.ink },
  routeMetaRight: { flexDirection: 'row', alignItems: 'center', gap: 8 },
  distanceBadge: {
    fontSize: 12,
    fontWeight: '700',
    color: colors.brandInk,
    backgroundColor: colors.brandTint,
    paddingHorizontal: 10,
    paddingVertical: 4,
    borderRadius: radii.pill,
  },
  swapBtn: {
    width: 34,
    height: 34,
    borderRadius: radii.pill,
    backgroundColor: colors.surfaceMuted,
    alignItems: 'center',
    justifyContent: 'center',
  },

  locationBlock: { gap: 8 },
  locationLabelRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
  },
  inlineLabel: { flexDirection: 'row', alignItems: 'center', gap: 8 },
  dotPickupSmall: {
    width: 10,
    height: 10,
    borderRadius: radii.pill,
    borderWidth: 2,
    borderColor: colors.brand,
    backgroundColor: colors.bg,
  },
  dotDropoffSmall: {
    width: 10,
    height: 10,
    borderRadius: 3,
    backgroundColor: colors.brand,
  },
  fieldLabel: { fontSize: 13, fontWeight: '700', color: colors.ink },
  gpsBtn: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 5,
    minHeight: 36,
    paddingHorizontal: 12,
    borderRadius: radii.pill,
    backgroundColor: colors.brandTint,
  },
  gpsBtnText: { fontSize: 12, fontWeight: '700', color: colors.brandInk },
  input: {
    minHeight: 48,
    borderRadius: radii.sm,
    backgroundColor: colors.surfaceMuted,
    borderWidth: 1,
    borderColor: 'transparent',
    paddingHorizontal: 14,
    fontSize: 15,
    color: colors.ink,
  },
  chipRow: { gap: 8, paddingTop: 2 },
  landmarkChip: {
    minHeight: 44,
    justifyContent: 'center',
    paddingHorizontal: 12,
    paddingVertical: 7,
    borderRadius: radii.sm,
    borderWidth: 1,
    borderColor: colors.border,
    backgroundColor: colors.surface,
  },
  landmarkChipActive: {
    borderColor: colors.brand,
    backgroundColor: colors.brandTint,
  },
  landmarkName: { fontSize: 12.5, fontWeight: '700', color: colors.ink },
  landmarkNameActive: { color: colors.brandInk },
  landmarkCity: { fontSize: 11, fontWeight: '500', color: colors.inkMuted, marginTop: 1 },
  landmarkCityActive: { color: colors.brandDark },
  cardDivider: { height: 1, backgroundColor: colors.border },

  sectionBlock: { gap: 6 },
  presetRow: { flexDirection: 'row', flexWrap: 'wrap', gap: 8, marginTop: 4 },
  presetChip: {
    minHeight: 40,
    justifyContent: 'center',
    paddingHorizontal: 13,
    paddingVertical: 8,
    borderRadius: radii.pill,
    backgroundColor: colors.surfaceMuted,
    borderWidth: 1,
    borderColor: 'transparent',
  },
  presetChipActive: {
    backgroundColor: colors.brandTint,
    borderColor: colors.brand,
  },
  presetText: { fontSize: 12.5, fontWeight: '600', color: colors.inkMuted },
  presetTextActive: { color: colors.brandInk, fontWeight: '700' },

  modeRow: { flexDirection: 'row', gap: 10 },
  modeCard: {
    flex: 1,
    padding: 13,
    borderRadius: radii.md,
    borderWidth: 1.5,
    borderColor: colors.border,
    backgroundColor: colors.surface,
    gap: 5,
  },
  modeCardActive: {
    borderColor: colors.brand,
    backgroundColor: colors.brandTint,
  },
  modeTopRow: { flexDirection: 'row', alignItems: 'center', gap: 6 },
  modeTitle: { fontSize: 13.5, fontWeight: '800', color: colors.ink },
  modeTitleActive: { color: colors.brandInk },
  modeHint: { fontSize: 11.5, color: colors.inkMuted, lineHeight: 16 },

  fareBreakdown: {
    borderRadius: radii.md,
    backgroundColor: colors.surface,
    padding: 14,
    gap: 8,
  },
  fareRow: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center' },
  fareKey: { fontSize: 13, color: colors.inkMuted },
  fareVal: { fontSize: 13, fontWeight: '600', color: colors.ink },
  fareDivider: { height: 1, backgroundColor: colors.border, marginVertical: 2 },
  fareTotalKey: { fontSize: 14, fontWeight: '800', color: colors.ink },
  fareTotalVal: { fontSize: 17, fontWeight: '800', color: colors.brandInk },

  attestationCard: {
    borderRadius: radii.lg,
    borderWidth: 1,
    borderColor: colors.border,
    backgroundColor: colors.bg,
    padding: 16,
    gap: 10,
  },
  attestationCardError: {
    borderColor: colors.danger,
    backgroundColor: '#fff5f5',
  },
  attestationTitle: { fontSize: 14, fontWeight: '800', color: colors.ink },
  attestationPolicy: { fontSize: 12, color: colors.inkMuted, lineHeight: 18 },
  checkboxRow: {
    flexDirection: 'row',
    alignItems: 'flex-start',
    gap: 10,
    minHeight: 48,
    padding: 12,
    borderRadius: radii.sm,
    borderWidth: 1,
    borderColor: colors.border,
    backgroundColor: colors.surface,
  },
  checkboxRowChecked: {
    borderColor: colors.brand,
    backgroundColor: colors.brandTint,
  },
  checkboxBox: {
    width: 22,
    height: 22,
    borderRadius: 6,
    borderWidth: 1.5,
    borderColor: colors.inkMuted,
    backgroundColor: colors.bg,
    alignItems: 'center',
    justifyContent: 'center',
    marginTop: 1,
  },
  checkboxBoxChecked: {
    borderColor: colors.brand,
    backgroundColor: colors.brand,
  },
  checkboxLabel: { flex: 1, fontSize: 12.5, color: colors.ink, lineHeight: 18, fontWeight: '500' },
  attestationErrorText: { fontSize: 12.5, fontWeight: '700', color: colors.danger },

  cta: {
    minHeight: 52,
    borderRadius: radii.pill,
    backgroundColor: colors.brand,
    alignItems: 'center',
    justifyContent: 'center',
    paddingHorizontal: 20,
    flexDirection: 'row',
    gap: 8,
  },
  ctaText: { color: '#ffffff', fontSize: 15, fontWeight: '800' },
  outlineBtn: {
    minHeight: 48,
    borderRadius: radii.pill,
    borderWidth: 1,
    borderColor: colors.border,
    backgroundColor: colors.bg,
    alignItems: 'center',
    justifyContent: 'center',
    paddingHorizontal: 18,
  },
  outlineBtnText: { color: colors.ink, fontSize: 14, fontWeight: '700' },
  secondaryVioletBtn: {
    minHeight: 48,
    borderRadius: radii.pill,
    backgroundColor: colors.brandTint,
    borderWidth: 1,
    borderColor: '#d4c9ff',
    alignItems: 'center',
    justifyContent: 'center',
    flexDirection: 'row',
    gap: 8,
    paddingHorizontal: 16,
  },
  secondaryVioletBtnText: { color: colors.brandInk, fontSize: 14, fontWeight: '800' },
  dangerGhostBtn: {
    minHeight: 46,
    borderRadius: radii.pill,
    borderWidth: 1,
    borderColor: colors.border,
    backgroundColor: colors.bg,
    alignItems: 'center',
    justifyContent: 'center',
  },
  dangerGhostBtnText: { color: colors.inkMuted, fontSize: 14, fontWeight: '700' },
  dangerTintBtn: {
    minHeight: 48,
    borderRadius: radii.pill,
    backgroundColor: colors.dangerTint,
    borderWidth: 1,
    borderColor: '#fecaca',
    alignItems: 'center',
    justifyContent: 'center',
  },
  dangerTintBtnText: { color: colors.danger, fontSize: 14, fontWeight: '800' },

  statusShell: {
    borderRadius: radii.lg,
    borderWidth: 1,
    borderColor: colors.border,
    backgroundColor: colors.bg,
    overflow: 'hidden',
  },
  statusHero: {
    padding: 20,
    backgroundColor: colors.surface,
    borderBottomWidth: 1,
    borderBottomColor: colors.border,
    gap: 10,
  },
  radarHero: {
    paddingHorizontal: 20,
    paddingTop: 28,
    paddingBottom: 22,
    backgroundColor: colors.surface,
    borderBottomWidth: 1,
    borderBottomColor: colors.border,
    alignItems: 'center',
    gap: 10,
  },
  statusBody: { padding: 18, gap: 14 },
  heroMetaRow: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', gap: 10 },
  stepPill: {
    backgroundColor: colors.brandTint,
    paddingHorizontal: 10,
    paddingVertical: 5,
    borderRadius: radii.pill,
  },
  stepPillText: { fontSize: 11, fontWeight: '800', color: colors.brandInk, textTransform: 'uppercase', letterSpacing: 0.4 },
  trackingMono: { fontSize: 12.5, fontWeight: '800', color: colors.inkMuted },
  statusTitle: { fontSize: 22, fontWeight: '800', letterSpacing: -0.4, color: colors.ink },
  statusSub: { fontSize: 13.5, color: colors.inkMuted, lineHeight: 20 },

  timelineCard: {
    borderRadius: radii.md,
    borderWidth: 1,
    borderColor: colors.border,
    backgroundColor: colors.surface,
    padding: 16,
  },
  timelineRow: { flexDirection: 'row', gap: 12 },
  timelineTrack: { alignItems: 'center', width: 16 },
  dotPickup: {
    width: 14,
    height: 14,
    borderRadius: radii.pill,
    borderWidth: 2.5,
    borderColor: colors.brand,
    backgroundColor: colors.bg,
    marginTop: 2,
  },
  timelineConnector: {
    width: 1.5,
    flex: 1,
    minHeight: 26,
    backgroundColor: '#c7c1df',
    marginVertical: 4,
  },
  dotDropoff: {
    width: 14,
    height: 14,
    borderRadius: 4,
    backgroundColor: colors.brand,
    marginTop: 2,
  },
  timelineCopy: { flex: 1, paddingBottom: 14 },
  timelineEyebrow: {
    fontSize: 10.5,
    fontWeight: '800',
    color: colors.inkMuted,
    letterSpacing: 0.5,
  },
  timelineValue: { fontSize: 14.5, fontWeight: '700', color: colors.ink, marginTop: 2 },

  totalRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    paddingHorizontal: 14,
    paddingVertical: 13,
    borderRadius: radii.md,
    backgroundColor: colors.surface,
    borderWidth: 1,
    borderColor: colors.border,
  },
  totalLabel: { fontSize: 13, fontWeight: '600', color: colors.inkMuted },
  totalValue: { fontSize: 19, fontWeight: '800', color: colors.ink },

  channelGrid: { flexDirection: 'row', flexWrap: 'wrap', gap: 10 },
  channelCard: {
    width: '48%',
    flexGrow: 1,
    padding: 12,
    borderRadius: radii.md,
    borderWidth: 1.5,
    borderColor: colors.border,
    backgroundColor: colors.surface,
    gap: 3,
  },
  channelCardActive: {
    borderColor: colors.brand,
    backgroundColor: colors.brandTint,
  },
  channelTitle: { fontSize: 13.5, fontWeight: '800', color: colors.ink, marginTop: 4 },
  channelTitleActive: { color: colors.brandInk },
  channelHint: { fontSize: 11.5, color: colors.inkMuted },

  txCard: {
    borderRadius: radii.md,
    borderWidth: 1,
    borderColor: colors.border,
    backgroundColor: colors.surface,
    padding: 14,
    gap: 10,
  },
  txTopRow: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center', gap: 8 },
  txLabel: { fontSize: 12.5, fontWeight: '600', color: colors.inkMuted },
  txRef: { fontSize: 12.5, fontWeight: '800', color: colors.ink },
  txStatusBadge: {
    paddingHorizontal: 10,
    paddingVertical: 4,
    borderRadius: radii.pill,
    backgroundColor: colors.warnTint,
  },
  txStatusBadgeOk: { backgroundColor: colors.okTint },
  txStatusBadgeDanger: { backgroundColor: colors.dangerTint },
  txStatusText: { fontSize: 11, fontWeight: '800', color: colors.warn },
  txStatusTextOk: { color: colors.ok },
  txStatusTextDanger: { color: colors.danger },
  momoPromptBox: {
    padding: 12,
    borderRadius: radii.sm,
    backgroundColor: colors.bg,
    borderWidth: 1,
    borderColor: colors.border,
    gap: 3,
  },
  momoPromptTitle: { fontSize: 12, fontWeight: '800', color: colors.ink },
  momoPromptCopy: { fontSize: 13, color: colors.inkMuted, lineHeight: 19 },

  radarStage: {
    width: 112,
    height: 112,
    alignItems: 'center',
    justifyContent: 'center',
  },
  radarRing: {
    position: 'absolute',
    width: 78,
    height: 78,
    borderRadius: 999,
    borderWidth: 2,
    borderColor: colors.brand,
    backgroundColor: 'rgba(115, 86, 237, 0.12)',
  },
  radarCore: {
    width: 60,
    height: 60,
    borderRadius: 999,
    backgroundColor: colors.brand,
    alignItems: 'center',
    justifyContent: 'center',
  },
  livePill: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 7,
    paddingHorizontal: 12,
    paddingVertical: 6,
    borderRadius: radii.pill,
    backgroundColor: colors.bg,
    borderWidth: 1,
    borderColor: colors.border,
  },
  liveDot: {
    width: 7,
    height: 7,
    borderRadius: 999,
    backgroundColor: colors.brand,
  },
  livePillText: { fontSize: 12, fontWeight: '700', color: colors.brandInk },

  progressGrid: { flexDirection: 'row', gap: 8, width: '100%', marginTop: 6 },
  progressStep: {
    flex: 1,
    borderRadius: radii.sm,
    borderWidth: 1,
    borderColor: colors.border,
    backgroundColor: colors.bg,
    paddingHorizontal: 9,
    paddingVertical: 8,
    gap: 2,
  },
  progressStepActive: {
    borderColor: colors.brand,
    backgroundColor: colors.brandTint,
  },
  progressStepHead: { flexDirection: 'row', alignItems: 'center', gap: 5 },
  progressStepTitle: { fontSize: 11.5, fontWeight: '800', color: colors.inkMuted },
  progressStepSub: { fontSize: 10.5, color: colors.inkMuted },

  summaryStrip: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    gap: 8,
    paddingHorizontal: 14,
    paddingVertical: 12,
    borderRadius: radii.md,
    backgroundColor: colors.surface,
    borderWidth: 1,
    borderColor: colors.border,
  },
  summaryStripLeft: { flexDirection: 'row', alignItems: 'center', gap: 8, flexShrink: 1 },
  metaChip: {
    paddingHorizontal: 9,
    paddingVertical: 4,
    borderRadius: radii.pill,
    backgroundColor: colors.surfaceMuted,
  },
  metaChipText: { fontSize: 11, fontWeight: '700', color: colors.inkMuted },
  summaryStripFee: { fontSize: 16, fontWeight: '800', color: colors.ink },
  helperCaption: { fontSize: 12.5, color: colors.inkMuted, textAlign: 'center', lineHeight: 18 },

  okHero: {
    padding: 18,
    borderRadius: radii.lg,
    backgroundColor: colors.okTint,
    borderWidth: 1,
    borderColor: '#bbf7d0',
    gap: 6,
  },
  okHeroRow: { flexDirection: 'row', alignItems: 'center', gap: 6 },
  okEyebrow: { fontSize: 12.5, fontWeight: '800', color: colors.ok, textTransform: 'uppercase', letterSpacing: 0.4 },
  okTracking: { fontSize: 24, fontWeight: '800', color: colors.ink },
  codeGrid: { flexDirection: 'row', gap: 12 },
  codeCard: {
    flex: 1,
    padding: 16,
    borderRadius: radii.lg,
    borderWidth: 1,
    borderColor: colors.border,
    backgroundColor: colors.bg,
    gap: 4,
  },
  codeCardAccent: {
    borderColor: '#d4c9ff',
    backgroundColor: colors.brandTint,
  },
  codeLabel: { fontSize: 12, fontWeight: '700', color: colors.inkMuted },
  codeDigits: { fontSize: 28, fontWeight: '800', letterSpacing: 4, color: colors.ink, marginVertical: 2 },
  codeDigitsBrand: { color: colors.brandInk },
  codeHint: { fontSize: 12, color: colors.inkMuted },

  detailCard: {
    borderRadius: radii.md,
    backgroundColor: colors.surface,
    padding: 16,
    gap: 10,
  },
  detailRow: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center', gap: 12 },
  detailKey: { fontSize: 13.5, color: colors.inkMuted },
  detailVal: { fontSize: 13.5, fontWeight: '700', color: colors.ink },

  terminalCard: {
    padding: 20,
    borderRadius: radii.lg,
    backgroundColor: colors.surface,
    borderWidth: 1,
    borderColor: colors.border,
    gap: 8,
  },
  dangerEyebrow: { fontSize: 11.5, fontWeight: '800', color: colors.danger, letterSpacing: 0.6 },
  disputedCard: {
    padding: 20,
    borderRadius: radii.lg,
    backgroundColor: colors.warnTint,
    borderWidth: 1,
    borderColor: '#fde68a',
    gap: 8,
  },
  warnEyebrow: { fontSize: 11.5, fontWeight: '800', color: colors.warn, letterSpacing: 0.6 },
});
