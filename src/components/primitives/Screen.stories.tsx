import type { Meta, StoryObj } from '@storybook/react';
import { SafeAreaProvider } from 'react-native-safe-area-context';
import { Screen } from './Screen';
import { Text } from './Text';

const meta: Meta<typeof Screen> = {
  title: 'Primitives/Screen',
  component: Screen,
  decorators: [
    (Story: React.ComponentType) => (
      <SafeAreaProvider>
        <Story />
      </SafeAreaProvider>
    ),
  ],
};
export default meta;
type Story = StoryObj<typeof Screen>;

export const Default: Story = { args: { children: <Text>Screen content</Text>, padding: 'md' } };
export const NonScrollable: Story = {
  args: { children: <Text>Fixed screen</Text>, padding: 'lg', scrollable: false },
};
export const WithoutTabBar: Story = {
  args: { children: <Text>Screen without tab bar</Text>, padding: 'lg', safeAreaBottom: true },
};
