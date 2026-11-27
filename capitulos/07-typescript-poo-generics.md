---
numero: 7
titulo: TypeScript — POO e Generics
subtitulo: Feitiços de tipagem avançada
---

> [!CONTO] A forja dos moldes
> No fundo da floresta mora um ferreiro que nunca faz a mesma espada duas vezes. Ele guarda **moldes**: um para a lâmina, outro para o escudo. Despeje ferro, bronze ou prata e a forma é sempre a mesma; muda só o metal. Os aprendizes que chegam à forja aprendem primeiro as **fichas de personagem** (as classes, que dizem quem é o Guerreiro e quem é o Mago) e depois o segredo do ferreiro: o molde que serve para qualquer metal.
>
> Esse molde, em TypeScript, chama-se **generic**. É o feitiço mais poderoso do capítulo, e o que sustenta quase tudo no Angular (`Observable<Usuario[]>`, `HttpClient`, `signal<number>`). Para encerrar, você descobre os **encantamentos** (os decorators) que o Angular usa em toda classe que escreve.

## O que você vai conquistar

- Modelar classes com modificadores de acesso, herança, `abstract` e `implements`.
- Escrever funções, interfaces e classes **genéricas**, com restrições (`extends`, `keyof`).
- Derivar tipos novos com *utility types* (`Partial`, `Omit`, `Pick`, `Record`...).
- Criar *type guards* para tratar com segurança dados que vêm de fora.
- Tipar código assíncrono e entender o que é, e por que o Angular usa, um decorator.

## Classes e modificadores de acesso

Uma **classe** é a ficha do personagem: define quais dados ele guarda (propriedades) e o que ele sabe fazer (métodos). O `new` cria uma instância. O TypeScript acrescenta o que o JavaScript não tem: tipos nos campos e **modificadores de acesso**.

```ts
interface Produto { id: number; nome: string; preco: number }

class Carrinho {
  private itens: Produto[] = [];  // só a própria classe enxerga
  readonly criadoEm = new Date(); // atribuído uma vez, nunca mais

  adicionar(produto: Produto): void {
    this.itens.push(produto);
  }

  get total(): number { // getter: lê-se como propriedade
    return this.itens.reduce((soma, p) => soma + p.preco, 0);
  }
}

const carrinho = new Carrinho();
carrinho.adicionar({ id: 1, nome: "Teclado", preco: 250 });
console.log(carrinho.total); // 250
// carrinho.itens;           // erro: 'itens' é privado
```

| Modificador | Quem acessa |
|---|---|
| `public` (padrão) | qualquer código |
| `protected` | a classe e suas subclasses |
| `private` | somente a própria classe |
| `readonly` | leitura livre; escrita só no construtor ou na declaração |

> [!CUIDADO] `private` do TypeScript é só uma placa
> Os modificadores existem **apenas em tempo de compilação**: no JavaScript gerado, um campo `private` é uma propriedade comum, acessível por quem ignorar o compilador. Privacidade de verdade, em tempo de execução, é a sintaxe nativa `#campo` (ES2022). Outro tropeço clássico: com `strict`, todo campo de classe precisa de valor inicial ou de atribuição no construtor (`strictPropertyInitialization`).

## Herança, `abstract` e `implements`

**Herança** (`extends`) permite que uma classe reaproveite outra. Uma classe **abstrata** é um molde incompleto: não pode ser instanciada e obriga as filhas a implementarem certos métodos. Já `implements` assina um **contrato**: a classe promete ter os membros de uma interface. Repare também no atalho do construtor (*parameter properties*): `public readonly id: number` declara o campo e já o preenche. O salário ficou de fora do atalho de propósito: como precisa ser validado antes de ser guardado, o campo é declarado à parte e atribuído no corpo do construtor.

```ts
interface Notificavel {
  notificar(mensagem: string): void;
}

abstract class Funcionario {
  private _salario: number; // fora do atalho: validado antes de guardar

  constructor(
    public readonly id: number,
    protected nome: string,
    salarioBase: number,
  ) {
    if (salarioBase <= 0) throw new Error("O salário deve ser positivo");
    this._salario = salarioBase;
  }

  get salario(): number {
    return this._salario;
  }

  abstract calcularBonus(): number; // cada filha implementa

  descrever(): string { // método concreto, herdado por todas
    return `${this.nome} (R$ ${this.salario})`;
  }
}

class Gerente extends Funcionario implements Notificavel {
  constructor(
    id: number,
    nome: string,
    salarioBase: number,
    public departamento: string,
  ) {
    super(id, nome, salarioBase); // obrigatório: constrói a base primeiro
  }

  override calcularBonus(): number {
    return this.salario * 0.2;
  }

  notificar(mensagem: string): void {
    console.log(`[${this.departamento}] ${mensagem}`);
  }
}

class Desenvolvedor extends Funcionario {
  override calcularBonus(): number {
    return this.salario * 0.1;
  }
}
```

