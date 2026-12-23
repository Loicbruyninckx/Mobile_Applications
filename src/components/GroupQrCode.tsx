import { StyleSheet, View } from 'react-native';
import QRCode from 'react-native-qrcode-svg';
import { colors } from '../theme/colors';

const SIZE = 240;
/** Vier van de 21 blokjes is ongeveer 46. Met een smallere lichte rand scant de code slecht. */
const QUIET_ZONE = 48;

interface GroupQrCodeProps {
  /** De volledige inhoud, zoals `toGroupQrText` ze maakt. */
  value: string;
  groupName: string;
  testID?: string;
}

/** Toont de QR-code van een groep: donkere blokjes op een licht vlak met een lichte rand (Story_006, AC1, BR-18). */
export function GroupQrCode({ value, groupName, testID }: GroupQrCodeProps) {
  return (
    <View
      style={styles.base}
      accessible
      accessibilityRole="image"
      accessibilityLabel={`QR-code om lid te worden van ${groupName}`}
      testID={testID}
    >
      <QRCode value={value} size={SIZE} quietZone={QUIET_ZONE} color={colors.background} backgroundColor={colors.text} />
    </View>
  );
}

const styles = StyleSheet.create({
  base: { width: SIZE, height: SIZE, borderRadius: 16, overflow: 'hidden' },
});
