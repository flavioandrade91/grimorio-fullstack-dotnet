---
numero: 25
titulo: Padrões de Projeto do Full Stack
subtitulo: As plantas dos mestres construtores
---

> [!CONTO] O livro de plantas do Mestre Construtor
> Gerações de mestres construtores toparam com os mesmos problemas: uma porta que precisa abrir para muitas chaves, um corredor que liga salas que não se conhecem. Em vez de reinventar a solução a cada castelo, eles anotaram **plantas com nome**. Hoje, dizer "aqui vai uma ponte levadiça" substitui quatro parágrafos de explicação.
>
> Os **padrões de projeto** são esse vocabulário. Mas cuidado: planta de castelo não serve para casinha de cachorro. O talento do construtor está em saber *quando* abrir o livro, e este capítulo ensina as duas coisas.

## O que você vai conquistar

- Reconhecer e nomear os padrões que já aparecem no Angular e no .NET.
- Aplicar Repository, Unit of Work, Facade, Adapter, Strategy e Observer na Guilda.
- Entender Mediator e CQRS, e quando **não** usá-los.
- Separar componentes *smart* e *dumb*.
- Explicar SOLID e a Inversão de Dependência com exemplos nos dois lados da ponte.

## Padrões são vocabulário, não regra

Um **padrão de projeto** (*design pattern*) é uma solução nomeada para um problema recorrente, junto com os seus custos. O catálogo clássico vem do livro *Design Patterns* (1994), do grupo conhecido como *Gang of Four*, que reuniu 23 padrões em três famílias: de criação, estruturais e de comportamento. Você já usa vários sem saber: o `providedIn: 'root'` é um *Singleton*, o RxJS é *Observer*, e a injeção de dependências é a ferramenta da Inversão de Dependência.

Este é o mapa do capítulo, com o lugar de cada padrão na Guilda:

| Padrão | Problema que resolve | Na Guilda |
|---|---|---|
| Repository | Esconder o acesso a dados | `IUsuarioRepository` |
| Unit of Work | Gravar várias mudanças juntas | `GuildaDbContext` |
| Facade | Simplificar um subsistema | `UsuariosFacade` |
| Adapter | Traduzir formatos incompatíveis | `UsuarioRhAdapter`, `paraView` |
| Strategy | Trocar o algoritmo sem `if` | `ICanalDeAviso`, comparadores |
| Observer | Avisar interessados | RxJS, SignalR |
| Mediator e CQRS | Separar quem pede de quem faz | Handlers de comando |
| Smart e Dumb | Separar lógica de apresentação | Página e card de usuário |

> [!CUIDADO] Padrão sem problema é enfeite
> O erro clássico de quem acaba de aprender padrões é aplicá-los todos, no primeiro dia, num CRUD de três telas. Cada padrão acrescenta uma camada de indireção, e indireção custa leitura. A regra do mercado (*YAGNI*, "você não vai precisar disso") é esperar a dor aparecer: duas ou três repetições, um teste impossível de escrever, uma troca de fornecedor. Só então você abre o livro de plantas.

Os padrões deste capítulo com código C# **evoluem** a solução do Capítulo 21 sem quebrar nada do que já existe:

| Camada | Novo neste capítulo |
|---|---|
| `Application` | `ICanalDeAviso`, `AvisoService`, `IUsuarioLegado`, `ICommandHandler`, `CriarUsuarioHandler` e o exemplo `CriarComBoasVindasAsync` |
| `Infrastructure` | `EmailCanal`, `SmsCanal`, `UsuarioRhAdapter` e o registro deles no `AddInfrastructure` |
| `Api` | `UsuariosCqrsController` e o registro do handler no `Program.cs` |

Não há migration, e os testes do Capítulo 21 continuam passando.

## Repository e Unit of Work

O **Repository** é uma abstração que faz a persistência parecer uma coleção em memória. Os services pedem "o usuário com este e-mail" sem saber se por trás há EF Core, SQL puro ou uma API. Você já construiu um no Capítulo 21: a interface mora na camada `Application` e a implementação, em `Infrastructure`. Nada de novo no código: o padrão ganha nome. Desde então a interface cresceu duas vezes (o `ObterPorEmailAsync` do Capítulo 23 e a `ConsultaUsuarios` do Capítulo 24), e a versão final é esta:

```csharp
// src/Guilda.Application/Interfaces/IUsuarioRepository.cs
using Guilda.Application.Dtos;
using Guilda.Domain.Entities;

namespace Guilda.Application.Interfaces;

// O contrato mora na Application; a implementação, na Infrastructure.
public interface IUsuarioRepository
{
    // Cap. 24: os três parâmetros soltos viram a ConsultaUsuarios.
    Task<(IReadOnlyList<Usuario> Itens, int Total)> ListarAsync(
        ConsultaUsuarios consulta, CancellationToken ct);

    Task<Usuario?> ObterPorIdAsync(int id, CancellationToken ct);

    // Cap. 23: o login procura o usuário pelo e-mail.
    Task<Usuario?> ObterPorEmailAsync(string email, CancellationToken ct);

    Task<bool> EmailEmUsoAsync(
        string email, int? ignorarId, CancellationToken ct);

    Task<bool> TemTarefasPendentesAsync(int usuarioId, CancellationToken ct);

    Task AdicionarAsync(Usuario usuario, CancellationToken ct);

    Task SalvarAsync(CancellationToken ct);

    Task RemoverAsync(Usuario usuario, CancellationToken ct);
}
```

