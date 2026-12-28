import type { Meta, StoryObj } from '@storybook/react';
import { FocusPressable } from './FocusPressable';
import { Text } from './Text';

const meta: Meta<typeof FocusPressable> = { title: 'Primitives/FocusPressable', component: FocusPressable };
export default meta;
type Story = StoryObj<typeof FocusPressable>;

export const Default: Story = {
  args: {
    onPress: () => {},
    accessibilityRole: 'button',
    accessibilityLabel: 'Voorbeeld',
    style: { minHeight: 48, padding: 12 },
    children: <Text>Ga hierheen met Tab</Text>,
  },
};
