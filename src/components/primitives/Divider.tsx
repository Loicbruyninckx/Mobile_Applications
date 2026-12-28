import { View, StyleSheet } from 'react-native';
import { createThemedStyles } from '../../hooks/useTheme';

interface DividerProps {
  orientation?: 'horizontal' | 'vertical';
  spacing?: 'none' | 'sm' | 'md' | 'lg';
}

const SPACING = { none: 0, sm: 8, md: 16, lg: 24 };

export function Divider({ orientation = 'horizontal', spacing = 'none' }: DividerProps) {
  const styles = useStyles();
  const isHorizontal = orientation === 'horizontal';
  const margin = isHorizontal ? { marginVertical: SPACING[spacing] } : { marginHorizontal: SPACING[spacing] };

  return <View style={[styles.base, isHorizontal ? styles.horizontal : styles.vertical, margin]} />;
}

const useStyles = createThemedStyles(({ colors }) =>
  StyleSheet.create({
    base: { backgroundColor: colors.border },
    horizontal: { height: 1, width: '100%' },
    vertical: { width: 1, height: '100%' },
  }),
);
