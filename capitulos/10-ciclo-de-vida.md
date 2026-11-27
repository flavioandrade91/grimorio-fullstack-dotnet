---
numero: 10
titulo: Ciclo de Vida dos Componentes
subtitulo: Nascimento, aventura e aposentadoria
---

> [!CONTO] A biografia de um herói
> Todo herói de RPG tem uma biografia: nasce numa aldeia, recebe o equipamento, parte para a aventura, evolui a cada missão e, um dia, pendura a espada. Nos grandes momentos dessa vida, um sino toca na praça, e quem estiver atento pode agir.
>
> Os componentes do Angular vivem assim. Não é você quem os cria nem quem os destrói: o Angular os faz nascer quando aparecem na tela, os acompanha enquanto a tela muda e os aposenta quando saem dela. Os *lifecycle hooks* (ganchos de ciclo de vida) são os sinos desses momentos, e você vai aprender a não tocar o sino errado.

## O que você vai conquistar

- Recitar, de cabeça, a ordem em que o Angular chama cada gancho de um componente.
- Escolher o gancho certo para inicializar dados, reagir a mudanças, tocar no DOM e limpar recursos.
- Observar o ciclo de vida de verdade, com logs no console, em vez de decorar tabelas.
- Evitar vazamentos de memória com `ngOnDestroy` e `DestroyRef`.
- Reconhecer e corrigir o erro `ExpressionChangedAfterItHasBeenChecked`.

## A vida de um componente

No Capítulo 9 você escreveu componentes e os colocou em templates. Mas quem chama `new` nessas classes? **O Angular.** Ele cria a instância quando o seletor do componente aparece num template (ou quando o roteador ativa uma rota, ou quando um `@if` vira verdadeiro) e a destrói quando ela sai da tela.

Um detalhe que explica metade dos bugs de iniciantes: cada vez que o componente reaparece, nasce uma **instância nova**. O herói aposentado não volta com o estado antigo; volta como um recruta.

Um **lifecycle hook** é um método com nome especial que o Angular chama, se ele existir, em um momento da vida do componente. Cada gancho tem uma interface em `@angular/core` (a interface `OnInit` exige o método `ngOnInit()`).

> [!DICA] Implemente sempre a interface
> Implementar a interface (`implements OnInit`) é opcional, porque o Angular procura o método pelo nome. Mas faça: se você digitar `ngOnInt()`, o Angular nunca o chama, e **nenhum erro aparece**. Com a interface, o TypeScript reclama.

A linha do tempo completa, na ordem:

| Ordem | Gancho | Quando é chamado | Quantas vezes |
|---|---|---|---|
| 1 | `constructor` | A instância é criada (é da classe, não do Angular) | 1 |
| 2 | `ngOnChanges` | Antes do `ngOnInit` e sempre que um input ligado pelo template muda | 0 a N |
| 3 | `ngOnInit` | Depois que os primeiros valores dos inputs chegaram | 1 |
| 4 | `ngDoCheck` | A cada ciclo de detecção de mudanças | N |
| 5 | `ngAfterContentInit` | O conteúdo projetado (`<ng-content>`) foi inicializado | 1 |
| 6 | `ngAfterContentChecked` | Depois de cada verificação desse conteúdo | N |
| 7 | `ngAfterViewInit` | A view do componente e a de seus filhos foram montadas | 1 |
| 8 | `ngAfterViewChecked` | Depois de cada verificação da view | N |
| 9 | `ngOnDestroy` | Imediatamente antes de o componente ser destruído | 1 |

O **ciclo de detecção de mudanças** (*change detection*) é a rodada em que o Angular compara os valores do componente com o que está na tela e atualiza o que mudou. Ela roda depois de eventos, como um clique. O `ngDoCheck` e os ganchos `Checked` participam de **toda** rodada, por isso precisam ser baratos.

## Ver para crer: um herói que fala

Nada fixa melhor a ordem do que o console. Este componente anuncia cada gancho:

```ts
// src/app/ciclo/heroi.component.ts
import {
  AfterContentChecked, AfterContentInit, AfterViewChecked,
  AfterViewInit, Component, DoCheck, Input, OnChanges, OnDestroy,
  OnInit, SimpleChanges,
} from '@angular/core';

@Component({
  selector: 'app-heroi',
  template: `<p>Herói: {{ nome }}</p>`,
})
export class HeroiComponent
  implements OnChanges, OnInit, DoCheck, AfterContentInit,
    AfterContentChecked, AfterViewInit, AfterViewChecked, OnDestroy
{
  @Input() nome = '';

  constructor() {
    this.log(`constructor (nome = "${this.nome}")`);
  }

  ngOnChanges(mudancas: SimpleChanges): void {
    const m = mudancas['nome'];
    this.log(`ngOnChanges (nome = "${m.currentValue}", ` +
             `primeira vez: ${m.firstChange})`);
  }

  ngOnInit(): void { this.log(`ngOnInit (nome = "${this.nome}")`); }
  ngDoCheck(): void { this.log('ngDoCheck'); }
  ngAfterContentInit(): void { this.log('ngAfterContentInit'); }
  ngAfterContentChecked(): void { this.log('ngAfterContentChecked'); }
  ngAfterViewInit(): void { this.log('ngAfterViewInit'); }
  ngAfterViewChecked(): void { this.log('ngAfterViewChecked'); }
  ngOnDestroy(): void { this.log('ngOnDestroy'); }

  private log(texto: string): void {
    console.log(`[heroi] ${texto}`);
  }
}
```

