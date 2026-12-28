import { StyleSheet, View } from 'react-native';
import { useLanguage } from '../hooks/useLanguage';
import { createThemedStyles, useColors, useIsLargeText } from '../hooks/useTheme';
import { Card } from './primitives/Card';
import { Icon, type IconName } from './primitives/Icon';
import { Row } from './primitives/Row';
import { Stack } from './primitives/Stack';
import { Text } from './primitives/Text';

interface ChoiceCardProps {
  title: string;
  subtitle?: string;
  icon?: IconName;
  actionLabel?: string;
  trailingIcon?: IconName;
  selected?: boolean;
  onPress: () => void;
  testID?: string;
}

/** Een klikbare kaart om iets te kiezen, zoals een bier of café. De schermlezer leest alle tekst voor (Story_011, AC3). Een vinkje toont de keuze (Story_014, BR-51). */
export function ChoiceCard({
  title,
  subtitle,
  icon,
  actionLabel,
  trailingIcon,
  selected = false,
  onPress,
  testID,
}: ChoiceCardProps) {
  const { t } = useLanguage();
  const colors = useColors();
  const styles = useStyles();
  const isLargeText = useIsLargeText();
  const accessibilityLabel = [title, subtitle, selected ? t('common.chosen') : undefined, actionLabel].filter((part) => part !== undefined).join(', ');

  const action = (selected || actionLabel !== undefined) && (
    <Row gap="sm">
      {selected && <Icon name="checkmark-circle" size={22} color={colors.accent} />}
      {actionLabel !== undefined && (
        <Text weight="bold" color={colors.accent} underline>
          {actionLabel}
        </Text>
      )}
    </Row>
  );

  return (
    <Card onPress={onPress} accessibilityLabel={accessibilityLabel} highlighted={selected} testID={testID}>
      <View style={styles.inner}>
        <Row gap="md">
          {icon !== undefined && (
            <View style={styles.iconBox}>
              <Icon name={icon} size={24} color={colors.textSecondary} />
            </View>
          )}
          <Stack flex={1}>
            <Text size="lg" weight="bold" font="display">
              {title}
            </Text>
            {subtitle !== undefined && (
              <Text color={colors.textSecondary}>{subtitle}</Text>
            )}
            {isLargeText && action}
          </Stack>
          {!isLargeText && action}
          {trailingIcon !== undefined && <Icon name={trailingIcon} size={20} color={colors.textSecondary} />}
        </Row>
      </View>
    </Card>
  );
}

const useStyles = createThemedStyles(({ colors, outline }) =>
  StyleSheet.create({
    inner: { minHeight: 64, paddingHorizontal: 12, paddingVertical: 10, justifyContent: 'center' },
    iconBox: {
      width: 52,
      height: 52,
      borderRadius: 16,
      backgroundColor: colors.surfaceRaised,
      ...outline,
      alignItems: 'center',
      justifyContent: 'center',
    },
  }),
);
