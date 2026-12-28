import { formatNumber } from '../i18n';

/** Schrijft een score, met één cijfer na de komma of het punt als dat nodig is (Story_015, AC5). */
export function formatScore(score: number): string {
  return formatNumber(Number.isInteger(score) ? score : score.toFixed(1));
}
