import { View, StyleSheet, type ViewStyle } from 'react-native';

type Gap = 'none' | 'sm' | 'md' | 'lg';
type Padding = 'none' | 'sm' | 'md' | 'lg';

interface StackProps {
  children: React.ReactNode;
  gap?: Gap;
  align?: 'flex-start' | 'center' | 'flex-end' | 'stretch';
  justify?: 'flex-start' | 'center' | 'flex-end' | 'space-between';
  padding?: Padding;
  flex?: number;
  testID?: string;
}

/** Zet kinderen onder elkaar (Story_011). */
export function Stack({
  children,
  gap = 'none',
  align = 'stretch',
  justify = 'flex-start',
  padding = 'none',
  flex,
  testID,
}: StackProps) {
  return (
    <View
      style={[
        styles.base,
        gapStyles[gap],
        paddingStyles[padding],
        { alignItems: align, justifyContent: justify },
        flex !== undefined && { flex },
      ]}
      testID={testID}
    >
      {children}
    </View>
  );
}

const styles = StyleSheet.create({
  base: { flexDirection: 'column' },
});

/** De stijl per waarde van `gap`. Door het type kan er geen waarde ontbreken (Story_011, AC2). */
const gapStyles: Record<Gap, ViewStyle> = StyleSheet.create({
  none: {},
  sm: { gap: 8 },
  md: { gap: 16 },
  lg: { gap: 24 },
});

/** De stijl per waarde van `padding` (Story_011, AC2). */
const paddingStyles: Record<Padding, ViewStyle> = StyleSheet.create({
  none: {},
  sm: { padding: 8 },
  md: { padding: 16 },
  lg: { padding: 20 },
});
