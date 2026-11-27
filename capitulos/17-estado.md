---
numero: 17
titulo: Gerenciamento de Estado
subtitulo: Quem guarda o inventário do herói
---

> [!CONTO] O inventário do herói
> Todo herói de RPG carrega um **inventário**: pontos de vida, mana, ouro, poções. Agora imagine que cada NPC da cidade guardasse a *sua própria cópia* do inventário do herói. O ferreiro acha que ele tem 50 moedas; o estalajadeiro, 80; o mapa na parede, 12. Ninguém concorda, e a próxima compra vira confusão.
>
> A solução de qualquer bom jogo é ter **um dono** para cada informação e uma regra clara de quem pode alterá-la. Em aplicações Angular o nome disso é **gerenciamento de estado**. Neste capítulo você sobe uma escada, degrau por degrau, e aprende o mais difícil: saber **quando parar de subir**.

## O que você vai conquistar

- Definir *estado* e separar os tipos (local, compartilhado, do servidor, da URL).
- Percorrer a escada: estado local, serviço com signals, serviço com `BehaviorSubject` e NgRx.
- Montar uma pequena store de `Usuario` com `signal`, `computed` e `update`.
- Aplicar os princípios que evitam bugs: fonte única da verdade, imutabilidade e dados derivados.
- Decidir com critério quando o NgRx vale a pena (e quando é exagero).

## O que é estado, e por que ele dá dor de cabeça

**Estado** (*state*) é o conjunto de dados que descreve a aplicação **neste instante** e pode mudar com o tempo: a lista de usuários carregada, o texto da busca, se o menu está aberto, quem está logado. A tela é uma função do estado: `tela = f(estado)`. Mudou o estado, a tela muda; o resto é encanamento.

O estado vem em sabores diferentes, e cada um mora num lugar:

| Tipo | Exemplo | Onde mora |
|---|---|---|
| Local de UI | menu aberto, aba ativa | no componente (`signal`) |
| De formulário | campos, erros de validação | `FormGroup` (Capítulo 14) |
| Compartilhado | usuário logado, carrinho, tema | serviço ou store |
| Do servidor | lista de usuários, tarefas | o banco manda; o front guarda uma **cópia** |
| Da URL | página atual, filtro, id | rota e query params (Capítulo 13) |

Repare no estado **do servidor**: a verdade está no banco de dados, e o navegador só guarda uma **cópia emprestada**, que pode ficar velha. Muitos problemas de "estado" são, na verdade, problemas de cache.

A dor aparece quando **o mesmo dado vive em vários lugares** e eles se desencontram. Quatro princípios previnem quase tudo:

1. **Fonte única da verdade:** cada dado tem um dono. Os outros leem.
2. **Derive, não duplique:** o que dá para calcular (total, filtro aplicado) não é guardado; é calculado com `computed`.
3. **Imutabilidade:** em vez de mexer na lista, crie uma lista nova. Mudanças ficam rastreáveis e a detecção é barata.
4. **Mudança controlada:** o estado só é alterado por métodos do dono. Quem consome só lê.

> [!CUIDADO] Estado duplicado é bug agendado
> Guardar `usuarios` e, ao lado, `totalUsuarios = 12` parece inofensivo, até alguém adicionar um usuário e esquecer de atualizar o total. O total é **derivado** da lista: `computed(() => usuarios().length)` nunca fica desatualizado.

## A escada de complexidade

Existem várias ferramentas, e a tentação é pegar a maior logo de saída. Pense numa escada: você só sobe o degrau seguinte quando o atual **começa a doer**.

| Degrau | Ferramenta | Use quando... | Custo |
|---|---|---|---|
| 1 | `signal` no componente | só um componente (ou pai e filhos) precisa do dado | nenhum |
| 2 | Serviço com signals | vários componentes, em telas diferentes, compartilham o dado | baixo |
| 3 | Serviço com `BehaviorSubject` | o estado nasce como fluxo RxJS, ou o projeto é legado | baixo |
| 4 | NgRx | app grande, muitas features, vários devs, depuração rigorosa | alto |

