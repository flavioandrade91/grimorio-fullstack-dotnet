---
numero: 15
titulo: RxJS e Observables
subtitulo: O rio de eventos
---

> [!CONTO] O rio que nunca para de correr
> Imagine um rio. Ele não entrega um peixe só e vai embora: ele **corre**, e os peixes descem ao longo do tempo. Um agora, três daqui a pouco, nenhum durante uma hora, uma enxurrada depois da chuva. No frontend, os peixes são eventos: cliques, teclas digitadas, respostas de API.
>
> O **RxJS** é a sua caixa de pesca. Você decide **onde pescar** (quando se inscrever no rio) e **quais peixes ficam** (operadores que filtram, trocam a isca e esperam a água acalmar). Este é o conceito mais difícil da Parte III: vá com calma, que depois do rio o resto fica mais fácil.

## O que você vai conquistar

- Explicar `Observable`, `Observer` e `Subscription`, e como diferem de uma `Promise`.
- Distinguir Observables frios de quentes e saber quando isso quebra o seu código.
- Encadear operadores com `pipe` (`map`, `debounceTime`, `switchMap`, `catchError`, `combineLatest`) e usar `Subject` e `BehaviorSubject`.
- Evitar *memory leaks* com `async` pipe e `takeUntilDestroyed`.
- Montar a busca com debounce do jeito certo e ligar Observables a signals.

## O rio de eventos: o que é um Observable

Até aqui você lidou com valores que existem **agora** e com `Promise`s, que prometem **um** valor no futuro (Capítulo 5). Muita coisa na web não cabe nisso: o usuário digita dezenas de teclas, o mouse se move centenas de vezes, um timer dispara a cada segundo.

Para isso existe o **Observable**: um *fluxo* (*stream*) de **zero, um ou muitos valores ao longo do tempo**, que pode terminar (*complete*) ou falhar (*error*). O **RxJS** (*Reactive Extensions for JavaScript*) é a biblioteca que oferece esse tipo e as ferramentas para combiná-los. O Angular a usa por dentro: `HttpClient`, formulários reativos e roteador devolvem Observables.

São três peças:

| Peça | Papel | Analogia |
|---|---|---|
| `Observable` | descreve o fluxo; nada acontece até alguém se inscrever | o rio |
| `Observer` | quem recebe: três callbacks, `next`, `error` e `complete` | o pescador com o balde |
| `Subscription` | a conexão ativa; `unsubscribe()` a encerra | a linha lançada na água |

```ts
import { Observable } from 'rxjs';

// Um Observable que emite 1, 2, 3 e termina
const numeros$ = new Observable<number>(subscriber => {
  subscriber.next(1);
  subscriber.next(2);
  subscriber.next(3);
  subscriber.complete();
  // Função de limpeza: roda quando a inscrição é encerrada
  return () => console.log('limpeza');
});

const inscricao = numeros$.subscribe({
  next: valor => console.log('valor', valor),
  error: erro => console.error('erro', erro),
  complete: () => console.log('fim'),
});
// inscricao.unsubscribe() cancelaria a pesca antes do fim
```

```text
valor 1
valor 2
valor 3
fim
limpeza
```

Você raramente escreve `new Observable` à mão; usa as **funções de criação**:

| Função | O que cria |
|---|---|
| `of(1, 2, 3)` | emite os valores dados e completa |
| `from([1, 2, 3])` | converte array (ou `Promise`) em Observable |
| `interval(1000)` | emite 0, 1, 2... a cada segundo, **para sempre** |
| `timer(2000)` | emite uma vez após 2 segundos e completa |
| `fromEvent(el, 'click')` | transforma eventos do DOM em fluxo |

### Observable x Promise

| | `Promise` | `Observable` |
|---|---|---|
| Valores | um só | zero, um ou vários |
| Início | imediato (já nasce executando) | só no `subscribe` (*lazy*) |
| Cancelamento | não tem nativo | `unsubscribe()` |

Para usar `async/await`, converta com `firstValueFrom(obs$)` (primeiro valor) ou `lastValueFrom(obs$)` (espera completar e entrega o último).

Por convenção de mercado, variáveis que guardam Observables terminam em `$` (`usuarios$`, `digitado$`), o que mostra de relance o que precisa de `subscribe` ou `async` pipe.

## Frio ou quente: quando o rio começa a correr

Há uma pegadinha que faz muita gente perder uma tarde. Pense em duas formas de assistir a um jogo:

- **Frio** é o filme sob demanda. Cada espectador que aperta o play recebe a **sua própria exibição**, do começo.
- **Quente** é a transmissão ao vivo. O jogo acontece quer você ligue a TV ou não; quem liga depois perde os lances anteriores.

