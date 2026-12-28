import type { Meta, StoryObj } from '@storybook/react';
import { View } from 'react-native';
import { FocusRing } from './FocusRing';

const meta: Meta<typeof FocusRing> = { title: 'Primitives/FocusRing', component: FocusRing };
export default meta;
type Story = StoryObj<typeof FocusRing>;

export const Default: Story = {
  render: () => (
    <View style={{ width: 200, height: 60 }}>
      <FocusRing borderRadius={24} />
    </View>
  ),
};
