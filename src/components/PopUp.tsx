import { Modal, Pressable, ScrollView, StyleSheet, View } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { useLanguage } from '../hooks/useLanguage';
import { createThemedStyles } from '../hooks/useTheme';
import { BackButton } from './BackButton';
import { Text } from './primitives/Text';

interface PopUpProps {
  visible: boolean;
  title: string;
  onClose: () => void;
  children: React.ReactNode;
  /** Staat op de kaart. De andere delen krijgen `-close` en `-backdrop` achteraan. */
  testID: string;
}

/**
 * Een kaart boven het scherm (Story_028). Sluiten kan met het kruisje, een tik ernaast, de Android-terugknop of Escape.
 * De tik ernaast is een extra. Daarom is de achtergrond geen stop voor de schermlezer of de Tab-toets.
 */
export function PopUp({ visible, title, onClose, children, testID }: PopUpProps) {
  const { t } = useLanguage();
  const styles = useStyles();
  const insets = useSafeAreaInsets();

  return (
    <Modal visible={visible} transparent animationType="fade" statusBarTranslucent onRequestClose={onClose}>
      <View style={[styles.screen, { paddingTop: insets.top + 20, paddingBottom: insets.bottom + 20 }]}>
        <Pressable style={StyleSheet.absoluteFill} onPress={onClose} accessible={false} tabIndex={-1} testID={`${testID}-backdrop`} />
        <View style={styles.card} testID={testID}>
          <View style={styles.header}>
            <View style={styles.title}>
              <Text size="heading" weight="bold" accessibilityRole="header" focusOnMount>{title}</Text>
            </View>
            <BackButton onPress={onClose} icon="close" label={t('common.close')} testID={`${testID}-close`} />
          </View>
          <ScrollView style={styles.scroll}>{children}</ScrollView>
        </View>
      </View>
    </Modal>
  );
}

const useStyles = createThemedStyles(({ colors, outline }) =>
  StyleSheet.create({
    screen: { flex: 1, alignItems: 'center', justifyContent: 'center', paddingHorizontal: 20, backgroundColor: colors.overlay },
    card: { width: '100%', maxWidth: 480, maxHeight: '100%', padding: 20, gap: 16, borderRadius: 28, backgroundColor: colors.surface, ...outline },
    header: { flexDirection: 'row', alignItems: 'center', gap: 12 },
    title: { flex: 1 },
    scroll: { flexGrow: 0, flexShrink: 1 },
  }),
);
