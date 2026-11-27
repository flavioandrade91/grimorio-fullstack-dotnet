// Renderiza páginas do PDF gerado em PNG, para conferir o layout visualmente.
// Uso: node ver-paginas.mjs <pasta-saida> <p1,p2,...>   (páginas começam em 1)
import fs from 'node:fs';
import path from 'node:path';
import puppeteer from 'puppeteer-core';
import { aqui, PDF, acharNavegador } from './comum.mjs';

const [saida, lista] = process.argv.slice(2);
if (!saida) { console.error('Uso: node ver-paginas.mjs <pasta-saida> <p1,p2,...>'); process.exit(1); }
const paginas = (lista || '1').split(',').map(Number);
fs.mkdirSync(saida, { recursive: true });
const pdfjsDir = path.join(aqui, 'node_modules', 'pdfjs-dist', 'build');

const browser = await puppeteer.launch({ executablePath: acharNavegador(), headless: true, args: ['--disable-gpu'] });
try {
  const page = await browser.newPage();
  await page.setViewport({ width: 1000, height: 1400 });
  await page.setContent('<html><body style="margin:0;background:#888"><canvas id="c"></canvas></body></html>');
  // o worker é carregado no thread principal (define window.pdfjsWorker)
  await page.addScriptTag({ path: path.join(pdfjsDir, 'pdf.worker.min.js') });
  await page.addScriptTag({ path: path.join(pdfjsDir, 'pdf.min.js') });
  const b64 = fs.readFileSync(PDF).toString('base64');
  const total = await page.evaluate(async (dados) => {
    const bin = atob(dados);
    const bytes = new Uint8Array(bin.length);
    for (let i = 0; i < bin.length; i++) bytes[i] = bin.charCodeAt(i);
    window.__doc = await window.pdfjsLib.getDocument({ data: bytes, isEvalSupported: false, useWorkerFetch: false }).promise;
    return window.__doc.numPages;
  }, b64);
  console.log('páginas no PDF:', total);
  for (const n of paginas) {
    if (n < 1 || n > total) { console.log(`página ${n} fora do intervalo`); continue; }
    await page.evaluate(async (num) => {
      const p = await window.__doc.getPage(num);
      const vp = p.getViewport({ scale: 1.3 });
      const c = document.getElementById('c');
      c.width = vp.width; c.height = vp.height;
      await p.render({ canvasContext: c.getContext('2d'), viewport: vp }).promise;
    }, n);
    const arq = path.join(saida, `p${String(n).padStart(3, '0')}.png`);
    await (await page.$('#c')).screenshot({ path: arq });
    console.log('salvo', arq);
  }
} finally {
  await browser.close();
}
