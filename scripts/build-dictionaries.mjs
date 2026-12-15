import { mkdirSync, writeFileSync } from 'node:fs';
import { createRequire } from 'node:module';
import { dirname, resolve } from 'node:path';
import { fileURLToPath } from 'node:url';

const require = createRequire(import.meta.url);
const ptPkg = require('@andsfonseca/palavras-pt-br');
const wordleWordlist = require('wordle-wordlist');

const __dirname = dirname(fileURLToPath(import.meta.url));
const outDir = resolve(__dirname, '../src/data');

function normalizeWord(word) {
  return word
    .normalize('NFD')
    .replace(/[\u0300-\u036f]/g, '')
    .toLowerCase();
}

function isValidPtWord(word) {
  if (typeof word !== 'string') return false;
  const trimmed = word.trim().toLowerCase();
  if (!/^[a-záéíóúâêôãõàç]{5}$/.test(trimmed)) return false;
  const norm = normalizeWord(trimmed);
  return /^[a-z]{5}$/.test(norm);
}

function isValidEnWord(word) {
  if (typeof word !== 'string') return false;
  const trimmed = word.trim().toLowerCase();
  return /^[a-z]{5}$/.test(trimmed);
}

function hasAccent(word) {
  return normalizeWord(word) !== word;
}

