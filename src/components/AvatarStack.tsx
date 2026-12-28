import { StyleSheet, View } from 'react-native';
import { useLanguage } from '../hooks/useLanguage';
import { countKey } from '../i18n';
import { createThemedStyles, useColors } from '../hooks/useTheme';
import { Avatar } from './primitives/Avatar';
import { Text } from './primitives/Text';

interface AvatarStackProps {
  /** De naam en de optionele foto per lid (Story_016). */
  members: { name: string; uri?: string }[];
  max?: number;
}

/** De eerste leden van een groep als overlappende rondjes, met "+3" voor de rest. De schermlezer hoort het aantal leden. */
export function AvatarStack({ members, max = 2 }: AvatarStackProps) {
  const { t } = useLanguage();
  const colors = useColors();
  const styles = useStyles();
  const shown = members.slice(0, max);
  const rest = members.length - shown.length;

  return (
    <View
      style={styles.row}
      accessible
      accessibilityRole="image"
      accessibilityLabel={t(countKey('members', members.length), { number: members.length })}
    >
      {shown.map(({ name, uri }, index) => (
        <View key={`${name}-${index}`} style={[styles.item, index > 0 && styles.overlap]}>
          <Avatar name={name} uri={uri} size="md" />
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
