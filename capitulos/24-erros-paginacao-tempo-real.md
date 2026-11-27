---
numero: 24
titulo: Erros, Paginação e Tempo Real
subtitulo: Quando o reino pede socorro, pagina o tesouro e manda corvos
---

> [!CONTO] Cartas de recusa, grimórios gigantes e corvos
> Na ponte entre os reinos, nem toda carta traz boas notícias. Uma boa chancelaria não manda "deu ruim": manda uma **carta de recusa** em formato padrão, com o motivo, o campo errado e um número de protocolo. Nenhum mensageiro precisa adivinhar.
>
> Já o grimório do reino tem dez mil páginas, e ninguém o carrega inteiro: pede-se a página sete, ordenada por nome. E quando um fato urgente acontece, a chancelaria solta **corvos** que chegam sozinhos, sem que ninguém pergunte. Erros, paginação e tempo real: o que falta para a ponte ficar completa.

## O que você vai conquistar

- Devolver erros no formato `ProblemDetails` e tratá-los em um único lugar do .NET.
- Mostrar os erros do servidor dentro do formulário reativo do Angular.
- Implementar paginação, busca com debounce e ordenação de ponta a ponta.
- Receber upload de arquivo com segurança.
- Enviar eventos em tempo real com SignalR, nos dois lados da ponte.

## ProblemDetails: o formato oficial de erro

O **ProblemDetails** (RFC 9457, sucessora da 7807) é um JSON de erro padronizado, servido com `Content-Type: application/problem+json`. Os campos: `type` (um URI que identifica o *tipo* do problema), `title` (resumo curto), `status` (o status HTTP, repetido), `detail` (explicação *desta* ocorrência), `instance` (identifica a ocorrência) e extensões livres. O ASP.NET acrescenta a extensão `traceId`.

A variante de validação, `ValidationProblemDetails`, ganha o campo `errors`, um dicionário *campo → lista de mensagens*. Estas são respostas reais da Guilda (a segunda, um e-mail repetido, sai do tratador de exceções da próxima seção):

```json
{
  "type": "https://tools.ietf.org/html/rfc9110#section-15.5.1",
  "title": "One or more validation errors occurred.",
  "status": 400,
  "errors": {
    "Nome": ["The Nome field is required."],
    "Email": ["The Email field is required."]
  },
  "traceId": "00-0e675489939bc8e1700bc1272681b4f0-5ac10877335324fd-00"
}
```

```json
{
  "type": "https://tools.ietf.org/html/rfc9110#section-15.5.1",
  "title": "Regra de negócio violada",
  "status": 400,
  "errors": { "email": ["Já existe um usuário com este e-mail."] },
  "traceId": "00-78fe878bfc1cf11a1ba7275248908523-99092ffad8ae64c3-00"
}
```

Boa parte disso sai de graça. Com `[ApiController]`, um corpo inválido gera o `400` acima sem uma linha sua. `NotFound()`, `Unauthorized()` e companhia também viram `ProblemDetails`. E com `AddProblemDetails()` mais `UseStatusCodePages()` no `Program.cs`, até respostas sem corpo (rota inexistente, `401`, `403`) saem nesse formato.

> [!DICA] O traceId é o seu número de protocolo
> Mostre o `traceId` na mensagem de erro do front (por exemplo, "Código do erro: 00-0e67..."). Quando o usuário reclamar, você procura esse código nos logs do servidor e vai direto à requisição culpada. Sem ele, é caça ao tesouro sem mapa.

## O que muda na Guilda neste capítulo

Como no Capítulo 23, tudo aqui **evolui** a solução do Capítulo 21 (com o que o 23 já acrescentou). O que muda, camada por camada:

| Camada | O que muda |
|---|---|
| `Domain` | `RegraDeNegocioException` ganha o `Campo`; as regras informam o campo |
| `Application` | `ConsultaUsuarios` e `AvatarDto` novos; `ListarAsync` recebe a consulta |
| `Infrastructure` | `UsuarioRepository.ListarAsync` ganha a ordenação |
| `Api` | `GlobalExceptionHandler`, `GuildaHub` e `AvatarController` novos; o `try/catch` do controller sai |

Nenhuma migration: o esquema do banco não muda neste capítulo.

## Um único lugar para as exceções

No Capítulo 21, o `UsuariosController` ganhou um `try/catch` por ação (dois, ou três com a Missão 21.2) e o método `RegraViolada`, tudo para traduzir `RegraDeNegocioException` em `400`. Esse cheiro de repetição é o que um **tratador global** resolve: o código de domínio só **lança** exceções com significado, e um único lugar as traduz para HTTP.

Primeiro, uma evolução pequena na exceção. No Capítulo 21 ela só levava a mensagem; agora ganha o `Campo` a que a regra se refere, para o formulário saber onde mostrar o erro. O construtor antigo continua, então nenhum `throw` do Capítulo 21 deixa de compilar:

```csharp
// src/Guilda.Domain/Exceptions/RegraDeNegocioException.cs
namespace Guilda.Domain.Exceptions;

public class RegraDeNegocioException : Exception
{
    // Novo: QUAL campo violou a regra (null = regra geral).
    public string? Campo { get; }

    public RegraDeNegocioException(string mensagem) : base(mensagem)
    {
    }

    public RegraDeNegocioException(string campo, string mensagem)
        : base(mensagem)
    {
        Campo = campo;
    }
}
```

Quem lança passa a informar o campo quando ele existe: o serviço, na regra do e-mail repetido, e o `Usuario.Atualizar`, nas regras de nome e e-mail. A regra das tarefas pendentes (Missão 21.2) continua sem campo, porque é uma regra geral:

```csharp
// src/Guilda.Application/Services/UsuarioService.cs  (trecho)
if (await _repositorio.EmailEmUsoAsync(email, ignorarId, ct))
    throw new RegraDeNegocioException(
        "email", "Já existe um usuário com este e-mail.");
```

```csharp
// src/Guilda.Domain/Entities/Usuario.cs  (trecho: Atualizar)
if (string.IsNullOrWhiteSpace(nome))
    throw new RegraDeNegocioException("nome", "O nome é obrigatório.");
if (string.IsNullOrWhiteSpace(email))
    throw new RegraDeNegocioException("email", "O e-mail é obrigatório.");
```

O tradutor é um `IExceptionHandler` (disponível a partir do .NET 8), e mora na `Api`:

