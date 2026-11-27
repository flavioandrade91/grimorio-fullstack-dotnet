---
numero: 26
titulo: Testes
subtitulo: A câmara de treinamento
---

> [!CONTO] O boneco de palha e o dragão de verdade
> Nenhum guerreiro sensato enfrenta um dragão no primeiro dia de treino. Ele começa nos bonecos de palha do pátio: golpes repetidos, sem risco, quantas vezes forem necessárias. Depois vêm os duelos de treino com um colega, e só no fim a batalha de verdade.
>
> Testes automatizados são essa câmara de treinamento. Toda vez que você muda o código (e você vai mudar muito), um exército de bonecos de palha reproduz as batalhas antigas em segundos e avisa se algum golpe parou de funcionar. Sem eles, cada alteração é uma aposta; com eles, é um experimento controlado.

## O que você vai conquistar

- Explicar a pirâmide de testes e escolher o tipo de teste certo para cada risco.
- Testar um serviço e um componente do Angular, usando `HttpTestingController` e dublês de teste.
- Testar o backend com xUnit e Moq (ou NSubstitute) e a API inteira com `WebApplicationFactory`.
- Cobrir uma jornada completa do usuário com Playwright.
- Praticar TDD em miniatura: vermelho, verde, refatorar.

## A pirâmide de testes

Um **teste automatizado** é um código que executa o seu código e confere o resultado. Ele roda sozinho, quantas vezes você quiser, e responde apenas "passou" ou "falhou". Isso compra três coisas: **coragem** para refatorar, **documentação executável** do que o sistema deve fazer e **feedback rápido**, bem antes de um usuário (ou o chefe) achar o bug.

Mas há testes de tamanhos muito diferentes. A imagem clássica é a **pirâmide de testes**:

| Camada | O que prova | Velocidade | Quantidade | Exemplo na Guilda |
|---|---|---|---|---|
| Unidade | uma peça isolada funciona | milissegundos | muitos | `UsuarioService` com repositório falso |
| Integração | peças funcionam juntas | segundos | alguns | `POST /api/usuarios` na API real, com SQLite |
| Ponta a ponta (E2E) | o sistema inteiro, pelo navegador | dezenas de segundos | poucos | login, buscar e criar um usuário |

A base é larga porque testes de unidade são baratos, rápidos e apontam o culpado com precisão. O topo é estreito porque testes E2E são lentos, frágeis e, quando falham, dizem só "algo deu errado em algum lugar". O erro típico é inverter a pirâmide e ficar só com testes de navegador: o *cone de sorvete*, bonito de longe e uma bagunça de comer.

### Anatomia de um teste: Arrange, Act, Assert

Quase todo teste tem três movimentos:

1. **Arrange** (preparar): montar o cenário, os dados e os dublês.
2. **Act** (agir): executar **uma** ação, a que está sendo testada.
3. **Assert** (afirmar): conferir o resultado esperado.

O nome do teste conta a história: *o que* é testado, *em que cenário* e *o que se espera* (`CriarAsync_EmailDuplicado_LancaExcecao`). Quando ele falha, o nome já diz o que quebrou.

### Dublês de teste

Para testar uma peça isolada, você troca as vizinhas por **dublês** (*test doubles*), como o dublê de cinema que leva a queda no lugar do ator:

| Dublê | Para que serve | Exemplo |
|---|---|---|
| Stub | devolver respostas prontas | repositório que sempre devolve a mesma lista |
| Fake | versão simples, mas funcional | SQLite em memória no lugar do banco real |
| Mock | stub que também **verifica chamadas** | "o `SalvarAsync` foi chamado uma vez?" |
| Spy | observa um objeto real | contar quantas vezes um método foi chamado |

Na prática, quase todo mundo chama tudo isso de "mock". O importante é saber **por que** você está trocando a peça real.

## Qual runner o Angular usa? (e o que muda)

O **runner** é o programa que encontra os arquivos `*.spec.ts`, executa os testes e mostra o resultado. Os conceitos são os mesmos em todos: `describe` agrupa, `it` define um teste, `expect` afirma, `beforeEach`/`afterEach` preparam e limpam, e o `TestBed` (a "oficina" do Angular) monta componentes e serviços de teste.

O que muda é o runner por baixo:

- **Vitest**: o que o Angular CLI **21 em diante** gera em projetos novos. Roda no terminal, com `jsdom` (um navegador simulado). É o usado neste capítulo.
- **Karma + Jasmine**: o par das versões anteriores do CLI, comum em projetos legados. O Karma abre um Chrome de verdade.
- **Jest**: alternativa da comunidade, com sintaxe quase idêntica à do Vitest.

Descubra o seu olhando o `package.json` (`vitest`, ou `karma` e `jasmine-core`). O comando é sempre `ng test`. As diferenças ficam nos **dublês de função**:

| Conceito | Vitest | Jasmine (Karma) |
|---|---|---|
| Função falsa | `vi.fn()` | `jasmine.createSpy()` |
| Objeto falso com métodos | `{ listar: vi.fn() }` | `jasmine.createSpyObj('S', ['listar'])` |
| Espiar método real | `vi.spyOn(obj, 'm')` | `spyOn(obj, 'm')` |
| Retorno fixo | `.mockReturnValue(x)` | `.and.returnValue(x)` |
| Implementação própria | `.mockImplementation(fn)` | `.and.callFake(fn)` |
| Limpar chamadas | `.mockClear()` | `.calls.reset()` |
| Relógio falso | `vi.useFakeTimers()` | `jasmine.clock().install()` |
| Conferir chamada | `toHaveBeenCalledWith(...)` | `toHaveBeenCalledWith(...)` |

`describe`, `it`, `expect`, `toBe`, `toEqual` e `toThrow` funcionam igual nos três. Concentre o que é específico na montagem do dublê e o resto do teste sobrevive a uma troca de runner.

Outro detalhe de versão: o CLI 21 cria aplicações **sem zone.js** (modo *zoneless*), onde se espera o Angular terminar o trabalho com `await fixture.whenStable()`. Em projetos antigos, com zone.js, é comum ver `fakeAsync` e `tick()`, que dependem dele para controlar o tempo. Os exemplos abaixo usam `whenStable()`.

## Testando o `UsuarioService` com `HttpTestingController`

Teste de unidade **não fala com servidor de verdade**: seria lento, instável e dependeria de um backend no ar. Em vez disso, o Angular oferece o `provideHttpClientTesting()`, que troca o backend HTTP por um **controlador**: o serviço faz o pedido normalmente, mas quem responde é o seu teste, quando e como você decidir.

