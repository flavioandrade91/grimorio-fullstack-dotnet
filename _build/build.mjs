// Monta o livro: capitulos/*.md -> HTML único -> PDF (Chrome headless, paginação nativa).
// Tudo que é específico do livro (título, partes, apêndices, cores, rótulos) vem de ../livro.config.json.
//
// Uso (dentro de <livro>/_build, com Node 18+; o Chrome precisa estar instalado):
//   node build.mjs                 # HTML + PDF completos
//   node build.mjs --html-only     # só o HTML (rápido, para conferir)
//   node build.mjs --only=2,3      # só alguns capítulos (0 = prólogo)
//
// O sumário tem números de página: o PDF é gerado, as páginas dos títulos são localizadas
// no texto do próprio PDF e o HTML é regerado com os números reais (até estabilizar).
//
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath, pathToFileURL } from 'node:url';
import MarkdownIt from 'markdown-it';
import hljs from 'highlight.js';
import puppeteer from 'puppeteer-core';
import pdfParse from 'pdf-parse/lib/pdf-parse.js';

const aqui = path.dirname(fileURLToPath(import.meta.url));
const raiz = path.resolve(aqui, '..');
const pastaCaps = process.env.CAPS_DIR || path.join(raiz, 'capitulos');

// ---------------------------------------------------------------- configuração do livro
const cfg = JSON.parse(fs.readFileSync(path.join(raiz, 'livro.config.json'), 'utf8'));
const ROT = {
  capitulo: 'Capítulo', parte: 'Parte', prologo: 'Prólogo', apendice: 'Apêndice', sumario: 'Sumário',
  gabarito_secao: 'Gabarito', gabarito_titulo: 'Gabarito das Missões',
  gabarito_sub: 'Confira só depois de tentar.',
  autor: 'Autor', ano: 'Ano', fontes: 'Fontes', agradecimentos: 'Agradecimentos', nota_ia: 'Uso de inteligência artificial', ...(cfg.rotulos || {}),
};
// Créditos: "autor" (string ou lista) aparece na capa; "creditos" gera a página de ficha técnica após a capa.
const AUTORES = [].concat(cfg.autor || []).filter(Boolean);
const CRED = cfg.creditos || {};
const PARTES = cfg.partes || [];
const APENDICES = cfg.apendices || [];
const slug = (s) => s.toLowerCase().normalize('NFD').replace(/[\u0300-\u036f]/g, '').replace(/[^a-z0-9]+/g, '-').replace(/^-|-$/g, '');
const BASE = cfg.arquivo_saida || slug(cfg.titulo || 'livro');
const SAIDA_HTML = path.join(raiz, `${BASE}.html`);
const SAIDA_PDF = path.join(raiz, `${BASE}.pdf`);
const CABECALHO = cfg.cabecalho_corrente || cfg.titulo || '';
const TOTAL = cfg.total_capitulos || PARTES.reduce((a, p) => a + p.caps.length, 0);

// Navegador usado para gerar o PDF (cfg.navegador tem prioridade). Edge headless costuma travar; prefira o Chrome.
const NAVEGADORES = [
  cfg.navegador,
  'C:/Program Files (x86)/Google/Chrome/Application/chrome.exe',
  'C:/Program Files/Google/Chrome/Application/chrome.exe',
  '/Applications/Google Chrome.app/Contents/MacOS/Google Chrome',
  '/usr/bin/google-chrome',
  '/usr/bin/chromium',
  'C:/Program Files (x86)/Microsoft/Edge/Application/msedge.exe',
  'C:/Program Files/Microsoft/Edge/Application/msedge.exe',
].filter(Boolean);
const NAVEGADOR = NAVEGADORES.find((p) => fs.existsSync(p));

const args = process.argv.slice(2);
const soHtml = args.includes('--html-only');
const onlyArg = args.find((a) => a.startsWith('--only='));
const only = onlyArg ? onlyArg.slice(7).split(',').map(Number) : null;