Tecnicamente: um Observable **frio** (*cold*) só produz quando alguém se inscreve e **recomeça a cada inscrição**. Um **quente** (*hot*) produz independentemente de quem escuta, e os assinantes compartilham a mesma execução.

```ts
import { Observable, Subject } from 'rxjs';

// FRIO: o produtor roda uma vez POR assinante
const frio$ = new Observable<number>(subscriber => {
  console.log('produtor criado');
  subscriber.next(Math.random());
  subscriber.complete();
});
frio$.subscribe(v => console.log('A recebeu', v));
frio$.subscribe(v => console.log('B recebeu', v)); // outro número!

// QUENTE: o evento acontece, com ou sem ouvintes
const quente$ = new Subject<number>();
quente$.next(1);                          // ninguém ouvia: valor perdido
quente$.subscribe(v => console.log('A recebeu', v));
quente$.next(2);
quente$.subscribe(v => console.log('B recebeu', v));
quente$.next(3);                          // A e B recebem
```

O primeiro bloco imprime `produtor criado` duas vezes, com números diferentes. No segundo, A recebe 2 e 3; B, que chegou tarde, recebe só o 3.

Isso importa porque **toda chamada do `HttpClient` é um Observable frio**: nada sai pela rede sem `subscribe`, e cada `subscribe` dispara **uma nova requisição**.

> [!CUIDADO] Duas assinaturas, duas requisições
> Se `usuarios$ = this.http.get<Usuario[]>(url)` é usado duas vezes no template com `| async`, o servidor recebe **dois** GETs. Para compartilhar uma execução entre vários assinantes, use `shareReplay`:
>
> ```ts
> usuarios$ = this.http.get<Usuario[]>(url).pipe(
>   shareReplay({ bufferSize: 1, refCount: true })
> );
> ```
>
> Em templates, o mais simples é assinar uma só vez e reaproveitar o resultado com `as` (adiante). O dado em cache pode ficar velho.

## Operadores: escolhendo os peixes que ficam

Um **operador** é uma função que recebe um Observable e devolve **outro**, sem alterar o original. Você os encadeia dentro de `pipe(...)`, e cada valor passa por todos, como a água por uma sequência de redes e filtros.

```ts
import { interval, map, filter, take } from 'rxjs';

interval(1000).pipe(          // 0, 1, 2, 3... um por segundo
  filter(n => n % 2 === 0),   // fica só o que for par
  map(n => n * 10),           // troca a isca: multiplica por 10
  take(3)                     // pega 3 peixes e encerra (complete)
).subscribe(console.log);
// 0 (após 1 s), 20 (após 3 s), 40 (após 5 s), e o fluxo completa
```

A partir do RxJS 7.2, funções de criação e operadores saem do mesmo lugar: `import { of, map } from 'rxjs'`. Em projetos antigos você verá `import { map } from 'rxjs/operators'`, que continua funcionando.

Os operadores que você mais vai encontrar:

| Operador | O que faz |
|---|---|
| `map(fn)` | transforma cada valor (por exemplo, extrair `r.itens` da resposta) |
| `filter(fn)` | deixa passar só o que passa no teste |
| `tap(fn)` | espia sem alterar (log, depuração) |
| `take(n)` / `first()` | pega n valores (ou 1) e completa |
| `debounceTime(ms)` | espera um silêncio antes de emitir |
| `distinctUntilChanged()` | ignora repetição consecutiva |
| `switchMap(fn)` | troca para um novo Observable e **cancela o anterior** |
| `catchError(fn)` | recupera de um erro, com um valor de reserva |

### Os irmãos "Map": como achatar Observables

Muitas vezes, para cada valor do rio você precisa abrir **outro rio**: para cada termo digitado, uma requisição. `switchMap`, `mergeMap`, `concatMap` e `exhaustMap` fazem isso e diferem no que acontece quando chega um valor novo com o anterior ainda em andamento.

> [!DICA] Escolha o irmão certo
>
> | Operador | Se chegar valor novo com o anterior em andamento... | Uso típico |
> |---|---|---|
> | `switchMap` | cancela o anterior e vai para o novo | busca, filtros |
> | `concatMap` | enfileira: um de cada vez, em ordem | salvar em sequência |
> | `mergeMap` | roda todos em paralelo | disparar várias tarefas |
> | `exhaustMap` | ignora o novo até o atual terminar | clique duplo em "Entrar" |
>
> Na dúvida: leituras (GET) com `switchMap`; escritas com `concatMap` ou `exhaustMap`.

