import { StyleSheet, View } from 'react-native';
import { useColors, useIsLargeText } from '../hooks/useTheme';
import { Stack } from './primitives/Stack';
import { Text } from './primitives/Text';

interface HomeSectionProps {
  title: string;
  aside?: React.ReactNode;
  children: React.ReactNode;
  testID?: string;
}

/** Een deel van een scherm met een titel, zoals op Home, in een groep en bij een café. Bij grote letters staat wat rechts hoort onder de titel (Story_014, AC7). */
export function HomeSection({ title, aside, children, testID }: HomeSectionProps) {
  const colors = useColors();
  const isLargeText = useIsLargeText();

  return (
    <Stack gap="md" testID={testID}>
      <View style={[styles.header, isLargeText && styles.headerLarge]}>
        <Text size="lg" weight="bold" font="display" accessibilityRole="header">{title}</Text>
        {aside !== undefined && (
          <View style={styles.aside}>
            {typeof aside === 'string' ? <Text size="sm" color={colors.textSecondary}>{aside}</Text> : aside}
          </View>
        )}
      </View>
      {children}
    </Stack>
  );
}

const styles = StyleSheet.create({
  header: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', gap: 16 },
  headerLarge: { flexDirection: 'column', alignItems: 'stretch' },
  aside: { flexShrink: 1 },
});
