---
numero: 12
titulo: Serviços e Injeção de Dependência
subtitulo: A guilda de artesãos
---

> [!CONTO] A guilda de artesãos
> Você, herói, entra na taverna precisando de uma espada. Você não vai forjá-la: caminha até a guilda dos artesãos, diz "preciso de uma espada" e o mestre-ferreiro entrega uma. Você não sabe (e não precisa saber) se ela foi forjada agora, tirada do estoque ou emprestada de outro aventureiro. Você só **pede o que precisa**; a guilda decide **como entregar**.
>
> E a guilda tem hierarquia: há a oficina do bairro e, acima dela, a oficina da cidade. Se o bairro não tem o que você pediu, o pedido sobe de oficina em oficina. Isso é a **injeção de dependência**, e o que a guilda entrega são os **serviços**.

## O que você vai conquistar

- Decidir o que fica no componente e o que vai para um serviço.
- Criar um serviço com `@Injectable` e consumi-lo por construtor (clássico) e por `inject()` (moderno).
- Entender a hierarquia de injetores e quando uma instância é compartilhada ou isolada.
- Trocar implementações sem mexer em quem as usa, com `useClass`, `useValue` e `InjectionToken`.
- Reconhecer o paralelo exato com a DI do .NET (`AddSingleton`, `AddScoped`, `AddTransient`).

## Por que serviços existem

No Capítulo 9, o componente guardava dados e lógica. Funciona para telas pequenas. Mas imagine que a lista de usuários, o contador do menu e a tela de edição precisam dos **mesmos** dados. Se cada componente tiver a própria cópia da lógica, você cria três bugs por vez.

A regra de mercado é simples: **o componente cuida da tela; o serviço cuida do resto.**

| Fica no componente | Vai para um serviço |
|---|---|
| Template, eventos de clique, estado visual (aba aberta, campo focado) | Regras de negócio e cálculos reutilizáveis |
| Montar o que o usuário vê | Acesso a dados e a APIs (Capítulo 16) |
| Chamar o serviço e reagir ao resultado | Estado compartilhado entre telas (Capítulo 17) |
| | Infraestrutura: log, notificação, autenticação |

Um **serviço** é só uma classe TypeScript comum, com uma responsabilidade bem definida. O que o torna especial é *como ele é entregue*: pela **injeção de dependência** (*dependency injection*, DI).

## Seu primeiro serviço

Vamos criar o **diário de bordo** da guilda: um serviço de registro (o que o mercado chama de *logger*), com um detalhe a mais: um `id` por instância, para você enxergar, no console, **quem é quem**:

```ts
// src/app/core/diario.service.ts
import { Injectable } from '@angular/core';

/** O diário de bordo da guilda: anota o que acontece, em ordem. */
@Injectable({
  providedIn: 'root', // uma instância para a aplicação inteira
})
export class DiarioService {
  private static proximoId = 1;
  readonly id = DiarioService.proximoId++; // só para provar quem é quem
  private paginas: string[] = [];

  anotar(texto: string): void {
    this.paginas.push(texto);
    console.log(`[DIÁRIO #${this.id}] ${texto}`);
  }

  total(): number {
    return this.paginas.length;
  }
}
```

- `@Injectable` marca a classe como participante do sistema de DI.
- `providedIn: 'root'` registra o serviço no **injetor raiz**: nasce uma única instância (um *singleton*), a primeira vez que alguém a pedir, e todos recebem essa mesma. Como ele só é criado se for usado, o serviço também não pesa no bundle quando ninguém o importa (*tree-shakable*).

> [!DICA] O decorator `@Service()` nas versões mais novas
> As versões mais recentes do Angular trazem um decorator `@Service()`, e o `ng generate service` dos CLIs atuais já o usa no lugar do `@Injectable({ providedIn: 'root' })`. A ideia é a mesma: a classe vira um serviço e fica disponível automaticamente para a aplicação inteira. Para o caso raro em que você quer registrar o serviço à mão (num `providers`), existe a variante `@Service({ autoProvided: false })`. Nada do que você aprende neste capítulo muda: `inject()`, escopos e `providers` funcionam igual. Em projetos existentes você continuará vendo `@Injectable` por muito tempo, então saiba ler os dois.

## Injeção de dependência: pedir em vez de criar

Sem DI, o componente escreveria `private diario = new DiarioService()`. Isso o **amarra** àquela classe concreta e cria uma instância nova a cada uso, sem compartilhar nada, e sem como trocá-la por uma versão de teste. Com DI, o componente declara *de que precisa*, e o Angular, que mantém um **injetor** (o mestre-ferreiro), entrega a instância pronta. Essa troca de "eu crio" por "eu peço" chama-se **inversão de controle**.

### Estilo clássico (o que tutoriais e projetos legados usam)

```ts
// src/app/taverna/taverna.component.ts
import { Component } from '@angular/core';
import { DiarioService } from '../core/diario.service';