```csharp
// src/Guilda.Api/Middleware/GlobalExceptionHandler.cs
using Guilda.Domain.Exceptions;
using Microsoft.AspNetCore.Diagnostics;
using Microsoft.AspNetCore.Mvc;

namespace Guilda.Api.Middleware;

public class GlobalExceptionHandler(
    IProblemDetailsService problemas,
    ILogger<GlobalExceptionHandler> log,
    IHostEnvironment env) : IExceptionHandler
{
    public async ValueTask<bool> TryHandleAsync(
        HttpContext http, Exception ex, CancellationToken ct)
    {
        ProblemDetails problema = ex switch
        {
            // Regra de um CAMPO: vira "errors", que o formulário entende.
            RegraDeNegocioException { Campo: not null } r =>
                new ValidationProblemDetails(new Dictionary<string, string[]>
                {
                    [r.Campo] = [r.Message],
                })
                {
                    Status = StatusCodes.Status400BadRequest,
                    Title = "Regra de negócio violada",
                },
            // Regra geral: o mesmo 400 que o controller do Cap. 21 devolvia.
            RegraDeNegocioException r => new ProblemDetails
            {
                Status = StatusCodes.Status400BadRequest,
                Title = "Regra de negócio violada",
                Detail = r.Message,
            },
            _ => new ProblemDetails
            {
                Status = StatusCodes.Status500InternalServerError,
                Title = "Erro inesperado. Tente novamente mais tarde.",
                // Stack trace só em desenvolvimento.
                Detail = env.IsDevelopment() ? ex.ToString() : null,
            },
        };

        if (problema.Status == StatusCodes.Status500InternalServerError)
            log.LogError(ex, "Erro não tratado em {Caminho}",
                http.Request.Path);

        http.Response.StatusCode = problema.Status!.Value;
        return await problemas.TryWriteAsync(new ProblemDetailsContext
        {
            HttpContext = http,
            ProblemDetails = problema,
            Exception = ex,
        });
    }
}
```

O `switch` tem dois ramos para a regra de negócio: com `Campo`, ela vira um `ValidationProblemDetails` (o dicionário `errors` que o formulário já entende); sem `Campo`, vira o mesmo `400` com `detail` que o controller do Capítulo 21 devolvia. Retornar `true` diz ao pipeline "eu cuidei disso". O registro tem quatro linhas:

```csharp
// src/Guilda.Api/Program.cs  (trecho; novo using: Guilda.Api.Middleware)
builder.Services.AddProblemDetails();
builder.Services.AddExceptionHandler<GlobalExceptionHandler>();
// ... depois de builder.Build(), antes de tudo no pipeline:
app.UseExceptionHandler();
app.UseStatusCodePages();
```

Com o tradutor no pipeline, o `try/catch` e o `RegraViolada` **saem** do controller, e sobra só o caminho feliz (`Excluir` fica igual ao `Atualizar`, sem o `try`):

```csharp
// src/Guilda.Api/Controllers/UsuariosController.cs  (trecho)
[HttpPost]
public async Task<ActionResult<UsuarioDto>> Criar(
    CriarUsuarioDto dto, CancellationToken ct)
{
    var criado = await _servico.CriarAsync(dto, ct);
    return CreatedAtAction(
        nameof(ObterPorId), new { id = criado.Id }, criado);
}

[HttpPut("{id:int}")]
public async Task<IActionResult> Atualizar(
    int id, AtualizarUsuarioDto dto, CancellationToken ct)
{
    var achou = await _servico.AtualizarAsync(id, dto, ct);
    return achou ? NoContent() : NotFound();
}
```

E o `404`? Continua como no Capítulo 21: o serviço devolve `null` ou `false` ("não achei" é um resultado esperado de uma consulta, não uma regra violada), e o controller traduz com `NotFound()`, que o `[ApiController]` já entrega como `ProblemDetails`. Se o seu time preferir lançar uma `NaoEncontradoException` no serviço, é só mais um ramo no `switch` do tratador.

Antes do .NET 8, ou se preferir, o mesmo resultado vinha de um *middleware* próprio, uma classe com `try { await next(context); } catch { ... }` em volta do restante do pipeline (Capítulo 19). O `IExceptionHandler` é a versão moderna do mesmo conceito. No Angular, o espelho dele é o interceptor de erro do Capítulo 16: um lugar só que reage a falhas HTTP, por exemplo mostrando um aviso para qualquer `500`.

> [!DICA] 400 ou 409 para e-mail duplicado?
> A Guilda responde `400` com `errors.email`, porque assim o front trata todo "dado recusado" do mesmo jeito, e a tabela da API do livro fica enxuta. Parte do mercado defende `409 Conflict` ("o pedido conflita com o estado atual do recurso"), que descreve melhor a duplicidade e reserva o `400` para requisição malformada. Prefira o `409` quando outros consumidores (app móvel, integrações de terceiros) precisam distinguir "dado inválido" de "já existe" sem ler o texto, ou quando a API é pública e segue a semântica do HTTP à risca. Se trocar, o estrago é pequeno: o `ProblemDetails` e o `errors` continuam iguais, e o front só passa a tratar `status === 409` além do `400`.

> [!CUIDADO] Erro inesperado não vaza detalhe
> No ramo `500`, o `Detail` só carrega o stack trace em desenvolvimento. Em produção, mensagens de exceção entregam caminhos de arquivo, trechos de SQL e nomes de tabelas a quem estiver atacando. O usuário vê um texto genérico e o `traceId`; o detalhe vai para o **log**. Só as exceções que **você** criou (a `RegraDeNegocioException`) têm mensagem segura para exibir.

## Validação nos dois lados

A validação do navegador (Capítulos 2 e 14) é conforto: dá resposta imediata. A do servidor (Capítulo 21) é a que vale, pois qualquer um contorna o front. Os dois lados precisam conversar: quando o servidor rejeita, o formulário deve mostrar o motivo **no campo certo**.

Duas particularidades do ASP.NET que o front precisa saber. Primeira: as chaves do `errors` vindas da validação de modelo saem em **PascalCase** (`"Email"`), enquanto o seu formulário usa camelCase (`email`); já as da `RegraDeNegocioException` saem como o serviço as escreveu (`"email"`). Segunda: as mensagens padrão estão em inglês. A segunda se resolve no atributo (`[Required(ErrorMessage = "Informe o nome.")]`); a primeira, no cliente, com uma função que normaliza a chave e aplica o erro ao controle:

```ts
// src/app/shared/forms/erros-servidor.ts
import { FormGroup } from '@angular/forms';
import { ProblemDetails } from '../models/problem-details';

// Copia ProblemDetails.errors para os controles do formulário e
// devolve as mensagens que não pertencem a nenhum campo.
export function aplicarErrosDoServidor(
  form: FormGroup,
  problema: ProblemDetails,
): string[] {
  const gerais: string[] = [];

  for (const [campo, mensagens] of Object.entries(problema.errors ?? {})) {
    const nome = campo.charAt(0).toLowerCase() + campo.slice(1);
    const controle = form.get(nome);

    if (controle) {
      controle.setErrors({ servidor: mensagens.join(' ') });
      controle.markAsTouched();
    } else {
      gerais.push(...mensagens);
    }
  }
  return gerais;
}
```

