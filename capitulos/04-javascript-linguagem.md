---
numero: 4
titulo: JavaScript ES6+ — A Linguagem
subtitulo: Os primeiros feitiços de lógica
---

> [!CONTO] O livro de feitiços
> Até aqui você desenhou a planta (HTML) e decorou a cidade (CSS). Mas a cidade está parada: ninguém abre a porta, ninguém conta moedas, nada reage a nada. Falta **magia**, e a magia da Web se chama JavaScript.
>
> Todo mago começa pela gramática dos feitiços: guardar ingredientes em frascos (variáveis), reconhecer o que é poção e o que é pergaminho (tipos), decidir e repetir (controle de fluxo), escrever receitas reutilizáveis (funções) e, o mais importante, manipular **coleções** de itens com a esteira da forja (`map`, `filter`, `reduce`). Este capítulo é a gramática. No próximo, os feitiços ganham plateia: o navegador.

## O que você vai conquistar

- Declarar variáveis com `let` e `const`, entendendo escopo e por que o `var` ficou para trás.
- Distinguir primitivos de objetos e fugir das armadilhas de coerção (`==`, `NaN`, `0.1 + 0.2`).
- Escrever funções tradicionais e *arrow functions*, entendendo closures e `this`.
- Dominar arrays, objetos, destructuring e spread.
- Transformar listas com `map`, `filter`, `find` e `reduce`, sem mutar os dados.
- Organizar o código em módulos ES.

## Onde rodar JavaScript

Todos os exemplos deste capítulo rodam em dois lugares: no **Console** das DevTools (`F12`, aba Console) ou no **Node.js**, que executa JavaScript fora do navegador (`node arquivo.js`). O livro usa o JavaScript moderno (ES2022 em diante). Um detalhe importante: o JavaScript é **dinamicamente tipado**. Quem tem tipo é o *valor*, não a variável. No Capítulo 6, o TypeScript acrescenta tipos estáticos por cima de tudo que você aprende agora.

```js
// ola.js  ->  node ola.js
console.log("Olá, Grimório!");
```

> [!DICA] Experimente sem medo
> O Console das DevTools e o comando `node` (sem argumentos, abre um laboratório interativo) são gratuitos e infinitos: teste cada exemplo, mude um valor, quebre de propósito. E `console.table(lista)` desenha um array de objetos como tabela, ótimo para conferir o resultado de um `map` ou `filter`.

## Variáveis: var, let e const

Pense em frascos de poção. O `const` é um frasco **lacrado**: o rótulo não pode ser movido para outro frasco. O `let` é um frasco comum, que pode receber outro conteúdo. O `var` é um frasco antigo, de comportamento imprevisível.

```js
const MAX_GRUPO = 4;      // não pode ser reatribuída
// MAX_GRUPO = 6;         // TypeError: Assignment to constant variable.

let ouro = 10;            // pode ser reatribuída
ouro += 25;

if (true) {
  let segredo = "só existe dentro do if";
  var rumor = "escapa para fora do bloco!";
}
// console.log(segredo);   // ReferenceError
console.log(rumor);        // "escapa para fora do bloco!"
```

`let` e `const` têm **escopo de bloco** (vivem dentro das chaves onde nasceram). O `var` tem escopo de **função** e sofre *hoisting*: a declaração "sobe" para o topo da função, inicializada como `undefined`, o que esconde erros. Já acessar um `let` antes da declaração lança `ReferenceError` (a "zona morta temporal"), comportamento muito mais seguro. A regra de mercado: **`const` por padrão, `let` quando precisar reatribuir, `var` nunca.**

> [!CUIDADO] const não significa imutável
> `const` impede *reatribuir a variável*, não *alterar o conteúdo* de um objeto ou array.
>
> ```js
> const heroi = { nome: "Ana", nivel: 1 };
> heroi.nivel = 2;     // permitido: o objeto mudou
> // heroi = {};       // TypeError: a variável não aponta para outro objeto
> ```

## Tipos de dados