O resultado é **polimorfismo**: tratar objetos diferentes pela mesma interface.

```ts
const equipe: Funcionario[] = [
  new Gerente(1, "Marina", 9500, "Arsenal"),
  new Desenvolvedor(2, "Tiago", 6500),
];
const bonus = equipe.reduce((soma, f) => soma + f.calcularBonus(), 0);
console.log(bonus); // 2550 (1900 da gerente + 650 do desenvolvedor)
// new Funcionario(3, "X", 1000); // erro: classe abstrata
```

A palavra `override` (opcional, mas recomendada; a opção `noImplicitOverride` a exige) acusa erro se o método da base for renomeado e a filha ficar "órfã". Você vai ver `implements OnInit` em quase todo componente Angular: é exatamente este contrato, checado na compilação (Capítulo 10).

> [!DICA] Prefira composição à herança
> Hierarquias profundas (`A extends B extends C`) viram labirintos. No mercado, a regra é: herança para "é um" estável e raso, composição ("tem um") para o resto. No Angular você compõe: um componente *recebe* serviços por injeção de dependência (Capítulo 12), e quase nunca estende outro componente.

## Generics

Imagine uma função que sorteia um item de dentro de um baú. Com `any`, ela funciona para tudo, mas o resultado perde a identidade:

```ts
function sortearAny(bau: any[]): any {
  return bau[Math.floor(Math.random() * bau.length)];
}
const x = sortearAny(["poção", "mapa"]); // x: any. Adeus, proteção
```

O **generic** resolve isso com um **parâmetro de tipo**: um espaço reservado, como o molde do ferreiro, que o compilador preenche a cada uso. Por convenção, ele se chama `T` (de *Type*), ou `TData`, `K`, `V` quando há mais de um.

```ts
function sortear<T>(bau: T[]): T | undefined {
  if (bau.length === 0) return undefined; // baú vazio: nada a sortear
  return bau[Math.floor(Math.random() * bau.length)];
}

const arma = sortear(["espada", "arco", "cajado"]); // string | undefined
const dado = sortear([4, 6, 8, 12, 20]);            // number | undefined
const nada = sortear<boolean>([]);                  // T informado à mão
```

Normalmente você nem escreve o `<number>`: o compilador **infere** `T` pelo argumento. Informar à mão (`<boolean>`) só é preciso quando não há argumento de onde inferir: sem ele, a lista vazia `[]` faria o compilador concluir `T = never`. Leia `<T>` como "para algum tipo T, que eu descubro no uso".

Pode haver vários parâmetros de tipo, e é aí que os generics brilham: eles **relacionam** o que entra com o que sai. A função abaixo tem a assinatura do `map` dos arrays:

```ts
function mapear<TEntrada, TSaida>(
  lista: TEntrada[],
  transformar: (item: TEntrada) => TSaida,
): TSaida[] {
  return lista.map(transformar);
}

const nomes = mapear([{ id: 1, nome: "Ana" }], (u) => u.nome); // string[]
const tamanhos = mapear(nomes, (n) => n.length);               // number[]
```

### Interfaces e tipos genéricos

O mesmo vale para formas de dados. A interface abaixo, um envelope de resposta de API, é um clássico para entender generics:

```ts
interface RespostaAPI<TData> {
  status: number;
  mensagem: string;
  dados: TData;
}

type UsuarioResumo = { id: number; nome: string };

const achado: RespostaAPI<UsuarioResumo> = {
  status: 200,
  mensagem: "Encontrado",
  dados: { id: 7, nome: "Elora" },
};

const abertas: RespostaAPI<string[]> = {
  status: 200,
  mensagem: "Duas missões abertas",
  dados: ["Escoltar a caravana", "Limpar a cripta"],
};
```

O mesmo envelope serve a `UsuarioResumo` e a `string[]`: só o `TData` muda.

Um aviso de mercado: esse "envelope" é **didático**. Numa API REST de verdade, o status vai no protocolo HTTP e o corpo traz o dado direto (o Capítulo 22 compara as duas abordagens). O genérico que você *de fato* verá o tempo todo é o da paginação:

```ts
export interface PagedResult<T> {
  itens: T[];
  total: number;
  pagina: number;
  tamanho: number;
}
// uso: PagedResult<Usuario> (a mesma ideia do C#: PagedResult<UsuarioDto>)
```

