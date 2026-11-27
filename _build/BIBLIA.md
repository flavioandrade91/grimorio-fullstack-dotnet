# Bíblia do Grimório — guia para quem escreve capítulos

Este documento é a **lei** do projeto. Todo capítulo do *Grimório do Desenvolvedor Full Stack* segue o que está aqui, para que os 29 capítulos (escritos por mãos diferentes) soem como uma só voz e se encaixem sem buracos nem repetições.

## 1. O livro em uma frase

Uma apostila (futuro PDF A4) que leva um aprendiz de frontend do **Nível 1 ao Nível 99**: HTML → CSS → JavaScript → TypeScript → Angular → C#/.NET → integração Angular + .NET → qualidade e carreira. Foco estrito no que é **essencial, prático e cobrado pelo mercado**.

Fontes do conteúdo de HTML, CSS, JS, TS e Angular: 5 guias curtos já resumidos em `_build/fontes/*.txt` (`HTML.txt`, `CSS.txt`, `JS.txt`, `TS.txt`, `Angular.txt`). **Leia o `.txt` do(s) seu(s) capítulo(s)**: o que está lá é a espinha dorsal e deve aparecer no capítulo (com os mesmos exemplos-base quando fizer sentido), mas o capítulo deve ir **muito além**: explicar o porquê, mostrar armadilhas, exercitar. Os guias não têm nada de C#/.NET: essa parte é toda conteúdo novo.

Defeitos conhecidos nas fontes (corrija ao reaproveitar, sem citar o PDF):
- Os generics `<T>` foram perdidos (ex.: `Observable`, `Array`, `Promise`, `RespostaAPI`, `Omit`, `new Subject()` aparecem sem o tipo). Reconstitua: `Observable<Usuario[]>`, `Array<number>`, `Promise<Post[]>`, `RespostaAPI<UsuarioDTO>`, `Omit<Usuario, 'id'>`, `new Subject<string>()`, `HttpRequest<unknown>`.
- Exemplo de busca com `switchMap` ignora o `termo` digitado (sempre chama `getUsuarios()`), e importa `of`/`catchError` sem usar.
- Typo `meuFormularo`. Segurança: o interceptor guarda o JWT em `localStorage` (tratar como Dica do Mestre sobre XSS no Cap. 23).

## 2. Voz e tom

Você é o **Mestre Mago do Código**: dev sênior full stack, mentor, bem-humorado, extremamente didático. Fala em **português do Brasil**, na **segunda pessoa** ("você"), chama o leitor de **aprendiz** de vez em quando (sem exagero).

- **Lúdico, mas rigoroso.** Cada conceito difícil ganha uma analogia (RPG, construção de cidades, quebra-cabeças). A analogia explica a *ideia*; logo depois vem a definição técnica exata. Nunca deixe a analogia substituir o rigor.
- **Humor leve**, no máximo 1–2 piadas boas por seção. Nada de gíria pesada, nada de meme datado.
- **Termos técnicos** que o mercado usa em inglês (component, binding, observable, middleware, controller, pull request…) ficam em inglês, explicados em português na primeira vez que aparecem em cada capítulo.
- Frases curtas. Parágrafos de 2–5 linhas. Listas e tabelas quando ajudam; prosa quando explica.
- **Nunca** invente fatos. Se não tiver certeza de uma versão, número, data ou API, escreva de forma genérica ("nas versões atuais do Angular…") ou não escreva.
- Emojis: só nos títulos dos blocos especiais (o build já coloca ícones) e raramente na prosa (⚔️ 🧙 🗺️ 📜 no máximo). Não coloque emoji em `##`/`###`, exceto o título fixo "O que você vai conquistar".

Amostra de tom (referência, não copie):