```ts
// src/app/features/usuarios/usuario.service.spec.ts
import { provideHttpClient } from '@angular/common/http';
import {
  HttpTestingController,
  provideHttpClientTesting,
} from '@angular/common/http/testing';
import { TestBed } from '@angular/core/testing';
import { environment } from '../../../environments/environment';
import { PagedResult, Usuario } from './usuario.model';
import { UsuarioService } from './usuario.service';

describe('UsuarioService', () => {
  let servico: UsuarioService;
  let http: HttpTestingController;
  const base = `${environment.apiUrl}/usuarios`;

  beforeEach(() => {
    TestBed.configureTestingModule({
      providers: [provideHttpClient(), provideHttpClientTesting()],
    });
    servico = TestBed.inject(UsuarioService);
    http = TestBed.inject(HttpTestingController);
  });

  // Falha se sobrou algum pedido sem resposta (ou apareceu um inesperado).
  afterEach(() => http.verify());

  it('listar envia pagina, tamanho, busca e ordem na query string', () => {
    let recebido: PagedResult<Usuario> | undefined;
    servico
      .listar(2, 10, 'ana', { campo: 'email', direcao: 'desc' })
      .subscribe((r) => (recebido = r));

    // Função como critério: casa pela URL SEM a query string.
    const req = http.expectOne((r) => r.url === base);
    expect(req.request.method).toBe('GET');
    expect(req.request.params.get('pagina')).toBe('2');
    expect(req.request.params.get('tamanho')).toBe('10');
    expect(req.request.params.get('busca')).toBe('ana');
    expect(req.request.params.get('ordenarPor')).toBe('email');
    expect(req.request.params.get('direcao')).toBe('desc');

    req.flush({
      itens: [{ id: 1, nome: 'Ana', email: 'ana@guilda.dev', ativo: true }],
      total: 11,
      pagina: 2,
      tamanho: 10,
    });
    expect(recebido?.itens[0].nome).toBe('Ana');
    expect(recebido?.total).toBe(11);
  });

  it('listar sem busca nem ordem não manda esses parâmetros', () => {
    servico.listar(1, 10).subscribe();

    const req = http.expectOne((r) => r.url === base);
    expect(req.request.params.has('busca')).toBe(false);
    expect(req.request.params.has('ordenarPor')).toBe(false);
    req.flush({ itens: [], total: 0, pagina: 1, tamanho: 10 });
  });

  it('propaga o erro 404 para quem assinou', () => {
    let status = 0;
    servico.obter(99).subscribe({ error: (e) => (status = e.status) });

    http
      .expectOne(`${base}/99`)
      .flush('não existe', { status: 404, statusText: 'Not Found' });

    expect(status).toBe(404);
  });

  it('atualizarTarefa envia só titulo e concluida', () => {
    servico
      .atualizarTarefa(1, { id: 7, titulo: 'Treinar', concluida: true })
      .subscribe();

    const req = http.expectOne(`${base}/1/tarefas/7`);
    expect(req.request.method).toBe('PUT');
    expect(req.request.body).toEqual({ titulo: 'Treinar', concluida: true });
    req.flush(null, { status: 204, statusText: 'No Content' });
  });
});
```

O `listar` é o do Capítulo 24: `listar(pagina, tamanho, busca, ordem?)`. O primeiro teste confere os quatro parâmetros na query string; o segundo garante que `busca` e `ordem` ausentes **não** viram parâmetros vazios; os dois últimos mostram o erro `404` chegando a quem assinou e o corpo de um `PUT` das tarefas (Capítulo 29).

Os movimentos que valem decorar:

1. `provideHttpClient()` **e** `provideHttpClientTesting()` nos providers, nessa ordem.
2. O `subscribe` dispara o pedido. Os `Observable` do `HttpClient` são frios (*cold*): sem `subscribe`, **nada** é enviado.
3. `http.expectOne(...)` encontra o pedido. Com uma `string`, ela é comparada com a URL completa, query string incluída; com uma função, você escolhe o critério (aqui, só o `url`, sem parâmetros).
4. `req.request` expõe método, parâmetros e corpo; `req.flush(corpo)` responde com sucesso, e `flush(corpo, { status: 404, statusText: '...' })` simula um erro.
5. `http.verify()` no `afterEach` falha o teste se sobrou pedido sem resposta ou se o código fez uma chamada inesperada.

> [!CUIDADO] "Expected one matching request, found none"
> O suspeito número 1 é um `subscribe` esquecido; o segundo, uma URL diferente da esperada (confira `environment.apiUrl`). Tutoriais antigos usam o `HttpClientTestingModule`, um NgModule hoje obsoleto: prefira as funções `provide...`.

## Testando um componente

Testar um componente é testar o que o **usuário percebe**: o que aparece na tela e o que acontece quando ele interage. O `TestBed.createComponent` cria o componente de verdade, com template e tudo, dentro de um mini-Angular; o `fixture` dá acesso à instância (`componentInstance`) e ao DOM (`nativeElement`).

Para isolar o componente da rede, trocamos o `UsuarioService` por um dublê, via `{ provide: UsuarioService, useValue: servico }`. O componente nem desconfia:

```ts
// src/app/features/usuarios/usuario-lista.component.spec.ts
import { TestBed } from '@angular/core/testing';
import { provideRouter } from '@angular/router';
import { Subject, of, throwError } from 'rxjs';
import { GuildaHubService } from '../../core/tempo-real/guilda-hub.service';
import { PagedResult, Usuario } from './usuario.model';
import { UsuarioListaComponent } from './usuario-lista.component';
import { UsuarioService } from './usuario.service';

const ana: Usuario = {
  id: 1,
  nome: 'Ana Souza',
  email: 'ana@guilda.dev',
  ativo: true,
};

function pagina(itens: Usuario[], total = itens.length): PagedResult<Usuario> {
  return { itens, total, pagina: 1, tamanho: 10 };
}

describe('UsuarioListaComponent', () => {
  // Dublê do serviço: só o método que o componente usa.
  const servico = { listar: vi.fn() };
  // Dublê do hub: sem ele, o componente tentaria abrir um WebSocket.
  const hub = {
    conectar: vi.fn().mockResolvedValue(undefined),
    usuarioCriado$: new Subject<Usuario>(),
  };

  beforeEach(() => {
    servico.listar.mockReset();
    servico.listar.mockReturnValue(of(pagina([ana])));

    TestBed.configureTestingModule({
      imports: [UsuarioListaComponent],
      providers: [
        provideRouter([]),
        { provide: UsuarioService, useValue: servico },
        { provide: GuildaHubService, useValue: hub },
      ],
    });
  });

  async function criar() {
    const fixture = TestBed.createComponent(UsuarioListaComponent);
    await fixture.whenStable();   // deixa o effect/toObservable rodar
    return fixture;
  }

  it('carrega a página 1 e mostra uma linha por usuário', async () => {
    const fixture = await criar();

    // pagina, tamanho, busca e ordem (os dois últimos ainda indefinidos)
    expect(servico.listar).toHaveBeenCalledWith(1, 10, undefined, undefined);
    const linhas = fixture.nativeElement.querySelectorAll('tbody tr');
    expect(linhas.length).toBe(1);
    expect(linhas[0].textContent).toContain('Ana Souza');
  });

  it('mostra mensagem amigável quando a API falha', async () => {
    servico.listar.mockReturnValue(throwError(() => new Error('boom')));

    const fixture = await criar();

    const alerta = fixture.nativeElement.querySelector('[role="alert"]');
    expect(alerta.textContent).toContain('Não foi possível carregar');
  });

  it('só busca depois de 300 ms sem digitar (debounce)', async () => {
    const fixture = await criar();
    servico.listar.mockClear();
    vi.useFakeTimers();

    try {
      const { busca } = fixture.componentInstance;
      busca.setValue('an');
      busca.setValue('ana');

      vi.advanceTimersByTime(299);
      expect(servico.listar).not.toHaveBeenCalled();

      vi.advanceTimersByTime(1);
      fixture.detectChanges();
      await vi.advanceTimersByTimeAsync(0);
      expect(servico.listar).toHaveBeenCalledTimes(1);
      expect(servico.listar).toHaveBeenCalledWith(1, 10, 'ana', undefined);
    } finally {
      vi.useRealTimers();
    }
  });
});
```

Quatro decisões importantes:

- **O dublê é só o que o componente usa**: um objeto com `listar`, controlado por `vi.fn()` e `mockReturnValue(of(...))`. Para simular falha, `throwError`.
- **O teste olha para fora**: linhas da tabela, alerta e chamadas ao serviço. Ele não espia o signal privado `consulta`; se amanhã a implementação mudar, o teste continua valendo.
- **O debounce usa relógio falso.** Com `vi.useFakeTimers()` o tempo só anda quando o teste manda: em 299 ms nada acontece; no 300º o serviço é chamado **uma** vez, com o termo final (`'ana'`, não `'an'`). Devolva o relógio real no `finally`, senão o teste seguinte herda o tempo parado. No Jasmine: `jasmine.clock().install()` e `.tick(300)`.
- **O hub também é uma dependência.** O componente da Missão 24.3 injeta o `GuildaHubService`, que tentaria abrir um WebSocket de verdade. O teste entrega um dublê (um `conectar` resolvido e um `Subject` no lugar de `usuarioCriado$`). E, como o serviço agora recebe quatro argumentos, a chamada esperada é `listar(1, 10, undefined, undefined)`: página, tamanho, e busca e ordem ainda indefinidas.

