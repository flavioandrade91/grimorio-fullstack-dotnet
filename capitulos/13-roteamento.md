---
numero: 13
titulo: Roteamento
subtitulo: Estradas e portões da cidade
---

> [!CONTO] A cidade de uma praça só
> A cidade de Angular tem uma única praça central: o `<router-outlet>`. Quem anda pela cidade não troca de praça, troca de **cena**: ora a praça mostra o mercado, ora a taverna, ora a ficha de um herói. O que decide a cena é a estrada que o viajante tomou, isto é, a **URL**.
>
> Nas estradas há portões com guardas, que pedem o salvo-conduto antes de deixar passar. E há cidades distantes, que só são construídas quando o primeiro viajante pede para ir até lá (o *lazy loading*). Neste capítulo você vira o engenheiro das estradas.

## O que você vai conquistar

- Definir rotas, exibi-las em um `<router-outlet>` e navegar por `routerLink` e por código.
- Ler parâmetros de rota e de query, do jeito clássico e do jeito moderno.
- Organizar rotas filhas, redirecionamentos e a rota curinga sem cair na armadilha da ordem.
- Carregar partes da aplicação sob demanda, com lazy loading.
- Proteger e preparar rotas com guards funcionais e resolvers.

## SPA: uma página, várias telas

No Capítulo 1 você viu a diferença entre um site que pede uma página nova ao servidor a cada clique e uma **SPA** (*Single Page Application*), que carrega o HTML uma vez e troca as telas no próprio navegador. Quem faz essa troca é o **Router** do Angular. Ele observa a URL (usando a *History API* do navegador), encontra a primeira rota que combina com ela e **renderiza o componente dela** dentro do `<router-outlet>`. A página não recarrega, e o endereço na barra continua mudando, para os botões "voltar" e "favoritos" funcionarem.

> [!CUIDADO] O F5 em /usuarios/42 pede ao servidor
> Se o usuário apertar F5 em `/usuarios/42`, o navegador pede **essa URL ao servidor**, que não conhece nenhuma pasta `usuarios/42`. O servidor precisa ser configurado para devolver o `index.html` do Angular em qualquer caminho que não seja da API. O servidor de desenvolvimento (`ng serve`) já faz isso; em produção, você configura (com ASP.NET Core, veja a Pedra de Roseta, e o Capítulo 28 para o deploy).

## Configurando as rotas

Uma rota é um objeto que liga um **caminho** a um **componente**. As propriedades que você mais usará:

| Propriedade | Para quê |
|---|---|
| `path` | O trecho da URL, **sem** barra inicial (com ela, o Angular lança erro): `'usuarios'`, `'usuarios/:id'` |
| `component` | O componente exibido no outlet |
| `redirectTo` + `pathMatch` | Redireciona para outro caminho |
| `title` | O título da aba do navegador |
| `children` | Rotas aninhadas |
| `loadComponent` / `loadChildren` | Carregamento sob demanda |
| `canActivate`, `resolve`... | Guards e resolvers (mais adiante) |

A regra mais importante: **o roteador usa a primeira rota que combina**, na ordem do array. Ordem errada é a causa número um de "minha rota nunca abre".

### Estilo clássico (o que tutoriais e projetos legados usam)

Rotas vivem em um módulo próprio, importado pelo módulo raiz:

```ts
// src/app/app-routing.module.ts
import { Routes, RouterModule } from '@angular/router';
import { NgModule } from '@angular/core';
import { PracaComponent } from './praca/praca.component';
import { ExpedicaoComponent } from './expedicao/expedicao.component';

const rotas: Routes = [
  { path: '', component: PracaComponent },
  { path: 'expedicao/:codigo', component: ExpedicaoComponent },
  { path: '**', redirectTo: '' }, // curinga: qualquer endereço volta à praça
];

@NgModule({
  imports: [RouterModule.forRoot(rotas)], // raiz: uma vez por aplicação
  exports: [RouterModule],                // libera <router-outlet>, routerLink
})
export class AppRoutingModule {}
```

O `forRoot` é para a aplicação toda (uma vez só); módulos de funcionalidades usam `RouterModule.forChild(rotas)`. Repare no curinga `**`: ele **esconde erros**, porque qualquer URL errada vira, em silêncio, a praça inicial. Falaremos disso já já.

### Estilo moderno (o que o Angular recomenda hoje)

Sem módulos: as rotas são só um array exportado, e o `provideRouter` as registra na configuração da aplicação (o `app.config.ts` do Capítulo 8):