E um componente pai com dois botões: um troca o nome, o outro liga e desliga o herói:

```ts
// src/app/ciclo/aventura.component.ts
import { Component } from '@angular/core';
import { HeroiComponent } from './heroi.component';

@Component({
  selector: 'app-aventura',
  imports: [HeroiComponent],
  template: `
    <button (click)="nome = 'Aragorn'">Trocar nome</button>
    <button (click)="presente = !presente">Alternar herói</button>
    @if (presente) {
      <app-heroi [nome]="nome" />
    }
  `,
})
export class AventuraComponent {
  nome = 'Frodo';
  presente = true;
}
```

Nas versões atuais do Angular, componentes são **standalone** por padrão: basta listar o que o template usa em `imports`. Se o seu projeto for mais antigo e reclamar, acrescente `standalone: true` ao decorator. Coloque `<app-aventura />` no template do componente raiz e abra o console.

**Ao carregar a página**, a vida começa:

```text
[heroi] constructor (nome = "")
[heroi] ngOnChanges (nome = "Frodo", primeira vez: true)
[heroi] ngOnInit (nome = "Frodo")
[heroi] ngDoCheck
[heroi] ngAfterContentInit
[heroi] ngAfterContentChecked
[heroi] ngAfterViewInit
[heroi] ngAfterViewChecked
```

Repare: no `constructor`, o `nome` ainda é `""`. O Angular só entrega o valor do input **depois** de criar a instância; no `ngOnInit`, ele já está lá.

**Clique em "Trocar nome"** (a primeira vez):

```text
[heroi] ngOnChanges (nome = "Aragorn", primeira vez: false)
[heroi] ngDoCheck
[heroi] ngAfterContentChecked
[heroi] ngAfterViewChecked
```

Só os ganchos "de aventura" rodam: `ngOnInit` e os `*Init` acontecem uma vez na vida.

**Clique em "Trocar nome" de novo**, agora com o mesmo valor:

```text
[heroi] ngDoCheck
[heroi] ngAfterContentChecked
[heroi] ngAfterViewChecked
```

Sumiu o `ngOnChanges`: o input não mudou. Já `ngDoCheck` e `Checked` rodam em toda rodada, mesmo sem novidade.

**Clique em "Alternar herói"**: o `@if` fica falso e o herói se aposenta.

```text
[heroi] ngOnDestroy
```

**Clique de novo**: o herói reaparece e o log recomeça do `constructor`, com uma instância nova. Se o seu log mostrar mais `ngDoCheck` e `Checked` do que o exemplo, não é bug: qualquer evento na tela provoca uma rodada. Garantidos são a **ordem relativa** e o fato de `constructor` e `*Init` rodarem uma vez.

## constructor ou ngOnInit?

Pergunta clássica de entrevista. A resposta cabe numa tabela:

| | `constructor` | `ngOnInit` |
|---|---|---|
| Quem chama | O JavaScript, ao criar a instância | O Angular, depois de configurar o componente |
| Inputs já chegaram? | **Não** | Sim |
| Uso correto | Receber dependências e inicializar campos | Preparar dados que dependem dos inputs; iniciar timers e buscas |

A regra de ouro: **o constructor é chato de propósito**. Ele recebe dependências (Capítulo 12) e inicializa campos simples. Qualquer lógica de verdade vai para o `ngOnInit`:

```ts
// src/app/features/usuarios/usuario-perfil.component.ts
import { Component, Input, OnInit } from '@angular/core';
import { Usuario } from './usuario.model';

@Component({
  selector: 'app-usuario-perfil',
  template: `<h3>{{ titulo }}</h3>`,
})
export class UsuarioPerfilComponent implements OnInit {
  @Input({ required: true }) usuario!: Usuario;
  titulo = '';

  ngOnInit(): void {
    // O input já chegou: aqui sim dá para usar this.usuario.
    const situacao = this.usuario.ativo ? 'ativo' : 'inativo';
    this.titulo = `${this.usuario.nome} (${situacao})`;
  }
}
```

> [!DICA] Mantenha o constructor chato
> Aprendiz, um constructor sem lógica é fácil de testar e difícil de quebrar. Se você se pega escrevendo `if`, `for` ou chamadas de API nele, mude o código para o `ngOnInit`. A exceção moderna: `inject()`, `effect()` e `toSignal()` pedem o **contexto de injeção** (Capítulo 12), então ficam em inicializadores de campo ou no constructor.

