import enAllowedRaw from '../data/en-allowed.json';
import enAnswersRaw from '../data/en-answers.json';
import ptAllowedRaw from '../data/pt-allowed.json';
import ptAnswersRaw from '../data/pt-answers.json';
import type { Language } from '../types/game';
import { normalizeWord } from './normalize';

export interface WordEntry {
  display: string;
  normalized: string;
}

interface LanguageDictionary {
  answers: WordEntry[];
  allowedMap: Map<string, string>;
}

function buildDictionary(answersRaw: string[], allowedRaw: string[]): LanguageDictionary {
  const answers: WordEntry[] = [];
  const allowedMap = new Map<string, string>();

  for (const word of allowedRaw) {
    const normalized = normalizeWord(word);
    if (normalized.length === 5 && !allowedMap.has(normalized)) {
      allowedMap.set(normalized, word);
    }
  }

  for (const word of answersRaw) {
    const normalized = normalizeWord(word);
    if (normalized.length === 5) {
      answers.push({ display: word, normalized });
      if (!allowedMap.has(normalized)) {
        allowedMap.set(normalized, word);
      }
    }
  }

  return { answers, allowedMap };
}

const DICTIONARIES: Record<Language, LanguageDictionary> = {
  pt: buildDictionary(ptAnswersRaw as string[], ptAllowedRaw as string[]),
  en: buildDictionary(enAnswersRaw as string[], enAllowedRaw as string[]),
};

export function isValidGuess(lang: Language, guessNormalized: string): boolean {
  return DICTIONARIES[lang].allowedMap.has(guessNormalized);
}

export function resolveDisplayWord(
  lang: Language,
  normalizedGuess: string,
  targetNormalized: string,
  targetDisplay: string
): string {
  if (normalizedGuess === targetNormalized) {
    return targetDisplay;
  }
  return DICTIONARIES[lang].allowedMap.get(normalizedGuess) ?? normalizedGuess;
}

export interface PickedAnswer {
  display: string;
  normalized: string;
  poolReset: boolean;
}

export function pickNextAnswer(
  lang: Language,
  usedNormalized: string[],
  excludeNormalized?: string
): PickedAnswer {
  const { answers } = DICTIONARIES[lang];
  const usedSet = new Set(usedNormalized);

  const unseen = answers.filter(
    (entry) => !usedSet.has(entry.normalized) && entry.normalized !== excludeNormalized
  );

  if (unseen.length > 0) {
    const chosen = unseen[Math.floor(Math.random() * unseen.length)];
    return { ...chosen, poolReset: false };
  }

  // All answers were seen in this run: reshuffle pool while avoiding immediate repeat
  const fallbackPool = answers.filter((entry) => entry.normalized !== excludeNormalized);
  const pool = fallbackPool.length > 0 ? fallbackPool : answers;
  const chosen = pool[Math.floor(Math.random() * pool.length)];
  return { ...chosen, poolReset: true };
}

export function getDictionaryData(lang: Language): LanguageDictionary {
  return DICTIONARIES[lang];
}