Para ver o `switchMap` em ação, imagine que cada busca leva 2 "ticks" para responder. O usuário digita `a` no tick 0, `b` no tick 5 e `c` no tick 7:

```text
tempo:      0123456789
digitou:    a----b-c--
busca(a):   --A
busca(b):        --x      <- cancelada: 'c' chegou antes da resposta
busca(c):          --C
saida:      --A------C
```

A resposta de `b` nunca chega à tela. Isso evita o clássico bug em que a resposta lenta de uma busca antiga chega **depois** da nova e sobrescreve o resultado certo. O `HttpClient` ainda aborta a requisição quando alguém faz `unsubscribe`.

### Juntando rios: combineLatest e forkJoin

Às vezes o resultado depende de **mais de um rio**. O `combineLatest` reage a **qualquer** mudança, usando o último valor de cada fonte:

```ts
import { BehaviorSubject, combineLatest, map, of } from 'rxjs';

const nomes$ = of(['Ana', 'Bruno', 'Carla']);
const filtro$ = new BehaviorSubject<string>('');

combineLatest([nomes$, filtro$]).pipe(
  map(([nomes, filtro]) => nomes.filter(n => n.includes(filtro)))
).subscribe(console.log);        // [ 'Ana', 'Bruno', 'Carla' ]

filtro$.next('a');               // [ 'Ana', 'Carla' ]
```

Já o `forkJoin` espera **todos completarem** e entrega os últimos valores, como um `Promise.all`: serve para chamadas HTTP aguardadas juntas.

## Subject e BehaviorSubject: os pontos de encontro

Um **Subject** é um Observable e um Observer ao mesmo tempo: você assina nele (`subscribe`) **e** empurra valores nele (`next`). É a **nascente** do rio: alguém derrama água ali, e todos os assinantes recebem o mesmo fluxo (*multicast*).

| Tipo | Valor inicial | Quem chega tarde recebe |
|---|---|---|
| `Subject<T>` | não tem | nada do passado |
| `BehaviorSubject<T>` | obrigatório | o **valor atual** |
| `ReplaySubject<T>(n)` | não tem | os últimos `n` valores |

O `BehaviorSubject` é o mais usado em Angular porque **sempre tem um valor atual**, perfeito para estado ("qual é o tema agora?").

```ts
import { BehaviorSubject } from 'rxjs';

const tema$ = new BehaviorSubject<'claro' | 'escuro'>('claro');

tema$.subscribe(t => console.log('A:', t));  // A: claro (imediato)
tema$.next('escuro');                         // A: escuro
tema$.subscribe(t => console.log('B:', t));  // B: escuro (valor atual)

console.log(tema$.value);                     // escuro (leitura síncrona)
```

> [!DICA] Nunca exponha o Subject, exponha o Observable
> Quem consome o serviço deve poder **ouvir**, não **empurrar** valores. Guarde o Subject como `private` e publique `asObservable()`:
>
> ```ts
> // src/app/core/tema.service.ts
> import { Injectable } from '@angular/core';
> import { BehaviorSubject } from 'rxjs';
>
> type Tema = 'claro' | 'escuro';
>
> @Injectable({ providedIn: 'root' })
> export class TemaService {
>   private readonly temaSubject = new BehaviorSubject<Tema>('claro');
>   readonly tema$ = this.temaSubject.asObservable(); // só leitura
>
>   definir(tema: Tema): void {
>     this.temaSubject.next(tema);
>   }
> }
> ```
>
> Esse é o esqueleto do serviço com estado que você vai refinar no Capítulo 17.

## Vazamentos de memória: feche a torneira

Quando você faz `subscribe`, abre uma torneira. Se o componente é destruído (você navegou para outra tela) e a torneira continua aberta, o callback segue rodando e **mantém o componente vivo na memória**: um *memory leak*.

Quem vaza? Os fluxos que **não terminam sozinhos**: `interval`, `fromEvent`, `Subject`, `valueChanges`. O `HttpClient` completa após a resposta, então o risco ali é menor.

Três defesas, da melhor para a mais manual:

1. **`async` pipe** no template: assina quando a view nasce e cancela quando ela morre. Zero código de limpeza.
2. **`takeUntilDestroyed()`**: cancela quando o componente é destruído.
3. **`takeUntil` + `ngOnDestroy`** (ou guardar a `Subscription` e chamar `unsubscribe()`): o jeito clássico, com mais trabalho.

### Estilo clássico (o que tutoriais e projetos legados usam)

O padrão do `destroy$`: um `Subject` que "grita" quando o componente morre, e todos os fluxos usam `takeUntil` para escutar esse grito.

