---
apendice: B
titulo: Cheatsheets
subtitulo: As colas do aventureiro, para consulta rápida
---

Folhas de consulta para quando você sabe *o que* quer fazer e só precisa lembrar *como* se escreve.

## HTTP: métodos e status codes

| Método | Uso | Idempotente? |
|---|---|---|
| `GET` | ler um recurso | sim |
| `POST` | criar um recurso / disparar uma ação | não |
| `PUT` | substituir um recurso inteiro | sim |
| `PATCH` | alterar parte de um recurso | depende |
| `DELETE` | remover um recurso | sim |

| Código | Significado | Quando usar |
|---|---|---|
| `200 OK` | deu certo | leituras e atualizações com corpo |
| `201 Created` | recurso criado | `POST` bem-sucedido (com `Location`) |
| `204 No Content` | deu certo, sem corpo | `PUT`/`DELETE` bem-sucedidos |
| `400 Bad Request` | requisição malformada ou inválida | validação falhou |
| `401 Unauthorized` | não autenticado | token ausente ou inválido |
| `403 Forbidden` | autenticado, mas sem permissão | falta de papel/política |
| `404 Not Found` | recurso não existe | id inexistente |
| `409 Conflict` | conflito com o estado atual do recurso | recurso já existe, versão desatualizada (algumas APIs o usam para e-mail duplicado; a Guilda usa `400` com erro no campo) |
| `500 Internal Server Error` | falha inesperada no servidor | exceção não tratada |

## CSS: Flexbox e Grid

| Flexbox (no contêiner) | Efeito |
|---|---|
| `display: flex` | ativa o modelo flexível |
| `flex-direction: row \| column` | define o eixo principal |
| `justify-content` | alinha no eixo **principal** (`flex-start`, `center`, `space-between`…) |
| `align-items` | alinha no eixo **cruzado** (`stretch`, `center`, `flex-end`…) |
| `flex-wrap: wrap` | permite quebrar linha |
| `gap` | espaçamento entre itens |

| Flexbox (no item) | Efeito |
|---|---|
| `flex: 1` | ocupa o espaço disponível proporcionalmente |
| `align-self` | alinhamento individual no eixo cruzado |
| `order` | muda a ordem visual |

| Grid | Efeito |
|---|---|
| `display: grid` | ativa o grid |
| `grid-template-columns: repeat(3, 1fr)` | três colunas iguais |
| `repeat(auto-fit, minmax(250px, 1fr))` | colunas responsivas automáticas |
| `grid-template-areas` + `grid-area` | layout por áreas nomeadas |
| `gap` | espaçamento entre linhas e colunas |

## JavaScript: arrays e assincronismo

| Método | Retorna | Muta o original? |
|---|---|---|
| `map(fn)` | novo array transformado | não |
| `filter(fn)` | novo array com os aprovados | não |
| `find(fn)` | primeiro item que passa (ou `undefined`) | não |
| `some(fn)` / `every(fn)` | `boolean` | não |
| `reduce(fn, inicial)` | um único valor acumulado | não |
| `forEach(fn)` | nada | não |
| `includes(x)` | `boolean` | não |
| `slice(i, j)` | cópia de um trecho | não |
| `push` / `pop` / `shift` / `unshift` | tamanho / item removido | **sim** |
| `splice(i, n)` | itens removidos | **sim** |
| `sort(fn)` | o próprio array ordenado | **sim** |

```js
// Async/await com tratamento de erro
async function carregar() {
  try {
    const resp = await fetch('/api/usuarios');
    if (!resp.ok) throw new Error(`HTTP ${resp.status}`);
    return await resp.json();
  } catch (erro) {
    console.error(erro.message);
  }
}
```

## TypeScript: tipos essenciais

| Recurso | Exemplo |
|---|---|
| Primitivos | `string`, `number`, `boolean`, `null`, `undefined` |
| Array / tupla | `string[]`, `Array<number>`, `[number, string]` |
| Union / literal | `number \| string`, `'Ativo' \| 'Inativo'` |
| Interface | `interface Usuario { id: number; nome: string }` |
| Opcional / readonly | `descricao?: string`, `readonly id: number` |
| Genérico | `function primeiro<T>(l: T[]): T \| undefined` |
| Utility types | `Partial<T>`, `Required<T>`, `Pick<T, K>`, `Omit<T, K>`, `Readonly<T>`, `Record<K, V>` |
| Seguro vs inseguro | `unknown` (exige checagem) em vez de `any` |

## Angular: CLI e sintaxe de template

