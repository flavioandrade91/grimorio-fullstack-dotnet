---
apendice: C
titulo: Checklist de Entrevista
subtitulo: O que saber explicar antes de bater à porta da guilda
---

Entrevistas técnicas raramente pedem para você *decorar*; pedem para você **explicar com clareza e dar exemplos**. Para cada item abaixo, treine uma resposta de um a dois minutos, em voz alta, como se falasse com um colega. Marque o que já domina.

## Web e JavaScript

- ☐ O que acontece desde digitar uma URL até a página aparecer? (DNS, HTTP, resposta, renderização)
- ☐ Diferença entre `GET` e `POST`; o que significa uma operação ser idempotente.
- ☐ O que significam os status `200`, `201`, `204`, `400`, `401`, `403`, `404` e `500`.
- ☐ Diferença entre `var`, `let` e `const`; o que é *hoisting*.
- ☐ `==` x `===`; por que preferir o segundo.
- ☐ O que é uma *closure*; um exemplo útil.
- ☐ Como o `this` se comporta em funções comuns e em arrow functions.
- ☐ O que é o *event loop*; por que `setTimeout(fn, 0)` não executa na hora.
- ☐ Promise x `async/await`; como tratar erros em cada um.
- ☐ `map`, `filter`, `reduce`: o que cada um devolve e se muta o array original.
- ☐ Diferença entre cópia rasa e profunda de um objeto; o que faz o *spread*.

## HTML e CSS

- ☐ O que é HTML semântico e por que importa (acessibilidade, SEO, manutenção).
- ☐ Diferença entre `class` e `id`.
- ☐ Para que serve o `label`; por que `placeholder` não o substitui.
- ☐ O que é o *box model*; efeito de `box-sizing: border-box`.
- ☐ Como a especificidade decide qual regra CSS vence.
- ☐ Quando usar Flexbox e quando usar Grid.
- ☐ O que é *mobile-first* e como funcionam as `@media` queries.

## TypeScript

- ☐ Por que usar TypeScript; o que ele **não** garante em tempo de execução.
- ☐ `interface` x `type`; quando cada um se encaixa melhor.
- ☐ `any` x `unknown`; por que evitar o primeiro.
- ☐ O que são *union types* e *narrowing*, com um exemplo.
- ☐ O que são generics; um exemplo de função ou interface genérica.
- ☐ O que são `Partial`, `Pick` e `Omit`.
- ☐ Para que serve `strict` no `tsconfig`.

## Angular

- ☐ O que é um componente; como template, classe e estilos se relacionam.
- ☐ Os tipos de *binding* e o que cada um faz.
- ☐ Ciclo de vida: quando usar `ngOnInit` em vez do construtor; para que serve `ngOnDestroy`.
- ☐ O que é injeção de dependência; o que faz `providedIn: 'root'`.
- ☐ Diferença entre Reactive Forms e Template-driven Forms.
- ☐ O que é um `Observable`; diferença para `Promise`; por que cancelar assinaturas.
- ☐ `switchMap`, `mergeMap`, `concatMap` e `exhaustMap`: quando usar cada um.
- ☐ Para que servem *interceptors*; como anexar um token a todas as requisições.
- ☐ O que são *guards*, *lazy loading* e *resolvers*.
- ☐ Estilo clássico (NgModules) x moderno (standalone, signals, `@if`/`@for`).
- ☐ Como evitar renderizações desnecessárias (`OnPush`, `track`, signals).

## C# e ASP.NET Core

- ☐ Diferença entre classe, `record` e struct; quando usar `record` em DTOs.
- ☐ O que é LINQ; diferença entre execução imediata e adiada.
- ☐ `async`/`await` e `Task`; por que evitar `.Result` e `.Wait()`.
- ☐ O que é injeção de dependência no .NET; `Singleton`, `Scoped` e `Transient`.
- ☐ O que é *middleware* e por que a ordem do pipeline importa.
- ☐ Controllers x Minimal APIs.
- ☐ O que faz o EF Core; o que é uma *migration*; o problema N+1 e como evitá-lo (`Include`).
- ☐ Para que servem DTOs; por que não expor a entidade diretamente.
- ☐ Arquitetura em camadas: responsabilidade de cada uma.

## Integração, segurança e qualidade

- ☐ O que é CORS e por que ele existe (e por que é uma regra do navegador).
- ☐ O que é um JWT; por que ele é assinado mas **não** cifrado.
- ☐ Onde guardar o token e os riscos de cada opção (XSS x CSRF).
- ☐ Diferença entre autenticação e autorização.
- ☐ Como o Angular protege contra XSS; o que não fazer (`bypassSecurityTrust*`).
- ☐ Como prevenir injeção de SQL.
- ☐ Pirâmide de testes: unitários, integração, E2E.
- ☐ Como testar um serviço que chama HTTP (mocks, `HttpTestingController`).
- ☐ O que é CI/CD; o que uma pipeline mínima faz.
- ☐ O que é um Dockerfile multi-stage e por que usá-lo.

## Git e trabalho em equipe

- ☐ Diferença entre `merge` e `rebase`.
- ☐ O que é um *pull request* e o que um bom *code review* observa.
- ☐ Como escrever uma boa mensagem de commit.
- ☐ Como você resolve um conflito de merge.

## Perguntas de comportamento (prepare histórias com situação, ação e resultado)

- ☐ Conte sobre um bug difícil que você resolveu e como investigou.
- ☐ Conte sobre uma vez em que discordou de uma decisão técnica.
- ☐ Como você aprende uma tecnologia nova?
- ☐ Como você lida com prazos apertados e requisitos que mudam?
- ☐ Qual projeto seu você mais gosta de mostrar? Por quê?

## Antes de enviar a candidatura

- ☐ Repositórios no GitHub com README claro, instruções de execução e capturas de tela.
- ☐ Um projeto completo (a Guilda, do Capítulo 29, é um bom candidato) publicado e funcionando.
- ☐ Currículo de uma página, com resultados concretos e não apenas lista de tecnologias.
- ☐ Perfil profissional atualizado.
- ☐ Pesquisa sobre a empresa e perguntas preparadas para o entrevistador.

> [!DICA] Diga "não sei" do jeito certo
> Ninguém sabe tudo, e os entrevistadores sabem disso. Diante de uma pergunta que você não domina, diga o que sabe, **raciocine em voz alta** e explique como investigaria. "Não sei, mas eu começaria por...", dito com calma, vale mais do que um chute confiante e errado.
