import { View, StyleSheet } from 'react-native';
import { createThemedStyles, useColors, useIsHighContrast } from '../../hooks/useTheme';
import { Text } from './Text';

interface BadgeProps {
  label: string;
  variant?: 'default' | 'success' | 'warning' | 'error';
}

/** Een klein vol label. In zwart-wit is de tekst altijd `onAccent`, anders valt ze samen met het vlak (Story_014, design 7C). */
export function Badge({ label, variant = 'default' }: BadgeProps) {
  const colors = useColors();
  const styles = useStyles();
  const isHighContrast = useIsHighContrast();
  const textColor = variant === 'error' && !isHighContrast ? colors.text : colors.onAccent;

  return (
    <View style={[styles.base, styles[variant]]}>
      <Text size="sm" weight="bold" color={textColor}>{label}</Text>
    </View>
  );
}

const useStyles = createThemedStyles(({ colors }) =>
  StyleSheet.create({
    base: {
      alignSelf: 'flex-start',
      paddingHorizontal: 12,
      paddingVertical: 4,
      borderRadius: 999,
    },
    default: { backgroundColor: colors.accent },
    success: { backgroundColor: colors.success },
    warning: { backgroundColor: colors.warning },
    error: { backgroundColor: colors.error },
  }),
);