| Tipo | Exemplo | `typeof` |
|---|---|---|
| `string` | `"Olá"`, `` `Nome: ${nome}` `` | `"string"` |
| `number` | `42`, `19.99`, `NaN`, `Infinity` | `"number"` |
| `boolean` | `true`, `false` | `"boolean"` |
| `undefined` | variável declarada sem valor | `"undefined"` |
| `null` | ausência **intencional** de valor | `"object"` (bug histórico) |
| `bigint`, `symbol` | `10n`, `Symbol("id")` | raros no dia a dia |
| objeto | `{ id: 1 }`, `[1, 2]`, funções, datas | `"object"` (função: `"function"`) |

As seis primeiras linhas da tabela são **primitivos**, guardados **por valor**. Todo o resto é **objeto**, guardado **por referência**: a variável guarda o endereço, não o conteúdo.

```js
let a = 10;
let b = a;          // cópia do valor
b = 20;
console.log(a);     // 10

const x = { v: 1 };
const y = x;        // cópia da REFERÊNCIA: x e y apontam para o mesmo objeto
y.v = 99;
console.log(x.v);   // 99
```

Algumas pegadinhas dos números: só existe **um** tipo numérico (ponto flutuante de 64 bits), então `0.1 + 0.2` dá `0.30000000000000004`. Para dinheiro, trabalhe em centavos inteiros e formate só na exibição (`preco.toFixed(2)`). `NaN` (*Not a Number*) é o resultado de contas impossíveis, e `NaN !== NaN`: teste com `Number.isNaN(x)`. Para converter: `Number("42")`, `String(42)`, `parseInt("42px")` (devolve `42`) e `Number("abc")` (devolve `NaN`).

## Operadores

Os aritméticos são `+ - * / % **` (o `%` é o resto e o `**` é a potência). O `+` também concatena textos: `"5" + 3` dá `"53"`, mas `"5" - 3` dá `2`. Essa coerção silenciosa é a origem de muita dor. Por isso, **sempre compare com `===` e `!==`**, que exigem mesmo tipo e mesmo valor.

```js
console.log(7 == "7");    // true  (coerção automática)
console.log(7 === "7");   // false (tipos diferentes)
console.log(0 == "");     // true  (surpresa!)
console.log(null == undefined, null === undefined);  // true false

const nivel = 7;
const temMapa = true;
if (nivel >= 5 && temMapa) console.log("Pode entrar na masmorra");
const patente = nivel >= 5 ? "Veterano" : "Novato";
```

Em condições, todo valor vira *truthy* ou *falsy*. São **falsy** exatamente oito: `false`, `0`, `-0`, `0n`, `""`, `null`, `undefined` e `NaN`. O resto é truthy, inclusive `"0"`, `[]` e `{}`. Os operadores `&&` e `||` devolvem um dos operandos (curto-circuito), e aqui entram dois operadores modernos essenciais:

```js
const pontos = 0;
console.log(pontos || 10);   // 10  (0 é falsy, o || descarta)
console.log(pontos ?? 10);   // 0   (?? só reage a null e undefined)

const usuario = { nome: "Ana", endereco: null };
console.log(usuario.endereco?.cidade);          // undefined, sem erro
console.log(usuario.endereco?.cidade ?? "n/d"); // "n/d"
```

- `??` (*nullish coalescing*) dá um valor padrão só quando o lado esquerdo é `null` ou `undefined`.
- `?.` (*optional chaining*) interrompe a cadeia e devolve `undefined` se algo no meio for `null`/`undefined`, em vez de estourar `TypeError`.
- Existem também `??=`, `||=` e `&&=`, que combinam o operador com atribuição.

Você vai ver `?.` e `??` o tempo todo em templates Angular (Capítulo 9) e eles existem, com o mesmo significado, no C#.

## Controle de fluxo: condicionais e loops

Decisões usam `if / else if / else` e `switch`. No `switch`, cada `case` precisa de `break`; sem ele o código "cai" no caso seguinte. Repetições usam `for`, `while` e, para percorrer valores de um array, `for...of`.

```js
const vida = 35;                       // pontos de vida do herói
if (vida > 70) console.log("Em plena forma");
else if (vida >= 30) console.log("Ferido, mas de pé");
else console.log("Hora de beber uma poção!");

const classe = "mago";
switch (classe) {
  case "guerreiro":
    console.log("Ataque corpo a corpo");
    break;                       // sem o break, cairia no próximo case
  case "mago":
    console.log("Feitiço à distância");
    break;
  default:
    console.log("Classe desconhecida");
}

for (let rodada = 1; rodada <= 3; rodada++) console.log(`Rodada ${rodada}`);

let tochas = 3;
while (tochas > 0) { console.log(`Tochas acesas: ${tochas}`); tochas--; }

const grupo = ["Ana", "Rui", "Bia"];
for (const membro of grupo) console.log(membro);
for (const [i, membro] of grupo.entries()) console.log(i, membro);
```

