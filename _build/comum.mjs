// Utilitários compartilhados pelos scripts de conferência (lê livro.config.json, acha o Chrome).
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

export const aqui = path.dirname(fileURLToPath(import.meta.url));
export const raiz = path.resolve(aqui, '..');
export const cfg = JSON.parse(fs.readFileSync(path.join(raiz, 'livro.config.json'), 'utf8'));
const slug = (s) => s.toLowerCase().normalize('NFD').replace(/[\u0300-\u036f]/g, '').replace(/[^a-z0-9]+/g, '-').replace(/^-|-$/g, '');
export const BASE = cfg.arquivo_saida || slug(cfg.titulo || 'livro');
export const HTML = path.join(raiz, `${BASE}.html`);
export const PDF = path.join(raiz, `${BASE}.pdf`);

export function acharNavegador() {
  const candidatos = [
    cfg.navegador,
    'C:/Program Files (x86)/Google/Chrome/Application/chrome.exe',
    'C:/Program Files/Google/Chrome/Application/chrome.exe',
    '/Applications/Google Chrome.app/Contents/MacOS/Google Chrome',
    '/usr/bin/google-chrome',
    '/usr/bin/chromium',
    'C:/Program Files (x86)/Microsoft/Edge/Application/msedge.exe',
    'C:/Program Files/Microsoft/Edge/Application/msedge.exe',
  ].filter(Boolean);
  const achado = candidatos.find((p) => fs.existsSync(p));
  if (!achado) throw new Error('Chrome/Chromium não encontrado. Instale o Chrome ou informe "navegador" em livro.config.json.');
  return achado;
}