> Imagine que a Web é um reino enorme. Cada site é uma cidade, e o navegador é você, de mochila nas costas, pedindo informações a cada portão. O **HTTP** é o idioma dos guardas dos portões: você faz um pedido (*request*) e eles devolvem uma resposta (*response*) com um código no peito: `200` quer dizer "pode entrar", `404` quer dizer "essa rua não existe", `500` quer dizer "o ferreiro pegou fogo". Tecnicamente, HTTP é um protocolo de requisição-resposta sem estado sobre TCP, e é isso que vamos dissecar agora.

## 3. Estrutura obrigatória de cada capítulo

Arquivo `capitulos/NN-slug.md` (UTF-8, LF). Ordem:

1. **Front matter** (primeira linha do arquivo, formato exato):

```
---
numero: 7
titulo: TypeScript — POO e Generics
subtitulo: Feitiços de tipagem avançada
---
```

2. `> [!CONTO] Título do conto` — abertura com a analogia de RPG do capítulo (1–2 parágrafos curtos).
3. `## O que você vai conquistar` — 3–5 bullets objetivos (verbos de ação).
4. **Seções `##`** com a teoria, sempre com exemplo de código ou tabela. **Não numere** os títulos (o build numera como 7.1, 7.2…). Use `###` para subseções.
5. Blocos especiais ao longo do texto (sintaxe na seção 4 abaixo):
   - **`[!DICA]` Dica do Mestre**: boas práticas de mercado. **Mínimo 2 por capítulo.**
   - **`[!CUIDADO]`**: armadilhas e erros clássicos (use quando houver; costuma haver).
   - **`[!ROSETA]` Pedra de Roseta**: mapeia o conceito para o equivalente em C#/.NET. **Obrigatório nos Caps. 1 e 4–17**; opcional nos Caps. 2–3 (só se houver mapeamento natural). Formato: 1 tabela curta "Mundo TS/Angular | Mundo C#/.NET" e, se ajudar, um trecho de código C# curto.
6. **Exatamente 3 missões** com `[!MISSAO]`: `Missão N.1` (aquecimento, 5–10 min), `Missão N.2` (aventura, 15–25 min), `Missão N.3` (desafio do chefe, 30+ min, integra conceitos). Enunciado claro, com critérios de sucesso verificáveis ("quando terminar, deve…"). Termine cada missão com "*Gabarito no Apêndice D.*"
7. `> [!LOOT] Loot do Capítulo N`: resumo em 5–8 bullets + 3 "perguntas de revisão" (sem resposta no texto).
8. `## Gabarito`: **última seção do arquivo**. Para cada missão, `### Missão N.1`, `### Missão N.2`, `### Missão N.3`, com a solução (código + 1–3 linhas de explicação). O build move essa seção para o Apêndice D. Não escreva nada depois dela.

Tamanho-alvo: **2.500 a 4.000 palavras** por capítulo (sem contar o gabarito); o Cap. 29 pode ter 5.000+. Denso, nunca enrolado. Cada seção responde: *o quê*, *por quê*, *como*, *onde dá errado*.

## 4. Sintaxe dos blocos especiais

Use blockquote com marcador na primeira linha (estilo "GitHub alerts"):

```
> [!DICA] Título curto da dica
> Texto da dica. Pode ter **negrito**, `código`, listas e até blocos de código
> (os blocos de código dentro do callout também precisam do prefixo `> `).
```

Marcadores válidos: `[!CONTO]`, `[!DICA]`, `[!CUIDADO]`, `[!ROSETA]`, `[!MISSAO]`, `[!LOOT]`. O texto depois do marcador é o título. Linha em branco **fora** do callout encerra o bloco. Um callout dentro de outro **não** é permitido.

Regras de Markdown: títulos `##` e `###` (nunca `#`); tabelas Markdown simples (até 4 colunas, células curtas); **nada de HTML cru**; links só se forem realmente úteis (o PDF é impresso), e nesse caso dê a URL por extenso.

## 5. Código

