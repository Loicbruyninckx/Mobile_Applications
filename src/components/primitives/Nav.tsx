import { View, StyleSheet } from 'react-native';
import { createThemedStyles } from '../../hooks/useTheme';

interface NavProps {
  children: React.ReactNode;
  bottomInset?: number;
  testID?: string;
}

export function Nav({ children, bottomInset = 0, testID }: NavProps) {
  const styles = useStyles();

  return (
    <View
      style={[styles.base, { paddingBottom: bottomInset + 6 }]}
      role="tablist"
      testID={testID}
    >
      {children}
    </View>
  );
}

const useStyles = createThemedStyles(({ colors, isHighContrast }) =>
  StyleSheet.create({
    base: {
      flexDirection: 'row',
      alignItems: 'flex-end',
      paddingTop: 6,
      backgroundColor: colors.background,
      borderTopWidth: isHighContrast ? 2 : 1,
      borderTopColor: colors.border,
    },
  }),
);
