---
numero: 8
titulo: Angular — Primeiros Passos
subtitulo: Os portões da cidade
---

> [!CONTO] Os portões da Cidade de Angular
> Você saiu da Floresta dos Tipos com um mapa e uma bússola, e agora avista uma muralha: os portões da **Cidade de Angular**. Outras terras da Web oferecem tijolos soltos e deixam você decidir sozinho onde ficam as ruas. Esta cidade já nasce **planejada**: tem bairros (as funcionalidades), estradas (as rotas), uma prefeitura (a injeção de dependência), correios (o `HttpClient`) e até um escritório de obras que constrói tudo por encomenda, o **Angular CLI**.
>
> Neste capítulo você ainda não vai erguer prédios. Vai conseguir o alvará: instalar as ferramentas, abrir o primeiro terreno, ler a planta da cidade e descobrir por qual porta o seu código entra.

## O que você vai conquistar

- Explicar o que é o Angular e instalar o ambiente (Node.js, CLI e editor).
- Criar, executar, compilar e testar um projeto com `ng new`, `ng serve`, `ng build` e `ng test`.
- Reconhecer cada arquivo e pasta do projeto e o caminho que o código percorre até a tela.
- Distinguir o estilo clássico (NgModules) do moderno (componentes standalone).
- Configurar `environments` para trocar a URL da API entre desenvolvimento e produção.

## O que é o Angular (e o que ele não é)

**Angular** é um *framework* para construir aplicações web de página única (SPA, Capítulo 1), mantido pelo Google, de código aberto e escrito em TypeScript. Um cuidado de vocabulário: o **AngularJS** (versão 1.x) é outro produto, antigo, com suporte encerrado; quando o mercado diz "Angular", fala da linha moderna, a partir da versão 2.

A palavra *framework* importa. Uma biblioteca (como o React, que cuida da camada visual) é uma caixa de ferramentas: você escolhe as peças. O Angular é uma cidade planejada: já traz roteamento, formulários, cliente HTTP, injeção de dependência, testes e um CLI. O custo é uma curva de aprendizado maior; o benefício é que um projeto Angular de uma empresa se parece muito com o de outra, o que facilita onboarding e manutenção. Por isso ele costuma ser escolhido em aplicações corporativas grandes, onde convive bem com um backend .NET.

