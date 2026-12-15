import type { Language, LanguageRunState, LanguageStats } from '../types/game';

export interface Messages {
  appName: string;
  languageLabel: string;
  streakLabel: string;
  bestLabel: string;
  helpAria: string;
  statsAria: string;
  settingsAria: string;
  closeAria: string;
  backspaceAria: string;
  enterLabel: string;
  tileAria: (index: number, letter: string) => string;
  notEnoughLetters: string;
  notInWordList: string;
  copiedResult: string;
  copyFailed: string;
  winTitle: string;
  newRecordBadge: string;
  nextWordButton: string;
  enterHint: string;
  lossTitle: string;
  secretWordLabel: string;
  finalStreakLabel: string;
  bestStreakLabel: string;
  newRunButton: string;
  shareButton: string;
  statsModalTitle: string;
  tabPt: string;
  tabEn: string;
  currentStreakStat: string;
  bestStreakStat: string;
  totalSolvedStat: string;
  avgAttemptsStat: string;
  distributionTitle: string;
  distributionEmpty: string;
  helpModalTitle: string;
  helpIntro: string;
  helpInfiniteRule: string;
  helpAccentRule: string;
  helpCursorRule: string;
  helpExamplesTitle: string;
  helpCorrectDesc: string;
  helpPresentDesc: string;
  helpAbsentDesc: string;
  helpExampleWords: {
    correct: { word: string; highlightIndex: number };
    present: { word: string; highlightIndex: number };
    absent: { word: string; highlightIndex: number };
  };
  settingsModalTitle: string;
  themeLabel: string;
  themeDesc: string;
  themeDark: string;
  themeLight: string;
  contrastLabel: string;
  contrastDesc: string;
  resetLabel: string;
  resetDesc: (lang: Language) => string;
  resetButton: string;
  resetConfirmButton: string;
  resetCancelButton: string;
  resetSuccessToast: string;
}

