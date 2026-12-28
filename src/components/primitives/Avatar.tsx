import { View, Image, StyleSheet } from 'react-native';
import { createThemedStyles, useColors } from '../../hooks/useTheme';
import { Text } from './Text';

interface AvatarProps {
  uri?: string;
  name?: string;
  size?: 'sm' | 'md' | 'lg' | 'xl';
  ring?: boolean;
}

/** Een ronde foto, of de initialen. Die groeien niet mee met grote letters, want de naam staat er altijd bij (Story_014, design 7E). */
export function Avatar({ uri, name, size = 'md', ring = false }: AvatarProps) {
  const colors = useColors();
  const styles = useStyles();
  const initials = name
    ? name.split(' ').map((part) => part[0]).join('').toUpperCase().slice(0, 2)
    : '?';

  if (uri !== undefined) {
    return <Image source={{ uri }} style={[styles.base, styles[size], ring && styles.ring]} />;
  }

  return (
    <View style={[styles.base, styles[size], styles.fallback, ring && styles.ring]}>
      <Text size={size === 'xl' ? 'xl' : 'md'} weight="bold" font="display" color={colors.textSecondary} maxScale={1}>
        {initials}
      </Text>
    </View>
  );
}

const useStyles = createThemedStyles(({ colors, isHighContrast, outline }) =>
  StyleSheet.create({
    base: { borderRadius: 999, overflow: 'hidden', alignItems: 'center', justifyContent: 'center' },
    fallback: {
      backgroundColor: colors.surfaceRaised,
      ...outline,
    },
    ring: { borderWidth: isHighContrast ? 4 : 3, borderColor: colors.accent },
    sm: { width: 32, height: 32 },
    md: { width: 44, height: 44 },
    lg: { width: 56, height: 56 },
    xl: { width: 112, height: 112 },
  }),
);
