import { expect, it } from 'vitest';
import { useProfileCardStore } from '../../src/state/useProfileCardStore';

it('Story_027, AC4: Profiel krijgt de gevraagde kaart één keer, en de laatste vraag telt', () => {
  const { request, take } = useProfileCardStore.getState();
  expect(take()).toBeUndefined();
  request('photo');
  request('username');
  expect(take()).toBe('username');
  expect(take()).toBeUndefined();
});