Use `break` para sair do loop e `continue` para pular para a próxima volta. Existe ainda o `for...in`, que percorre as **chaves** de um objeto (como texto), mas em arrays ele traz surpresas: evite-o. Para objetos, use `Object.entries()` (mais adiante).

## Funções, closures e this

Funções são receitas reutilizáveis. Em JavaScript elas também são **valores**: podem ser guardadas em variáveis, passadas como argumento (os famosos *callbacks*) e devolvidas por outras funções.

```js
function somarDano(base, bonus = 0) {         // bonus tem valor padrão
  return base + bonus;
}
const dobrar = (valor) => valor * 2;          // arrow: retorno implícito
const mediaDosDados = (d1, d2) => {           // com chaves: return explícito
  const soma = d1 + d2;
  return soma / 2;
};
const contar = (...itens) => itens.length;    // rest: agrupa os argumentos

console.log(somarDano(4, 2), dobrar(4), contar("a", "b", "c")); // 6 8 3
console.log(mediaDosDados(6, 3));                               // 4.5
const criar = () => ({ ok: true });  // objeto literal precisa de parênteses
```

A **arrow function** (`=>`) tem sintaxe curta e uma diferença de comportamento que você verá já já (o `this`). Já a declaração tradicional (`function nome() {}`) sofre *hoisting* e pode ser chamada antes de aparecer no arquivo.

### Closures: a mochila da função

Uma **closure** é uma função que **carrega consigo as variáveis do escopo onde nasceu**, como um herói que sai de casa com uma mochila e continua a usá-la longe dali.

```js
function criarContador() {
  let total = 0;                 // "privada": só a função devolvida enxerga
  return () => ++total;
}
const contarMissoes = criarContador();
console.log(contarMissoes(), contarMissoes());   // 1 2
const outro = criarContador();
console.log(outro());                  // 1 (cada contador tem a sua mochila)
```

Closures estão por toda parte: callbacks de eventos, funções de configuração, fábricas. Entendê-las evita muitos "por que essa variável tem esse valor?".

### this: depende de quem chama

Em funções tradicionais, o valor de `this` depende de **como a função é chamada**, não de onde foi escrita. Num método, `this` é o objeto à esquerda do ponto. Se você destaca o método e o chama solto, o `this` se perde (em modo estrito, que é o de classes e módulos, vira `undefined` e dá `TypeError`). A *arrow function* não tem `this` próprio: ela **herda** o do escopo em volta.

```js
const heroi = {
  nome: "Ana",
  apresentar() { return `Sou ${this.nome}`; },       // this = heroi
  amigos() { return ["Rui"].map(a => `${a} e ${this.nome}`); }, // arrow herda
};
console.log(heroi.apresentar());   // "Sou Ana"
console.log(heroi.amigos());       // ["Rui e Ana"]
const solto = heroi.apresentar;    // solto() perderia o this
const preso = heroi.apresentar.bind(heroi);   // bind fixa o this
console.log(preso());              // "Sou Ana"
```

No Angular você vai passar métodos de classe como callbacks o tempo todo; saber por que o `this` some (e por que a arrow o preserva) resolve metade dos bugs de iniciante.

## Arrays, objetos e métodos de iteração

Esta é a seção mais importante do capítulo. Quase todo código de frontend é: pegar uma lista de dados, transformá-la e mostrá-la.

### Arrays

Um **array** é uma coleção ordenada, com índices a partir de 0. Alguns métodos **mutam** o array original (`push`, `pop`, `shift`, `unshift`, `splice`, `sort`, `reverse`); outros devolvem uma **cópia** (`slice`, `concat`, spread, `map`, `filter`).

