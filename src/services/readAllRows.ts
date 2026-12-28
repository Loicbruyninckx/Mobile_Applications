import { readString, type Row } from './rowParsers';

/** Supabase geeft nooit meer rijen per aanvraag, ook niet zonder `limit`. */
export const MAX_ROWS = 1000;

/**
 * Leest alle rijen van een vraag, ook als het er meer dan 1000 zijn (Story_021, BR-75 en Story_022, AC6).
 * Elke volgende aanvraag begint na het laatste id. Zo verschuift er niets als er intussen een rij bijkomt of verdwijnt.
 *
 * @param readPage Geeft hoogstens `MAX_ROWS` rijen met een `id`, gesorteerd op `id`, die na `afterId` komen.
 */
export async function readAllRows(readPage: (afterId?: string) => Promise<Row[]>): Promise<Row[]> {
  const rows: Row[] = [];
  let page = await readPage();
  rows.push(...page);
  while (page.length >= MAX_ROWS) {
    page = await readPage(readString(page[page.length - 1], 'id'));
    rows.push(...page);
  }
  return rows;
}