## ngOnChanges: o herói percebe que o mundo mudou

O `ngOnChanges` é chamado quando o valor de um input ligado por template muda. Ele recebe um objeto `SimpleChanges` com uma entrada por input alterado: o valor anterior (`previousValue`), o atual (`currentValue`) e a flag `firstChange`.

### Estilo clássico (o que tutoriais e projetos legados usam)

```ts
// src/app/features/usuarios/usuario-selo.component.ts
import { Component, Input, OnChanges, SimpleChanges } from '@angular/core';

@Component({
  selector: 'app-usuario-selo',
  template: `<span class="selo">{{ rotulo }}</span>`,
})
export class UsuarioSeloComponent implements OnChanges {
  @Input({ required: true }) nome!: string;
  @Input() ativo = true;
  rotulo = '';

  ngOnChanges(mudancas: SimpleChanges): void {
    // Recalcula o rótulo se qualquer um dos dois inputs mudou.
    if (mudancas['nome'] || mudancas['ativo']) {
      const sufixo = this.ativo ? '' : ' (inativo)';
      this.rotulo = this.nome.toUpperCase() + sufixo;
    }

    const n = mudancas['nome'];
    if (n && !n.firstChange) {
      console.log(`Nome mudou de ${n.previousValue} para ${n.currentValue}`);
    }
  }
}
```

### Estilo moderno (o que o Angular recomenda hoje)

Com **signal inputs**, o valor derivado vira um `computed()`, que se recalcula sozinho, e o efeito colateral (o log) vira um `effect()`:

```ts
// src/app/features/usuarios/usuario-selo.component.ts
import { Component, computed, effect, input } from '@angular/core';

@Component({
  selector: 'app-usuario-selo',
  template: `<span class="selo">{{ rotulo() }}</span>`,
})
export class UsuarioSeloComponent {
  nome = input.required<string>();
  ativo = input(true);

  // Valor derivado: recalculado quando nome ou ativo mudam.
  rotulo = computed(() =>
    this.nome().toUpperCase() + (this.ativo() ? '' : ' (inativo)'));

  constructor() {
    // Efeito colateral: roda uma vez e de novo a cada mudança do rótulo.
    effect(() => console.log(`Selo atualizado: ${this.rotulo()}`));
  }
}
```

No estilo clássico, você escreve *quando* recalcular (`if (mudancas[...])`). No moderno, você só descreve *do que o valor depende*, e o `computed` não tem como ficar desatualizado. O `ngOnChanges` continua funcionando (inclusive com `input()`), mas em código novo `computed` e `effect` resolvem a maioria dos casos com menos cerimônia. Signals voltam no Capítulo 17.

> [!CUIDADO] O ngOnChanges só enxerga troca de referência
> O `ngOnChanges` compara a **referência** do valor ligado no template. Se o pai faz `usuario.nome = 'Ana'` (mutando o objeto), a referência é a mesma e o filho **não** recebe `ngOnChanges`. O template do filho até mostra o nome novo, mas qualquer estado derivado calculado no gancho fica velho. A solução de mercado é a **imutabilidade**: `this.usuario = { ...this.usuario, nome: 'Ana' }` cria uma referência nova, e o Angular percebe.

## ngDoCheck: o vigia (só em último caso)

O `ngDoCheck` roda em **todo** ciclo de detecção, antes de o Angular verificar o template do componente. É o lugar de detectar mudanças que o Angular não percebe sozinho, como a mutação de um objeto recebido por input:

```ts
// trecho de um componente com @Input() usuario e um campo nomeAnterior
ngDoCheck(): void {
  // Roda a cada ciclo: o que está aqui precisa ser BARATO.
  if (this.usuario.nome !== this.nomeAnterior) {
    console.log(`Nome mudou: ${this.nomeAnterior} -> ${this.usuario.nome}`);
    this.nomeAnterior = this.usuario.nome;
  }
}
```

Funciona, mas é sinal de alerta de design: se você precisa do `ngDoCheck` para perceber mutações, quase sempre o certo é **parar de mutar** e passar objetos novos. Nunca coloque nele chamadas pesadas.

## ngAfterViewInit: o DOM chegou

No `ngOnInit`, o template do componente ainda não foi processado pela primeira vez, e as consultas a elementos (as *view queries*) ainda não estão resolvidas. Quando o `ngAfterViewInit` roda, a view do componente e as dos filhos já existem, e dá para tocar nos elementos reais: focar um campo, medir uma altura, inicializar uma biblioteca de gráficos.

Para pegar um elemento do template, você usa uma **template reference** (`#campoBusca`, do Capítulo 9) e uma *view query*:

```ts
// src/app/features/usuarios/usuario-busca.component.ts
import {
  AfterViewInit, Component, ElementRef, ViewChild,
} from '@angular/core';

@Component({
  selector: 'app-usuario-busca',
  template: `<input #campoBusca type="search" placeholder="Buscar...">`,
})
export class UsuarioBuscaComponent implements AfterViewInit {
  @ViewChild('campoBusca') campoBusca!: ElementRef<HTMLInputElement>;