```js
const mochila = ["Corda", "Tocha"];
mochila.push("Mapa");        // fim:    ["Corda", "Tocha", "Mapa"]
mochila.unshift("Adaga");    // início: ["Adaga", "Corda", "Tocha", "Mapa"]
mochila.pop();               // remove do fim
mochila.shift();             // remove do início
console.log(mochila.length, mochila.includes("Tocha"), mochila.at(-1));
// 2 true Tocha   (at(-1) é o último elemento)

const copia = [...mochila, "Poção"];    // novo array; `mochila` fica intacta
const fatia = copia.slice(1, 3);        // índices 1 e 2 (o 3 fica de fora)
const [primeira, ...resto] = copia;     // destructuring de array
```

`splice(i, n)` remove ou insere elementos **alterando** o original; `slice(i, j)` só copia um pedaço. Confundir os dois é erro clássico.

### Objetos, destructuring e spread

Um **objeto** é um conjunto de pares chave-valor. Com o ES6 vieram os recursos que tornam o JavaScript moderno tão enxuto:

```js
const nome = "Mira";
const elfa = { nome, nivel: 12, cidade: "Altavila" };   // atalho: nome
console.log(elfa.nome, elfa["nivel"]);                  // ponto ou colchetes

const { nome: n, cidade, reino = "Vale Verde" } = elfa; // renomeia e dá padrão
console.log(`${n} vive em ${cidade}, ${reino}`);   // Mira vive em Altavila, ...

const promovida = { ...elfa, classe: "Arqueira", nivel: 13 };  // copia + muda
console.log(Object.keys(elfa));     // ["nome", "nivel", "cidade"]
console.log(Object.entries(elfa));  // [["nome","Mira"], ["nivel",12], ...]

// destructuring direto na assinatura da função
const saudar = ({ nome, nivel }) => `${nome} está no nível ${nivel}`;
```

- **Destructuring** extrai valores para variáveis. Pode renomear (`nome: n`), definir padrão (`reino = "Vale Verde"`) e aparecer direto nos parâmetros, o que documenta o que a função usa.
- **Spread** (`...`) espalha um array ou objeto dentro de outro: é a ferramenta para copiar e "alterar" sem mutar. Na fusão, quem vem **depois** vence (`nivel: 13` sobrescreve).

> [!CUIDADO] Spread copia só o primeiro nível
> Objetos aninhados continuam **compartilhados** entre original e cópia. Para uma cópia profunda, use `structuredClone`.
>
> ```js
> const original = { nome: "Ana", tags: ["a"] };
> const rasa = { ...original };
> rasa.tags.push("b");
> console.log(original.tags);              // ["a", "b"]  (compartilhado!)
> const funda = structuredClone(original); // cópia profunda de verdade
> ```

> [!DICA] Trate os dados como imutáveis
> Em vez de alterar um objeto ou array, **crie um novo** (`{ ...obj, campo: novo }`, `[...lista, item]`). O código fica previsível (ninguém altera seu dado pelas costas) e os frameworks detectam mudanças comparando referências, algo de que o Angular depende (Capítulos 17 e 27).

### Métodos de iteração: a esteira da forja

Imagine uma esteira de forja: o `map` transforma cada peça, o `filter` descarta as defeituosas, e o `reduce` derrete tudo num único lingote. Esses métodos recebem uma **função** (callback), a aplicam a cada elemento e **não alteram o array original** (exceto `sort`). Todos os exemplos usam a lista `Produto` do livro:

```js
const produtos = [
  { id: 1, nome: "Poção de Cura",     preco: 45,  categoria: "Poções" },
  { id: 2, nome: "Poção de Mana",     preco: 60,  categoria: "Poções" },
  { id: 3, nome: "Escudo de Madeira", preco: 320, categoria: "Armaduras" },
];
```

| Método | Devolve | Para quê |
|---|---|---|
| `map(fn)` | novo array, do mesmo tamanho | transformar cada item |
| `filter(fn)` | novo array, com os que passaram | selecionar |
| `find(fn)` | o primeiro item, ou `undefined` | achar um item |
| `findIndex(fn)` | o índice, ou `-1` | achar a posição |
| `some(fn)` / `every(fn)` | `boolean` | algum / todos satisfazem? |
| `forEach(fn)` | nada | efeitos colaterais (log) |
| `reduce(fn, inicial)` | um valor de qualquer tipo | acumular |
| `sort(cmp)` | o **mesmo** array, ordenado | ordenar (muta!) |
| `flatMap(fn)` | novo array, achatado 1 nível | `map` + achatar |