### Restrições com `extends`

Às vezes `T` não pode ser *qualquer* coisa. Uma restrição (*constraint*) diz "qualquer tipo, desde que tenha estes membros". Aqui, `extends` não significa herança, e sim "satisfaz o contrato":

```ts
interface ComId { id: number }

class Repositorio<T extends ComId> {
  private itens = new Map<number, T>();

  salvar(item: T): void {
    this.itens.set(item.id, item);
  }

  buscarPorId(id: number): T | undefined {
    return this.itens.get(id);
  }

  listar(): T[] {
    return [...this.itens.values()];
  }
}

const usuarios = new Repositorio<Usuario>();
usuarios.salvar({ id: 1, nome: "Ana", email: "a@guilda.dev", ativo: true });
const ana = usuarios.buscarPorId(1); // Usuario | undefined
// usuarios.salvar({ nome: "sem id" }); // erro: falta o 'id'
```

Sem a restrição, `item.id` não compilaria, porque `T` poderia ser um tipo sem `id`. Com ela, o mesmo `Repositorio` serve para `Usuario`, `Produto` e qualquer coisa que tenha `id`. (Esse é o embrião do padrão *Repository*, que o Capítulo 25 aprofunda.) Note também que `Map<number, T>` já é um generic embutido, com *dois* parâmetros de tipo.

### Valores padrão e bom senso

Parâmetros de tipo aceitam valor padrão: `interface Resposta<T = unknown> { dados: T }` permite escrever `Resposta` sem argumento. E uma regra de ouro contra o exagero: **se `T` aparece só uma vez na assinatura, provavelmente você não precisa de generic**. Ele existe para *relacionar* tipos (o que entra com o que sai); sem relação, um tipo comum resolve.

> [!DICA] Você já usa generics há tempos
> `Array<number>`, `Promise<Todo[]>`, `Map<string, number>` e, no Angular, `Observable<Usuario[]>`, `EventEmitter<string>`, `signal<number>(0)` e `http.get<Usuario[]>(url)` são todos genéricos. Quando ler `Algo<Tipo>`, pense "uma coisa do tipo Algo, que lida com Tipo". Essa leitura resolve 90% da confusão.

## keyof, typeof e tipos mapeados

O operador **`keyof`** extrai as chaves de um tipo como uma união de literais; o acesso indexado `T["chave"]` extrai o tipo de uma propriedade; e o **`typeof`**, em posição de tipo, captura o tipo de um valor existente:

```ts
type ChaveUsuario = keyof Usuario;  // "id" | "nome" | "email" | "ativo"
type TipoNome = Usuario["nome"];    // string

const padrao = { tema: "escuro", itensPorPagina: 10 };
type Config = typeof padrao;        // { tema: string; itensPorPagina: number }

const PAPEIS = ["admin", "editor", "leitor"] as const; // 'as const': fixa
type Papel = (typeof PAPEIS)[number]; // "admin" | "editor" | "leitor"

function obterCampo<T, K extends keyof T>(objeto: T, chave: K): T[K] {
  return objeto[chave];
}
const nome = obterCampo({ id: 1, nome: "Ana" }, "nome"); // string
// obterCampo({ id: 1, nome: "Ana" }, "idade"); // erro: chave inexistente
```

Em `obterCampo`, `K extends keyof T` garante que só chaves reais são aceitas, e `T[K]` devolve o tipo exato daquele campo: três tipos relacionados, o caso de uso ideal de generics. Já o *tipo mapeado* é o laço `for` do mundo dos tipos: percorre as chaves e as transforma. É assim que se constrói, do zero, o primeiro dos utility types:

```ts
type Opcional<T> = { [K in keyof T]?: T[K] }; // idêntico ao Partial<T>
```

## Utility types

O TypeScript traz uma caixa de ferramentas pronta, construída com generics, `keyof` e tipos mapeados, para **derivar tipos de outros tipos** em vez de copiar e colar:

| Utility type | O que faz |
|---|---|
| `Partial<T>` | todas as propriedades de `T` viram opcionais |
| `Required<T>` | todas viram obrigatórias |
| `Readonly<T>` | todas viram somente leitura |
| `Pick<T, K>` | mantém só as chaves `K` |
| `Omit<T, K>` | remove as chaves `K` |
| `Record<K, V>` | objeto com chaves `K` e valores `V` |
| `NonNullable<T>` | remove `null` e `undefined` de `T` |
| `ReturnType<F>` | tipo de retorno da função `F` |
| `Awaited<T>` | tipo "desembrulhado" de uma `Promise` |