> [!DICA] Comece no degrau de baixo
> A regra de mercado: **estado fica o mais perto possível de quem o usa**. Começou local? Ótimo. Dois componentes distantes precisam do mesmo dado? Suba para um serviço. O serviço virou uma bagunça de fluxos e todo mundo mexe em tudo? Aí sim, avalie o NgRx. Quem começa pelo degrau mais alto paga o custo de uma complexidade que ainda não tem.

## Primeiro degrau: estado local

Quando o dado só interessa a um componente, ele é uma propriedade dele. Os signals (Capítulo 9) são a forma moderna de declará-las:

| API | O que faz |
|---|---|
| `signal(inicial)` | cria um estado gravável; lê-se chamando como função: `xp()` |
| `.set(v)` / `.update(fn)` | troca o valor / calcula o novo a partir do atual |
| `computed(() => ...)` | valor **derivado**: memoizado e recalculado sozinho |
| `effect(() => ...)` | executa um efeito colateral (log, persistência) quando as dependências mudam |
| `.asReadonly()` | versão sem `set` e `update`, para expor sem permitir alteração |

### Estilo clássico (o que tutoriais e projetos legados usam)

Uma propriedade comum, alterada diretamente. Em projetos com `zone.js` (o estilo clássico), o Angular descobre a mudança verificando o componente depois de eventos; em projetos novos, sem `zone.js`, isso não acontece sozinho (veja o Cuidado do Capítulo 9). Derivados viram *getters*, recalculados a cada verificação:

```ts
// src/app/shared/heroi.component.ts
import { Component } from '@angular/core';

// Sem signals: o estado é um campo comum da classe.
@Component({
  selector: 'app-heroi',
  template: `
    <p>XP: {{ xp }} | Nível: {{ nivel }}</p>
    <button type="button" (click)="ganharXp(40)">+40 XP</button>
  `,
})
export class HeroiComponent {
  xp = 0;

  get nivel(): number {                 // recalculado a cada verificação
    return Math.floor(this.xp / 100) + 1;
  }

  ganharXp(valor: number): void {
    this.xp += valor;
  }
}
```

### Estilo moderno (o que o Angular recomenda hoje)

O estado vira um `signal`, e o derivado um `computed`. O Angular passa a saber **exatamente quem depende de quê** e atualiza só o necessário:

```ts
// src/app/shared/heroi.component.ts
import { Component, computed, signal } from '@angular/core';

@Component({
  selector: 'app-heroi',
  template: `
    <p>XP: {{ xp() }} | Nível: {{ nivel() }}</p>
    <button type="button" (click)="ganharXp(40)">+40 XP</button>
  `,
})
export class HeroiComponent {
  xp = signal(0);
  nivel = computed(() => Math.floor(this.xp() / 100) + 1);

  ganharXp(valor: number): void {
    this.xp.update(atual => atual + valor);  // novo valor a partir do atual
  }
}
```

Se o estado local precisa chegar a um **filho**, desça-o com `@Input` ou `input()`; se o filho precisa avisar o pai, suba o evento com `@Output` ou `output()` (Capítulo 9). Esse movimento tem nome: *levantar o estado* (*lifting state up*) para o ancestral comum mais próximo. Quando o ancestral comum fica longe demais e você está repassando dados por quatro níveis de componentes, é a hora de subir o degrau.

## Segundo degrau: serviço com signals

Um **serviço** `providedIn: 'root'` (Capítulo 12) existe uma única vez enquanto a aplicação roda no navegador, então é o lugar natural para estado compartilhado: todos os componentes que o injetam enxergam a **mesma instância**. Lá, o `UsuarioService` guardava a lista em memória e a tela tinha de reler o serviço a cada rodada. Agora o estado vira signals e o aviso passa a ser explícito. O resultado é uma **store** enxuta, a escolha certa na maior parte dos projetos.

### Estilo moderno (o que o Angular recomenda hoje)

A store de `Usuario`, com o desenho dos princípios: estado privado e gravável, exposição somente leitura, dados derivados com `computed` e alterações por métodos.

