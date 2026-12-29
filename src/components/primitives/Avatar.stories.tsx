import type { Meta, StoryObj } from '@storybook/react';
import { Avatar } from './Avatar';

const meta: Meta<typeof Avatar> = { title: 'Primitives/Avatar', component: Avatar };
export default meta;
type Story = StoryObj<typeof Avatar>;

export const WithLetter: Story = { args: { name: 'Niels Jacobs' } };
export const Small: Story = { args: { name: 'NJ', size: 'sm' } };
export const Large: Story = { args: { name: 'NJ', size: 'lg' } };
export const WithPhoto: Story = { args: { name: 'Niels', uri: '/icon-192.png', size: 'xl', ring: true, accessibilityLabel: 'Je profielfoto' } };
export const BrokenPhoto: Story = { args: { name: 'Niels', uri: '/bestaat-niet.png' } };
