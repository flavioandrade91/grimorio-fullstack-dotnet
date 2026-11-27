---
numero: 6
titulo: TypeScript — Fundamentos
subtitulo: Placas e mapas para a floresta do JavaScript
---

> [!CONTO] A trilha na Floresta dos Tipos
> Até aqui, você explorou a floresta do JavaScript. É uma floresta generosa: dá para entrar de qualquer jeito e pegar qualquer coisa. O problema é que ninguém colocou placas. Você pisa numa armadilha (somar um texto com um número, ler a propriedade de algo que não existe) e ela só dispara depois, em produção, na frente do cliente.
>
> O TypeScript é o mapa e são as placas dessa floresta. Antes do primeiro passo (ou seja, antes de o código rodar), um guarda-florestal chamado **compilador** olha a sua rota e avisa: "essa trilha leva a um precipício". Neste capítulo você aprende a ler esse mapa e a desenhar o seu.

## O que você vai conquistar

- Explicar o que o TypeScript é, o que ele não é e como o código vira JavaScript.
- Anotar e deixar o compilador inferir tipos de variáveis, arrays, tuplas, objetos e funções.
- Modelar dados com `interface`, `type`, uniões e *literal types*.
- Usar *narrowing* para tratar com segurança valores que podem ter mais de um tipo.
- Configurar um projeto com `tsconfig.json` no modo `strict`.

## O que é o TypeScript (e o que ele não é)

**TypeScript** (TS) é um *superset* do JavaScript: todo código JavaScript válido também é sintaxe TypeScript válida, e o TS acrescenta por cima um **sistema de tipos estático**. "Estático" significa que os tipos são verificados *antes* de o programa rodar, e não durante a execução.

Navegadores e Node não entendem TypeScript. Quem faz a ponte é o compilador, o `tsc`: ele confere os tipos e converte cada `.ts` em um `.js` comum, que é o que de fato executa.

```text
index.ts --(tsc: checa os tipos, remove as anotações)--> index.js --> Node
```

O ponto mais importante do capítulo: **os tipos só existem em tempo de compilação**. Esse fenômeno se chama *type erasure* (apagamento de tipos). No JavaScript que sai do compilador não sobra nenhuma anotação:

```ts
const vidas: number = 3;
```

```js
const vidas = 3;
```

Consequência prática: o TypeScript **não valida dados que chegam em tempo de execução** (a resposta de uma API, um JSON, o que o usuário digita). Voltaremos a isso. Em projetos Angular você quase nunca roda o `tsc` à mão, porque o CLI faz isso por você (Capítulo 8).

### Preparando o laboratório

Com o Node.js instalado, crie uma pasta de estudo e instale o compilador como dependência de desenvolvimento:

```bash
mkdir grimorio-ts
cd grimorio-ts
npm init -y
npm install --save-dev typescript
```

Crie o arquivo `tsconfig.json` abaixo (a seção final do capítulo explica cada linha) e uma pasta `src` para os seus `.ts`:

```json
{
  "compilerOptions": {
    "target": "ES2022",
    "module": "NodeNext",
    "strict": true,
    "outDir": "dist",
    "rootDir": "src",
    "skipLibCheck": true
  },
  "include": ["src"]
}
```

