import type { Meta, StoryObj } from '@storybook/react';
import { RadioGroup } from './RadioGroup';

const meta: Meta<typeof RadioGroup> = { title: 'Primitives/RadioGroup', component: RadioGroup };
export default meta;
type Story = StoryObj<typeof RadioGroup>;

export const Default: Story = {
  args: {
    label: 'Weergave',
    options: [
      { value: 'normal', label: 'Normaal' },
      { value: 'black-on-white', label: 'Zwart op wit' },
    ],
    value: 'normal',
    onChange: () => {},
  },
};
