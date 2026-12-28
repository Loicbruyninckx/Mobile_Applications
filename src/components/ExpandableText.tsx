import { useState } from 'react';
import { Pressable, StyleSheet, View } from 'react-native';
import { useLanguage } from '../hooks/useLanguage';
import { useColors } from '../hooks/useTheme';
import { FocusPressable } from './primitives/FocusPressable';
import { Icon } from './primitives/Icon';
import { Text } from './primitives/Text';

const COLLAPSED_LINES = 3;
/** Afgeronde hoogtes kunnen een fractie verschillen. Een echte regel extra is altijd veel meer. */
const ROUNDING = 2;

type Variant = 'full' | 'collapsed';

interface ExpandableTextProps {
  text: string;
  color?: string;
  /**
   * Wat een tik op de tekst zelf doet (Story_023). Bedoeld als extra: dezelfde actie heeft ook een echte knop.
   * Daarom is de tekst geen extra stop voor de schermlezer of de Tab-toets.
   */
  onPress?: () => void;
  /** Staat op de tekst. De knop heet `<testID>-toggle`. */
  testID?: string;
}

/**
 * Een tekst van hoogstens 3 regels, met "Meer tonen" als er meer is (Story_018, BR-69 en BR-70).
 *
 * `onTextLayout` bestaat niet op web. Daarom staat de tekst er twee keer: zichtbaar in de gekozen vorm, en in een vak
 * zonder hoogte in de andere vorm. Is de volledige tekst hoger, dan is er een knop. Een andere breedte of lettergrootte
 * geeft vanzelf nieuwe hoogtes. De knop komt pas na het meten, dus een korte tekst toont hem nooit even (AC3).
 * De tekst en de knop staan los van elkaar, zodat ze elk iets anders kunnen doen.
 */
export function ExpandableText({ text, color, onPress, testID }: ExpandableTextProps) {
  const { t } = useLanguage();
  const colors = useColors();
  const [isExpanded, setIsExpanded] = useState(false);
  const [heights, setHeights] = useState<Partial<Record<Variant, number>>>({});

  const isLong = heights.full !== undefined && heights.collapsed !== undefined && heights.full > heights.collapsed + ROUNDING;
  const label = t(isExpanded ? 'common.showLess' : 'common.showMore');

  /** Hoogte 0 komt van een scherm dat niet in beeld is. Die telt niet, anders verdwijnt de knop even bij het terugkeren. */
  const measure = (variant: Variant, height: number) => {
    if (height > 0) setHeights((current) => (current[variant] === height ? current : { ...current, [variant]: height }));
  };

  const renderText = (variant: Variant, textID?: string) => (
    <View key={variant} onLayout={(event) => measure(variant, event.nativeEvent.layout.height)}>
      <Text color={color} numberOfLines={variant === 'collapsed' ? COLLAPSED_LINES : undefined} testID={textID}>
        {text}
      </Text>
    </View>
  );

  const visibleText = renderText(isExpanded ? 'full' : 'collapsed', testID);

  return (
    <View>
      {onPress !== undefined ? (
        <Pressable onPress={onPress} accessible={false} tabIndex={-1}>
          {visibleText}
        </Pressable>
      ) : (
        visibleText
      )}
      <View style={styles.measure} importantForAccessibility="no-hide-descendants" aria-hidden>
        <View style={styles.measured}>{renderText(isExpanded ? 'collapsed' : 'full')}</View>
      </View>
      {isLong && (
        <FocusPressable
          onPress={() => setIsExpanded(!isExpanded)}
          ringRadius={12}
          style={styles.toggle}
          accessibilityRole="button"
          accessibilityLabel={label}
          aria-expanded={isExpanded}
          testID={testID !== undefined ? `${testID}-toggle` : undefined}
        >
          <Text weight="bold" color={colors.accent}>{label}</Text>
          <Icon name={isExpanded ? 'chevron-up' : 'chevron-down'} size={18} color={colors.accent} />
        </FocusPressable>
      )}
    </View>
  );
}

const styles = StyleSheet.create({
  measure: { height: 0, overflow: 'hidden' },
  measured: { position: 'absolute', top: 0, left: 0, right: 0 },
  toggle: { minHeight: 48, flexDirection: 'row', alignItems: 'center', alignSelf: 'flex-start', gap: 4, paddingRight: 12 },
});