Os ganhos são reais: o service não conhece o EF, a consulta complicada fica num lugar só (o `ListarAsync` do Capítulo 24) e, nos testes (Capítulo 26), você troca o repositório por um falso, como o `RepositorioFalso` do Capítulo 21. Mas há uma polêmica famosa. O `DbSet<T>` do EF Core **já é** um repositório, e o `DbContext` **já é** uma **Unit of Work**. Um `IRepository<T>` genérico (`ObterPorId`, `Adicionar`, `Remover` para qualquer entidade) apenas embrulha o que o EF oferece, e esconde justamente o que o EF tem de poderoso (`Include`, projeções). Prefira repositórios **específicos**, com métodos que revelam intenção (`ObterPorEmailAsync`), em vez de um CRUD genérico.

A **Unit of Work** ("unidade de trabalho") agrupa várias mudanças numa única transação: tudo é gravado ou nada é. O `DbContext` rastreia as alterações, e o `SaveChangesAsync` as grava de uma vez. No Capítulo 21, o `AdicionarAsync` e o `RemoverAsync` já terminam em `SaveChangesAsync`, e o `SalvarAsync` grava as alterações de entidades rastreadas (é o que o `AtualizarAsync` do serviço usa). Como o `Usuario` carrega a sua lista de `Tarefas`, um único `AdicionarAsync` grava o usuário **e** as tarefas num só commit:

```csharp
// src/Guilda.Application/Services/UsuarioService.cs  (trecho)
public async Task<UsuarioDto> CriarComBoasVindasAsync(
    CriarUsuarioDto dto, CancellationToken ct = default)
{
    var usuario = Usuario.Criar(
        dto.Nome, dto.Email, _relogio.GetUtcNow().UtcDateTime);
    usuario.Tarefas.Add(new Tarefa { Titulo = "Conhecer a Guilda" });

    await GarantirEmailLivreAsync(usuario.Email, ignorarId: null, ct);
    // Usuario + Tarefa: UM SaveChanges, UM commit.
    await _repositorio.AdicionarAsync(usuario, ct);

    return usuario.ParaDto();
}
```

(É um método de exemplo, acrescentado à classe `UsuarioService`; para chamá-lo de um controller, declare-o também no `IUsuarioService`.) Se você precisa de **vários** `SaveChanges` atômicos, abra uma transação explícita na Infrastructure: `await using var tx = await db.Database.BeginTransactionAsync(ct)`, e termine com `await tx.CommitAsync(ct)`. Algumas arquiteturas criam uma interface `IUnitOfWork` com um `SalvarAsync()` próprio, para o service não depender do repositório só para gravar. Vale quando vários repositórios participam da mesma transação; senão, é uma indireção a mais.

No Angular, o `UsuarioService` do Capítulo 16 já faz o papel de repository do front: esconde URLs e HTTP dos componentes.

## Facade e Adapter

### Facade: a recepção da guilda

Uma **Facade** (fachada) é uma interface simples na frente de um subsistema complicado, como a recepção da guilda, que resolve tudo por você sem que você visite cada setor. No back-end, o `UsuarioService` já é uma fachada do controller: orquestra repositório e regras de negócio. No front, um componente de cadastro precisaria falar com o serviço HTTP, atualizar uma lista, mostrar um aviso e navegar. A fachada reúne os quatro:

```ts
// src/app/features/usuarios/usuarios.facade.ts
import { Injectable, inject, signal } from '@angular/core';
import { Router } from '@angular/router';
import { NotificacaoService } from '../../core/notificacao.service';
import { CriarUsuario, Usuario } from './usuario.model';
import { UsuarioService } from './usuario.service';

@Injectable({ providedIn: 'root' })
export class UsuariosFacade {
  private api = inject(UsuarioService);
  private avisos = inject(NotificacaoService);
  private router = inject(Router);

  private readonly _lista = signal<Usuario[]>([]);
  readonly lista = this._lista.asReadonly();

  carregar(): void {
    this.api
      .listar(1, 50)
      .subscribe((r) => this._lista.set(r.itens));
  }

  criar(dto: CriarUsuario): void {
    this.api.criar(dto).subscribe({
      next: (u) => {
        this._lista.update((l) => [...l, u]);
        this.avisos.avisar(`${u.nome} entrou na Guilda!`);
        void this.router.navigate(['/usuarios']);
      },
      error: () => this.avisos.avisar('Não foi possível cadastrar.'),
    });
  }

  excluir(id: number): void {
    this.api.excluir(id).subscribe(() => {
      this._lista.update((l) => l.filter((u) => u.id !== id));
      this.avisos.avisar('Usuário removido.');
    });
  }
}
```

O componente agora conhece **um** objeto, não quatro. O risco é a fachada virar um "deus": se ela cresce demais, divida por *feature*.

### Adapter: a tomada de viagem

