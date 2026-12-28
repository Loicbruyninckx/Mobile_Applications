import type { Meta, StoryObj } from '@storybook/react';
import { ErrorText } from './ErrorText';

const meta: Meta<typeof ErrorText> = { title: 'Primitives/ErrorText', component: ErrorText };
export default meta;
type Story = StoryObj<typeof ErrorText>;

export const Default: Story = { args: { children: 'Vul alle velden in.' } };
export const Small: Story = { args: { children: 'Deze gebruikersnaam is al in gebruik.', size: 'sm' } };