Três comandos resolvem a vida: `npx tsc` compila `src/` e gera os `.js` em `dist/` (rode-os com `node dist/index.js`); `npx tsc --noEmit` só confere os tipos; `npx tsc --watch` recompila a cada arquivo salvo. Sem instalar nada, o *TypeScript Playground* (https://www.typescriptlang.org/play) também compila no navegador.

> [!DICA] Deixe o VS Code ser o seu professor
> O VS Code já traz o TypeScript embutido. Passe o mouse sobre qualquer variável para ver o tipo que o compilador enxergou e use `Ctrl+.` sobre um erro para ver correções sugeridas.

## Tipos básicos

Os primitivos são os mesmos do JavaScript, agora com nome:

| Tipo | Representa | Exemplo |
|---|---|---|
| `string` | texto | `"Dragão Cansado"` |
| `number` | inteiros **e** decimais (não existe `int` ou `float`) | `12`, `19.9` |
| `boolean` | verdadeiro ou falso | `true` |
| `bigint` | inteiros enormes | `9007199254740993n` |
| `null`, `undefined` | ausência de valor | `null` |

Para declarar, escreva `: tipo` depois do nome (**anotação de tipo**, ou *type annotation*):

```ts
const taverna: string = "Dragão Cansado";
const mesas: number = 12;
const aberta: boolean = true;
const diaria: number = 19.9;   // inteiros e decimais: tudo é number
```

### Os tipos especiais

Quatro tipos não descrevem "um valor concreto", e conhecer a diferença entre eles separa iniciantes de profissionais:

| Tipo | Significa | Quando aparece |
|---|---|---|
| `any` | "desligue o compilador para este valor" | herança de código JS antigo; **evite** |
| `unknown` | "pode ser qualquer coisa, mas me obrigue a checar antes de usar" | dados externos, `catch` |
| `void` | a função não devolve nada útil | `function log(): void` |
| `never` | a função nunca termina normalmente, ou o valor é impossível | funções que só lançam erro |

```ts
let pergaminho: any = "texto de origem duvidosa";
pergaminho.decifrar(); // compila! Explode só em tempo de execução

let carta: unknown = "vinda de um mensageiro desconhecido";
// carta.toUpperCase(); // erro: o valor é do tipo 'unknown'
if (typeof carta === "string") {
  console.log(carta.toUpperCase()); // aqui já é string
}

function anunciar(aviso: string): void {
  console.log(aviso);
}

function abortarMissao(motivo: string): never {
  throw new Error(motivo); // nunca retorna um valor
}
```

`any` e `unknown` aceitam qualquer valor, mas se comportam de modo oposto: `any` deixa você fazer **tudo** sem reclamar, `unknown` não deixa fazer **nada** até você provar o que é.

> [!CUIDADO] O `any` é contagioso
> Um único `any` espalha silêncio pelo código: o resultado de uma operação com `any` também é `any`, e o compilador para de proteger tudo o que depende dele. Na dúvida, use `unknown` e faça a checagem.

## Inferência de tipos

Você não precisa anotar tudo. O compilador **infere** o tipo a partir do valor inicial:

```ts
let monstro = "Goblin";       // inferido: string
// monstro = 100;             // erro: 'number' não cabe em 'string'

const sala = "cripta";        // inferido: o literal "cripta" (veja adiante)
let rodadas = [1, 2, 3];      // inferido: number[]

function danoTotal(base: number, bonus: number) {
  return base + bonus;        // retorno inferido: number
}
```

Perceba a diferença entre `let` e `const`: como `let` pode mudar, o compilador generaliza para `string`; como `const` nunca muda, o tipo é o valor exato, `"cripta"`. Esses tipos de valor exato são os *literal types* (seção adiante).

A inferência também funciona "de fora para dentro" (*contextual typing*): em callbacks, o parâmetro herda o tipo do contexto.

```ts
const nomes = ["ana", "bia"];
const maiusculos = nomes.map((n) => n.toUpperCase()); // n: string
```

Então, o que anotar? Uma regra prática de mercado:

- **Anote os parâmetros de funções**: o compilador não tem como adivinhá-los.
- **Anote o retorno de funções públicas ou exportadas**: documenta o contrato e acusa se você mudar o retorno sem querer.
- **Anote variáveis vazias**: `const itens: string[] = []`.
- **Deixe inferir o resto**: `const total = 10` não precisa de `: number`.

> [!DICA] Anote as fronteiras, infira o miolo
> Código TypeScript idiomático anota as *fronteiras* (parâmetros, retornos, campos de interfaces) e quase nada dentro dos corpos das funções. Anotar até `const i: number = 0` é barulho; não anotar função nenhuma é ficar sem contrato.

## Arrays e tuplas

Um array é tipado pelo tipo dos seus elementos. Há duas sintaxes equivalentes (a segunda usa *generics*, tema do Capítulo 7):

```ts
const mochila: string[] = ["corda", "tocha", "mapa"];
const rolagens: Array<number> = [14, 3, 20];

const mistura: (string | number)[] = ["a", 1]; // parênteses importam!
const fixa: readonly string[] = ["a", "b"];
// fixa.push("c"); // erro: 'push' não existe em 'readonly string[]'
```

Já uma **tupla** (*tuple*) é um array de tamanho fixo com um tipo específico por posição:

```ts
let casa: [number, number, string];  // [linha, coluna, terreno]
casa = [3, 7, "floresta"];
// casa = ["floresta", 3, 7];        // erro: ordem dos tipos errada

const [linha, coluna] = casa;        // destructuring (Capítulo 4)

function dividir(a: number, b: number): [quociente: number, resto: number] {
  return [Math.floor(a / b), a % b];
}
const [q, r] = dividir(17, 5); // q = 3, r = 2
```

Os nomes dentro da tupla (`quociente`, `resto`) são só documentação, mas aparecem no autocompletar. Passou de três valores, use um objeto.

## Tipagem de objetos

Para objetos, você descreve a **forma** (*shape*) dizendo o nome e o tipo de cada propriedade. Propriedade com `?` é opcional; `readonly` impede reatribuição:

```ts
const missao: {
  readonly codigo: number; // imutável depois de criada
  titulo: string;
  recompensa: number;
  observacao?: string;     // opcional: tipo real é string | undefined
} = {
  codigo: 301,
  titulo: "Limpar o porão da taverna",
  recompensa: 75.5,
};
// missao.codigo = 302; // erro: 'codigo' é somente leitura
```

O objeto acima não declarou `observacao`, e está tudo certo. Ao ler uma propriedade opcional, trate o `undefined` com o que você já conhece: `missao.observacao?.length ?? 0`.

### Tipagem estrutural

O TypeScript compara tipos pela **estrutura**, não pelo nome: se o objeto tem o formato exigido, serve (*duck typing*: se anda e grasna como pato...).

```ts
function exibir(m: { titulo: string; recompensa: number }): string {
  return `${m.titulo}: ${m.recompensa.toFixed(2)} moedas`;
}

const resgate = { titulo: "Resgatar o gato", recompensa: 30, selo: "Taverna" };
exibir(resgate); // OK: tem titulo e recompensa (o 'selo' a mais não atrapalha)

// exibir({ titulo: "Caçar lobos", recompensa: 120, selo: "Taverna" });
// erro: literal passado direto não pode ter propriedades extras
```

O último caso é a *excess property check*: com o objeto literal escrito direto na chamada, o compilador desconfia de sobras (provavelmente um typo). Passando por uma variável, a checagem não se aplica.

Quando as chaves não são conhecidas de antemão (um dicionário), use uma *index signature*: `{ [item: string]: number }`. O Capítulo 7 mostra o atalho `Record<string, number>`.

## Interface vs type alias

Existem duas formas de dar nome a um formato de dados. Uma **interface** descreve contratos de objetos; um **type alias** dá um apelido a *qualquer* tipo (objetos, uniões, tuplas, primitivos).

| Recurso | `interface` | `type` |
|---|---|---|
| Sintaxe | `interface Usuario { ... }` | `type Usuario = { ... }` |
| Extensão | `extends` | interseção `&` |
| Declaração repetida (*merging*) | mescla automaticamente | erro de duplicidade |
| Uso ideal | formato de objetos e POO | uniões, primitivos, tuplas |

```ts
// src/modelos.ts (os tipos compartilhados da Guilda)
export interface Usuario {
  id: number;
  nome: string;
  email: string;
  ativo: boolean;
}

interface Membro {
  id: number;
  nome: string;
}
interface Curandeiro extends Membro {
  especialidade: string;
}

type IdMembro = number | string; // união: só dá com 'type'
type Morada = { rua: string; cidade: string };
type MembroCompleto = Membro & Morada & { soldo: number };

// 'Omit' remove campos de um tipo (utility types: Capítulo 7)
export type CriarUsuario = Omit<Usuario, "id" | "ativo">;
```

`Usuario` é a entidade que atravessa o livro inteiro: no Angular ela vira o modelo das telas e, no C#, tem uma irmã gêmea (`UsuarioDto`). O `CriarUsuario` lê-se "`Usuario` sem `id` e sem `ativo`", ou seja, só o que o formulário de cadastro envia. A interseção `A & B` cria um tipo com **tudo** de A e de B.

A *declaration merging* é um superpoder estranho das interfaces: duas declarações `interface Config` com o mesmo nome viram uma só, somando os campos. Com `type`, isso é erro de duplicidade. O *merging* serve para estender tipos de bibliotecas, raramente para o seu código.

Qual escolher? Regra pragmática: **`interface` para a forma de objetos** (modelos, DTOs, contratos) e **`type` para o que `interface` não consegue** (uniões, tuplas, tipos derivados). O mais importante é a equipe seguir a mesma convenção.

## Tipos de união e narrowing

Uma **união** (*union type*) diz que o valor pode ser de um tipo *ou* de outro, com a barra `|`:

```ts
let comanda: number | string;
comanda = 27;                // OK: mesa numerada
comanda = "balcao-3";        // OK: lugar no balcão
// comanda = true;           // erro: boolean não está na união
```

O preço da flexibilidade: dentro da união, você só pode usar o que **todos** os tipos têm em comum. Num parâmetro `comanda: number | string`, chamar `comanda.toUpperCase()` dá erro, pois `number` não tem `toUpperCase`. Para usar o que é específico de um tipo, você precisa **estreitar** (*narrowing*) a união, provando ao compilador qual tipo está em jogo naquele trecho:

```ts
function nomearComanda(comanda: number | string): string {
  if (typeof comanda === "number") {
    return `Mesa ${comanda.toFixed(0).padStart(2, "0")}`; // aqui: number
  }
  return comanda.toUpperCase();         // aqui: string (o que sobrou)
}
```

O compilador acompanha o fluxo do código (*control flow analysis*): depois do `if` que retorna, ele sabe que `comanda` só pode ser `string`. As formas mais comuns de estreitar:

| Técnica | Exemplo | Estreita |
|---|---|---|
| `typeof` | `typeof x === "string"` | primitivos |
| igualdade / nulidade | `x !== null`, `x === "a"` | `null`, `undefined`, literais |
| `in` | `"conjurar" in heroi` | objetos com propriedades diferentes |
| `instanceof` | `erro instanceof Error` | instâncias de classes |

```ts
interface Mago { conjurar(): string }
interface Guerreiro { atacar(): string }

function agir(heroi: Mago | Guerreiro): string {
  if ("conjurar" in heroi) {
    return heroi.conjurar(); // Mago
  }
  return heroi.atacar();     // Guerreiro
}
```

### Asserções: "confie em mim"

Às vezes você sabe mais que o compilador. A **asserção de tipo** (*type assertion*) com `as` diz "trate isto como tal tipo". O sufixo `!` (*non-null assertion*) diz "isto não é `null` nem `undefined`":

```ts
const campo = document.getElementById("nome") as HTMLInputElement;
const valor = campo.value; // sem o 'as', 'campo' seria HTMLElement | null
```

> [!CUIDADO] Asserção não é conversão, é promessa
> `as` e `!` **não alteram nada em tempo de execução**: só calam o compilador. Se `getElementById` devolver `null`, o código quebra do mesmo jeito, sem aviso prévio. O mesmo vale para `JSON.parse` e `fetch(...).json()`, que devolvem `any`: escrever `const u: Usuario = JSON.parse(texto)` é uma *promessa*, não uma garantia. O que vem de fora precisa de validação (Capítulos 7 e 22).

## Literal types, enums e uniões discriminadas

Um **literal type** é um tipo que aceita *um único valor exato*. Combinados em união, formam um "menu fechado" de opções:

```ts
type Status = "pendente" | "ativo" | "cancelado";
let situacao: Status = "ativo";
// situacao = "ativado"; // erro: o typo é pego na hora
```

### Enums

O **enum** dá nomes a um conjunto de constantes. Ao contrário de quase tudo no TypeScript, ele **gera código JavaScript** (um objeto) em vez de ser apagado:

```ts
enum Perfil { Admin, Editor, Leitor } // numérico: 0, 1, 2

enum StatusPedido {
  Pendente = "PENDENTE",
  Pago = "PAGO",
  Enviado = "ENVIADO",
}

const s: StatusPedido = StatusPedido.Pago;
console.log(s); // "PAGO"
```

Enum ou união de literais? Ambos funcionam; a tendência atual é preferir a **união de literais**, por ser mais leve (não gera código) e combinar bem com JSON. Se usar enum, prefira a variante **string**: o número solto (`0`, `1`, `2`) é ilegível em logs e em respostas de API. Evite `const enum`, que tem armadilhas com ferramentas de build.

### Uniões discriminadas

A estrela dos literal types é a **união discriminada** (*discriminated union*): vários formatos de objeto, cada um com um campo-etiqueta (`tipo`) de valor literal. Checando a etiqueta, o compilador estreita para o formato certo:

```ts
type Acao =
  | { tipo: "ataque"; dano: number }
  | { tipo: "cura"; pontos: number }
  | { tipo: "fuga" };

function descrever(acao: Acao): string {
  switch (acao.tipo) {
    case "ataque":
      return `Causou ${acao.dano} de dano`;
    case "cura":
      return `Recuperou ${acao.pontos} de vida`;
    case "fuga":
      return "Correu para as montanhas";
    default: {
      const naoTratada: never = acao; // exaustividade
      return naoTratada;
    }
  }
}
```

O `default` é a parte esperta. Se todos os casos foram tratados, `acao` ali tem o tipo `never` (valor impossível) e a atribuição compila. Se alguém adicionar `{ tipo: "magia" }` à união e esquecer de tratá-lo, `acao` deixa de ser `never` e o compilador **quebra o build** exatamente nesta função. É a rede de segurança que faz da união discriminada o padrão para estados e eventos.

> [!DICA] Estado como união discriminada
> Em vez de três variáveis soltas (`carregando`, `erro`, `dados`), que admitem combinações impossíveis ("carregando e com erro?"), modele `{ estado: "carregando" } | { estado: "erro"; mensagem: string } | { estado: "ok"; dados: Usuario[] }`. Estados impossíveis não compilam.

## Tipagem de funções

Em uma função, você tipa os **parâmetros** e o **retorno**:

```ts
const cobrarImposto = (valor: number, aliquota: number = 0.05): number => {
  return valor + valor * aliquota;
};

function saudar(nome: string, titulo?: string): string {
  return titulo ? `${titulo} ${nome}` : nome;
}
```

Duas variações de parâmetro: o **padrão** (`aliquota = 0.05`, que já o torna opcional) e o **opcional** (`titulo?`, que dentro da função vale `string | undefined`). Opcionais vêm sempre depois dos obrigatórios. O parâmetro *rest* (`...valores: number[]`) junta o resto dos argumentos numa lista.

Para receber uma função como parâmetro (um *callback*), descreva a assinatura com uma seta. Dar nome a ela com `type` deixa tudo legível:

```ts
type Regra = (base: number, extra: number) => number;

function combinar(base: number, extra: number, regra: Regra): number {
  return regra(base, extra);
}

console.log(combinar(12, 3, (a, b) => a - b));   // 9
console.log(combinar(12, 3, Math.max));          // 12 (assinatura compatível)
```

No callback, `a` e `b` não precisam de anotação: o tipo vem de `Regra` (inferência contextual). Um detalhe: um callback declarado como `() => void` aceita funções que retornam qualquer coisa, pois o retorno é ignorado.

## O tsconfig.json e o modo strict

O `tsconfig.json` é o painel de controle do compilador. Revisitando o arquivo do início:

| Opção | O que faz |
|---|---|
| `target` | versão do JavaScript gerada (`ES2022` é uma boa base) |
| `module` | formato dos módulos gerados (`NodeNext` para Node, `ESNext`/`Preserve` para bundlers) |
| `strict` | liga a família de checagens rigorosas, descrita abaixo |
| `outDir` / `rootDir` | onde saem os `.js` / onde estão os `.ts` |
| `include` | quais arquivos entram na compilação |

O **modo `strict`** é um interruptor que liga várias checagens de uma vez. As duas que mais mudam o seu dia a dia:

- **`noImplicitAny`**: erro quando o tipo seria `any` só porque você não escreveu nada (um parâmetro sem anotação, por exemplo).
- **`strictNullChecks`**: `null` e `undefined` deixam de caber em todos os tipos. `let n: string = null` passa a ser erro; para aceitar, escreva `string | null`. É o fim do famoso "cannot read properties of undefined" nos casos que o compilador consegue ver.

O `strict` também inclui `strictPropertyInitialization` (campos de classe precisam de valor, Capítulo 7), `strictFunctionTypes`, `noImplicitThis` e `useUnknownInCatchVariables` (o `catch (e)` passa a ter `e: unknown`, obrigando você a checar com `instanceof Error`).

Duas opções extras, fora do `strict`, valem o investimento:

- **`noUncheckedIndexedAccess`**: `lista[0]` passa a ser `T | undefined`, e o acesso a um dicionário também. Chato no começo, honesto sempre.
- **`noImplicitReturns`**: erro se uma função retorna valor em alguns caminhos e esquece em outros.

> [!CUIDADO] Strict desligado é dívida técnica
> Nas versões atuais do TypeScript (6.x), o `strict` já vem ligado por padrão. Em versões 5.x e anteriores, vinha desligado, e projetos legados ainda dependem disso. Seja explícito: escreva `"strict": true` no arquivo, para o projeto se comportar igual em qualquer versão do compilador.

Todo projeto Angular tem seu próprio `tsconfig.json`, com opções do TypeScript e uma seção `angularCompilerOptions` para o compilador do framework (Capítulo 8). O que você aprendeu aqui vale integralmente lá.

> [!ROSETA] Pedra de Roseta: tipos do TypeScript e do C#
> TypeScript e C# são parentes próximos (o criador do C#, Anders Hejlsberg, também é o arquiteto do TypeScript). A tipagem estática é a mesma ideia; mudam alguns detalhes:
>
> | Mundo TS/Angular | Mundo C#/.NET |
> |---|---|
> | Checagem ao compilar (`tsc`); tipos **apagados** no JS final | Checagem ao compilar (`dotnet build`); tipos **preservados** em tempo de execução |
> | Tipagem **estrutural** (a forma basta) | Tipagem **nominal** (o nome do tipo importa) |
> | `let x = 10;` (infere `number`) | `var x = 10;` (infere `int`; `var` **não** é dinâmico) |
> | `number` para tudo | `int`, `long`, `double`, `decimal` |
> | `string \| null` com `strictNullChecks` | `string?` com *nullable reference types* |
> | `unknown` / `any` | `object` / `dynamic` |
> | `[number, string]` (tupla) | `(int, string)` (tupla) |
> | `readonly` | `readonly`, `init` e `record` |
>
> ```csharp
> var total = 10;          // int, inferido em tempo de compilação
> string? apelido = null;  // anulável: o compilador exige checagem
> int tamanho = apelido?.Length ?? 0; // os mesmos ?. e ?? do JavaScript
> ```
>
> Dois cuidados na fronteira entre os reinos: o `number` do TS não distingue inteiro de decimal (no C#, `decimal` é o tipo certo para dinheiro), e o C# serializa `enum` como número por padrão no JSON. Ambos voltam no Capítulo 22.

## Missões práticas

> [!MISSAO] Missão 6.1 — O inventário do aventureiro
> Crie o projeto `grimorio-ts` (como na seção "Preparando o laboratório") e o arquivo `src/inventario.ts` com:
>
> 1. Três variáveis anotadas (`nome: string`, `nivel: number`, `vivo: boolean`) e uma quarta, `ouro`, **sem** anotação (deixe o compilador inferir).
> 2. Um array `itens` de `string`, uma tupla `posicao` de `[number, number]` e um objeto `heroi` com `readonly id`, `nome` e `titulo?` opcional.
> 3. Três erros de propósito, um por vez: atribuir texto a `nivel`, dar `push` de um número em `itens` e reatribuir `heroi.id`. Leia cada mensagem e **comente** a linha em seguida.
>
> **Quando terminar:** `npx tsc --noEmit` não mostra nenhum erro e você consegue explicar, com as suas palavras, o que cada uma das três mensagens dizia. *Gabarito no Apêndice D.*

> [!MISSAO] Missão 6.2 — O registro da Guilda
> Em `src/guilda.ts`, modele e use os tipos abaixo:
>
> - `interface Usuario` (com `id`, `nome`, `email`, `ativo`) e `type Papel = "admin" | "editor" | "leitor"`.
> - `podeEditar(papel: Papel): boolean`, verdadeira para `admin` e `editor`.
> - `descreverId(id: number | string): string`: `"#42"` para número, texto em maiúsculas para string (use `typeof`).
> - `type Predicado = (u: Usuario) => boolean` e `filtrar(lista: Usuario[], regra: Predicado): Usuario[]`.
> - Uma lista com 3 usuários e a chamada de `filtrar` para obter só os ativos, com uma arrow function **sem anotar o parâmetro**.
>
> **Quando terminar:** o arquivo compila em `strict`; `podeEditar("dono")` é um erro de compilação (teste e comente); e a saída no console mostra os usuários ativos. *Gabarito no Apêndice D.*

> [!MISSAO] Missão 6.3 — O diário de batalha (desafio do chefe)
> Monte o `src/diario.ts` e um `tsconfig.json` com `strict`, `noUncheckedIndexedAccess` e `noImplicitReturns`. O diário deve conter:
>
> 1. Uma união discriminada `Evento`: `ataque` (`alvo`, `dano`), `cura` (`alvo`, `pontos`) e `derrota` (`alvo`).
> 2. `narrar(e: Evento): string`, com `switch` e checagem de exaustividade com `never`.
> 3. `resumir(eventos: Evento[])`, que devolve uma tupla `[danoTotal, curaTotal]`.
> 4. `type Resultado = { ok: true; valor: number } | { ok: false; erro: string }` e `dividir(a, b): Resultado` (erro quando `b` é zero), consumida com narrowing pelo campo `ok`.
> 5. `lerNumero(entrada: unknown): number`, que aceita `number`, converte `string` numérica e lança `Error` nos demais casos.
> 6. Um `main` que imprime a narração de 4 eventos, o resumo e o primeiro evento da lista, tratando o fato de que ele pode não existir.
>
> **Quando terminar:** (1) `npx tsc --noEmit` passa limpo; (2) não há nenhum `any` no código; (3) ao adicionar uma quarta variante (`fuga`) a `Evento`, o compilador acusa erro **somente** em `narrar`, e você o corrige tratando o caso; (4) `node dist/diario.js` imprime a narração e o resumo. *Gabarito no Apêndice D.*

> [!LOOT] Loot do Capítulo 6
> - TypeScript é JavaScript com tipos estáticos; o `tsc` confere e **apaga** os tipos. Dados de fora (API, JSON) não são validados por ele.
> - Anote parâmetros e retornos públicos; deixe a inferência cuidar do resto. `const` infere o valor exato, `let` generaliza.
> - `unknown` obriga a checar antes de usar; `any` desliga a proteção.
> - Arrays: `T[]` ou `Array<T>`. Tuplas fixam tipo e posição de cada elemento.
> - `interface` para formato de objetos, `type` para uniões, tuplas e derivados. A tipagem é estrutural: a forma basta.
> - Uniões (`A | B`) pedem *narrowing*. Em uniões discriminadas, o `never` no `default` garante que nenhum caso foi esquecido.
> - Prefira união de literais ou enum de string a números soltos. `as` e `!` são promessas, não conversões.
> - Escreva `"strict": true` no `tsconfig.json`, sempre.
>
> **Perguntas de revisão**
> 1. O que significa dizer que "os tipos são apagados" e que consequência isso tem para dados que vêm de uma API?
> 2. Qual a diferença prática entre `any` e `unknown`?
> 3. Como a checagem de exaustividade com `never` protege você quando uma variante nova é adicionada a uma união discriminada?

## Gabarito

### Missão 6.1

```ts
// src/inventario.ts
const nome: string = "Aldric";
let nivel: number = 7; // 'let', para o erro ser só de tipo
const vivo: boolean = true;
const ouro = 120; // inferido: number

const itens: string[] = ["espada", "poção"];
const posicao: [number, number] = [4, 9];
const heroi: { readonly id: number; nome: string; titulo?: string } = {
  id: 1,
  nome,
};

// Erro 1 (TS2322): o texto "sete" não é atribuível ao tipo 'number'.
// nivel = "sete";
// Erro 2 (TS2345): o argumento 42 é 'number', mas 'itens' guarda 'string'.
// itens.push(42);
// Erro 3 (TS2540): 'id' é somente leitura e não aceita nova atribuição.
// heroi.id = 2;

console.log(nome, nivel, vivo, ouro, itens, posicao, heroi);
```

Os três erros são, nesta ordem: tipo incompatível na atribuição, tipo incompatível em argumento e escrita em propriedade `readonly`. A variável `nivel` usa `let` de propósito: com `const`, o primeiro erro seria "não é possível reatribuir uma constante", outra lição.

### Missão 6.2

```ts
// src/guilda.ts
interface Usuario {
  id: number;
  nome: string;
  email: string;
  ativo: boolean;
}

type Papel = "admin" | "editor" | "leitor";

function podeEditar(papel: Papel): boolean {
  return papel === "admin" || papel === "editor";
}
// podeEditar("dono"); // erro: '"dono"' não é atribuível a 'Papel'

function descreverId(id: number | string): string {
  if (typeof id === "number") {
    return `#${id}`;
  }
  return id.toUpperCase();
}

