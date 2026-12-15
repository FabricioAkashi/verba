/**
 * Strips accents/diacritics and non-alphabetic characters, returning lowercase A-Z.
 */
export function normalizeWord(word: string): string {
  return word
    .normalize('NFD')
    .replace(/[\u0300-\u036f]/g, '')
    .toLowerCase()
    .replace(/[^a-z]/g, '');
}

/**
 * Normalizes a single physical or virtual keyboard key press to a lowercase A-Z letter,
 * or returns null if the key is not a single alphabetic character.
 */
export function normalizeKeyInput(key: string): string | null {
  if (key.length !== 1) return null;
  const normalized = normalizeWord(key);
  return normalized.length === 1 ? normalized : null;
}