Um **Adapter** traduz uma interface incompatível para a que o seu código espera, como o adaptador de tomada que você leva para outro país. Dois usos típicos na ponte. O primeiro: um sistema legado (aqui, fictício) de RH que responde num formato que você não controla e **não** quer espalhar pelo seu código:

```csharp
// src/Guilda.Application/Interfaces/IUsuarioLegado.cs
using Guilda.Application.Dtos;

namespace Guilda.Application.Interfaces;

// O que a Guilda ESPERA de um sistema legado de RH.
public interface IUsuarioLegado
{
    Task<UsuarioDto?> BuscarAsync(int id, CancellationToken ct);
}
```

O adaptador, que conhece o formato do legado, mora na `Infrastructure`, como todo código que fala com o mundo externo:

```csharp
// src/Guilda.Infrastructure/Legado/UsuarioRhAdapter.cs
using System.Net;
using System.Net.Http.Json;
using System.Text.Json.Serialization;
using Guilda.Application.Dtos;
using Guilda.Application.Interfaces;

namespace Guilda.Infrastructure.Legado;

// O formato do legado: não é nosso, não podemos mudar.
public record UsuarioRh(
    [property: JsonPropertyName("cod_usr")] int Codigo,
    [property: JsonPropertyName("nm_usr")] string Nome,
    [property: JsonPropertyName("email_usr")] string Email,
    [property: JsonPropertyName("st_ativo")] string Situacao); // "S" ou "N"

public class UsuarioRhAdapter(HttpClient http) : IUsuarioLegado
{
    public async Task<UsuarioDto?> BuscarAsync(int id, CancellationToken ct)
    {
        using var resposta = await http.GetAsync($"usuarios/{id}", ct);
        if (resposta.StatusCode == HttpStatusCode.NotFound) return null;
        resposta.EnsureSuccessStatusCode();

        var rh = await resposta.Content.ReadFromJsonAsync<UsuarioRh>(ct);
        return rh is null
            ? null
            : new UsuarioDto(rh.Codigo, rh.Nome, rh.Email,
                             rh.Situacao == "S");
    }
}
```

O resto da aplicação só conhece `IUsuarioLegado` e `UsuarioDto`. Se o RH mudar o formato, só o adaptador muda. Este é o destino do envelope do Capítulo 22: APIs que você não controla ficam isoladas atrás de um adaptador. O registro usa um *typed client*, dentro do `AddInfrastructure` do Capítulo 21. O `AddHttpClient` vem do pacote `Microsoft.Extensions.Http`, que você instala com o *major* fixado, como nos capítulos anteriores:

```bash
dotnet add src/Guilda.Infrastructure package \
  Microsoft.Extensions.Http --version "10.*"
```

```csharp
// src/Guilda.Infrastructure/DependencyInjection.cs  (trecho)
services.AddHttpClient<IUsuarioLegado, UsuarioRhAdapter>(c =>
    c.BaseAddress = new Uri("https://rh.exemplo.com/api/"));
```

O segundo uso é no front: a API entrega o que o **servidor** sabe, e a tela quer o que o **template** precisa. Um adaptador pequeno traduz de um para o outro, e mantém a lógica de apresentação fora do template:

```ts
// src/app/features/usuarios/usuario.adapter.ts
import { Usuario } from './usuario.model';

// O que a TELA precisa (não necessariamente o que a API manda).
export interface UsuarioView {
  id: number;
  nome: string;
  email: string;
  iniciais: string;
  situacao: 'Ativo' | 'Inativo';
}

export function paraView(u: Usuario): UsuarioView {
  const iniciais = u.nome
    .split(' ')
    .filter(Boolean)
    .slice(0, 2)
    .map((parte) => parte[0].toUpperCase())
    .join('');

  return { id: u.id, nome: u.nome, email: u.email, iniciais,
           situacao: u.ativo ? 'Ativo' : 'Inativo' };
}
```

## Strategy

O padrão **Strategy** coloca uma família de algoritmos intercambiáveis atrás de uma interface e escolhe um deles em tempo de execução. Ele é o antídoto do `if/else if/else if` que cresce a cada requisito novo, e a aplicação prática do princípio aberto/fechado (veja o SOLID mais adiante). No C#, cada canal de aviso é uma estratégia, e o container de DI entrega **todas** ao serviço. Repare na divisão do Capítulo 21: o contrato (`ICanalDeAviso`) e o contexto (`AvisoService`) ficam na `Application`; as estratégias concretas, que falam com o mundo externo, ficam na `Infrastructure`.

```csharp
// src/Guilda.Application/Interfaces/ICanalDeAviso.cs
namespace Guilda.Application.Interfaces;

public interface ICanalDeAviso
{
    string Nome { get; }
    Task EnviarAsync(string destino, string mensagem, CancellationToken ct);
}
```

```csharp
// src/Guilda.Infrastructure/Canais/EmailCanal.cs
using Guilda.Application.Interfaces;
using Microsoft.Extensions.Logging;

namespace Guilda.Infrastructure.Canais;

public class EmailCanal(ILogger<EmailCanal> log) : ICanalDeAviso
{
    public string Nome => "email";

    public Task EnviarAsync(string destino, string mensagem,
        CancellationToken ct)
    {
        log.LogInformation("E-mail para {Destino}: {Msg}", destino, mensagem);
        return Task.CompletedTask;
    }
}
// SmsCanal: idêntico, com Nome => "sms" ...
```