> [!DICA] Teste o que o usuário percebe
> Pergunte-se "se eu reescrevesse o miolo deste componente, mantendo o comportamento, este teste quebraria?". Se a resposta for sim, ele está acoplado demais à implementação. Consulte o DOM por papel, texto e rótulo (o que o usuário vê), e não por detalhes como o nome de uma variável privada. É a mesma ideia do HTML semântico do Capítulo 2.

## TDD em miniatura: vermelho, verde, refatorar

**TDD** (*Test-Driven Development*, desenvolvimento guiado por testes) inverte a ordem: o teste vem **antes** do código. O ciclo é curtíssimo:

1. **Vermelho**: escreva um teste pequeno que falha (e confirme que falha pelo motivo certo).
2. **Verde**: escreva o código **mais simples** que o faça passar.
3. **Refatorar**: arrume o código com a rede de segurança dos testes verdes. Repita.

Vamos fazer uma volta com a função que calcula quantas páginas a lista de usuários terá (ela vai servir na paginação do Capítulo 29). Primeiro dois testes e a implementação mais ingênua possível:

```ts
// paginacao.spec.ts (primeira versão)
import { totalPaginas } from './paginacao';

describe('totalPaginas', () => {
  it('arredonda para cima quando a última página é parcial', () => {
    expect(totalPaginas(25, 10)).toBe(3);
  });

  it('lista vazia ainda tem uma página (vazia)', () => {
    expect(totalPaginas(0, 10)).toBe(1);
  });
});

// paginacao.ts (primeira versão)
export function totalPaginas(total: number, tamanho: number): number {
  return Math.ceil(total / tamanho);
}
```

O primeiro passa; o segundo fica **vermelho**, porque `Math.ceil(0 / 10)` é `0`. A saída do runner (resumida) é:

```text
FAIL  paginacao.spec.ts > totalPaginas > lista vazia ainda tem uma página
AssertionError: expected +0 to be 1 // Object.is equality
```

Para ficar **verde**, o ajuste mínimo é `Math.max(1, Math.ceil(total / tamanho))`. Agora um terceiro teste, para um caso de borda: `totalPaginas(10, 0)` deve lançar erro. Hoje ele devolve `Infinity` (vermelho de novo). Acrescentamos a proteção e chegamos à versão final, com todos os testes verdes:

```ts
// src/app/shared/paginacao.ts
export function totalPaginas(total: number, tamanho: number): number {
  if (tamanho <= 0) {
    throw new Error('tamanho deve ser maior que zero');
  }
  return Math.max(1, Math.ceil(total / tamanho));
}
```

Não sobrou o que **refatorar**, e tudo bem: o passo existe para quando sobra. O valor está no processo: os casos de borda (lista vazia, tamanho zero) foram descobertos **antes** de virarem bug na tela.

> [!DICA] TDD não é religião
> Use-o onde brilha: regras de negócio com casos de borda, algoritmos e, principalmente, **bugs**. Achou um defeito? Escreva primeiro o teste que o reproduz (vermelho), conserte (verde) e ele vira um guarda permanente contra a volta do bug. Para protótipos e telas em exploração, escrever os testes depois também é legítimo. O que não é legítimo é não escrevê-los nunca.

## Testes de unidade no backend: xUnit e Moq

No .NET, o par mais comum é o **xUnit** (o runner e as asserções) com o **Moq** ou o **NSubstitute** (os dublês). Duas regras do xUnit explicam quase tudo:

- `[Fact]` marca um teste simples; `[Theory]` com `[InlineData(...)]` roda o mesmo teste com vários conjuntos de dados.
- O xUnit cria uma **instância nova da classe para cada teste**. O construtor, portanto, faz o papel do `beforeEach`, e implementar `IDisposable` faz o do `afterEach`. Não há estado vazando de um teste para outro.

Os pacotes entram no projeto de testes (o template `xunit` já traz o xUnit):

```bash
dotnet add tests/Guilda.Tests package Moq
# opcional, a alternativa ao Moq:
dotnet add tests/Guilda.Tests package NSubstitute
dotnet add tests/Guilda.Tests package \
  Microsoft.AspNetCore.Mvc.Testing --version "10.*"
# os testes de integração sobem a API (e o banco) de verdade:
dotnet add tests/Guilda.Tests reference \
  src/Guilda.Infrastructure src/Guilda.Api
```

O `UsuarioService` recebe o `IUsuarioRepository` por injeção de dependência (Capítulos 12 e 21). Esse é o encaixe que torna o teste possível: no teste entregamos um repositório falso e o serviço não percebe a diferença. No Capítulo 21 você escreveu esse falso à mão (o `RepositorioFalso`); aqui o Moq o gera por você e ainda deixa **verificar o que foi pedido** ao repositório. Os testes do Capítulo 21 continuam valendo: os novos entram em outro arquivo, na mesma pasta.

```csharp
// tests/Guilda.Tests/UsuarioServiceMoqTests.cs
using Guilda.Application.Dtos;
using Guilda.Application.Interfaces;
using Guilda.Application.Services;
using Guilda.Domain.Entities;
using Guilda.Domain.Exceptions;
using Moq;

namespace Guilda.Tests;

public class UsuarioServiceMoqTests
{
    private readonly Mock<IUsuarioRepository> _repo = new();
    private readonly UsuarioService _servico;

    // O xUnit cria uma instância NOVA da classe para cada teste:
    // cada teste começa com um mock limpo.
    public UsuarioServiceMoqTests()
    {
        _servico = new UsuarioService(_repo.Object, TimeProvider.System);
    }

    [Fact]
    public async Task CriarAsync_EmailNovo_NormalizaEPersiste()
    {
        // Arrange
        _repo.Setup(r => r.EmailEmUsoAsync(
                "ana@guilda.dev", null, It.IsAny<CancellationToken>()))
             .ReturnsAsync(false);
        _repo.Setup(r => r.AdicionarAsync(
                It.IsAny<Usuario>(), It.IsAny<CancellationToken>()))
             .Callback<Usuario, CancellationToken>((u, _) => u.Id = 42)
             .Returns(Task.CompletedTask);                 // finge o banco

        // Act
        var dto = await _servico.CriarAsync(
            new CriarUsuarioDto("  Ana Souza ", " ANA@Guilda.dev "));

        // Assert
        Assert.Equal(
            new UsuarioDto(42, "Ana Souza", "ana@guilda.dev", true), dto);
        _repo.Verify(r => r.AdicionarAsync(
            It.Is<Usuario>(u => u.Email == "ana@guilda.dev"),
            It.IsAny<CancellationToken>()), Times.Once);
    }

    [Fact]
    public async Task CriarAsync_EmailDuplicado_LancaComCampoESemAdicionar()
    {
        _repo.Setup(r => r.EmailEmUsoAsync(
                "ana@guilda.dev", null, It.IsAny<CancellationToken>()))
             .ReturnsAsync(true);

        var erro = await Assert.ThrowsAsync<RegraDeNegocioException>(() =>
            _servico.CriarAsync(new CriarUsuarioDto("Ana", "ana@guilda.dev")));

        Assert.Equal("email", erro.Campo);
        _repo.Verify(r => r.AdicionarAsync(
            It.IsAny<Usuario>(), It.IsAny<CancellationToken>()), Times.Never);
    }

    [Theory]
    [InlineData(0, 10, 1, 10)]     // página mínima é 1
    [InlineData(3, 1000, 3, 50)]   // tamanho máximo é 50
    [InlineData(2, 0, 2, 1)]       // tamanho mínimo é 1
    public async Task ListarAsync_NormalizaAPaginacao(
        int pagina, int tamanho, int paginaEsperada, int tamanhoEsperado)
    {
        (IReadOnlyList<Usuario> Itens, int Total) vazia = ([], 0);
        _repo.Setup(r => r.ListarAsync(
                It.IsAny<ConsultaUsuarios>(), It.IsAny<CancellationToken>()))
             .ReturnsAsync(vazia);

        var resultado = await _servico.ListarAsync(
            new ConsultaUsuarios(pagina, tamanho));

        // O que o serviço PEDIU ao repositório já vem normalizado.
        _repo.Verify(r => r.ListarAsync(
            It.Is<ConsultaUsuarios>(c => c.Pagina == paginaEsperada
                                      && c.Tamanho == tamanhoEsperado),
            It.IsAny<CancellationToken>()), Times.Once);
        Assert.Equal(paginaEsperada, resultado.Pagina);
        Assert.Equal(tamanhoEsperado, resultado.Tamanho);
    }
}
```

