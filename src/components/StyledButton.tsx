import { Pressable, StyleSheet } from 'react-native';
import { colors } from '../theme/colors';
import { Spinner } from './primitives/Spinner';
import { Text } from './primitives/Text';

type ButtonVariant = 'primary' | 'secondary' | 'dark' | 'danger';

interface StyledButtonProps {
  label: string;
  onPress: () => void;
  variant?: ButtonVariant;
  size?: 'md' | 'lg';
  isLoading?: boolean;
  /** Dimt de knop en negeert tikken. De schermlezer leest "uitgeschakeld" voor (Story_003, review B1). */
  disabled?: boolean;
  /** Voor de schermlezer, als de tekst op de knop alleen te weinig zegt (Story_008). */
  accessibilityLabel?: string;
  testID?: string;
}

const TEXT_COLORS: Record<ButtonVariant, string> = {
  primary: colors.onAccent,
  secondary: colors.text,
  dark: colors.accent,
  danger: colors.onAccent,
};

export function StyledButton({
  label,
  onPress,
  variant = 'primary',
  size = 'md',
  isLoading = false,
  disabled = false,
  accessibilityLabel = label,
  testID,
}: StyledButtonProps) {
  const textColor = TEXT_COLORS[variant];
  const isDisabled = disabled || isLoading;

  return (
    <Pressable
      onPress={onPress}
      disabled={isDisabled}
      style={[styles.base, styles[size], styles[variant], isDisabled && styles.disabled]}
      testID={testID}
      accessibilityRole="button"
      accessibilityLabel={accessibilityLabel}
    >
      {isLoading ? (
        <Spinner size="small" color={textColor} />
      ) : (
        <Text size="lg" weight="bold" font="display" color={textColor}>{label}</Text>
      )}
    </Pressable>
  );
}

const styles = StyleSheet.create({
  base: {
    alignItems: 'center',
    justifyContent: 'center',
    borderRadius: 999,
    paddingHorizontal: 22,
  },
  md: { minHeight: 52 },
  lg: { minHeight: 60 },
  primary: { backgroundColor: colors.accent },
  secondary: { backgroundColor: 'transparent', borderWidth: 1.5, borderColor: colors.text },
  dark: { backgroundColor: colors.onAccent },
  danger: { backgroundColor: colors.error },
  disabled: { opacity: 0.7 },
});