O componente chama a função no `error` do `subscribe`. Lembre-se: o `HttpErrorResponse` guarda o corpo da resposta em `.error`:

```ts
// src/app/features/usuarios/usuario-form.component.ts  (trecho)
salvar(): void {
  if (this.form.invalid) { this.form.markAllAsTouched(); return; }
  this.salvando.set(true);
  this.errosGerais.set([]);

  this.servico.criar(this.form.getRawValue()).subscribe({
    next: () => this.salvando.set(false),
    error: (e: HttpErrorResponse) => {
      this.salvando.set(false);
      const problema = e.error as ProblemDetails | null;
      this.errosGerais.set(
        problema?.errors
          ? aplicarErrosDoServidor(this.form, problema)
          : [problema?.title ?? 'Falha inesperada. Tente de novo.'],
      );
    },
  });
}
```

No template, o erro do servidor aparece como mais uma chave de `errors`, ao lado dos validadores locais:

```html
<input id="email" type="email" formControlName="email" />
@if (form.controls.email.touched && form.controls.email.errors; as e) {
  @if (e['email']) { <small>E-mail inválido.</small> }
  @if (e['servidor']) { <small>{{ e['servidor'] }}</small> }
}
```

Um detalhe elegante: o `setErrors` manual **some sozinho** quando o usuário edita o campo, porque o Angular reexecuta a validação e recalcula `errors` a partir dos validadores. O aviso "e-mail já cadastrado" desaparece assim que a pessoa começa a digitar outro.

## Paginação, filtro e ordenação ponta a ponta

Vamos ligar a busca com debounce do Capítulo 15 à API. O contrato é uma *query string* (parâmetros de URL) que o servidor valida:

| Parâmetro | Padrão | Observação |
|---|---|---|
| `pagina` | 1 | Começa em 1 |
| `tamanho` | 10 | O servidor impõe o máximo de 50 |
| `busca` | vazio | Nome ou e-mail contém o texto |
| `ordenarPor` | `nome` | `nome`, `email` ou `criadoEm` |
| `direcao` | `asc` | `asc` ou `desc` |

No servidor, o `ListarAsync` do Capítulo 21 recebia `pagina`, `tamanho` e `busca` soltos. Com a ordenação, são cinco argumentos, e cinco argumentos já pedem um objeto: o `record` com valores padrão é o **estado da consulta**, e mora na `Application`:

```csharp
// src/Guilda.Application/Dtos/ConsultaUsuarios.cs
namespace Guilda.Application.Dtos;

// O "estado da tela": o que o usuário está vendo agora.
public record ConsultaUsuarios(
    int Pagina = 1,
    int Tamanho = 10,
    string? Busca = null,
    string OrdenarPor = "nome",
    string Direcao = "asc");
```

A assinatura muda nas duas interfaces, no serviço, no controller e no repositório (o compilador aponta cada um), e a normalização de `pagina` e `tamanho` continua no **serviço**, como no Capítulo 21. Na interface do serviço e na do repositório:

```csharp
// src/Guilda.Application/Interfaces/IUsuarioService.cs  (trecho)
// Antes: ListarAsync(int pagina, int tamanho, string? busca, ...)
Task<PagedResult<UsuarioDto>> ListarAsync(
    ConsultaUsuarios consulta, CancellationToken ct = default);
```

```csharp
// src/Guilda.Application/Interfaces/IUsuarioRepository.cs  (trecho)
Task<(IReadOnlyList<Usuario> Itens, int Total)> ListarAsync(
    ConsultaUsuarios consulta, CancellationToken ct);
```

```csharp
// src/Guilda.Application/Services/UsuarioService.cs  (trecho)
public async Task<PagedResult<UsuarioDto>> ListarAsync(
    ConsultaUsuarios consulta, CancellationToken ct = default)
{
    // Entrada do mundo externo: normalize antes de usar.
    consulta = consulta with
    {
        Pagina = Math.Max(1, consulta.Pagina),
        Tamanho = Math.Clamp(consulta.Tamanho, 1, TamanhoMaximo),
    };

    var (itens, total) = await _repositorio.ListarAsync(consulta, ct);

    var dtos = itens.Select(u => u.ParaDto()).ToList();
    return new PagedResult<UsuarioDto>(
        dtos, total, consulta.Pagina, consulta.Tamanho);
}
```

```csharp
// src/Guilda.Api/Controllers/UsuariosController.cs  (trecho)
// GET /api/usuarios?pagina=2&tamanho=5&ordenarPor=email&direcao=desc
[HttpGet]
public async Task<ActionResult<PagedResult<UsuarioDto>>> Listar(
    [FromQuery] ConsultaUsuarios consulta, CancellationToken ct)
{
    return await _servico.ListarAsync(consulta, ct);
}
```

O repositório, ainda devolvendo a tupla do Capítulo 21, ganha a ordenação (veja `AsNoTracking` e `Skip`/`Take` no Capítulo 20):

```csharp
// src/Guilda.Infrastructure/Repositories/UsuarioRepository.cs  (trecho)
public async Task<(IReadOnlyList<Usuario> Itens, int Total)> ListarAsync(
    ConsultaUsuarios c, CancellationToken ct)
{
    var filtrada = _db.Usuarios.AsNoTracking();

    if (!string.IsNullOrWhiteSpace(c.Busca))
    {
        var padrao = $"%{c.Busca.Trim()}%";
        filtrada = filtrada.Where(u =>
            EF.Functions.Like(u.Nome, padrao) ||
            EF.Functions.Like(u.Email, padrao));
    }

    // Ordenação por lista permitida; o Id desempata.
    var desc = c.Direcao.Equals("desc", StringComparison.OrdinalIgnoreCase);
    IOrderedQueryable<Usuario> ordenada =
        (c.OrdenarPor.ToLowerInvariant(), desc) switch
    {
        ("email", false) => filtrada.OrderBy(u => u.Email),
        ("email", true) => filtrada.OrderByDescending(u => u.Email),
        ("criadoem", false) => filtrada.OrderBy(u => u.CriadoEm),
        ("criadoem", true) => filtrada.OrderByDescending(u => u.CriadoEm),
        (_, true) => filtrada.OrderByDescending(u => u.Nome),
        _ => filtrada.OrderBy(u => u.Nome),
    };
    ordenada = ordenada.ThenBy(u => u.Id);

    var total = await filtrada.CountAsync(ct);
    var itens = await ordenada
        .Skip((c.Pagina - 1) * c.Tamanho)
        .Take(c.Tamanho)
        .ToListAsync(ct);

    return (itens, total);
}
```