O vocabulário do Moq, em ordem de uso:

- `new Mock<IUsuarioRepository>()` cria o dublê; `.Object` é a instância entregue ao serviço.
- `Setup(...).ReturnsAsync(valor)` define a resposta de uma chamada. Sem `Setup`, o método devolve o valor padrão (`false`, `null`, lista vazia), o que é cômodo, mas esconde esquecimentos.
- `Callback<T1, T2>(...)` executa código quando o método é chamado, recebendo os argumentos (aqui, o usuário e o token); finge o banco, que atribuiria o `Id`. Em método que devolve `Task`, termine com `.Returns(Task.CompletedTask)`.
- O `ListarAsync` devolve uma **tupla** `(Itens, Total)`: declare uma variável do tipo exato (`(IReadOnlyList<Usuario> Itens, int Total) vazia = ([], 0);`) e entregue-a ao `ReturnsAsync`.
- `Verify(..., Times.Once)` e `Times.Never` conferem **o que o serviço pediu ao repositório**: o teste do e-mail duplicado garante que nada foi adicionado.
- `It.IsAny<T>()` e `It.Is<T>(predicado)` casam argumentos de forma flexível. Os métodos do repositório exigem o `CancellationToken`, então ele aparece em todo `Setup` e `Verify` como `It.IsAny<CancellationToken>()`.

O **NSubstitute** faz o mesmo com menos cerimônia:

| Moq | NSubstitute |
|---|---|
| `new Mock<IRepo>()` e `.Object` | `Substitute.For<IRepo>()` |
| `Setup(r => r.M(x)).ReturnsAsync(v)` | `repo.M(x).Returns(v)` |
| `Verify(r => r.M(), Times.Once)` | `await repo.Received(1).M()` |
| `Times.Never` | `await repo.DidNotReceive().M()` |
| `It.IsAny<T>()` | `Arg.Any<T>()` |
| `Callback<T>(u => ...)` | `Arg.Do<T>(u => ...)` |

> [!ROSETA] Pedra de Roseta: Jasmine/Vitest e xUnit
> | Mundo TS/Angular | Mundo C#/.NET |
> |---|---|
> | `describe('X', ...)` | classe `XTests` |
> | `it('faz Y', ...)` | `[Fact] public void FazY()` |
> | `it.each([...])` (Vitest, Jest) | `[Theory]` + `[InlineData]` |
> | `beforeEach` | construtor da classe |
> | `afterEach` | `IDisposable.Dispose()` |
> | `expect(real).toBe(esperado)` | `Assert.Equal(esperado, real)` |
> | `await expect(p).rejects.toThrow()` | `await Assert.ThrowsAsync<T>(...)` |
> | `vi.fn()` / `createSpyObj` | `Mock<T>` / `Substitute.For<T>()` |
>
> Atenção à ordem no xUnit: `Assert.Equal(esperado, real)`, o contrário do `expect(real).toBe(esperado)`. Trocar os dois não quebra o teste, mas deixa a mensagem de falha mentirosa.

> [!CUIDADO] O Setup precisa casar com todos os argumentos
> O `Setup` descreve **uma chamada completa**: cite todos os argumentos, como o `It.IsAny<CancellationToken>()` acima. Com parâmetros que têm valor padrão (o `ct = default` do `IUsuarioService`, por exemplo), o comportamento depende do compilador: com o C# 12 (SDK 8), `Setup(s => s.ObterPorIdAsync(1))` falha com o erro CS0854 (uma árvore de expressão não pode omitir argumentos opcionais); o SDK 10 aceita a omissão e preenche o valor padrão. A forma portátil é sempre a mesma: passe todos.

> [!DICA] O tempo também é uma dependência
> Código que chama `DateTime.UtcNow` direto é difícil de testar, porque cada execução vê uma hora diferente. Por isso o `UsuarioService` recebe um `TimeProvider` (nativo desde o .NET 8). No teste, basta um relógio parado:
>
> ```csharp
> private sealed class RelogioFixo(DateTimeOffset agora) : TimeProvider
> {
>     public override DateTimeOffset GetUtcNow() => agora;
> }
> ```
>
> O mesmo vale para `Guid.NewGuid()` e para números aleatórios: se o resultado importa para o teste, injete a fonte.

### O repositório contra um banco de verdade

Mockar o `DbContext` é inútil: você testaria o mock, não a consulta SQL que o EF Core gera. A alternativa tentadora, o provider **InMemory**, também engana: não é relacional, não aplica índices únicos nem chaves estrangeiras e não traduz LINQ para SQL, então o teste passa e a produção quebra. A própria documentação do EF Core o desaconselha para esse fim.

O caminho recomendado é um **banco real e descartável**. Com SQLite, um banco em memória que vive enquanto a conexão estiver aberta:

```csharp
// tests/Guilda.Tests/Infra/UsuarioRepositoryTests.cs
using Guilda.Application.Dtos;
using Guilda.Domain.Entities;
using Guilda.Infrastructure.Data;
using Guilda.Infrastructure.Repositories;
using Microsoft.Data.Sqlite;
using Microsoft.EntityFrameworkCore;

namespace Guilda.Tests.Infra;

// Testa o repositório contra um SQLite REAL, só que em memória.
public sealed class UsuarioRepositoryTests : IDisposable
{
    private readonly SqliteConnection _conexao = new("DataSource=:memory:");
    private readonly GuildaDbContext _db;
    private readonly UsuarioRepository _repo;

    public UsuarioRepositoryTests()
    {
        _conexao.Open();   // o banco em memória morre com a conexão
        var opcoes = new DbContextOptionsBuilder<GuildaDbContext>()
            .UseSqlite(_conexao)
            .Options;
        _db = new GuildaDbContext(opcoes);
        _db.Database.EnsureCreated();   // traz também o seed (Ana e Bruno)
        _repo = new UsuarioRepository(_db);
    }

    [Fact]
    public async Task ListarAsync_BuscaPorNomeOuEmail_EPagina()
    {
        _db.Usuarios.AddRange(
            Novo("Marina Lopes", "marina@teste.dev"),
            Novo("Mario Dias", "mario@teste.dev"),
            Novo("Joana Reis", "joana@teste.dev"));
        await _db.SaveChangesAsync();

        var (itens, total) = await _repo.ListarAsync(
            new ConsultaUsuarios(Pagina: 1, Tamanho: 1, Busca: "mar"),
            default);

        Assert.Equal(2, total);                        // Marina e Mario
        Assert.Single(itens);
        Assert.Equal("Marina Lopes", itens[0].Nome);   // ordenado por nome
    }

    [Fact]
    public async Task EmailEmUsoAsync_IgnoraOProprioUsuario()
    {
        const string email = "ana@guilda.dev";   // Ana (Id 1) vem do seed

        Assert.True(await _repo.EmailEmUsoAsync(email, null, default));
        Assert.False(await _repo.EmailEmUsoAsync(email, 1, default));
    }

    private static Usuario Novo(string nome, string email) =>
        Usuario.Criar(nome, email, DateTime.UtcNow);

    public void Dispose()
    {
        _db.Dispose();
        _conexao.Dispose();
    }
}
```

Repare em dois detalhes. O `EnsureCreated` cria o banco pelo **modelo**, e isso inclui o seed (`HasData`) do `GuildaDbContext`: a Ana e o Bruno já estão lá. Por isso o primeiro teste escolhe uma busca ("mar") que não casa com eles, e o segundo usa o e-mail da Ana para provar a regra do `ignorarId`. E as entidades nascem pela fábrica do domínio (`Usuario.Criar`), que também normaliza nome e e-mail.