```ts
// src/app/features/usuarios/usuario.store.ts
import { Injectable, computed, inject, signal } from '@angular/core';
import { CriarUsuario, Usuario } from './usuario.model';
import { UsuarioService } from './usuario.service';

@Injectable({ providedIn: 'root' })
export class UsuarioStore {
  private readonly service = inject(UsuarioService);

  // Estado: gravável só aqui dentro...
  private readonly _usuarios = signal<Usuario[]>([]);
  private readonly _carregando = signal(false);
  private readonly _erro = signal<string | null>(null);
  private readonly _apenasAtivos = signal(false);

  // ...e exposto ao resto da aplicação somente para leitura
  readonly usuarios = this._usuarios.asReadonly();
  readonly carregando = this._carregando.asReadonly();
  readonly erro = this._erro.asReadonly();
  readonly apenasAtivos = this._apenasAtivos.asReadonly();

  // Derivados: nunca guarde o que dá para calcular
  readonly visiveis = computed(() =>
    this._apenasAtivos()
      ? this._usuarios().filter(u => u.ativo)
      : this._usuarios()
  );
  readonly total = computed(() => this._usuarios().length);
  readonly totalAtivos = computed(
    () => this._usuarios().filter(u => u.ativo).length
  );

  carregar(): void {
    this._carregando.set(true);
    this._erro.set(null);
    // Página grande por simplicidade; paginação de verdade: Capítulo 24
    this.service.listar(1, 100).subscribe({
      next: resultado => {
        this._usuarios.set(resultado.itens);
        this._carregando.set(false);
      },
      error: () => {
        this._erro.set('Não foi possível carregar os usuários.');
        this._carregando.set(false);
      },
    });
  }

  adicionar(dados: CriarUsuario): void {
    this.service.criar(dados).subscribe({
      // Lista NOVA, nunca push: o signal só avisa se a referência mudar
      next: novo => this._usuarios.update(lista => [...lista, novo]),
      error: () => this._erro.set('Não foi possível criar o usuário.'),
    });
  }

  remover(id: number): void {
    this.service.excluir(id).subscribe({
      next: () =>
        this._usuarios.update(lista => lista.filter(u => u.id !== id)),
      error: () => this._erro.set('Não foi possível excluir o usuário.'),
    });
  }

  definirApenasAtivos(valor: boolean): void {
    this._apenasAtivos.set(valor);
  }
}
```

Leia o código como uma ficha de personagem. Os campos privados com `_` são os **atributos reais**; os públicos (`asReadonly()`) são a **ficha visível**; `computed` são os **bônus calculados** que nunca precisam de atualização manual; e os métodos são as **únicas ações permitidas**. A chamada HTTP completa sozinha (Capítulo 15), então este `subscribe` não vaza.

O componente vira um espectador. Lê signals, chama métodos, e não sabe nada de HTTP:

```ts
// src/app/features/usuarios/usuario-lista.component.ts
import { Component, OnInit, inject } from '@angular/core';
import { UsuarioStore } from './usuario.store';

@Component({
  selector: 'app-usuario-lista',
  template: `
    @if (store.erro(); as erro) {
      <p role="alert">{{ erro }}</p>
    }

    @if (store.carregando()) {
      <p role="status">Carregando...</p>
    } @else {
      <p>{{ store.totalAtivos() }} de {{ store.total() }} ativos</p>

      <label>
        <input #chk type="checkbox" [checked]="store.apenasAtivos()"
               (change)="store.definirApenasAtivos(chk.checked)">
        Mostrar só ativos
      </label>

      <ul>
        @for (u of store.visiveis(); track u.id) {
          <li>
            {{ u.nome }}
            <button type="button" (click)="store.remover(u.id)">
              Excluir
            </button>
          </li>
        }
      </ul>
    }
  `,
})
export class UsuarioListaComponent implements OnInit {
  protected readonly store = inject(UsuarioStore);

  ngOnInit(): void {
    this.store.carregar();
  }
}
```

Se outro componente (um cabeçalho com "12 usuários") injetar a mesma `UsuarioStore`, ele se atualiza sozinho quando você excluir alguém na lista. Sem `@Input`, sem eventos, sem `ngOnChanges`.

> [!CUIDADO] Signal não enxerga mutação interna
> Um signal só notifica quando o valor **muda de referência**. Isto não funciona:
>
> ```ts
> this._usuarios().push(novo);   // ERRADO: mesma lista, ninguém é avisado
> ```
>
> Use sempre uma cópia: `update(lista => [...lista, novo])` para adicionar, `.filter(...)` para remover e `.map(...)` para trocar um item. Pense no inventário do herói: você não rabisca o livro-caixa, escreve uma página nova.