```js
const nomes = produtos.map(p => p.nome);
// ["Poção de Cura", "Poção de Mana", "Escudo de Madeira"]
const baratos = produtos.filter(p => p.preco < 100);   // as duas poções
const escudo = produtos.find(p => p.id === 3);         // objeto ou undefined
const temArmadura = produtos.some(p => p.categoria === "Armaduras");  // true
const todosCaros = produtos.every(p => p.preco > 50);                 // false
produtos.forEach(p => console.log(`${p.nome} custa R$ ${p.preco}`));

const total = produtos.reduce((acc, p) => acc + p.preco, 0);   // 425
```

O `reduce` costuma ser o mais nebuloso. Ele carrega um **acumulador** (`acc`) que começa no valor inicial (aqui, `0`) e é atualizado a cada volta com o que o callback **devolve**:

| Volta | `acc` (entra) | `p` | Devolve (novo `acc`) |
|---|---|---|---|
| 1 | `0` | Poção de Cura | `0 + 45 = 45` |
| 2 | `45` | Poção de Mana | `45 + 60 = 105` |
| 3 | `105` | Escudo de Madeira | `105 + 320 = 425` |

Sem o valor inicial, o `reduce` usa o primeiro elemento como `acc` e **quebra** em arrays vazios. Informe sempre o inicial. Como o acumulador pode ser qualquer coisa, o `reduce` também agrupa:

```js
const porCategoria = produtos.reduce((grupos, p) => {
  grupos[p.categoria] ??= [];          // cria a lista na primeira vez
  grupos[p.categoria].push(p.nome);
  return grupos;                       // sem esse return, o acc vira undefined
}, {});
// { "Poções": ["Poção de Cura", "Poção de Mana"],
//   "Armaduras": ["Escudo de Madeira"] }

const resumo = produtos                         // encadeando a esteira
  .filter(p => p.categoria === "Poções")
  .map(p => `${p.nome} (R$ ${p.preco})`)
  .join(", ");
// "Poção de Cura (R$ 45), Poção de Mana (R$ 60)"

const porPreco = [...produtos].sort((a, b) => a.preco - b.preco); // copia!
const porNome = [...produtos].sort((a, b) =>
  a.nome.localeCompare(b.nome, "pt-BR"));
console.log([10, 9, 1].sort());   // [1, 10, 9]: sem comparador, compara TEXTO
```

> [!CUIDADO] Cinco armadilhas dos métodos de array
> 1. `sort()` **muta** o array e, sem comparador, ordena como texto (`[10, 9, 1]` vira `[1, 10, 9]`). Copie com `[...lista]` e passe `(a, b) => a - b`.
> 2. Arrow com chaves **precisa de `return`**: `p => { p.nome }` devolve `undefined`.
> 3. `forEach` não aceita `break` nem `await` (veremos no Capítulo 5): para isso use `for...of`.
> 4. `find` devolve `undefined` quando não acha; use `?.` ou teste antes de usar o resultado.
> 5. `map` é para **transformar**. Usá-lo só pelos efeitos colaterais descarta o array que ele cria: nesse caso, use `forEach`.

## Módulos ES

Quando o código cresce, ele precisa ser dividido em arquivos. Os **módulos ES** (`import`/`export`) são o sistema oficial, e é exatamente o que você verá em cada arquivo TypeScript e Angular. Cada módulo tem escopo próprio: só o que for exportado fica visível.

```js
// produtos.js
export const produtos = [{ id: 1, nome: "Poção de Cura", preco: 50 }];
export const comDesconto = (p, pct = 10) => p.preco * (1 - pct / 100);
export default function totalDe(lista) {      // no máximo um export default
  return lista.reduce((acc, p) => acc + p.preco, 0);
}
```

```js
// main.js
import totalDe, { produtos, comDesconto } from "./produtos.js";
console.log(totalDe(produtos), comDesconto(produtos[0]));   // 50 45
```

