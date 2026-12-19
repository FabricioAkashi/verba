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
  modeLabel: string;
  modeClassic: string;
  modeTimed: string;
  modeCrossword: string;
  modeWordSearch: string;
  stageLabel: string;
  solvedLabel: string;
  failedLabel: string;
  readyHint: string;
  clockAria: string;
  boardLabel: (num: number) => string;
  switchBoardHint: string;
  stageClearTitle: (stage: number) => string;
  nextStageButton: string;
  nextStagePreview: (stage: number, count: number, bonusSeconds: number) => string;
  timeoutTitle: string;
  allFailedTitle: string;
  missedWordsLabel: string;
  wordsSolvedLabel: string;
  wordsFailedLabel: string;
  stageReachedLabel: string;
  timeRemainingLabel: string;
  viewResultsButton: string;
  reviewModalTitle: string;
  reviewStageHeading: (stage: number) => string;
  reviewStatusWon: string;
  reviewStatusFailed: string;
  reviewStatusTimeout: string;
  bestWordsStat: string;
  bestStageStat: string;
  totalTimedWordsStat: string;
  timedRunsStat: string;
  timedStatsEmpty: string;
  helpTimedTitle: string;
  helpTimedRules: string[];
  crosswordProgressLabel: string;
  crosswordAcross: string;
  crosswordDown: string;
  crosswordAttemptsTitle: (num: number, dir: string, used: number) => string;
  crosswordHoverHint: string;
  crosswordNoAttempts: string;
  crosswordLockedLetter: (letter: string, position: number) => string;
  crosswordWinTitle: string;
  crosswordNextButton: string;
  crosswordLossTitle: string;
  crosswordPuzzlesStat: string;
  crosswordWordsStat: string;
  crosswordStatsEmpty: string;
  helpCrosswordTitle: string;
  helpCrosswordRules: string[];
  wordSearchFoundLabel: string;
  wordSearchTimeLabel: string;
  wordSearchHint: string;
  wordSearchWinTitle: string;
  wordSearchNextButton: string;
  wordSearchPuzzlesStat: string;
  wordSearchWordsStat: string;
  wordSearchBestTimeStat: string;
  wordSearchStatsEmpty: string;
  helpWordSearchTitle: string;
  helpWordSearchRules: string[];
  difficultyLabel: string;
  difficultyTierName: (wordCount: number) => string;
  decreaseDifficultyAria: string;
  increaseDifficultyAria: string;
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
    modeLabel: 'Modo de jogo',
    modeClassic: 'Infinito',
    modeTimed: 'Tempo',
    modeCrossword: 'Cruzadas',
    modeWordSearch: 'Caça',
    stageLabel: 'FASE',
    solvedLabel: 'ACERTADAS',
    failedLabel: 'ERRADAS',
    readyHint: 'Digite para iniciar',
    clockAria: 'Tempo restante',
    boardLabel: (num) => `Palavra ${num}`,
    switchBoardHint: 'Tab ou 1-6 troca o foco',
    stageClearTitle: (stage) => `Fase ${stage} concluída!`,
    nextStageButton: 'Próxima Fase',
    nextStagePreview: (stage, count, bonusSeconds) =>
      stage >= 6
        ? `Fase ${stage}: ${count} palavras simultâneas (+${bonusSeconds}s/acerto)`
        : `Fase ${stage}: ${count} ${count === 1 ? 'palavra simultânea' : 'palavras simultâneas'}`,
    timeoutTitle: 'Tempo esgotado',
    allFailedTitle: 'Tentativas esgotadas',
    missedWordsLabel: 'Palavras não resolvidas',
    wordsSolvedLabel: 'Acertadas',
    wordsFailedLabel: 'Erradas',
    stageReachedLabel: 'Fase alcançada',
    timeRemainingLabel: 'Tempo restante',
    viewResultsButton: 'Ver resultados',
    reviewModalTitle: 'Resultados da run',
    reviewStageHeading: (stage) => `Fase ${stage}`,
    reviewStatusWon: 'Acertada',
    reviewStatusFailed: 'Errada',
    reviewStatusTimeout: 'Tempo',
    bestWordsStat: 'Recorde de palavras',
    bestStageStat: 'Maior fase',
    totalTimedWordsStat: 'Total de acertos',
    timedRunsStat: 'Runs jogadas',
    timedStatsEmpty: 'Jogue uma run no Modo Tempo para registrar seus recordes.',
    helpTimedTitle: 'Modo Tempo',
    helpTimedRules: [
      'Comece com 120s no relógio (inicia no primeiro toque/tecla). Cada acerto soma +45s nas fases 1-5; a partir da Fase 6, o bônus sobe para +55s (+5s a cada nova fase).',
      'As fases escalam de 1 até 6 palavras simultâneas (Fase 1 = 1 ... Fase 6+ = 6), cada uma com 6 tentativas independentes.',
      'Se errar as 6 tentativas de um tabuleiro, ele revela a palavra com penalidade de -20s e você segue nos demais.',
      'Ao concluir uma fase, o relógio pausa para você respirar antes da próxima. A run termina se o tempo zerar ou se todos os tabuleiros travarem.',
      'No computador, clique ou use Tab / 1-6 para alternar entre os tabuleiros.',
    ],
    crosswordProgressLabel: 'PALAVRAS',
    crosswordAcross: 'Horizontal',
    crosswordDown: 'Vertical',
    crosswordAttemptsTitle: (num, dir, used) => `Tentativas de #${num} (${dir}) · ${used}/6`,
    crosswordHoverHint: 'Passe o mouse ou toque em uma palavra para ver suas tentativas',
    crosswordNoAttempts: 'Nenhuma tentativa enviada para esta palavra ainda.',
    crosswordLockedLetter: (letter, position) =>
      `A ${position}ª letra deve ser ${letter.toUpperCase()}`,
    crosswordWinTitle: 'Cruzado concluído!',
    crosswordNextButton: 'Próximo cruzado',
    crosswordLossTitle: 'Fim da run',
    crosswordPuzzlesStat: 'Cruzados resolvidos',
    crosswordWordsStat: 'Palavras acertadas',
    crosswordStatsEmpty: 'Resolva seu primeiro cruzado para registrar estatísticas.',
    helpCrosswordTitle: 'Palavras Cruzadas',
    helpCrosswordRules: [
      'Não há dicas de texto: cada palavra de 5 letras tem suas próprias 6 tentativas no estilo Termo.',
      'Passe o mouse (ou toque no celular) em qualquer palavra da grade para inspecionar o histórico colorido de tentativas dela.',
      'Letras verdes já acertadas ficam travadas naquela posição nas próximas tentativas (inclusive nos cruzamentos com palavras vizinhas).',
      'Acerte todas as palavras do tabuleiro para somar +1 no streak e avançar. Errar as 6 tentativas de uma palavra encerra a run.',
    ],
    wordSearchFoundLabel: 'ENCONTRADAS',
    wordSearchTimeLabel: 'TEMPO',
    wordSearchHint: 'Arraste sobre a palavra ou clique letra por letra',
    wordSearchWinTitle: 'Caça-palavras concluído!',
    wordSearchNextButton: 'Próximo caça-palavras',
    wordSearchPuzzlesStat: 'Tabuleiros concluídos',
    wordSearchWordsStat: 'Palavras encontradas',
    wordSearchBestTimeStat: 'Melhor tempo',
    wordSearchStatsEmpty: 'Complete um caça-palavras para registrar seu melhor tempo.',
    helpWordSearchTitle: 'Caça-Palavras',
    helpWordSearchRules: [
      'Encontre todas as palavras de 5 letras escondidas na grade (horizontal, vertical ou diagonal, em qualquer sentido).',
      'Clique e arraste da primeira à última letra para selecionar automaticamente, ou clique letra por letra (ou início e fim).',
      'Use o seletor de dificuldade para ajustar gradualmente de 6 a 16 palavras. Completar todas soma +1 no streak e registra seu tempo.',
    ],
    difficultyLabel: 'DIFICULDADE',
    difficultyTierName: (count) =>
      count <= 7 ? 'Fácil' : count <= 10 ? 'Médio' : count <= 13 ? 'Difícil' : 'Mestre',
    decreaseDifficultyAria: 'Diminuir número de palavras',
    increaseDifficultyAria: 'Aumentar número de palavras',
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
    modeLabel: 'Game mode',
    modeClassic: 'Endless',
    modeTimed: 'Timed',
    modeCrossword: 'Crossword',
    modeWordSearch: 'Search',
    stageLabel: 'STAGE',
    solvedLabel: 'SOLVED',
    failedLabel: 'MISSED',
    readyHint: 'Type to start',
    clockAria: 'Time remaining',
    boardLabel: (num) => `Word ${num}`,
    switchBoardHint: 'Tab or 1-6 switches focus',
    stageClearTitle: (stage) => `Stage ${stage} cleared!`,
    nextStageButton: 'Next Stage',
    nextStagePreview: (stage, count, bonusSeconds) =>
      stage >= 6
        ? `Stage ${stage}: ${count} simultaneous words (+${bonusSeconds}s/word)`
        : `Stage ${stage}: ${count} ${count === 1 ? 'simultaneous word' : 'simultaneous words'}`,
    timeoutTitle: 'Time is up',
    allFailedTitle: 'Out of guesses',
    missedWordsLabel: 'Unsolved words',
    wordsSolvedLabel: 'Solved',
    wordsFailedLabel: 'Missed',
    stageReachedLabel: 'Stage reached',
    timeRemainingLabel: 'Time left',
    viewResultsButton: 'View results',
    reviewModalTitle: 'Run results',
    reviewStageHeading: (stage) => `Stage ${stage}`,
    reviewStatusWon: 'Solved',
    reviewStatusFailed: 'Missed',
    reviewStatusTimeout: 'Time up',
    bestWordsStat: 'Best words',
    bestStageStat: 'Highest stage',
    totalTimedWordsStat: 'Total solved',
    timedRunsStat: 'Runs played',
    timedStatsEmpty: 'Complete a Timed run to record your best scores.',
    helpTimedTitle: 'Timed Mode',
    helpTimedRules: [
      'Start with 120s on the clock (starts on your first letter or click). Solved words add +45s on Stages 1-5; starting at Stage 6, the bonus increases to +55s (+5s each stage after).',
      'Stages escalate from 1 up to 6 simultaneous words (Stage 1 = 1 ... Stage 6+ = 6), each with 6 separate guesses.',
      'Running out of guesses on one board locks it, reveals the word, and subtracts 20s while you continue on the remaining boards.',
      'The clock pauses between stages so you can catch your breath. The run ends only when time hits zero or every board in the stage fails.',
      'On desktop, click a board or press Tab / 1-6 to switch focus.',
    ],
    crosswordProgressLabel: 'WORDS',
    crosswordAcross: 'Across',
    crosswordDown: 'Down',
    crosswordAttemptsTitle: (num, dir, used) => `Attempts for #${num} (${dir}) · ${used}/6`,
    crosswordHoverHint: 'Hover or tap a word to inspect its guess history',
    crosswordNoAttempts: 'No guesses submitted for this word yet.',
    crosswordLockedLetter: (letter, position) =>
      `Letter ${position} must be ${letter.toUpperCase()}`,
    crosswordWinTitle: 'Crossword solved!',
    crosswordNextButton: 'Next crossword',
    crosswordLossTitle: 'Run ended',
    crosswordPuzzlesStat: 'Puzzles solved',
    crosswordWordsStat: 'Words solved',
    crosswordStatsEmpty: 'Solve your first crossword to record stats.',
    helpCrosswordTitle: 'Crossword Mode',
    helpCrosswordRules: [
      'No text clues: each 5-letter word has its own 6 Wordle-style attempts.',
      'Hover over (or tap on mobile) any word in the grid to inspect its colored attempt history.',
      'Green letters you already found stay locked in that position on subsequent attempts (including across intersecting words).',
      'Solve all words in the grid to add +1 to your streak. Running out of guesses on any word ends the run.',
    ],
    wordSearchFoundLabel: 'FOUND',
    wordSearchTimeLabel: 'TIME',
    wordSearchHint: 'Drag across a word or click letter by letter',
    wordSearchWinTitle: 'Word Search cleared!',
    wordSearchNextButton: 'Next puzzle',
    wordSearchPuzzlesStat: 'Puzzles cleared',
    wordSearchWordsStat: 'Words found',
    wordSearchBestTimeStat: 'Best time',
    wordSearchStatsEmpty: 'Complete a Word Search puzzle to record your best time.',
    helpWordSearchTitle: 'Word Search',
    helpWordSearchRules: [
      'Find all hidden 5-letter words in the grid (horizontal, vertical, or diagonal, forward or backward).',
      'Click and drag across a word to select it automatically, or click letter by letter (or start and end).',
      'Use the difficulty selector to gradually adjust from 6 to 16 words. Clearing all words adds +1 to your streak and records your time.',
    ],
    difficultyLabel: 'DIFFICULTY',
    difficultyTierName: (count) =>
      count <= 7 ? 'Easy' : count <= 10 ? 'Medium' : count <= 13 ? 'Hard' : 'Expert',
    decreaseDifficultyAria: 'Decrease word count',
    increaseDifficultyAria: 'Increase word count',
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