```ts
// src/app/app.routes.ts
import { Routes } from '@angular/router';
import { InicioComponent } from './inicio.component';
import { UsuarioListaComponent }
  from './features/usuarios/usuario-lista.component';
import { UsuarioDetalheComponent }
  from './features/usuarios/usuario-detalhe.component';
import { NaoEncontradoComponent } from './nao-encontrado.component';

export const routes: Routes = [
  { path: '', component: InicioComponent, title: 'Início' },
  { path: 'usuarios', component: UsuarioListaComponent, title: 'Usuários' },
  { path: 'usuarios/:id', component: UsuarioDetalheComponent },
  { path: '**', component: NaoEncontradoComponent, title: 'Não encontrado' },
];
```

```ts
// src/app/app.config.ts
import { ApplicationConfig } from '@angular/core';
import { provideRouter, withComponentInputBinding } from '@angular/router';
import { routes } from './app.routes';

export const appConfig: ApplicationConfig = {
  providers: [provideRouter(routes, withComponentInputBinding())],
};
```

Falta o outlet e o menu. O componente raiz importa as diretivas do roteador:

```ts
// src/app/app.component.ts
import { Component } from '@angular/core';
import { RouterLink, RouterLinkActive, RouterOutlet } from '@angular/router';

@Component({
  selector: 'app-root',
  imports: [RouterOutlet, RouterLink, RouterLinkActive],
  template: `
    <nav>
      <a routerLink="/" routerLinkActive="ativo"
         [routerLinkActiveOptions]="{ exact: true }">Início</a>
      <a routerLink="/usuarios" routerLinkActive="ativo">Usuários</a>
    </nav>
    <main>
      <router-outlet />
    </main>
  `,
})
export class AppComponent {}
```

O `routerLinkActive="ativo"` acrescenta a classe `ativo` ao link da rota atual (para o CSS destacá-lo). No link da raiz, o `exact: true` é essencial: sem ele, o `/` combinaria com **toda** URL e o "Início" ficaria sempre aceso. Para quem usa leitor de tela, acrescente `ariaCurrentWhenActive="page"` aos links: o atributo `aria-current` anuncia qual é a "página atual" do menu (acessibilidade, Capítulo 2).

### A rota curinga, os redirecionamentos e a ordem

Dois detalhes que derrubam muita gente:

- **`**` vai sempre por último**, justamente porque combina com tudo. E prefira exibir uma página "não encontrada" (como acima) a redirecionar para a home: o redirecionamento apaga o erro, e o usuário que digitou o endereço errado nunca descobre.
- **Redirecionar a raiz** pede `pathMatch: 'full'`:

```ts
{ path: '', redirectTo: 'usuarios', pathMatch: 'full' },
```

O padrão do `pathMatch` é `'prefix'`, e o caminho vazio é prefixo de **qualquer** URL: a regra capturaria tudo. Por isso o Angular nem aceita um redirecionamento de `path: ''` sem `pathMatch` (a aplicação falha ao iniciar com o erro `NG04014`). Com `'full'`, a regra só vale quando a URL inteira está vazia.

## Navegando: por links e por código

No template, o link do roteador troca a tela **sem recarregar a página**. Já um `<a href="/usuarios">` comum pede uma página nova ao servidor, e a aplicação inteira recomeça.

```html
<!-- caminho simples -->
<a routerLink="/usuarios">Usuários</a>
<!-- segmentos como array: o id entra sem concatenar texto -->
<a [routerLink]="['/usuarios', u.id]">{{ u.nome }}</a>
<!-- query string: /usuarios?busca=ana&pagina=1 -->
<a routerLink="/usuarios" [queryParams]="{ busca: 'ana', pagina: 1 }">Ana</a>
```

Os links também podem ser **relativos** (`routerLink="novo"`, `routerLink="../"`) à rota onde estão.

Para navegar de dentro do código (depois de salvar um formulário, por exemplo), você injeta o `Router`:

```ts
private router = inject(Router);

salvar(): void {
  // ... salva ...
  this.router.navigate(['/usuarios', novoId]);        // por segmentos
  // ou: this.router.navigateByUrl('/usuarios/42?aba=tarefas'); // URL pronta
}
```

`navigate` recebe os segmentos (e opções como `queryParams` e `replaceUrl`) e devolve uma `Promise<boolean>`: `true` se a navegação aconteceu.