No navegador, carregue com `<script type="module" src="main.js"></script>`. No Node, use arquivos `.mjs` ou `"type": "module"` no `package.json`. Em ambos, o caminho relativo precisa da extensão (`./produtos.js`). Prefira **exports nomeados**: dão autocompletar e refatoração melhores, e são o padrão do Angular. Há ainda o `import()` dinâmico, que carrega um módulo sob demanda e devolve uma Promise: é a base do *lazy loading* de rotas (Capítulo 13).

> [!ROSETA] Pedra de Roseta: LINQ, `var` e tipos no C#
> Os métodos de array têm irmãos quase idênticos no C#, reunidos numa biblioteca chamada **LINQ**:
>
> | JavaScript | C# (LINQ) |
> |---|---|
> | `map(p => p.nome)` | `Select(p => p.Nome)` |
> | `filter(p => p.preco < 100)` | `Where(p => p.Preco < 100)` |
> | `find(p => p.id === 3)` | `FirstOrDefault(p => p.Id == 3)` |
> | `some(...)` / `every(...)` | `Any(...)` / `All(...)` |
> | `reduce((a, p) => a + p.preco, 0)` | `Sum(p => p.Preco)` ou `Aggregate` |
> | `sort((a, b) => a.preco - b.preco)` | `OrderBy(p => p.Preco)` |
> | `flatMap(...)` / `slice(0, 2)` | `SelectMany(...)` / `Take(2)` |
> | `includes(x)` / `length` | `Contains(x)` / `Count()` |
> | `a ?? b` e `a?.b` | idênticos em C# |
>
> ```csharp
> var produtos = new List<Produto>
> {
>     new(1, "Poção de Cura", 45m, "Poções"),
>     new(2, "Poção de Mana", 60m, "Poções"),
>     new(3, "Escudo de Madeira", 320m, "Armaduras"),
> };
>
> var nomes = produtos.Select(p => p.Nome).ToList();
> var baratos = produtos.Where(p => p.Preco < 100).ToList();
> var escudo = produtos.FirstOrDefault(p => p.Id == 3);   // null se não achar
> var total = produtos.Sum(p => p.Preco);                 // 425
> var porPreco = produtos.OrderBy(p => p.Preco).ToList(); // original intacta
>
> public record Produto(int Id, string Nome, decimal Preco, string Categoria);
> ```
>
> Três diferenças importantes: **(1)** o `var` do C# **não** é dinâmico: o compilador deduz o tipo e ele fica fixo (`var x = 10; x = "a";` não compila), enquanto o `let` do JavaScript aceita qualquer valor depois. **(2)** O LINQ é *preguiçoso*: `Select` e `Where` só executam quando você materializa o resultado (`ToList()`), ao contrário dos métodos de array, que rodam na hora. **(3)** O C# tem tipos numéricos distintos (`int`, `double`, `decimal`), e usa `decimal` para dinheiro. Vamos fundo nisso no Capítulo 18.

## Missões práticas

> [!MISSAO] Missão 4.1 — A poção de descontos
> Num arquivo `pocao.js`, escreva três funções com *arrow function* e teste-as com `console.log`:
>
> 1. `aplicarDesconto(preco, percentual = 10)`: devolve o preço com desconto, arredondado a 2 casas.
> 2. `descrever({ nome, preco, categoria })`: devolve `"Poção de Mana: R$ 60.00 (Poções)"`; se `categoria` for `null` ou `undefined`, mostra `(Sem categoria)` no lugar (use `??` e destructuring).
> 3. `classificar(preco)`: `"barato"` abaixo de 100, `"médio"` abaixo de 500, `"caro"` no resto.
>
> **Quando terminar:** `aplicarDesconto(200)` dá `180` e `aplicarDesconto(200, 25)` dá `150`; `descrever` mostra o texto exato acima nos dois casos; `classificar(80)`, `classificar(300)` e `classificar(900)` dão as três classes. *Gabarito no Apêndice D.*

