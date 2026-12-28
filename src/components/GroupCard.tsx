import { Image, StyleSheet, View } from 'react-native';
import { useLanguage } from '../hooks/useLanguage';
import { usePhotoFallback } from '../hooks/usePhotoFallback';
import { countKey } from '../i18n';
import { createThemedStyles, useColors } from '../hooks/useTheme';
import { Card } from './primitives/Card';
import { Icon } from './primitives/Icon';
import { Row } from './primitives/Row';
import { Stack } from './primitives/Stack';
import { Text } from './primitives/Text';

interface GroupCardProps {
  name: string;
  memberCount: number;
  /** De banner. Zonder foto, of als ze niet laadt, staat er een icoon (Story_017, AC7). */
  bannerUri?: string;
  onPress: () => void;
  testID?: string;
  bannerTestID?: string;
}

/** Een klikbare kaart van een groep, met banner, naam en aantal leden (Story_011 AC3, Story_017 AC1). */
export function GroupCard({ name, memberCount, bannerUri, onPress, testID, bannerTestID }: GroupCardProps) {
  const { t } = useLanguage();
  const colors = useColors();
  const styles = useStyles();
  const banner = usePhotoFallback(bannerUri);
  const members = t(countKey('members', memberCount), { number: memberCount });

  return (
    <Card onPress={onPress} accessibilityLabel={`${name}, ${members}`} testID={testID}>
      <View style={styles.inner}>
        <Row gap="md">
          <View style={styles.thumb}>
            {banner.uri !== undefined ? (
              // De kaart leest de naam van de groep al voor, dus de schermlezer slaat de foto over.
              <Image
                source={{ uri: banner.uri }}
                style={StyleSheet.absoluteFill}
                resizeMode="cover"
                onError={banner.onError}
                aria-hidden
                importantForAccessibility="no-hide-descendants"
                testID={bannerTestID}
              />
            ) : (
              <Icon name="people-outline" size={30} color={colors.textMuted} />
            )}
          </View>
          <Stack flex={1} gap="sm">
            <Text size="lg" weight="bold" font="display">{name}</Text>
            <Row gap="sm">
              <Icon name="person-outline" size={16} color={colors.textSecondary} />
              <Text color={colors.textSecondary}>{members}</Text>
            </Row>
          </Stack>
          <Icon name="chevron-forward" size={22} color={colors.textSecondary} />
        </Row>
      </View>
    </Card>
  );
}

const useStyles = createThemedStyles(({ colors, outline }) =>
  StyleSheet.create({
    inner: { padding: 12, paddingRight: 18 },
    thumb: {
      width: 76,
      height: 76,
      borderRadius: 20,
      backgroundColor: colors.surfaceRaised,
      overflow: 'hidden',
      ...outline,
      alignItems: 'center',
      justifyContent: 'center',
    },
  }),
);
