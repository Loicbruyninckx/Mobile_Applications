import { StyleSheet, View } from 'react-native';
import { useColors } from '../hooks/useTheme';
import type { IconName } from './primitives/Icon';
import { Text } from './primitives/Text';
import { BackButton } from './BackButton';

interface ScreenHeaderProps {
  title: string;
  onButtonPress: () => void;
  buttonLabel: string;
  buttonIcon?: IconName;
  /** Schakelt de knop links uit, bijvoorbeeld tijdens het opslaan (Story_003, review B1). */
  buttonDisabled?: boolean;
  testID?: string;
}

/** De titel van een scherm met links een knop. Een lange titel loopt door naast de knop (Story_014, AC7). */
export function ScreenHeader({
  title,
  onButtonPress,
  buttonLabel,
  buttonIcon = 'close',
  buttonDisabled = false,
  testID,
}: ScreenHeaderProps) {
  const colors = useColors();

  return (
    <View style={styles.base}>
      <BackButton onPress={onButtonPress} label={buttonLabel} icon={buttonIcon} disabled={buttonDisabled} testID={testID} />
      <View style={styles.title}>
        <Text color={colors.textSecondary} weight="medium" align="center" accessibilityRole="header">{title}</Text>
      </View>
      <View style={styles.spacer} />
    </View>
  );
}

const styles = StyleSheet.create({
  base: { minHeight: 48, flexDirection: 'row', alignItems: 'center', gap: 8 },
  title: { flex: 1 },
  // Even breed als de knop, zodat de titel in het midden staat.
  spacer: { width: 48 },
});