## Testes de integração com `WebApplicationFactory`

Testes de unidade provam que as peças funcionam sozinhas. Faltam as perguntas "a rota existe?", "o JSON bate?", "o `[Authorize]` está valendo?", "o erro vira `ProblemDetails`?". O `WebApplicationFactory<Program>` (pacote `Microsoft.AspNetCore.Mvc.Testing`) **sobe a sua API inteira em memória**, com pipeline, DI, controllers e EF Core, sem abrir porta de rede, e entrega um `HttpClient` conectado a ela.

Pré-requisitos: o projeto de teste referencia o da API (os comandos acima), e o `Program.cs` termina com `public partial class Program { }`, para que a classe gerada pelos *top-level statements* fique visível. Há ainda um problema que só aparece aqui: a API exige **JWT** em quase tudo, então a fábrica precisa resolver a autenticação. Três saídas, da mais fiel à mais rápida:

| Opção | Como | Quando |
|---|---|---|
| Login de verdade | o teste chama `POST /api/auth/login` e usa o token | o padrão: cobre também o `AuthController` |
| Token do `TokenService` | o teste pede o token ao contêiner de DI | quando o login não é o assunto |
| Esquema de teste | `ConfigureTestServices` troca o JwtBearer por um que aceita tudo | só para regras de autorização; esconde bugs reais |

Este capítulo usa as duas primeiras. A fábrica monta o ambiente de teste: um banco SQLite temporário, a chave JWT de teste e uma senha conhecida para os dois usuários do seed do Capítulo 23 (a Ana, `Admin`, e o Bruno, `Membro`).

```csharp
// tests/Guilda.Tests/Api/GuildaApiFactory.cs
using System.Net.Http.Headers;
using System.Net.Http.Json;
using Guilda.Application.Dtos;
using Guilda.Domain.Entities;
using Guilda.Infrastructure.Data;
using Microsoft.AspNetCore.Hosting;
using Microsoft.AspNetCore.Identity;
using Microsoft.AspNetCore.Mvc.Testing;
using Microsoft.Data.Sqlite;
using Microsoft.EntityFrameworkCore;
using Microsoft.Extensions.DependencyInjection;
using Microsoft.Extensions.Hosting;

namespace Guilda.Tests.Api;

// Sobe a API de verdade, em memória, com configuração de teste.
public class GuildaApiFactory : WebApplicationFactory<Program>
{
    public const string Admin = "ana@guilda.dev";     // Papel.Admin (seed)
    public const string Membro = "bruno@guilda.dev";  // Papel.Membro (seed)
    public const string Senha = "senha-de-teste";

    // Um banco SQLite novo (arquivo temporário) por fábrica.
    private readonly string _arquivoDb = Path.Combine(
        Path.GetTempPath(), $"guilda-teste-{Guid.NewGuid():N}.db");

    protected override void ConfigureWebHost(IWebHostBuilder builder)
    {
        // "Testing": o Program.cs só migra e dá senha em Development.
        builder.UseEnvironment("Testing");
        builder.UseSetting("ConnectionStrings:Guilda",
                           $"Data Source={_arquivoDb}");
        builder.UseSetting("Jwt:Key", "chave-so-para-testes-com-32-ou-mais!");
    }

    protected override IHost CreateHost(IHostBuilder builder)
    {
        var host = base.CreateHost(builder);

        // Prepara o banco de teste: migrations (com o seed) e uma senha
        // conhecida para os dois usuários do seed.
        using var escopo = host.Services.CreateScope();
        var db = escopo.ServiceProvider.GetRequiredService<GuildaDbContext>();
        db.Database.Migrate();

        var hasher = escopo.ServiceProvider
            .GetRequiredService<IPasswordHasher<Usuario>>();
        foreach (var u in db.Usuarios)
            u.SenhaHash = hasher.HashPassword(u, Senha);
        db.SaveChanges();

        return host;
    }

    // Faz o login de verdade e pendura o Bearer token no HttpClient.
    public async Task<HttpClient> ClienteAutenticadoAsync(string email)
    {
        var http = CreateClient();
        var resposta = await http.PostAsJsonAsync(
            "/api/auth/login", new LoginDto(email, Senha));
        resposta.EnsureSuccessStatusCode();

        var token = await resposta.Content.ReadFromJsonAsync<TokenDto>();
        http.DefaultRequestHeaders.Authorization =
            new AuthenticationHeaderValue("Bearer", token!.AccessToken);
        return http;
    }

    protected override void Dispose(bool disposing)
    {
        base.Dispose(disposing);
        SqliteConnection.ClearAllPools();   // solta o arquivo (pool)
        if (File.Exists(_arquivoDb)) File.Delete(_arquivoDb);
    }
}
```

Quatro decisões dessa fábrica:

- **Ambiente `Testing`.** O `Program.cs` só migra o banco e grava a senha de laboratório em `Development`. Aqui, a própria fábrica prepara o banco no `CreateHost`: `Migrate()` (as migrations de verdade, com o seed) e uma senha, já com hash, para cada usuário.
- **`UseSetting` sobrescreve a configuração** (`appsettings.json`) antes de o `Program.cs` ler os valores, inclusive a checagem da `Jwt:Key` logo no início dele: é assim que a API de teste usa outro banco e outra chave sem tocar nos arquivos reais.
- **Um arquivo de banco por fábrica**, apagado no `Dispose` (depois de soltar o *pool* de conexões do SQLite).
- **`ClienteAutenticadoAsync(email)`** faz o login de verdade e devolve um `HttpClient` com o `Bearer` já pendurado.

Com ela, os testes viram conversas HTTP de verdade:

```csharp
// tests/Guilda.Tests/Api/UsuariosApiTests.cs
using System.Net;
using System.Net.Http.Headers;
using System.Net.Http.Json;
using Guilda.Api.Security;
using Guilda.Application.Dtos;
using Guilda.Domain.Entities;
using Microsoft.AspNetCore.Mvc;
using Microsoft.Extensions.DependencyInjection;

namespace Guilda.Tests.Api;

public class UsuariosApiTests(GuildaApiFactory fabrica)
    : IClassFixture<GuildaApiFactory>
{
    [Fact]
    public async Task Listar_SemToken_Retorna401()
    {
        var http = fabrica.CreateClient();   // sem login

        var resposta = await http.GetAsync("/api/usuarios");

        Assert.Equal(HttpStatusCode.Unauthorized, resposta.StatusCode);
    }

    [Fact]
    public async Task Listar_ComTokenEmitidoPeloTokenService_Retorna200()
    {
        // Atalho: pede um token ao TokenService da própria API, sem login.
        using var escopo = fabrica.Services.CreateScope();
        var tokens = escopo.ServiceProvider.GetRequiredService<TokenService>();
        var token = tokens.Gerar(
            new Usuario { Id = 1, Nome = "Ana", Papel = Papel.Admin });

        var http = fabrica.CreateClient();
        http.DefaultRequestHeaders.Authorization =
            new AuthenticationHeaderValue("Bearer", token.AccessToken);

        var resposta = await http.GetAsync("/api/usuarios");

        Assert.Equal(HttpStatusCode.OK, resposta.StatusCode);
    }

    [Fact]
    public async Task Login_SenhaErrada_Retorna401()
    {
        var http = fabrica.CreateClient();

        var resposta = await http.PostAsJsonAsync("/api/auth/login",
            new LoginDto(GuildaApiFactory.Admin, "senha-errada"));

        Assert.Equal(HttpStatusCode.Unauthorized, resposta.StatusCode);
    }

    [Fact]
    public async Task Criar_EBuscar_FuncionaPontaAPonta()
    {
        var http = await fabrica.ClienteAutenticadoAsync(
            GuildaApiFactory.Membro);
        var email = $"carla-{Guid.NewGuid():N}@guilda.dev";

        var criar = await http.PostAsJsonAsync("/api/usuarios",
            new CriarUsuarioDto("Carla Dias", email));

        Assert.Equal(HttpStatusCode.Created, criar.StatusCode);
        var criado = await criar.Content.ReadFromJsonAsync<UsuarioDto>();
        Assert.Equal($"/api/usuarios/{criado!.Id}",
                     criar.Headers.Location!.AbsolutePath,
                     ignoreCase: true);   // o [controller] sai "Usuarios"

        var lista = await http.GetFromJsonAsync<PagedResult<UsuarioDto>>(
            $"/api/usuarios?busca={email}");
        Assert.Equal(1, lista!.Total);
        Assert.Equal("Carla Dias", lista.Itens[0].Nome);
    }

    [Fact]
    public async Task Criar_DadosInvalidos_Retorna400PorCampo()
    {
        var http = await fabrica.ClienteAutenticadoAsync(
            GuildaApiFactory.Membro);

        var resposta = await http.PostAsJsonAsync("/api/usuarios",
            new CriarUsuarioDto("", "isso-nao-e-email"));

        Assert.Equal(HttpStatusCode.BadRequest, resposta.StatusCode);
        var problema = await resposta.Content
            .ReadFromJsonAsync<ValidationProblemDetails>();
        Assert.Contains("Nome", problema!.Errors.Keys);
        Assert.Contains("Email", problema.Errors.Keys);
    }

    [Fact]
    public async Task Criar_EmailDuplicado_Retorna400ComErroNoCampoEmail()
    {
        var http = await fabrica.ClienteAutenticadoAsync(
            GuildaApiFactory.Membro);

        var resposta = await http.PostAsJsonAsync("/api/usuarios",
            new CriarUsuarioDto("Outra Ana", "ANA@guilda.dev"));

        // O contrato da Guilda: 400 com errors.email (e não 409).
        Assert.Equal(HttpStatusCode.BadRequest, resposta.StatusCode);
        var problema = await resposta.Content
            .ReadFromJsonAsync<ValidationProblemDetails>();
        Assert.Contains("email", problema!.Errors.Keys);
    }

    [Fact]
    public async Task Excluir_ComoMembro_Retorna403()
    {
        var http = await fabrica.ClienteAutenticadoAsync(
            GuildaApiFactory.Membro);

        var resposta = await http.DeleteAsync("/api/usuarios/2");

        Assert.Equal(HttpStatusCode.Forbidden, resposta.StatusCode);
    }
}
```

Pontos que costumam surpreender:

- **`IClassFixture<T>`** cria **uma** fábrica por classe. O xUnit roda classes diferentes em paralelo; como cada fábrica tem seu arquivo de banco, não há interferência. Dentro da mesma classe o banco é compartilhado: use dados únicos (`Guid`) e **nunca** dependa de a tabela estar vazia ou de uma ordem de execução.
- **Login de verdade ou atalho.** A maioria dos testes usa o `ClienteAutenticadoAsync`; o segundo da classe mostra o atalho: um escopo do contêiner, o `TokenService` e um `Usuario` em memória, sem passar pelo `/auth/login`. O `Membro` é o papel mais fraco, então o teste de criação prova que um usuário comum já entra.
- **O contrato inclui os erros.** O e-mail repetido é `400` com `errors.email` (e não `409`), e o `Excluir` do `Membro` é `403`, o que prova que a política do Capítulo 23 está valendo.
- **O `Location` sai com a maiúscula do controller** (`/api/Usuarios/3`, porque `[controller]` usa o nome da classe), daí o `ignoreCase: true`.
- Para trocar uma dependência da API inteira por um dublê (relógio, serviço de e-mail), sobrescreva o registro em `builder.ConfigureTestServices(services => ...)`, dentro do `ConfigureWebHost` da fábrica.

Se a produção roda SQL Server ou PostgreSQL, o SQLite cobre quase tudo, mas não tipos e funções específicos. A resposta profissional é o **Testcontainers**, biblioteca que sobe um banco real num contêiner Docker durante os testes e o descarta no fim.

## Testes de ponta a ponta com Playwright

O E2E (*end-to-end*) liga um navegador de verdade e age como uma pessoa. É o único teste que prova que **tudo junto** funciona (Angular, rota, interceptor, API e banco) e o mais caro, por isso fica para as **poucas jornadas críticas** (entrar, criar, pagar), não para cada validação de campo. O **Playwright** (da Microsoft) é a escolha mais comum; o **Cypress** é o outro nome que você ouvirá. Na pasta do `guilda-web`:

```bash
npm init playwright@latest   # cria playwright.config.ts e uma pasta de testes
npx playwright install       # baixa os navegadores usados nos testes
```

No assistente, escolha TypeScript e a pasta `e2e`. A configuração mínima, já com o servidor do Angular subindo sozinho:

```ts
// playwright.config.ts
import { defineConfig, devices } from '@playwright/test';

export default defineConfig({
  testDir: './e2e',
  fullyParallel: true,
  forbidOnly: !!process.env['CI'],   // test.only esquecido derruba o CI
  retries: process.env['CI'] ? 2 : 0,
  reporter: [['html', { open: 'never' }]],
  use: {
    baseURL: 'http://localhost:4200',
    trace: 'on-first-retry',         // grava o "filme" só se falhar
  },
  projects: [{ name: 'chromium', use: { ...devices['Desktop Chrome'] } }],
  // Sobe o Angular sozinho (a API você já deixa rodando).
  webServer: {
    command: 'npm start',
    url: 'http://localhost:4200',
    reuseExistingServer: !process.env['CI'],
  },
});
```

E os testes da jornada principal. Eles supõem a API rodando em `Development` (com o seed do Capítulo 23: a Ana e o Bruno) e as credenciais de teste em variáveis de ambiente, `E2E_EMAIL` e `E2E_SENHA` (a Ana e a senha de laboratório do Capítulo 23). Repare que o texto "Buscar" é o **rótulo** do campo da lista (o `<label>` que o Capítulo 29 pede):

```ts
// e2e/usuarios.spec.ts
import { expect, test } from '@playwright/test';

// Credenciais de TESTE, vindas do ambiente: nunca no código.
const email = process.env['E2E_EMAIL'] ?? '';
const senha = process.env['E2E_SENHA'] ?? '';

test.beforeEach(async ({ page }) => {
  await page.goto('/login');
  await page.getByLabel('E-mail').fill(email);
  await page.getByLabel('Senha').fill(senha);
  await page.getByRole('button', { name: 'Entrar' }).click();
  await expect(page).toHaveURL(/\/usuarios$/);
});

test('busca filtra a lista', async ({ page }) => {
  await page.getByLabel('Buscar').fill('bruno');

  // O Playwright espera sozinho até a asserção passar (ou estourar).
  await expect(
    page.getByRole('cell', { name: 'Bruno', exact: true }),
  ).toBeVisible();
  await expect(
    page.getByRole('cell', { name: 'Ana', exact: true }),
  ).toHaveCount(0);
});

test('cria um usuário e ele aparece na busca', async ({ page }) => {
  const sufixo = Date.now();
  const nome = `Aventureiro ${sufixo}`;

  await page.getByRole('link', { name: 'Novo usuário' }).click();
  await page.getByLabel('Nome').fill(nome);
  await page.getByLabel('E-mail').fill(`aventureiro${sufixo}@guilda.dev`);
  await page.getByRole('button', { name: 'Salvar' }).click();

  await expect(page).toHaveURL(/\/usuarios$/);
  await page.getByLabel('Buscar').fill(nome);
  await expect(page.getByRole('cell', { name: nome })).toBeVisible();
});
```

Três ideias fazem o Playwright ser agradável:

- **Localizadores por papel e rótulo** (`getByRole`, `getByLabel`). Se o teste não acha o campo pelo `label`, o leitor de tela também não acharia: acessibilidade (Capítulo 2) e testabilidade andam juntas.
- **Espera automática.** `expect(locator).toBeVisible()` repete a checagem até passar ou estourar o tempo. **Nunca** use pausas fixas como `waitForTimeout(2000)`: deixam o teste lento quando tudo vai bem e frágil quando o servidor demora.
- **Testes independentes.** Cada um faz seu login (`beforeEach`) e cria dados com sufixo único (`Date.now()`), em vez de depender do que outro deixou para trás.

