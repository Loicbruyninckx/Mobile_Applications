import { translate, type Message, type TextValues, type TranslationKey } from './index';

/**
 * Een fout met een tekst voor de gebruiker (Story_015, BR-56).
 * `text` bewaart de sleutel, zodat een melding die al op het scherm staat mee van taal wisselt.
 * `message` is de tekst in de taal van het moment waarop de fout ontstond.
 */
export class AppError extends Error {
  readonly text: Message;

  constructor(key: TranslationKey, values?: TextValues) {
    super(translate(key, values));
    this.name = 'AppError';
    this.text = { key, values };
  }
}

/**
 * Kiest de melding bij een fout (Story_015, BR-56).
 * Een andere fout, zoals een onverwachte Engelse fout van een pakket, krijgt de algemene tekst van het scherm.
 */
export function toMessage(error: unknown, fallback: TranslationKey): Message {
  return error instanceof AppError ? error.text : { key: fallback };
}
