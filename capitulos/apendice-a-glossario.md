---
apendice: A
titulo: Glossário do Mago
subtitulo: Os termos que o mercado fala, em português claro
---

Consulte quando um termo aparecer sem explicação. Entre parênteses, o capítulo onde o assunto é tratado a fundo.

## A–C

**API** (*Application Programming Interface*): contrato que diz como um programa pede coisas a outro. No livro, quase sempre uma API web: o Angular pede dados e o ASP.NET Core responde (Cap. 19).

**async/await**: sintaxe que permite escrever código assíncrono com cara de código sequencial. Existe em JavaScript/TypeScript (sobre `Promise`) e em C# (sobre `Task`) (Caps. 5 e 18).

**Binding**: ligação entre os dados do componente e o que aparece no template (Cap. 9).

**Bundle**: arquivo final, otimizado, que o build entrega ao navegador (Cap. 27).

**Callback**: função passada a outra função para ser chamada depois (Cap. 4).

**CI/CD**: integração contínua e entrega contínua. Um robô compila, testa e publica a cada alteração (Cap. 28).

**CLI** (*Command Line Interface*): ferramenta usada pelo terminal, como `ng`, `dotnet` e `git`.

**Closure**: função que "lembra" das variáveis do lugar onde foi criada, mesmo executada em outro lugar (Cap. 4).

**Component**: bloco de interface do Angular: lógica em TypeScript, template em HTML e estilos em CSS (Cap. 9).

**Controller**: classe do ASP.NET Core que recebe requisições HTTP e devolve respostas (Cap. 19).

**CORS** (*Cross-Origin Resource Sharing*): regra do **navegador** que decide se uma página de uma origem pode ler respostas de outra origem. O servidor declara quem é permitido (Cap. 23).

**CRUD**: *Create, Read, Update, Delete*, as quatro operações básicas sobre um dado.

**CSRF** (*Cross-Site Request Forgery*): ataque que induz o navegador autenticado do usuário a enviar uma requisição indesejada (Caps. 23 e 27).

## D–H

**DbContext**: classe do EF Core que representa a sessão com o banco e as tabelas (`DbSet`) (Cap. 20).

**Decorator**: função que adiciona metadados ou comportamento a uma classe ou membro, como `@Component` e `@Injectable` (Cap. 7).

**DI** (*Dependency Injection*): em vez de uma classe criar suas dependências, ela as recebe prontas de um contêiner (Caps. 12 e 19).

**DOM** (*Document Object Model*): representação do HTML como árvore de objetos, que o JavaScript pode ler e alterar (Cap. 5).

**DTO** (*Data Transfer Object*): objeto simples que carrega dados entre camadas ou entre sistemas, como `UsuarioDto` (Caps. 21 e 22).

**Entity (entidade)**: classe que representa uma linha de uma tabela do banco, como `Usuario` (Cap. 20).

**Event loop**: mecanismo que permite ao JavaScript, com uma única linha de execução, tratar tarefas assíncronas (Cap. 5).

**Generics**: tipos parametrizados, como `Array<T>` e `Task<T>`, que funcionam para vários tipos mantendo a segurança (Caps. 7 e 18).

**Guard**: função que decide se uma rota pode ser acessada (Caps. 13 e 23).

**Hook de ciclo de vida**: método chamado pelo Angular em momentos específicos da vida de um componente, como `ngOnInit` (Cap. 10).

**HTTP**: protocolo de requisição e resposta da Web. Define métodos (GET, POST…), cabeçalhos e códigos de status (Cap. 1).

## I–M

**Interceptor**: código que intercepta toda requisição ou resposta HTTP do Angular, útil para anexar o token e tratar erros globalmente (Cap. 16).

**Interface**: contrato de forma. Em TypeScript descreve a estrutura de um objeto; em C# define membros que uma classe precisa implementar (Caps. 6 e 18).

**JSON** (*JavaScript Object Notation*): formato textual leve para troca de dados (Cap. 5).

**JWT** (*JSON Web Token*): token compacto e **assinado** (não cifrado) que carrega informações do usuário autenticado (Cap. 23).

**Lazy loading**: carregar uma parte da aplicação só quando ela for necessária (Caps. 13 e 27).

**LINQ** (*Language Integrated Query*): consultas sobre coleções em C# (`Where`, `Select`, `OrderBy`), o equivalente a `filter`, `map` e `sort` (Cap. 18).

**Middleware**: etapa de um *pipeline* que processa a requisição antes e depois do destino final. Existe no ASP.NET Core; o equivalente no Angular é o interceptor (Caps. 16 e 19).

**Migration**: script versionado que altera o esquema do banco de acordo com o modelo (Cap. 20).

**Model binding**: preenchimento automático de parâmetros e objetos a partir da requisição (Cap. 19).

## N–R

**NgModule**: agrupador de componentes, diretivas e serviços do Angular clássico. O estilo moderno usa componentes *standalone* (Cap. 8).

**Observable**: fonte de valores ao longo do tempo, que você assina (`subscribe`) para receber. É a base do RxJS (Cap. 15).

**ORM** (*Object-Relational Mapper*): ferramenta que traduz entre objetos e tabelas. O EF Core é o ORM do .NET (Cap. 20).

**Pipe**: função de template do Angular que formata um valor para exibição (`date`, `currency`, `async`) (Cap. 11).

**ProblemDetails**: formato padrão (RFC 9457, sucessora da RFC 7807) para respostas de erro de API (Cap. 24).

**Promise**: objeto que representa um valor que chegará no futuro, ou um erro (Cap. 5).

**Provider**: instrução que diz ao Angular (ou ao .NET) como criar uma dependência (Cap. 12).

**Repository**: classe que esconde os detalhes de acesso a dados atrás de uma interface (Caps. 21 e 25).

**Resolver**: função que busca dados antes de a rota ser ativada (Cap. 13).

**REST**: estilo de API que usa os métodos HTTP sobre recursos identificados por URLs (Cap. 1).

**Roteamento**: associação entre URLs e componentes, sem recarregar a página (Cap. 13).

**RxJS**: biblioteca de programação reativa com observables e operadores (Cap. 15).

## S–Z

**Service (serviço)**: classe que concentra lógica ou acesso a dados reutilizável, normalmente injetada (Caps. 12 e 21).

**Signal**: valor reativo do Angular moderno: quando muda, quem o lê é notificado (Caps. 9 e 17).

**SignalR**: biblioteca do ASP.NET Core para comunicação em tempo real entre servidor e cliente (Cap. 24).

**SOLID**: cinco princípios de design orientado a objetos; no dia a dia, o mais útil é inverter dependências (Cap. 25).

**SPA** (*Single Page Application*): aplicação que carrega uma vez e troca o conteúdo sem recarregar a página (Cap. 1).

**Standalone component**: componente que declara suas próprias dependências, sem NgModule (Caps. 8 e 9).

**Swagger / OpenAPI**: descrição padronizada de uma API, que gera documentação e clientes (Cap. 22).

**Template**: o HTML do componente, enriquecido com a sintaxe do Angular (Cap. 9).

**Token**: credencial que acompanha as requisições para provar quem você é (Cap. 23).

**Type guard / narrowing**: verificação que o TypeScript entende, estreitando um tipo amplo para um específico (Caps. 6 e 7).

**Union type**: tipo que aceita mais de uma forma, como `number | string` (Cap. 6).

**Viewport**: área visível da página no dispositivo (Caps. 2 e 3).

**XSS** (*Cross-Site Scripting*): ataque que injeta script malicioso numa página para executar no navegador de outra pessoa (Caps. 23 e 27).
