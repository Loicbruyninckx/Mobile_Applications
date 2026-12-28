import { Image, StyleSheet, View, type ViewStyle } from 'react-native';
import { createThemedStyles, useColors } from '../hooks/useTheme';
import { Icon, type IconName } from './primitives/Icon';

interface PhotoBoxProps {
  uri?: string;
  placeholderIcon?: IconName;
  aspectRatio?: number;
  size?: number;
  children?: React.ReactNode;
  /** Beschrijving van de foto voor de schermlezer (Story_003). */
  accessibilityLabel?: string;
  /** Wordt opgeroepen als de foto niet geladen kan worden (Story_003, AC10). */
  onError?: () => void;
  testID?: string;
}

/** Een foto met ronde hoeken, of een vlak met een icoon. Foto's blijven in elke weergave in kleur (Story_014, BR-52). */
export function PhotoBox({
  uri,
  placeholderIcon = 'image-outline',
  aspectRatio = 1,
  size,
  children,
  accessibilityLabel,
  onError,
  testID,
}: PhotoBoxProps) {
  const colors = useColors();
  const styles = useStyles();
  const sizeStyle: ViewStyle = size !== undefined ? { width: size, height: size } : { width: '100%', aspectRatio };

  return (
    <View style={[styles.base, uri === undefined && styles.empty, sizeStyle]} testID={testID}>
      {uri !== undefined ? (
        <Image
          source={{ uri }}
          style={StyleSheet.absoluteFill}
          resizeMode="cover"
          onError={onError}
          accessible={accessibilityLabel !== undefined}
          accessibilityRole={accessibilityLabel !== undefined ? 'image' : undefined}
          accessibilityLabel={accessibilityLabel}
        />
      ) : (
        <Icon name={placeholderIcon} size={28} color={colors.textMuted} />
      )}
      {children !== undefined && <View style={styles.overlay}>{children}</View>}
    </View>
  );
}

const useStyles = createThemedStyles(({ colors, outline }) =>
  StyleSheet.create({
    base: {
      backgroundColor: colors.surfaceRaised,
      borderRadius: 18,
      overflow: 'hidden',
      alignItems: 'center',
      justifyContent: 'center',
    },
    empty: outline,
    overlay: { ...StyleSheet.absoluteFillObject, padding: 10 },
  }),
);
