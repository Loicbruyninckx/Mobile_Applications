import { Pressable, StyleSheet } from 'react-native';
import { colors } from '../theme/colors';
import { Icon, type IconName } from './primitives/Icon';

interface BackButtonProps {
  onPress: () => void;
  label?: string;
  icon?: IconName;
  /** Dimt de knop en negeert tikken (Story_003, review B1). */
  disabled?: boolean;
  testID?: string;
}

export function BackButton({ onPress, label = 'Terug', icon = 'chevron-back', disabled = false, testID }: BackButtonProps) {
  return (
    <Pressable
      onPress={onPress}
      disabled={disabled}
      style={[styles.base, disabled && styles.disabled]}
      accessibilityRole="button"
      accessibilityLabel={label}
      testID={testID}
    >
      <Icon name={icon} size={24} color={colors.text} />
    </Pressable>
  );
}

const styles = StyleSheet.create({
  base: {
    width: 48,
    height: 48,
    borderRadius: 24,
    alignItems: 'center',
    justifyContent: 'center',
    backgroundColor: colors.surface,
  },
  disabled: { opacity: 0.7 },
});
