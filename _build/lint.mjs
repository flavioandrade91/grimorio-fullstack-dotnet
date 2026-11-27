// Confere cada capítulo contra a Bíblia do livro: estrutura, blocos, código, nomes.
// As regras vêm de ../livro.config.json, chave "lint" (todas opcionais):
//   missoes (3)                 nº exato de [!MISSAO] por capítulo
//   dicas_min (2)               mínimo de [!DICA]
//   colunas_max (80)            largura máxima de linha dentro de blocos de código
//   palavras_min (2200)         capítulo curto demais
//   palavras_max (6500)         capítulo longo demais
//   caps_com_roseta ([])        capítulos que exigem [!ROSETA]
//   caps_excecao ([])           capítulos que não seguem o formato de 3 missões (ex.: projeto final)
//   proibidos ([])              regexes (texto) que não podem aparecer (typos recorrentes, nomes fora do canônico)
//   exigir_conquistar (true)    exige a seção "O que você vai conquistar" (texto em lint.titulo_conquistar)
// Uso: node lint.mjs
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const aqui = path.dirname(fileURLToPath(import.meta.url));
const raiz = path.resolve(aqui, '..');
const cfg = JSON.parse(fs.readFileSync(path.join(raiz, 'livro.config.json'), 'utf8'));
const L = {
  missoes: 3, dicas_min: 2, colunas_max: 80, palavras_min: 2200, palavras_max: 6500,
  caps_com_roseta: [], caps_excecao: [], proibidos: [], exigir_conquistar: true,
  titulo_conquistar: 'O que você vai conquistar', ...(cfg.lint || {}),
};
const rotGab = (cfg.rotulos && cfg.rotulos.gabarito_secao) || 'Gabarito';
const refGab = (cfg.rotulos && cfg.rotulos.gabarito_ref) || 'Gabarito no Apêndice';
const tiposValidos = new Set(['CONTO', 'DICA', 'CUIDADO', 'ROSETA', 'MISSAO', 'LOOT', ...Object.keys(cfg.callouts || {}).map((k) => k.toUpperCase())]);

const pasta = process.env.CAPS_DIR || path.join(raiz, 'capitulos');
const arquivos = fs.readdirSync(pasta).filter((f) => /^\d\d-.*\.md$/.test(f) && !f.startsWith('00-')).sort();

let totalProblemas = 0;
const resumo = [];
const reGab = new RegExp(`^## ${rotGab}\\s*$`);

