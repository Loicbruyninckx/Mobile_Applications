import { StyleSheet } from 'react-native';
import { createThemedStyles, useColors, useIsHighContrast } from '../hooks/useTheme';
import { FocusPressable } from './primitives/FocusPressable';
import { Spinner } from './primitives/Spinner';
import { Text } from './primitives/Text';

type ButtonVariant = 'primary' | 'secondary' | 'dark' | 'danger';

interface StyledButtonProps {
  label: string;
  onPress: () => void;
  variant?: ButtonVariant;
  /** `sm` is voor een knop naast een titel of tekst (Story_028). */
  size?: 'sm' | 'md' | 'lg';
  isLoading?: boolean;
  /** Dimt de knop en negeert tikken. De schermlezer leest "uitgeschakeld" voor (Story_003, review B1). */
  disabled?: boolean;
  /** Voor de schermlezer, als de tekst op de knop alleen te weinig zegt (Story_008). */
  accessibilityLabel?: string;
  /** Alleen voor een knop die iets open- en dichtklapt. */
  isExpanded?: boolean;
  testID?: string;
}

/**
 * De knop van de app. Een lang label loopt door op een volgende regel en de knop groeit mee.
 * In zwart-wit is een uitgeschakelde knop een leeg vlak met een streepjesrand. Een knop die laadt houdt zijn vlak (Story_014, BR-49).
 */
export function StyledButton({
  label,
  onPress,
  variant = 'primary',
  size = 'md',
  isLoading = false,
  disabled = false,
  accessibilityLabel = label,
  isExpanded,
  testID,
}: StyledButtonProps) {
  const colors = useColors();
  const styles = useStyles();
  const isHighContrast = useIsHighContrast();
  const isDisabled = disabled || isLoading;
  const isDashed = isHighContrast && disabled && !isLoading;

  const textColors: Record<ButtonVariant, string> = {
    primary: colors.onAccent,
    secondary: colors.text,
    dark: colors.accent,
    danger: colors.onAccent,
  };
  const textColor = isDashed ? colors.text : textColors[variant];

  return (
    <FocusPressable
      onPress={onPress}
      disabled={isDisabled}
      ringRadius={999}
      style={[styles.base, styles[size], styles[variant], isDisabled && !isHighContrast && styles.dimmed, isDashed && styles.dashed]}
      testID={testID}
      accessibilityRole="button"
      accessibilityLabel={accessibilityLabel}
      aria-expanded={isExpanded}
    >
      {isLoading ? (
        <Spinner size="small" color={textColor} />
      ) : (
        <Text size={size === 'sm' ? 'md' : 'lg'} weight="bold" font="display" color={textColor} align="center">{label}</Text>
      )}
    </FocusPressable>
  );
}

const useStyles = createThemedStyles(({ colors, isHighContrast }) =>
  StyleSheet.create({
    base: {
      alignItems: 'center',
      justifyContent: 'center',
      borderRadius: 999,
      paddingHorizontal: 22,
      paddingVertical: 8,
      ...(isHighContrast ? { borderWidth: 2, borderColor: colors.accent } : {}),
    },
    sm: { minHeight: 48, paddingHorizontal: 16 },
    md: { minHeight: 52 },
    lg: { minHeight: 60 },
    primary: { backgroundColor: colors.accent },
    secondary: isHighContrast
      ? { backgroundColor: colors.background }
      : { backgroundColor: 'transparent', borderWidth: 1.5, borderColor: colors.text },
    dark: { backgroundColor: colors.onAccent },
    danger: { backgroundColor: colors.error },
    dimmed: { opacity: 0.7 },
    dashed: { backgroundColor: colors.background, borderStyle: 'dashed' },
  }),
);