Os testes do Capítulo 21 acompanham a assinatura nova, e o compilador mostra onde. O teste de limites passa a montar a consulta, e o `RepositorioFalso` implementa o método novo:

```csharp
// tests/Guilda.Tests/UsuarioServiceTests.cs  (trechos alterados)
var resultado = await servico.ListarAsync(
    new ConsultaUsuarios(Pagina: 0, Tamanho: 9999));

// ... e, dentro do RepositorioFalso:
public Task<(IReadOnlyList<Usuario> Itens, int Total)> ListarAsync(
    ConsultaUsuarios c, CancellationToken ct)
{
    var pagina1 = _itens.Skip((c.Pagina - 1) * c.Tamanho).Take(c.Tamanho);
    return Task.FromResult(((IReadOnlyList<Usuario>)pagina1.ToList(),
        _itens.Count));
}
```

Cada decisão ali evita um problema real:

- **Sanitize os números.** `tamanho=1000000` sobrecarregaria o servidor. O serviço corrige a consulta, e o resultado devolve `pagina` e `tamanho` *efetivos* (os já corrigidos), que o front deve obedecer.
- **Desempate com o `Id`.** Se vários usuários têm o mesmo nome, o banco pode ordená-los de forma diferente a cada consulta, e a página 2 repete ou pula gente. Sempre termine a ordenação com uma coluna única.
- **Ordenação por lista permitida.** A string `ordenarPor` vem do usuário: nunca a entregue direto a um `OrderBy` dinâmico. Aqui, qualquer valor fora da lista cai em `nome`.
- **`EF.Functions.Like`.** Em SQLite e SQL Server a comparação costuma ignorar maiúsculas (`ANA` acha `Ana`). Mas `%` e `_` digitados pelo usuário viram curingas, e em aplicações de produção você deve escapá-los.
- **Duas consultas**: o `COUNT` para o total e a página em si.

> [!CUIDADO] Offset não é para sempre
> `Skip/Take` (paginação por *offset*) é simples e ótimo para "página N de M". Mas pular um milhão de linhas custa caro, e se alguém inserir registros entre uma página e outra o usuário vê itens repetidos. Para feeds infinitos e tabelas enormes, use paginação por **cursor** (*keyset*): "me dê os 10 seguintes ao último `Id` que vi".

No Angular, estenda o `listar` do Capítulo 16 com um quarto parâmetro, a ordenação (os três primeiros e o `buscar` do Capítulo 15 continuam funcionando), e dê um nome ao *estado da tela*:

```ts
// src/app/features/usuarios/usuario.service.ts  (trecho)
export type CampoOrdem = 'nome' | 'email' | 'criadoEm';
export interface Ordem { campo: CampoOrdem; direcao: 'asc' | 'desc'; }

export interface ConsultaUsuarios {
  pagina: number;
  tamanho: number;
  busca?: string;
  ordem?: Ordem;
}

listar(
  pagina = 1,
  tamanho = 10,
  busca = '',
  ordem?: Ordem,
): Observable<PagedResult<Usuario>> {
  let params = new HttpParams()
    .set('pagina', pagina)
    .set('tamanho', tamanho);
  if (busca.trim()) params = params.set('busca', busca.trim());
  if (ordem) {
    params = params
      .set('ordenarPor', ordem.campo)
      .set('direcao', ordem.direcao);
  }
  return this.http.get<PagedResult<Usuario>>(this.url, { params });
}
```

E o componente guarda **tudo o que o usuário está vendo** em um único signal, `consulta`. Qualquer mudança nele (nova página, nova busca, nova ordenação) dispara uma nova requisição, e o `switchMap` cancela a anterior:

```ts
// src/app/features/usuarios/usuario-lista.component.ts  (trecho)
consulta = signal<ConsultaUsuarios>({ pagina: 1, tamanho: 10 });

resultado = toSignal(
  toObservable(this.consulta).pipe(
    tap(() => this.carregando.set(true)),
    switchMap((c) =>
      this.servico.listar(c.pagina, c.tamanho, c.busca, c.ordem).pipe(
        catchError(() => { this.erro.set(true); return of(null); }),
      ),
    ),
    tap(() => this.carregando.set(false)),
  ),
  { initialValue: null },
);

constructor() {
  this.busca.valueChanges
    .pipe(debounceTime(300), distinctUntilChanged(), takeUntilDestroyed())
    .subscribe((busca) =>
      this.consulta.update((c) => ({ ...c, busca, pagina: 1 })));
}
```

O `debounceTime(300)` espera o usuário parar de digitar; o `distinctUntilChanged()` ignora texto repetido; e o `pagina: 1` impede o clássico "busquei 'ana' estando na página 5 e recebi uma página vazia". O componente completo, com a tabela e os botões, está na Missão 24.3.

> [!DICA] Estado da tela em um objeto só
> Quando página, busca e ordenação vivem em um único `consulta`, ligar isso à URL (`?pagina=2&busca=ana`, via `ActivatedRoute`) vira trivial, e o botão "voltar" do navegador passa a funcionar como o usuário espera.

## Upload de arquivos

JSON não é feito para binário (em Base64 o arquivo incha cerca de 33%). Arquivos viajam em `multipart/form-data`, e no ASP.NET chegam como `IFormFile`. O nome do parâmetro precisa casar com o nome do campo enviado:

```csharp
// src/Guilda.Application/Dtos/AvatarDto.cs
namespace Guilda.Application.Dtos;

public record AvatarDto(string Arquivo);
```

```csharp
// src/Guilda.Api/Controllers/AvatarController.cs
using System.Security.Claims;
using Guilda.Application.Dtos;
using Microsoft.AspNetCore.Authorization;
using Microsoft.AspNetCore.Mvc;

namespace Guilda.Api.Controllers;

[ApiController]
[Route("api/usuarios/{usuarioId:int}/avatar")]
[Authorize]
public class AvatarController(IWebHostEnvironment env) : ControllerBase
{
    private const long LimiteBytes = 2 * 1024 * 1024; // 2 MB

    // Assinatura ("magic bytes") do início de cada formato aceito.
    private static readonly Dictionary<string, byte[]> Assinaturas = new()
    {
        [".png"] = [0x89, 0x50, 0x4E, 0x47],
        [".jpg"] = [0xFF, 0xD8, 0xFF],
    };

    [HttpPost]
    [RequestSizeLimit(3 * 1024 * 1024)]
    public async Task<ActionResult<AvatarDto>> Enviar(
        int usuarioId, IFormFile arquivo, CancellationToken ct)
    {
        // Só o próprio usuário (ou um Admin) troca o avatar.
        if (!User.IsInRole("Admin") &&
            User.FindFirstValue("sub") != usuarioId.ToString())
            return Forbid();

        if (arquivo.Length is 0 or > LimiteBytes)
            return Problem(statusCode: 400,
                title: "Arquivo vazio ou maior que 2 MB.");

        // Só a extensão vem do cliente; o nome final é nosso.
        var ext = Path.GetExtension(arquivo.FileName).ToLowerInvariant();
        if (ext == ".jpeg") ext = ".jpg";
        if (!Assinaturas.TryGetValue(ext, out var assinatura))
            return Problem(statusCode: 400,
                title: "Envie uma imagem PNG ou JPG.");

        await using var entrada = arquivo.OpenReadStream();
        var inicio = new byte[assinatura.Length];
        var lidos = await entrada.ReadAsync(inicio, ct);
        if (lidos < inicio.Length || !inicio.AsSpan().SequenceEqual(assinatura))
            return Problem(statusCode: 400,
                title: "O conteúdo não corresponde à extensão.");

        var pasta = Path.Combine(env.ContentRootPath, "uploads");
        Directory.CreateDirectory(pasta);
        var nome = $"avatar-{usuarioId}{ext}";

        entrada.Position = 0;
        await using var saida = System.IO.File.Create(
            Path.Combine(pasta, nome));
        await entrada.CopyToAsync(saida, ct);

        return new AvatarDto(nome);
    }
}
```