type Predicado = (u: Usuario) => boolean;

function filtrar(lista: Usuario[], regra: Predicado): Usuario[] {
  const resultado: Usuario[] = [];
  for (const u of lista) {
    if (regra(u)) resultado.push(u);
  }
  return resultado;
}

const usuarios: Usuario[] = [
  { id: 1, nome: "Ana", email: "ana@guilda.dev", ativo: true },
  { id: 2, nome: "Bruno", email: "bruno@guilda.dev", ativo: false },
  { id: 3, nome: "Carla", email: "carla@guilda.dev", ativo: true },
];

const ativos = filtrar(usuarios, (u) => u.ativo); // u inferido: Usuario
console.log(ativos.map((u) => u.nome), podeEditar("editor"));
console.log(descreverId(42), descreverId("abc-9"));
```

O parâmetro `u` da arrow function não precisa de anotação: o tipo vem de `Predicado` (inferência contextual). `podeEditar("dono")` falha porque `"dono"` não pertence à união de literais.

### Missão 6.3

```json
{
  "compilerOptions": {
    "target": "ES2022",
    "module": "NodeNext",
    "strict": true,
    "noUncheckedIndexedAccess": true,
    "noImplicitReturns": true,
    "outDir": "dist",
    "rootDir": "src",
    "skipLibCheck": true
  },
  "include": ["src"]
}
```

```ts
// src/diario.ts
type Evento =
  | { tipo: "ataque"; alvo: string; dano: number }
  | { tipo: "cura"; alvo: string; pontos: number }
  | { tipo: "derrota"; alvo: string };