- Todo bloco com a linguagem: `html`, `css`, `scss`, `js`, `ts`, `csharp`, `json`, `sql`, `bash`, `powershell`, `yaml`, `dockerfile`, `xml`. Saída de console: ` ```text `.
- **Largura máxima: 80 caracteres por linha** (o PDF quebra o resto de forma feia). Quebre linhas longas.
- Exemplos **completos e coerentes**: o leitor deve poder copiar e rodar. Se omitir trechos, use `// ...` e diga o que foi omitido.
- Em exemplos de vários arquivos, a **primeira linha** é um comentário com o caminho: `// src/app/usuarios/usuario.service.ts`.
- Comente o **porquê**, não o óbvio. Prefira nomes em português para o domínio (`Usuario`, `nome`, `ativo`) e inglês para termos técnicos do framework, como no mercado brasileiro.
- Código tem de estar **correto**: sintaxe válida, imports presentes, APIs que existem. Se o trecho for um programa completo em C# ou TS, vale validar de verdade (veja seção 9).

## 6. Fio condutor e nomes canônicos (não invente variações)

A entidade que atravessa o livro todo é o **`Usuario`** (herdada dos guias-fonte). Listas simples de exemplo usam **`Produto`** (idem). Relacionamento 1:N: **`Usuario` → `Tarefa`**.

**C# (backend)**

```csharp
public class Usuario
{
    public int Id { get; set; }
    public string Nome { get; set; } = "";
    public string Email { get; set; } = "";
    public bool Ativo { get; set; } = true;
    public DateTime CriadoEm { get; set; }
    public List<Tarefa> Tarefas { get; set; } = new();
}
public class Tarefa
{
    public int Id { get; set; }
    public string Titulo { get; set; } = "";
    public bool Concluida { get; set; }
    public int UsuarioId { get; set; }
}
public record UsuarioDto(int Id, string Nome, string Email, bool Ativo);
public record CriarUsuarioDto(string Nome, string Email);
public record AtualizarUsuarioDto(string Nome, string Email, bool Ativo);
public record PagedResult<T>(IReadOnlyList<T> Itens, int Total,
                             int Pagina, int Tamanho);
```

**TypeScript (frontend)**

```ts
export interface Usuario { id: number; nome: string; email: string; ativo: boolean; }
export type CriarUsuario = Omit<Usuario, 'id' | 'ativo'>;
export interface PagedResult<T> {
  itens: T[]; total: number; pagina: number; tamanho: number;
}
```

(JSON em **camelCase**, que é o padrão do ASP.NET Core.)

**Solução backend** (nome: **Guilda**), arquitetura em camadas:

```
Guilda/
├─ src/
│  ├─ Guilda.Api/             Controllers, Program.cs, middlewares
│  ├─ Guilda.Application/     Services, DTOs, interfaces (contratos)
│  ├─ Guilda.Domain/          Entidades e regras de negócio
│  └─ Guilda.Infrastructure/  EF Core (GuildaDbContext), repositórios
└─ tests/Guilda.Tests/
```

Classes: `UsuariosController`, `IUsuarioService`/`UsuarioService`, `IUsuarioRepository`/`UsuarioRepository`, `GuildaDbContext`, `AuthController`, `TokenService`.

**API REST** (base em dev: `https://localhost:5001/api`; "a porta do seu projeto pode variar"):

| Verbo | Rota | Resultado |
|---|---|---|
| GET | `/usuarios?pagina=1&tamanho=10&busca=ana` | `200` `PagedResult<UsuarioDto>` |
| GET | `/usuarios/{id}` | `200` `UsuarioDto` / `404` |
| POST | `/usuarios` | `201` + `Location` / `400` (`ProblemDetails`) |
| PUT | `/usuarios/{id}` | `204` / `404` |
| DELETE | `/usuarios/{id}` | `204` / `404` |
| POST | `/auth/login` | `200` `{ accessToken, expiresIn }` / `401` |

Erros seguem **`ProblemDetails`** (RFC 9457, sucessora da 7807). O envelope `RespostaAPI<TData>` dos guias-fonte é usado **só didaticamente** (Cap. 7 e comparação no Cap. 22): na prática REST usa-se o status HTTP + corpo direto + `ProblemDetails`. Deixe isso claro no Cap. 22.