```ts
type CriarUsuario = Omit<Usuario, "id" | "ativo">;   // o que o form envia
type AtualizarUsuario = Partial<CriarUsuario>;       // PATCH: só o que mudou
type ResumoUsuario = Pick<Usuario, "id" | "nome">;   // para listas
type Estoque = Record<string, number>;               // dicionário
```

A vantagem é a **fonte única da verdade**: se `Usuario` ganhar um campo `telefone`, `ResumoUsuario` e `Estoque` nem notam, e `CriarUsuario` herda o campo automaticamente. É por isso que o `CriarUsuario` do livro todo é um `Omit`, e não uma interface copiada.

## Type guards

No Capítulo 6 você estreitou tipos com `typeof`, `in` e `instanceof`. O `instanceof` vale para suas classes: `if (f instanceof Gerente)` libera `f.departamento`. Mas e quando o dado vem de fora, como um JSON, e o compilador só enxerga `unknown`? Você escreve o seu próprio **type guard**: uma função cujo retorno é um *predicado de tipo* (`valor is Tipo`):

```ts
function ehUsuario(valor: unknown): valor is Usuario {
  if (typeof valor !== "object" || valor === null) return false;
  const v = valor as Record<string, unknown>;
  return (
    typeof v["id"] === "number" &&
    typeof v["nome"] === "string" &&
    typeof v["email"] === "string" &&
    typeof v["ativo"] === "boolean"
  );
}

const dados: unknown = JSON.parse('{"id":1,"nome":"Ana","email":"a@b.c"}');
if (ehUsuario(dados)) {
  console.log(dados.nome); // aqui, dados é Usuario
} else {
  console.log("Formato inválido"); // faltou 'ativo': caiu aqui
}
```

> [!CUIDADO] O compilador confia na sua palavra
> Um type guard é uma promessa: se ele devolver `true` para algo que não é `Usuario`, nada o impede. Teste-o como qualquer outra função. Para payloads grandes, o mercado usa bibliotecas de validação de esquema (como a Zod), que geram o tipo e o validador juntos. Existem ainda as *assertion functions* (`asserts valor is Tipo`), que lançam erro em vez de devolver booleano.

## Módulos: import e export

Cada arquivo com `import` ou `export` é um **módulo**, com escopo próprio. Você já conhece a sintaxe do ES6 (Capítulo 4); o TypeScript acrescenta que **tipos também se exportam**, e que existe o `import type`, que importa só tipos e some por completo do JavaScript gerado:

```ts
// src/magias/feitico.ts
export interface Feitico {
  nome: string;
  custoMana: number;
}
export type Escola = "Fogo" | "Gelo" | "Cura";

// src/torre.ts
import type { Feitico, Escola } from "./magias/feitico";

const bola: Feitico = { nome: "Bola de Fogo", custoMana: 30 };
const escola: Escola = "Fogo";
```

Prefira **exports nomeados** (`export class X`) a `export default`: o nome fica consistente em todo o projeto e o autocompletar de imports funciona melhor, e é o que o Angular faz. Para organizar pastas grandes, usa-se um *barrel*: um `index.ts` que reexporta o conteúdo da pasta (`export * from "./usuario"`), permitindo importar tudo de um lugar só.

## Async/await tipado

Uma função `async` **sempre** devolve uma `Promise`, e o `T` de `Promise<T>` é o tipo do valor que ela resolve:

```ts
// API pública de testes (JSONPlaceholder): devolve tarefas em inglês
interface Todo {
  userId: number;
  id: number;
  title: string;
  completed: boolean;
}

async function buscarTodos(usuarioId: number): Promise<Todo[]> {
  const base = "https://jsonplaceholder.typicode.com/todos";
  const resposta = await fetch(`${base}?userId=${usuarioId}`);
  if (!resposta.ok) {
    throw new Error(`Falha ao carregar tarefas: HTTP ${resposta.status}`);
  }
  const todos: Todo[] = await resposta.json(); // json() devolve any!
  return todos;
}

async function resumir(): Promise<void> {
  try {
    const todos = await buscarTodos(1);
    const feitas = todos.filter((t) => t.completed).length;
    console.log(`${feitas} de ${todos.length} tarefas concluídas`);
  } catch (erro) {
    console.error(erro);
  }
}

resumir();
```

Veja a pegadinha: `resposta.json()` devolve `any`, então a anotação `Todo[]` é a **sua promessa** de que a API respeita o contrato. Se a API mudar, o TypeScript não vai saber. Um generic embrulha esse padrão de forma reutilizável, e é exatamente a ideia do `http.get<T>()` do Angular (Capítulo 16):