// Blocos especiais (callouts). O livro pode redefinir ícone/rótulo/cores ou criar tipos novos em cfg.callouts.
const CALLOUTS = {
  CONTO: { icone: '📜', rotulo: 'Conto', cor: '#a9770a', fundo: '#f8eed2' },
  DICA: { icone: '🧙', rotulo: 'Dica do Mestre', cor: '#2a7a66', fundo: '#e6f3ee' },
  CUIDADO: { icone: '⚠️', rotulo: 'Cuidado', cor: '#b3402a', fundo: '#fbebe7' },
  ROSETA: { icone: '🪨', rotulo: 'Pedra de Roseta', cor: '#2f5d8c', fundo: '#e7eff8' },
  MISSAO: { icone: '🧪', rotulo: 'Missão Prática', cor: '#5b3a8c', fundo: '#f1ebf8' },
  LOOT: { icone: '🎒', rotulo: 'Loot', cor: '#b8860b', fundo: '#fff5d1' },
};
for (const [k, v] of Object.entries(cfg.callouts || {})) CALLOUTS[k.toUpperCase()] = { ...(CALLOUTS[k.toUpperCase()] || { cor: '#5b3a8c', fundo: '#f1ebf8' }), ...v };

// ---------------------------------------------------------------- helpers
const esc = (s) => s.replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;');
const decodificar = (s) => s.replace(/&lt;/g, '<').replace(/&gt;/g, '>').replace(/&quot;/g, '"').replace(/&#39;/g, "'").replace(/&amp;/g, '&');
const textoPuro = (s) => decodificar(s.replace(/<[^>]+>/g, ''));
// normaliza para comparar texto do PDF: minúsculas, sem acento e sem espaço/pontuação (mantém "." dos números)
const norm = (s) => s.toLowerCase().normalize('NFD').replace(/[\u0300-\u036f]/g, '').replace(/[^a-z0-9.]+/g, '');

function parseFront(src) {
  const m = src.match(/^---\r?\n([\s\S]*?)\r?\n---\r?\n?/);
  const meta = {};
  if (m) {
    for (const linha of m[1].split(/\r?\n/)) {
      const k = linha.match(/^(\w+):\s*(.*)$/);
      if (k) meta[k[1]] = k[2].replace(/^["']|["']$/g, '').trim();
    }
    src = src.slice(m[0].length);
  }
  return { meta, body: src };
}

let md; // definido abaixo

function preprocessCallouts(src, arquivo) {
  const linhas = src.split(/\r?\n/);
  const out = [];
  let i = 0;
  let emCerca = false;
  while (i < linhas.length) {
    const linha = linhas[i];
    if (/^\s*```/.test(linha)) { emCerca = !emCerca; out.push(linha); i++; continue; }
    const m = !emCerca && linha.match(/^>\s*\[!(\w+)\]\s*(.*)$/);
    if (m) {
      const tipo = m[1].toUpperCase();
      if (!CALLOUTS[tipo]) {
        console.warn(`  ! ${arquivo}: marcador desconhecido [!${m[1]}] (linha ${i + 1})`);
      } else {
        const { icone, rotulo } = CALLOUTS[tipo];
        const titulo = m[2].trim();
        const corpo = [];
        i++;
        while (i < linhas.length && /^>/.test(linhas[i])) {
          corpo.push(linhas[i].replace(/^>\s?/, ''));
          i++;
        }
        out.push(
          `<div class="callout callout-${tipo.toLowerCase()}">`,
          `<div class="callout-title"><span class="callout-ico">${icone}</span>` +
            `<span class="callout-label">${rotulo}</span>` +
            (titulo ? `<span class="callout-name">${md.renderInline(titulo)}</span>` : '') +
            `</div>`,
          '',
          ...corpo,
          '',
          '</div>',
          ''
        );
        continue;
      }
    }
    out.push(linha);
    i++;
  }
  return out.join('\n');
}

md = new MarkdownIt({
  html: true,
  typographer: false,
  highlight(code, lang) {
    const mapa = { html: 'xml', ts: 'typescript', js: 'javascript', cs: 'csharp', sh: 'bash', ps: 'powershell', ps1: 'powershell', yml: 'yaml', py: 'python', text: 'plaintext', txt: 'plaintext' };
    const l = mapa[lang] || lang;
    let interno;
    if (l && l !== 'plaintext' && hljs.getLanguage(l)) {
      try { interno = hljs.highlight(code, { language: l, ignoreIllegals: true }).value; } catch { interno = esc(code); }
    } else {
      interno = esc(code);
    }
    const rotulo = lang && lang !== 'text' ? lang : '';
    return `<pre class="code" data-lang="${esc(rotulo)}"><code class="hljs">${interno.replace(/\n$/, '')}</code></pre>`;
  },
});

// Numera os H2 (N.k), cria âncoras e coleta a lista de seções para o sumário.
md.core.ruler.push('numerar_h2', (state) => {
  const env = state.env;
  const toks = state.tokens;
  for (let i = 0; i < toks.length; i++) {
    const t = toks[i];
    if (t.type === 'heading_open' && t.tag === 'h2' && env.cap != null) {
      env.h2 = (env.h2 || 0) + 1;
      const id = `cap-${env.cap}-${env.h2}`;
      t.attrSet('id', id);
      const inline = toks[i + 1];
      env.secoes = env.secoes || [];
      env.secoes.push({ id, num: `${env.cap}.${env.h2}`, texto: inline.content });
      const num = new state.Token('html_inline', '', 0);
      num.content = `<span class="h-num">${env.cap}.${env.h2}</span>`;
      inline.children.unshift(num);
    }
  }
});

const renderMarkdown = (src, env, arquivo) => md.render(preprocessCallouts(src, arquivo), env);

// ---------------------------------------------------------------- leitura
function lerArquivo(nome) {
  const { meta, body } = parseFront(fs.readFileSync(path.join(pastaCaps, nome), 'utf8'));
  return { nome, meta, body };
}

const reGabarito = new RegExp(`^## ${ROT.gabarito_secao}\\s*$`, 'm');
function dividirGabarito(body) {
  const m = body.match(reGabarito);
  if (!m) return { texto: body, gabarito: '' };
  return { texto: body.slice(0, m.index), gabarito: body.slice(m.index + m[0].length) };
}

if (!fs.existsSync(pastaCaps)) { console.error(`Pasta de capítulos não encontrada: ${pastaCaps}`); process.exit(1); }
const arquivos = fs.readdirSync(pastaCaps).filter((f) => f.endsWith('.md')).sort();
const capitulos = new Map();
let prologo = null;
for (const f of arquivos) {
  const d = lerArquivo(f);
  if (/^00-/.test(f)) { prologo = d; continue; }
  if (/^apendice-/.test(f)) continue;
  const n = Number(d.meta.numero);
  if (!n) { console.warn(`  ! ${f}: sem "numero" no front matter, ignorado`); continue; }
  capitulos.set(n, d);
}
const faltando = [];
for (let n = 1; n <= TOTAL; n++) if (!capitulos.has(n)) faltando.push(n);
if (faltando.length) console.warn(`  ! capítulos ainda ausentes: ${faltando.join(', ')}`);

// ---------------------------------------------------------------- montagem do corpo (independe das páginas)
const sumario = []; // { tipo, id, chave, texto, sub?, secoes? }
const paginasNomeadas = []; // { nome, titulo } -> cabeçalho corrente por @page nomeada
let corpo = '';
const gabaritos = [];

function cabecalhoSecao(kicker, titulo, subtitulo) {
  return `<header class="cap-header">
<div class="cap-kicker">${esc(kicker)}</div>
<h1 class="cap-title">${esc(titulo || '')}</h1>
${subtitulo ? `<div class="cap-sub">${esc(subtitulo)}</div>` : ''}
</header>`;
}

function secaoCapitulo(n, d) {
  const env = { cap: n, h2: 0, secoes: [] };
  const { texto, gabarito } = dividirGabarito(d.body);
  const html = renderMarkdown(texto, env, d.nome);
  if (gabarito.trim()) gabaritos.push({ n, titulo: d.meta.titulo, md: gabarito, arquivo: d.nome });
  sumario.push({ tipo: 'cap', id: `cap-${n}`, chave: `${ROT.capitulo}${n}${d.meta.titulo}`, texto: `${ROT.capitulo} ${n} — ${d.meta.titulo}`, secoes: env.secoes });
  paginasNomeadas.push({ nome: `cap-${n}`, titulo: d.meta.titulo });
  return `<section class="capitulo" id="cap-${n}" style="page: cap-${n}">
${cabecalhoSecao(`${ROT.capitulo} ${n}`, d.meta.titulo, d.meta.subtitulo)}
${html}
</section>
`;
}

if (prologo && (!only || only.includes(0))) {
  const html = renderMarkdown(prologo.body, { cap: null }, prologo.nome);
  sumario.push({ tipo: 'apendice', id: 'prologo', chave: `${ROT.prologo}${prologo.meta.titulo}`, texto: `${ROT.prologo} — ${prologo.meta.titulo}` });
  paginasNomeadas.push({ nome: 'prologo', titulo: `${ROT.prologo} — ${prologo.meta.titulo}` });
  corpo += `<section class="capitulo" id="prologo" style="page: prologo">
${cabecalhoSecao(ROT.prologo, prologo.meta.titulo, prologo.meta.subtitulo)}
${html}
</section>
`;
}

PARTES.forEach((p, idx) => {
  const presentes = p.caps.filter((n) => capitulos.has(n) && (!only || only.includes(n)));
  if (!presentes.length) return;
  const pid = `parte-${idx + 1}`;
  sumario.push({ tipo: 'parte', id: pid, chave: `${ROT.parte}${p.numero}${p.titulo}`, texto: `${ROT.parte} ${p.numero} — ${p.titulo}`, sub: [p.sub, p.nivel].filter(Boolean).join(' · ') });
  corpo += `<section class="parte" id="${pid}" style="page: parte">
<div class="parte-orn">✦ ✦ ✦</div>
<div class="parte-num">${esc(ROT.parte)} ${esc(p.numero)}</div>
<h1 class="parte-title">${esc(p.titulo)}</h1>
${p.sub ? `<div class="parte-sub">${esc(p.sub)}</div>` : ''}
${p.nivel ? `<div class="parte-nivel">${esc(p.nivel)}</div>` : ''}
${p.desc ? `<p class="parte-desc">${esc(p.desc)}</p>` : ''}
</section>
`;
  for (const n of presentes) corpo += secaoCapitulo(n, capitulos.get(n));
});

// capítulos que não pertencem a nenhuma parte (livro sem partes, ou números fora da lista)
const emPartes = new Set(PARTES.flatMap((p) => p.caps));
for (const n of [...capitulos.keys()].sort((a, b) => a - b)) {
  if (emPartes.has(n) || (only && !only.includes(n))) continue;
  corpo += secaoCapitulo(n, capitulos.get(n));
}

for (const ap of APENDICES) {
  if (only) continue;
  if (!fs.existsSync(path.join(pastaCaps, ap.arquivo))) { console.warn(`  ! apêndice ${ap.id} ainda não existe (${ap.arquivo})`); continue; }
  const d = lerArquivo(ap.arquivo);
  const html = renderMarkdown(d.body, { cap: null }, d.nome);
  const id = `apendice-${ap.id.toLowerCase()}`;
  sumario.push({ tipo: 'apendice', id, chave: `${ROT.apendice}${ap.id}${d.meta.titulo}`, texto: `${ROT.apendice} ${ap.id} — ${d.meta.titulo}` });
  paginasNomeadas.push({ nome: id, titulo: `${ROT.apendice} ${ap.id} — ${d.meta.titulo}` });
  corpo += `<section class="apendice" id="${id}" style="page: ${id}">
${cabecalhoSecao(`${ROT.apendice} ${ap.id}`, d.meta.titulo, d.meta.subtitulo)}
${html}
</section>
`;
}

if (gabaritos.length && cfg.gabarito_em_apendice !== false) {
  gabaritos.sort((a, b) => a.n - b.n);
  const idG = 'apendice-gabarito';
  const letra = cfg.letra_apendice_gabarito || 'D';
  sumario.push({ tipo: 'apendice', id: idG, chave: `${ROT.apendice}${letra}${ROT.gabarito_titulo}`, texto: `${ROT.apendice} ${letra} — ${ROT.gabarito_titulo}` });
  paginasNomeadas.push({ nome: idG, titulo: `${ROT.apendice} ${letra} — ${ROT.gabarito_titulo}` });
  let g = `<section class="apendice" id="${idG}" style="page: ${idG}">
${cabecalhoSecao(`${ROT.apendice} ${letra}`, ROT.gabarito_titulo, ROT.gabarito_sub)}
`;
  for (const gb of gabaritos) {
    g += `<div class="gab-cap">\n<h2 id="gab-${gb.n}">${ROT.capitulo} ${gb.n} — ${esc(gb.titulo || '')}</h2>\n${renderMarkdown(gb.md, { cap: null }, gb.arquivo)}\n</div>\n`;
  }
  g += '</section>\n';
  corpo += g;
}

// ---------------------------------------------------------------- sumário, capa e HTML final
function htmlSumario(paginas) {
  const pg = (id) => `<span class="ld"></span><span class="pg">${paginas?.get(id) ?? '000'}</span>`;
  let h = `<nav class="toc" style="page: toc"><h1>${esc(ROT.sumario)}</h1><ul>`;
  for (const it of sumario) {
    if (it.tipo === 'parte') {
      h += `<li class="t-parte"><a href="#${it.id}"><span class="t-txt">${esc(it.texto)}${it.sub ? `<small>${esc(it.sub)}</small>` : ''}</span>${pg(it.id)}</a></li>`;
    } else if (it.tipo === 'cap') {
      h += `<li class="t-cap"><a href="#${it.id}"><span class="t-txt">${esc(it.texto)}</span>${pg(it.id)}</a></li>`;
      if (cfg.sumario_com_secoes !== false) {
        for (const s of it.secoes || []) {
          h += `<li class="t-sec"><a href="#${s.id}"><span class="t-txt">${s.num}&nbsp; ${md.renderInline(s.texto)}</span>${pg(s.id)}</a></li>`;
        }
      }
    } else {
      h += `<li class="t-apendice"><a href="#${it.id}"><span class="t-txt">${esc(it.texto)}</span>${pg(it.id)}</a></li>`;
    }
  }
  return h + '</ul></nav>\n';
}

const emblema = cfg.emblema === undefined ? { texto: '99', legenda: 'NÍVEL' } : cfg.emblema;
const SVG_EMBLEMA = emblema
  ? `<svg class="capa-escudo" viewBox="0 0 100 110" xmlns="http://www.w3.org/2000/svg" aria-hidden="true">
  <defs><linearGradient id="g" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#f3d98a"/><stop offset="1" stop-color="#b8860b"/></linearGradient></defs>
  <path d="M50 4 L92 20 V55 C92 82 72 98 50 106 C28 98 8 82 8 55 V20 Z" fill="#1a1738" stroke="url(#g)" stroke-width="3"/>
  <path d="M50 14 L82 26 V54 C82 75 66 88 50 95 C34 88 18 75 18 54 V26 Z" fill="none" stroke="#b8a8e8" stroke-width="1" opacity=".6"/>
  <text x="50" y="62" text-anchor="middle" font-family="Palatino Linotype, Georgia, serif" font-weight="700" font-size="34" fill="url(#g)">${esc(String(emblema.texto))}</text>
  <text x="50" y="80" text-anchor="middle" font-family="Segoe UI, sans-serif" font-size="8" letter-spacing="2" fill="#b8a8e8">${esc(emblema.legenda || '')}</text>
</svg>`
  : '';

const CAPA = `<section class="capa" style="page: capa">
<div class="capa-orn">✦ ✦ ✦</div>
${SVG_EMBLEMA}
<h1>${esc(cfg.titulo_capa || cfg.titulo || 'Livro').replace(/\n/g, '<br>')}</h1>
${cfg.subtitulo ? `<div class="capa-sub">${esc(cfg.subtitulo)}</div>` : ''}
${cfg.trilha ? `<div class="capa-trilha">${esc(cfg.trilha)}</div>` : ''}
${AUTORES.length ? `<div class="capa-autor">${esc(ROT.autor)}: ${esc(AUTORES.join(' · '))}</div>` : ''}
${cfg.rodape_capa ? `<div class="capa-rodape">${esc(cfg.rodape_capa)}</div>` : ''}
</section>
`;

// Página de créditos (ficha técnica), logo após a capa. Só existe se houver autor ou algum campo de "creditos".
function htmlCreditos() {
  const fontes = [].concat(CRED.fontes || []).filter(Boolean);
  const extras = [].concat(CRED.extras || []).filter((e) => e && e.rotulo && e.texto);
  const ano = CRED.ano || String(new Date().getFullYear());
  const direitos = CRED.direitos === true ? `© ${ano} ${AUTORES.join(', ')}. Todos os direitos reservados.` : CRED.direitos || '';
  const notaIa = [].concat(CRED.nota_ia || []).filter(Boolean); // texto ou lista de parágrafos
  const temConteudo = AUTORES.length || fontes.length || extras.length || direitos || notaIa.length || CRED.agradecimentos;
  if (CRED.pagina === false || !temConteudo) return '';
  const linhas = [];
  if (AUTORES.length) linhas.push([ROT.autor, AUTORES.join(' · ')]);
  for (const e of extras) linhas.push([e.rotulo, e.texto]);
  linhas.push([ROT.ano, ano]);
  return `<section class="creditos" style="page: creditos">
<div class="cred-orn">✦</div>
<div class="cred-titulo">${esc(cfg.titulo || 'Livro')}</div>
${cfg.subtitulo ? `<div class="cred-sub">${esc(cfg.subtitulo)}</div>` : ''}
<dl class="cred-lista">${linhas.map(([r, t]) => `<dt>${esc(r)}</dt><dd>${esc(t)}</dd>`).join('')}</dl>
${direitos ? `<p class="cred-direitos">${esc(direitos)}</p>` : ''}
${notaIa.length ? `<div class="cred-bloco cred-ia"><div class="cred-rotulo">${esc(ROT.nota_ia)}</div>${notaIa.map((t) => `<p>${esc(t)}</p>`).join('')}</div>` : ''}
${fontes.length ? `<div class="cred-bloco"><div class="cred-rotulo">${esc(ROT.fontes)}</div><ul>${fontes.map((f) => `<li>${esc(f)}</li>`).join('')}</ul></div>` : ''}
${CRED.agradecimentos ? `<div class="cred-bloco"><div class="cred-rotulo">${esc(ROT.agradecimentos)}</div><p>${esc(CRED.agradecimentos)}</p></div>` : ''}
</section>
`;
}
const CREDITOS = htmlCreditos();

// CSS gerado: tema (variáveis), cabeçalho corrente, tipos de bloco e uma @page nomeada por capítulo.
const tema = cfg.tema || {};
const mapaVars = { pergaminho: '--pergaminho', tinta: '--tinta', roxo: '--roxo', roxo_claro: '--roxo-claro', ouro: '--ouro', ouro_claro: '--ouro-claro', linha: '--linha' };
const varsTema = Object.entries(mapaVars).filter(([k]) => tema[k]).map(([k, v]) => `${v}: ${tema[k]};`).join(' ');
const capaFundo = tema.capa_fundo || ['#34306b', '#1a1738', '#0f0d24'];
const cssGerado = [
  varsTema ? `:root { ${varsTema} }` : '',
  `@page { @top-left { content: ${JSON.stringify(CABECALHO)}; } }`,
  `.capa { background: radial-gradient(circle at 50% 28%, ${capaFundo[0]} 0%, ${capaFundo[1]} 55%, ${capaFundo[2]} 100%); }`,
  `.parte { background: radial-gradient(circle at 50% 32%, ${capaFundo[0]} 0%, ${capaFundo[1]} 55%, ${capaFundo[2]} 100%); }`,
  ...Object.entries(CALLOUTS).map(([k, v]) => `.callout-${k.toLowerCase()} { --cor: ${v.cor}; --fundo: ${v.fundo}; }`),
  `@page toc { @top-right { content: ${JSON.stringify(ROT.sumario)}; } }`,
  ...paginasNomeadas.map((p) => `@page ${p.nome} { @top-right { content: ${JSON.stringify(p.titulo)}; } }`),
].filter(Boolean).join('\n');

const css = fs.readFileSync(path.join(aqui, 'style.css'), 'utf8');

function montarHtml(paginas) {
  return `<!DOCTYPE html>
<html lang="${cfg.idioma || 'pt-BR'}">
<head>
<meta charset="UTF-8">
<meta name="viewport" content="width=device-width, initial-scale=1.0">
<title>${esc(cfg.titulo || 'Livro')}</title>
<style>
${css}
${cssGerado}
</style>
</head>
<body>
${CAPA}
${CREDITOS}
${htmlSumario(paginas)}
${corpo}
</body>
</html>
`;
}

function escreverHtml(paginas) {
  const html = montarHtml(paginas);
  fs.writeFileSync(SAIDA_HTML, html, 'utf8');
  return html;
}

const htmlInicial = escreverHtml(null);
console.log(`HTML: ${SAIDA_HTML} (${(htmlInicial.length / 1024).toFixed(0)} KB, ${capitulos.size} capítulos, ${gabaritos.length} gabaritos)`);
if (soHtml) process.exit(0);
if (!NAVEGADOR) { console.error('Nenhum Chrome/Chromium encontrado. Instale o Chrome ou informe "navegador" em livro.config.json.'); process.exit(1); }

// ---------------------------------------------------------------- PDF (duas passadas para o sumário)
async function gerarPdf(browser) {
  const page = await browser.newPage();
  page.on('pageerror', (e) => console.warn('  [página] erro:', e.message));
  await page.emulateMediaType('print');
  await page.goto(pathToFileURL(SAIDA_HTML).href, { waitUntil: 'load', timeout: 0 });
  await page.evaluate(() => document.fonts.ready);
  await page.pdf({ path: SAIDA_PDF, preferCSSPageSize: true, printBackground: true, timeout: 0, outline: true, tagged: true });
  await page.close();
}

async function textoDasPaginas() {
  const paginas = [];
  await pdfParse(fs.readFileSync(SAIDA_PDF), {
    pagerender: async (p) => {
      const t = await p.getTextContent();
      paginas[p.pageIndex] = norm(t.items.map((i) => i.str).join(' '));
      return '';
    },
  });
  return paginas;
}

function localizarPaginas(textos) {
  // as páginas do sumário trazem o rótulo "Sumário" no cabeçalho
  // (a capa e a página de créditos vêm antes; procure o 1º cabeçalho "Sumário" e avance até o último)
  const rotSumario = norm(ROT.sumario);
  let inicio = 1;
  while (inicio < textos.length && !textos[inicio].slice(0, 160).includes(rotSumario)) inicio++;
  if (inicio >= textos.length) inicio = 1;
  while (inicio < textos.length && textos[inicio].slice(0, 160).includes(rotSumario)) inicio++;
  const mapa = new Map();
  let cursor = inicio;
  const naoAchou = [];
  const buscar = (id, chave) => {
    const k = norm(chave);
    for (let i = cursor; i < textos.length; i++) {
      if (textos[i].includes(k)) { mapa.set(id, i + 1); cursor = i; return; }
    }
    naoAchou.push(id);
  };
  for (const it of sumario) {
    buscar(it.id, it.chave);
    if (it.tipo === 'cap' && cfg.sumario_com_secoes !== false) for (const s of it.secoes || []) buscar(s.id, `${s.num} ${textoPuro(md.renderInline(s.texto))}`);
  }
  return { mapa, naoAchou };
}

console.log(`Gerando PDF com ${path.basename(NAVEGADOR)} (paginação nativa)...`);
const browser = await puppeteer.launch({ executablePath: NAVEGADOR, headless: true, args: ['--disable-gpu'] });
try {
  let anterior = '';
  let resultado;
  for (let passada = 1; passada <= 4; passada++) {
    await gerarPdf(browser);
    const textos = await textoDasPaginas();
    resultado = localizarPaginas(textos);
    const assinatura = JSON.stringify([...resultado.mapa]);
    console.log(`  passada ${passada}: ${textos.length} páginas, ${resultado.mapa.size} títulos localizados` + (resultado.naoAchou.length ? `, ${resultado.naoAchou.length} não localizados` : ''));
    if (assinatura === anterior) break;
    anterior = assinatura;
    escreverHtml(resultado.mapa);
  }
  if (resultado.naoAchou.length) console.warn('  ! sem número de página no sumário:', resultado.naoAchou.slice(0, 12).join(', '));
  console.log(`PDF: ${SAIDA_PDF} (${(fs.statSync(SAIDA_PDF).size / 1048576).toFixed(1)} MB)`);
} finally {
  await browser.close();
}
