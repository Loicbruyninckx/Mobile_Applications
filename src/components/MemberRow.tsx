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

/** Een lid van een groep. Bij grote letters staat "Maker" onder de naam (Story_014, AC7). */
export function MemberRow({ member, isCreator, isMe, testID }: MemberRowProps) {
  const colors = useColors();
  const isLargeText = useIsLargeText();

  return (
    <Row gap="md">
      <Avatar name={member.username} size="md" ring={isMe} />
      <Stack flex={1}>
        <Text size="lg" weight="bold" font="display" testID={testID}>
          {isMe ? `${member.username} (jij)` : member.username}
        </Text>
        <Text color={colors.textSecondary}>Lid sinds {formatDate(member.joinedAt)}</Text>
        {isCreator && isLargeText && <Badge label="Maker" />}
      </Stack>
      {isCreator && !isLargeText && <Badge label="Maker" />}
    </Row>
  );
}
