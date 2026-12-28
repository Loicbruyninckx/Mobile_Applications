import { StyleSheet, View } from 'react-native';
import { useLanguage } from '../hooks/useLanguage';
import { createThemedStyles, useColors } from '../hooks/useTheme';
import { Icon } from './primitives/Icon';
import { Row } from './primitives/Row';
import { Stack } from './primitives/Stack';
import { Text } from './primitives/Text';

interface OfflineBannerProps {
  /** Hoogte van de statusbalk. Die ruimte houdt de achtergrondkleur, zodat de systeemiconen leesbaar zijn. */
  topInset: number;
}

/** Smalle balk bovenaan elk scherm zolang er geen internet is. Blokkeert niets en wordt voorgelezen (Story_007, AC1 en AC7). */
export function OfflineBanner({ topInset }: OfflineBannerProps) {
  const { t } = useLanguage();
  const colors = useColors();
  const styles = useStyles();
  const message = t('offline.banner');

  return (
    <View style={[styles.statusBar, { paddingTop: topInset }]}>
      <View
        style={styles.banner}
        accessible
        accessibilityRole="alert"
        accessibilityLiveRegion="polite"
        accessibilityLabel={message}
        testID="offline-banner"
      >
        <Row gap="sm">
          <Icon name="cloud-offline-outline" size={20} color={colors.onAccent} />
          <Stack flex={1}>
            <Text size="sm" weight="medium" color={colors.onAccent}>{message}</Text>
          </Stack>
        </Row>
      </View>
    </View>
  );
}

const useStyles = createThemedStyles(({ colors }) =>
  StyleSheet.create({
    statusBar: { backgroundColor: colors.background },
    banner: { backgroundColor: colors.warning, paddingVertical: 8, paddingHorizontal: 20 },
  }),
);