> [!DICA] Signals para estado, RxJS para fluxos
> A store acima não precisa de RxJS para *guardar* nada. Reserve o RxJS (Capítulo 15) para o que realmente é **evento no tempo**: debounce de digitação, cancelamento de requisição, combinação de fluxos. Os dois convivem: `toSignal` leva um Observable para a store, e `toObservable` leva um signal para um pipeline de operadores.

Um detalhe de escopo: `providedIn: 'root'` cria **uma** store para o app inteiro. Para uma store que deve nascer e morrer junto com uma feature (e ser recriada a cada visita), declare-a em `providers` do componente ou da rota (hierarquia de providers do Capítulo 12).

## Terceiro degrau: serviço com BehaviorSubject

Antes dos signals, a forma padrão de compartilhar estado era um serviço com **`BehaviorSubject`** (Capítulo 15): guarda o valor atual, entrega-o a quem assina e avisa quando muda. Você vai encontrá-lo em quase todo projeto Angular com alguns anos de vida, então precisa saber lê-lo e escrevê-lo.

### Estilo clássico (o que tutoriais e projetos legados usam)

```ts
// src/app/features/usuarios/usuario-state.service.ts
import { Injectable } from '@angular/core';
import { BehaviorSubject, map } from 'rxjs';
import { Usuario } from './usuario.model';
import { UsuarioService } from './usuario.service';

@Injectable({ providedIn: 'root' })
export class UsuarioStateService {
  private readonly usuariosSubject = new BehaviorSubject<Usuario[]>([]);

  // Só leitura para fora: expomos o Observable, nunca o Subject
  readonly usuarios$ = this.usuariosSubject.asObservable();
  readonly total$ = this.usuarios$.pipe(map(lista => lista.length));

  constructor(private service: UsuarioService) {}

  carregar(): void {
    this.service.listar(1, 100).subscribe(resultado =>
      this.usuariosSubject.next(resultado.itens)
    );
  }

  remover(id: number): void {
    this.service.excluir(id).subscribe(() => {
      const atual = this.usuariosSubject.value;   // leitura síncrona
      this.usuariosSubject.next(atual.filter(u => u.id !== id));
    });
  }
}
```

O componente consome com `async` pipe, que assina e cancela sozinho:

```ts
// src/app/features/usuarios/usuario-lista.component.ts
import { Component, OnInit } from '@angular/core';
import { UsuarioStateService } from './usuario-state.service';

@Component({
  selector: 'app-usuario-lista',
  template: `
    <p>{{ state.total$ | async }} usuários</p>
    <ul>
      <li *ngFor="let u of state.usuarios$ | async">
        {{ u.nome }}
        <button type="button" (click)="state.remover(u.id)">Excluir</button>
      </li>
    </ul>
  `,
})
export class UsuarioListaComponent implements OnInit {
  constructor(public state: UsuarioStateService) {}

  ngOnInit(): void {
    this.state.carregar();
  }
}
```

(Em um projeto com `NgModule`, o componente é declarado no módulo. Em um componente standalone, lembre-se de importar `AsyncPipe` e `NgFor`.)

Compare com o degrau anterior. O `BehaviorSubject` funciona e é testado em guerra, mas pede mais cerimônia: `asObservable`, `.value`, `async` em cada uso, derivados feitos com `pipe(map(...))`. Ele continua sendo a **boa escolha** quando o estado já nasce como fluxo e precisa de operadores: combinar filtro e lista com `combineLatest`, aplicar `debounceTime`, descartar repetições. E a migração é suave: `toSignal(state.usuarios$, { initialValue: [] })` entrega o mesmo dado como signal para os componentes novos.

## Quarto degrau: NgRx, a torre de comando

O **NgRx** é a implementação, para Angular, do padrão **Redux**: todo o estado da aplicação fica em **uma única árvore** (a *store*), e a única maneira de mudá-lo é **despachar uma ação** que um *reducer* processa. É a torre de comando de uma grande guilda: ninguém mexe no mapa; manda uma ordem escrita, e o escriba oficial atualiza o mapa.

