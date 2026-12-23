import { StyleSheet, View } from 'react-native';
import { colors } from '../theme/colors';
import { Icon } from './primitives/Icon';
import { Row } from './primitives/Row';
import { Stack } from './primitives/Stack';
import { Text } from './primitives/Text';

const MESSAGE = 'Geen internet. Je ziet misschien oude gegevens.';

interface OfflineBannerProps {
  /** Hoogte van de statusbalk. Die ruimte blijft donker, zodat de witte systeemiconen leesbaar zijn. */
  topInset: number;
}

/** Smalle balk bovenaan elk scherm zolang er geen internet is. Blokkeert niets en wordt voorgelezen (Story_007, AC1 en AC7). */
export function OfflineBanner({ topInset }: OfflineBannerProps) {
  return (
    <View style={[styles.statusBar, { paddingTop: topInset }]}>
      <View
        style={styles.banner}
        accessible
        accessibilityRole="alert"
        accessibilityLiveRegion="polite"
        accessibilityLabel={MESSAGE}
        testID="offline-banner"
      >
        <Row gap="sm">
          <View importantForAccessibility="no-hide-descendants" aria-hidden>
            <Icon name="cloud-offline-outline" size={20} color={colors.onAccent} />
          </View>
          <Stack flex={1}>
            <Text size="sm" weight="medium" color={colors.onAccent}>{MESSAGE}</Text>
          </Stack>
        </Row>
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  statusBar: { backgroundColor: colors.background },
  banner: { backgroundColor: colors.warning, paddingVertical: 8, paddingHorizontal: 20 },
});
