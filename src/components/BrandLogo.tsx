import { Image, StyleSheet, Text, View } from 'react-native';
import { colors } from '../theme/tokens';

const logoSource = require('../../assets/digiyac-logo.png');

interface BrandLogoProps {
  size?: 'sm' | 'md';
}

export function BrandLogo({ size = 'md' }: BrandLogoProps) {
  const iconSize = size === 'sm' ? 26 : 32;
  const fontSize = size === 'sm' ? 19 : 22;

  return (
    <View style={styles.row} accessibilityRole="image" accessibilityLabel="DIGIYAC">
      <Image
        source={logoSource}
        style={{ width: iconSize, height: iconSize }}
        resizeMode="contain"
      />
      <View style={styles.wordmark}>
        <Text style={[styles.text, { fontSize }]}>DIGIYAC</Text>
        <View style={styles.dot} />
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  row: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
  },
  wordmark: {
    flexDirection: 'row',
    alignItems: 'baseline',
  },
  text: {
    fontWeight: '800',
    letterSpacing: -0.8,
    color: colors.ink,
  },
  dot: {
    width: 6,
    height: 6,
    borderRadius: 999,
    backgroundColor: colors.brand,
    marginLeft: 2,
    marginBottom: 1,
  },
});