```ts
async function obterJson<T>(url: string): Promise<T> {
  const resposta = await fetch(url);
  if (!resposta.ok) throw new Error(`HTTP ${resposta.status}`);
  return (await resposta.json()) as T;
}

async function main(): Promise<void> {
  const url = "https://jsonplaceholder.typicode.com/todos?userId=2";
  const todos = await obterJson<Todo[]>(url); // Todo[]
  console.log(todos.length);
}

type TodosCarregados = Awaited<ReturnType<typeof buscarTodos>>; // Todo[]
```

Aqui `T` aparece só no retorno, a exceção honesta à regra do "uma vez só": ele é uma asserção disfarçada. Quando o dado importa de verdade, combine o generic com um type guard como o `ehUsuario`.

## Decorators

Um **decorator** é uma função aplicada com `@` sobre uma classe, método ou propriedade, para **anotá-la ou modificá-la**. Pense num encantamento: o ferreiro forja a espada comum e o mago pendura um `@Fogo` nela, sem refazer a lâmina. Quem vem do C# reconhece a ideia: o atributo `[HttpGet]` sobre um método cumpre papel parecido (veja a Pedra de Roseta).

O Angular os usa em toda parte: `@Component`, `@Injectable`, `@NgModule`, `@Directive` e `@Pipe` decoram classes; `@Input()`, `@Output()` e `@ViewChild()` decoram propriedades. O `@Component({...})` é um **decorator factory**: uma função que recebe a configuração e *devolve* o decorator. No build, o compilador do Angular lê esses metadados e gera o código de que o framework precisa. Você vai **usar** decorators todo dia e **escrever** o seu raramente, mas precisa entender o que está vendo:

```ts
function Etiqueta(texto: string) {
  return function (_alvo: Function, contexto: ClassDecoratorContext) {
    console.log(`${texto}: ${String(contexto.name)}`);
  };
}

@Etiqueta("Registrada") // factory: chama-se Etiqueta(...) e aplica o resultado
class Guerreiro {}      // ao definir a classe, imprime "Registrada: Guerreiro"
```

Um decorator de **método** recebe o método original e devolve um substituto. O exemplo clássico é o log, e olhe os generics trabalhando:

```ts
function logar<This, Args extends unknown[], Ret>(
  metodo: (this: This, ...args: Args) => Ret,
  contexto: ClassMethodDecoratorContext<
    This,
    (this: This, ...args: Args) => Ret
  >,
) {
  const nome = String(contexto.name);
  return function (this: This, ...args: Args): Ret {
    console.log(`-> ${nome}(${args.join(", ")})`);
    return metodo.call(this, ...args);
  };
}

class Calculadora {
  @logar
  somar(a: number, b: number): number {
    return a + b;
  }
}
new Calculadora().somar(2, 3); // imprime "-> somar(2, 3)"
```

### Duas gerações de decorators

Aqui mora uma confusão real. Existem **duas** implementações, com assinaturas diferentes e **incompatíveis** entre si:

| | Decorators padrão (TS 5.0+) | `experimentalDecorators` |
|---|---|---|
| Ativação | já ligados, sem flag | `"experimentalDecorators": true` |
| Assinatura | `(valor, contexto)` | `(alvo, chave, descritor)` |
| Parâmetros | não suportam | suportam (`@Inject()`) |
| Quem usa | código novo, padrão ECMAScript | projetos Angular (hoje) |

O código acima usa os decorators padrão e **não compila** num tsconfig com `experimentalDecorators` ligado, que é o caso dos projetos Angular gerados pelo CLI. Não há problema: os decorators do Angular (`@Component` e companhia) são do framework e funcionam em qualquer caso. Só se você for *escrever o seu* é preciso conferir qual dos modos o `tsconfig.json` do projeto usa. Repare ainda que o Angular moderno reduz os decorators de membros, trocando `@Input()` e `@Output()` por funções (`input()`, `output()`, `inject()`, Capítulo 9), mas os de classe continuam.