```ts
// src/app/shared/relogio.component.ts
import { Component, OnDestroy, OnInit } from '@angular/core';
import { Subject, interval, takeUntil } from 'rxjs';

@Component({
  selector: 'app-relogio',
  template: `<p>{{ segundos }} segundos de aventura</p>`,
})
export class RelogioComponent implements OnInit, OnDestroy {
  segundos = 0;
  private destroy$ = new Subject<void>();

  ngOnInit(): void {
    interval(1000)
      .pipe(takeUntil(this.destroy$))   // sempre o ÚLTIMO operador do pipe
      .subscribe(() => this.segundos++);
  }

  ngOnDestroy(): void {
    this.destroy$.next();               // "encerrem tudo!"
    this.destroy$.complete();
  }
}
```

O componente é declarado em um `NgModule` (nas versões recentes, isso exige `standalone: false`; Capítulo 8). Mantenha o `takeUntil` por último: com um `switchMap` depois dele, o fluxo interno pode escapar do cancelamento.

### Estilo moderno (o que o Angular recomenda hoje)

`takeUntilDestroyed` faz o trabalho do `destroy$` por você. Ele vem de `@angular/core/rxjs-interop` e usa o `DestroyRef` (Capítulo 10) por baixo.

```ts
// src/app/shared/relogio.component.ts
import { Component, DestroyRef, OnInit, inject, signal } from '@angular/core';
import { takeUntilDestroyed } from '@angular/core/rxjs-interop';
import { interval } from 'rxjs';

@Component({
  selector: 'app-relogio',
  template: `<p>{{ segundos() }} segundos de aventura</p>`,
})
export class RelogioComponent implements OnInit {
  segundos = signal(0);
  private destroyRef = inject(DestroyRef);

  constructor() {
    // No construtor (contexto de injeção): sem argumento
    interval(1000)
      .pipe(takeUntilDestroyed())
      .subscribe(() => this.segundos.update(s => s + 1));
  }

  ngOnInit(): void {
    // Fora dele, entregue o DestroyRef explicitamente
    interval(5000)
      .pipe(takeUntilDestroyed(this.destroyRef))
      .subscribe(() => console.log('ping'));
  }
}
```

Mais simples ainda: **não assine à mão**. Deixe o template assinar com `async` pipe e dê um nome ao resultado, para não abrir duas torneiras:

```html
@if (usuarios$ | async; as usuarios) {
  <p>{{ usuarios.length }} usuários na Guilda</p>
}
```

No estilo clássico, o equivalente é `*ngIf="usuarios$ | async as usuarios"`.

> [!CUIDADO] Assinar no `ngOnInit` e esquecer
> `subscribe` sem plano de cancelamento é a causa número 1 de vazamentos. Antes de escrever `.subscribe(...)`, pergunte: **esse fluxo termina sozinho?** Se não, ou se você não sabe, use `async` pipe, `takeUntilDestroyed` ou `takeUntil`.

## A ponte com signals

Os **signals** (Capítulo 9, e a fundo no Capítulo 17) guardam **um valor atual**, lido de forma síncrona: ótimos para o estado da tela. Os Observables descrevem **eventos no tempo**: ótimos para digitação, requisições e cancelamento. Regra que serve bem: *signals para estado, RxJS para fluxos assíncronos*.

Os dois mundos conversam por duas funções de `@angular/core/rxjs-interop`:

| Função | Direção | O que saber |
|---|---|---|
| `toSignal(obs$, opts)` | Observable → Signal | assina na hora e cancela quando o componente morre |
| `toObservable(sig)` | Signal → Observable | emite o valor atual e as mudanças (de forma assíncrona) |

```ts
import { Component, signal } from '@angular/core';
import { toObservable, toSignal } from '@angular/core/rxjs-interop';
import { interval } from 'rxjs';

@Component({
  selector: 'app-ponte',
  template: `<p>{{ segundos() }} s</p>`,
})
export class PonteComponent {
  // Observable -> Signal: sem subscribe manual e sem leak
  segundos = toSignal(interval(1000), { initialValue: 0 });

  // Signal -> Observable: agora dá para usar debounceTime e cia.
  termo = signal('');
  termo$ = toObservable(this.termo);
}
```

Detalhes que evitam sustos:

- Sem `initialValue`, o signal do `toSignal` é do tipo `T | undefined`.
- As duas funções exigem **contexto de injeção** (construtor ou inicializador de campo). Fora dele, passe a opção `{ injector }`.
- `toObservable` emite de forma assíncrona, por meio de um `effect`: se você alterar o signal três vezes seguidas, o fluxo pode ver só a última.
- Se o Observable de um `toSignal` **falhar**, o erro é lançado quando o signal é lido. Por isso o `catchError` bem posicionado, logo a seguir, é ainda mais importante.