@Component({
  selector: 'app-taverna',
  template: `<button (click)="pedirHidromel()">Pedir hidromel</button>`,
})
export class TavernaComponent {
  // O Angular lê o TIPO do parâmetro e entrega a instância desse tipo.
  constructor(private diario: DiarioService) {}

  pedirHidromel(): void {
    this.diario.anotar('Hidromel pedido no balcão da taverna!');
  }
}
```

O `private diario` no parâmetro é um atalho do TypeScript (*parameter property*): declara o campo e já o atribui. O **tipo** do parâmetro é o *token*, a etiqueta que o injetor usa para achar o serviço.

### Estilo moderno (o que o Angular recomenda hoje)

```ts
// src/app/sala/sala.component.ts
import { Component, inject } from '@angular/core';
import { DiarioService } from '../core/diario.service';

@Component({
  selector: 'app-sala',
  template: `<button (click)="entrar()">Entrar na sala</button>`,
})
export class SalaComponent {
  private diario = inject(DiarioService);

  entrar(): void {
    this.diario.anotar('Alguém entrou na Sala!');
  }
}
```

A função `inject()` faz o mesmo pedido, sem constructor. Por que ela virou o padrão?

- Menos cerimônia: não há constructor só para receber dependências.
- Funciona em **herança** (a subclasse não precisa repassar parâmetros ao `super`).
- Funciona **fora de classes**: guards, resolvers e interceptors funcionais (Capítulos 13 e 16) são funções, e só `inject()` serve a elas.
- O tipo vem do próprio token: `inject(DiarioService)` já devolve um `DiarioService`, sem anotação nenhuma.

Se você abrir os dois componentes e clicar nos botões, o console mostra `[DIÁRIO #1]` nos dois: **a mesma instância**, compartilhada.

> [!CUIDADO] inject() só funciona em contexto de injeção
> O `inject()` precisa ser chamado quando o Angular está *construindo* algo: no constructor, num inicializador de campo (como acima) ou numa função de fábrica. Chamá-lo dentro de um método comum, como no clique de um botão, lança o erro `NG0203`. A solução: capture o serviço **no campo** e use o campo depois. Para casos avançados, existe `runInInjectionContext`.

## Um serviço com estado compartilhado

O singleton serve para guardar estado que várias telas enxergam. Eis o `UsuarioService`, ainda em memória (no Capítulo 16 ele passa a falar com a API):

```ts
// src/app/features/usuarios/usuario.service.ts
import { Injectable } from '@angular/core';
import { Usuario } from './usuario.model';

@Injectable({ providedIn: 'root' })
export class UsuarioService {
  private usuarios: Usuario[] = [
    { id: 1, nome: 'Ana', email: 'ana@guilda.dev', ativo: true },
    { id: 2, nome: 'Bruno', email: 'bruno@guilda.dev', ativo: true },
  ];
  private proximoId = 3;

  listar(): Usuario[] { return [...this.usuarios]; }

  obter(id: number): Usuario | undefined {
    return this.usuarios.find((u) => u.id === id);
  }

  adicionar(nome: string, email: string): Usuario {
    const novo: Usuario = { id: this.proximoId++, nome, email, ativo: true };
    this.usuarios.push(novo);
    return novo;
  }

  remover(id: number): void {
    this.usuarios = this.usuarios.filter((u) => u.id !== id);
  }

  total(): number { return this.usuarios.length; }
}
```

Dois componentes, em pontos diferentes da tela, usam a **mesma** instância:

```ts
// src/app/features/usuarios/usuario-lista.component.ts
import { Component, inject } from '@angular/core';
import { UsuarioService } from './usuario.service';

@Component({
  selector: 'app-usuario-lista',
  template: `
    <input #nome placeholder="Nome">
    <button (click)="adicionar(nome.value); nome.value = ''">Adicionar</button>
    <ul>
      @for (u of servico.listar(); track u.id) {
        <li>{{ u.nome }} <button (click)="servico.remover(u.id)">x</button></li>
      }
    </ul>
  `,
})
export class UsuarioListaComponent {
  protected servico = inject(UsuarioService);

  adicionar(nome: string): void {
    if (nome.trim()) {
      this.servico.adicionar(nome, `${nome.toLowerCase()}@guilda.dev`);
    }
  }
}
```

```ts
// src/app/features/usuarios/usuario-resumo.component.ts
import { Component, inject } from '@angular/core';
import { UsuarioService } from './usuario.service';

@Component({
  selector: 'app-usuario-resumo',
  template: `<p>A Guilda tem {{ servico.total() }} membros.</p>`,
})
export class UsuarioResumoComponent {
  protected servico = inject(UsuarioService);
}
```

Adicione um nome na lista e o resumo atualiza, sem os dois componentes se conhecerem. Eles só conhecem o **serviço**. (Aviso: aqui o Angular só percebe a mudança porque relê o serviço a cada rodada de detecção. O Capítulo 17 mostra como transformar esse estado em signals ou `BehaviorSubject`, para o aviso ser explícito e eficiente. E repare que o template chama `servico.listar()` a cada rodada: aceitável numa demonstração, mas é outra razão para o estado reativo.)

### Serviços que dependem de outros serviços

Um serviço também pode pedir ajuda à guilda. O `UsuarioService`, por exemplo, pode registrar o que acontece usando o `DiarioService`:

```ts
// src/app/features/usuarios/usuario.service.ts (trecho)
@Injectable({ providedIn: 'root' })
export class UsuarioService {
  private diario = inject(DiarioService); // o injetor monta a corrente toda
  // ... (campos e métodos anteriores)

  adicionar(nome: string, email: string): Usuario {
    const novo: Usuario = { id: this.proximoId++, nome, email, ativo: true };
    this.usuarios.push(novo);
    this.diario.anotar(`Usuário ${novo.nome} criado`);
    return novo;
  }
}
```

Ao receber um pedido de `UsuarioService`, o injetor percebe que ele precisa de `DiarioService`, cria (ou reaproveita) este e só então entrega o primeiro. Você nunca monta essa corrente à mão. O limite é a **dependência circular**: se o serviço A pede o B, e o B pede o A, o injetor desiste com o erro `NG0200`. A saída é redesenhar, extraindo a parte comum para um terceiro serviço.

## A hierarquia de injetores

A guilda tem oficinas de vários tamanhos, e o Angular também: o pedido sobe uma **hierarquia de injetores**.

| Onde o serviço é registrado | Quantas instâncias | Quando usar |
|---|---|---|
| `providedIn: 'root'` | Uma para a aplicação toda | O padrão: 90% dos serviços |
| `providers` em `app.config.ts` | Idem (registro explícito) | Trocar implementações, valores de configuração |
| `providers` numa **rota** (Capítulo 13) | Uma para aquele ramo de rotas | Serviço de uma área específica |
| `providers` num **componente** | Uma **nova por instância do componente** (e visível para seus filhos) | Estado que não pode vazar entre telas |

Ao receber um pedido, o Angular procura o serviço primeiro nos injetores dos **componentes** (do que pediu, subindo pelos pais) e depois nos injetores de **ambiente** (rota, raiz). Se ninguém o tem, o resultado é o temido `NullInjectorError: No provider for DiarioService`.

Veja o efeito de declarar `providers` num componente:

```ts
// src/app/sala/sala-secreta.component.ts
import { Component, inject } from '@angular/core';
import { DiarioService } from '../core/diario.service';

@Component({
  selector: 'app-sala-secreta',
  providers: [DiarioService], // instância PRÓPRIA desta sala
  template: `<button (click)="sussurrar()">Sussurrar</button>`,
})
export class SalaSecretaComponent {
  private diario = inject(DiarioService);

  sussurrar(): void {
    this.diario.anotar('Segredo da guilda!');
  }
}
```

Ao clicar nos três botões (Taverna, Sala e Sala Secreta), o console mostra:

```text
[DIÁRIO #1] Hidromel pedido no balcão da taverna!
[DIÁRIO #1] Alguém entrou na Sala!
[DIÁRIO #2] Segredo da guilda!
```

A sala secreta tem **a sua própria** instância (`#2`), com histórico próprio. Ela nasce com o componente e é destruída com ele. Se o serviço implementar `ngOnDestroy` (Capítulo 10), o Angular o chama nessa hora.

Dois recursos para pedidos mais exigentes. Com `inject(Servico, { optional: true })`, o pedido devolve `null` em vez de lançar erro quando não há provedor. E `{ skipSelf: true }` ignora o injetor do próprio componente e começa a busca no pai. (Nos projetos clássicos, os equivalentes são os decorators `@Optional()` e `@SkipSelf()` no parâmetro do constructor.)

> [!DICA] Comece sempre pelo root
> Aprendiz, use `providedIn: 'root'` por padrão. Só declare `providers` num componente quando quiser **estado isolado por tela**, como o rascunho de um formulário em andamento. Instâncias por componente são uma ferramenta, não um hábito: cada uma é uma instância a mais para manter.

## Trocando a implementação: useClass, useValue e InjectionToken

A beleza da DI é o componente pedir "um Notificador" sem saber qual. Para isso, o token precisa existir em tempo de execução, e aí mora uma armadilha do TypeScript: **interfaces não existem em JavaScript**, então `interface Notificador` não serve de token. A solução idiomática é uma **classe abstrata**:

```ts
// src/app/core/notificador.ts (três classes juntas só para caber aqui)
import { Injectable } from '@angular/core';

export abstract class Notificador {
  abstract avisar(mensagem: string): void;
}

@Injectable()
export class NotificadorConsole extends Notificador {
  avisar(mensagem: string): void { console.log(`[aviso] ${mensagem}`); }
}

@Injectable()
export class NotificadorSilencioso extends Notificador {
  avisar(): void { /* não faz nada: útil em testes */ }
}
```

Quem usa só conhece a classe abstrata; quem configura decide a implementação, **numa linha**:

```ts
// src/app/app.config.ts (trecho)
import { ApplicationConfig } from '@angular/core';
import { Notificador, NotificadorConsole } from './core/notificador';

export const appConfig: ApplicationConfig = {
  providers: [
    // "Quando alguém pedir Notificador, entregue NotificadorConsole."
    { provide: Notificador, useClass: NotificadorConsole },
    // ... demais providers do projeto
  ],
};
```

Para trocar por `NotificadorSilencioso`, você muda **só o `useClass`**. Nenhum componente é tocado. Esse é o princípio da **inversão de dependência** (o "D" do SOLID, Capítulo 25). E é também o que torna o código **testável**: num teste, você registra uma versão falsa da dependência e verifica o componente isolado (o Capítulo 26 mostra o `TestBed`, que faz exatamente isto):

```ts
TestBed.configureTestingModule({
  providers: [{ provide: Notificador, useClass: NotificadorSilencioso }],
});
```

Existem quatro formas de ensinar o injetor a entregar algo:

| Forma | O que faz | Exemplo |
|---|---|---|
| `useClass` | Instancia outra classe no lugar | `{ provide: Notificador, useClass: NotificadorConsole }` |
| `useValue` | Entrega um valor já pronto | `{ provide: API_URL, useValue: 'https://...' }` |
| `useFactory` | Executa uma função para criar | `{ provide: X, useFactory: () => new X(inject(Y)) }` |
| `useExisting` | Cria um apelido para outro provedor | `{ provide: A, useExisting: B }` |

E quando o que se injeta **não é uma classe**, como uma URL ou um objeto de configuração? Use um `InjectionToken`:

```ts
// src/app/core/tokens.ts
import { InjectionToken } from '@angular/core';
import { environment } from '../../environments/environment';

export const API_URL = new InjectionToken<string>('API_URL', {
  providedIn: 'root',
  factory: () => environment.apiUrl, // valor padrão
});
```

```ts
// uso em qualquer serviço ou componente
private apiUrl = inject(API_URL); // string, com tipo
```

Se `app.config.ts` declarar `{ provide: API_URL, useValue: '...' }`, esse valor vence o padrão; é assim que um teste aponta para uma API falsa sem alterar o serviço. (No Capítulo 16, você pode ler `environment.apiUrl` direto. O token é o passo seguinte quando a configuração precisa ser trocada.)

## Quando criar um serviço (e quando não)

Crie um serviço quando houver:

- lógica ou dados usados por **dois ou mais** componentes;
- acesso a API, a armazenamento ou a qualquer coisa externa;
- estado que precisa sobreviver à troca de tela;
- uma peça que você quer **testar isolada** (Capítulo 26).

Evite criar um serviço quando:

- a lógica pertence a um único componente (deixe lá);
- é uma função pura, sem estado e sem dependências (uma `export function` num arquivo utilitário basta);
- você está montando um `UtilsService` com 40 métodos sem relação (o "serviço Deus").

Um serviço `providedIn: 'root'` só nasce quando alguém o pede pela primeira vez, então criar serviços a mais não custa memória nem tempo de inicialização. O custo é de manutenção, e por isso cada serviço precisa de um propósito claro. Nome e local: `usuario.service.ts`, classe `UsuarioService`, junto da feature que o usa. O CLI gera o esqueleto com `ng generate service features/usuarios/usuario`; o nome exato do arquivo e da classe gerados pode variar conforme a versão (Capítulo 8).

> [!DICA] O teste do "e se eu trocar?"
> Antes de injetar uma classe concreta, pergunte: *vou querer trocar isto em algum momento (teste, ambiente, fornecedor)?* Se sim, injete uma abstração (classe abstrata ou token). Se não (um `DiarioService` simples), injete a classe mesmo, e fique em paz.

> [!ROSETA] Pedra de Roseta: a DI do .NET
> Este é o ponto onde os dois mundos mais se parecem. O ASP.NET Core tem DI embutida, e a lógica é a mesma: você **registra** o que existe e **pede** pelo construtor. Em C#, o registro fica no `Program.cs` (e voltamos nele no Capítulo 19):
>
> | Mundo TS/Angular | Mundo C#/.NET |
> |---|---|
> | `@Injectable({ providedIn: 'root' })` | `AddSingleton<T>()` (uma instância na aplicação) |
> | `providers: [X]` num componente | `AddScoped<T>()`, com o componente no papel da requisição (aproximado) |
> | Instância nova a cada pedido (`useFactory`) | `AddTransient<T>()` |
> | `{ provide: A, useClass: B }` | `AddScoped<A, B>()` |
> | `{ provide: T, useValue: v }` | `AddSingleton<T>(v)` |
> | `{ provide: T, useFactory: ... }` | `AddSingleton<T>(sp => ...)` |
> | `InjectionToken<string>` | `IOptions<T>` ou *keyed services* (`AddKeyedSingleton`, .NET 8+) |
> | `inject(X)` / parâmetro do constructor | Parâmetro do construtor (padrão) ou `GetRequiredService<T>()` |
> | `NullInjectorError` | `InvalidOperationException: Unable to resolve service...` |
>
> ```csharp
> // Program.cs
> builder.Services.AddSingleton<INotificador, NotificadorConsole>();
> builder.Services.AddScoped<IUsuarioService, UsuarioService>();
> builder.Services.AddTransient<GeradorDeProtocolo>();
>
> // UsuariosController.cs: injeção por construtor (construtor primário)
> public class UsuariosController(IUsuarioService service) : ControllerBase
> {
>     [HttpGet]
>     public ActionResult<IReadOnlyList<UsuarioDto>> Listar() =>
>         Ok(service.Listar());
> }
> ```
>
> **Onde o paralelo acaba:**
> - O injetor do Angular é uma **árvore** (componente, rota, raiz). O contêiner do .NET é **plano**, e o que muda de um serviço para outro é o *tempo de vida* (Singleton, Scoped, Transient).
> - No Angular, `providedIn: 'root'` registra o serviço sozinho. No .NET, nada existe até você registrar no `Program.cs`.
> - Em C#, a interface (`INotificador`) existe em tempo de execução e serve de chave. No TypeScript, ela some na compilação, e você precisa de classe abstrata ou token.
> - O .NET avisa (em desenvolvimento) quando um Singleton depende de um Scoped, a famosa *captive dependency*. O Angular não tem esse conceito.

## Missões práticas

> [!MISSAO] Missão 12.1 — O ferreiro-chefe
> Crie o `DiarioService` (`providedIn: 'root'`, com `id` por instância e um método `anotar`). Injete-o em **dois** componentes: `TavernaComponent` (por constructor) e `SalaComponent` (por `inject()`), cada um com um botão que registra uma mensagem.
>
> **Quando terminar:** (1) clicar nos dois botões imprime duas mensagens com o **mesmo** `#id`; (2) um dos componentes usa constructor e o outro usa `inject()`; (3) o serviço não é instanciado com `new` em lugar nenhum. *Gabarito no Apêndice D.*

> [!MISSAO] Missão 12.2 — A sala secreta
> Acrescente o `SalaSecretaComponent`, com `providers: [DiarioService]`. Depois crie o token `API_URL` (`InjectionToken<string>`) com valor padrão via `factory` e leia-o num componente com `inject()`. Por fim, sobrescreva o valor em `app.config.ts` com `useValue`.
>
> **Quando terminar:** (1) o console mostra `#1` para Taverna e Sala, e `#2` para a Sala Secreta; (2) o componente imprime a URL padrão; (3) depois de adicionar o `useValue` ao `app.config.ts`, imprime a nova URL **sem alterar o componente**; (4) você sabe explicar por que a sala secreta tem outro `#id`. *Gabarito no Apêndice D.*

> [!MISSAO] Missão 12.3 — A guilda completa (desafio do chefe)
> Monte o seguinte:
>
> - `UsuarioService` em memória (`listar`, `obter`, `adicionar`, `remover`, `total`);
> - `UsuarioListaComponent` (lista, adiciona e remove) e `UsuarioResumoComponent` (mostra o total), em pontos diferentes da tela;
> - a classe abstrata `Notificador` com as implementações `NotificadorConsole` e `NotificadorSilencioso`, escolhida em `app.config.ts`;
> - o `UsuarioListaComponent` avisa pelo `Notificador` sempre que adiciona ou remove alguém.
>
> **Quando terminar:** (1) adicionar ou remover na lista atualiza o total no resumo; (2) cada ação gera um `[aviso]` no console; (3) trocar **uma única linha** do `app.config.ts` (`useClass: NotificadorSilencioso`) faz os avisos sumirem, sem tocar em nenhum componente; (4) nenhum componente importa `NotificadorConsole`, só `Notificador`. *Gabarito no Apêndice D.*

> [!LOOT] Loot do Capítulo 12
> - Componente cuida da tela; **serviço** cuida do resto (dados, regras, infraestrutura). Serviço é uma classe comum com `@Injectable`.
> - `providedIn: 'root'` cria um singleton compartilhado por toda a aplicação, criado só se for usado.
> - A DI **entrega** o que você **pede**: por constructor (clássico) ou por `inject()` (moderno, que também serve a funções, herança e guards).
> - `inject()` só funciona em contexto de injeção (constructor, campos, fábricas); em um método, lança `NG0203`.
> - O injetor é uma hierarquia: `providers` num componente cria uma instância nova por componente; sem provedor, `NullInjectorError`.
> - `useClass`, `useValue`, `useFactory` e `useExisting` mudam o que é entregue; interfaces TS não são tokens, então use classe abstrata ou `InjectionToken`.
> - No .NET: `AddSingleton`, `AddScoped`, `AddTransient` e injeção por construtor. A ideia é a mesma, e o capítulo 19 volta a ela.
>
> **Perguntas de revisão**
> 1. Por que `new DiarioService()` dentro de um componente é um problema, mesmo funcionando?
> 2. Por que uma interface TypeScript não pode ser usada como token de injeção, e quais são as duas alternativas?
> 3. O que muda entre registrar um serviço com `providedIn: 'root'` e com `providers` no componente?

## Gabarito

### Missão 12.1

```ts
// src/app/core/diario.service.ts
import { Injectable } from '@angular/core';

// Um único diário para a aplicação toda (singleton no injetor raiz).
@Injectable({ providedIn: 'root' })
export class DiarioService {
  private static proximoId = 1;
  readonly id = DiarioService.proximoId++;

  anotar(texto: string): void {
    console.log(`[DIÁRIO #${this.id}] ${texto}`);
  }
}
```

```ts
// src/app/taverna/taverna.component.ts  (constructor)
import { Component } from '@angular/core';
import { DiarioService } from '../core/diario.service';

