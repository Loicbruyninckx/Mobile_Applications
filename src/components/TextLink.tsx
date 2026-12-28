import { StyleSheet } from 'react-native';
import { createThemedStyles, useColors } from '../hooks/useTheme';
import { FocusPressable } from './primitives/FocusPressable';
import { Text } from './primitives/Text';

interface TextLinkProps {
  prefix?: string;
  label: string;
  onPress: () => void;
  testID?: string;
}

export function TextLink({ prefix, label, onPress, testID }: TextLinkProps) {
  const colors = useColors();
  const styles = useStyles();

  return (
    <FocusPressable
      onPress={onPress}
      ringRadius={12}
      style={styles.base}
      accessibilityRole="link"
      accessibilityLabel={label}
      testID={testID}
    >
      <Text size="lg" align="center" color={colors.textSecondary}>
        {prefix !== undefined && `${prefix} `}
        <Text size="lg" weight="bold" color={colors.accent} underline>{label}</Text>
      </Text>
    </FocusPressable>
  );
}

const useStyles = createThemedStyles(({ isHighContrast }) =>
  StyleSheet.create({
    base: {
      minHeight: 48,
      alignItems: 'center',
      justifyContent: 'center',
      // Plaats voor de focusrand, die binnen het element ligt.
      ...(isHighContrast ? { padding: 12 } : {}),
    },
  }),
);