No Angular, o arquivo vai dentro de um `FormData`. Com `reportProgress` e `observe: 'events'`, o `HttpClient` emite eventos de progresso do envio:

```ts
// src/app/features/usuarios/avatar.service.ts  (trecho)
enviar(usuarioId: number, arquivo: File): Observable<HttpEvent<AvatarDto>> {
  const dados = new FormData();
  dados.append('arquivo', arquivo, arquivo.name); // = parâmetro do C#

  // Não defina Content-Type: o navegador põe o "boundary" sozinho.
  return this.http.post<AvatarDto>(
    `${environment.apiUrl}/usuarios/${usuarioId}/avatar`,
    dados,
    { reportProgress: true, observe: 'events' },
  );
}

// no componente, ao escolher o arquivo no <input type="file">:
aoEscolher(evento: Event): void {
  const arquivo = (evento.target as HTMLInputElement).files?.[0];
  if (!arquivo) return;
  this.avatars.enviar(this.usuarioId(), arquivo).subscribe((ev) => {
    if (ev.type === HttpEventType.UploadProgress && ev.total) {
      this.progresso.set(Math.round((100 * ev.loaded) / ev.total));
    }
  });
}
```

> [!CUIDADO] Todo upload é entrada hostil
> O servidor confere **tudo**, porque nada que vem do cliente é confiável. (1) Limite de tamanho. (2) Extensão numa lista permitida **e** conteúdo conferido (os primeiros bytes, as *magic bytes*): `ContentType` e extensão são declarados pelo cliente, e mentem. (3) O nome do arquivo gravado é gerado por você: usar o `FileName` do cliente no caminho abre a porta para `../../`. (4) Guarde fora das pastas públicas (ou sirva por um endpoint autorizado). (5) Cheque o dono: sem o `if` do início, qualquer usuário trocaria o avatar de outro. Em produção, prefira armazenamento em nuvem e, para arquivos de terceiros, antivírus.

## Tempo real com SignalR

No HTTP comum, o servidor só fala quando o cliente pergunta. Para avisar o cliente de um evento ("novo usuário na Guilda!"), você tem três caminhos: *polling* (o cliente pergunta de tempos em tempos: simples, desperdiça requisições), *Server-Sent Events* (o servidor empurra, mas só em um sentido) ou **WebSocket**, uma conexão persistente em que os dois lados falam quando quiserem. O **SignalR** é a biblioteca do ASP.NET que abstrai isso: usa WebSocket e, se o ambiente não permitir, cai para alternativas, sem você mudar o código.

Do lado do servidor, o **hub** é a "sala" onde clientes se conectam. Ele expõe métodos que o cliente chama e envia mensagens aos clientes:

```csharp
// src/Guilda.Api/Hubs/GuildaHub.cs
using Microsoft.AspNetCore.Authorization;
using Microsoft.AspNetCore.SignalR;

namespace Guilda.Api.Hubs;

[Authorize]
public class GuildaHub : Hub
{
    // O cliente chama: connection.invoke('EnviarMensagem', texto)
    public Task EnviarMensagem(string texto)
        => Clients.All.SendAsync(
            "mensagemRecebida", Context.User?.Identity?.Name, texto);
}
```

```csharp
// src/Guilda.Api/Program.cs  (trecho; novo using: Guilda.Api.Hubs)
builder.Services.AddSignalR();
// ... depois de UseAuthorization():
app.MapHub<GuildaHub>("/hubs/guilda");
```

Para avisar os navegadores quando alguém é cadastrado, o `UsuariosController` do Capítulo 21 recebe o `IHubContext<GuildaHub>` (o hub visto de fora de um hub) e o usa depois de gravar:

```csharp
// src/Guilda.Api/Controllers/UsuariosController.cs  (trecho; novos usings:
// Guilda.Api.Hubs e Microsoft.AspNetCore.SignalR)
private readonly IUsuarioService _servico;
private readonly IHubContext<GuildaHub> _hub;

public UsuariosController(
    IUsuarioService servico, IHubContext<GuildaHub> hub)
{
    _servico = servico;
    _hub = hub;
}

[HttpPost]
public async Task<ActionResult<UsuarioDto>> Criar(
    CriarUsuarioDto dto, CancellationToken ct)
{
    var criado = await _servico.CriarAsync(dto, ct);

    // Avisa todos os clientes conectados ao hub.
    await _hub.Clients.All.SendAsync("usuarioCriado", criado, ct);

    return CreatedAtAction(
        nameof(ObterPorId), new { id = criado.Id }, criado);
}
```

Duas peças de configuração aparecem aqui. A primeira é a **autenticação**: o WebSocket do navegador não deixa definir o cabeçalho `Authorization`, então o SignalR manda o token na query string (`?access_token=...`), e o JwtBearer precisa ser ensinado a lê-lo naquele caminho. A segunda é o CORS: a negociação do SignalR usa credenciais, então a política precisa de `AllowCredentials()` e de **origens explícitas** (a que você já tem no Capítulo 23):

```csharp
// src/Guilda.Api/Program.cs  (trecho, dentro de AddJwtBearer)
o.Events = new JwtBearerEvents
{
    OnMessageReceived = ctx =>
    {
        var token = ctx.Request.Query["access_token"];
        if (!string.IsNullOrEmpty(token) &&
            ctx.HttpContext.Request.Path.StartsWithSegments("/hubs"))
            ctx.Token = token;
        return Task.CompletedTask;
    },
};
```