```csharp
// src/Guilda.Application/Services/AvisoService.cs
using Guilda.Application.Interfaces;

namespace Guilda.Application.Services;

public class AvisoService(IEnumerable<ICanalDeAviso> estrategias)
{
    public Task AvisarAsync(string canal, string destino, string mensagem,
        CancellationToken ct)
    {
        var estrategia = estrategias.FirstOrDefault(c => c.Nome == canal)
            ?? throw new ArgumentException($"Canal desconhecido: {canal}");
        return estrategia.EnviarAsync(destino, mensagem, ct);
    }
}
```

Cada estratégia é uma linha de registro, e o `AvisoService` não muda:

```csharp
// src/Guilda.Infrastructure/DependencyInjection.cs  (trecho)
services.AddScoped<ICanalDeAviso, EmailCanal>();
services.AddScoped<ICanalDeAviso, SmsCanal>();
```

```csharp
// src/Guilda.Api/Program.cs  (trecho)
builder.Services.AddScoped<AvisoService>();
```

Adicionar um canal novo (`PushCanal`) é criar uma classe e registrá-la: o `AvisoService` não muda. No TypeScript, como funções são valores, a estratégia pode ser só uma função num `Record`:

```ts
// src/app/features/usuarios/ordenacao.strategy.ts
import { Usuario } from './usuario.model';

export type CampoOrdenacao = 'nome' | 'email';
type Comparador<T> = (a: T, b: T) => number;

// Cada chave é uma "estratégia"; o contexto só escolhe uma.
const comparadores: Record<CampoOrdenacao, Comparador<Usuario>> = {
  nome: (a, b) => a.nome.localeCompare(b.nome, 'pt-BR'),
  email: (a, b) => a.email.localeCompare(b.email),
};

export function ordenar(lista: Usuario[], campo: CampoOrdenacao): Usuario[] {
  return [...lista].sort(comparadores[campo]); // não muta o original
}
```

O próprio Angular usa Strategy a toda hora: `PreloadingStrategy` (como o roteador pré-carrega rotas), `RouteReuseStrategy` e os `ValidatorFn` dos formulários são algoritmos intercambiáveis.

## Observer (RxJS, eventos e SignalR)

No **Observer**, um *subject* avisa seus *observers* quando algo muda, sem saber quem são nem quantos são. Se você escreveu `.subscribe(...)` nos capítulos 15 a 17, já usou o padrão: o `Observable` do RxJS é o Observer com superpoderes. Um exemplo útil é um serviço de avisos que qualquer parte do app aciona e que o componente de *toast* escuta (parente do `Notificador` do Capítulo 12, que mandava os avisos ao console; este os entrega na tela):

```ts
// src/app/core/notificacao.service.ts
import { Component, Injectable, inject } from '@angular/core';
import { toSignal } from '@angular/core/rxjs-interop';
import { Subject } from 'rxjs';

@Injectable({ providedIn: 'root' })
export class NotificacaoService {
  private readonly mensagens = new Subject<string>();

  // Quem consome só enxerga o lado "observável": não consegue emitir.
  readonly mensagens$ = this.mensagens.asObservable();

  avisar(texto: string): void {
    this.mensagens.next(texto);
  }
}

@Component({
  selector: 'app-toast',
  template: `
    @if (texto(); as t) {
      <p role="status">{{ t }}</p>
    }
  `,
})
export class ToastComponent {
  // Observer: o toast se inscreve; ninguém precisa saber que ele existe.
  texto = toSignal(inject(NotificacaoService).mensagens$);
}
```

Dois cuidados que você já viu no Capítulo 15. Um `Subject` **não guarda histórico**: quem se inscreve depois perde as mensagens anteriores (para "o valor atual" use `BehaviorSubject`). E toda inscrição manual precisa ser encerrada (`takeUntilDestroyed`, `async` pipe) para não vazar memória.

No lado do C#, o mesmo padrão aparece como `event`/`EventHandler` (nativo da linguagem), como `IObservable<T>` (as *Reactive Extensions*) e, entre processos, como o **SignalR** do Capítulo 24: o hub é o *subject*, e cada navegador conectado é um *observer* remoto.

## Mediator e CQRS

O **Mediator** é um objeto central que coordena a conversa entre peças que não se conhecem, como o controlador de tráfego de um aeroporto: os aviões não falam entre si, falam com a torre. No front, um serviço com `Subject` ou a *store* do NgRx (Capítulo 17) cumprem esse papel. No .NET, o padrão ficou famoso por bibliotecas de mediator (confira a licença da versão que for adotar, porque algumas mudaram de modelo), mas a ideia cabe em poucas linhas.

Ele se casa com o **CQRS** (*Command Query Responsibility Segregation*): separar o que **muda** estado (*commands*, que devolvem pouco ou nada) do que **lê** (*queries*, que nunca alteram nada). Faz sentido porque as duas faces têm necessidades opostas: gravar exige regras e validação; ler quer velocidade e formato de tela. O `ListarAsync` do Capítulo 24 já é um lado de leitura: usa `AsNoTracking`, não altera nada e entrega DTOs prontos para a tela. Na forma mais simples, são só interfaces de *handler* e um handler por caso de uso:

