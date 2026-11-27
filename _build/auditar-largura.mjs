// Procura elementos que estouram a largura útil da página (170 mm = ~642 px).
// Esses elementos fazem o Chrome ENCOLHER páginas inteiras no PDF (e pode esconder conteúdo).
// Rode depois do build (precisa do HTML gerado). Uso: node auditar-largura.mjs
import { pathToFileURL } from 'node:url';
import puppeteer from 'puppeteer-core';
import { HTML, acharNavegador } from './comum.mjs';

const browser = await puppeteer.launch({ executablePath: acharNavegador(), headless: true, args: ['--disable-gpu'] });
const page = await browser.newPage();
await page.setViewport({ width: 642, height: 900 });
await page.emulateMediaType('print');
await page.goto(pathToFileURL(HTML).href, { waitUntil: 'load', timeout: 0 });
const r = await page.evaluate(() => {
  const out = [];
  document.querySelectorAll('section.capitulo, section.apendice').forEach((s) => {
    s.querySelectorAll('*').forEach((el) => {
      const b = el.getBoundingClientRect();
      if (b.width === 0) return;
      if (b.right > 646 || (el.scrollWidth > el.clientWidth + 2 && el.clientWidth > 0 && getComputedStyle(el).display !== 'inline')) {
        out.push(`${s.id} <${el.tagName.toLowerCase()}${el.className ? '.' + String(el.className).split(' ')[0] : ''}> right=${Math.round(b.right)} :: ${el.textContent.trim().slice(0, 60).replace(/\s+/g, ' ')}`);
      }
    });
  });
  return out;
});
console.log(`${r.length} elementos largos demais`);
console.log(r.slice(0, 40).join('\n'));
await browser.close();
process.exitCode = r.length ? 1 : 0;