export const MESSAGES: Record<Language, Messages> = {
  pt: {
    appName: 'VERBA',
    languageLabel: 'Idioma do jogo',
    streakLabel: 'STREAK',
    bestLabel: 'RECORDE',
    helpAria: 'Como jogar',
    statsAria: 'Estatísticas',
    settingsAria: 'Configurações',
    closeAria: 'Fechar',
    backspaceAria: 'Apagar letra',
    enterLabel: 'ENTER',
    tileAria: (index, letter) =>
      `Posição ${index + 1} de 5${letter ? `, letra ${letter.toUpperCase()}` : ', vazia'}`,
    notEnoughLetters: 'Preencha as 5 letras',
    notInWordList: 'Palavra não reconhecida',
    copiedResult: 'Resultado copiado',
    copyFailed: 'Não foi possível copiar',
    winTitle: 'Acertou!',
    newRecordBadge: 'Novo recorde',
    nextWordButton: 'Próxima palavra',
    enterHint: 'Enter',
    lossTitle: 'Fim da run',
    secretWordLabel: 'A palavra era',
    finalStreakLabel: 'Streak final',
    bestStreakLabel: 'Melhor streak',
    newRunButton: 'Nova Run',
    shareButton: 'Compartilhar',
    statsModalTitle: 'Estatísticas',
    tabPt: 'Português',
    tabEn: 'Inglês',
    currentStreakStat: 'Streak atual',
    bestStreakStat: 'Recorde',
    totalSolvedStat: 'Acertos totais',
    avgAttemptsStat: 'Média de chutes',
    distributionTitle: 'Distribuição de tentativas',
    distributionEmpty: 'Acerte sua primeira palavra para ver a distribuição.',
    helpModalTitle: 'Como jogar',
    helpIntro: 'Descubra a palavra secreta de 5 letras em até 6 tentativas.',
    helpInfiniteRule:
      'Modo Run Infinita: cada acerto soma +1 ao seu streak e libera a próxima palavra. Se errar as 6 tentativas, a run termina e o streak volta a zero.',
    helpAccentRule:
      'Acentuação automática (PT): digite normalmente de A a Z sem acentos. Ao enviar uma palavra válida, os acentos corretos aparecem na tela.',
    helpCursorRule:
      'Edição livre: clique em qualquer quadrado da linha ativa, use as setas do teclado ou aperte Espaço para avançar uma posição.',
    helpExamplesTitle: 'Exemplos',
    helpCorrectDesc: 'faz parte da palavra e está na posição correta.',
    helpPresentDesc: 'faz parte da palavra, mas em outra posição.',
    helpAbsentDesc: 'não faz parte da palavra.',
    helpExampleWords: {
      correct: { word: 'TERMO', highlightIndex: 0 },
      present: { word: 'LIVRO', highlightIndex: 2 },
      absent: { word: 'NOITE', highlightIndex: 3 },
    },
    settingsModalTitle: 'Configurações',
    themeLabel: 'Aparência',
    themeDesc: 'Alterna entre tema escuro e claro.',
    themeDark: 'Escuro',
    themeLight: 'Claro',
    contrastLabel: 'Modo Daltônico',
    contrastDesc: 'Cores de alto contraste (laranja e azul) no lugar de verde e amarelo.',
    resetLabel: 'Reiniciar progresso',
    resetDesc: (lang) =>
      `Zera streak atual, recorde e estatísticas do modo ${lang === 'pt' ? 'Português' : 'Inglês'}.`,
    resetButton: 'Zerar dados',
    resetConfirmButton: 'Confirmar',
    resetCancelButton: 'Cancelar',
    resetSuccessToast: 'Dados do idioma zerados',
  },
  en: {
    appName: 'VERBA',
    languageLabel: 'Game language',
    streakLabel: 'STREAK',
    bestLabel: 'BEST',
    helpAria: 'How to play',
    statsAria: 'Statistics',
    settingsAria: 'Settings',
    closeAria: 'Close',
    backspaceAria: 'Delete letter',
    enterLabel: 'ENTER',
    tileAria: (index, letter) =>
      `Position ${index + 1} of 5${letter ? `, letter ${letter.toUpperCase()}` : ', empty'}`,
    notEnoughLetters: 'Not enough letters',
    notInWordList: 'Not in word list',
    copiedResult: 'Result copied',
    copyFailed: 'Could not copy result',
    winTitle: 'Solved!',
    newRecordBadge: 'New record',
    nextWordButton: 'Next word',
    enterHint: 'Enter',
    lossTitle: 'Run ended',
    secretWordLabel: 'The word was',
    finalStreakLabel: 'Final streak',
    bestStreakLabel: 'Best streak',
    newRunButton: 'New Run',
    shareButton: 'Share',
    statsModalTitle: 'Statistics',
    tabPt: 'Portuguese',
    tabEn: 'English',
    currentStreakStat: 'Current streak',
    bestStreakStat: 'Best streak',
    totalSolvedStat: 'Words solved',
    avgAttemptsStat: 'Avg guesses',
    distributionTitle: 'Guess distribution',
    distributionEmpty: 'Solve your first word to see your guess distribution.',
    helpModalTitle: 'How to play',
    helpIntro: 'Guess the hidden 5-letter word in up to 6 tries.',
    helpInfiniteRule:
      'Infinite Run mode: each solved word adds +1 to your streak and advances to the next word. Missing all 6 guesses ends the run and resets the streak.',
    helpAccentRule:
      'Português mode supports Termo-style input: type A-Z without accents and valid words reveal their proper accents automatically.',
    helpCursorRule:
      'Free tile editing: click any tile in the active row, use Left/Right arrows, or press Space to advance one slot.',
    helpExamplesTitle: 'Examples',
    helpCorrectDesc: 'is in the word and in the correct spot.',
    helpPresentDesc: 'is in the word, but in another spot.',
    helpAbsentDesc: 'is not in the word.',
    helpExampleWords: {
      correct: { word: 'CRANE', highlightIndex: 0 },
      present: { word: 'LIGHT', highlightIndex: 2 },
      absent: { word: 'STONE', highlightIndex: 3 },
    },
    settingsModalTitle: 'Settings',
    themeLabel: 'Appearance',
    themeDesc: 'Switch between dark and light theme.',
    themeDark: 'Dark',
    themeLight: 'Light',
    contrastLabel: 'Colorblind Mode',
    contrastDesc: 'High-contrast orange and blue tiles instead of green and yellow.',
    resetLabel: 'Reset progress',
    resetDesc: (lang) =>
      `Clears current streak, best record, and stats for ${lang === 'pt' ? 'Portuguese' : 'English'} mode.`,
    resetButton: 'Reset data',
    resetConfirmButton: 'Confirm',
    resetCancelButton: 'Cancel',
    resetSuccessToast: 'Language stats reset',
  },
};

export function formatAverageGuesses(stats: LanguageStats): string {
  if (stats.totalSolved === 0) return '0.0';
  let totalGuesses = 0;
  for (let i = 0; i < stats.guessDistribution.length; i++) {
    totalGuesses += stats.guessDistribution[i] * (i + 1);
  }
  return (totalGuesses / stats.totalSolved).toFixed(1);
}

export function getShareLanguageLabel(lang: Language): string {
  return lang === 'pt' ? 'PT-BR' : 'EN';
}

export function getStreakSummaryLine(
  lang: Language,
  run: LanguageRunState,
  stats: LanguageStats
): string {
  if (lang === 'pt') {
    return `Streak: ${run.currentStreak} | Recorde: ${stats.bestStreak}`;
  }
  return `Streak: ${run.currentStreak} | Best: ${stats.bestStreak}`;
}