```csharp
// src/Guilda.Application/Cqrs/Cqrs.cs
using Guilda.Application.Dtos;
using Guilda.Application.Interfaces;

namespace Guilda.Application.Cqrs;

public interface ICommandHandler<TComando, TResultado>
{
    Task<TResultado> HandleAsync(TComando comando, CancellationToken ct);
}

public record CriarUsuarioComando(string Nome, string Email);

public class CriarUsuarioHandler(IUsuarioService servico)
    : ICommandHandler<CriarUsuarioComando, UsuarioDto>
{
    public Task<UsuarioDto> HandleAsync(
        CriarUsuarioComando c, CancellationToken ct)
        => servico.CriarAsync(new CriarUsuarioDto(c.Nome, c.Email), ct);
}
```

```csharp
// src/Guilda.Api/Program.cs  (trecho; novos usings:
// Guilda.Application.Cqrs e Guilda.Application.Dtos)
builder.Services.AddScoped<
    ICommandHandler<CriarUsuarioComando, UsuarioDto>, CriarUsuarioHandler>();
```

O controller depende de `ICommandHandler<CriarUsuarioComando, UsuarioDto>` e não do service inteiro: ele sabe pedir **uma** coisa. Uma biblioteca de mediator só acrescenta o despacho automático (`mediator.Send(comando)`) e *pipelines* (validação, log) em volta de cada handler.

> [!CUIDADO] CQRS não é dois bancos de dados
> Dois bancos, filas e *event sourcing* são a versão avançada, que resolve problemas de escala que a Guilda não tem. E num CRUD pequeno, um handler por operação é cerimônia: o `UsuarioService` direto resolve. Use handlers quando os casos de uso crescerem e você quiser *pipelines* comuns, ou quando leitura e escrita divergirem de verdade.

## Smart x Dumb components

Componentes costumam acumular dois trabalhos: **buscar e gerir dados** e **desenhar a interface**. Separá-los dá dois tipos. O *smart component* (ou *container*) conversa com serviços e fachadas, guarda estado e trata eventos. O *dumb component* (ou *presentational*) só recebe dados, desenha e emite eventos:

```ts
// src/app/features/usuarios/usuario-card.component.ts   (DUMB)
import {
  ChangeDetectionStrategy,
  Component,
  input,
  output,
} from '@angular/core';
import { Usuario } from './usuario.model';

@Component({
  selector: 'app-usuario-card',
  changeDetection: ChangeDetectionStrategy.OnPush,
  template: `
    <article class="card">
      <h3>{{ usuario().nome }}</h3>
      <p>{{ usuario().email }}</p>
      <button type="button" (click)="excluir.emit(usuario().id)">
        Excluir
      </button>
    </article>
  `,
})
export class UsuarioCardComponent {
  // Dados entram por input(); eventos saem por output(). Nada mais.
  readonly usuario = input.required<Usuario>();
  readonly excluir = output<number>();
}
```

```ts
// src/app/features/usuarios/usuario-lista-page.component.ts   (SMART)
import { Component, inject } from '@angular/core';
import { UsuarioCardComponent } from './usuario-card.component';
import { UsuariosFacade } from './usuarios.facade';

@Component({
  selector: 'app-usuario-lista-page',
  imports: [UsuarioCardComponent],
  template: `
    @for (u of facade.lista(); track u.id) {
      <app-usuario-card [usuario]="u" (excluir)="facade.excluir($event)" />
    } @empty {
      <p>Ninguém por aqui ainda.</p>
    }
  `,
})
export class UsuarioListaPageComponent {
  protected readonly facade = inject(UsuariosFacade);

  constructor() {
    this.facade.carregar();
  }
}
```

| | Smart | Dumb |
|---|---|---|
| Injeta serviços | Sim | Não |
| Dados | Busca e guarda estado | Recebe por `input()` |
| Eventos | Trata (chama a fachada) | Emite por `output()` |
| Detecção de mudança | Padrão | `OnPush` |
| Teste | Precisa de dublês | Basta passar entradas |

O ganho: o card serve em qualquer lista, é trivial de testar, e o `OnPush` (que o Capítulo 27 explora) só reavalia o card quando um `input` muda. Se um componente começar a injetar serviços "só para uma coisinha", ele deixou de ser dumb: suba a decisão para o pai.

## SOLID essencial e Dependency Inversion

**SOLID** são cinco princípios de design orientado a objetos. Os nomes assustam, mas cada um cabe numa frase:

| Princípio | Em uma frase | Na Guilda |
|---|---|---|
| **S**ingle Responsibility | Uma razão para mudar | O card só desenha; a fachada só coordena |
| **O**pen/Closed | Aberto à extensão, fechado à alteração | Novo `ICanalDeAviso` sem tocar no `AvisoService` |
| **L**iskov Substitution | O subtipo substitui o tipo base sem surpresas | `UsuarioFakeApi` no lugar de `UsuarioHttpApi` |
| **I**nterface Segregation | Interfaces pequenas e focadas | `ICommandHandler` em vez de um `IServico` com 30 métodos |
| **D**ependency Inversion | Dependa de abstrações | `UsuarioService` depende de `IUsuarioRepository` |

