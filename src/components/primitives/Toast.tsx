import { View, StyleSheet } from 'react-native';
import { createThemedStyles, useColors, useIsHighContrast } from '../../hooks/useTheme';
import { Icon, type IconName } from './Icon';
import { Text } from './Text';

type ToastVariant = 'default' | 'success' | 'error';

interface ToastProps {
  message: string;
  /** Komt achter de melding, maar niet in zwart-wit: een emoji is altijd gekleurd (Story_014, BR-49). */
  emoji?: string;
  variant?: ToastVariant;
  visible: boolean;
  /** Staat op de tekst zelf, zonder het icoon. */
  testID?: string;
}

const ICONS: Partial<Record<ToastVariant, IconName>> = { success: 'checkmark-circle', error: 'alert-circle' };

/** Een korte melding onderaan. Het icoon toont of iets lukte of niet, dus niet alleen de kleur (Story_014, BR-51). */
export function Toast({ message, emoji, variant = 'default', visible, testID }: ToastProps) {
  const colors = useColors();
  const styles = useStyles();
  const isHighContrast = useIsHighContrast();
  if (!visible) return <></>;

  const icon = ICONS[variant];
  return (
    <View style={[styles.base, styles[variant]]} accessibilityRole="alert">
      {icon !== undefined && <Icon name={icon} size={22} color={colors.onAccent} />}
      <View style={styles.text}>
        <Text weight="bold" color={colors.onAccent} testID={testID}>
          {emoji !== undefined && !isHighContrast ? `${message} ${emoji}` : message}
        </Text>
      </View>
    </View>
  );
}

const useStyles = createThemedStyles(({ colors, isHighContrast }) =>
  StyleSheet.create({
    base: {
      position: 'absolute',
      bottom: 16,
      left: 16,
      right: 16,
      flexDirection: 'row',
      gap: 8,
      borderRadius: 20,
      paddingVertical: 16,
      paddingHorizontal: 20,
      ...(isHighContrast ? { borderWidth: 2, borderColor: colors.onAccent } : {}),
    },
    text: { flex: 1 },
    default: { backgroundColor: colors.text },
    success: { backgroundColor: colors.success },
    error: { backgroundColor: colors.error },
  }),
);
