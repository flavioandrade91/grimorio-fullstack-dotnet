// Confere o PDF gerado: número de páginas, tamanho e páginas quase vazias.
// (Para páginas "encolhidas" pelo Chrome, rode também: node auditar-largura.mjs)
import fs from 'node:fs';
import pdfParse from 'pdf-parse/lib/pdf-parse.js';
import { PDF } from './comum.mjs';

const chars = [];
await pdfParse(fs.readFileSync(PDF), {
  pagerender: async (p) => {
    const t = await p.getTextContent();
    chars[p.pageIndex] = t.items.reduce((a, i) => a + i.str.length, 0);
    return '';
  },
});
const vazias = chars.map((c, i) => [i + 1, c]).filter(([, c]) => c < 60);
console.log(`${chars.length} páginas, ${(fs.statSync(PDF).size / 1048576).toFixed(1)} MB`);
console.log(vazias.length ? `Páginas quase sem texto (${vazias.length}): ${vazias.slice(0, 30).map(([p]) => p).join(', ')}` : 'Nenhuma página vazia.');