function narrar(e: Evento): string {
  switch (e.tipo) {
    case "ataque":
      return `${e.alvo} sofreu ${e.dano} de dano`;
    case "cura":
      return `${e.alvo} recuperou ${e.pontos} de vida`;
    case "derrota":
      return `${e.alvo} foi derrotado`;
    default: {
      const naoTratado: never = e; // erro aqui se surgir variante nova
      return naoTratado;
    }
  }
}

function resumir(eventos: Evento[]): [danoTotal: number, curaTotal: number] {
  let dano = 0;
  let cura = 0;
  for (const e of eventos) {
    if (e.tipo === "ataque") dano += e.dano;
    else if (e.tipo === "cura") cura += e.pontos;
  }
  return [dano, cura];
}

type Resultado = { ok: true; valor: number } | { ok: false; erro: string };

function dividir(a: number, b: number): Resultado {
  if (b === 0) return { ok: false, erro: "divisão por zero" };
  return { ok: true, valor: a / b };
}

function lerNumero(entrada: unknown): number {
  if (typeof entrada === "number") return entrada;
  if (typeof entrada === "string" && entrada.trim() !== "") {
    const n = Number(entrada);
    if (!Number.isNaN(n)) return n;
  }
  throw new Error(`Não é um número: ${String(entrada)}`);
}