No Angular, o pacote `@microsoft/signalr` traz o cliente. Envolva-o em um serviço e transforme os callbacks em **Observables**, o idioma do resto da aplicação:

```ts
// src/app/core/tempo-real/guilda-hub.service.ts  (trecho)
@Injectable({ providedIn: 'root' })
export class GuildaHubService {
  private auth = inject(AuthService);
  private conexao: HubConnection | null = null;

  private readonly criados = new Subject<Usuario>();
  readonly usuarioCriado$ = this.criados.asObservable();

  async conectar(): Promise<void> {
    if (this.conexao?.state === HubConnectionState.Connected) return;

    const conexao = new HubConnectionBuilder()
      .withUrl(environment.hubUrl, {
        accessTokenFactory: () => this.auth.token ?? '',
      })
      .withAutomaticReconnect()
      .build();

    // O nome tem de ser o mesmo do SendAsync no servidor.
    conexao.on('usuarioCriado', (u: Usuario) => this.criados.next(u));

    await conexao.start();
    this.conexao = conexao;
  }

  async enviar(texto: string): Promise<void> {
    await this.conexao?.invoke('EnviarMensagem', texto);
  }

  async desconectar(): Promise<void> {
    await this.conexao?.stop();
    this.conexao = null;
  }
}
```

(O `environment.hubUrl` é uma propriedade nova: `'https://localhost:5001/hubs/guilda'`, repare que fica fora do prefixo `/api`.) O componente se inscreve como em qualquer Observable, e `withAutomaticReconnect()` cuida de reconectar se a rede cair. Num cenário com vários servidores atrás de um balanceador, o SignalR precisa de um *backplane* (por exemplo, Redis) ou de um serviço gerenciado para que todos os servidores alcancem todos os clientes: assunto de produção, não de estudo.

> [!DICA] Nem tudo precisa ser tempo real
> SignalR custa conexões abertas e complexidade. Para um CRUD comum, a lista que recarrega ao navegar basta. Reserve o tempo real para o que **perde valor** se chegar atrasado: notificações, chat, painéis ao vivo, progresso de tarefas longas.

> [!ROSETA] Pedra de Roseta: os dois lados de cada conceito
> Cada peça deste capítulo tem um espelho do outro lado da ponte:
>
> | Mundo TS/Angular | Mundo C#/.NET |
> |---|---|
> | `interface ProblemDetails` | `ProblemDetails`, `ValidationProblemDetails` |
> | Interceptor de erro (`catchError`) | `IExceptionHandler` ou middleware de exceções |
> | `HttpParams` + `PagedResult<T>` | `[FromQuery] ConsultaUsuarios` + `PagedResult<T>` |
> | `FormData` + `File` | `multipart/form-data` + `IFormFile` |
> | `HubConnection` e `Subject<T>` | `Hub`, `IHubContext<T>` e `SendAsync` |

## Missões práticas

> [!MISSAO] Missão 24.1 — Um só lugar para os erros
> Evolua o `Guilda.Api` do Capítulo 21: acrescente o `Campo` à `RegraDeNegocioException`, crie o `GlobalExceptionHandler` e registre-o, faça o serviço informar o campo `email` na regra do e-mail repetido e **apague** o `try/catch` e o `RegraViolada` do `UsuariosController`. Crie também um endpoint de laboratório que lance `InvalidOperationException("boom")`.
>
> **Quando terminar:** (1) `POST /api/usuarios` (com token) com um e-mail já cadastrado responde `400`, `Content-Type: application/problem+json`, com `errors.email`, `title` e `traceId`; (2) se você fez a Missão 21.2, `DELETE /api/usuarios/1` (a Ana tem tarefas pendentes) responde `400` com `detail` e **sem** `errors`; (3) o endpoint de laboratório responde `500` com título genérico; (4) em `Development` o `detail` traz a exceção, e em `Production` **não** traz, e o log do servidor registra a exceção; (5) o `UsuariosController` não tem mais nenhum `try`. *Gabarito no Apêndice D.*

> [!MISSAO] Missão 24.2 — O servidor reclama, o formulário mostra
> No `guilda-web`, faça o formulário de cadastro mostrar os erros do servidor: validação de campos e e-mail duplicado (ambos `400`, com o campo no `errors`). Crie `aplicarErrosDoServidor` e use-a no `error` do `subscribe`. Mensagens sem campo correspondente aparecem no alto do formulário.
>
> **Quando terminar:** (1) enviar o formulário com o e-mail de um usuário existente mostra "Já existe um usuário com este e-mail." logo abaixo do campo `email`; (2) o erro some ao editar o campo; (3) um erro `500` mostra o `title` do servidor no alto; (4) com a API desligada, o usuário vê uma mensagem amigável, não uma tela quebrada. *Gabarito no Apêndice D.*

> [!MISSAO] Missão 24.3 — A lista viva da Guilda (desafio do chefe)
> Monte a tela de usuários ponta a ponta: `GET /usuarios?pagina=&tamanho=&busca=&ordenarPor=&direcao=` no servidor e, no Angular, a tabela com busca (debounce de 300 ms), botões Anterior/Próxima, ordenação por nome e e-mail e a mensagem "Nenhum usuário encontrado". Some o SignalR: quando alguém cadastra um usuário, a lista de todos os navegadores abertos se recarrega.
>
> **Quando terminar:** (1) digitar rápido na busca dispara **uma** requisição após a pausa (confira na aba Network); (2) buscar volta para a página 1; (3) "Próxima" some na última página; (4) com 25 usuários e `tamanho=10`, a página 3 tem 5 itens; (5) dois navegadores abertos: cadastrar em um atualiza a tabela do outro sem F5. *Gabarito no Apêndice D.*

> [!LOOT] Loot do Capítulo 24
> - Erros no padrão `ProblemDetails` (RFC 9457): `type`, `title`, `status`, `detail`, `traceId`; validação ganha `errors`.
> - O domínio **lança** a `RegraDeNegocioException` (que agora pode levar o `Campo`); um `IExceptionHandler` a traduz para HTTP em um lugar só, e o `try/catch` do controller sai. Erro inesperado nunca vaza detalhe em produção.
> - Validação do front é conforto, a do servidor vale. As chaves de `errors` chegam em PascalCase: normalize no cliente; `setErrors` some quando o usuário edita.
> - Paginação: sanitize `pagina` e `tamanho`, ordene por lista permitida e desempate pelo `Id`. Offset serve para "página N"; cursor, para feeds.
> - Um signal `consulta` + `toObservable` + `switchMap` + `debounceTime` forma a lista reativa; busca nova volta à página 1.
> - Upload: `multipart/form-data`, `IFormFile`, limite de tamanho, conferência de conteúdo, nome gerado por você, checagem de dono.
> - SignalR: hub + `IHubContext` no servidor, `@microsoft/signalr` no cliente, token por `access_token`, `AllowCredentials()` com origens explícitas.
>
> **Perguntas de revisão**
> 1. Por que o servidor devolve `traceId` e não a mensagem da exceção em um erro `500`?
> 2. Por que ordenar por `Nome` sem um desempate pode fazer a página 2 repetir itens da página 1?
> 3. Por que o navegador não consegue enviar o cabeçalho `Authorization` no WebSocket, e como o SignalR contorna isso?