> [!DICA] A URL é parte da interface
> Aprendiz, guarde na URL tudo o que o usuário deveria poder **favoritar ou compartilhar**: qual usuário, qual aba, o termo da busca, a página da lista. Estado que só vive em variáveis desaparece no F5. Parâmetros de rota (`/usuarios/42`) identificam **qual** recurso; parâmetros de query (`?busca=ana`) opcionais refinam **como** vê-lo.

## Lendo parâmetros da rota

A rota `usuarios/:id` guarda o trecho dinâmico no parâmetro `id`. Todo parâmetro de rota chega como **texto** (a URL é texto), e a conversão para número é com você.

### Estilo clássico (o que tutoriais e projetos legados usam)

```ts
// src/app/features/usuarios/usuario-detalhe.component.ts
import { Component, OnInit } from '@angular/core';
import { ActivatedRoute, Router } from '@angular/router';
import { Usuario } from './usuario.model';
import { UsuarioService } from './usuario.service';

@Component({
  selector: 'app-usuario-detalhe',
  template: `
    @if (usuario) {
      <h2>{{ usuario.nome }}</h2>
    } @else {
      <p>Usuário não encontrado.</p>
    }
    <button (click)="voltar()">Voltar</button>
  `,
})
export class UsuarioDetalheComponent implements OnInit {
  usuario?: Usuario;

  constructor(
    private route: ActivatedRoute,
    private router: Router,
    private servico: UsuarioService,
  ) {}

  ngOnInit(): void {
    // paramMap é um Observable: reage quando só o :id muda
    this.route.paramMap.subscribe((params) => {
      const id = Number(params.get('id'));
      this.usuario = this.servico.obter(id);
    });
  }

  voltar(): void { this.router.navigate(['/usuarios']); }
}
```

O `ActivatedRoute` é o "crachá" da rota ativa: carrega parâmetros, query params e dados. Por que `paramMap.subscribe` em vez do `route.snapshot.paramMap.get('id')`? Porque, ao ir de `/usuarios/1` para `/usuarios/2`, o Angular **reaproveita** a mesma instância do componente (a rota é a mesma, só o parâmetro mudou). O `snapshot` é uma foto tirada uma vez; o `ngOnInit` não roda de novo, e a tela ficaria presa no usuário 1. O Observable avisa a cada mudança. (Observables são o assunto do Capítulo 15. Aqui, saiba que o roteador cuida do cancelamento: as assinaturas do `ActivatedRoute` **não** precisam de `unsubscribe`. E este estilo, com campos simples atualizados num `subscribe`, pressupõe o Zone.js, comum nos projetos legados; em projetos sem ele, use signals, como no estilo moderno.)

### Estilo moderno (o que o Angular recomenda hoje)

Com `withComponentInputBinding()` (já ligado no `app.config.ts` acima), o roteador **entrega os parâmetros direto nos inputs** do componente, com o mesmo nome:

```ts
// src/app/features/usuarios/usuario-detalhe.component.ts
import {
  Component, computed, inject, input, numberAttribute,
} from '@angular/core';
import { RouterLink } from '@angular/router';
import { UsuarioService } from './usuario.service';

@Component({
  selector: 'app-usuario-detalhe',
  imports: [RouterLink],
  template: `
    @if (usuario(); as u) {
      <h2>{{ u.nome }}</h2>
      <p>{{ u.email }}</p>
    } @else {
      <p>Usuário não encontrado.</p>
    }
    <a routerLink="/usuarios">Voltar</a>
  `,
})
export class UsuarioDetalheComponent {
  // O :id chega como texto e é convertido em número aqui.
  id = input.required({ transform: numberAttribute });

  private servico = inject(UsuarioService);
  usuario = computed(() => this.servico.obter(this.id()));
}
```

Sem `ActivatedRoute`, sem `subscribe`, sem `ngOnInit`: o `computed` se recalcula quando o `id` muda. A função `numberAttribute` converte o texto em número.

O mesmo vale para a **query string**. A lista abaixo recebe `?busca=ana` no input `busca` e atualiza a URL quando o usuário busca:

