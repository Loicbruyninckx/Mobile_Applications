import { View, Image, StyleSheet } from 'react-native';
import { usePhotoFallback } from '../../hooks/usePhotoFallback';
import { createThemedStyles, useColors } from '../../hooks/useTheme';
import { Text } from './Text';

interface AvatarProps {
  uri?: string;
  name?: string;
  size?: 'sm' | 'md' | 'lg' | 'xl';
  ring?: boolean;
  /** Geef dit alleen als de naam er niet naast staat, zoals op Profiel. Anders slaat de schermlezer de foto over (Story_016). */
  accessibilityLabel?: string;
  /** Krijgt `-image` achteraan bij een foto, en `-letter` zonder foto. */
  testID?: string;
}

/** De eerste letter van een naam als hoofdletter, of "?" zonder naam. Spaties vooraan tellen niet mee (Story_016, BR-61). */
function firstLetter(name: string | undefined): string {
  const [first] = (name ?? '').trim();
  return first?.toUpperCase() ?? '?';
}

/**
 * Een ronde foto, of de eerste letter van de naam als er geen foto is of als ze niet laadt (Story_016, BR-61).
 * De letter groeit niet mee met grote letters, want de naam staat er altijd bij (Story_014, design 7E).
 */
export function Avatar({ uri, name, size = 'md', ring = false, accessibilityLabel, testID }: AvatarProps) {
  const colors = useColors();
  const styles = useStyles();
  const photo = usePhotoFallback(uri);
  const id = (suffix: string) => (testID !== undefined ? `${testID}-${suffix}` : undefined);

  const accessibility =
    accessibilityLabel !== undefined
      ? ({ accessible: true, accessibilityRole: 'image', accessibilityLabel } as const)
      : ({ 'aria-hidden': true, importantForAccessibility: 'no-hide-descendants' } as const);

  if (photo.uri !== undefined) {
    return (
      <Image
        source={{ uri: photo.uri }}
        style={[styles.base, styles[size], ring && styles.ring]}
        resizeMode="cover"
        onError={photo.onError}
        testID={id('image')}
        {...accessibility}
      />
    );
  }

  return (
    <View style={[styles.base, styles[size], styles.fallback, ring && styles.ring]} testID={id('letter')} {...accessibility}>
      <Text size={size === 'xl' ? 'xl' : 'md'} weight="bold" font="display" color={colors.textSecondary} maxScale={1}>
        {firstLetter(name)}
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