O **D** merece atenção, porque sustenta a arquitetura em camadas do Capítulo 21. A regra: módulos de alto nível (regras de negócio) **não** dependem de módulos de baixo nível (EF, HTTP); ambos dependem de **abstrações**, e a abstração pertence ao módulo de alto nível. Na Guilda, a interface `IUsuarioRepository` fica na `Application` (alto nível), e a `Infrastructure` (baixo nível) a **implementa**. A seta de dependência entre os projetos se inverte: `Infrastructure` referencia `Application`, e não o contrário. A *injeção de dependências* (`AddScoped<IUsuarioRepository, UsuarioRepository>()`, dentro do `AddInfrastructure`) é o mecanismo que liga as pontas em tempo de execução; ela é a ferramenta, e a inversão é o princípio.

O Angular tem o mesmo desenho. Uma classe **abstrata** serve de token de DI (você viu isso com o `Notificador` do Capítulo 12), e você escolhe a implementação no `providers`:

```ts
// src/app/features/usuarios/usuario-api.ts  (trecho)
export abstract class UsuarioApi {
  abstract listar(c: ConsultaUsuarios): Observable<PagedResult<Usuario>>;
  abstract excluir(id: number): Observable<void>;
}

@Injectable()
export class UsuarioHttpApi extends UsuarioApi { /* delega ao HttpClient */ }

@Injectable()
export class UsuarioFakeApi extends UsuarioApi { /* dados em memória */ }

// app.config.ts:
//   { provide: UsuarioApi, useClass: UsuarioHttpApi }
// no teste (TestBed) ou no desenvolvimento sem backend:
//   { provide: UsuarioApi, useClass: UsuarioFakeApi }
```

Quem depende de `UsuarioApi` não sabe se há HTTP por trás. Mas não abstraia por reflexo: o `UsuarioService` direto basta até você ter **duas implementações reais** ou uma necessidade concreta de teste.

> [!DICA] Pergunte "quem muda mais rápido?"
> Antes de criar uma abstração, pergunte qual lado muda com mais frequência. Banco, fornecedor de e-mail e formato de API externa mudam muito: valem uma interface. A regra de negócio, não. Abstraia a **fronteira instável**, e o resto fica simples.

> [!DICA] Dê nomes de padrão às classes, com moderação
> `UsuarioRhAdapter`, `CriarUsuarioHandler`, `UsuariosFacade`: o nome já conta ao próximo dev qual é a planta. Mas não force o sufixo onde o padrão não existe. `UsuarioManagerHelperService` não diz nada a ninguém.

> [!ROSETA] Pedra de Roseta: os padrões nos dois mundos
> O mesmo desenho aparece com roupas diferentes:
>
> | Mundo TS/Angular | Mundo C#/.NET |
> |---|---|
> | `UsuarioService` (acesso a dados) | `IUsuarioRepository` |
> | `Subject<T>`, `Observable<T>` | `event`, `IObservable<T>`, SignalR |
> | Mapa de funções (`Record<..., fn>`) | `IEnumerable<ICanalDeAviso>` via DI |
> | Classe abstrata + `providers` | Interface + `AddScoped<I, Impl>()` |
> | `UsuariosFacade` | `UsuarioService` diante do controller |
> | `paraView` | `UsuarioRhAdapter` |

## Missões práticas

> [!MISSAO] Missão 25.1 — Troque o if/else por Strategy
> Este código cresce a cada canal novo:
>
> ```ts
> type Canal = 'email' | 'sms' | 'push';
>
> function formatarAviso(canal: Canal, nome: string): string {
>   if (canal === 'email') return `Olá, ${nome}! Veja seu e-mail.`;
>   if (canal === 'sms') return `${nome}, você tem um novo aviso.`;
>   return `Novo aviso para ${nome}.`;
> }
> ```
>
> Refatore para um `Record<Canal, (nome: string) => string>` e acrescente o canal `'whatsapp'` **sem mexer** na função `formatarAviso`.
>
> **Quando terminar:** (1) `formatarAviso` não tem nenhum `if` por canal; (2) se você acrescentar `'whatsapp'` ao tipo `Canal` e esquecer de acrescentá-lo ao `Record`, o TypeScript acusa erro; (3) `npx tsc --noEmit` passa em modo `strict`. *Gabarito no Apêndice D.*

> [!MISSAO] Missão 25.2 — Adapter e componente dumb
> Escreva `UsuarioView` e `paraView`, e crie o `UsuarioViewCardComponent`, um componente **dumb** com `OnPush`, `input.required<UsuarioView>()` e um `output<number>()` para o clique em "Detalhes". Crie também o pai *smart*, que recebe `Usuario[]` da `UsuariosFacade` e passa ao card a versão adaptada, usando `computed`.
>
> **Quando terminar:** (1) o card não importa nem injeta nenhum serviço; (2) o card mostra as iniciais e a situação ("Ativo" ou "Inativo"); (3) o pai converte com `paraView` uma única vez por mudança de lista; (4) o clique em "Detalhes" chega ao pai com o `id` do usuário. *Gabarito no Apêndice D.*