const CURATED_PT_CORE = [
  'amigo', 'amor', 'antes', 'areia', 'árvore', 'avião', 'balão', 'banco', 'barco', 'bicho',
  'bloco', 'bolsa', 'bomba', 'borda', 'botão', 'braço', 'bravo', 'brisa', 'caixa', 'calma',
  'campo', 'canto', 'carro', 'carta', 'casal', 'causa', 'cesta', 'chave', 'cheio', 'chuva',
  'cinco', 'claro', 'cobra', 'cofre', 'coisa', 'corpo', 'corte', 'costa', 'couro', 'cravo',
  'crime', 'dança', 'dardo', 'dente', 'dieta', 'disco', 'doido', 'drama', 'duplo', 'época',
  'fácil', 'faixa', 'falso', 'farol', 'fatos', 'fauna', 'favel', 'febre', 'feira', 'fenda',
  'ferro', 'festa', 'fibra', 'ficha', 'filme', 'final', 'firma', 'firme', 'flora', 'fluxo',
  'folha', 'fonte', 'força', 'forma', 'forno', 'forte', 'fórum', 'fosse', 'fração', 'frase',
  'freio', 'frente', 'frito', 'frota', 'fruta', 'fuga', 'fumo', 'fundo', 'furto', 'fúria',
  'fusão', 'fútil', 'ganho', 'garfo', 'garra', 'gasto', 'gelo', 'gêmeo', 'gênio', 'gente',
  'geral', 'gesto', 'globo', 'golpe', 'gosto', 'grade', 'grama', 'grato', 'grave', 'greve',
  'grife', 'grilo', 'gripe', 'grito', 'grupo', 'guia', 'haste', 'herói', 'homem', 'honra',
  'horas', 'hotel', 'humor', 'idade', 'ideal', 'ídolo', 'igual', 'ilha', 'imã', 'ímpar',
  'índice', 'índio', 'irado', 'irmão', 'itens', 'janta', 'jaula', 'jeito', 'jogar', 'jogos',
  'jovem', 'juízo', 'junto', 'justo', 'lábio', 'lagoa', 'laico', 'lance', 'lápis', 'largo',
  'laser', 'latim', 'laudo', 'lazer', 'legal', 'leite', 'leito', 'lenda', 'lente', 'lento',
  'leque', 'letra', 'levar', 'lição', 'líder', 'limão', 'limpo', 'lindo', 'linha', 'lista',
  'livro', 'local', 'lógica', 'longe', 'longo', 'lotus', 'louco', 'louro', 'lousa', 'lucro',
  'lugar', 'lutar', 'luvas', 'luxo', 'macio', 'magia', 'magro', 'maior', 'malha', 'mamãe',
  'manco', 'manga', 'manha', 'manhã', 'manso', 'manto', 'marca', 'marco', 'massa', 'matar',
  'médio', 'medo', 'meia', 'meigo', 'melão', 'melhor', 'menor', 'menos', 'mente', 'mesmo',
  'metal', 'metro', 'mídia', 'milho', 'mimar', 'minha', 'miolo', 'mirar', 'misto', 'moeda',
  'moita', 'molde', 'molho', 'monte', 'moral', 'morar', 'morno', 'morro', 'morte', 'mosca',
  'motor', 'móvel', 'muito', 'mundo', 'mural', 'museu', 'mútuo', 'nadar', 'nariz', 'nasal',
  'natal', 'navio', 'névoa', 'nicho', 'nível', 'nobre', 'noite', 'noiva', 'noivo', 'nomes',
  'norma', 'norte', 'nosso', 'notas', 'notar', 'novela', 'nuvem', 'óbito', 'obras', 'óbvio',
  'oeste', 'olhar', 'olhos', 'ombro', 'ondas', 'ontem', 'opção', 'ópera', 'opinar', 'ordem',
  'órgão', 'ótimo', 'ouro', 'ousar', 'outro', 'ouvir', 'óvulo', 'óxido', 'padre', 'pagar',
  'palco', 'palha', 'palma', 'pampa', 'panda', 'papai', 'papel', 'parar', 'pardo', 'pareo',
  'parte', 'parto', 'passa', 'passo', 'pasta', 'pasto', 'patas', 'pátio', 'pausa', 'pauta',
  'pavor', 'peças', 'pedir', 'pedra', 'pegar', 'peito', 'peixe', 'pelos', 'penal', 'penca',
  'pente', 'perda', 'perna', 'perto', 'pesar', 'pesca', 'peste', 'piada', 'piano', 'picar',
  'pilar', 'pilha', 'pingo', 'pinho', 'pinto', 'piora', 'pique', 'pires', 'pisar', 'pista',
  'pizza', 'placa', 'plano', 'plena', 'pleno', 'pluma', 'pobre', 'poção', 'poder', 'podre',
  'poema', 'poeta', 'polar', 'polca', 'polir', 'polpa', 'polvo', 'pomar', 'pomba', 'pombo',
  'ponta', 'ponte', 'ponto', 'porão', 'porco', 'porta', 'porte', 'porto', 'posse', 'posto',
  'potro', 'pouco', 'poupa', 'pouso', 'praça', 'prado', 'praga', 'praia', 'prata', 'prato',
  'praxe', 'prazo', 'prece', 'preço', 'prega', 'prego', 'presa', 'preso', 'preto', 'prever',
  'prima', 'primo', 'prior', 'prosa', 'prova', 'prumo', 'pudim', 'pular', 'pulga', 'pulso',
  'punho', 'puxar', 'quase', 'queda', 'queijo', 'quente', 'quero', 'quina', 'quios', 'quota',
  'raiva', 'ralar', 'ramos', 'rampa', 'rango', 'rapaz', 'raro', 'rasgo', 'raspa', 'rasto',
  'razão', 'recuo', 'redes', 'régua', 'reino', 'relva', 'remar', 'renda', 'resto', 'retas',
  'reter', 'retro', 'reúso', 'rever', 'revés', 'rezar', 'riacho', 'ricas', 'rifar', 'rigor',
  'rimar', 'rindo', 'risco', 'ritmo', 'rival', 'rocha', 'rodar', 'rodeo', 'rogar', 'roleta',
  'rolha', 'rombo', 'ronco', 'ronda', 'rosto', 'rotas', 'roubo', 'rouco', 'roupa', 'ruído',
  'ruína', 'rumor', 'rural', 'russo', 'sabão', 'saber', 'sabiá', 'sábio', 'sabor', 'sacar',
  'saco', 'sacro', 'sadio', 'safra', 'sagaz', 'saída', 'sair', 'salão', 'saldo', 'salmo',
  'salto', 'salva', 'salve', 'salvo', 'samba', 'sanar', 'santa', 'santo', 'sapos', 'saque',
  'sarau', 'sarda', 'saúde', 'seara', 'secar', 'sede', 'seduz', 'segar', 'segue', 'seita',
  'seiva', 'seixo', 'selar', 'selim', 'selva', 'sêmen', 'senão', 'senda', 'senho', 'senso',
  'sente', 'serão', 'séria', 'série', 'sério', 'serra', 'servo', 'sesta', 'setor', 'sexto',
  'sigla', 'signo', 'silva', 'sinal', 'sinos', 'sinto', 'sítio', 'sobra', 'sobre', 'socar',
  'sócio', 'sódio', 'sofás', 'sogra', 'sogro', 'solar', 'solda', 'soldo', 'solta', 'solto',
  'somar', 'somos', 'sonar', 'sonda', 'sonho', 'sopro', 'sorgo', 'sorri', 'sorte', 'sósia',
  'sótão', 'suave', 'subir', 'súbita', 'suco', 'sudão', 'sueco', 'sugar', 'suíte', 'sujar',
  'sulco', 'sumir', 'sunga', 'super', 'supor', 'surdo', 'surfe', 'surra', 'surto', 'susto',
  'sutil', 'tábua', 'taças', 'tacho', 'talar', 'talco', 'talha', 'talho', 'tampa', 'tango',
  'tanto', 'tapar', 'tarde', 'tarja', 'tarso', 'tátil', 'tatu', 'táxis', 'tecer', 'tecla',
  'tédio', 'teima', 'telha', 'telão', 'temer', 'temor', 'tempo', 'tenaz', 'tenda', 'tênis',
  'tenor', 'tenso', 'tento', 'tênue', 'terça', 'terço', 'termo', 'terno', 'terra', 'terso',
  'tesão', 'teste', 'texto', 'tiara', 'tigre', 'tinta', 'tinto', 'tipos', 'tique', 'tirar',
  'título', 'toada', 'tocar', 'tocha', 'tolda', 'toldo', 'tomar', 'tombo', 'tonto', 'topar',
  'toque', 'torar', 'tordo', 'torna', 'torno', 'torpe', 'torre', 'torta', 'torto', 'tosco',
  'tosse', 'total', 'totem', 'touca', 'touro', 'traça', 'traço', 'trago', 'trair', 'traje',
  'trama', 'trapo', 'trato', 'trava', 'trave', 'treco', 'trema', 'tremo', 'treno', 'trenó',
  'treta', 'treva', 'trevo', 'treze', 'tribo', 'trigo', 'trilha', 'trino', 'tripa', 'troca',
  'troco', 'troia', 'trono', 'tropa', 'trote', 'trova', 'truco', 'trufa', 'truta', 'tubos',
  'tufão', 'tumba', 'tumor', 'túnel', 'turba', 'turco', 'turma', 'turno', 'turvo', 'tutor',
  'ufano', 'uivar', 'úlcer', 'últim', 'ungir', 'unhar', 'unhão', 'união', 'única', 'único',
  'unido', 'untar', 'urdir', 'urgir', 'urina', 'urnas', 'urubu', 'usado', 'usina', 'usual',
  'usura', 'úteis', 'útero', 'vácuo', 'vagar', 'vagem', 'vagão', 'vague', 'vaiar', 'valer',
  'valha', 'valor', 'valsa', 'vamos', 'vapor', 'varal', 'varão', 'varar', 'várias', 'vário',
  'variz', 'vasco', 'vasos', 'vasto', 'vazar', 'vazio', 'veado', 'vedar', 'veias', 'velar',
  'velha', 'velho', 'veloz', 'vemos', 'venal', 'venda', 'vender', 'venta', 'vento', 'verão',
  'verba', 'verbo', 'verde', 'verga', 'verme', 'verso', 'verve', 'vesgo', 'vespa', 'veste',
  'vetar', 'vetor', 'vezes', 'viagem', 'viana', 'viajar', 'víbora', 'vício', 'vidas', 'vídeo',
  'vidro', 'viela', 'viera', 'vigas', 'vigia', 'vigor', 'vilão', 'vilas', 'vimos', 'vinco',
  'vinda', 'vindo', 'vinga', 'vinha', 'vinho', 'vinil', 'vinte', 'viola', 'virar', 'virgem',
  'viril', 'vírus', 'visão', 'visar', 'visgo', 'visor', 'vista', 'visto', 'vital', 'viúva',
  'viúvo', 'vivaz', 'viver', 'vivos', 'vizir', 'voado', 'voar', 'vocal', 'vocês', 'vodca',
  'vogal', 'volta', 'volto', 'voraz', 'vosso', 'votar', 'votos', 'vovó', 'vovô', 'vozes',
  'vulgo', 'vulto', 'xampu', 'xarope', 'xeque', 'xerox', 'xícara', 'xingar', 'zanga', 'zarpa',
  'zebra', 'zelar', 'zenir', 'zerar', 'zinco', 'zomb', 'zonzo', 'zumbi', 'zurro',
];