| Peça | Papel | Analogia |
|---|---|---|
| **Store** | guarda o estado único da aplicação | o grande livro-caixa |
| **Action** | descreve **o que aconteceu**: `[Usuarios] Removido` | o pergaminho de pedido |
| **Reducer** | função pura `(estado, ação) => novo estado` | o escriba que reescreve a página |
| **Selector** | consulta (e deriva) pedaços do estado | o arquivista |
| **Effect** | efeitos colaterais, como chamar a API | o mensageiro |

O fluxo é **unidirecional**: tudo anda num só sentido, o que torna fácil raciocinar sobre qualquer mudança.

```text
Componente --dispatch--> Action --> Reducer --> Store (estado único)
    ^                       |                          |
    |                       v                          |
    |                    Effect ---> API (HTTP)        |
    |                       |                          |
    |                       +--> nova Action --> Reducer
    +------------ Selector (lê e deriva) --------------+
```

O coração, para você ter ideia do estilo. Ações e reducer da lista de usuários:

```ts
// src/app/features/usuarios/state/usuarios.reducer.ts (visão geral)
import { createAction, createReducer, on, props } from '@ngrx/store';
import { Usuario } from '../usuario.model';

export const usuariosCarregados = createAction(
  '[Usuarios API] Carregados',
  props<{ usuarios: Usuario[] }>()
);
export const usuarioRemovido = createAction(
  '[Usuarios] Removido',
  props<{ id: number }>()
);

export interface UsuariosState {
  usuarios: Usuario[];
  carregando: boolean;
}

const estadoInicial: UsuariosState = { usuarios: [], carregando: false };

export const usuariosReducer = createReducer(
  estadoInicial,
  on(usuariosCarregados, (estado, { usuarios }) => ({
    ...estado,
    usuarios,
    carregando: false,
  })),
  on(usuarioRemovido, (estado, { id }) => ({
    ...estado,
    usuarios: estado.usuarios.filter(u => u.id !== id),
  }))
);
```

Um componente despacha `store.dispatch(usuarioRemovido({ id: 7 }))`, e o resto acontece por fora. Cada mudança vira um **registro com nome**, e as ferramentas de desenvolvimento do NgRx (`@ngrx/store-devtools`) mostram a linha do tempo de todas as ações, o que permite voltar no tempo e entender "como chegamos neste estado?". Isso é um superpoder em sistemas grandes. A contrapartida é o **boilerplate**: para uma simples exclusão você escreve ação, reducer, efeito, seletor e, claro, testes de tudo isso.

Há também um meio-termo, o **SignalStore** (pacote `@ngrx/signals`), da própria equipe do NgRx: a mesma ideia de store organizada, escrita sobre signals e com bem menos cerimônia. Vale conhecer quando a store de signals feita à mão começar a crescer demais.

### Quando usar e quando não usar

| Vale a pena quando... | É exagero quando... |
|---|---|
| muitas features leem e alteram os mesmos dados | o app é um CRUD com poucas telas |
| há fluxos assíncronos encadeados e complexos | o "estado" é só uma cópia da API |
| vários desenvolvedores precisam de um padrão rígido | o time ainda está aprendendo Angular |
| depurar com histórico de ações é crítico | um serviço com signals resolve com 40 linhas |

> [!DICA] A dor vem antes da ferramenta
> Faça-se três perguntas antes de instalar o NgRx: *quantos lugares alteram o mesmo dado? Já nos perdemos tentando descobrir quem mudou o quê? A equipe precisa de um padrão obrigatório?* Se as respostas forem "poucos", "não" e "não", a `UsuarioStore` do segundo degrau é a escolha de um profissional experiente, não de um preguiçoso. Entrevistadores gostam de ouvir exatamente esse raciocínio.

