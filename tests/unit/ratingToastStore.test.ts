import { afterEach, describe, expect, it } from 'vitest';
import { useRatingToastStore, type RatingToast } from '../../src/state/useRatingToastStore';

const SAVED: RatingToast = { userId: 'ik', message: { key: 'add.saved' }, emoji: '🍺', variant: 'success' };
const NOT_SHARED: RatingToast = { userId: 'ik', message: { key: 'errors.shareFailed' }, variant: 'error' };
const store = () => useRatingToastStore.getState();

afterEach(() => useRatingToastStore.setState({ toast: undefined }));

describe('De melding na het posten (Story_019)', () => {
  it('AC5: begint leeg, bewaart de laatste melding en wist ze', () => {
    expect(store().toast).toBeUndefined();
    store().show(SAVED);
    expect(store().toast).toBe(SAVED);
    store().clear(SAVED);
    expect(store().toast).toBeUndefined();
  });

  it('een late opruiming wist een nieuwere melding niet', () => {
    store().show(SAVED);
    store().show(NOT_SHARED);
    store().clear(SAVED);
    expect(store().toast).toBe(NOT_SHARED);
  });
});