## Gabarito

### Missão 24.1

A `RegraDeNegocioException` com `Campo`, o `"email"` no serviço, o `GlobalExceptionHandler` e as quatro linhas do `Program.cs` são os do capítulo. Falta a limpeza do controller (o `Excluir` perde o `try/catch`, como o `Criar` e o `Atualizar`) e o endpoint de laboratório:

```csharp
// src/Guilda.Api/Controllers/UsuariosController.cs  (trecho)
[HttpDelete("{id:int}")]
[Authorize(Roles = "Admin")]
public async Task<IActionResult> Excluir(int id, CancellationToken ct)
{
    var achou = await _servico.ExcluirAsync(id, ct);
    return achou ? NoContent() : NotFound();
}
```

```csharp
// src/Guilda.Api/Controllers/LabController.cs  (só para o laboratório)
using Microsoft.AspNetCore.Authorization;
using Microsoft.AspNetCore.Mvc;

namespace Guilda.Api.Controllers;

[ApiController]
[AllowAnonymous]
[Route("api/lab")]
public class LabController : ControllerBase
{
    [HttpGet("erro")]
    public IActionResult Erro() => throw new InvalidOperationException("boom");
}
```

Para alternar o ambiente:

```bash
ASPNETCORE_ENVIRONMENT=Production dotnet run --project src/Guilda.Api
```

```powershell
$env:ASPNETCORE_ENVIRONMENT = "Production"; dotnet run --project src/Guilda.Api
```

Em `Production`, `/api/lab/erro` responde `500` com `"title": "Erro inesperado. Tente novamente mais tarde."` e **sem** `detail`; o `LogError` do handler imprime a exceção no console. Em `Development`, o `detail` traz o stack trace. Com o token da Ana, `POST /api/usuarios` com `{"nome":"Outra","email":"ANA@guilda.dev"}` responde `400` com `"errors": { "email": [...] }`, e `DELETE /api/usuarios/1` responde `400` com `detail` e sem `errors` (regra geral, sem campo).

### Missão 24.2

```ts
// src/app/shared/forms/erros-servidor.ts
import { FormGroup } from '@angular/forms';
import { ProblemDetails } from '../models/problem-details';

export function aplicarErrosDoServidor(
  form: FormGroup,
  problema: ProblemDetails,
): string[] {
  const gerais: string[] = [];

  for (const [campo, mensagens] of Object.entries(problema.errors ?? {})) {
    const nome = campo.charAt(0).toLowerCase() + campo.slice(1);
    const controle = form.get(nome);

    if (controle) {
      controle.setErrors({ servidor: mensagens.join(' ') });
      controle.markAsTouched();
    } else {
      gerais.push(...mensagens);
    }
  }
  return gerais;
}
```

```ts
// src/app/features/usuarios/usuario-form.component.ts
import { HttpErrorResponse } from '@angular/common/http';
import { Component, inject, signal } from '@angular/core';
import { FormBuilder, ReactiveFormsModule, Validators } from '@angular/forms';
import { aplicarErrosDoServidor } from '../../shared/forms/erros-servidor';
import { ProblemDetails } from '../../shared/models/problem-details';
import { UsuarioService } from './usuario.service';

@Component({
  selector: 'app-usuario-form',
  imports: [ReactiveFormsModule],
  template: `
    <form [formGroup]="form" (ngSubmit)="salvar()">
      @for (msg of errosGerais(); track msg) {
        <p role="alert">{{ msg }}</p>
      }

      <label for="nome">Nome</label>
      <input id="nome" formControlName="nome" />
      @if (form.controls.nome.touched && form.controls.nome.errors; as e) {
        @if (e['required']) { <small>Informe o nome.</small> }
        @if (e['servidor']) { <small>{{ e['servidor'] }}</small> }
      }

      <label for="email">E-mail</label>
      <input id="email" type="email" formControlName="email" />
      @if (form.controls.email.touched && form.controls.email.errors; as e) {
        @if (e['email']) { <small>E-mail inválido.</small> }
        @if (e['servidor']) { <small>{{ e['servidor'] }}</small> }
      }

      <button type="submit" [disabled]="salvando()">Salvar</button>
    </form>
  `,
})
export class UsuarioFormComponent {
  private fb = inject(FormBuilder);
  private servico = inject(UsuarioService);

  salvando = signal(false);
  errosGerais = signal<string[]>([]);

  form = this.fb.nonNullable.group({
    nome: ['', [Validators.required, Validators.minLength(2)]],
    email: ['', [Validators.required, Validators.email]],
  });

  salvar(): void {
    if (this.form.invalid) {
      this.form.markAllAsTouched();
      return;
    }
    this.salvando.set(true);
    this.errosGerais.set([]);

    this.servico.criar(this.form.getRawValue()).subscribe({
      next: () => this.salvando.set(false),
      error: (e: HttpErrorResponse) => {
        this.salvando.set(false);
        const problema = e.error as ProblemDetails | null;

        if (problema?.errors) {
          this.errosGerais.set(aplicarErrosDoServidor(this.form, problema));
        } else {
          this.errosGerais.set([
            problema?.title ?? 'Falha inesperada. Tente de novo.',
          ]);
        }
      },
    });
  }
}
```

Com a API desligada, `e.error` não é um `ProblemDetails` (é um evento de erro de rede): o `problema?.title ?? ...` cai na mensagem amigável. O e-mail duplicado também chega como `400` com `errors: { email: [...] }` (a chave minúscula vem do `Campo` que o serviço informou; as chaves da validação de modelo vêm em PascalCase, e a função normaliza as duas), e a função aplica a mensagem no controle `email`, onde ela some assim que o usuário edita o campo.

### Missão 24.3