> [!ROSETA] Pedra de Roseta: estado no mundo C#
> Os mesmos conceitos aparecem no .NET, com uma diferença perigosa:
>
> | Mundo TS/Angular | Mundo C#/.NET |
> |---|---|
> | `{ ...estado, ativo: false }` | `estado with { Ativo = false }` (em `record`) |
> | serviço `root`: uma instância **por aba do navegador** | `AddSingleton`: uma instância para **todos os usuários** |
> | `signal`, `BehaviorSubject` (avisam a tela) | `INotifyPropertyChanged`, `ObservableCollection<T>` (WPF, MAUI) |
> | reducer `(estado, ação) => novo` | `Aggregate` do LINQ: o estado é o acumulador |
> | Action + Effect do NgRx | comando + handler (Mediator/CQRS, Capítulo 25) |
> | estado do servidor | banco de dados (e `IMemoryCache` para cache) |
>
> A imutabilidade do front tem um primo direto no C#: o `record` com a expressão `with`.
>
> ```csharp
> var antes = new UsuarioDto(1, "Ana", "ana@guilda.dev", true);
> var depois = antes with { Ativo = false };  // cópia nova; 'antes' intacto
>
> Console.WriteLine(antes.Ativo);    // True
> Console.WriteLine(depois.Ativo);   // False
>
> // Tipos vêm depois das instruções de nível superior (Program.cs)
> public record UsuarioDto(int Id, string Nome, string Email, bool Ativo);
> ```
>
> **Cuidado com a pegadinha:** um serviço singleton do Angular vive no navegador de **um** usuário. Um `AddSingleton` no ASP.NET vive no **servidor**, compartilhado entre **todas** as requisições de **todos** os usuários. Guardar "o usuário logado" num campo de um singleton do C# faria um usuário ver os dados de outro. No backend, o estado de um usuário mora no banco, no token ou numa sessão, nunca num campo de singleton (Capítulos 12 e 19).

## Missões práticas

> [!MISSAO] Missão 17.1 — O medidor de vida
> Crie um componente standalone `MedidorVidaComponent` com estado **local** em signals:
>
> - `hpMax = 80` e `hp` (signal) começando cheio.
> - `porcentagem` e `status` como `computed`. O `status` segue a porcentagem: `0` é "Caído", de `1` a `25` é "Crítico", de `26` a `60` é "Ferido" e acima disso é "Saudável".
> - Três botões: **Dano -15**, **Cura +10** e **Poção** (restaura tudo). Mostre uma barra com `<progress>` e o texto do status.
>
> **Quando terminar:** (1) clicar muitas vezes em Dano nunca passa de 0 e clicar em Cura nunca passa de 80; (2) `porcentagem` e `status` **não** são signals graváveis (são `computed`); (3) o código não usa `effect`; (4) barra e texto mudam juntos. *Gabarito no Apêndice D.*

> [!MISSAO] Missão 17.2 — O inventário compartilhado
> Monte um `InventarioService` com signals e dois componentes **irmãos** que o compartilham:
>
> - `Produto` (`id`, `nome`, `preco`) e um item do inventário com `produto` e `quantidade`.
> - O serviço guarda a lista de itens num signal **privado**, expõe `asReadonly()` e oferece `adicionar(produto)` e `remover(id)`. Derivados em `computed`: `totalItens` e `valorTotal`.
> - `LojaComponent` lista 3 produtos com botão "Adicionar"; `CabecalhoComponent` mostra "Mochila: N itens (R$ X)".
>
> **Quando terminar:** (1) clicar em "Adicionar" na loja atualiza o cabeçalho **sem** `@Input`, `@Output` ou eventos entre os dois; (2) adicionar o mesmo produto duas vezes **incrementa a quantidade** em vez de duplicar a linha; (3) nenhum `push` ou mutação direta no código; (4) nenhum componente consegue chamar `set` no signal do serviço. *Gabarito no Apêndice D.*

> [!MISSAO] Missão 17.3 — O chefão: atualização otimista
> Estenda a `UsuarioStore` deste capítulo (usando o `UsuarioService` do Capítulo 16, ou um serviço falso com `delay`) e a tela de lista:
>
> - Um signal `busca` (texto) e um `visiveis` que combina **busca** (sem diferenciar maiúsculas) e **apenas ativos**, tudo em `computed`.
> - O método `alternarAtivo(id)` com **atualização otimista**: muda o usuário na tela **na hora**, chama `service.atualizar(...)` e, se a API falhar, **desfaz só aquele item** e preenche `erro`.
> - O componente só lê signals e chama métodos da store.
> - Em um comentário de 3 linhas no topo da store, responda: esta tela justificaria o NgRx? Por quê?
>
> **Quando terminar:** (1) com a API fora do ar, clicar em ativar/desativar muda o item e, instantes depois, ele **volta** ao valor original, com a mensagem de erro visível; (2) digitar na busca e marcar "só ativos" filtra em conjunto; (3) nenhuma lista é alterada no lugar (`push`, `splice`); (4) o comentário usa os critérios de "quando usar" vistos no capítulo. *Gabarito no Apêndice D.*