> [!MISSAO] Missão 4.2 — O inventário do mercador
> Com a lista abaixo, resolva cada item **sem `for`/`while` e sem alterar `produtos`**:
>
> ```js
> const produtos = [
>   { id: 1, nome: "Poção de Cura", preco: 45, estoque: 12,
>     categoria: "Poções" },
>   { id: 2, nome: "Poção de Mana", preco: 60, estoque: 0,
>     categoria: "Poções" },
>   { id: 3, nome: "Escudo de Madeira", preco: 320, estoque: 3,
>     categoria: "Armaduras" },
>   { id: 4, nome: "Capa de Viagem", preco: 180, estoque: 5,
>     categoria: "Armaduras" },
>   { id: 5, nome: "Mapa Antigo", preco: 750, estoque: 0,
>     categoria: "Relíquias" },
> ];
> ```
>
> a) nomes dos produtos sem estoque; b) valor total do estoque (`preco × estoque`); c) lista ordenada do mais caro ao mais barato; d) nomes agrupados por categoria; e) existe produto acima de 1000? todos custam mais que zero?; f) o produto mais caro, usando `reduce`.
>
> **Quando terminar:** (a) `["Poção de Mana", "Mapa Antigo"]`; (b) `2400`; (c) Mapa Antigo, Escudo de Madeira, Capa de Viagem, Poção de Mana, Poção de Cura; (e) `false` e `true`; (f) Mapa Antigo; e `produtos[0].nome` ainda é `"Poção de Cura"` no fim. *Gabarito no Apêndice D.*

> [!MISSAO] Missão 4.3 — A biblioteca de usuários (desafio do chefe)
> Crie um projeto com `package.json` contendo `{ "type": "module" }` e dois arquivos. Em `usuarios.js`, exporte (nomeados):
>
> - `criarGeradorDeId(inicio = 1)`: uma **closure** que devolve o próximo id a cada chamada.
> - `criarUsuario(gerarId, nome, email)`: devolve `{ id, nome, email, ativo: true }`.
> - `desativar(usuario)`: devolve um **novo** usuário com `ativo: false` (spread, sem mutar).
> - `buscar(usuarios, termo)`: usuários cujo nome **ou** e-mail contém o termo, ignorando maiúsculas.
> - `agruparPorDominio(usuarios)`: objeto `{ dominio: [nomes] }` usando `reduce`.
> - `resumo(usuarios)`: `{ total, ativos, inativos, dominios }`, com os domínios sem repetição.
>
> Em `main.js`, importe tudo, crie 4 usuários (Ana e Carla em `guilda.dev`; Bruno e Daniel em `exemplo.com`), desative o Bruno **sem mutar a lista original**, e imprima a busca por `"ana"`, o agrupamento e o resumo.
>
> **Quando terminar:** `node main.js` roda sem erro; os ids são 1 a 4; o usuário original do Bruno continua `ativo: true` na lista antiga; o resumo mostra `total: 4`, `ativos: 3`, `inativos: 1`; e não há `var`, `==` nem `for` no código. *Gabarito no Apêndice D.*

> [!LOOT] Loot do Capítulo 4
> - `const` por padrão, `let` se precisar reatribuir, `var` nunca; `const` não torna o conteúdo imutável.
> - Primitivos vão por valor, objetos por referência; `typeof null` é `"object"`; use `===` sempre.
> - Falsy são oito valores; `??` só reage a `null`/`undefined`; `?.` evita `TypeError` em cadeias.
> - Arrow functions têm sintaxe curta e herdam o `this`; closures lembram o escopo de origem.
> - Destructuring extrai, spread copia (só o primeiro nível); trate os dados como imutáveis.
> - `map` transforma, `filter` seleciona, `find` acha, `some`/`every` testam, `reduce` acumula; `sort` muta, então copie antes.
> - Módulos ES: `export` nomeado por padrão, `import` com caminho e extensão.
> - LINQ no C# é o espelho desses métodos: `Select`, `Where`, `FirstOrDefault`, `Sum`, `OrderBy`.
>
> **Perguntas de revisão**
> 1. Por que `0 || 10` e `0 ?? 10` dão resultados diferentes?
> 2. O que acontece com o array original quando você chama `map`? E `sort`?
> 3. Por que o contador de `criarContador()` não é "zerado" a cada chamada da função devolvida?

## Gabarito

### Missão 4.1

