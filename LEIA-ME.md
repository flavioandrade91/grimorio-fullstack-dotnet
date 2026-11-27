# Grimório do Desenvolvedor Full Stack

| O quê | Onde |
|---|---|
| **PDF final** (capa, sumário com páginas, 29 capítulos, apêndices A–D) | `Grimorio-Full-Stack.pdf` |
| Mesma coisa em HTML (para abrir no navegador) | `Grimorio-Full-Stack.html` |
| Texto-fonte, um arquivo Markdown por capítulo | `capitulos/` |
| Gerador do PDF e ferramentas de conferência | `_build/` |

## Regenerar o PDF depois de editar um capítulo

Requisitos: Node.js 18 ou superior e o Google Chrome instalado (o caminho dele está no começo de `_build/build.mjs`).

```bash
cd _build
npm install          # só na primeira vez
node build.mjs       # gera o HTML e o PDF (leva uns 2 minutos)
```

Conferências opcionais (rodar depois do build):

```bash
node lint.mjs              # estrutura de cada capítulo (missões, gabarito, código ≤ 80 colunas...)
node auditar-largura.mjs   # nenhum elemento pode estourar a largura da página
node verificar-pdf.mjs     # número de páginas e páginas vazias
```

## Para escrever ou alterar capítulos

As regras (tom de voz, estrutura obrigatória, blocos especiais, nomes canônicos como `Usuario`, `Guilda` e `guilda-web`) estão em `_build/BIBLIA.md`. O Apêndice D (gabarito) é montado sozinho a partir da seção `## Gabarito` no fim de cada capítulo.

## Se for seguir os capítulos de Angular na sua máquina

O Angular CLI atual (série 22) exige Node.js 22.22.3 ou superior (ou 24.15 ou superior). Com o `nvm`, `nvm use 22.23.5` serve; versões antigas, como a 12 ou a 20, não rodam o `ng`.