O Angular lança uma versão *major* aproximadamente a cada seis meses, e cada uma recebe suporte por cerca de um ano e meio (a política completa está em https://angular.dev/reference/releases). Este livro ensina o **estilo moderno** (componentes standalone, `inject()`, signals, o novo controle de fluxo), mas também o **clássico**, porque a maior parte do código de mercado ainda o usa. Os exemplos foram testados com uma versão atual do CLI; na sua máquina, pequenos detalhes de arquivos gerados podem variar.

## Preparando o ambiente

Você precisa de quatro coisas:

1. **Node.js**, em uma versão LTS recente. O Angular CLI roda sobre ele, e o `npm` (gerenciador de pacotes) vem junto. Confira com `node --version`. Na escrita deste livro, o CLI da série 22 pedia Node 22.22.3 ou superior, ou 24.15 ou superior (o Node 20, por exemplo, não roda). Se o seu Node for antigo demais, o CLI se recusa a rodar e informa o mínimo exigido; instale o LTS atual pelo site oficial ou use um gerenciador de versões como o `nvm`.
2. **Um editor**: o VS Code, com a extensão *Angular Language Service*, que entende os templates (autocompletar e erros dentro do HTML).
3. **O Angular CLI**, a ferramenta de linha de comando que cria, serve, compila e testa projetos.
4. **Um navegador** com a extensão *Angular DevTools* (Chrome ou Edge), que mostra a árvore de componentes.

Instale o CLI uma vez, globalmente, e confirme:

```bash
npm install --global @angular/cli
ng version
```

O `ng version` mostra a versão do CLI, do Node e dos pacotes Angular de um projeto (fora de um projeto, só o CLI e o ambiente).

> [!CUIDADO] "A execução de scripts foi desabilitada neste sistema"
> No Windows, o PowerShell pode se recusar a rodar o `ng` com o erro "ng.ps1 cannot be loaded because running scripts is disabled on this system". É a política de execução do PowerShell, não um defeito do Angular. Você pode usar o Prompt de Comando (cmd) em vez do PowerShell ou liberar scripts assinados localmente só para o seu usuário. Anote o que mudou, pois é uma configuração de segurança da sua máquina:
>
> ```powershell
> Set-ExecutionPolicy -Scope CurrentUser -ExecutionPolicy RemoteSigned
> ```

## Criando o projeto

Um comando cria a cidade inteira:

```bash
ng new guilda-web
cd guilda-web
ng serve
```

O `ng new` faz perguntas (e, na primeira vez, o CLI também quer saber se você aceita compartilhar dados de uso anônimos com a equipe do Angular; a resposta é sua). Para o livro, escolha **CSS** como formato de estilos, responda **não** a SSR/SSG (renderização no servidor, que não usaremos) e dispense a configuração de ferramentas de IA, se o seu CLI perguntar. Depois ele cria a pasta, instala as dependências com o npm e inicia um repositório Git com o primeiro commit. (Para pular as perguntas, o CLI aceita opções, como `--style=css`; `ng new --help` lista todas.)

O `ng serve` compila a aplicação, sobe um servidor de desenvolvimento e imprime o endereço, por padrão `http://localhost:4200`. Abra no navegador: a página inicial do Angular aparece. Edite um arquivo e salve: a página atualiza sozinha. Para abrir o navegador automaticamente, use `ng serve --open`; para trocar a porta, `ng serve --port 4300`.

Cinco comandos formam o seu dia a dia:

| Comando | O que faz |
|---|---|
| `ng new nome` | cria um projeto novo |
| `ng serve` | roda em desenvolvimento, recarregando ao salvar |
| `ng build` | compila para produção, gerando a pasta `dist/` |
| `ng test` | executa os testes unitários (Capítulo 26) |
| `ng generate` (ou `ng g`) | gera componentes, serviços e afins |

Há ainda `ng add` (instala e configura um pacote compatível) e `ng update` (atualiza o Angular e roda migrações automáticas), que você usará quando o projeto envelhecer.

O `ng build` merece uma explicação. Sem opções, ele usa a configuração de **produção**: minifica o código, remove o que não é usado (*tree shaking*) e põe um hash nos nomes (`main-RI7YOZI6.js`), para o navegador saber quando buscar uma versão nova. O resultado fica em `dist/guilda-web/browser/`, pronto para ser hospedado em qualquer servidor de arquivos estáticos. Com `ng build --configuration development`, o código sai sem otimização e com *source maps*, útil para depurar. Já o `ng serve` usa, por padrão, a configuração de desenvolvimento.

## Anatomia do projeto

Veja o que o CLI gerou (omitindo arquivos de editor e de Git):

```text
guilda-web/
├─ public/               arquivos estáticos (favicon, imagens)
├─ src/
│  ├─ app/
│  │  ├─ app.config.ts   configuração e providers da aplicação
│  │  ├─ app.routes.ts   tabela de rotas
│  │  ├─ app.ts          componente raiz (a classe App)
│  │  ├─ app.html        template do componente raiz
│  │  ├─ app.css         estilos do componente raiz
│  │  └─ app.spec.ts     teste do componente raiz
│  ├─ index.html         a única página HTML da SPA
│  ├─ main.ts            ponto de entrada: o "Program.cs" do front
│  └─ styles.css         estilos globais
├─ angular.json          configuração do workspace e do build
├─ package.json          dependências e scripts do npm
└─ tsconfig.json         configuração do TypeScript
```

Existem ainda `node_modules/` (as dependências instaladas, nunca versionadas) e `.angular/` (cache de compilação). Projetos mais antigos usam `src/assets/` no lugar de `public/`. O `tsconfig.json` é o do Capítulo 6, acrescido de uma seção `angularCompilerOptions` para o compilador do Angular, e é ele que liga o `experimentalDecorators` que você viu no Capítulo 7.

Dentro de `src/app/`, o CLI deixa a bagunça por sua conta. A organização do livro (e de muitos projetos de mercado) é por **funcionalidade**:

```text
src/app/
├─ core/            singletons da aplicação: interceptors, guards, auth
├─ shared/          peças reutilizáveis sem dono: componentes, pipes
└─ features/
   └─ usuarios/     tudo que pertence à funcionalidade "usuários"
```

A regra de convivência: uma *feature* pode usar `core` e `shared`, mas `shared` nunca importa de uma *feature*. Assim, cada bairro da cidade pode crescer (ou ser removido) sem derrubar o vizinho.

## Gerando código com ng generate

Criar arquivos à mão é lento e propenso a erro. O `ng generate` usa **schematics** (receitas de geração) para criar a peça certa, no lugar certo, com o boilerplate pronto:

```bash
ng generate component features/usuarios/usuario-lista
ng g c features/usuarios/usuario-lista --dry-run
```

O caminho é relativo a `src/app/`. A segunda linha mostra o atalho `g c` e a opção `--dry-run` (`-d`), que apenas **lista** o que seria criado, sem escrever nada: ótima para conferir antes. O comando cria uma pasta com quatro arquivos: classe (`.ts`), template (`.html`), estilos (`.css`) e teste (`.spec.ts`). O componente gerado é isto:

```ts
// src/app/features/usuarios/usuario-lista/usuario-lista.ts
import { Component } from '@angular/core';

@Component({
  imports: [],
  selector: 'app-usuario-lista',
  styleUrl: './usuario-lista.css',
  templateUrl: './usuario-lista.html',
})
export class UsuarioLista {}
```

Reconheça o `@Component` do Capítulo 7: um decorator com metadados. O `selector` é a tag HTML do componente (`<app-usuario-lista>`); o `app-` é o prefixo do projeto. Outros schematics úteis: `service`, `directive`, `pipe`, `guard`, `interceptor`, `interface`, `enum`, `class` e `environments` (que você verá em breve). Opções comuns: `--skip-tests`, `--inline-template`, `--inline-style` e `--flat` (sem criar pasta). O conteúdo exato dos arquivos gerados muda de versão para versão, então sempre confira o que apareceu.

> [!DICA] O sufixo `.component` (e quando ele some)
> Durante anos, o CLI gerou `usuario-lista.component.ts` com a classe `UsuarioListaComponent`, os nomes que a maioria dos tutoriais e projetos legados usa. Versões recentes passaram a gerar `usuario-lista.ts` e `UsuarioLista`, sem o sufixo. É **só convenção de nome**: o comportamento é idêntico. Neste livro usamos o estilo tradicional, com sufixo, e você reconhecerá os dois no mercado. Para gerar assim, o CLI atual aceita `ng generate component caminho --type=component` (confira `ng generate component --help` na sua versão). E o componente raiz que nasce como `App`, em `app.ts`, é o `AppComponent` de `app.component.ts` dos projetos antigos.

## Como a aplicação sobe

Aqui está o caminho completo, do clique do usuário ao primeiro pixel:

1. O navegador pede a URL e recebe o `index.html`, a **única** página HTML da SPA.
2. O `index.html` contém a tag `<app-root></app-root>` (ainda vazia) e, injetado pelo build, o `<script>` com o seu código compilado.
3. O script executa o `main.ts`, que **inicializa** o Angular e diz qual é o componente raiz.
4. O Angular renderiza o template do componente raiz dentro de `<app-root>`; daí em diante, tudo o que o usuário vê é uma árvore de componentes.

```html
<!-- src/index.html (trecho do body) -->
<body>
  <app-root></app-root>
</body>
```

A partir daqui os estilos divergem, e o que você vai encontrar no mercado depende da idade do projeto.

### Estilo clássico (o que tutoriais e projetos legados usam)

No estilo clássico, tudo vive em **NgModules**: classes decoradas com `@NgModule` que agrupam o que pertence a uma parte da aplicação. O `main.ts` inicializa o módulo raiz, e o módulo declara seus componentes e importa o que eles precisam:

```ts
// src/main.ts (clássico)
import { platformBrowserDynamic } from '@angular/platform-browser-dynamic';
import { AppModule } from './app/app.module';

platformBrowserDynamic()
  .bootstrapModule(AppModule)
  .catch((err) => console.error(err));
```

```ts
// src/app/app.module.ts (clássico)
import { NgModule } from '@angular/core';
import { BrowserModule } from '@angular/platform-browser';
import { AppRoutingModule } from './app-routing.module';
import { AppComponent } from './app.component';

@NgModule({
  declarations: [AppComponent],               // componentes deste módulo
  imports: [BrowserModule, AppRoutingModule], // módulos de que depende
  providers: [],                              // serviços do módulo
  bootstrap: [AppComponent],                  // componente raiz
})
export class AppModule {}
```

Um componente só existe para o template quando está em `declarations` de algum módulo, e só enxerga o que o **módulo dele** importa. (CLIs recentes usam `platformBrowser()` em vez de `platformBrowserDynamic()`; o efeito é o mesmo.)

### Estilo moderno (o que o Angular recomenda hoje)

No estilo moderno, o módulo some do caminho. Cada componente é **standalone** (autônomo): declara no próprio `imports` o que o seu template usa. O `main.ts` inicializa direto o componente raiz, junto com uma configuração de aplicação:

```ts
// src/main.ts (moderno)
import { bootstrapApplication } from '@angular/platform-browser';
import { appConfig } from './app/app.config';
import { App } from './app/app';

bootstrapApplication(App, appConfig)
  .catch((err) => console.error(err));
```

```ts
// src/app/app.config.ts (moderno)
import {
  ApplicationConfig,
  provideBrowserGlobalErrorListeners,
} from '@angular/core';
import { provideRouter } from '@angular/router';
import { routes } from './app.routes';

export const appConfig: ApplicationConfig = {
  providers: [
    provideBrowserGlobalErrorListeners(),
    provideRouter(routes),
  ],
};
```

```ts
// src/app/app.ts (moderno): o componente raiz, standalone
import { Component, signal } from '@angular/core';
import { RouterOutlet } from '@angular/router';

@Component({
  imports: [RouterOutlet], // o que o app.html usa: <router-outlet />
  selector: 'app-root',
  styleUrl: './app.css',
  templateUrl: './app.html',
})
export class App {
  protected readonly title = signal('guilda-web');
}
```

O `ApplicationConfig` é a lista de `providers` globais: o que antes ficava no `providers` do `AppModule` agora são funções `provideXxx(...)`, como `provideRouter` (Capítulo 13) e, mais adiante, `provideHttpClient` (Capítulo 16). O seu `app.config.ts` pode ter providers diferentes, conforme a versão do CLI.

| | Clássico (NgModules) | Moderno (standalone) |
|---|---|---|
| Quem declara dependências do template | o módulo (`declarations`/`imports`) | o próprio componente (`imports`) |
| Inicialização | `bootstrapModule(AppModule)` | `bootstrapApplication(App, appConfig)` |
| Configuração global | `providers` do módulo raiz | `appConfig` com `provideXxx()` |
| Boilerplate | maior (um módulo por área) | menor |

Nas versões atuais, `standalone: true` é o padrão e nem aparece mais no decorator; foi a partir do Angular 19. Antes disso, precisava ser escrito em cada componente, e hoje um componente de projeto clássico leva `standalone: false`. Os dois estilos convivem: um componente standalone pode importar um NgModule, e um NgModule pode importar um componente standalone, o que permite migrar um projeto aos poucos.

> [!CUIDADO] "'app-usuario-lista' is not a known element"
> O erro mais comum de quem começa: usar `<app-usuario-lista>` no template e esquecê-lo na lista de dependências. No estilo moderno, falta o componente no `imports` do componente que o usa; no clássico, falta o componente em `declarations` (ou o módulo dele em `imports`). A mensagem aparece no terminal do `ng serve` e no console do navegador.

Uma última observação: se o `package.json` de um projeto recém-criado não lista o `zone.js`, não é esquecimento. CLIs recentes geram aplicações sem ele, e o Angular decide quando atualizar a tela a partir de eventos e de *signals* (Capítulos 9 e 27); projetos antigos importam o `zone.js` e usam um mecanismo mais automático. Para você, no começo, a diferença é invisível.

## Ambientes (environments)

A API não tem o mesmo endereço na sua máquina e em produção: `https://localhost:5001/api` em desenvolvimento, algo como `https://api.guilda.exemplo/api` no ar. Em vez de editar o código a cada deploy, o Angular troca **arquivos de ambiente** durante o build. Em projetos novos eles não vêm prontos; gere-os com:

```bash
ng generate environments
```

O CLI cria `src/environments/environment.ts` e `environment.development.ts` e registra, no `angular.json`, a regra de substituição de arquivos da configuração de desenvolvimento. Preencha-os:

```ts
// src/environments/environment.ts (produção: é a configuração padrão)
export const environment = {
  production: true,
  apiUrl: 'https://api.guilda.exemplo/api',
};
```

```ts
// src/environments/environment.development.ts
export const environment = {
  production: false,
  apiUrl: 'https://localhost:5001/api', // a porta do seu projeto pode variar
};
```

O código **sempre importa o mesmo arquivo**, `environment.ts`; é o build que decide qual conteúdo entra:

```ts
// src/app/features/usuarios/usuario.service.ts (prévia; Capítulo 16)
import { environment } from '../../../environments/environment';

const urlUsuarios = `${environment.apiUrl}/usuarios`;
```

O mecanismo é o `fileReplacements` do `angular.json`: na configuração `development`, o `environment.ts` é *trocado* pelo `environment.development.ts` antes da compilação.

```json
"development": {
  "optimization": false,
  "sourceMap": true,
  "fileReplacements": [
    {
      "replace": "src/environments/environment.ts",
      "with": "src/environments/environment.development.ts"
    }
  ]
}
```

Como `ng serve` usa a configuração de desenvolvimento e `ng build` usa a de produção, cada comando recebe a URL certa sem você tocar em nada.

> [!DICA] Ambiente não é cofre
> Tudo o que entra em `environment` vai **dentro do JavaScript** entregue ao navegador, e qualquer pessoa o lê nas DevTools. Coloque ali URLs e flags, nunca senhas, chaves secretas ou tokens. Segredos pertencem ao backend (Capítulos 19 e 23).

## O angular.json e o package.json (visão geral)

Dois arquivos comandam o projeto, e você raramente os edita, mas precisa saber lê-los.

O **`angular.json`** descreve o *workspace* em termos de **targets** (alvos), cada um com um *builder* (a ferramenta que executa) e *configurations* (variações):

| Trecho | Papel |
|---|---|
| `architect.build` | o alvo do `ng build`, com `browser` (o `main.ts`), `assets`, `styles` e `tsConfig` |
| `architect.serve` | o servidor de desenvolvimento do `ng serve` |
| `architect.test` | o executor dos testes do `ng test` |
| `configurations` | `production` (otimiza, `outputHashing`, `budgets`) e `development` (sem otimização, `sourceMap`) |
| `defaultConfiguration` | qual configuração vale quando você não escolhe: produção no build, desenvolvimento no serve |
| `budgets` | limites de tamanho do pacote: o build avisa (ou falha) se você estourar |

O **`package.json`** é o equivalente npm do `.csproj`: lista as `dependencies` (pacotes que vão para o navegador, como `@angular/core` e `rxjs`) e as `devDependencies` (ferramentas de build, como o CLI, o TypeScript e o executor de testes), além de `scripts` como `"start": "ng serve"`, `"build": "ng build"` e `"test": "ng test"`. Por isso `npm start` e `ng serve` fazem o mesmo.

> [!ROSETA] Pedra de Roseta: o CLI do Angular e o `dotnet`
> Quem vem do .NET já conhece essa dança. O `ng` está para o Angular como o `dotnet` está para o C#:
>
> | Mundo TS/Angular | Mundo C#/.NET |
> |---|---|
> | `ng new guilda-web` | `dotnet new webapi -n Guilda.Api` |
> | `ng serve` (recarrega ao salvar) | `dotnet run` (ou `dotnet watch`) |
> | `ng build` (gera `dist/`) | `dotnet build` / `dotnet publish` |
> | `ng test` | `dotnet test` |
> | `ng generate component` | `dotnet new` (templates) e scaffolding |
> | `package.json` e npm | `.csproj` e NuGet (`dotnet add package`) |
> | `main.ts` com `bootstrapApplication` | `Program.cs` com `WebApplication.CreateBuilder` |
> | `app.config.ts` (`provideXxx`) | `builder.Services.AddXxx(...)` |
> | `environment.ts` / `.development.ts` | `appsettings.json` / `appsettings.Development.json` |
> | `angular.json` | `launchSettings.json` e propriedades do `.csproj` |
> | `node_modules/` | pacotes NuGet em cache |
> | `dist/` | `bin/` e a pasta de `publish` |
>
> O papel do `main.ts` é o mesmo do `Program.cs`: o ponto de entrada onde o framework é montado e onde os serviços globais são registrados.
>
> ```csharp
> // Program.cs (Guilda.Api): o "main.ts" do backend
> var builder = WebApplication.CreateBuilder(args);
> builder.Services.AddControllers(); // como os providers do app.config.ts
>
> var app = builder.Build();
> app.MapControllers();
> app.Run();
> ```
>
> A troca de `environment` por ambiente tem um primo direto: o ASP.NET escolhe `appsettings.Development.json` pela variável `ASPNETCORE_ENVIRONMENT` (Capítulo 19).

## Missões práticas

> [!MISSAO] Missão 8.1 — O alvará
> Instale o ambiente e abra o primeiro terreno:
>
> 1. Confirme `node --version`, instale o CLI e confirme com `ng version`.
> 2. Rode `ng new guilda-web` (CSS, sem SSR) e depois `ng serve`.
> 3. Abra `src/app/app.html`, apague todo o conteúdo e escreva `<h1>Bem-vindo à Guilda</h1>` seguido de `<router-outlet />`. Salve com o navegador aberto.
> 4. Abra as DevTools e localize, na aba *Elements*, a tag `<app-root>` com o seu `h1` dentro.
>
> **Quando terminar:** (1) `http://localhost:4200` mostra o seu título; (2) a página atualizou sem você recarregá-la; (3) você sabe dizer em qual arquivo está o `<app-root>` e em qual está o texto do `h1`. *Gabarito no Apêndice D.*

> [!MISSAO] Missão 8.2 — O mapa dos bairros
> No `guilda-web`:
>
> 1. Crie as pastas `core` e `shared` dentro de `src/app` e gere o componente `features/usuarios/usuario-lista` (use `--dry-run` primeiro).
> 2. Rode `ng generate environments` e preencha `apiUrl` nos dois arquivos (produção e desenvolvimento).
> 3. Faça o `App` guardar `environment.apiUrl` em uma propriedade e exiba-a no template, dentro de um `<p>`. Em seguida, use `<app-usuario-lista />` no `app.html` (lembre-se do `imports`).
>
> **Quando terminar:** (1) a página mostra a URL de desenvolvimento e o texto "usuario-lista works!"; (2) remover o componente do `imports` provoca o erro "is not a known element" no terminal; (3) você sabe dizer qual arquivo o `ng serve` substitui. *Gabarito no Apêndice D.*

> [!MISSAO] Missão 8.3 — Dois estilos, uma cidade (desafio do chefe)
> Compare os dois mundos e inspecione o build:
>
> 1. Crie um segundo projeto com `ng new guilda-legado --standalone=false` e faça uma tabela com **três diferenças** entre `guilda-legado` e `guilda-web` (arquivos, `main.ts`, onde o componente raiz é registrado).
> 2. No `guilda-web`, rode `ng build` e depois `ng build --configuration development`. Para cada um, procure nos arquivos de `dist/guilda-web/browser` qual URL de API foi embutida.
> 3. No `angular.json`, baixe o `maximumWarning` do budget `initial` para `100kB` e rode `ng build` de novo. Depois **restaure** o valor.
>
> **Quando terminar:** (1) sua tabela cita o módulo raiz e o `bootstrapModule` do projeto legado; (2) o build de produção contém a URL de produção, e o de desenvolvimento, a URL local (comprovadas por busca de texto); (3) o terminal exibiu o aviso de budget excedido e o `angular.json` voltou ao original. *Gabarito no Apêndice D.*

> [!LOOT] Loot do Capítulo 8
> - Angular é um framework "bateria incluída" (rotas, formulários, HTTP, DI, testes) em TypeScript; o AngularJS 1.x é outro produto.
> - Você precisa de Node.js LTS recente, do Angular CLI (`npm install --global @angular/cli`) e de um editor com o Angular Language Service.
> - Os cinco comandos: `ng new`, `ng serve`, `ng build`, `ng test` e `ng generate`. O `ng build` usa produção por padrão; o `ng serve`, desenvolvimento.
> - O código entra por `index.html`, depois `main.ts`, que inicializa o componente raiz dentro de `<app-root>`.
> - Clássico: `NgModule` com `declarations` e `bootstrapModule`. Moderno: componentes standalone com `imports` e `bootstrapApplication(App, appConfig)`.
> - Os `environments` são trocados no build por `fileReplacements`; nunca guarde segredos neles.
> - O sufixo `.component` é só convenção de nome, e o `angular.json` define alvos, configurações e budgets.
>
> **Perguntas de revisão**
> 1. Qual é o caminho do `index.html` até o primeiro componente aparecer na tela?
> 2. Quais são as diferenças práticas entre declarar dependências em um `NgModule` e no `imports` de um componente standalone?
> 3. Por que não se coloca uma chave secreta em `environment.ts`?

## Gabarito

### Missão 8.1

```bash
node --version
npm install --global @angular/cli
ng version
ng new guilda-web
cd guilda-web
ng serve
```

```html
<!-- src/app/app.html -->
<h1>Bem-vindo à Guilda</h1>
<router-outlet />
```

A tag `<app-root>` está em `src/index.html`; o texto do `h1` está em `src/app/app.html`, que é o template do componente raiz. O `ng serve` observa os arquivos e recarrega a página a cada salvamento.

### Missão 8.2

```bash
mkdir src/app/core src/app/shared
ng generate component features/usuarios/usuario-lista --dry-run
ng generate component features/usuarios/usuario-lista
ng generate environments
```

```ts
// src/environments/environment.ts
export const environment = {
  production: true,
  apiUrl: 'https://api.guilda.exemplo/api',
};
```

```ts
// src/environments/environment.development.ts
export const environment = {
  production: false,
  apiUrl: 'https://localhost:5001/api',
};
```

```ts
// src/app/app.ts
import { Component, signal } from '@angular/core';
import { RouterOutlet } from '@angular/router';
import { environment } from '../environments/environment';
import { UsuarioLista } from './features/usuarios/usuario-lista/usuario-lista';

@Component({
  imports: [RouterOutlet, UsuarioLista],
  selector: 'app-root',
  styleUrl: './app.css',
  templateUrl: './app.html',
})
export class App {
  protected readonly title = signal('guilda-web');
  protected readonly apiUrl = environment.apiUrl;
}
```

```html
<!-- src/app/app.html -->
<h1>Bem-vindo à Guilda</h1>
<p>API: {{ apiUrl }}</p>
<app-usuario-lista />
<router-outlet />
```

Se você gerou o componente com o sufixo, o arquivo e a classe serão `usuario-lista.component` e `UsuarioListaComponent`; ajuste o `import`. O `ng serve` substitui `environment.ts` por `environment.development.ts` (veja o `fileReplacements` no `angular.json`), por isso a página mostra a URL local.

### Missão 8.3

Diferenças entre os projetos (as três primeiras bastam):

| Aspecto | `guilda-web` (moderno) | `guilda-legado` (clássico) |
|---|---|---|
| Arquivos extras | `app.config.ts` | `app-module.ts` e `app-routing-module.ts` |
| `main.ts` | `bootstrapApplication(App, appConfig)` | `bootstrapModule(AppModule)` |
| Componente raiz | usa `imports` | registrado em `declarations` (e leva `standalone: false`) |

Para procurar as URLs embutidas, no PowerShell, a partir da raiz do `guilda-web`:

```powershell
ng build
Select-String -Path dist\guilda-web\browser\*.js -Pattern "api.guilda"
ng build --configuration development
Select-String -Path dist\guilda-web\browser\*.js -Pattern "localhost:5001"
```

O primeiro `Select-String` deve achar o arquivo `main-*.js` com a URL de produção, e o segundo, o `main.js` com a URL local. Para o budget, deixe o trecho assim, rode `ng build` e restaure `500kB` em seguida:

```json
{
  "type": "initial",
  "maximumWarning": "100kB",
  "maximumError": "1MB"
}
```

O terminal exibe algo como "bundle initial exceeded maximum budget" com o tamanho total do pacote inicial. Os budgets existem para você ser avisado quando uma dependência nova engordar demais a aplicação (Capítulo 27).