## A busca com debounce, do jeito certo

Este é o exemplo-rei do RxJS: uma caixa de busca que consulta a API enquanto o usuário digita, sem metralhar o servidor. Nas versões ingênuas que circulam por aí, o `pipe` costuma ter dois defeitos:

```ts
// VERSÃO COM DEFEITOS: só para estudo, não copie
this.digitado$.pipe(
  debounceTime(300),
  distinctUntilChanged(),
  switchMap(termo => this.servico.listar())  // defeito 1
).subscribe(pagina => console.log(pagina.itens));
```

- **Defeito 1:** o `termo` é recebido e **jogado fora**. A requisição é sempre a mesma, não importa o que o usuário digitou. O termo precisa ir para o serviço (no Capítulo 16 você cria o `buscar(termo)` do `UsuarioService`, que o repassa à API como parâmetro `busca`).
- **Defeito 2:** não há tratamento de erro. Um Observable que **falha** termina para sempre. Caiu a rede e a caixa de busca morre: digitar de novo não faz nada.

A tentação é pôr um `catchError` no fim do `pipe` externo. Não resolve: o erro seria tratado, mas o fluxo externo ainda terminaria. O `catchError` precisa ficar **dentro** do `switchMap`:

```text
ERRADO: catchError fora do switchMap
termo$ -> debounce -> switchMap(busca) -> catchError -> subscribe
                           |
                        erro!  ==> o fluxo INTEIRO termina;
                                   novas digitações não fazem nada

CERTO: catchError dentro do switchMap
termo$ -> debounce -> switchMap( busca -> catchError ) -> subscribe
                                    |
                                 erro!  ==> só ESTA busca falha;
                                            o rio externo continua
```

Cada busca é um rio pequeno e descartável: se ele seca, você devolve um valor de reserva (uma lista vazia) e **o rio grande segue correndo**.

### Estilo clássico (o que tutoriais e projetos legados usam)

`Subject` alimentado pelo evento `(input)`, injeção por construtor, `*ngFor` e `takeUntil` para não vazar:

```ts
// src/app/features/usuarios/usuario-busca.component.ts
import { NgFor } from '@angular/common';
import { Component, OnDestroy, OnInit } from '@angular/core';
import {
  Subject, catchError, debounceTime, distinctUntilChanged, of, switchMap,
  takeUntil,
} from 'rxjs';
import { Usuario } from './usuario.model';
import { UsuarioService } from './usuario.service';

@Component({
  selector: 'app-usuario-busca',
  imports: [NgFor],   // num projeto com NgModules, isto iria no módulo
  template: `
    <input type="search" placeholder="Buscar usuário"
           (input)="aoDigitar($event)">
    <ul>
      <li *ngFor="let u of achados">{{ u.nome }}</li>
    </ul>
  `,
})
export class UsuarioBuscaComponent implements OnInit, OnDestroy {
  achados: Usuario[] = [];
  private digitado$ = new Subject<string>();
  private destroy$ = new Subject<void>();

  constructor(private servico: UsuarioService) {}

  ngOnInit(): void {
    this.digitado$.pipe(
      debounceTime(300),            // espera 300 ms de pausa na digitação
      distinctUntilChanged(),       // ignora se o termo não mudou
      switchMap(termo =>
        this.servico.buscar(termo).pipe(
          // DENTRO do switchMap: um erro só derruba esta busca
          catchError(() => of<Usuario[]>([]))
        )
      ),
      takeUntil(this.destroy$)      // por último, como vimos
    ).subscribe(lista => (this.achados = lista));
  }

  aoDigitar(evento: Event): void {
    const campo = evento.target as HTMLInputElement;
    this.digitado$.next(campo.value);
  }

  ngOnDestroy(): void {
    this.destroy$.next();
    this.destroy$.complete();
  }
}
```

### Estilo moderno (o que o Angular recomenda hoje)

O `FormControl` já é um Observable (`valueChanges`, Capítulo 14). Basta encadear os operadores e entregar o resultado ao template como signal. Sem `subscribe`, sem `ngOnDestroy`, sem leak:

```ts
// src/app/features/usuarios/usuario-busca.component.ts
import { Component, inject } from '@angular/core';
import { toSignal } from '@angular/core/rxjs-interop';
import { FormControl, ReactiveFormsModule } from '@angular/forms';
import {
  catchError, debounceTime, distinctUntilChanged, of, startWith, switchMap,
} from 'rxjs';
import { Usuario } from './usuario.model';
import { UsuarioService } from './usuario.service';

@Component({
  selector: 'app-usuario-busca',
  imports: [ReactiveFormsModule],
  template: `
    <input type="search" placeholder="Buscar usuário"
           [formControl]="busca">
    <ul>
      @for (u of resultados(); track u.id) {
        <li>{{ u.nome }}</li>
      }
    </ul>
  `,
})
export class UsuarioBuscaComponent {
  private servico = inject(UsuarioService);
  busca = new FormControl('', { nonNullable: true });

  resultados = toSignal(
    this.busca.valueChanges.pipe(
      startWith(''),                // carrega a lista inicial, sem digitar
      debounceTime(300),
      distinctUntilChanged(),
      switchMap(termo =>
        this.servico.buscar(termo).pipe(
          catchError(() => of<Usuario[]>([]))
        )
      )
    ),
    { initialValue: [] as Usuario[] }
  );
}
```

Os 300 ms do `debounceTime` são um ponto de partida: ajuste conforme a sua UX. E, se você preferir começar de um **signal** em vez de um `FormControl`, troque `this.busca.valueChanges` por `toObservable(this.termo)`, da seção anterior.

> [!DICA] Falhar em silêncio também é um bug
> Devolver `[]` mantém o fluxo vivo, mas o usuário vai achar que "não existe nenhum usuário com esse nome". Em produção, o `catchError` interno deve também **avisar**, guardando uma mensagem de erro (você faz isso na Missão 15.3). A busca ponta a ponta fica para o Capítulo 24.

> [!ROSETA] Pedra de Roseta: Observables no mundo C#
> | Mundo TS/Angular | Mundo C#/.NET |
> |---|---|
> | `Promise<T>` | `Task<T>` |
> | `Observable<T>` | `IObservable<T>` (Rx.NET, pacote `System.Reactive`) ou `IAsyncEnumerable<T>` |
> | `map`, `filter` | `Select`, `Where` do LINQ |
> | `unsubscribe()`, cancelamento do `switchMap` | `CancellationToken` |
>
> A diferença de fundo: o LINQ sobre `IEnumerable<T>` é **pull** (você pede o próximo item); o RxJS é **push** (a fonte avisa quando há novidade). O `IAsyncEnumerable<T>` é o meio-termo: você puxa, mas pode esperar de forma assíncrona.
>
> ```csharp
> // Sequência assíncrona: o "rio" do lado .NET
> using System.Runtime.CompilerServices;
>
> await foreach (var n in ContarAsync())
>     Console.WriteLine(n);               // 0, 1, 2, a cada segundo
>
> static async IAsyncEnumerable<int> ContarAsync(
>     [EnumeratorCancellation] CancellationToken ct = default)
> {
>     for (var i = 0; i < 3; i++)
>     {
>         await Task.Delay(1000, ct);     // ct cancela, como unsubscribe
>         yield return i;
>     }
> }
> ```
>
> O Rx.NET existe, mas numa Web API raramente aparece: o encaixe natural do RxJS é o navegador, cheio de eventos.

## Missões práticas

> [!MISSAO] Missão 15.1 — Aprendendo a pescar
> Num arquivo `pescaria.ts` (no seu projeto Angular ou em qualquer projeto Node com `rxjs` instalado):
>
> 1. Crie, com `from`, um Observable dos números de 1 a 10.
> 2. No `pipe`, deixe passar só os pares (`filter`) e multiplique cada um por 10 (`map`).
> 3. Assine com um observer completo (`next`, `error`, `complete`); o `complete` imprime `fim`.
> 4. Assine **duas vezes** e explique, num comentário, por que o resultado se repete (frio ou quente?).
>
> **Quando terminar:** o console mostra `20 40 60 80 100` e `fim` para cada assinatura, e nenhum operador alterou o array original. *Gabarito no Apêndice D.*

> [!MISSAO] Missão 15.2 — A taverna de busca
> Crie um componente standalone com uma lista **local** de produtos (`Produto` com `id`, `nome` e `preco`; pelo menos 8) e um campo de busca que a filtra pelo nome.
>
> - Use o `valueChanges` de um `FormControl` com `startWith('')`, `debounceTime(300)`, `distinctUntilChanged()` e `map` (sem diferenciar maiúsculas de minúsculas).
> - Mostre a lista com `@for` (com `track`) e `async` pipe. **Nenhum `subscribe` manual.**
>
> **Quando terminar:** digitar `espada` filtra só após uma pausa; a lista inicial aparece completa; se você sair da rota, nenhuma inscrição fica pendurada (não há `subscribe` no código). *Gabarito no Apêndice D.*