```ts
// src/app/features/usuarios/usuario-lista.component.ts
import { Component, computed, inject, input } from '@angular/core';
import { Router, RouterLink } from '@angular/router';
import { UsuarioService } from './usuario.service';

@Component({
  selector: 'app-usuario-lista',
  imports: [RouterLink],
  template: `
    <input #campo [value]="busca() ?? ''" placeholder="Buscar">
    <button (click)="buscar(campo.value)">Buscar</button>
    <ul>
      @for (u of filtrados(); track u.id) {
        <li><a [routerLink]="['/usuarios', u.id]">{{ u.nome }}</a></li>
      }
    </ul>
  `,
})
export class UsuarioListaComponent {
  busca = input<string>(); // vem de ?busca=..., ou undefined se não houver
  private servico = inject(UsuarioService);
  private router = inject(Router);

  filtrados = computed(() => {
    const termo = (this.busca() ?? '').toLowerCase();
    return this.servico.listar().filter(
      (u) => u.nome.toLowerCase().includes(termo));
  });

  buscar(termo: string): void {
    // [] = "na rota atual"; null remove o parâmetro da URL
    this.router.navigate([], { queryParams: { busca: termo || null } });
  }
}
```

> [!CUIDADO] Ordem das rotas filhas: o específico antes do genérico
> Com `usuarios/novo` e `usuarios/:id`, a palavra `novo` **combina com `:id`** (um parâmetro aceita qualquer texto). Se `:id` vier primeiro, o botão "Novo usuário" abre o detalhe do "usuário" `novo`. Coloque sempre as rotas fixas (`novo`) **antes** das com parâmetro (`:id`).

## Rotas filhas e lazy loading

Quando várias rotas pertencem à mesma área, você as agrupa sob um caminho comum com `children`. Um array de rotas pode até viver **em outro arquivo**, o que abre a porta para o lazy loading:

```ts
// src/app/features/usuarios/usuarios.routes.ts
import { Routes } from '@angular/router';
import { UsuarioListaComponent } from './usuario-lista.component';
import { UsuarioNovoComponent } from './usuario-novo.component';
import { UsuarioDetalheComponent } from './usuario-detalhe.component';

export const USUARIOS_ROUTES: Routes = [
  { path: '', component: UsuarioListaComponent, title: 'Usuários' },
  { path: 'novo', component: UsuarioNovoComponent, title: 'Novo usuário' },
  { path: ':id', component: UsuarioDetalheComponent },
];
```

No `app.routes.ts`, em vez de importar os componentes de usuários **no topo** (o que os coloca no pacote inicial), a rota aponta para o arquivo por um `import()` dinâmico:

```ts
// src/app/app.routes.ts
import { Routes } from '@angular/router';

export const routes: Routes = [
  { path: '', redirectTo: 'usuarios', pathMatch: 'full' },
  {
    path: 'usuarios',
    loadChildren: () =>
      import('./features/usuarios/usuarios.routes')
        .then((m) => m.USUARIOS_ROUTES),
  },
  {
    path: '**',
    loadComponent: () =>
      import('./nao-encontrado.component')
        .then((m) => m.NaoEncontradoComponent),
  },
];
```

O build separa tudo o que só `usuarios` usa em um **chunk** (um arquivo JavaScript à parte), e o navegador só baixa esse arquivo **na primeira visita** a `/usuarios`. É o *lazy loading* (carregamento preguiçoso). Para ver: abra as DevTools na aba **Network**, carregue a home e navegue até Usuários; um novo `chunk-XXXX.js` aparece na hora. Ganho: o primeiro carregamento fica menor, e a aplicação abre mais rápido (o Capítulo 27 mede isso).

Use `loadComponent` para um componente isolado e `loadChildren` para um grupo de rotas. Se você quiser baixar os chunks em segundo plano, depois que a aplicação já abriu, existe a opção `withPreloading(PreloadAllModules)` no `provideRouter`.

No estilo clássico, o lazy loading era por **módulo**: `loadChildren: () => import('./usuarios/usuarios.module').then((m) => m.UsuariosModule)`, com as rotas do módulo declaradas em `RouterModule.forChild(...)`. O princípio é o mesmo.

> [!DICA] Uma feature, um arquivo de rotas
> Mantenha o `app.routes.ts` enxuto, só com as grandes áreas (`usuarios`, `login`, o curinga), e dê a cada feature o seu `*.routes.ts`, como o `usuarios.routes.ts` acima. O lazy loading fica trivial, os caminhos ficam perto dos componentes a que pertencem, e dois colegas mexendo em features diferentes não brigam no mesmo arquivo.

## Guards: os guardas dos portões

Um **guard** é uma função que o roteador consulta **antes** de completar uma navegação. A resposta é `true` (pode passar), `false` (bloqueie) ou uma `UrlTree` (redirecione para lá). O mais comum, o `CanActivateFn`, protege a entrada numa rota. Vamos usar um serviço de sessão simplificado (a autenticação de verdade, com JWT, é o Capítulo 23):