> [!ROSETA] Pedra de Roseta: POO, generics e `Task<T>` em C#
> Aqui o TypeScript e o C# são quase gêmeos. Veja o mapa:
>
> | Mundo TS/Angular | Mundo C#/.NET |
> |---|---|
> | `class A extends B implements I` | `class A : B, I` |
> | `abstract class` + `abstract metodo()` | `abstract class` + `abstract` / `override` |
> | `public` é o padrão nos membros | `private` é o padrão nos membros |
> | `get salario()` | propriedade `{ get; }` |
> | `Repositorio<T extends ComId>` | `Repositorio<T> where T : IComId` |
> | `Promise<T>` e `async` | `Task<T>` e `async` |
> | decorator `@Component(...)` | atributo `[HttpGet]` |
>
> O mesmo exemplo `Funcionario`/`Gerente`, em C# (o Capítulo 18 aprofunda):
>
> ```csharp
> public abstract class Funcionario
> {
>     public int Id { get; }
>     protected string Nome { get; }
>     public decimal Salario { get; }
>
>     protected Funcionario(int id, string nome, decimal salario)
>     {
>         ArgumentOutOfRangeException.ThrowIfNegativeOrZero(salario);
>         (Id, Nome, Salario) = (id, nome, salario);
>     }
>
>     public abstract decimal CalcularBonus();
> }
>
> public class Gerente : Funcionario
> {
>     public string Departamento { get; }
>
>     public Gerente(int id, string nome, decimal salario, string depto)
>         : base(id, nome, salario) => Departamento = depto;
>
>     public override decimal CalcularBonus() => Salario * 0.2m;
> }
> ```
>
> E os generics com restrição e `Task<T>`:
>
> ```csharp
> public interface IComId { int Id { get; } }
>
> public class Repositorio<T> where T : IComId
> {
>     private readonly Dictionary<int, T> _itens = new();
>     public void Salvar(T item) => _itens[item.Id] = item;
>     public T? BuscarPorId(int id) => _itens.GetValueOrDefault(id);
> }
>
> // async Task<List<Todo>> BuscarTodosAsync(int usuarioId) { ... }
> ```
>
> Uma diferença de fundo: um atributo C# é só **metadado**, lido depois por frameworks via *reflection*, sem executar código; já o decorator do TypeScript é uma **função** que roda ao definir a classe.

## Missões práticas

> [!MISSAO] Missão 7.1 — A forja de funcionários
> No projeto `grimorio-ts` do capítulo anterior, crie `src/forja.ts` com a classe abstrata `Funcionario` (campos `id`, `nome` e `salario`, método abstrato `calcularBonus()` e método concreto `descrever()`), as subclasses `Gerente` (com `departamento`, bônus de 20%) e `Desenvolvedor` (bônus de 10%), e um array `Funcionario[]` com três pessoas.
>
> **Quando terminar:** (1) o programa imprime o total de bônus da equipe; (2) usando `instanceof Gerente`, ele imprime o departamento apenas dos gerentes; (3) `new Funcionario(...)` é um erro de compilação (teste e comente); (4) `nome` declarado `protected` não pode ser lido de fora da classe. *Gabarito no Apêndice D.*

> [!MISSAO] Missão 7.2 — O repositório universal
> Crie `src/repositorio.ts` com `interface ComId { id: number }` e a classe `Repositorio<T extends ComId>` com os métodos `salvar`, `buscarPorId`, `remover` (devolve `boolean`), `listar` e `paginar(pagina: number, tamanho: number): PagedResult<T>`. Inclua ainda `atualizar(id: number, mudancas: Partial<Omit<T, "id">>): T | undefined`. Use-o com `Usuario` e com `Produto`.
>
> **Quando terminar:** (1) `Repositorio<Usuario>` e `Repositorio<Produto>` funcionam sem `any`; (2) `paginar(2, 2)` numa lista de 5 itens devolve 2 itens, `total: 5`, `pagina: 2`; (3) `atualizar(1, { id: 9 })` não compila; (4) salvar um objeto sem `id` não compila. *Gabarito no Apêndice D.*

> [!MISSAO] Missão 7.3 — A forja de contratos (desafio do chefe)
> Monte `src/cliente.ts`, um cliente de API **simulado** (sem rede), usando tudo do capítulo:
>
> 1. `simularRede<T>(dados: T): Promise<unknown>`: faz `JSON.stringify` e `JSON.parse` dentro de uma `Promise` (simula a viagem pelo fio; o resultado volta como `unknown`).
> 2. O guard `ehUsuario(valor: unknown): valor is Usuario`.
> 3. Uma classe `ClienteUsuarios` com `buscarPorId(id)`, `criar(dados: CriarUsuario)` e `atualizar(id, mudancas: Partial<CriarUsuario>)`, todos devolvendo `Promise<Usuario>`; cada um passa a resposta por `simularRede` e valida com `ehUsuario`, rejeitando com `Error` se o formato for inválido.
> 4. Um decorator de método `@logar` (versão padrão do TS 5) em todos os métodos do cliente, que também imprima o tempo gasto.
> 5. Um `main` que cria um usuário, busca-o, atualiza o nome e tenta validar um objeto inválido.
>
> **Quando terminar:** (1) `npx tsc --noEmit` passa em `strict`, sem `any`; (2) a saída mostra as linhas `->` do decorator para cada chamada; (3) `atualizar(1, { ativo: true })` **não compila** (porque `CriarUsuario` não tem `ativo`); (4) um payload inválido rejeita a `Promise` com uma mensagem clara. *Gabarito no Apêndice D.*