@Component({
  selector: 'app-taverna',
  template: `<button (click)="pedir()">Taverna</button>`,
})
export class TavernaComponent {
  constructor(private diario: DiarioService) {}

  pedir(): void { this.diario.anotar('Hidromel pedido no balcão!'); }
}
```

```ts
// src/app/sala/sala.component.ts  (inject)
import { Component, inject } from '@angular/core';
import { DiarioService } from '../core/diario.service';

@Component({
  selector: 'app-sala',
  template: `<button (click)="entrar()">Sala</button>`,
})
export class SalaComponent {
  private diario = inject(DiarioService);

  entrar(): void { this.diario.anotar('Alguém entrou na Sala!'); }
}
```

Os dois componentes recebem a mesma instância do injetor raiz, por isso as mensagens saem com o mesmo `#id`. O método de injeção (constructor ou `inject()`) não muda o resultado.

### Missão 12.2

```ts
// src/app/sala/sala-secreta.component.ts
import { Component, inject } from '@angular/core';
import { API_URL } from '../core/tokens';
import { DiarioService } from '../core/diario.service';

@Component({
  selector: 'app-sala-secreta',
  providers: [DiarioService], // instância própria: terá outro #id
  template: `<button (click)="sussurrar()">Sussurrar</button>`,
})
export class SalaSecretaComponent {
  private diario = inject(DiarioService);
  private apiUrl = inject(API_URL);

  sussurrar(): void {
    this.diario.anotar(`Segredo! A API fica em ${this.apiUrl}`);
  }
}
```

