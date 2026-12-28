import { View, StyleSheet } from 'react-native';
import { useLanguage } from '../../hooks/useLanguage';
import { createThemedStyles, useColors } from '../../hooks/useTheme';
import { FocusPressable } from './FocusPressable';
import { Text } from './Text';

interface TagProps {
  label: string;
  onRemove?: () => void;
}

/** Een klein label. Met `onRemove` krijgt het een knop om het te verwijderen (Story_011). */
export function Tag({ label, onRemove }: TagProps) {
  const colors = useColors();
  const styles = useStyles();
  const { t } = useLanguage();

  return (
    <View style={styles.base}>
      <Text weight="bold" color={colors.textSecondary}>{label}</Text>
      {onRemove !== undefined && (
        <FocusPressable
          onPress={onRemove}
          ringRadius={24}
          style={styles.removeButton}
          accessibilityRole="button"
          accessibilityLabel={t('common.removeItem', { label })}
        >
          <Text weight="bold" color={colors.textSecondary}>×</Text>
        </FocusPressable>
      )}
    </View>
  );
}

const useStyles = createThemedStyles(({ colors, outline }) =>
  StyleSheet.create({
    base: {
      flexDirection: 'row',
      alignItems: 'center',
      alignSelf: 'flex-start',
      gap: 6,
      paddingHorizontal: 16,
      paddingVertical: 8,
      borderRadius: 999,
      backgroundColor: colors.surface,
      ...outline,
    },
    removeButton: {
      minWidth: 48,
      minHeight: 48,
      marginVertical: -8,
      marginRight: -16,
      alignItems: 'center',
      justifyContent: 'center',
    },
  }),
);
