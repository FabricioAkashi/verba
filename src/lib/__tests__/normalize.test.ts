import { describe, expect, it } from 'vitest';
import { normalizeKeyInput, normalizeWord } from '../normalize';

describe('normalizeWord', () => {
  it('strips Portuguese diacritics and lowercases', () => {
    expect(normalizeWord('AVIÃO')).toBe('aviao');
    expect(normalizeWord('Sabiá')).toBe('sabia');
    expect(normalizeWord('Lição')).toBe('licao');
    expect(normalizeWord('TÊNIS')).toBe('tenis');
    expect(normalizeWord('Às')).toBe('as');
  });

  it('removes non-alphabetic characters', () => {
    expect(normalizeWord('a-b1c!')).toBe('abc');
  });
});

describe('normalizeKeyInput', () => {
  it('accepts single ASCII and accented letters', () => {
    expect(normalizeKeyInput('A')).toBe('a');
    expect(normalizeKeyInput('ç')).toBe('c');
    expect(normalizeKeyInput('Á')).toBe('a');
    expect(normalizeKeyInput('õ')).toBe('o');
  });

  it('rejects non-letter or multi-character keys', () => {
    expect(normalizeKeyInput('Enter')).toBeNull();
    expect(normalizeKeyInput('Backspace')).toBeNull();
    expect(normalizeKeyInput('5')).toBeNull();
    expect(normalizeKeyInput('')).toBeNull();
  });
});