  ngAfterViewInit(): void {
    // Só agora o campo existe; no ngOnInit isto quebraria.
    this.campoBusca.nativeElement.focus();
  }
}
```

A versão moderna troca o decorator pela função `viewChild`, que devolve um signal (o resto do componente não muda):

```ts
// src/app/features/usuarios/usuario-busca.component.ts (trecho)
import { ElementRef, viewChild } from '@angular/core';

campoBusca = viewChild.required<ElementRef<HTMLInputElement>>('campoBusca');

ngAfterViewInit(): void {
  this.campoBusca().nativeElement.focus(); // signal: note os parênteses
}
```

> [!DICA] Prefira o Angular ao DOM cru
> Mexer em `nativeElement` é a "porta dos fundos" do componente. Antes, veja se um binding (`[class.ativo]`, `[disabled]`) não resolve. O acesso direto se justifica para `focus()`, medidas e bibliotecas de terceiros. Versões recentes também oferecem `afterNextRender`, feita para código que depende do DOM já renderizado; consulte a documentação da sua versão.

### Os ganchos de conteúdo

`ngAfterContentInit` e `ngAfterContentChecked` são os irmãos de `ngAfterViewInit` para o **conteúdo projetado**: aquilo que o pai escreve *entre* as tags do filho (`<app-moldura><p>...</p></app-moldura>`) e que o filho exibe com `<ng-content>`. Você os usa raramente. Guarde só a distinção: "Content" é o que vem de fora, "View" é o que o componente desenha, e o conteúdo é verificado **antes** da view.

> [!CUIDADO] ExpressionChangedAfterItHasBeenChecked
> O erro `NG0100` aparece quando você muda um valor ligado ao template **depois** de o Angular já tê-lo desenhado na mesma rodada:
>
> ```ts
> export class PainelComponent implements AfterViewInit {
>   mensagem = 'carregando...';
>
>   ngAfterViewInit(): void {
>     this.mensagem = 'pronto!'; // NG0100 em modo de desenvolvimento
>   }
> }
> ```
>
> No modo de desenvolvimento, o Angular roda uma segunda verificação para conferir que nada mudou durante a primeira, e grita se mudou. Em produção essa conferência não existe, e a tela fica **desatualizada em silêncio**, o que é pior. Corrija mudando o dado **mais cedo** (`constructor` ou `ngOnInit`), calculando-o com `computed()` ou revendo o fluxo de dados. O "conserto" com `setTimeout` só esconde o problema.

## Pai e filho: quem nasce primeiro?

Componentes raramente vivem sozinhos. Para ver a ordem entre pai e filho, use dois componentes que registram só os ganchos principais:

```ts
// src/app/ciclo/filho.component.ts
import { AfterViewInit, Component, OnInit } from '@angular/core';

@Component({ selector: 'app-filho', template: `<p>Sou o filho</p>` })
export class FilhoComponent implements OnInit, AfterViewInit {
  constructor() { console.log('[filho] constructor'); }
  ngOnInit(): void { console.log('[filho] ngOnInit'); }
  ngAfterViewInit(): void { console.log('[filho] ngAfterViewInit'); }
}
```

```ts
// src/app/ciclo/pai.component.ts
import { AfterViewInit, Component, OnInit } from '@angular/core';
import { FilhoComponent } from './filho.component';

@Component({
  selector: 'app-pai',
  imports: [FilhoComponent],
  template: `<app-filho />`,
})
export class PaiComponent implements OnInit, AfterViewInit {
  constructor() { console.log('[pai] constructor'); }
  ngOnInit(): void { console.log('[pai] ngOnInit'); }
  ngAfterViewInit(): void { console.log('[pai] ngAfterViewInit'); }
}
```

Ao exibir `<app-pai />`, o console mostra:

```text
[pai] constructor
[filho] constructor
[pai] ngOnInit
[filho] ngOnInit
[filho] ngAfterViewInit
[pai] ngAfterViewInit
```

O padrão por trás da lista:

1. **Os constructors vêm primeiro e juntos**: o Angular cria a árvore inteira de instâncias antes de iniciar a rodada de ganchos.
2. Depois, o **pai** passa pelos ganchos de inicialização, e só então o filho começa a sua sequência.
3. O `ngAfterViewInit` do pai é o **último**: o pai só está "pronto" quando a view de todos os filhos está pronta.

Em resumo: a inicialização desce (pai antes do filho) e a conclusão da view sobe (filho antes do pai). Por isso um `@ViewChild` que aponta para um componente filho só é confiável no `ngAfterViewInit` do pai, nunca no `ngOnInit`.

## ngOnDestroy: arrume a casa antes de se aposentar

Quando o componente sai de cena, o Angular chama `ngOnDestroy`: a última chance de **liberar o que você abriu**. Tudo o que o componente iniciou e que continua vivo fora dele vira vazamento de memória: o timer segue disparando, o listener segue pendurado, a conexão segue aberta, e tudo isso segura o componente morto na memória.

### Estilo clássico (o que tutoriais e projetos legados usam)

```ts
// src/app/taverna/relogio.component.ts
import { Component, OnDestroy, OnInit, signal } from '@angular/core';

