import { ActivityIndicator, StyleSheet, View } from 'react-native';
import { useLanguage } from '../../hooks/useLanguage';
import { useIsHighContrast } from '../../hooks/useTheme';

interface SpinnerProps {
  size?: 'small' | 'large';
  color?: string;
}

/**
 * Toont dat de app bezig is. In zwart-wit zijn dat drie volle bolletjes die stilstaan:
 * het draaiende wiel van de browser is half doorzichtig (Story_014, BR-49).
 */
export function Spinner({ size = 'small', color }: SpinnerProps) {
  const isHighContrast = useIsHighContrast();
  const { t } = useLanguage();
  if (!isHighContrast) return <ActivityIndicator size={size} color={color} style={styles.base} />;

  const diameter = size === 'small' ? 8 : 14;
  const dot = { width: diameter, height: diameter, borderRadius: diameter / 2, backgroundColor: color };
  return (
    <View style={styles.dots} accessible accessibilityRole="progressbar" accessibilityLabel={t('common.loading')}>
      <View style={dot} />
      <View style={dot} />
      <View style={dot} />
    </View>
  );
}

const styles = StyleSheet.create({
  base: {},
  dots: { flexDirection: 'row', alignItems: 'center', justifyContent: 'center', gap: 6, minHeight: 20 },
});
