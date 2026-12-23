import { Stack } from './primitives/Stack';
import { Text } from './primitives/Text';

interface BulletListProps {
  items: string[];
}

/** Toont een korte lijst met een bolletje voor elke regel (Story_009 en Story_010). */
export function BulletList({ items }: BulletListProps) {
  return (
    <Stack gap="sm">
      {items.map((item) => (
        <Text key={item}>• {item}</Text>
      ))}
    </Stack>
  );
}