@Component({
  selector: 'app-relogio',
  template: `<p>Na taverna são {{ hora() }}</p>`,
})
export class RelogioComponent implements OnInit, OnDestroy {
  hora = signal(new Date().toLocaleTimeString('pt-BR'));
  private timerId?: ReturnType<typeof setInterval>;

  ngOnInit(): void {
    this.timerId = setInterval(() => {
      this.hora.set(new Date().toLocaleTimeString('pt-BR'));
    }, 1000);
  }

  ngOnDestroy(): void {
    clearInterval(this.timerId); // sem isto, o timer sobrevive ao componente
  }
}
```

### Estilo moderno (o que o Angular recomenda hoje)

O `DestroyRef` representa "o fim da vida" do componente (ou do serviço, ou da diretiva) e aceita callbacks de limpeza. A vantagem: você registra a limpeza **no mesmo lugar** em que cria o recurso.

```ts
// src/app/taverna/relogio.component.ts
import { Component, DestroyRef, inject, signal } from '@angular/core';

@Component({
  selector: 'app-relogio',
  template: `<p>Na taverna são {{ hora() }}</p>`,
})
export class RelogioComponent {
  hora = signal(new Date().toLocaleTimeString('pt-BR'));

  constructor() {
    const timerId = setInterval(() => {
      this.hora.set(new Date().toLocaleTimeString('pt-BR'));
    }, 1000);

    inject(DestroyRef).onDestroy(() => clearInterval(timerId));
  }
}
```

Como não depende de um método da classe, o `DestroyRef` permite **funções reutilizáveis com limpeza embutida**:

```ts
// src/app/shared/a-cada-segundo.ts
import { DestroyRef, inject } from '@angular/core';

