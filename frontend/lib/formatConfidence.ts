/**
 * Formats a confidence value (0–1 float) as a percentage string
 * with one decimal place.
 *
 * Example: formatConfidence(0.923) → "92.3% confidence"
 */
export function formatConfidence(c: number): string {
  return `${(c * 100).toFixed(1)}% confidence`;
}
