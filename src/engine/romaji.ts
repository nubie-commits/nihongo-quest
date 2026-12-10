/**
 * Normalizes typed romaji before comparing: trims, lower-cases, folds full-width letters
 * (from Japanese keyboards) to ASCII and drops spaces, hyphens and apostrophes.
 */
export function normalizeRomaji(input: string): string {
  return input.normalize('NFKC').trim().toLowerCase().replace(/[\s\-'’]/g, '')
}