> [!MISSAO] Missão 15.3 — O chefão: busca à prova de falhas
> Monte a busca de usuários com três estados, sem depender do backend. Primeiro crie um `UsuarioFalsoService` (com a interface `Usuario`: `id`, `nome`, `email`, `ativo`) cujo `buscar(termo): Observable<Usuario[]>`:
>
> - responde após 800 ms (`timer`) com os usuários de uma lista local cujo nome contém o termo;
> - registra `resposta para <termo>` no console ao responder (`tap`);
> - se o termo for `erro`, **falha** após 500 ms.
>
> (O `UsuarioService` real do Capítulo 16 terá a mesma assinatura de `buscar`.) Depois, no componente: (a) `debounceTime(300)` e `distinctUntilChanged()`; (b) `switchMap` com `catchError` **dentro**; (c) a tela exibe *carregando*, *erro* (com mensagem) e *resultados*; (d) o estado vira signal com `toSignal`.
>
> **Quando terminar:** (1) digitar `an`, esperar um instante (mais de 300 ms, menos de 800 ms) e digitar `a` imprime só `resposta para ana` no console, porque a busca por `an` foi cancelada; (2) digitar `erro` mostra a mensagem de falha; (3) logo depois, digitar `ana` **volta a funcionar**, provando que o rio externo sobreviveu; (4) a tela mostra "Carregando..." durante a espera. *Gabarito no Apêndice D.*

> [!LOOT] Loot do Capítulo 15
> - **Observable** é um fluxo de zero a N valores no tempo; **Observer** recebe (`next`, `error`, `complete`); **Subscription** é a conexão (`unsubscribe()`).
> - Observables são **lazy**; os do `HttpClient` são **frios**: sem `subscribe` nada acontece, e cada `subscribe` repete a execução.
> - `pipe` encadeia operadores puros: `map`, `filter`, `debounceTime`, `distinctUntilChanged`, `switchMap`, `catchError`, `combineLatest`.
> - `switchMap` cancela o antigo; `concatMap` enfileira; `mergeMap` paraleliza; `exhaustMap` ignora o novo.
> - Em buscas, o `catchError` vai **dentro** do `switchMap`: o erro mata só a busca atual.
> - `Subject` empurra e escuta; `BehaviorSubject` guarda o valor atual. Exponha `asObservable()`.
> - Evite vazamentos: `async` pipe, `takeUntilDestroyed()` ou `takeUntil` + `ngOnDestroy`.
> - `toSignal` e `toObservable` ligam o RxJS aos signals: signals para estado, RxJS para fluxos.
>
> **Perguntas de revisão**
> 1. O que acontece se você chamar `this.http.get<Usuario[]>(url)` e nunca fizer `subscribe`? E se fizer duas vezes?
> 2. Por que o `catchError` de uma busca com `switchMap` deve ficar dentro dele, e não no fim do `pipe` externo?
> 3. Em que situação você escolheria `exhaustMap` em vez de `switchMap`?

## Gabarito

### Missão 15.1

```ts
// pescaria.ts
import { filter, from, map } from 'rxjs';

const numeros = [1, 2, 3, 4, 5, 6, 7, 8, 9, 10];

const resultado$ = from(numeros).pipe(
  filter(n => n % 2 === 0),
  map(n => n * 10)
);

const observer = {
  next: (n: number) => console.log(n),
  error: (e: unknown) => console.error(e),
  complete: () => console.log('fim'),
};

resultado$.subscribe(observer);   // 20 40 60 80 100, fim
// FRIO: cada subscribe refaz tudo do começo, por isso o resultado
// se repete. O array original não muda: operadores não alteram a fonte.
resultado$.subscribe(observer);   // 20 40 60 80 100, fim
```

`from(array)` é frio: cada inscrição percorre o array de novo. Os operadores criam um Observable novo e deixam o original intacto.

### Missão 15.2