> [!LOOT] Loot do Capítulo 17
> - **Estado** é o que descreve a aplicação agora; a tela é `f(estado)`. Há estado local, de formulário, compartilhado, do servidor (uma cópia) e da URL.
> - Quatro princípios: fonte única da verdade, derive em vez de duplicar (`computed`), imutabilidade e mudança só por métodos do dono.
> - A escada: `signal` local, serviço com signals, serviço com `BehaviorSubject`, NgRx. **Suba só quando o degrau atual doer.**
> - Signal só notifica se a referência muda: use `update(l => [...l, x])`, `filter` e `map`, nunca `push`.
> - Exponha estado só para leitura (`asReadonly()`, `asObservable()`); guarde o gravável como `private`.
> - Signals servem ao estado; RxJS serve a fluxos no tempo. `toSignal` e `toObservable` ligam os dois mundos.
> - NgRx (Store, Action, Reducer, Selector, Effect) traz previsibilidade e depuração, ao custo de boilerplate. Em apps pequenos, é exagero.
> - Singleton do Angular vive no navegador de um usuário; singleton do ASP.NET é compartilhado por todos.
>
> **Perguntas de revisão**
> 1. Por que `this._usuarios().push(novo)` não atualiza a tela, e qual é a forma correta?
> 2. Dê um exemplo de dado que deve ser `computed` em vez de um signal gravável, e explique o risco de guardá-lo separadamente.
> 3. Qual é o critério que você usaria, numa entrevista, para decidir entre uma store de signals e o NgRx?

## Gabarito

### Missão 17.1

```ts
// src/app/shared/medidor-vida.component.ts
import { Component, computed, signal } from '@angular/core';

@Component({
  selector: 'app-medidor-vida',
  template: `
    <progress [value]="hp()" [max]="hpMax">{{ porcentagem() }}%</progress>
    <p>{{ hp() }} / {{ hpMax }} ({{ porcentagem() }}%): {{ status() }}</p>
    <button type="button" (click)="dano(15)">Dano -15</button>
    <button type="button" (click)="cura(10)">Cura +10</button>
    <button type="button" (click)="pocao()">Poção</button>
  `,
})
export class MedidorVidaComponent {
  readonly hpMax = 80;
  hp = signal(this.hpMax);

  porcentagem = computed(() => Math.round((this.hp() / this.hpMax) * 100));

  status = computed(() => {
    const p = this.porcentagem();
    if (p === 0) return 'Caído';
    if (p <= 25) return 'Crítico';
    if (p <= 60) return 'Ferido';
    return 'Saudável';
  });

  dano(valor: number): void {
    this.hp.update(v => Math.max(0, v - valor));       // piso em 0
  }

  cura(valor: number): void {
    this.hp.update(v => Math.min(this.hpMax, v + valor));  // teto em hpMax
  }

  pocao(): void {
    this.hp.set(this.hpMax);
  }
}
```

`Math.max` e `Math.min` seguram o HP entre 0 e 80. Barra e status são `computed`, então acompanham o `hp` sem nenhum código de sincronização.

### Missão 17.2

```ts
// src/app/features/loja/inventario.service.ts
import { Injectable, computed, signal } from '@angular/core';

export interface Produto { id: number; nome: string; preco: number }
export interface ItemInventario { produto: Produto; quantidade: number }

@Injectable({ providedIn: 'root' })
export class InventarioService {
  private readonly _itens = signal<ItemInventario[]>([]);
  readonly itens = this._itens.asReadonly();

  readonly totalItens = computed(() =>
    this._itens().reduce((soma, i) => soma + i.quantidade, 0)
  );
  readonly valorTotal = computed(() =>
    this._itens().reduce((s, i) => s + i.produto.preco * i.quantidade, 0)
  );

  adicionar(produto: Produto): void {
    this._itens.update(lista => {
      const existe = lista.some(i => i.produto.id === produto.id);
      return existe
        ? lista.map(i =>
            i.produto.id === produto.id
              ? { ...i, quantidade: i.quantidade + 1 }
              : i)
        : [...lista, { produto, quantidade: 1 }];
    });
  }

  remover(id: number): void {
    this._itens.update(lista => lista.filter(i => i.produto.id !== id));
  }
}
```

