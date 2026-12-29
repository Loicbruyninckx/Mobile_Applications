import { StyleSheet } from 'react-native';
import { useLanguage } from '../../hooks/useLanguage';
import { createThemedStyles, useColors } from '../../hooks/useTheme';
import { FocusPressable } from './FocusPressable';
import { Icon } from './Icon';

interface ScrollTopButtonProps {
  onPress: () => void;
}

/** De ronde knop rechts onder in een lang scherm, om terug naar boven te gaan (Story_029). */
export function ScrollTopButton({ onPress }: ScrollTopButtonProps) {
  const { t } = useLanguage();
  const colors = useColors();
  const styles = useStyles();

  return (
    <FocusPressable
      onPress={onPress}
      ringRadius={24}
      style={styles.base}
      accessibilityRole="button"
      accessibilityLabel={t('common.toTop')}
      testID="scroll-top"
    >
      <Icon name="arrow-up" size={24} color={colors.text} />
    </FocusPressable>
  );
}

const useStyles = createThemedStyles(({ colors, isHighContrast }) =>
  StyleSheet.create({
    base: {
      position: 'absolute',
      right: 16,
      bottom: 16,
      width: 48,
      height: 48,
      borderRadius: 24,
      alignItems: 'center',
      justifyContent: 'center',
      backgroundColor: colors.surfaceRaised,
      borderWidth: isHighContrast ? 2 : 1,
      borderColor: colors.accent,
    },
  }),
);