// Deve ser chamada em contexto de injeção (constructor ou campo).
export function aCadaSegundo(acao: () => void): void {
  const timerId = setInterval(acao, 1000);
  inject(DestroyRef).onDestroy(() => clearInterval(timerId));
}
```

Quem usa `aCadaSegundo(() => ...)` nunca esquece de limpar. O `DestroyRef` é também a base do `takeUntilDestroyed`, que você verá no Capítulo 15.

### O que precisa de limpeza e o que não precisa

| Você mesmo precisa limpar | O Angular limpa sozinho |
|---|---|
| `setInterval` e `setTimeout` pendentes | Eventos do template, como `(click)="..."` |
| `addEventListener` em `window` ou `document` | Assinaturas feitas pelo pipe `async` |
| Assinaturas manuais de Observables de vida longa (Capítulo 15) | `effect()` criado no componente |
| Conexões como WebSocket ou SignalR (Capítulo 24) | Observables de `ActivatedRoute` (Capítulo 13) |
| Instâncias de bibliotecas de terceiros (gráficos, mapas) | Observables do `HttpClient`, que completam sozinhos após a resposta (Capítulo 16) |

> [!DICA] Teste o vazamento com os próprios olhos
> Ligue e desligue o componente 5 vezes (com um `@if`). Com a limpeza certa, o console mostra **um** "tic" por segundo; se mostra cinco, há quatro zumbis vivos.

> [!CUIDADO] ngOnDestroy não roda ao fechar a aba
> O `ngOnDestroy` é chamado quando o **Angular** destrói o componente. Se o usuário fecha a aba, o navegador descarta tudo e não há garantia de o gancho rodar. Para agir nesse momento, use os eventos do navegador (`pagehide`, `beforeunload`).

## Qual gancho usar? O guia de bolso

| Preciso de... | Use |
|---|---|
| Receber serviços e inicializar campos simples | `constructor` / `inject()` |
| Preparar dados a partir dos inputs, iniciar timers e buscas | `ngOnInit` |
| Reagir a um input que mudou, com valor antigo e novo | `ngOnChanges` (ou `computed` / `effect`) |
| Perceber mutações que o Angular não vê | `ngDoCheck` (último recurso) |
| Focar um campo, medir um elemento, iniciar uma biblioteca no DOM | `ngAfterViewInit` |
| Liberar timers, listeners e conexões | `ngOnDestroy` ou `DestroyRef` |

Se você só decorar uma linha, decore esta: **inicialize no `ngOnInit`, toque no DOM no `ngAfterViewInit`, limpe no `ngOnDestroy`.**

> [!ROSETA] Pedra de Roseta: a vida do objeto no .NET
> O ASP.NET Core não tem componentes de tela, então não há ciclo idêntico. O paralelo mais próximo está no **Blazor**, o framework de interface do .NET (que este livro não usa, mas serve de espelho), e no padrão `IDisposable`, comum a todo o C#:
>
> | Mundo TS/Angular | Mundo C#/.NET |
> |---|---|
> | `constructor` | Construtor da classe (em ambos, é o lugar de receber dependências) |
> | `ngOnInit` | `OnInitialized` / `OnInitializedAsync` (Blazor) |
> | `ngOnChanges` | `OnParametersSet` (Blazor) |
> | `ngAfterViewInit` | `OnAfterRender(bool firstRender)` (Blazor) |
> | `ngOnDestroy` / `DestroyRef` | `IDisposable.Dispose()` (e `using`) |
>
> Todo objeto C# que segura um recurso (timer, conexão, arquivo) implementa `IDisposable`, e o contêiner de injeção de dependência do ASP.NET Core chama `Dispose()` quando o escopo termina (no fim de cada requisição, para serviços `Scoped`).
>
> ```csharp
> // Program.cs: o "using" garante a limpeza, como um ngOnDestroy automático
> using (var relogio = new RelogioDaTaverna())
> {
>     Thread.Sleep(3500);
> } // Dispose() roda aqui, mesmo que ocorra uma exceção
>
> public sealed class RelogioDaTaverna : IDisposable
> {
>     private readonly Timer _timer;
>
>     public RelogioDaTaverna()
>     {
>         _timer = new Timer(_ => Console.WriteLine("tic"), null,
>                            TimeSpan.Zero, TimeSpan.FromSeconds(1));
>     }
>
>     public void Dispose() => _timer.Dispose();
> }
> ```
>
> **Onde o paralelo acaba:** no C#, o `using` torna a limpeza determinística e o compilador avisa quando você ignora um `IDisposable`. No Angular, ninguém avisa se você esquecer o `clearInterval`: a disciplina é sua. Voltaremos ao `using` no Capítulo 18.

## Missões práticas

> [!MISSAO] Missão 10.1 — O diário da sentinela
> Crie o `SentinelaComponent`, com um input numérico `turno` e os ganchos `ngOnChanges`, `ngOnInit`, `ngDoCheck` e `ngOnDestroy`, cada um registrando uma linha no console. Crie um pai com dois botões: **Próximo turno** (soma 1 ao `turno`) e **Dispensar sentinela** (liga e desliga a sentinela com `@if`).
>
> Antes de rodar, **escreva no papel** o que espera ver ao carregar, clicar duas vezes em "Próximo turno", dispensar e chamar de volta.
>
> **Quando terminar:** (1) o `ngOnInit` aparece uma vez por vida da sentinela; (2) cada "Próximo turno" produz um `ngOnChanges` com os valores anterior e atual; (3) "Dispensar" produz um `ngOnDestroy`, e chamar de volta recomeça a vida do zero; (4) sua previsão bateu com o console (se não, descubra por quê). *Gabarito no Apêndice D.*

> [!MISSAO] Missão 10.2 — O relógio da taverna
> Crie um `RelogioComponent` que mostra a hora e a atualiza a cada segundo com `setInterval` (com um `console.log('tic')` dentro), sob um botão que o liga e desliga com `@if`. Faça em duas etapas: (1) versão **sem limpeza**, e observe o que acontece ao ligar e desligar 3 vezes; (2) versão **corrigida** com `ngOnDestroy` e depois reescrita com `DestroyRef`.
>
> **Quando terminar:** (1) sem limpeza, você consegue provocar vários "tics" por segundo; (2) na versão corrigida, depois de desligar, o console para de registrar "tics"; (3) ligar e desligar 3 vezes deixa apenas **um** tic por segundo; (4) as versões clássica e moderna se comportam igual. *Gabarito no Apêndice D.*

> [!MISSAO] Missão 10.3 — A ficha do usuário viva (desafio do chefe)
> Monte uma tela com uma lista de 3 `Usuario` (do tipo canônico do livro: `id`, `nome`, `email`, `ativo`) e o componente `UsuarioFichaComponent`, que exibe o usuário selecionado e recebe-o por input. A ficha deve:
>
> - **focar** um campo de anotações assim que a view existir (`ngAfterViewInit`);
> - registrar no console, com `ngOnChanges`, o nome anterior e o novo quando o usuário selecionado for **trocado**;
> - mostrar "segundos de leitura", que **zeram** quando o usuário muda e são **limpos** quando a ficha some;
> - ter, no pai, os botões **Renomear (mutando)** (`usuario.nome = ...`) e **Renomear (novo objeto)** (uma cópia com `{ ...usuario, nome: ... }`).
>
> **Quando terminar:** (1) selecionar outro usuário zera o contador e loga a troca; (2) o campo de anotações recebe foco ao aparecer; (3) "Renomear (mutando)" **não** gera `ngOnChanges`, e "Renomear (novo objeto)" gera; (4) depois de esconder a ficha, o contador para (confira com um `console.log` no intervalo). *Gabarito no Apêndice D.*

> [!LOOT] Loot do Capítulo 10
> - O Angular cria e destrói os componentes; os *lifecycle hooks* são os momentos em que você age. Cada reaparecimento é uma **instância nova**.
> - Ordem: `constructor` → `ngOnChanges` → `ngOnInit` → `ngDoCheck` → `ngAfterContentInit/Checked` → `ngAfterViewInit/Checked` → `ngOnDestroy`.
> - `constructor` recebe dependências; a lógica vai no `ngOnInit`, quando os inputs já chegaram.
> - `ngOnChanges` só detecta **troca de referência**: imutabilidade é a regra. Com signals, `computed()` e `effect()` cobrem a maioria dos casos.
> - `ngDoCheck` e os `Checked` rodam em toda rodada: mantenha-os baratos.
> - O DOM só é confiável a partir do `ngAfterViewInit`; mudar dados ali provoca `NG0100`.
> - O que você abriu (timers, listeners, conexões) você fecha: `ngOnDestroy` ou `DestroyRef`. No C#: `IDisposable` e `using`.
>
> **Perguntas de revisão**
> 1. Por que o valor de um `@Input()` ainda não está disponível no `constructor`, mas está no `ngOnInit`?
> 2. Um pai faz `usuario.nome = 'Ana'` num objeto passado por input ao filho. O `ngOnChanges` do filho é chamado? Por quê, e como corrigir?
> 3. Dê dois exemplos de recursos que o Angular **não** limpa sozinho e mostre duas formas de limpá-los.

## Gabarito

### Missão 10.1

```ts
// src/app/sentinela/sentinela.component.ts
import {
  Component, DoCheck, Input, OnChanges, OnDestroy, OnInit, SimpleChanges,
} from '@angular/core';