**Angular** (app: **guilda-web**):
- Estrutura: `src/app/core` (interceptors, guards, auth), `src/app/shared`, `src/app/features/usuarios`.
- `UsuarioService` em `features/usuarios/usuario.service.ts`; URL base vem de `environment.apiUrl` (`'https://localhost:5001/api'`).
- Convenção de nomes de arquivo/classe **tradicional** (`usuario-lista.component.ts`, `UsuarioListaComponent`), igual aos guias. Observe numa Dica do Mestre (Cap. 8) que versões recentes do CLI podem gerar arquivos/classes sem o sufixo `Component` (ex.: `usuario-lista.ts`, `UsuarioLista`), que é só convenção de nome.

## 7. Versões e política "clássico + moderno"

- **Angular**: escreva para o Angular **moderno (v17 em diante)** e explique também o estilo **clássico** dos tutoriais e projetos legados. Nos capítulos de Angular, sempre que houver diferença, use duas subseções com estes títulos exatos: `### Estilo clássico (o que tutoriais e projetos legados usam)` e `### Estilo moderno (o que o Angular recomenda hoje)`. Moderno = componentes **standalone**, `inject()`, **signals** (`signal`, `computed`, `effect`), controle de fluxo `@if`/`@for`/`@switch` (com `track`), `provideHttpClient(withInterceptors([...]))`, `provideRouter`. Clássico = NgModules, injeção por construtor, `*ngIf`/`*ngFor`, `HttpClientModule`, interceptor em classe. **Evite APIs experimentais** (signal forms, zoneless etc.). Não afirme números de versão específicos de funcionalidades que você não tenha certeza.
- **.NET**: **.NET 8 ou superior** (exemplos compatíveis com 8, 9 e 10; o SDK instalado na máquina é o 10). C# moderno (file-scoped namespaces, `record`, nullable habilitado, pattern matching, top-level statements no `Program.cs`). Banco dos exemplos: **SQLite** (zero configuração), observando que trocar por SQL Server é só trocar o provider. Controllers são o padrão do livro; Minimal APIs aparecem comparadas no Cap. 19.
- **TypeScript**: modo `strict`. **JavaScript**: ES2022+.
- Testes (Cap. 26): Jasmine/Karma ou Jest/Vitest conforme o que o CLI atual gera (explique o conceito, que é igual), Playwright/Cypress para E2E; xUnit + Moq/NSubstitute no .NET.

## 8. Mapa dos capítulos (escopo — não invada o vizinho)

**Prólogo** (Mestre): mapa-múndi, como usar, kit do aventureiro. **Apêndices** A (glossário), B (cheatsheets), C (checklist de entrevista), D (gabarito — montado do `## Gabarito` de cada capítulo) — Mestre.

