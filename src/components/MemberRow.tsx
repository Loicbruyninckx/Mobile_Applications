import { useLanguage } from '../hooks/useLanguage';
import { useColors, useIsLargeText } from '../hooks/useTheme';
import { formatDate } from '../utils/formatDate';
import type { GroupMemberWithProfile } from '../types/GroupMember';
import { Avatar } from './primitives/Avatar';
import { Badge } from './primitives/Badge';
import { Row } from './primitives/Row';
import { Stack } from './primitives/Stack';
import { Text } from './primitives/Text';

interface MemberRowProps {
  member: GroupMemberWithProfile;
  isCreator: boolean;
  isMe: boolean;
  testID?: string;
}

/** Een lid van een groep, met zijn profielfoto of de eerste letter van zijn naam (Story_016, AC1). Bij grote letters staat "Maker" onder de naam (Story_014, AC7). */
export function MemberRow({ member, isCreator, isMe, testID }: MemberRowProps) {
  const { t } = useLanguage();
  const colors = useColors();
  const isLargeText = useIsLargeText();
  const name = member.username ?? t('common.unknown');

  return (
    <Row gap="md">
      <Avatar
        name={name}
        uri={member.avatarUri}
        size="md"
        ring={isMe}
        testID={testID !== undefined ? `${testID}-avatar` : undefined}
      />
      <Stack flex={1}>
        <Text size="lg" weight="bold" font="display" testID={testID}>
          {isMe ? t('group.memberMe', { name }) : name}
        </Text>
        <Text color={colors.textSecondary}>{t('group.memberSince', { date: formatDate(member.joinedAt) })}</Text>
        {isCreator && isLargeText && <Badge label={t('group.creator')} />}
      </Stack>
      {isCreator && !isLargeText && <Badge label={t('group.creator')} />}
    </Row>
  );
}