| Comando | Faz |
|---|---|
| `ng new guilda-web` | cria um projeto |
| `ng serve` | roda em desenvolvimento (porta 4200 por padrão) |
| `ng generate component nome` | cria um componente (`ng g c`) |
| `ng generate service nome` | cria um serviço |
| `ng build` | gera o build de produção |
| `ng test` | roda os testes unitários |

| Sintaxe | Significado |
|---|---|
| `{{ valor }}` | interpolação |
| `[prop]="expr"` | property binding |
| `(evento)="metodo()"` | event binding |
| `[(ngModel)]="x"` | two-way binding (importe `FormsModule`) |
| `@if (cond) { } @else { }` | condicional (estilo moderno) |
| `@for (i of lista; track i.id) { }` | repetição (estilo moderno) |
| `*ngIf` / `*ngFor` | condicional e repetição (estilo clássico) |
| `valor \| pipe:arg` | aplica um pipe |

## RxJS: operadores do dia a dia

| Operador | Quando usar |
|---|---|
| `map` | transformar cada valor |
| `filter` | deixar passar só alguns valores |
| `tap` | efeito colateral (log) sem alterar o fluxo |
| `debounceTime(ms)` | esperar o usuário parar de digitar |
| `distinctUntilChanged` | ignorar repetições seguidas |
| `switchMap` | **cancelar** a chamada anterior (buscas) |
| `concatMap` | executar em **fila**, mantendo a ordem |
| `mergeMap` | executar em **paralelo** |
| `exhaustMap` | **ignorar** novos pedidos enquanto um está em andamento (submit) |
| `catchError` | tratar erro e continuar |
| `retry(n)` | tentar de novo |
| `combineLatest` | combinar a última emissão de vários fluxos |
| `forkJoin` | esperar vários fluxos terminarem |
| `takeUntilDestroyed()` | encerrar a assinatura quando o componente for destruído |

## C# ↔ TypeScript

| TypeScript | C# |
|---|---|
| `const x = 1` / `let y = 2` | `var x = 1;` (tipo inferido); `const` só para constantes de compilação |
| `` `Olá, ${nome}` `` | `$"Olá, {nome}"` |
| `string[]`, `Array<T>` | `string[]`, `List<T>` |
| `arr.map(x => ...)` | `lista.Select(x => ...)` |
| `arr.filter(x => ...)` | `lista.Where(x => ...)` |
| `arr.reduce((a, x) => a + x, 0)` | `lista.Sum()` / `Aggregate(...)` |
| `Promise<T>` + `async/await` | `Task<T>` + `async/await` |
| `interface Foo { }` | `interface IFoo { }` (convenção `I`) ou `record Foo(...)` |
| `===` | `==` (já é estrito para tipos) |
| `x?.y ?? padrao` | `x?.y ?? padrao` (idêntico) |
| `for (const x of lista)` | `foreach (var x in lista)` |
| `(a, b) => a + b` | `(a, b) => a + b` (lambda) |
| `import { X } from './x'` | `using Namespace;` |
| `export class` | `public class` |
| `null` / `undefined` | `null` (com *nullable reference types*: `string?`) |

## dotnet e Entity Framework Core

| Comando | Faz |
|---|---|
| `dotnet new webapi -n Guilda.Api` | cria uma Web API |
| `dotnet new sln -n Guilda` | cria uma solução |
| `dotnet sln add caminho.csproj` | adiciona um projeto à solução |
| `dotnet add reference caminho.csproj` | referencia outro projeto |
| `dotnet add package NomeDoPacote` | instala um pacote NuGet |
| `dotnet build` / `dotnet run` | compila / executa |
| `dotnet watch` | executa recarregando ao salvar |
| `dotnet test` | roda os testes |
| `dotnet tool install --global dotnet-ef` | instala a ferramenta do EF Core |
| `dotnet ef migrations add NomeDaMigration` | cria uma migration |
| `dotnet ef database update` | aplica as migrations ao banco |

## Git

| Comando | Faz |
|---|---|
| `git init` / `git clone <url>` | inicia / copia um repositório |
| `git status` | mostra o estado da árvore de trabalho |
| `git add .` | prepara as alterações para o commit |
| `git commit -m "mensagem"` | grava um commit |
| `git switch -c minha-branch` | cria e troca para uma branch |
| `git switch main` | volta para a `main` |
| `git merge minha-branch` | integra uma branch à atual |
| `git pull` / `git push` | baixa / envia alterações |
| `git log --oneline` | histórico resumido |
| `git stash` / `git stash pop` | guarda / devolve alterações temporariamente |