@Component({
  selector: 'app-sentinela',
  template: `<p>Turno {{ turno }}</p>`,
})
export class SentinelaComponent
  implements OnChanges, OnInit, DoCheck, OnDestroy
{
  @Input() turno = 0;

  ngOnChanges(mudancas: SimpleChanges): void {
    const t = mudancas['turno'];
    console.log(`ngOnChanges: ${t.previousValue} -> ${t.currentValue}`);
  }
  ngOnInit(): void { console.log(`ngOnInit (turno ${this.turno})`); }
  ngDoCheck(): void { console.log('ngDoCheck'); }
  ngOnDestroy(): void { console.log('ngOnDestroy'); }
}
```

```ts
// src/app/sentinela/guarda.component.ts
import { Component } from '@angular/core';
import { SentinelaComponent } from './sentinela.component';

@Component({
  selector: 'app-guarda',
  imports: [SentinelaComponent],
  template: `
    <button (click)="turno = turno + 1">Próximo turno</button>
    <button (click)="presente = !presente">Dispensar sentinela</button>
    @if (presente) {
      <app-sentinela [turno]="turno" />
    }
  `,
})
export class GuardaComponent {
  turno = 0;
  presente = true;
}
```

Previsão correta: ao carregar, `ngOnChanges: undefined -> 0`, `ngOnInit (turno 0)` e `ngDoCheck`. Cada clique em "Próximo turno" gera `ngOnChanges: 0 -> 1`, depois `1 -> 2`, sempre seguido de `ngDoCheck`. "Dispensar" gera só `ngOnDestroy`. Ao chamar de volta, tudo recomeça com `undefined -> 2`, porque o pai guardou o turno, mas a sentinela é uma instância nova e não tem passado.

### Missão 10.2

Versão sem limpeza (o bug):

```ts
// src/app/taverna/relogio.component.ts
import { Component, OnInit, signal } from '@angular/core';

@Component({
  selector: 'app-relogio',
  template: `<p>Na taverna são {{ hora() }}</p>`,
})
export class RelogioComponent implements OnInit {
  hora = signal(new Date().toLocaleTimeString('pt-BR'));

  ngOnInit(): void {
    setInterval(() => {
      console.log('tic');
      this.hora.set(new Date().toLocaleTimeString('pt-BR'));
    }, 1000);
  }
}
```

Corrigida, estilo clássico:

```ts
// src/app/taverna/relogio.component.ts
import { Component, OnDestroy, OnInit, signal } from '@angular/core';

@Component({
  selector: 'app-relogio',
  template: `<p>Na taverna são {{ hora() }}</p>`,
})
export class RelogioComponent implements OnInit, OnDestroy {
  hora = signal(new Date().toLocaleTimeString('pt-BR'));
  private timerId?: ReturnType<typeof setInterval>;

  ngOnInit(): void {
    this.timerId = setInterval(() => {
      console.log('tic');
      this.hora.set(new Date().toLocaleTimeString('pt-BR'));
    }, 1000);
  }

  ngOnDestroy(): void {
    clearInterval(this.timerId);
  }
}
```

Corrigida, estilo moderno:

```ts
// src/app/taverna/relogio.component.ts
import { Component, DestroyRef, inject, signal } from '@angular/core';

@Component({
  selector: 'app-relogio',
  template: `<p>Na taverna são {{ hora() }}</p>`,
})
export class RelogioComponent {
  hora = signal(new Date().toLocaleTimeString('pt-BR'));