```ts
// src/app/core/tokens.ts
import { InjectionToken } from '@angular/core';
import { environment } from '../../environments/environment';

export const API_URL = new InjectionToken<string>('API_URL', {
  providedIn: 'root',
  factory: () => environment.apiUrl,
});
```

```ts
// src/app/app.config.ts (trecho): sobrescreve o valor padrão do token
import { ApplicationConfig } from '@angular/core';
import { API_URL } from './core/tokens';

export const appConfig: ApplicationConfig = {
  providers: [
    { provide: API_URL, useValue: 'https://localhost:5001/api/v2' },
  ],
};
```

A sala secreta declara `providers: [DiarioService]`, então o injetor **do componente** responde antes do raiz: nasce a instância `#2`. O token tem valor padrão (`factory`), e o `useValue` em `app.config.ts` o substitui sem que o componente saiba.

### Missão 12.3

```ts
// src/app/core/notificador.ts
import { Injectable } from '@angular/core';

export abstract class Notificador {
  abstract avisar(mensagem: string): void;
}

@Injectable()
export class NotificadorConsole extends Notificador {
  avisar(mensagem: string): void { console.log(`[aviso] ${mensagem}`); }
}

@Injectable()
export class NotificadorSilencioso extends Notificador {
  avisar(): void { /* nada */ }
}
```