```ts
// src/app/core/sessao.service.ts
import { Injectable, signal } from '@angular/core';

@Injectable({ providedIn: 'root' })
export class SessaoService {
  private _logado = signal(false);
  readonly logado = this._logado.asReadonly();

  entrar(): void { this._logado.set(true); }
  sair(): void { this._logado.set(false); }
}
```

```ts
// src/app/core/autenticado.guard.ts
import { inject } from '@angular/core';
import { CanActivateFn, Router } from '@angular/router';
import { SessaoService } from './sessao.service';

export const autenticadoGuard: CanActivateFn = (route, state) => {
  const sessao = inject(SessaoService);
  const router = inject(Router);

  // Sem sessão: redireciona para o login, lembrando para onde ia.
  return sessao.logado()
    ? true
    : router.createUrlTree(['/login'], {
        queryParams: { retorno: state.url },
      });
};
```

Repare que o guard é uma **função** que chama `inject()` (Capítulo 12): funções só conseguem pedir serviços assim. Para ativá-lo, basta listá-lo na rota:

```ts
{ path: 'usuarios', canActivate: [autenticadoGuard], loadChildren: /* ... */ },
```

Os outros guardas do portão:

| Guard | Pergunta que responde |
|---|---|
| `canActivate` | Posso **entrar** nesta rota? |
| `canActivateChild` | Posso entrar em qualquer **filha** desta rota? |
| `canDeactivate` | Posso **sair** desta tela (ex.: há alterações não salvas)? |
| `canMatch` | Esta rota sequer **existe** para mim? Se não, o chunk lazy nem é baixado. |

O `canDeactivate` casa com os formulários do Capítulo 14: ele recebe o componente e pergunta, por exemplo, se o formulário está "sujo" (`dirty`) antes de deixá-lo sair. Nos projetos legados você encontrará guards como **classes** que implementam `CanActivate`; o Angular hoje recomenda as funções, que são mais curtas e compõem melhor.

> [!CUIDADO] Guard não é segurança
> O guard roda **no navegador**, e o navegador é do usuário: ele pode editar o JavaScript, ou chamar a API direto, sem passar por rota nenhuma. O guard serve para a **experiência** (esconder o que o usuário não pode usar). Quem protege os dados é a API, com `[Authorize]` (Capítulo 23).

## Resolvers: a bagagem que chega antes do viajante

Um **resolver** busca os dados de que uma rota precisa **antes** de ativá-la: o componente já nasce com tudo na mão.

```ts
// src/app/features/usuarios/usuario.resolver.ts
import { inject } from '@angular/core';
import { ResolveFn } from '@angular/router';
import { Usuario } from './usuario.model';
import { UsuarioService } from './usuario.service';

export const usuarioResolver: ResolveFn<Usuario | undefined> = (route) => {
  const id = Number(route.paramMap.get('id'));
  return inject(UsuarioService).obter(id);
};
```

Na rota: `{ path: ':id', component: UsuarioDetalheComponent, resolve: { usuario: usuarioResolver } }`. Com `withComponentInputBinding()`, o resultado chega num input chamado `usuario` (`usuario = input<Usuario>()`), sem nenhum `ActivatedRoute`.

Uma opinião honesta: resolvers têm um custo. A navegação **espera** o resolver terminar, e com uma API lenta o usuário olha para a tela antiga sem feedback. Muitas equipes preferem que o componente apareça logo e mostre um "carregando". Reserve o resolver para quando a tela **não faz sentido sem o dado** ou quando você precisa redirecionar se ele falhar.