  constructor() {
    const timerId = setInterval(() => {
      console.log('tic');
      this.hora.set(new Date().toLocaleTimeString('pt-BR'));
    }, 1000);
    inject(DestroyRef).onDestroy(() => clearInterval(timerId));
  }
}
```

```ts
// src/app/taverna/taverna.component.ts
import { Component } from '@angular/core';
import { RelogioComponent } from './relogio.component';

@Component({
  selector: 'app-taverna',
  imports: [RelogioComponent],
  template: `
    <button (click)="aberta = !aberta">Abrir/fechar</button>
    @if (aberta) { <app-relogio /> }
  `,
})
export class TavernaComponent {
  aberta = true;
}
```

Sem limpeza, cada abertura cria um intervalo que ninguém cancela: depois de 3 aberturas há 3 "tics" por segundo, mesmo com o relógio fechado. Com `clearInterval` no destroy (clássico) ou no callback do `DestroyRef` (moderno), o timer morre junto com o componente.

### Missão 10.3

```ts
// src/app/features/usuarios/usuario.model.ts
export interface Usuario {
  id: number;
  nome: string;    // mostrado na ficha e comparado no ngOnChanges
  email: string;
  ativo: boolean;
}
```

```ts
// src/app/features/usuarios/usuario-ficha.component.ts
import {
  AfterViewInit, Component, DestroyRef, ElementRef, Input, OnChanges,
  SimpleChanges, inject, signal, viewChild,
} from '@angular/core';
import { Usuario } from './usuario.model';

@Component({
  selector: 'app-usuario-ficha',
  template: `
    <h3>{{ usuario.nome }} ({{ usuario.email }})</h3>
    <p>Segundos de leitura: {{ segundos() }}</p>
    <textarea #notas rows="3" placeholder="Anotações"></textarea>
  `,
})
export class UsuarioFichaComponent implements OnChanges, AfterViewInit {
  @Input({ required: true }) usuario!: Usuario;

  segundos = signal(0);
  notas = viewChild.required<ElementRef<HTMLTextAreaElement>>('notas');

  constructor() {
    // Um único timer por ficha; é encerrado quando a ficha é destruída.
    const timerId = setInterval(() => {
      console.log('tic da ficha');
      this.segundos.update((s) => s + 1);
    }, 1000);
    inject(DestroyRef).onDestroy(() => clearInterval(timerId));
  }

  ngOnChanges(mudancas: SimpleChanges): void {
    const u = mudancas['usuario'];
    if (!u) { return; }
    if (!u.firstChange) {
      const antes = (u.previousValue as Usuario).nome;
      const depois = (u.currentValue as Usuario).nome;
      console.log(`Usuário trocado: ${antes} -> ${depois}`);
    }
    this.segundos.set(0); // nova referência = nova leitura
  }

  ngAfterViewInit(): void {
    this.notas().nativeElement.focus();
  }
}
```

```ts
// src/app/features/usuarios/usuarios-demo.component.ts
import { Component } from '@angular/core';
import { Usuario } from './usuario.model';
import { UsuarioFichaComponent } from './usuario-ficha.component';

@Component({
  selector: 'app-usuarios-demo',
  imports: [UsuarioFichaComponent],
  template: `
    @for (u of usuarios; track u.id) {
      <button (click)="selecionado = u">{{ u.nome }}</button>
    }
    <button (click)="renomearMutando()">Renomear (mutando)</button>
    <button (click)="renomearCopiando()">Renomear (novo objeto)</button>
    <button (click)="selecionado = null">Fechar ficha</button>

    @if (selecionado) {
      <app-usuario-ficha [usuario]="selecionado" />
    }
  `,
})
export class UsuariosDemoComponent {
  usuarios: Usuario[] = [
    { id: 1, nome: 'Ana', email: 'ana@guilda.dev', ativo: true },
    { id: 2, nome: 'Bruno', email: 'bruno@guilda.dev', ativo: true },
    { id: 3, nome: 'Carla', email: 'carla@guilda.dev', ativo: false },
  ];
  selecionado: Usuario | null = this.usuarios[0];

  renomearMutando(): void {
    if (this.selecionado) { this.selecionado.nome += '!'; }
  }

  renomearCopiando(): void {
    if (!this.selecionado) { return; }
    const copia = { ...this.selecionado, nome: this.selecionado.nome + '?' };
    this.usuarios = this.usuarios.map((u) =>
      u.id === copia.id ? copia : u);
    this.selecionado = copia;
  }
}
```

"Renomear (mutando)" altera o objeto, mas a referência é a mesma: o texto da ficha até atualiza, porém **não há** `ngOnChanges`. "Renomear (novo objeto)" entrega uma referência nova e o log aparece. O timer mora no `constructor` com `DestroyRef`, então fechar a ficha o encerra; e o `segundos.set(0)` no `ngOnChanges` zera a contagem a cada troca de referência.
