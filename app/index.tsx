import { useEffect, useState } from 'react';
import { Redirect } from 'expo-router';
import { Image, StyleSheet, Text, View } from 'react-native';
import { useSession } from '../src/context/SessionContext';
import { colors } from '../src/theme/tokens';

const logoSource = require('../assets/digiyac-logo.png');

export default function IndexGate() {
  const { session, ready } = useSession();
  const [minSplashDone, setMinSplashDone] = useState(false);

  useEffect(() => {
    const timer = setTimeout(() => setMinSplashDone(true), 900);
    return () => clearTimeout(timer);
  }, []);

  if (!ready || !minSplashDone) {
    return (
      <View style={styles.splash}>
        <Image source={logoSource} style={styles.logo} resizeMode="contain" />
        <View style={styles.wordmark}>
          <Text style={styles.brand}>DIGIYAC</Text>
          <View style={styles.dot} />
        </View>
        <Text style={styles.tagline}>Fast local &amp; inter-city delivery</Text>
      </View>
    );
  }

  return <Redirect href={session ? '/(tabs)' : '/(auth)/welcome'} />;
}

const styles = StyleSheet.create({
  splash: {
    flex: 1,
    alignItems: 'center',
    justifyContent: 'center',
    backgroundColor: colors.bg,
    paddingHorizontal: 24,
  },
  logo: {
    width: 84,
    height: 84,
    marginBottom: 16,
  },
  wordmark: {
    flexDirection: 'row',
    alignItems: 'baseline',
  },
  brand: {
    fontSize: 30,
    fontWeight: '800',
    letterSpacing: -1,
    color: colors.ink,
  },
  dot: {
    width: 8,
    height: 8,
    borderRadius: 999,
    backgroundColor: colors.brand,
    marginLeft: 3,
    marginBottom: 2,
  },
  tagline: {
    marginTop: 8,
    fontSize: 14,
    fontWeight: '500',
    color: colors.inkMuted,
  },
});