> [!ROSETA] Pedra de Roseta: as duas tabelas de rotas
> Um sistema full stack tem **dois roteadores**, e é fácil confundi-los: o do Angular decide qual **tela** abrir (`/usuarios/42`, na barra de endereço); o do ASP.NET decide qual **método** da API atender (`/api/usuarios/42`, uma chamada de dados).
>
> | Mundo TS/Angular | Mundo C#/.NET |
> |---|---|
> | `path: 'usuarios/:id'` | `[HttpGet("{id:int}")]` no controller |
> | `:id` (sempre texto) | `{id:int}` (a *route constraint* já tipa) |
> | `**` + servidor devolvendo o `index.html` | `app.MapFallbackToFile("index.html")` |
> | Guard (`canActivate`) | `[Authorize]`, policies e middleware, que rodam no **servidor** |
> | `Router.navigate(...)` | `Redirect(...)`, `RedirectToAction(...)` |
> | Resolver, lazy loading | Sem par direto |
>
> ```csharp
> // UsuariosController.cs: a rota da API, não a da tela
> [ApiController]
> [Route("api/[controller]")]            // => /api/usuarios
> public class UsuariosController : ControllerBase
> {
>     [HttpGet("{id:int}")]              // => GET /api/usuarios/42
>     public ActionResult<UsuarioDto> Obter(int id) =>
>         Ok(new UsuarioDto(id, "Ana", "ana@guilda.dev", true));
> }
>
> // Program.cs: se a URL não é da API, entrega o Angular
> app.MapControllers();
> app.MapFallbackToFile("index.html");
> ```
>
> **Onde o paralelo acaba:** o resolver não tem par no .NET (o mais parecido é o *model binding*, que prepara os parâmetros antes da action rodar), e o lazy loading não existe no lado do servidor. Já o guard tem um **par, mas com poderes diferentes**: o `[Authorize]` protege de verdade, e o guard só cuida da interface. O Capítulo 19 detalha a rota da API, e o 28, o deploy.

## Missões práticas

> [!MISSAO] Missão 13.1 — O mapa da cidade
> Monte uma aplicação com três rotas: **Início** (`''`), **Sobre** (`'sobre'`) e uma página "não encontrado" (`'**'`). Coloque um menu com `routerLink` e `routerLinkActive` e um `<router-outlet>`. Acrescente, **fora** do outlet, um campo de texto qualquer.
>
> **Quando terminar:** (1) o link da página atual fica destacado (e o "Início" só quando você está na raiz); (2) uma URL inexistente mostra "não encontrado"; (3) o texto digitado no campo fora do outlet **permanece** ao trocar de página, prova de que nada recarregou; (4) cada rota muda o título da aba. *Gabarito no Apêndice D.*

> [!MISSAO] Missão 13.2 — A estrada do usuário
> Crie as rotas `usuarios` (lista), `usuarios/novo` e `usuarios/:id` (detalhe), usando `provideRouter(routes, withComponentInputBinding())` e o `UsuarioService` do Capítulo 12. A lista tem links `[routerLink]="['/usuarios', u.id]"`, um campo de busca que atualiza `?busca=` na URL, e o detalhe tem botões **Anterior**, **Próximo** e **Voltar** (com `Router.navigate`).
>
> **Quando terminar:** (1) `/usuarios/novo` abre a tela "novo", e não o detalhe; (2) recarregar a página em `/usuarios?busca=ana` mantém a lista filtrada; (3) "Próximo" e "Anterior" trocam o usuário exibido sem sair da tela; (4) um id inexistente mostra "Usuário não encontrado". *Gabarito no Apêndice D.*

> [!MISSAO] Missão 13.3 — Os portões da cidade (desafio do chefe)
> Evolua a Missão 13.2:
>
> - mova as rotas de usuários para `usuarios.routes.ts`, carregado com `loadChildren`;
> - crie o `SessaoService` e o `autenticadoGuard`, que redireciona para `/login?retorno=...`; a tela de login tem um botão "Entrar" que, depois de logar, volta para a URL de `retorno`;
> - crie um `usuarioResolver` para a rota de detalhe (resultado no input `usuario`);
> - na tela `novo`, um `canDeactivate` pede confirmação se o campo "nome" tiver texto.
>
> **Quando terminar:** (1) na aba Network, o chunk de usuários só é baixado ao visitar `/usuarios` pela primeira vez; (2) sem estar logado, abrir `/usuarios/2` leva ao login, e depois de entrar você cai em `/usuarios/2`; (3) o detalhe recebe o usuário pelo resolver, sem `ActivatedRoute`; (4) sair de `novo` com texto digitado pergunta antes. *Gabarito no Apêndice D.*

> [!LOOT] Loot do Capítulo 13
> - O Router casa a URL com a **primeira** rota da lista e mostra o componente no `<router-outlet>`, sem recarregar a página.
> - Moderno: `Routes` em `app.routes.ts` + `provideRouter`. Clássico: `RouterModule.forRoot`/`forChild`.
> - `routerLink` e `Router.navigate` navegam sem recarregar; `<a href>` recarrega tudo. `routerLinkActive` destaca o link atual.
> - Parâmetros de rota chegam como texto: `paramMap` (Observable, clássico) ou inputs com `withComponentInputBinding()` + `numberAttribute` (moderno).
> - Ordem importa: rotas fixas antes das com `:param`; `**` por último; redirecionar a raiz exige `pathMatch: 'full'`.
> - Lazy loading (`loadComponent`/`loadChildren`) divide o pacote em chunks baixados sob demanda.
> - Guards funcionais (`canActivate`, `canDeactivate`, `canMatch`) controlam a navegação, mas só a API protege dados; resolvers carregam dados antes da rota.
>
> **Perguntas de revisão**
> 1. Por que o Angular recusa `{ path: '', redirectTo: 'usuarios' }` sem `pathMatch`, e o que `'full'` muda?
> 2. Ao ir de `/usuarios/1` para `/usuarios/2`, o `ngOnInit` roda de novo? O que isso muda na forma de ler o `id`?
> 3. Por que um guard de autenticação no Angular não substitui o `[Authorize]` na API?

