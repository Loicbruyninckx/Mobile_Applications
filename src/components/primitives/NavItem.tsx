import { StyleSheet, View } from 'react-native';
import { createThemedStyles, useColors, useIsHighContrast, useIsLargeText } from '../../hooks/useTheme';
import { FocusPressable } from './FocusPressable';
import { Icon, type IconName } from './Icon';
import { Text } from './Text';

interface NavItemProps {
  label: string;
  onPress: () => void;
  active?: boolean;
  icon?: IconName;
  variant?: 'default' | 'fab';
  testID?: string;
}

/**
 * Eén tab. De actieve tab heeft een gevuld icoon, en in zwart-wit ook een streep (Story_014, BR-51).
 * Het label groeit maar tot 1,2 keer, want vijf woorden passen niet naast elkaar. Bij grote letters groeit het icoon mee (AC7).
 */
export function NavItem({ label, onPress, active = false, icon, variant = 'default', testID }: NavItemProps) {
  const colors = useColors();
  const styles = useStyles();
  const isHighContrast = useIsHighContrast();
  const isLargeText = useIsLargeText();
  const isFab = variant === 'fab';
  const iconColor = active ? colors.accent : colors.textSecondary;

  return (
    <FocusPressable
      onPress={onPress}
      ringRadius={isFab ? 32 : 8}
      style={styles.base}
      role="tab"
      aria-selected={active}
      accessibilityLabel={label}
      testID={testID}
    >
      {(ring) => (
        <>
          {isHighContrast && active && <View style={[styles.marker, isFab ? styles.markerBelow : styles.markerAbove]} />}
          {isFab ? (
            <View style={styles.fab}>
              {icon !== undefined && <Icon name={icon} size={34} color={colors.onAccent} />}
              <View style={styles.fabRing}>{ring}</View>
            </View>
          ) : (
            <>
              {icon !== undefined && <Icon name={icon} size={isLargeText ? 32 : 26} color={iconColor} />}
              <Text
                size="sm"
                weight="bold"
                color={active ? colors.text : colors.textSecondary}
                align="center"
                maxScale={1.2}
              >
                {label}
              </Text>
              {ring}
            </>
          )}
        </>
      )}
    </FocusPressable>
  );
}

const useStyles = createThemedStyles(({ colors, isHighContrast }) =>
  StyleSheet.create({
    base: {
      flex: 1,
      minHeight: 56,
      alignItems: 'center',
      justifyContent: 'center',
      // In zwart-wit is er meer ruimte, zodat de focusrand niet over het label ligt.
      paddingVertical: isHighContrast ? 12 : 4,
      gap: 2,
    },
    marker: { position: 'absolute', left: 10, right: 10, height: 4, backgroundColor: colors.text },
    markerAbove: { top: -4 },
    markerBelow: { bottom: 0 },
    fab: {
      width: 64,
      height: 64,
      marginTop: -28,
      borderRadius: 32,
      alignItems: 'center',
      justifyContent: 'center',
      backgroundColor: colors.accent,
      borderWidth: 4,
      borderColor: colors.background,
    },
    // De focusrand ligt op de rand van de ronde knop, niet op het vak van de tab (review N54).
    fabRing: { position: 'absolute', top: -4, left: -4, right: -4, bottom: -4, pointerEvents: 'none' },
  }),
);