```ts
// src/app/features/usuarios/usuario-lista.component.ts
import { Component, computed, inject, signal } from '@angular/core';
import {
  takeUntilDestroyed,
  toObservable,
  toSignal,
} from '@angular/core/rxjs-interop';
import { FormControl, ReactiveFormsModule } from '@angular/forms';
import {
  catchError,
  debounceTime,
  distinctUntilChanged,
  of,
  switchMap,
  tap,
} from 'rxjs';
import { GuildaHubService } from '../../core/tempo-real/guilda-hub.service';
import {
  CampoOrdem,
  ConsultaUsuarios,
  UsuarioService,
} from './usuario.service';

@Component({
  selector: 'app-usuario-lista',
  imports: [ReactiveFormsModule],
  template: `
    <input type="search" [formControl]="busca"
           placeholder="Buscar por nome ou e-mail" />

    @if (carregando()) { <p>Carregando...</p> }
    @if (erro()) {
      <p role="alert">Não foi possível carregar. Tente de novo.</p>
    }

    @if (resultado(); as r) {
      <table>
        <caption>Usuários da Guilda</caption>
        <thead>
          <tr>
            <th scope="col">ID</th>
            <th scope="col">
              <button type="button" (click)="ordenar('nome')">Nome</button>
            </th>
            <th scope="col">
              <button type="button" (click)="ordenar('email')">E-mail</button>
            </th>
          </tr>
        </thead>
        <tbody>
          @for (u of r.itens; track u.id) {
            <tr>
              <td>{{ u.id }}</td><td>{{ u.nome }}</td><td>{{ u.email }}</td>
            </tr>
          } @empty {
            <tr><td colspan="3">Nenhum usuário encontrado.</td></tr>
          }
        </tbody>
      </table>

      <nav aria-label="Paginação">
        <button type="button" (click)="irPara(r.pagina - 1)"
                [disabled]="r.pagina <= 1">Anterior</button>
        <span>Página {{ r.pagina }} de {{ totalPaginas() }}</span>
        <button type="button" (click)="irPara(r.pagina + 1)"
                [disabled]="r.pagina >= totalPaginas()">Próxima</button>
      </nav>
    }
  `,
})
export class UsuarioListaComponent {
  private servico = inject(UsuarioService);
  private hub = inject(GuildaHubService);

  busca = new FormControl('', { nonNullable: true });
  carregando = signal(false);
  erro = signal(false);
  consulta = signal<ConsultaUsuarios>({ pagina: 1, tamanho: 10 });

  resultado = toSignal(
    toObservable(this.consulta).pipe(
      tap(() => {
        this.carregando.set(true);
        this.erro.set(false);
      }),
      switchMap((c) =>
        this.servico.listar(c.pagina, c.tamanho, c.busca, c.ordem).pipe(
          catchError(() => {
            this.erro.set(true);
            return of(null);
          }),
        ),
      ),
      tap(() => this.carregando.set(false)),
    ),
    { initialValue: null },
  );

  totalPaginas = computed(() => {
    const r = this.resultado();
    return r ? Math.max(1, Math.ceil(r.total / r.tamanho)) : 1;
  });

  constructor() {
    this.busca.valueChanges
      .pipe(debounceTime(300), distinctUntilChanged(), takeUntilDestroyed())
      .subscribe((busca) =>
        this.consulta.update((c) => ({ ...c, busca, pagina: 1 })),
      );

    // Tempo real: um novo objeto no signal força uma nova requisição.
    void this.hub.conectar();
    this.hub.usuarioCriado$
      .pipe(takeUntilDestroyed())
      .subscribe(() => this.consulta.update((c) => ({ ...c })));
  }

  irPara(pagina: number): void {
    this.consulta.update((c) => ({ ...c, pagina }));
  }

  ordenar(campo: CampoOrdem): void {
    this.consulta.update((c) => ({
      ...c,
      ordem: {
        campo,
        direcao:
          c.ordem?.campo === campo && c.ordem.direcao === 'asc'
            ? 'desc'
            : 'asc',
      },
      pagina: 1,
    }));
  }
}
```

No servidor, a `ConsultaUsuarios`, o `ListarAsync` do repositório e o hub são os do capítulo. O `UsuariosController` fica assim, somando o que os Capítulos 21, 23 e 24 trouxeram (`[Authorize]`, o `Excluir` só para `Admin`, a consulta, o aviso ao hub e nenhum `try/catch`):

```csharp
// src/Guilda.Api/Controllers/UsuariosController.cs  (versão final)
using Guilda.Api.Hubs;
using Guilda.Application.Dtos;
using Guilda.Application.Interfaces;
using Microsoft.AspNetCore.Authorization;
using Microsoft.AspNetCore.Mvc;
using Microsoft.AspNetCore.SignalR;

namespace Guilda.Api.Controllers;

[ApiController]
[Route("api/[controller]")]
[Authorize]
public class UsuariosController : ControllerBase
{
    private readonly IUsuarioService _servico;
    private readonly IHubContext<GuildaHub> _hub;

    public UsuariosController(
        IUsuarioService servico, IHubContext<GuildaHub> hub)
    {
        _servico = servico;
        _hub = hub;
    }

    // GET /api/usuarios?pagina=1&tamanho=10&busca=ana&ordenarPor=nome
    [HttpGet]
    public async Task<ActionResult<PagedResult<UsuarioDto>>> Listar(
        [FromQuery] ConsultaUsuarios consulta, CancellationToken ct)
    {
        return await _servico.ListarAsync(consulta, ct);
    }

    // GET /api/usuarios/1
    [HttpGet("{id:int}")]
    public async Task<ActionResult<UsuarioDto>> ObterPorId(
        int id, CancellationToken ct)
    {
        var usuario = await _servico.ObterPorIdAsync(id, ct);
        return usuario is null ? NotFound() : usuario;
    }

    // POST /api/usuarios
    [HttpPost]
    public async Task<ActionResult<UsuarioDto>> Criar(
        CriarUsuarioDto dto, CancellationToken ct)
    {
        var criado = await _servico.CriarAsync(dto, ct);

        // Avisa todos os clientes conectados ao hub (Cap. 24).
        await _hub.Clients.All.SendAsync("usuarioCriado", criado, ct);

        return CreatedAtAction(
            nameof(ObterPorId), new { id = criado.Id }, criado);
    }

    // PUT /api/usuarios/1
    [HttpPut("{id:int}")]
    public async Task<IActionResult> Atualizar(
        int id, AtualizarUsuarioDto dto, CancellationToken ct)
    {
        var achou = await _servico.AtualizarAsync(id, dto, ct);
        return achou ? NoContent() : NotFound();
    }

    // DELETE /api/usuarios/1
    [HttpDelete("{id:int}")]
    [Authorize(Roles = "Admin")]
    public async Task<IActionResult> Excluir(int id, CancellationToken ct)
    {
        var achou = await _servico.ExcluirAsync(id, ct);
        return achou ? NoContent() : NotFound();
    }
}
```

Com 25 usuários e `tamanho=10`, `total=25` e a página 3 traz 5 itens, `Math.ceil(25 / 10)` dá 3 páginas e o botão "Próxima" fica desabilitado nela. O `({ ...c })` cria um objeto novo, e como signals comparam por referência, isso reexecuta a consulta.