## Gabarito

### Missão 13.1

```ts
// src/app/app.routes.ts
import { Routes } from '@angular/router';
import { InicioComponent } from './inicio.component';
import { SobreComponent } from './sobre.component';
import { NaoEncontradoComponent } from './nao-encontrado.component';

export const routes: Routes = [
  { path: '', component: InicioComponent, title: 'Início' },
  { path: 'sobre', component: SobreComponent, title: 'Sobre' },
  { path: '**', component: NaoEncontradoComponent, title: 'Não encontrado' },
];
```

```ts
// src/app/app.config.ts
import { ApplicationConfig } from '@angular/core';
import { provideRouter } from '@angular/router';
import { routes } from './app.routes';

export const appConfig: ApplicationConfig = {
  providers: [provideRouter(routes)],
};
```

```ts
// src/app/app.component.ts
import { Component } from '@angular/core';
import { RouterLink, RouterLinkActive, RouterOutlet } from '@angular/router';

@Component({
  selector: 'app-root',
  imports: [RouterOutlet, RouterLink, RouterLinkActive],
  template: `
    <nav>
      <a routerLink="/" routerLinkActive="ativo"
         [routerLinkActiveOptions]="{ exact: true }">Início</a>
      <a routerLink="/sobre" routerLinkActive="ativo">Sobre</a>
    </nav>
    <input placeholder="Eu fico fora do outlet">
    <router-outlet />
  `,
})
export class AppComponent {}
```

```ts
// src/app/inicio.component.ts (sobre e nao-encontrado são iguais)
import { Component } from '@angular/core';

@Component({ selector: 'app-inicio', template: `<h2>Início</h2>` })
export class InicioComponent {}
```

O campo fora do outlet pertence ao `AppComponent`, que nunca é destruído: o texto sobrevive porque a página não recarrega. O `exact: true` evita que o "Início" fique ativo em todas as URLs.

### Missão 13.2

```ts
// src/app/app.routes.ts
import { Routes } from '@angular/router';
import { UsuarioListaComponent }
  from './features/usuarios/usuario-lista.component';
import { UsuarioNovoComponent }
  from './features/usuarios/usuario-novo.component';
import { UsuarioDetalheComponent }
  from './features/usuarios/usuario-detalhe.component';

export const routes: Routes = [
  { path: '', redirectTo: 'usuarios', pathMatch: 'full' },
  { path: 'usuarios', component: UsuarioListaComponent },
  { path: 'usuarios/novo', component: UsuarioNovoComponent }, // antes de :id
  { path: 'usuarios/:id', component: UsuarioDetalheComponent },
];
```

A lista é a do capítulo (com `busca` e `buscar()`). O detalhe ganha os botões de navegação:

```ts
// src/app/features/usuarios/usuario-detalhe.component.ts
import {
  Component, computed, inject, input, numberAttribute,
} from '@angular/core';
import { Router } from '@angular/router';
import { UsuarioService } from './usuario.service';

@Component({
  selector: 'app-usuario-detalhe',
  template: `
    @if (usuario(); as u) {
      <h2>{{ u.nome }}</h2>
      <p>{{ u.email }}</p>
    } @else {
      <p>Usuário não encontrado.</p>
    }
    <button (click)="ir(id() - 1)">Anterior</button>
    <button (click)="ir(id() + 1)">Próximo</button>
    <button (click)="voltar()">Voltar</button>
  `,
})
export class UsuarioDetalheComponent {
  id = input.required({ transform: numberAttribute });
  private servico = inject(UsuarioService);
  private router = inject(Router);
  usuario = computed(() => this.servico.obter(this.id()));

  ir(id: number): void { this.router.navigate(['/usuarios', id]); }
  voltar(): void { this.router.navigate(['/usuarios']); }
}
```

