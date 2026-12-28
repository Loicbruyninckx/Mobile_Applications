import { StyleSheet, View } from 'react-native';
import { useLanguage } from '../hooks/useLanguage';
import { countKey } from '../i18n';
import { createThemedStyles, useColors } from '../hooks/useTheme';
import { Avatar } from './primitives/Avatar';
import { Text } from './primitives/Text';

interface AvatarStackProps {
  names: string[];
  max?: number;
}

export function AvatarStack({ names, max = 2 }: AvatarStackProps) {
  const { t } = useLanguage();
  const colors = useColors();
  const styles = useStyles();
  const shown = names.slice(0, max);
  const rest = names.length - shown.length;

  return (
    <View
      style={styles.row}
      accessible
      accessibilityRole="image"
      accessibilityLabel={t(countKey('members', names.length), { number: names.length })}
    >
      {shown.map((name, index) => (
        <View key={`${name}-${index}`} style={[styles.item, index > 0 && styles.overlap]}>
          <Avatar name={name} size="md" />
        </View>
      ))}
      {rest > 0 && (
        <View style={[styles.item, styles.overlap, styles.rest]}>
          <Text weight="bold" color={colors.onAccent} maxScale={1}>+{rest}</Text>
        </View>
      )}
    </View>
  );
}

const useStyles = createThemedStyles(({ colors }) =>
  StyleSheet.create({
    row: { flexDirection: 'row' },
    item: { borderRadius: 999, borderWidth: 3, borderColor: colors.background },
    overlap: { marginLeft: -14 },
    rest: { width: 50, height: 50, alignItems: 'center', justifyContent: 'center', backgroundColor: colors.accent },
  }),
);
