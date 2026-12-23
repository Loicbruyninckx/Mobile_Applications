import { vi } from 'vitest';

/** Elke echte aanvraag laat de test falen: unit tests maken nooit verbinding met Supabase. */
vi.stubGlobal('fetch', () => {
  throw new Error('Een unit test mag geen verbinding maken.');
});
