// Extrai o texto de PDFs-fonte para _build/fontes/*.txt (para os redatores lerem texto, não páginas-imagem).
// Uso: node extrair-pdfs.mjs <pasta-com-os-pdfs>      (padrão: a pasta acima do livro)
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
// Importa direto do lib para evitar o modo debug do index.js em ESM
import pdfParse from 'pdf-parse/lib/pdf-parse.js';

const aqui = path.dirname(fileURLToPath(import.meta.url));
const origem = path.resolve(process.argv[2] || path.join(aqui, '..', '..'));
const saida = path.join(aqui, 'fontes');
fs.mkdirSync(saida, { recursive: true });

const pdfs = fs.readdirSync(origem).filter((f) => f.toLowerCase().endsWith('.pdf'));
if (!pdfs.length) console.log(`Nenhum PDF em ${origem}`);
for (const nome of pdfs) {
  const { text, numpages } = await pdfParse(fs.readFileSync(path.join(origem, nome)));
  const base = nome.replace(/\.pdf$/i, '');
  fs.writeFileSync(path.join(saida, `${base}.txt`), text, 'utf8');
  console.log(`${nome} -> fontes/${base}.txt (${numpages} páginas, ${text.length} caracteres)`);
}
