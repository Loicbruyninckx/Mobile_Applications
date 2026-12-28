import { StyleSheet } from 'react-native';
import { useLanguage } from '../hooks/useLanguage';
import { createThemedStyles, useColors } from '../hooks/useTheme';
import { FocusPressable } from './primitives/FocusPressable';
import { Icon, type IconName } from './primitives/Icon';

interface BackButtonProps {
  onPress: () => void;
  /** Zonder label is dit "Terug". */
  label?: string;
  icon?: IconName;
  /** Dimt de knop en negeert tikken (Story_003, review B1). */
  disabled?: boolean;
  testID?: string;
}

/** Een ronde knop met alleen een icoon, zoals terug, sluiten of instellingen. De naam is voor de schermlezer. */
export function BackButton({ onPress, label, icon = 'chevron-back', disabled = false, testID }: BackButtonProps) {
  const { t } = useLanguage();
  const colors = useColors();
  const styles = useStyles();

  return (
    <FocusPressable
      ringRadius={24}
      onPress={onPress}
      disabled={disabled}
      style={[styles.base, disabled && styles.disabled]}
      accessibilityRole="button"
      accessibilityLabel={label ?? t('common.back')}
      testID={testID}
    >
      <Icon name={icon} size={24} color={colors.text} />
    </FocusPressable>
  );
}

const useStyles = createThemedStyles(({ colors, isHighContrast, outline }) =>
  StyleSheet.create({
    base: {
      width: 48,
      height: 48,
      borderRadius: 24,
      alignItems: 'center',
      justifyContent: 'center',
      backgroundColor: colors.surface,
      ...outline,
    },
    disabled: isHighContrast ? { borderStyle: 'dashed' } : { opacity: 0.7 },
  }),
);
