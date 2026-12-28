import { useEffect, useRef } from 'react';
import { Animated, StyleSheet } from 'react-native';
import { createThemedStyles, useIsHighContrast } from '../../hooks/useTheme';

interface SkeletonProps {
  width?: number | `${number}%`;
  height?: number;
  borderRadius?: number;
}

/** Een leeg vlak zolang iets laadt. In zwart-wit staat het stil, want de beweging is doorzichtigheid (Story_014, BR-49). */
export function Skeleton({ width = '100%', height = 16, borderRadius = 4 }: SkeletonProps) {
  const styles = useStyles();
  const isHighContrast = useIsHighContrast();
  const opacity = useRef(new Animated.Value(1)).current;

  useEffect(() => {
    if (isHighContrast) {
      opacity.setValue(1);
      return;
    }
    const animation = Animated.loop(
      Animated.sequence([
        Animated.timing(opacity, { toValue: 0.3, duration: 800, useNativeDriver: true }),
        Animated.timing(opacity, { toValue: 1, duration: 800, useNativeDriver: true }),
      ]),
    );
    animation.start();
    return () => animation.stop();
  }, [opacity, isHighContrast]);

  return <Animated.View style={[styles.base, { width, height, borderRadius, opacity }]} />;
}

const useStyles = createThemedStyles(({ colors, isHighContrast }) =>
  StyleSheet.create({
    base: {
      backgroundColor: colors.surfaceRaised,
      ...(isHighContrast ? { borderWidth: 1, borderColor: colors.border } : {}),
    },
  }),
);