> [!MISSAO] Missão 25.3 — O reino sem backend (desafio do chefe)
> Aplique a Inversão de Dependência e o CQRS em miniatura. No servidor: crie `CriarUsuarioComando`, `ICommandHandler<,>` e `CriarUsuarioHandler`, registre-os no DI e faça o `POST` de um controller novo usar **só** o handler. No Angular: crie `UsuarioApi` (abstrata, com `listar`, `criar` e `excluir`), `UsuarioHttpApi` e `UsuarioFakeApi`, e faça uma fachada depender **apenas** de `UsuarioApi`.
>
> **Quando terminar:** (1) o controller não referencia `IUsuarioService` nem o repositório; (2) a fachada do Angular não importa `HttpClient` nem `UsuarioService`; (3) trocar uma linha no `app.config.ts` (`useClass`) faz a tela listar usuários **sem** a API no ar; (4) o `dotnet build` e o `ngc`/`ng build` passam. *Gabarito no Apêndice D.*

> [!LOOT] Loot do Capítulo 25
> - Padrão é solução nomeada para problema recorrente, com custos. Aplique quando a dor aparecer, não antes (*YAGNI*).
> - Repository esconde a persistência; prefira repositórios específicos a um `IRepository<T>` genérico. O `DbContext` já é uma Unit of Work.
> - Facade simplifica um subsistema; Adapter traduz formatos (legado, API externa, DTO para tela).
> - Strategy troca algoritmos sem `if`: classes registradas no DI no C#, `Record` de funções no TypeScript.
> - Observer é o RxJS (e o SignalR): `Subject` não guarda histórico, e inscrições precisam ser encerradas.
> - Mediator/CQRS: separar comandos (mudam) de consultas (leem); handler por caso de uso. Não confunda com dois bancos.
> - Smart cuida de dados; dumb recebe `input()`, emite `output()` e usa `OnPush`. Dependency Inversion: abstração no alto nível, implementação embaixo.
>
> **Perguntas de revisão**
> 1. Por que o `DbContext` já cumpre os papéis de Repository e Unit of Work, e quando ainda vale criar um `IUsuarioRepository`?
> 2. Qual a diferença entre Facade e Adapter? Dê um exemplo da Guilda para cada um.
> 3. O que significa "inverter" a dependência no desenho `Application` ← `Infrastructure`?

## Gabarito

### Missão 25.1

```ts
// src/app/avisos/formatar-aviso.ts
export type Canal = 'email' | 'sms' | 'push' | 'whatsapp';

// Record<Canal, ...> obriga a ter UMA estratégia para CADA canal.
const formatadores: Record<Canal, (nome: string) => string> = {
  email: (nome) => `Olá, ${nome}! Veja seu e-mail.`,
  sms: (nome) => `${nome}, você tem um novo aviso.`,
  push: (nome) => `Novo aviso para ${nome}.`,
  whatsapp: (nome) => `Oi, ${nome}! Chegou um aviso no seu zap.`,
};

export function formatarAviso(canal: Canal, nome: string): string {
  return formatadores[canal](nome);
}
```

A função não tem mais `if`. Como o `Record<Canal, ...>` exige todas as chaves da união, esquecer o `'whatsapp'` no mapa é erro de compilação: o compilador vira o seu checklist.

### Missão 25.2

```ts
// src/app/features/usuarios/usuario-view-card.component.ts
import {
  ChangeDetectionStrategy,
  Component,
  computed,
  inject,
  input,
  output,
} from '@angular/core';
import { paraView, UsuarioView } from './usuario.adapter';
import { UsuariosFacade } from './usuarios.facade';

// DUMB: só entrada e saída. Nenhum inject().
@Component({
  selector: 'app-usuario-view-card',
  changeDetection: ChangeDetectionStrategy.OnPush,
  template: `
    <article>
      <h3>{{ usuario().iniciais }} · {{ usuario().nome }}</h3>
      <p>{{ usuario().email }} ({{ usuario().situacao }})</p>
      <button type="button" (click)="detalhes.emit(usuario().id)">
        Detalhes
      </button>
    </article>
  `,
})
export class UsuarioViewCardComponent {
  readonly usuario = input.required<UsuarioView>();
  readonly detalhes = output<number>();
}

// SMART: busca, adapta e escuta.
@Component({
  selector: 'app-usuarios-view-page',
  imports: [UsuarioViewCardComponent],
  template: `
    @for (v of views(); track v.id) {
      <app-usuario-view-card [usuario]="v" (detalhes)="abrir($event)" />
    }
  `,
})
export class UsuariosViewPageComponent {
  private facade = inject(UsuariosFacade);

  // computed: só recalcula quando a lista da fachada muda.
  readonly views = computed(() => this.facade.lista().map(paraView));

  constructor() {
    this.facade.carregar();
  }

  abrir(id: number): void {
    console.log('Detalhes do usuário', id);
  }
}
```

O card não tem `inject`; as iniciais e a situação vêm de `paraView`, que roda dentro do `computed`.

### Missão 25.3