```ts
// src/app/features/loja/loja.component.ts
import { Component, inject } from '@angular/core';
import { InventarioService, Produto } from './inventario.service';

@Component({
  selector: 'app-loja',
  template: `
    <ul>
      @for (p of produtos; track p.id) {
        <li>
          {{ p.nome }}: R$ {{ p.preco }}
          <button type="button" (click)="inventario.adicionar(p)">
            Adicionar
          </button>
        </li>
      }
    </ul>
  `,
})
export class LojaComponent {
  protected readonly inventario = inject(InventarioService);
  protected readonly produtos: Produto[] = [
    { id: 1, nome: 'Poção de cura', preco: 25 },
    { id: 2, nome: 'Espada curta', preco: 120 },
    { id: 3, nome: 'Escudo de madeira', preco: 80 },
  ];
}
```

```ts
// src/app/features/loja/cabecalho.component.ts
import { Component, inject } from '@angular/core';
import { InventarioService } from './inventario.service';

@Component({
  selector: 'app-cabecalho',
  template: `
    <header>
      Mochila: {{ inventario.totalItens() }} itens
      (R$ {{ inventario.valorTotal() }})
    </header>
  `,
})
export class CabecalhoComponent {
  protected readonly inventario = inject(InventarioService);
}
```

Os dois componentes injetam a **mesma instância** do serviço, então o cabeçalho reage sem nenhuma ligação direta com a loja. O signal gravável é privado: de fora, só se lê.

### Missão 17.3

```ts
// src/app/features/usuarios/usuario.store.ts (acréscimos)
// NgRx? Não. Uma tela, um dado, poucas ações e uma só pessoa mexendo:
// a store de signals resolve com bem menos código. Reavaliar se várias
// features passarem a alterar usuários ou se surgirem fluxos encadeados.

private readonly _busca = signal('');
readonly busca = this._busca.asReadonly();

// Substitui o `visiveis` anterior: busca + apenas ativos, em conjunto
readonly visiveis = computed(() => {
  const termo = this._busca().trim().toLowerCase();
  return this._usuarios().filter(
    u => (!this._apenasAtivos() || u.ativo) &&
         u.nome.toLowerCase().includes(termo)
  );
});

definirBusca(texto: string): void {
  this._busca.set(texto);
}

alternarAtivo(id: number): void {
  const original = this._usuarios().find(u => u.id === id);
  if (!original) return;

  const novoValor = !original.ativo;
  const trocar = (ativo: boolean) =>
    this._usuarios.update(lista =>
      lista.map(u => (u.id === id ? { ...u, ativo } : u))
    );

  trocar(novoValor);                       // 1) otimista: a tela muda já
  this.service
    .atualizar(id, {
      nome: original.nome,
      email: original.email,
      ativo: novoValor,
    })
    .subscribe({
      error: () => {
        trocar(original.ativo);            // 2) falhou: desfaz só este item
        this._erro.set('Não foi possível alterar o usuário.');
      },
    });
}
```

```html
<!-- Trecho do template de usuario-lista.component.ts -->
<input #campo type="search" placeholder="Buscar"
       (input)="store.definirBusca(campo.value)">

@for (u of store.visiveis(); track u.id) {
  <li>
    {{ u.nome }} ({{ u.ativo ? 'ativo' : 'inativo' }})
    <button type="button" (click)="store.alternarAtivo(u.id)">
      Alternar
    </button>
  </li>
}
```

O `trocar` aplica um `map` que cria uma lista nova, tanto na ida quanto na volta. Desfazer só aquele item (e não restaurar a lista inteira anterior) preserva eventuais mudanças em outros usuários ocorridas enquanto a requisição estava no ar.
