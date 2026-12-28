import { StyleSheet, View } from 'react-native';
import { useLanguage } from '../hooks/useLanguage';
import { createThemedStyles, useColors, useIsLargeText } from '../hooks/useTheme';
import type { ActiveFriend } from '../types/Home';
import { Avatar } from './primitives/Avatar';
import { Row } from './primitives/Row';
import { Stack } from './primitives/Stack';
import { Text } from './primitives/Text';

interface ActiveFriendsProps {
  friends: ActiveFriend[];
  testID?: string;
}

/** De vrienden die net iets dronken. Een lange naam loopt door op een volgende regel (Story_014, AC7). */
export function ActiveFriends({ friends, testID }: ActiveFriendsProps) {
  const { t } = useLanguage();
  const colors = useColors();
  const styles = useStyles();
  const isLargeText = useIsLargeText();

  return (
    <Stack gap="md" testID={testID}>
      <Row gap="sm" wrap>
        <View style={styles.dot} />
        <Text weight="bold">{t('home.activeNow')}</Text>
        <Text size="sm" color={colors.textSecondary}>{t('home.activeHint')}</Text>
      </Row>
      <Row gap="md" align="flex-start" scroll>
        {friends.map((friend) => (
          <View key={friend.userId} style={[styles.friend, isLargeText && styles.friendLarge]} testID={`active-friend-${friend.userId}`}>
            <Avatar name={friend.username ?? t('common.unknown')} uri={friend.avatarUri} size="lg" ring />
            {/* De tekst krijgt de breedte van het vak. Anders steekt één lang woord eruit en knipt de scrollrij het af (review N51). */}
            <View style={styles.names}>
              <Text size="sm" weight="bold" align="center">{friend.username ?? t('common.unknown')}</Text>
              {friend.cafeName !== undefined && (
                <Text size="sm" align="center" color={colors.textSecondary}>{friend.cafeName}</Text>
              )}
            </View>
          </View>
        ))}
      </Row>
    </Stack>
  );
}

const useStyles = createThemedStyles(({ colors }) =>
  StyleSheet.create({
    dot: { width: 8, height: 8, borderRadius: 4, backgroundColor: colors.accent },
    friend: { width: 72, alignItems: 'center', gap: 4 },
    friendLarge: { width: 112 },
    names: { alignSelf: 'stretch', gap: 4 },
  }),
);