for (const f of arquivos) {
  const src = fs.readFileSync(path.join(pasta, f), 'utf8');
  const linhas = src.split(/\r?\n/);
  const probs = [];
  const aviso = (msg) => probs.push(msg);

  const fm = src.match(/^---\r?\n([\s\S]*?)\r?\n---/);
  const num = fm && Number((fm[1].match(/numero:\s*(\d+)/) || [])[1]);
  if (!fm || !num) aviso('front matter ausente/sem "numero"');
  if (fm && !/titulo:\s*\S/.test(fm[1])) aviso('front matter sem "titulo"');
  if (fm && !/subtitulo:\s*\S/.test(fm[1])) aviso('front matter sem "subtitulo"');
  const prefixo = Number(f.slice(0, 2));
  if (num && prefixo !== num) aviso(`numero (${num}) difere do prefixo do arquivo (${prefixo})`);
  const excecao = num && L.caps_excecao.includes(num);

  const idxGab = linhas.findIndex((l) => reGab.test(l));
  if (idxGab < 0) aviso(`sem "## ${rotGab}"`);
  const corpo = idxGab >= 0 ? linhas.slice(0, idxGab) : linhas;
  const gab = idxGab >= 0 ? linhas.slice(idxGab) : [];
  const h2s = linhas.map((l, i) => [l, i]).filter(([l]) => /^## /.test(l));
  if (h2s.length && !reGab.test(h2s[h2s.length - 1][0])) aviso(`"## ${rotGab}" não é a última seção ## do arquivo`);

  const contar = (tag) => corpo.filter((l) => new RegExp(`^>\\s*\\[!${tag}\\]`).test(l)).length;
  const nMissao = contar('MISSAO');
  const nDica = contar('DICA');
  const nLoot = contar('LOOT');
  const nConto = contar('CONTO');
  const nRoseta = contar('ROSETA');
  if (nMissao !== L.missoes) aviso(`${nMissao} missões (esperado ${L.missoes})`);
  if (nDica < L.dicas_min) aviso(`${nDica} dicas (mínimo ${L.dicas_min})`);
  if (nLoot !== 1) aviso(`${nLoot} blocos LOOT (esperado 1)`);
  if (nConto !== 1) aviso(`${nConto} blocos CONTO (esperado 1)`);
  if (num && L.caps_com_roseta.includes(num) && nRoseta < 1) aviso('sem [!ROSETA] (obrigatório neste capítulo)');
  for (const m of new Set([...src.matchAll(/^>\s*\[!(\w+)\]/gm)].map((x) => x[1]))) if (!tiposValidos.has(m.toUpperCase())) aviso(`marcador inválido [!${m}]`);
  if (L.exigir_conquistar && !corpo.some((l) => l.trim() === `## ${L.titulo_conquistar}`)) aviso(`sem "## ${L.titulo_conquistar}"`);
  const primeiroBloco = corpo.slice(fm ? fm[0].split('\n').length : 0).find((l) => l.trim());
  if (primeiroBloco && !/^>\s*\[!CONTO\]/.test(primeiroBloco)) aviso('o capítulo não abre com [!CONTO]');

  const missoesTxt = corpo.filter((l) => /^>\s*\[!MISSAO\]/.test(l)).join('\n');
  if (num && !excecao) {
    for (let k = 1; k <= L.missoes; k++) {
      if (!new RegExp(`${num}\\.${k}\\b`).test(missoesTxt)) aviso(`missão ${num}.${k} não encontrada nos títulos`);
      if (!gab.some((l) => new RegExp(`^### .*${num}\\.${k}\\b`).test(l))) aviso(`gabarito da missão ${num}.${k} ausente`);
    }
    const refs = (src.match(new RegExp(refGab, 'g')) || []).length;
    if (refs < L.missoes) aviso(`só ${refs} referência(s) a "${refGab}"`);
    const letraGab = cfg.letra_apendice_gabarito || 'D';
    const letras = [...src.matchAll(new RegExp(`${refGab}\\s+([A-Z])\\b`, 'g'))].map((m) => m[1]);
    if (letras.some((l) => l !== letraGab)) aviso(`"${refGab} X" com letra diferente de "${letraGab}" (letra_apendice_gabarito no config)`);
  } else if (num && gab.filter((l) => /^### /.test(l)).length < 1) {
    aviso('capítulo de exceção: gabarito sem subseções');
  }

  let emCerca = false;
  let linhasLongas = 0;
  let maxLen = 0;
  let semLinguagem = 0;
  const htmlCru = [];
  const emojiTitulo = [];
  linhas.forEach((l, i) => {
    const t = l.replace(/^>\s?/, '');
    if (/^```/.test(t)) {
      if (!emCerca && t.trim() === '```') semLinguagem++;
      emCerca = !emCerca;
      return;
    }
    if (emCerca) {
      const len = [...t].length;
      if (len > L.colunas_max) linhasLongas++;
      if (len > maxLen) maxLen = len;
      return;
    }
    if (/^# /.test(l)) aviso(`H1 indevido na linha ${i + 1}`);
    if (/<\/?(div|span|table|br|img|p|a|b|i|center|font|details|summary)\b/i.test(t.replace(/`[^`]*`/g, ''))) htmlCru.push(i + 1);
    if (/^#{2,3} .*[\u{1F300}-\u{1FAFF}\u{2600}-\u{27BF}]/u.test(l) && !l.includes(L.titulo_conquistar)) emojiTitulo.push(i + 1);
  });
  if (emCerca) aviso('cerca de código ``` não fechada');
  if (semLinguagem) aviso(`${semLinguagem} bloco(s) de código sem linguagem`);
  if (linhasLongas) aviso(`${linhasLongas} linha(s) de código > ${L.colunas_max} colunas (máx. ${maxLen})`);
  if (htmlCru.length) aviso(`possível HTML cru nas linhas ${htmlCru.slice(0, 6).join(', ')}`);
  if (emojiTitulo.length) aviso(`emoji em título ##/### nas linhas ${emojiTitulo.slice(0, 6).join(', ')}`);

  // dentro de cerca de código, linhas que começam com ">" (ex.: marcadores de conflito do git) não são callouts
  const dentroCerca = [];
  let fc = false;
  linhas.forEach((l, i) => {
    if (/^```/.test(l.replace(/^>\s?/, ''))) { dentroCerca[i] = true; fc = !fc; } else dentroCerca[i] = fc;
  });
  for (let i = 1; i < linhas.length - 1; i++) {
    if (/^>/.test(linhas[i - 1]) && linhas[i].trim() !== '' && !/^>/.test(linhas[i]) && !/^```/.test(linhas[i - 1]) && !dentroCerca[i - 1] && !dentroCerca[i]) {
      aviso(`linha ${i + 1} cola em um callout sem linha em branco (vazamento?)`);
      break;
    }
  }

  const todo = linhas.join('\n');
  for (const p of L.proibidos) if (new RegExp(p).test(todo)) aviso(`padrão proibido encontrado: /${p}/`);

  const palavras = corpo.join(' ').split(/\s+/).filter(Boolean).length;
  const palavrasGab = gab.join(' ').split(/\s+/).filter(Boolean).length;
  if (!excecao && palavras < L.palavras_min) aviso(`curto: ${palavras} palavras (mín. ${L.palavras_min})`);
  if (!excecao && palavras > L.palavras_max) aviso(`longo: ${palavras} palavras (máx. ${L.palavras_max})`);

  resumo.push(`${f.padEnd(44)} ${String(palavras).padStart(5)} pal. (+${palavrasGab} gab.)  dicas:${nDica} miss:${nMissao} roseta:${nRoseta}`);
  if (probs.length) {
    totalProblemas += probs.length;
    console.log(`\n✗ ${f}`);
    probs.forEach((p) => console.log(`   - ${p}`));
  }
}

console.log('\n' + resumo.join('\n'));
console.log(`\n${arquivos.length} capítulos conferidos, ${totalProblemas} apontamentos.`);
const total = cfg.total_capitulos || (cfg.partes || []).reduce((a, p) => a + p.caps.length, 0);
const faltam = [];
for (let n = 1; n <= total; n++) if (!arquivos.some((f) => Number(f.slice(0, 2)) === n)) faltam.push(n);
if (faltam.length) console.log(`Ainda não escritos: ${faltam.join(', ')}`);
