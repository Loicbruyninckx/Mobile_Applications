import { View, Pressable, StyleSheet } from 'react-native';
import { useLanguage } from '../../hooks/useLanguage';
import { createThemedStyles } from '../../hooks/useTheme';
import { FocusPressable } from './FocusPressable';
import { Text } from './Text';

interface MenuItem {
  label: string;
  onPress: () => void;
}

interface MenuProps {
  items: MenuItem[];
  visible: boolean;
  onClose: () => void;
}

/**
 * Een lijst met acties boven de inhoud. Een actie kiezen of ernaast tikken sluit het menu.
 * Toont niets zolang `visible` uit staat (Story_011, AC2 en AC3).
 */
export function Menu({ items, visible, onClose }: MenuProps) {
  const styles = useStyles();
  const { t } = useLanguage();
  if (!visible) return undefined;

  return (
    <>
      <Pressable
        onPress={onClose}
        style={styles.overlay}
        accessibilityRole="button"
        accessibilityLabel={t('common.closeMenu')}
      />
      <View style={styles.menu} accessibilityRole="menu">
        {items.map((item) => (
          <FocusPressable
            key={item.label}
            onPress={() => {
              item.onPress();
              onClose();
            }}
            style={styles.menuItem}
            accessibilityRole="menuitem"
            accessibilityLabel={item.label}
          >
            <Text size="md">{item.label}</Text>
          </FocusPressable>
        ))}
      </View>
    </>
  );
}

const useStyles = createThemedStyles(({ colors, outline }) =>
  StyleSheet.create({
    overlay: { position: 'absolute', top: 0, left: 0, right: 0, bottom: 0 },
    menu: {
      position: 'absolute',
      backgroundColor: colors.surface,
      ...outline,
    },
    menuItem: { minHeight: 48, justifyContent: 'center', paddingHorizontal: 16 },
  }),
);