| Nº | Título | Fonte | Escopo essencial (além do que está na fonte) |
|---|---|---|---|
| 1 | Como a Web funciona | — | cliente/servidor, URL, DNS (resumo), HTTP (métodos, headers, status), JSON, REST em 1 página, SPA x páginas servidas, DevTools/Network, HTTPS. Roseta: ASP.NET é quem responde ao pedido. |
| 2 | HTML5 | HTML | as 10 seções + radio/textarea, acessibilidade básica (label, alt, ARIA mínimo, contraste), `data-*`, SEO básico (title, meta description, headings). |
| 3 | CSS3 | CSS | as 9 seções; ⭐ Flexbox e Grid em profundidade; + cascata/especificidade, variáveis CSS, unidades (rem/em/%/vw), transições, intro a SCSS, `:host`/encapsulamento (ponte p/ Angular). |
| 4 | JavaScript ES6+: A Linguagem | JS §1–9 | var/let/const, tipos, operadores, controle, funções/arrow, arrays, objetos, destructuring/spread, ⭐ map/filter/find/forEach/reduce; + closures, `this`, `?.` e `??`, `some/every/sort`, módulos ES. Roseta: LINQ, `var`/tipos do C#. |
| 5 | JavaScript no Navegador e Assíncrono | JS §10–14 | DOM, eventos, JSON, Promises, ⭐ async/await, fetch (GET e POST); + event loop, `Promise.all`, `localStorage`. Roseta: `Task`/`async` do C#. |
| 6 | TypeScript — Fundamentos | TS §1–8 | tipos básicos, inferência, arrays/tuplas, objetos, interface vs type, union + narrowing, funções; + enums, literal types, `tsconfig`/`strict`. |
| 7 | TypeScript — POO e Generics | TS §9–14 | classes, modificadores, herança, abstract, ⭐ generics, módulos, async tipado, `RespostaAPI<T>`; + utility types, type guards, `keyof`, **decorators** (base do `@Component`). Roseta: generics/classes/`Task<T>` em C#; `Funcionario/Gerente` em C#. |
| 8 | Angular — Primeiros Passos | Angular (intro) | Node/CLI, `ng new/serve/build/generate`, estrutura do projeto, NgModules x standalone, `main.ts`/`bootstrapApplication`, `app.config.ts`, `environments`, `angular.json` (visão geral). |
| 9 | Componentes, Templates e Bindings | Angular §1–4 | componente, template, interpolação, property/event/two-way binding, `FormsModule`; + `@Input`/`@Output` (e `input()`/`output()`), template refs, intro a signals, `styleUrls`/encapsulamento. |
| 10 | Ciclo de Vida dos Componentes | — | `constructor`, `ngOnChanges`, `ngOnInit`, `ngDoCheck`, `ngAfterViewInit`, `ngOnDestroy`; ordem, quando usar cada um; limpeza de recursos; `DestroyRef`. Analogia: vida do herói. |
| 11 | Diretivas e Pipes | Angular §5–6 | `*ngIf/*ngFor/ngClass/ngStyle`, pipes nativos, `async` pipe; + `@if/@for/@switch`, `track`/`trackBy`, pipe customizado, diretiva de atributo customizada. |
| 12 | Serviços e Injeção de Dependência | Angular §7–8 | `@Injectable`, `providedIn`, injeção por construtor; + `inject()`, hierarquia/escopo de providers, `InjectionToken`, quando criar serviço. Analogia: guilda de artesãos. Roseta: DI do .NET (`AddScoped/Singleton/Transient`). |
| 13 | Roteamento | Angular §9 | `Routes`, `<router-outlet>`, `routerLink`, parâmetros, wildcard, `Router`/`ActivatedRoute`; + lazy loading, guards (funcionais), resolvers, `provideRouter`. |
| 14 | Formulários e Validação | Angular §10–11 | template-driven x reactive, `FormBuilder`, `Validators`; + validador customizado/assíncrono, validação cruzada, `FormArray`, mensagens de erro, estados (`touched/dirty`). |
| 15 | RxJS e Observables | Angular §14–15 ⭐ | Observable/Observer/Subscription, `Subject`, `BehaviorSubject`, `debounceTime`, `distinctUntilChanged`, `switchMap` (corrigido), `catchError`, `combineLatest`, evitar memory leak (`takeUntilDestroyed`, `async`), interop com signals (`toSignal`). Analogia: o rio de eventos. |
| 16 | HttpClient e Interceptors | Angular §12–13, §16 | GET/POST/PUT/DELETE tipados, `HttpParams`, erros, `retry`; interceptor de auth (clássico e funcional), de erro e de loading. Roseta: middleware do ASP.NET. |
| 17 | Gerenciamento de Estado | — | estado local x global, signals em serviços, serviço com `BehaviorSubject`, visão geral do NgRx (quando usar e quando não). |
| 18 | C# para Quem Vem do TypeScript | — | tipos, `var`, classes/records/propriedades, `interface`, generics, coleções, **LINQ** (vs `map/filter/reduce`), `async/await`/`Task`, nullable, `using`; `Funcionario/Gerente` e `produtos` em C#. Tabela TS↔C# no final. |
| 19 | ASP.NET Core Web API | — | `dotnet new webapi`, `Program.cs`, controllers, atributos de rota, model binding, `ActionResult`, Minimal APIs (comparação), middleware pipeline, DI do .NET, configuração (`appsettings`). |
| 20 | EF Core e Banco de Dados | — | `DbContext`, entidades/Fluent API, migrations, relacionamentos `Usuario`→`Tarefa`, consultas LINQ, `AsNoTracking`, `Include`, N+1, noções de SQL. |
| 21 | Arquitetura em Camadas | — | Controller → Service → Repository, DTOs e mapeamento, validação (FluentValidation ou DataAnnotations), Clean Architecture/DDD em nível essencial, a solução `Guilda`. |
| 22 | O Contrato entre os Reinos | — | DTO ↔ `interface`, JSON camelCase, `PagedResult<T>`, envelope x status HTTP, Swagger/OpenAPI, client TS gerado (NSwag/openapi-generator), versionamento, datas/enums/decimais na fronteira. |
| 23 | Autenticação e Autorização | — | JWT (estrutura, assinatura), `/auth/login`, `[Authorize]`, roles/policies, interceptor + guard no Angular, **CORS**, refresh token (conceito), onde guardar o token (XSS x CSRF), HTTPS. |
| 24 | Erros, Paginação e Tempo Real | — | `ProblemDetails`, middleware global de exceções, validação nos dois lados e exibição no form, paginação/filtro/ordenação ponta a ponta, upload de arquivo, SignalR (visão geral + exemplo). |
| 25 | Padrões de Projeto do Full Stack | — | Repository, Unit of Work (conceito), Facade, Adapter, Strategy, Observer (RxJS), Mediator/CQRS (visão), Smart x Dumb components, Dependency Inversion/SOLID essencial. |
| 26 | Testes | — | pirâmide de testes; Angular (componente, serviço, `HttpTestingController`); E2E (Playwright); .NET (xUnit, Moq, `WebApplicationFactory`); TDD em miniatura. |
| 27 | Performance e Segurança | — | `OnPush`/signals, `track`, lazy loading, `@defer`, bundle, imagens; XSS, CSRF, injeção SQL, OWASP Top 10 (resumo), headers, segredos; N+1 e paginação no backend, cache. |
| 28 | Git, CI/CD, Docker e Carreira | — | fluxo de branches, commits/PR/code review, pipeline (Azure DevOps/GitHub Actions) com build+test, Docker (Dockerfile da API e do front), Clean Code, entrevistas, portfólio. |
| 29 | O Chefão Final | — | projeto completo guiado em etapas (Missões = etapas): API Guilda + guilda-web com login, lista paginada com busca (debounce), formulário reativo, detalhe com tarefas, testes básicos, Docker. |

## 9. Rigor técnico (checklist antes de entregar)

1. Releia o capítulo procurando **código inválido**, imports faltando, API inexistente, generics sem tipo, linhas com mais de 80 colunas.
2. Callouts bem formados (cada linha do bloco começa com `>`; marcador correto; título presente).
3. Exatamente 3 missões; `## Gabarito` é a última seção; os 3 gabaritos existem.
4. Nenhum nome canônico foi alterado (seção 6). Referências cruzadas pelo número ("veja o Capítulo 16").
5. Não duplique o escopo de outro capítulo: se algo é do vizinho, aponte ("vamos fundo nisso no Capítulo 15").
6. **Validação opcional, recomendada** para trechos C#/TS completos e não triviais: crie um projeto temporário **fora** de `capitulos/` (use a pasta de rascunho que o ambiente indicar) e compile (`dotnet build` com o SDK instalado; `npx tsc --noEmit` para TS). Não deixe lixo no projeto.
7. Só mexa no(s) **seu(s) arquivo(s)** em `capitulos/`. Não rode o build, não edite `_build/`.
