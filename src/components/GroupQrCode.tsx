import { StyleSheet, View } from 'react-native';
import QRCode from 'react-native-qrcode-svg';
import { useLanguage } from '../hooks/useLanguage';
import { useColors } from '../hooks/useTheme';

const SIZE = 240;
/** Vier van de 21 blokjes is ongeveer 46. Met een smallere lichte rand scant de code slecht. */
const QUIET_ZONE = 48;

interface GroupQrCodeProps {
  /** De volledige inhoud, zoals `toGroupQrText` ze maakt. */
  value: string;
  groupName: string;
  testID?: string;
}

/**
 * Toont de QR-code van een groep: zwarte blokjes op een wit vlak met een witte rand (Story_006, AC1, BR-18).
 * Dat is in elke weergave zo, ook in Wit op zwart, want omgekeerde kleuren scannen slecht (Story_014, BR-52).
 */
export function GroupQrCode({ value, groupName, testID }: GroupQrCodeProps) {
  const { t } = useLanguage();
  const colors = useColors();

  return (
    <View
      style={styles.base}
      accessible
      accessibilityRole="image"
      accessibilityLabel={t('group.qrLabel', { group: groupName })}
      testID={testID}
    >
      <QRCode value={value} size={SIZE} quietZone={QUIET_ZONE} color={colors.qrDark} backgroundColor={colors.qrLight} />
    </View>
  );
}

const styles = StyleSheet.create({
  base: { width: SIZE, height: SIZE, borderRadius: 16, overflow: 'hidden' },
});