Comandos úteis: `npx playwright test`, `npx playwright test --ui` (modo visual, ótimo para depurar), `npx playwright show-report` e `npx playwright codegen http://localhost:4200` (grava seus cliques e gera o código).

> [!CUIDADO] Teste flaky é pior que nenhum teste
> Um teste que às vezes passa e às vezes falha (*flaky*) ensina a equipe a ignorar o vermelho, e os testes bons perdem o valor. Causas clássicas: pausas fixas, dados compartilhados, dependência de ordem, ambiente instável. Cura: esperas por condição, dados únicos e um banco de teste **exclusivo**. Jamais aponte um E2E para o banco de produção.

> [!DICA] Isole a tela da API quando só a tela interessa
> Para testar como a interface reage a uma lista vazia ou a um erro `500`, você não precisa do backend: o Playwright intercepta a requisição e responde por conta própria.
>
> ```ts
> await page.route('**/api/usuarios*', (rota) =>
>   rota.fulfill({ json: { itens: [], total: 0, pagina: 1, tamanho: 10 } }));
> ```
>
> O teste fica rápido, determinístico e não depende de dados do banco.

## O que testar (e o que deixar em paz)

Testar tudo é impossível, e testar de qualquer jeito é pior que testar pouco. Um filtro prático:

- **Teste** regras de negócio, casos de borda, contratos de API (status, corpo, validação), fluxos críticos e todo bug que já mordeu você.
- **Não teste** o framework (o Angular já testou o `@if`), getters triviais nem detalhes de implementação que mudam toda semana.
- **Mantenha rápido**: se a suíte de unidade leva minutos, ninguém roda antes do commit.

A **cobertura** (percentual de linhas executadas pelos testes) mede o que o teste *tocou*, não o que *verificou*. Gere o relatório com `dotnet test --collect:"XPlat Code Coverage"` e `ng test --coverage` (o runner pode pedir um pacote de cobertura). Use-a como lanterna para achar o que nunca foi testado, não como meta: quando o número vira objetivo, surgem testes que executam código sem afirmar nada. No Capítulo 28 o pipeline de CI passa a rodar tudo isso a cada `push`.

## Missões práticas

> [!MISSAO] Missão 26.1 — Treino com bonecos de palha
> Pratique o ciclo vermelho, verde, refatorar com uma função pura. Crie `iniciais(nome: string): string`, que devolve as iniciais do primeiro e do último nome em maiúsculas (`'Ana Souza'` vira `'AS'`).
>
> 1. **Antes de escrever a função**, escreva o arquivo `iniciais.spec.ts` com cinco testes: nome e sobrenome; nome com vários nomes do meio (`'Maria da Silva Santos'` vira `'MS'`); nome único (`'ana'` vira `'A'`); espaços sobrando (`'  ana    souza  '`); texto vazio (`'   '` vira `''`).
> 2. Rode `ng test` e veja tudo **vermelho**. Depois implemente até ficar **verde**.
>
> **Quando terminar:** os cinco testes passam, e você viu a suíte falhar antes de ela passar. *Gabarito no Apêndice D.*

> [!MISSAO] Missão 26.2 — O duelo dos dublês
> No projeto `Guilda.Tests`, acrescente testes ao `UsuarioService`, usando Moq ou NSubstitute:
>
> 1. `AtualizarAsync` com um e-mail que **já pertence a outro usuário**: deve lançar `RegraDeNegocioException` (com `Campo` igual a `"email"`) e **não** salvar.
> 2. `AtualizarAsync` válido: copia os campos (nome sem espaços nas pontas, e-mail em minúsculas, `Ativo`) e salva uma vez.
> 3. Um `[Theory]` para `ExcluirAsync` com `true`/`false` (usuário existe ou não): só chama `RemoverAsync` do repositório quando existe, e o retorno reflete isso.
>
> **Quando terminar:** `dotnet test` fica verde. Para provar que o teste 1 vigia o que deve, apague temporariamente a verificação de e-mail no serviço e confira que ele falha; depois restaure. *Gabarito no Apêndice D.*

> [!MISSAO] Missão 26.3 — A batalha completa (desafio do chefe)
> Suba um nível na pirâmide, nos dois sentidos:
>
> 1. **Integração:** com `WebApplicationFactory`, escreva um teste que percorre o ciclo de vida de um usuário: cria (`POST`), atualiza (`PUT`, trocando nome e `Ativo`), lê (`GET`) e confere os novos valores, remove (`DELETE`, só do `Admin`: entre como a Ana) e confirma que um novo `GET` devolve `404`.
> 2. **E2E:** com Playwright, escreva dois testes: editar o nome de um usuário recém-criado e ver o novo nome na lista; e tentar criar um usuário com o e-mail de outro (por exemplo, `ana@guilda.dev`, da semente) e ver na tela, sob o campo, a mensagem de erro vinda da API.
>
> **Quando terminar:** o teste de integração passa com `dotnet test`; os testes E2E passam com `npx playwright test` (API e banco de desenvolvimento no ar); e nenhum deles usa pausa fixa nem credencial escrita no código. *Gabarito no Apêndice D.*

> [!LOOT] Loot do Capítulo 26
> - A pirâmide: muitos testes de unidade (rápidos), alguns de integração, poucos E2E (lentos e frágeis). Evite o cone de sorvete.
> - Todo teste segue Arrange, Act, Assert, e o nome conta a história: o quê, em que cenário, o que se espera.
> - Dublês (stub, fake, mock, spy) isolam a peça testada. O runner do Angular (Vitest no CLI 21+, Karma/Jasmine antes) muda só os dublês: `vi.fn()` versus `createSpy`.
> - `HttpTestingController` responde às requisições do `HttpClient` dentro do teste: `expectOne`, `flush` e `verify`. Sem `subscribe`, não há requisição.
> - No .NET: xUnit (`[Fact]`, `[Theory]`, construtor por teste) com Moq/NSubstitute; banco real descartável (SQLite em memória) em vez de InMemory; `WebApplicationFactory` para testar a API inteira, com login de verdade (ou um token do `TokenService`) para atravessar o `[Authorize]`.
> - Playwright: localizadores por papel e rótulo, espera automática, dados únicos por teste e nada de pausas fixas.
> - TDD: vermelho, verde, refatorar. Todo bug merece um teste que o reproduz.
> - Cobertura é lanterna, não meta.
>
> **Perguntas de revisão**
> 1. Por que a pirâmide é mais larga na base? O que acontece com uma suíte de testes que só tem E2E?
> 2. Qual a diferença entre `Setup` e `Verify` no Moq? Em que situação um teste deve usar `Verify(..., Times.Never)`?
> 3. Por que o provider InMemory do EF Core não é uma boa base para testar o `UsuarioRepository`, e o que usar no lugar?

## Gabarito

### Missão 26.1

```ts
// src/app/shared/iniciais.spec.ts
import { iniciais } from './iniciais';

describe('iniciais', () => {
  it('usa a inicial do primeiro e do último nome', () => {
    expect(iniciais('Ana Souza')).toBe('AS');
  });

  it('ignora os nomes do meio', () => {
    expect(iniciais('Maria da Silva Santos')).toBe('MS');
  });

  it('nome único gera uma letra só', () => {
    expect(iniciais('ana')).toBe('A');
  });

  it('ignora espaços sobrando', () => {
    expect(iniciais('  ana    souza  ')).toBe('AS');
  });

  it('texto vazio gera texto vazio', () => {
    expect(iniciais('   ')).toBe('');
  });
});
```

```ts
// src/app/shared/iniciais.ts
export function iniciais(nome: string): string {
  const partes = nome.trim().split(/\s+/).filter(Boolean);
  if (partes.length === 0) {
    return '';
  }
  const primeira = partes[0][0];
  const ultima = partes.length > 1 ? partes[partes.length - 1][0] : '';
  return (primeira + ultima).toUpperCase();
}
```