```csharp
// src/Guilda.Application/Cqrs/Cqrs.cs
using Guilda.Application.Dtos;
using Guilda.Application.Interfaces;

namespace Guilda.Application.Cqrs;

public interface ICommandHandler<TComando, TResultado>
{
    Task<TResultado> HandleAsync(TComando comando, CancellationToken ct);
}

public record CriarUsuarioComando(string Nome, string Email);

public class CriarUsuarioHandler(IUsuarioService servico)
    : ICommandHandler<CriarUsuarioComando, UsuarioDto>
{
    public Task<UsuarioDto> HandleAsync(
        CriarUsuarioComando c, CancellationToken ct)
        => servico.CriarAsync(new CriarUsuarioDto(c.Nome, c.Email), ct);
}
```

```csharp
// src/Guilda.Api/Controllers/UsuariosCqrsController.cs
using Guilda.Application.Cqrs;
using Guilda.Application.Dtos;
using Microsoft.AspNetCore.Authorization;
using Microsoft.AspNetCore.Mvc;

namespace Guilda.Api.Controllers;

[ApiController]
[Route("api/cqrs/usuarios")]
[Authorize]
public class UsuariosCqrsController(
    ICommandHandler<CriarUsuarioComando, UsuarioDto> criar) : ControllerBase
{
    [HttpPost]
    public async Task<ActionResult<UsuarioDto>> Criar(
        CriarUsuarioDto dto, CancellationToken ct)
    {
        var criado = await criar.HandleAsync(
            new CriarUsuarioComando(dto.Nome, dto.Email), ct);
        return StatusCode(StatusCodes.Status201Created, criado);
    }
}
```

```csharp
// src/Guilda.Api/Program.cs  (trecho; novos usings:
// Guilda.Application.Cqrs e Guilda.Application.Dtos)
builder.Services.AddScoped<
    ICommandHandler<CriarUsuarioComando, UsuarioDto>, CriarUsuarioHandler>();
```

```ts
// src/app/features/usuarios/usuario-api.ts
import { Injectable, inject } from '@angular/core';
import { Observable, of } from 'rxjs';
import { CriarUsuario, PagedResult, Usuario } from './usuario.model';
import { ConsultaUsuarios, UsuarioService } from './usuario.service';

export abstract class UsuarioApi {
  abstract listar(c: ConsultaUsuarios): Observable<PagedResult<Usuario>>;
  abstract criar(dto: CriarUsuario): Observable<Usuario>;
  abstract excluir(id: number): Observable<void>;
}

@Injectable()
export class UsuarioHttpApi extends UsuarioApi {
  private http = inject(UsuarioService);

  listar(c: ConsultaUsuarios): Observable<PagedResult<Usuario>> {
    return this.http.listar(c.pagina, c.tamanho, c.busca, c.ordem);
  }
  criar(dto: CriarUsuario): Observable<Usuario> {
    return this.http.criar(dto);
  }
  excluir(id: number): Observable<void> {
    return this.http.excluir(id);
  }
}

@Injectable()
export class UsuarioFakeApi extends UsuarioApi {
  private dados: Usuario[] = [
    { id: 1, nome: 'Ana', email: 'ana@guilda.dev', ativo: true },
    { id: 2, nome: 'Bruno', email: 'bruno@guilda.dev', ativo: true },
  ];

  listar(c: ConsultaUsuarios): Observable<PagedResult<Usuario>> {
    return of({
      itens: this.dados,
      total: this.dados.length,
      pagina: c.pagina,
      tamanho: c.tamanho,
    });
  }
  criar(dto: CriarUsuario): Observable<Usuario> {
    const novo: Usuario = { id: this.dados.length + 1, ativo: true, ...dto };
    this.dados = [...this.dados, novo];
    return of(novo);
  }
  excluir(id: number): Observable<void> {
    this.dados = this.dados.filter((u) => u.id !== id);
    return of(undefined);
  }
}
```

```ts
// src/app/features/usuarios/usuarios.facade.ts  (depende só da abstração)
import { Injectable, inject, signal } from '@angular/core';
import { CriarUsuario, Usuario } from './usuario.model';
import { UsuarioApi } from './usuario-api';

@Injectable({ providedIn: 'root' })
export class UsuariosFacade {
  private api = inject(UsuarioApi);

  private readonly _lista = signal<Usuario[]>([]);
  readonly lista = this._lista.asReadonly();

  carregar(): void {
    this.api
      .listar({ pagina: 1, tamanho: 50 })
      .subscribe((r) => this._lista.set(r.itens));
  }

  criar(dto: CriarUsuario): void {
    this.api.criar(dto).subscribe((u) => this._lista.update((l) => [...l, u]));
  }

  excluir(id: number): void {
    this.api
      .excluir(id)
      .subscribe(() => this._lista.update((l) => l.filter((u) => u.id !== id)));
  }
}
```

```ts
// src/app/app.config.ts  (trecho)
providers: [
  provideRouter(routes),
  provideHttpClient(withInterceptors([authInterceptor])),
  // Troque a classe para rodar a tela sem o backend:
  { provide: UsuarioApi, useClass: UsuarioFakeApi },
  // { provide: UsuarioApi, useClass: UsuarioHttpApi },
],
```

O controller só conhece `ICommandHandler<...>` e a fachada só conhece `UsuarioApi`: as dependências apontam para abstrações. Mudar o `useClass` troca o mundo inteiro por trás da fachada, sem tocar em componente algum.