```js
// pocao.js
const aplicarDesconto = (preco, percentual = 10) =>
  Math.round(preco * (1 - percentual / 100) * 100) / 100;

const descrever = ({ nome, preco, categoria }) =>
  `${nome}: R$ ${preco.toFixed(2)} (${categoria ?? "Sem categoria"})`;

const classificar = (preco) => {
  if (preco < 100) return "barato";
  if (preco < 500) return "médio";
  return "caro";
};

console.log(aplicarDesconto(200), aplicarDesconto(200, 25));  // 180 150
const mana = { nome: "Poção de Mana", preco: 60, categoria: "Poções" };
console.log(descrever(mana));
console.log(descrever({ nome: "Tocha", preco: 5 }));
console.log(classificar(80), classificar(300), classificar(900));
```

O `Math.round(x * 100) / 100` arredonda a 2 casas; o `??` dá o texto padrão só quando `categoria` é `null` ou `undefined`.

### Missão 4.2

```js
const semEstoque = produtos.filter(p => p.estoque === 0).map(p => p.nome);
const valorEstoque = produtos.reduce((acc, p) => acc + p.preco * p.estoque, 0);
const maisCaroPrimeiro = [...produtos].sort((a, b) => b.preco - a.preco);
const porCategoria = produtos.reduce((grupos, p) => {
  grupos[p.categoria] ??= [];
  grupos[p.categoria].push(p.nome);
  return grupos;
}, {});
const temAcimaDeMil = produtos.some(p => p.preco > 1000);       // false
const todosPositivos = produtos.every(p => p.preco > 0);        // true
const maisCaro = produtos.reduce((max, p) => (p.preco > max.preco ? p : max));

console.log(semEstoque);       // ["Poção de Mana", "Mapa Antigo"]
console.log(valorEstoque);     // 2400
console.log(maisCaroPrimeiro.map(p => p.nome));
console.log(porCategoria);
console.log(temAcimaDeMil, todosPositivos, maisCaro.nome);
```

O `sort` age sobre uma **cópia** (`[...produtos]`), então a lista original continua intacta. O `reduce` do item (f) dispensa valor inicial porque a lista não está vazia: o primeiro elemento serve de acumulador.

### Missão 4.3

```js
// usuarios.js
export const criarGeradorDeId = (inicio = 1) => {
  let atual = inicio;
  return () => atual++;                       // closure: lembra de `atual`
};

export const criarUsuario = (gerarId, nome, email) => ({
  id: gerarId(),
  nome,
  email,
  ativo: true,
});

export const desativar = (usuario) => ({ ...usuario, ativo: false });

export const buscar = (usuarios, termo) => {
  const t = termo.toLowerCase();
  return usuarios.filter(
    u => u.nome.toLowerCase().includes(t) || u.email.toLowerCase().includes(t)
  );
};

export const agruparPorDominio = (usuarios) =>
  usuarios.reduce((grupos, u) => {
    const dominio = u.email.split("@")[1];
    grupos[dominio] ??= [];
    grupos[dominio].push(u.nome);
    return grupos;
  }, {});

export const resumo = (usuarios) => {
  const ativos = usuarios.filter(u => u.ativo).length;
  return {
    total: usuarios.length,
    ativos,
    inativos: usuarios.length - ativos,
    dominios: [...new Set(usuarios.map(u => u.email.split("@")[1]))],
  };
};
```

```js
// main.js
import {
  criarGeradorDeId, criarUsuario, desativar,
  buscar, agruparPorDominio, resumo,
} from "./usuarios.js";

const gerarId = criarGeradorDeId();
const usuarios = [
  criarUsuario(gerarId, "Ana Souza", "ana@guilda.dev"),
  criarUsuario(gerarId, "Bruno Lima", "bruno@exemplo.com"),
  criarUsuario(gerarId, "Carla Dias", "carla@guilda.dev"),
  criarUsuario(gerarId, "Daniel Rocha", "daniel@exemplo.com"),
];

// map devolve uma lista nova: o objeto original do Bruno não é alterado
const atualizados = usuarios.map(u => (u.id === 2 ? desativar(u) : u));

console.log(buscar(atualizados, "ana"));
console.log(agruparPorDominio(atualizados));
console.log(resumo(atualizados));
console.log(usuarios[1].ativo);   // true: a lista antiga segue intacta
```

Saída esperada do resumo: `{ total: 4, ativos: 3, inativos: 1, dominios: [ 'guilda.dev', 'exemplo.com' ] }`. O `Set` elimina domínios repetidos; o spread `[...new Set(...)]` o converte de volta em array.
