import { StyleSheet, View } from 'react-native';
import { createThemedStyles, useColors } from '../hooks/useTheme';
import { Icon } from './primitives/Icon';
import { BackButton } from './BackButton';

interface GroupBannerProps {
  onBack: () => void;
  backTestID?: string;
}

export function GroupBanner({ onBack, backTestID }: GroupBannerProps) {
  const colors = useColors();
  const styles = useStyles();

  return (
    <View style={styles.banner}>
      <Icon name="people-outline" size={56} color={colors.textMuted} />
      <View style={styles.back}>
        <BackButton onPress={onBack} testID={backTestID} />
      </View>
    </View>
  );
}

const useStyles = createThemedStyles(({ colors, outline }) =>
  StyleSheet.create({
    banner: {
      height: 170,
      borderRadius: 28,
      backgroundColor: colors.surfaceRaised,
      ...outline,
      alignItems: 'center',
      justifyContent: 'center',
    },
    back: { position: 'absolute', top: 14, left: 14 },
  }),
);