function main(): void {
  const eventos: Evento[] = [
    { tipo: "ataque", alvo: "Goblin", dano: 12 },
    { tipo: "cura", alvo: "Aldric", pontos: 8 },
    { tipo: "ataque", alvo: "Orc", dano: 30 },
    { tipo: "derrota", alvo: "Orc" },
  ];
  eventos.forEach((e) => console.log(narrar(e)));

  const [dano, cura] = resumir(eventos);
  console.log(`Dano total: ${dano}, cura total: ${cura}`);

  const primeiro = eventos[0]; // Evento | undefined (noUncheckedIndexedAccess)
  console.log(primeiro ? narrar(primeiro) : "Sem eventos");

  const r = dividir(lerNumero("10"), lerNumero(4));
  console.log(r.ok ? `Resultado: ${r.valor}` : `Erro: ${r.erro}`);
}

main();
```

Ao incluir `| { tipo: "fuga"; alvo: string }` em `Evento`, o `e` do `default` deixa de ser `never` e o erro aparece só em `narrar`; a correção é um `case "fuga"`. Já `resumir` continua compilando de propósito: ele só se interessa por dois tipos e ignora o resto. O `eventos[0]` é `Evento | undefined` por causa do `noUncheckedIndexedAccess`, e o operador ternário faz o narrowing.