O `filter(Boolean)` descarta os pedaços vazios criados por espaços repetidos, e o `trim()` cuida das pontas. O nome único cai no ramo em que `ultima` é vazia.

### Missão 26.2

Acrescente à classe `UsuarioServiceMoqTests` (o `using Guilda.Domain.Exceptions;` e os demais já estão no arquivo):

```csharp
// tests/Guilda.Tests/UsuarioServiceMoqTests.cs  (dentro da classe)
    [Fact]
    public async Task AtualizarAsync_EmailDeOutroUsuario_LancaESemSalvar()
    {
        var ana = Usuario.Criar("Ana", "ana@guilda.dev", DateTime.UtcNow);
        ana.Id = 1;
        _repo.Setup(r => r.ObterPorIdAsync(1, It.IsAny<CancellationToken>()))
             .ReturnsAsync(ana);
        // O e-mail novo já pertence a OUTRO usuário (id diferente de 1).
        _repo.Setup(r => r.EmailEmUsoAsync(
                "bruno@guilda.dev", 1, It.IsAny<CancellationToken>()))
             .ReturnsAsync(true);

        var erro = await Assert.ThrowsAsync<RegraDeNegocioException>(() =>
            _servico.AtualizarAsync(
                1, new AtualizarUsuarioDto("Ana", "bruno@guilda.dev", true)));

        Assert.Equal("email", erro.Campo);
        _repo.Verify(r => r.SalvarAsync(It.IsAny<CancellationToken>()),
                     Times.Never);
    }

    [Fact]
    public async Task AtualizarAsync_Valido_CopiaCamposESalva()
    {
        var ana = Usuario.Criar("Ana", "ana@guilda.dev", DateTime.UtcNow);
        ana.Id = 1;
        _repo.Setup(r => r.ObterPorIdAsync(1, It.IsAny<CancellationToken>()))
             .ReturnsAsync(ana);
        _repo.Setup(r => r.EmailEmUsoAsync(
                "ana@guilda.dev", 1, It.IsAny<CancellationToken>()))
             .ReturnsAsync(false);

        var ok = await _servico.AtualizarAsync(1,
            new AtualizarUsuarioDto(" Ana Souza ", "ANA@guilda.dev", false));

        Assert.True(ok);
        Assert.Equal("Ana Souza", ana.Nome);
        Assert.False(ana.Ativo);
        _repo.Verify(r => r.SalvarAsync(It.IsAny<CancellationToken>()),
                     Times.Once);
    }

    [Theory]
    [InlineData(true)]
    [InlineData(false)]
    public async Task ExcluirAsync_SoRemoveQuandoExiste(bool existe)
    {
        var usuario = existe ? new Usuario { Id = 7 } : null;
        _repo.Setup(r => r.ObterPorIdAsync(7, It.IsAny<CancellationToken>()))
             .ReturnsAsync(usuario);

        var resultado = await _servico.ExcluirAsync(7);

        Assert.Equal(existe, resultado);
        _repo.Verify(r => r.RemoverAsync(
                It.IsAny<Usuario>(), It.IsAny<CancellationToken>()),
            existe ? Times.Once() : Times.Never());
    }
```

No primeiro teste, o `Setup` com `EmailEmUsoAsync("bruno@guilda.dev", 1, ...)` simula "esse e-mail já existe **para outro id**", e o `Verify` com `Times.Never` garante que o `SalvarAsync` não foi chamado. (O serviço do Capítulo 21 aplica o `Atualizar` na entidade *antes* de checar o e-mail, então o objeto em memória até muda; como o contexto do EF vive só durante a requisição e ninguém chama o `SalvarAsync`, nada chega ao banco. O que importa é a ausência do `SalvarAsync`.) Para provar que o teste vigia o que deve, comente a linha `await GarantirEmailLivreAsync(...)` do `AtualizarAsync`: ele passa a falhar.

### Missão 26.3

Integração: acrescente à classe `UsuariosApiTests`. Repare que o teste entra como **Admin** (o `DELETE` é só dele), e que o usuário novo não tem tarefas pendentes, então a regra da Missão 21.2 não o barra:

```csharp
// tests/Guilda.Tests/Api/UsuariosApiTests.cs  (dentro da classe)
    [Fact]
    public async Task Fluxo_Criar_Atualizar_Remover()
    {
        // Admin: só ele pode excluir (política do Capítulo 23).
        var http = await fabrica.ClienteAutenticadoAsync(
            GuildaApiFactory.Admin);
        var email = $"diego-{Guid.NewGuid():N}@guilda.dev";

        var criar = await http.PostAsJsonAsync("/api/usuarios",
            new CriarUsuarioDto("Diego Rocha", email));
        var criado = await criar.Content.ReadFromJsonAsync<UsuarioDto>();
        var url = $"/api/usuarios/{criado!.Id}";

        var put = await http.PutAsJsonAsync(url,
            new AtualizarUsuarioDto("Diego R. Souza", email, false));
        Assert.Equal(HttpStatusCode.NoContent, put.StatusCode);

        var lido = await http.GetFromJsonAsync<UsuarioDto>(url);
        Assert.Equal("Diego R. Souza", lido!.Nome);
        Assert.False(lido.Ativo);

        var delete = await http.DeleteAsync(url);
        Assert.Equal(HttpStatusCode.NoContent, delete.StatusCode);
        var depois = await http.GetAsync(url);
        Assert.Equal(HttpStatusCode.NotFound, depois.StatusCode);
    }
```

E2E, no mesmo `e2e/usuarios.spec.ts` (aproveitam o `beforeEach` de login):

```ts
test('edita o nome e a lista mostra a mudança', async ({ page }) => {
  const sufixo = Date.now();
  const nome = `Aprendiz ${sufixo}`;

  await page.getByRole('link', { name: 'Novo usuário' }).click();
  await page.getByLabel('Nome').fill(nome);
  await page.getByLabel('E-mail').fill(`aprendiz${sufixo}@guilda.dev`);
  await page.getByRole('button', { name: 'Salvar' }).click();

  await page.getByLabel('Buscar').fill(nome);
  await page
    .getByRole('row', { name: new RegExp(nome) })
    .getByRole('link', { name: 'Editar' })
    .click();
  // Espera o formulário carregar os dados antes de digitar por cima.
  await expect(page.getByLabel('Nome')).toHaveValue(nome);
  await page.getByLabel('Nome').fill(`${nome} Editado`);
  await page.getByRole('button', { name: 'Salvar' }).click();

  await page.getByLabel('Buscar').fill(`${nome} Editado`);
  await expect(
    page.getByRole('cell', { name: `${nome} Editado` }),
  ).toBeVisible();
});

test('e-mail duplicado mostra o erro vindo da API', async ({ page }) => {
  await page.getByRole('link', { name: 'Novo usuário' }).click();
  await page.getByLabel('Nome').fill('Outra Ana');
  await page.getByLabel('E-mail').fill('ana@guilda.dev');   // já existe
  await page.getByRole('button', { name: 'Salvar' }).click();

  // O erro aparece colado ao campo "email" (errors.email do servidor).
  await expect(
    page.getByText('Já existe um usuário com este e-mail.'),
  ).toBeVisible();
  await expect(page).toHaveURL(/\/usuarios\/novo$/);
});
```

O teste de integração percorre o ciclo inteiro numa única conversa HTTP. No E2E, o `getByRole('row', { name: ... })` localiza a linha da tabela pelo texto e encadeia o link "Editar" dentro dela. O `toHaveValue` espera o formulário carregar os dados antes de digitar por cima: sem ele, o `fill` pode correr na frente do `GET` e ser sobrescrito pelo `patchValue` (espera por condição, e não por tempo). No segundo teste, a mensagem vem do `ProblemDetails` `400` da API (`errors.email`) e aparece sob o campo, depois de passar pelo `aplicarErrosDoServidor` do Capítulo 24; a URL continua em `/usuarios/novo`, porque o formulário não navega quando o servidor recusa.
