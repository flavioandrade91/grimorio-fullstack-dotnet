// Confere a ORIGINALIDADE dos capítulos em relação às fontes (_build/fontes/*.txt).
// Mede coincidência literal (sequências de N palavras seguidas, sem acento/pontuação) e lista
// os blocos de código (```) que reproduzem trechos longos das fontes.
//   node verificar-fontes.mjs                 # sequências de 6 palavras; lista blocos com corrida >= 10
//   node verificar-fontes.mjs --palavras 5 --corrida 8
// Limites: capta só cópia literal (paráfrase e estrutura parecida não aparecem). Esqueleto inevitável
// (imports, <!DOCTYPE html>...) aparece e é aceitável. Uso por CAPS_DIR igual ao build/lint.
import fs from 'node:fs';
import path from 'node:path';
import { aqui, raiz } from './comum.mjs';

const args = process.argv.slice(2);
const opt = (nome, padrao) => { const i = args.indexOf(`--${nome}`); return i >= 0 ? Number(args[i + 1]) : padrao; };
const N = opt('palavras', 6);
const CORTE = opt('corrida', 10);

const pastaFontes = path.join(aqui, 'fontes');
const pastaCaps = process.env.CAPS_DIR ? path.resolve(process.env.CAPS_DIR) : path.join(raiz, 'capitulos');
if (!fs.existsSync(pastaFontes) || !fs.readdirSync(pastaFontes).some((f) => f.endsWith('.txt'))) {
  console.log('Sem fontes em _build/fontes/*.txt: nada a comparar.'); process.exit(0);
}

const tokens = (t) => t.normalize('NFD').replace(/[̀-ͯ]/g, '').toLowerCase()
  .replace(/[^a-z0-9_$]+/g, ' ').trim().split(/\s+/).filter(Boolean);
const gramas = new Set();
for (const f of fs.readdirSync(pastaFontes).filter((x) => x.endsWith('.txt'))) {
  const tk = tokens(fs.readFileSync(path.join(pastaFontes, f), 'utf8'));
  for (let i = 0; i + N <= tk.length; i++) gramas.add(tk.slice(i, i + N).join(' '));
}
const cobertura = (tk) => {
  const c = new Array(tk.length).fill(false);
  for (let i = 0; i + N <= tk.length; i++) if (gramas.has(tk.slice(i, i + N).join(' '))) for (let j = i; j < i + N; j++) c[j] = true;
  return c;
};
const maiorCorrida = (c) => { let m = 0, cur = 0; for (const x of c) { if (x) { cur++; m = Math.max(m, cur); } else cur = 0; } return m; };

let totalCod = 0, cobCod = 0, totalPro = 0, cobPro = 0;
const achados = [];
for (const f of fs.readdirSync(pastaCaps).filter((x) => x.endsWith('.md')).sort()) {
  const md = fs.readFileSync(path.join(pastaCaps, f), 'utf8').replace(/^---[\s\S]*?---/, '');
  const linhas = md.split('\n');
  let dentro = false, ini = 0, buf = [], prosa = [];
  linhas.forEach((l, i) => {
    if (/^\s*```/.test(l)) {
      if (!dentro) { dentro = true; ini = i + 1; buf = []; }
      else {
        dentro = false;
        const tk = tokens(buf.join('\n'));
        if (tk.length >= N) {
          const c = cobertura(tk); const n = c.filter(Boolean).length;
          totalCod += tk.length; cobCod += n;
          const mc = maiorCorrida(c);
          if (mc >= CORTE) achados.push({ f, ini, fim: i + 1, pct: Math.round(100 * n / tk.length), mc, p: tk.length, l1: (buf.find((x) => x.trim()) || '').trim().slice(0, 55) });
        }
      }
    } else if (dentro) buf.push(l); else prosa.push(l);
  });
  const tp = tokens(prosa.join('\n'));
  totalPro += tp.length; cobPro += cobertura(tp).filter(Boolean).length;
}

let atual = '';
for (const a of achados) {
  if (a.f !== atual) { atual = a.f; console.log(`\n${a.f}`); }
  console.log(`  L${a.ini}-${a.fim}  ${String(a.pct).padStart(3)}% de ${String(a.p).padStart(3)} pal.  maior corrida ${String(a.mc).padStart(3)}  | ${a.l1}`);
}
const pc = (a, b) => (b ? (100 * a / b).toFixed(1) : '0.0');
console.log(`\nCódigo:       ${pc(cobCod, totalCod)}% das palavras coincidem com as fontes (${cobCod} de ${totalCod})`);
console.log(`Texto corrido: ${pc(cobPro, totalPro)}% (${cobPro} de ${totalPro})`);
console.log(`${achados.length} bloco(s) de código com corrida literal >= ${CORTE} palavras (sequências de ${N}).`);
process.exit(0);
