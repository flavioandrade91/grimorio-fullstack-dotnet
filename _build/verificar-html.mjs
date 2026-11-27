// Confere o HTML do livro NA TELA (mídia "screen") em várias larguras de janela.
// Procura rolagem horizontal e lista os elementos que passam da borda direita.
// O PDF não é afetado por isso (ele usa mídia "print"); aqui se confere só o HTML aberto no navegador.
//   node verificar-html.mjs                 # larguras 320, 390, 768, 1280, 1920
//   node verificar-html.mjs 360 1024        # larguras à escolha
//   node verificar-html.mjs --fotos <pasta> # também grava capa e abertura do 1º capítulo (PNG) por largura
import fs from 'node:fs';
import path from 'node:path';
import { pathToFileURL } from 'node:url';
import puppeteer from 'puppeteer-core';
import { HTML, acharNavegador } from './comum.mjs';

const args = process.argv.slice(2);
const iFotos = args.indexOf('--fotos');
const pastaFotos = iFotos >= 0 ? path.resolve(args[iFotos + 1] || 'fotos-html') : null;
const resto = args.filter((a, i) => !(i === iFotos || i === iFotos + 1));
const larguras = (resto.length ? resto : ['320', '390', '768', '1280', '1920']).map(Number).filter(Boolean);
if (pastaFotos) fs.mkdirSync(pastaFotos, { recursive: true });

if (!fs.existsSync(HTML)) { console.error('HTML não encontrado:', HTML, '(rode node build.mjs antes)'); process.exit(1); }

const browser = await puppeteer.launch({ executablePath: acharNavegador(), headless: true, args: ['--disable-gpu'] });
let problemas = 0;
try {
  const page = await browser.newPage();
  await page.emulateMediaType('screen');
  for (const w of larguras) {
    await page.setViewport({ width: w, height: 900 });
    await page.goto(pathToFileURL(HTML).href, { waitUntil: 'load', timeout: 0 });
    const r = await page.evaluate(() => {
      const W = window.innerWidth;
      const achados = new Map();
      for (const el of document.querySelectorAll('body *')) {
        const b = el.getBoundingClientRect();
        if (b.width === 0 || b.right <= W + 1) continue;
        // o que está dentro de uma caixa com rolagem própria (ex.: tabela larga) que cabe na janela não conta
        let preso = false;
        for (let p = el.parentElement; p && p !== document.body; p = p.parentElement) {
          const ox = getComputedStyle(p).overflowX;
          if ((ox === 'auto' || ox === 'scroll' || ox === 'hidden') && p.getBoundingClientRect().right <= W + 1) { preso = true; break; }
        }
        if (preso) continue;
        const secao = el.closest('section, nav');
        const onde = secao ? (secao.id || secao.className) : '?';
        const desc = el.tagName.toLowerCase() + (typeof el.className === 'string' && el.className ? '.' + el.className.trim().split(/\s+/).join('.') : '');
        const chave = `${onde} > ${desc}`;
        const a = achados.get(chave) || { n: 0, dir: 0, amostra: '' };
        a.n++; a.dir = Math.max(a.dir, Math.round(b.right));
        if (!a.amostra) a.amostra = (el.textContent || '').trim().replace(/\s+/g, ' ').slice(0, 50);
        achados.set(chave, a);
      }
      const coluna = (() => { const c = document.querySelector('.capitulo, .apendice'); if (!c) return null; const b = c.getBoundingClientRect(); return { esq: Math.round(b.left), larg: Math.round(b.width) }; })();
      return { sw: document.documentElement.scrollWidth, coluna, itens: [...achados].sort((a, b) => b[1].dir - a[1].dir).slice(0, 12) };
    });
    const ok = r.sw <= w;
    if (!ok) problemas++;
    console.log(`${String(w).padStart(5)} px  ${ok ? 'OK ' : 'ESTOURA'}  scrollWidth=${r.sw}  coluna do capítulo: ${r.coluna ? `${r.coluna.larg}px a partir de ${r.coluna.esq}px` : '—'}`);
    if (!ok) for (const [k, v] of r.itens) console.log(`        ${v.dir}px  x${v.n}  ${k}  | ${v.amostra}`);
    if (pastaFotos) {
      await page.evaluate(() => window.scrollTo(0, 0));
      await page.screenshot({ path: path.join(pastaFotos, `capa-${w}.png`) });
      await page.evaluate(() => { const c = document.querySelector('.capitulo'); if (c) window.scrollTo(0, c.getBoundingClientRect().top + window.scrollY); });
      await page.screenshot({ path: path.join(pastaFotos, `capitulo-${w}.png`) });
    }
  }
} finally {
  await browser.close();
}
console.log(problemas ? `\n${problemas} largura(s) com rolagem horizontal.` : '\nNenhuma rolagem horizontal em nenhuma largura.');
process.exit(problemas ? 1 : 0);