function buildPortugueseLists() {
  const answerMap = new Map();
  const realPtWords = new Set();
  for (const word of ptPkg.BRISPELL ?? []) {
    if (isValidPtWord(word)) realPtWords.add(word.trim().toLowerCase());
  }
  for (const word of ptPkg.PYTHONPROBR ?? []) {
    if (isValidPtWord(word)) realPtWords.add(word.trim().toLowerCase());
  }

  const registerAnswer = (rawWord) => {
    if (!isValidPtWord(rawWord)) return;
    const display = rawWord.trim().toLowerCase();
    const norm = normalizeWord(display);
    const existing = answerMap.get(norm);
    if (!existing || (!hasAccent(existing) && hasAccent(display))) {
      answerMap.set(norm, display);
    }
  };

  for (const word of ptPkg.UNVERSEDV2 ?? []) {
    registerAnswer(word);
  }
  for (const word of CURATED_PT_CORE) {
    const clean = word.trim().toLowerCase();
    if (realPtWords.has(clean)) {
      registerAnswer(clean);
    }
  }

  // Build allowed dictionary as superset of answers + BRISPELL + PYTHONPROBR
  const allowedMap = new Map(answerMap);
  for (const display of realPtWords) {
    const norm = normalizeWord(display);
    // Keep answers' canonical display intact if already present
    if (answerMap.has(norm)) continue;
    const existing = allowedMap.get(norm);
    if (!existing || (!hasAccent(existing) && hasAccent(display))) {
      allowedMap.set(norm, display);
    }
  }

  const answers = Array.from(answerMap.values()).sort((a, b) => a.localeCompare(b, 'pt-BR'));
  const allowed = Array.from(allowedMap.values()).sort((a, b) => a.localeCompare(b, 'pt-BR'));
  return { answers, allowed };
}