```ts
// src/app/features/usuarios/usuario-novo.component.ts
import { Component } from '@angular/core';

// Tela de apoio: o formulário de verdade chega no Capítulo 14.
@Component({ selector: 'app-usuario-novo', template: `<h2>Novo</h2>` })
export class UsuarioNovoComponent {}
```

`usuarios/novo` vem antes de `usuarios/:id`, senão `novo` seria lido como um id. Como o detalhe usa `input` + `computed`, trocar de `/usuarios/1` para `/usuarios/2` recalcula o usuário na mesma instância.

### Missão 13.3

```ts
// src/app/app.routes.ts
import { Routes } from '@angular/router';
import { autenticadoGuard } from './core/autenticado.guard';
import { LoginComponent } from './login.component';

export const routes: Routes = [
  { path: '', redirectTo: 'usuarios', pathMatch: 'full' },
  { path: 'login', component: LoginComponent },
  {
    path: 'usuarios',
    canActivate: [autenticadoGuard],
    loadChildren: () =>
      import('./features/usuarios/usuarios.routes')
        .then((m) => m.USUARIOS_ROUTES),
  },
  {
    path: '**',
    loadComponent: () =>
      import('./nao-encontrado.component')
        .then((m) => m.NaoEncontradoComponent),
  },
];
```

```ts
// src/app/features/usuarios/usuarios.routes.ts
import { Routes } from '@angular/router';
import { sairSemPerderGuard } from '../../core/sair-sem-perder.guard';
import { UsuarioDetalheComponent } from './usuario-detalhe.component';
import { UsuarioListaComponent } from './usuario-lista.component';
import { UsuarioNovoComponent } from './usuario-novo.component';
import { usuarioResolver } from './usuario.resolver';

export const USUARIOS_ROUTES: Routes = [
  { path: '', component: UsuarioListaComponent, title: 'Usuários' },
  {
    path: 'novo',
    component: UsuarioNovoComponent,
    canDeactivate: [sairSemPerderGuard],
  },
  {
    path: ':id',
    component: UsuarioDetalheComponent,
    resolve: { usuario: usuarioResolver },
  },
];
```

```ts
// src/app/login.component.ts
import { Component, inject, input } from '@angular/core';
import { Router } from '@angular/router';
import { SessaoService } from './core/sessao.service';

@Component({
  selector: 'app-login',
  template: `<button (click)="entrar()">Entrar</button>`,
})
export class LoginComponent {
  retorno = input<string>(); // vem de /login?retorno=...
  private sessao = inject(SessaoService);
  private router = inject(Router);

  entrar(): void {
    this.sessao.entrar();
    this.router.navigateByUrl(this.retorno() ?? '/usuarios');
  }
}
```

```ts
// src/app/core/sair-sem-perder.guard.ts
import { CanDeactivateFn } from '@angular/router';

export interface ComSaidaProtegida {
  podeSair(): boolean;
}

export const sairSemPerderGuard: CanDeactivateFn<ComSaidaProtegida> =
  (componente) =>
    componente.podeSair() || confirm('Descartar o que foi digitado?');
```

```ts
// src/app/features/usuarios/usuario-novo.component.ts
import { Component } from '@angular/core';
import { ComSaidaProtegida } from '../../core/sair-sem-perder.guard';

@Component({
  selector: 'app-usuario-novo',
  template: `<input #nome placeholder="Nome" (input)="texto = nome.value">`,
})
export class UsuarioNovoComponent implements ComSaidaProtegida {
  texto = '';
  podeSair(): boolean { return this.texto.trim() === ''; }
}
```

```ts
// src/app/features/usuarios/usuario-detalhe.component.ts
import { Component, input } from '@angular/core';
import { Usuario } from './usuario.model';

@Component({
  selector: 'app-usuario-detalhe',
  template: `
    @if (usuario(); as u) {
      <h2>{{ u.nome }}</h2>
    } @else {
      <p>Usuário não encontrado.</p>
    }
  `,
})
export class UsuarioDetalheComponent {
  // Entregue pelo resolver: nome do input = chave em "resolve".
  usuario = input<Usuario>();
}
```

O `SessaoService`, o `autenticadoGuard` e o `usuarioResolver` são os do capítulo. Como `usuarios` é carregado por `loadChildren`, o chunk só vem depois que o guard libera a rota. O guard devolve uma `UrlTree` para `/login` com o `retorno`; o login lê esse valor em um input (graças ao `withComponentInputBinding`) e usa `navigateByUrl` para voltar.