> [!LOOT] Loot do Capítulo 7
> - Classes têm `public`, `protected`, `private` e `readonly`; no TypeScript, são checagens de compilação (para privacidade real, `#campo`).
> - `abstract` define moldes incompletos; `implements` assina contratos; `override` protege contra renomeações. Prefira composição à herança.
> - Generics (`<T>`) **relacionam** tipos: o que entra com o que sai. O compilador infere `T` pelo uso.
> - `T extends Contrato` restringe; `K extends keyof T` garante chaves reais e `T[K]` devolve o tipo certo.
> - Utility types (`Partial`, `Omit`, `Pick`, `Record`...) derivam tipos a partir de uma fonte única.
> - Type guards (`valor is Tipo`) estreitam dados externos, mas dependem da sua honestidade. Tipos não validam o que chega da rede.
> - `async` devolve `Promise<T>`; `json()` devolve `any`, e a anotação é uma promessa.
> - Decorators são funções com `@`; existem duas gerações incompatíveis (padrão do TS 5 e `experimentalDecorators`, usada nos projetos Angular).
>
> **Perguntas de revisão**
> 1. Por que `function sortear<T>(bau: T[]): T | undefined` é melhor que a versão com `any`?
> 2. Qual a diferença entre `Omit<Usuario, "id">` e uma interface nova copiada do `Usuario` sem o `id`? Quando isso importa?
> 3. Por que o Angular precisa de decorators, e por que um decorator escrito para o padrão do TS 5 pode não compilar num projeto Angular?

## Gabarito

### Missão 7.1

```ts
// src/forja.ts
abstract class Funcionario {
  private _salario: number;

  constructor(
    public readonly id: number,
    protected nome: string,
    salarioBase: number,
  ) {
    if (salarioBase <= 0) throw new Error("O salário deve ser positivo");
    this._salario = salarioBase;
  }

  get salario(): number {
    return this._salario;
  }

  abstract calcularBonus(): number;

  descrever(): string {
    return `${this.nome} (R$ ${this.salario})`;
  }
}

class Gerente extends Funcionario {
  constructor(
    id: number,
    nome: string,
    salarioBase: number,
    public departamento: string,
  ) {
    super(id, nome, salarioBase);
  }

  override calcularBonus(): number {
    return this.salario * 0.2;
  }
}

class Desenvolvedor extends Funcionario {
  override calcularBonus(): number {
    return this.salario * 0.1;
  }
}

const equipe: Funcionario[] = [
  new Gerente(1, "Marina", 9500, "Arsenal"),
  new Desenvolvedor(2, "Tiago", 6500),
  new Gerente(3, "Otávio", 8000, "Taverna"),
];

const totalBonus = equipe.reduce((s, f) => s + f.calcularBonus(), 0);
console.log(`Bônus total: R$ ${totalBonus}`); // 4150

for (const f of equipe) {
  if (f instanceof Gerente) {
    console.log(`${f.descrever()} gerencia ${f.departamento}`);
  }
}
// new Funcionario(4, "X", 1000); // erro: classe abstrata
// equipe[0].nome;                // erro: 'nome' é protected
```

`instanceof` estreita `f` de `Funcionario` para `Gerente`, liberando `departamento`. O bônus total é 1900 + 650 + 1600 = 4150.

### Missão 7.2

```ts
// src/repositorio.ts
interface ComId { id: number }

interface PagedResult<T> {
  itens: T[];
  total: number;
  pagina: number;
  tamanho: number;
}

class Repositorio<T extends ComId> {
  private itens = new Map<number, T>();

  salvar(item: T): void {
    this.itens.set(item.id, item);
  }

  buscarPorId(id: number): T | undefined {
    return this.itens.get(id);
  }

  remover(id: number): boolean {
    return this.itens.delete(id);
  }

  listar(): T[] {
    return [...this.itens.values()];
  }

  atualizar(id: number, mudancas: Partial<Omit<T, "id">>): T | undefined {
    const atual = this.itens.get(id);
    if (!atual) return undefined;
    const novo = { ...atual, ...mudancas };
    this.itens.set(id, novo);
    return novo;
  }

  paginar(pagina: number, tamanho: number): PagedResult<T> {
    const todos = this.listar();
    const inicio = (pagina - 1) * tamanho;
    return {
      itens: todos.slice(inicio, inicio + tamanho),
      total: todos.length,
      pagina,
      tamanho,
    };
  }
}

interface Usuario { id: number; nome: string; email: string; ativo: boolean }
interface Produto { id: number; nome: string; preco: number }

const usuarios = new Repositorio<Usuario>();
const produtos = new Repositorio<Produto>();
for (let i = 1; i <= 5; i++) {
  usuarios.salvar({ id: i, nome: `U${i}`, email: `u${i}@g.dev`, ativo: true });
  produtos.salvar({ id: i, nome: `P${i}`, preco: i * 10 });
}

console.log(usuarios.paginar(2, 2)); // 2 itens, total 5, pagina 2
console.log(produtos.atualizar(1, { preco: 99 }));
// usuarios.atualizar(1, { id: 9 }); // erro: 'id' foi removido pelo Omit
// usuarios.salvar({ nome: "x" });   // erro: falta 'id'
```