```ts
// src/app/features/produtos/produto-busca.component.ts
import { AsyncPipe } from '@angular/common';
import { Component } from '@angular/core';
import { FormControl, ReactiveFormsModule } from '@angular/forms';
import {
  debounceTime, distinctUntilChanged, map, startWith,
} from 'rxjs';

interface Produto { id: number; nome: string; preco: number }

const PRODUTOS: Produto[] = [
  { id: 1, nome: 'Espada Longa', preco: 450 },
  { id: 2, nome: 'Escudo de Carvalho', preco: 180 },
  { id: 3, nome: 'Poção de Cura', preco: 45 },
  { id: 4, nome: 'Elmo de Ferro', preco: 150 },
  { id: 5, nome: 'Arco Curto', preco: 250 },
  { id: 6, nome: 'Capa de Viagem', preco: 90 },
  { id: 7, nome: 'Espada Curta', preco: 280 },
  { id: 8, nome: 'Bota de Couro', preco: 120 },
];

@Component({
  selector: 'app-produto-busca',
  imports: [AsyncPipe, ReactiveFormsModule],
  template: `
    <label for="busca">Buscar produto</label>
    <input id="busca" type="search" [formControl]="busca">
    <ul>
      @for (p of produtos$ | async; track p.id) {
        <li>{{ p.nome }}: R$ {{ p.preco }}</li>
      }
    </ul>
  `,
})
export class ProdutoBuscaComponent {
  busca = new FormControl('', { nonNullable: true });

  produtos$ = this.busca.valueChanges.pipe(
    startWith(''),
    debounceTime(300),
    distinctUntilChanged(),
    map(termo =>
      PRODUTOS.filter(p =>
        p.nome.toLowerCase().includes(termo.toLowerCase()))
    )
  );
}
```

O `async` pipe assina e cancela sozinho, e `valueChanges` junto com `startWith('')` entrega a lista completa na primeira renderização.

### Missão 15.3

```ts
// src/app/features/usuarios/usuario-falso.service.ts
import { Injectable } from '@angular/core';
import { Observable, map, tap, timer } from 'rxjs';
import { Usuario } from './usuario.model';

const TODOS: Usuario[] = [
  { id: 1, nome: 'Ana', email: 'ana@guilda.dev', ativo: true },
  { id: 2, nome: 'Bruno', email: 'bruno@guilda.dev', ativo: true },
  { id: 3, nome: 'Carla', email: 'carla@guilda.dev', ativo: false },
];

@Injectable({ providedIn: 'root' })
export class UsuarioFalsoService {
  buscar(termo: string): Observable<Usuario[]> {
    if (termo === 'erro') {
      // erro lançado dentro do map vira notificação de erro do Observable
      return timer(500).pipe(
        map(() => { throw new Error('falha simulada'); })
      );
    }
    return timer(800).pipe(
      map(() => TODOS.filter(u =>
        u.nome.toLowerCase().includes(termo.toLowerCase()))),
      tap(() => console.log('resposta para', termo))
    );
  }
}
```

```ts
// src/app/features/usuarios/usuario-busca.component.ts
import { Component, inject } from '@angular/core';
import { toSignal } from '@angular/core/rxjs-interop';
import { FormControl, ReactiveFormsModule } from '@angular/forms';
import {
  catchError, debounceTime, distinctUntilChanged, map, of, startWith,
  switchMap,
} from 'rxjs';
import { Usuario } from './usuario.model';
import { UsuarioFalsoService } from './usuario-falso.service';

interface EstadoBusca {
  carregando: boolean;
  itens: Usuario[];
  erro: string | null;
}

@Component({
  selector: 'app-usuario-busca',
  imports: [ReactiveFormsModule],
  template: `
    <input type="search" placeholder="Buscar usuário"
           [formControl]="busca">

    @if (estado().carregando) {
      <p role="status">Carregando...</p>
    } @else if (estado().erro) {
      <p role="alert">{{ estado().erro }}</p>
    } @else {
      <ul>
        @for (u of estado().itens; track u.id) {
          <li>{{ u.nome }}</li>
        }
      </ul>
    }
  `,
})
export class UsuarioBuscaComponent {
  private servico = inject(UsuarioFalsoService);
  busca = new FormControl('', { nonNullable: true });

  estado = toSignal(
    this.busca.valueChanges.pipe(
      startWith(''),
      debounceTime(300),
      distinctUntilChanged(),
      switchMap(termo =>
        this.servico.buscar(termo).pipe(
          map((itens): EstadoBusca =>
            ({ carregando: false, itens, erro: null })),
          // catchError DENTRO: o rio externo continua vivo
          catchError(() => of<EstadoBusca>({
            carregando: false,
            itens: [],
            erro: 'Não foi possível buscar. Tente novamente.',
          })),
          // enquanto a busca não responde, o estado é "carregando"
          startWith<EstadoBusca>({
            carregando: true, itens: [], erro: null,
          })
        )
      )
    ),
    { initialValue: { carregando: true, itens: [], erro: null } }
  );
}
```

O `startWith` **interno** emite o estado "carregando" a cada nova busca; o `map` e o `catchError` internos convertem sucesso e falha no mesmo formato. Como o erro é tratado dentro do `switchMap`, digitar `ana` depois de `erro` continua funcionando, e o `toSignal` nunca lança.
