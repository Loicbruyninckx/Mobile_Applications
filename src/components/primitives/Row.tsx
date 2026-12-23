import { ScrollView, View, StyleSheet, type ViewStyle } from 'react-native';

type Gap = 'none' | 'sm' | 'md' | 'lg';

interface RowProps {
  children: React.ReactNode;
  gap?: Gap;
  align?: 'flex-start' | 'center' | 'flex-end' | 'stretch';
  justify?: 'flex-start' | 'center' | 'flex-end' | 'space-between';
  wrap?: boolean;
  scroll?: boolean;
}

/** Zet kinderen naast elkaar. Met `scroll` kan je horizontaal scrollen (Story_011). */
export function Row({
  children,
  gap = 'none',
  align = 'center',
  justify = 'flex-start',
  wrap = false,
  scroll = false,
}: RowProps) {
  const style = [
    styles.base,
    gapStyles[gap],
    { alignItems: align, justifyContent: justify },
    wrap && styles.wrap,
  ];

  if (scroll) {
    return (
      <ScrollView horizontal showsHorizontalScrollIndicator={false} contentContainerStyle={style}>
        {children}
      </ScrollView>
    );
  }

  return <View style={style}>{children}</View>;
}

const styles = StyleSheet.create({
  base: { flexDirection: 'row' },
  wrap: { flexWrap: 'wrap' },
});

/** De stijl per waarde van `gap`. Door het type kan er geen waarde ontbreken (Story_011, AC2). */
const gapStyles: Record<Gap, ViewStyle> = StyleSheet.create({
  none: {},
  sm: { gap: 8 },
  md: { gap: 16 },
  lg: { gap: 24 },
});