function buildEnglishLists() {
  const answerSet = new Set();
  for (const word of wordleWordlist.cache?.answers ?? []) {
    if (isValidEnWord(word)) {
      answerSet.add(word.trim().toLowerCase());
    }
  }

  const allowedSet = new Set(answerSet);
  for (const word of wordleWordlist.cache?.guesses ?? []) {
    if (isValidEnWord(word)) {
      allowedSet.add(word.trim().toLowerCase());
    }
  }

  const answers = Array.from(answerSet).sort();
  const allowed = Array.from(allowedSet).sort();
  return { answers, allowed };
}

mkdirSync(outDir, { recursive: true });

const pt = buildPortugueseLists();
const en = buildEnglishLists();

writeFileSync(resolve(outDir, 'pt-answers.json'), JSON.stringify(pt.answers));
writeFileSync(resolve(outDir, 'pt-allowed.json'), JSON.stringify(pt.allowed));
writeFileSync(resolve(outDir, 'en-answers.json'), JSON.stringify(en.answers));
writeFileSync(resolve(outDir, 'en-allowed.json'), JSON.stringify(en.allowed));

console.log(`PT answers: ${pt.answers.length}, PT allowed: ${pt.allowed.length}`);
console.log(`EN answers: ${en.answers.length}, EN allowed: ${en.allowed.length}`);
console.log(
  'PT accented sample:',
  pt.answers.filter((w) => hasAccent(w)).slice(0, 15).join(', ')
);