```ts
// src/app/app.config.ts
import { ApplicationConfig } from '@angular/core';
import { Notificador, NotificadorConsole } from './core/notificador';

export const appConfig: ApplicationConfig = {
  providers: [
    // Troque por NotificadorSilencioso para calar os avisos.
    { provide: Notificador, useClass: NotificadorConsole },
  ],
};
```

```ts
// src/app/features/usuarios/usuario-lista.component.ts
import { Component, inject } from '@angular/core';
import { Notificador } from '../../core/notificador';
import { UsuarioService } from './usuario.service';

@Component({
  selector: 'app-usuario-lista',
  template: `
    <input #nome placeholder="Nome">
    <button (click)="adicionar(nome.value); nome.value = ''">Adicionar</button>
    <ul>
      @for (u of servico.listar(); track u.id) {
        <li>{{ u.nome }} <button (click)="remover(u.id)">x</button></li>
      }
    </ul>
  `,
})
export class UsuarioListaComponent {
  protected servico = inject(UsuarioService);
  private notificador = inject(Notificador); // só a abstração

  adicionar(nome: string): void {
    if (!nome.trim()) { return; }
    const email = `${nome.toLowerCase()}@guilda.dev`;
    const novo = this.servico.adicionar(nome, email);
    this.notificador.avisar(`${novo.nome} entrou na Guilda.`);
  }

  remover(id: number): void {
    const u = this.servico.obter(id);
    this.servico.remover(id);
    if (u) { this.notificador.avisar(`${u.nome} saiu da Guilda.`); }
  }
}
```

O `UsuarioService` e o `UsuarioResumoComponent` são os mesmos do capítulo. O resumo mostra `servico.total()`, que reflete as mudanças feitas pela lista porque os dois falam com a **mesma instância**. A lista só importa `Notificador`; a escolha da implementação mora no `app.config.ts`.