`Partial<Omit<T, "id">>` aceita qualquer subconjunto dos campos, exceto o `id`. A restrição `T extends ComId` garante `item.id` dentro da classe.

### Missão 7.3

```ts
// src/cliente.ts
interface Usuario { id: number; nome: string; email: string; ativo: boolean }
type CriarUsuario = Omit<Usuario, "id" | "ativo">;

function logar<This, Args extends unknown[], Ret>(
  metodo: (this: This, ...args: Args) => Ret,
  contexto: ClassMethodDecoratorContext<
    This,
    (this: This, ...args: Args) => Ret
  >,
) {
  const nome = String(contexto.name);
  return function (this: This, ...args: Args): Ret {
    const texto = args.map((a) => JSON.stringify(a)).join(", ");
    console.log(`-> ${nome}(${texto})`);
    const inicio = Date.now();
    const fim = () => console.log(`<- ${nome}: ${Date.now() - inicio}ms`);
    const resultado = metodo.call(this, ...args);
    if (resultado instanceof Promise) {
      // devolve a promise encadeada: o erro continua chegando a quem chamou
      return resultado.finally(fim) as Ret;
    }
    fim();
    return resultado;
  };
}

function ehUsuario(valor: unknown): valor is Usuario {
  if (typeof valor !== "object" || valor === null) return false;
  const v = valor as Record<string, unknown>;
  return (
    typeof v["id"] === "number" &&
    typeof v["nome"] === "string" &&
    typeof v["email"] === "string" &&
    typeof v["ativo"] === "boolean"
  );
}

async function simularRede<T>(dados: T): Promise<unknown> {
  return JSON.parse(JSON.stringify(dados));
}

async function validar(bruto: unknown): Promise<Usuario> {
  if (!ehUsuario(bruto)) {
    throw new Error("Resposta fora do contrato de Usuario");
  }
  return bruto;
}

class ClienteUsuarios {
  private base: Usuario[] = [];
  private proximoId = 1;

  @logar
  async criar(dados: CriarUsuario): Promise<Usuario> {
    const novo: Usuario = { id: this.proximoId++, ativo: true, ...dados };
    this.base.push(novo);
    return validar(await simularRede(novo));
  }

  @logar
  async buscarPorId(id: number): Promise<Usuario> {
    const achado = this.base.find((u) => u.id === id);
    if (!achado) throw new Error(`Usuario ${id} não existe`);
    return validar(await simularRede(achado));
  }

  @logar
  async atualizar(
    id: number,
    mudancas: Partial<CriarUsuario>,
  ): Promise<Usuario> {
    const indice = this.base.findIndex((u) => u.id === id);
    const atual = this.base[indice];
    if (!atual) throw new Error(`Usuario ${id} não existe`);
    this.base[indice] = { ...atual, ...mudancas };
    return validar(await simularRede(this.base[indice]));
  }
}

async function main(): Promise<void> {
  const cliente = new ClienteUsuarios();
  const ana = await cliente.criar({ nome: "Ana", email: "ana@guilda.dev" });
  console.log(await cliente.buscarPorId(ana.id));
  console.log(await cliente.atualizar(ana.id, { nome: "Ana Maria" }));
  // cliente.atualizar(1, { ativo: true }); // erro: 'ativo' não existe

  try {
    // payload fora do contrato: id é texto e falta o resto
    await validar(await simularRede({ id: "um", nome: "Fantasma" }));
  } catch (erro) {
    if (erro instanceof Error) console.log(`Falhou: ${erro.message}`);
  }
}

main();
```

O generic do `logar` preserva os tipos de parâmetros e retorno do método decorado. O `Partial<CriarUsuario>` impede campos que o cliente não pode alterar, e o `ehUsuario` é a barreira entre o `unknown` que "veio da rede" e o `Usuario` tipado.
