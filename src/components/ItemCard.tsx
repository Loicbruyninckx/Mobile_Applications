import type { Item } from '../types/Item';
import { Card } from './primitives/Card';
import { Stack } from './primitives/Stack';
import { Text } from './primitives/Text';

interface ItemCardProps {
  item: Item;
  onPress: () => void;
}

/** Restant van de starter, nergens gebruikt. Blijft staan volgens de schoolregels (Story_011). */
export function ItemCard({ item, onPress }: ItemCardProps) {
  return (
    <Card onPress={onPress} accessibilityLabel={`${item.title}, ${item.category}, ${item.description}`}>
      <Stack gap="sm" padding="md">
        <Text size="lg" weight="bold">{item.title}</Text>
        <Text size="sm">{item.category}</Text>
        <Text numberOfLines={2}>{item.description}</Text>
      </Stack>
    </Card>
  );
}

