---
numero: 21
titulo: Arquitetura em Camadas
subtitulo: A cidade dos quatro bairros
---

> [!CONTO] A cidade dos quatro bairros
> No começo, a Guilda era um salão único: a mesma pessoa recebia os visitantes, conferia as regras e corria ao porão atrás dos pergaminhos. Com três aventureiros, funciona. Com trinta, vira confusão: ninguém sabe onde mora cada decisão, e trocar o porão por um cofre novo obriga a reformar o salão inteiro.
>
> Hora de planejar bairros. A **Portaria** recebe os visitantes (Api). O **Ministério** executa os pedidos (Application). O **Código de Leis** guarda o que é sempre verdade na Guilda (Domain). O **Depósito** guarda e busca os pergaminhos (Infrastructure). E há uma regra de trânsito: as ruas só levam para dentro. Os bairros de dentro não conhecem os de fora.

## O que você vai conquistar

- Entender por que (e quando) separar uma API em camadas.
- Montar a solution `Guilda` com quatro projetos e as dependências na direção certa.
- Implementar o fluxo Controller → Service → Repository com DTOs, mapeamento e validação.
- Registrar tudo na injeção de dependência e rodar a API ponta a ponta.
- Testar o serviço sem banco e conhecer Clean Architecture e DDD no nível essencial.

## Por que camadas (e quando elas atrapalham)

O `UsuariosController` do Capítulo 20 faz tudo: fala HTTP, aplica regras e escreve consultas. Funciona, mas cobra caro quando o sistema cresce:

- **Teste difícil.** Para testar uma regra, você precisa subir HTTP e banco.
- **Regras espalhadas.** Se a regra do e-mail vive no controller, o próximo controller que mexer em usuários a esquecerá.
- **Troca dolorosa.** Mudar o banco, ou expor a mesma lógica por SignalR (Capítulo 24), obriga a copiar código.

A saída é o **princípio da responsabilidade única**: cada parte tem um motivo para mudar. Em camadas:

| Camada (projeto) | Pergunta que responde | Mora aqui |
|---|---|---|
| `Guilda.Api` | Como o mundo fala comigo? | controllers, `Program.cs`, middlewares |
| `Guilda.Application` | O que o sistema faz? | serviços, DTOs, interfaces (contratos) |
| `Guilda.Domain` | O que é sempre verdade no negócio? | entidades, regras, exceções de negócio |
| `Guilda.Infrastructure` | Como guardo e busco? | `GuildaDbContext`, repositórios |

> [!CUIDADO] Camadas não são de graça
> Cada camada traz arquivos, mapeamentos e indireção. Para um CRUD de três telas, é exagero, e muita gente abusa: interface para tudo, "repositório" que só repassa chamadas ao EF, serviço que só repassa ao repositório. A regra de bolso é **começar simples e refatorar quando doer**. Fazemos a separação aqui porque a Guilda vai receber autenticação, erros padronizados e tempo real, e porque você precisa conhecer o padrão que o mercado espera.

## O mapa da solução Guilda

```text
Guilda/
├─ src/
│  ├─ Guilda.Api/             Controllers, Program.cs, middlewares
│  ├─ Guilda.Application/     Services, DTOs, interfaces (contratos)
│  ├─ Guilda.Domain/          Entidades e regras de negócio
│  └─ Guilda.Infrastructure/  EF Core (GuildaDbContext), repositórios
└─ tests/Guilda.Tests/
```

Cada seta de dependência aponta **para dentro**, e é isso que mantém o sistema flexível:

| Projeto | Referencia | Regra |
|---|---|---|
| `Guilda.Domain` | ninguém | puro C#: sem EF, sem ASP.NET |
| `Guilda.Application` | `Domain` | define os contratos de que precisa (`IUsuarioRepository`) |
| `Guilda.Infrastructure` | `Application`, `Domain` | **implementa** os contratos da Application |
| `Guilda.Api` | `Application`, `Infrastructure` | monta tudo (ponto de composição) |
| `Guilda.Tests` | `Application`, `Domain` | testa as regras sem HTTP e sem banco |

Perceba o truque: a Application *declara* a interface `IUsuarioRepository` e a Infrastructure a *implementa*. A camada de dentro dita o que precisa, e a de fora se adapta. É a **inversão de dependência** (o "D" do SOLID, que o Capítulo 25 retoma). Com a Application sem conhecer o EF, trocar o banco ou testar com um repositório falso é trivial.

Parta da solution do Capítulo 19. Estes comandos criam os projetos novos e ligam as referências (para conferir depois, use `dotnet list src/Guilda.Api reference`):

```bash
dotnet new classlib -n Guilda.Domain -o src/Guilda.Domain
dotnet new classlib -n Guilda.Application -o src/Guilda.Application
dotnet new classlib -n Guilda.Infrastructure -o src/Guilda.Infrastructure
dotnet new xunit -n Guilda.Tests -o tests/Guilda.Tests
dotnet sln add src/Guilda.Domain src/Guilda.Application
dotnet sln add src/Guilda.Infrastructure tests/Guilda.Tests

dotnet add src/Guilda.Application reference src/Guilda.Domain
dotnet add src/Guilda.Infrastructure reference src/Guilda.Application
dotnet add src/Guilda.Infrastructure reference src/Guilda.Domain
dotnet add src/Guilda.Api reference src/Guilda.Application
dotnet add src/Guilda.Api reference src/Guilda.Infrastructure
dotnet add tests/Guilda.Tests reference src/Guilda.Application
dotnet add tests/Guilda.Tests reference src/Guilda.Domain
dotnet add src/Guilda.Infrastructure package \
  Microsoft.EntityFrameworkCore.Sqlite --version "10.*"
dotnet remove src/Guilda.Api package Microsoft.EntityFrameworkCore.Sqlite
```

Apague os `Class1.cs` gerados, e **mova** o que você já tinha: `Models/` vira `Guilda.Domain/Entities` (namespace `Guilda.Domain.Entities`), `Data/GuildaDbContext.cs` vai para `Guilda.Infrastructure/Data`, e os DTOs para `Guilda.Application/Dtos`. O pacote do SQLite agora mora na Infrastructure (por isso o `dotnet remove`); o `...Design` continua na Api, que é o projeto de inicialização. Como o banco de desenvolvimento é descartável, o caminho mais simples é apagar a pasta `Migrations/` antiga e o `guilda.db` e gerar a migration de novo (mais adiante). (Nos comandos com `\` no fim da linha, o PowerShell usa a crase `` ` `` no lugar da barra invertida.)

## Domain: o coração do negócio

O Domain é só C# puro. Aqui moram as entidades e as regras que valem **sempre**, não importa quem chame.

```csharp
// src/Guilda.Domain/Exceptions/RegraDeNegocioException.cs
namespace Guilda.Domain.Exceptions;

// Lançada quando uma regra do negócio é violada (e-mail repetido,
// nome em branco...). Não é um bug: é uma resposta esperada.
public class RegraDeNegocioException : Exception
{
    public RegraDeNegocioException(string mensagem) : base(mensagem)
    {
    }
}
```

```csharp
// src/Guilda.Domain/Entities/Tarefa.cs
namespace Guilda.Domain.Entities;

public class Tarefa
{
    public int Id { get; set; }
    public string Titulo { get; set; } = "";
    public bool Concluida { get; set; }
    public int UsuarioId { get; set; }
}
```

```csharp
// src/Guilda.Domain/Entities/Usuario.cs
using Guilda.Domain.Exceptions;

namespace Guilda.Domain.Entities;

public class Usuario
{
    public int Id { get; set; }
    public string Nome { get; set; } = "";
    public string Email { get; set; } = "";
    public bool Ativo { get; set; } = true;
    public DateTime CriadoEm { get; set; }
    public List<Tarefa> Tarefas { get; set; } = new();

    // Fábrica: o caminho "oficial" para criar um usuário válido.
    public static Usuario Criar(string nome, string email, DateTime criadoEm)
    {
        var usuario = new Usuario { CriadoEm = criadoEm };
        usuario.Atualizar(nome, email, ativo: true);
        return usuario;
    }

    // Regras que valem SEMPRE, não importa quem chame.
    public void Atualizar(string nome, string email, bool ativo)
    {
        if (string.IsNullOrWhiteSpace(nome))
            throw new RegraDeNegocioException("O nome é obrigatório.");
        if (string.IsNullOrWhiteSpace(email))
            throw new RegraDeNegocioException("O e-mail é obrigatório.");

        Nome = nome.Trim();
        Email = email.Trim().ToLowerInvariant();
        Ativo = ativo;
    }
}
```

A entidade agora **se defende**: quem cria ou atualiza um `Usuario` passa por `Criar`/`Atualizar`, que aparam espaços, padronizam o e-mail e recusam nome vazio. Uma entidade que só tem `get`/`set` e nenhuma regra é um **modelo anêmico**; uma entidade que carrega o seu comportamento é um **modelo rico**. (Por compatibilidade com o EF e com o restante do livro, os `set` seguem públicos; num DDD rigoroso, seriam privados.)

O vocabulário do **DDD** (*Domain-Driven Design*) que você precisa conhecer:

- **Entidade**: tem identidade (`Id`) e muda ao longo do tempo (`Usuario`).
- **Value Object**: não tem identidade, é definido pelos valores e é imutável (um `record`, como um `Endereco` ou um `Dinheiro`).
- **Agregado**: um grupo de objetos tratado como uma unidade, com uma **raiz** que guarda as regras. `Usuario` é a raiz e `Tarefa` mora dentro dele; quem quer mexer nas tarefas passa pela raiz.
- **Repositório**: um por raiz de agregado, para buscar e salvar.
- **Evento de domínio**: um fato que aconteceu ("usuário criado"), anunciado para quem se interessar.

## Application: o que o sistema faz

A Application guarda os **casos de uso**. Primeiro, os DTOs, agora com as regras de validação de formato (as mesmas Data Annotations do Capítulo 19) e o `PagedResult<T>` do contrato da API:

```csharp
// src/Guilda.Application/Dtos/UsuarioDtos.cs
using System.ComponentModel.DataAnnotations;

namespace Guilda.Application.Dtos;

public record UsuarioDto(int Id, string Nome, string Email, bool Ativo);

public record CriarUsuarioDto(
    [Required, StringLength(100)] string Nome,
    [Required, EmailAddress, StringLength(200)] string Email);

public record AtualizarUsuarioDto(
    [Required, StringLength(100)] string Nome,
    [Required, EmailAddress, StringLength(200)] string Email,
    bool Ativo);
```

```csharp
// src/Guilda.Application/Dtos/PagedResult.cs
namespace Guilda.Application.Dtos;

public record PagedResult<T>(
    IReadOnlyList<T> Itens, int Total, int Pagina, int Tamanho);
```

Depois, os **contratos**: o que a Application *exige* do mundo exterior (`IUsuarioRepository`) e o que ela *oferece* à Api (`IUsuarioService`).

```csharp
// src/Guilda.Application/Interfaces/IUsuarioRepository.cs
using Guilda.Domain.Entities;

namespace Guilda.Application.Interfaces;

// O contrato mora na Application; a implementação, na Infrastructure.
public interface IUsuarioRepository
{
    Task<(IReadOnlyList<Usuario> Itens, int Total)> ListarAsync(
        int pagina, int tamanho, string? busca, CancellationToken ct);

    Task<Usuario?> ObterPorIdAsync(int id, CancellationToken ct);

    Task<bool> EmailEmUsoAsync(
        string email, int? ignorarId, CancellationToken ct);

    Task AdicionarAsync(Usuario usuario, CancellationToken ct);

    Task SalvarAsync(CancellationToken ct);

    Task RemoverAsync(Usuario usuario, CancellationToken ct);
}
```

```csharp
// src/Guilda.Application/Interfaces/IUsuarioService.cs
using Guilda.Application.Dtos;

namespace Guilda.Application.Interfaces;

public interface IUsuarioService
{
    Task<PagedResult<UsuarioDto>> ListarAsync(
        int pagina, int tamanho, string? busca,
        CancellationToken ct = default);

    Task<UsuarioDto?> ObterPorIdAsync(int id, CancellationToken ct = default);

    Task<UsuarioDto> CriarAsync(
        CriarUsuarioDto dto, CancellationToken ct = default);

    // true = atualizou; false = o usuário não existe.
    Task<bool> AtualizarAsync(
        int id, AtualizarUsuarioDto dto, CancellationToken ct = default);

    // true = excluiu; false = o usuário não existe.
    Task<bool> ExcluirAsync(int id, CancellationToken ct = default);
}
```

O **mapeamento** entre entidade e DTO é um método de extensão, simples e fácil de depurar. Existem bibliotecas que o automatizam (AutoMapper, Mapperly), mas, para DTOs pequenos, o código manual é mais claro:

```csharp
// src/Guilda.Application/Mapeamentos/UsuarioMapeamento.cs
using Guilda.Application.Dtos;
using Guilda.Domain.Entities;

namespace Guilda.Application.Mapeamentos;

public static class UsuarioMapeamento
{
    public static UsuarioDto ParaDto(this Usuario usuario) =>
        new(usuario.Id, usuario.Nome, usuario.Email, usuario.Ativo);
}
```

E o **serviço**, que orquestra: valida a entrada do mundo externo, chama o domínio e o repositório, devolve DTOs.

```csharp
// src/Guilda.Application/Services/UsuarioService.cs
using Guilda.Application.Dtos;
using Guilda.Application.Interfaces;
using Guilda.Application.Mapeamentos;
using Guilda.Domain.Entities;
using Guilda.Domain.Exceptions;

namespace Guilda.Application.Services;

public class UsuarioService : IUsuarioService
{
    private const int TamanhoMaximo = 50;

    private readonly IUsuarioRepository _repositorio;
    private readonly TimeProvider _relogio;

    public UsuarioService(IUsuarioRepository repositorio, TimeProvider relogio)
    {
        _repositorio = repositorio;
        _relogio = relogio;
    }

    public async Task<PagedResult<UsuarioDto>> ListarAsync(
        int pagina, int tamanho, string? busca,
        CancellationToken ct = default)
    {
        // Entrada do mundo externo: normalize antes de usar.
        pagina = Math.Max(1, pagina);
        tamanho = Math.Clamp(tamanho, 1, TamanhoMaximo);

        var (itens, total) =
            await _repositorio.ListarAsync(pagina, tamanho, busca, ct);

        var dtos = itens.Select(u => u.ParaDto()).ToList();
        return new PagedResult<UsuarioDto>(dtos, total, pagina, tamanho);
    }

    public async Task<UsuarioDto?> ObterPorIdAsync(
        int id, CancellationToken ct = default)
    {
        var usuario = await _repositorio.ObterPorIdAsync(id, ct);
        return usuario?.ParaDto();
    }

    public async Task<UsuarioDto> CriarAsync(
        CriarUsuarioDto dto, CancellationToken ct = default)
    {
        var usuario = Usuario.Criar(
            dto.Nome, dto.Email, _relogio.GetUtcNow().UtcDateTime);

        await GarantirEmailLivreAsync(usuario.Email, ignorarId: null, ct);
        await _repositorio.AdicionarAsync(usuario, ct);

        return usuario.ParaDto();
    }

    public async Task<bool> AtualizarAsync(
        int id, AtualizarUsuarioDto dto, CancellationToken ct = default)
    {
        var usuario = await _repositorio.ObterPorIdAsync(id, ct);
        if (usuario is null)
            return false;

        usuario.Atualizar(dto.Nome, dto.Email, dto.Ativo);

        await GarantirEmailLivreAsync(usuario.Email, ignorarId: id, ct);
        await _repositorio.SalvarAsync(ct);
        return true;
    }

    public async Task<bool> ExcluirAsync(int id, CancellationToken ct = default)
    {
        var usuario = await _repositorio.ObterPorIdAsync(id, ct);
        if (usuario is null)
            return false;

        await _repositorio.RemoverAsync(usuario, ct);
        return true;
    }

    private async Task GarantirEmailLivreAsync(
        string email, int? ignorarId, CancellationToken ct)
    {
        if (await _repositorio.EmailEmUsoAsync(email, ignorarId, ct))
            throw new RegraDeNegocioException(
                "Já existe um usuário com este e-mail.");
    }
}
```

Repare no que **não** está aqui: nada de HTTP (`ActionResult`, status code), nada de EF (`DbContext`, `Include`). O serviço devolve `null` ou `false` para "não achei", e lança `RegraDeNegocioException` para "o negócio não permite". Traduzir isso para `404` e `400` é trabalho da Api.

Há dois tipos de validação, e é bom não misturá-los. A de **formato** (campo obrigatório, e-mail bem formado, tamanho máximo) fica nos DTOs, com Data Annotations, e o `[ApiController]` a aplica antes de o controller rodar. A de **negócio** (e-mail único, nome não vazio depois de aparado) fica no domínio e no serviço, onde vale para qualquer porta de entrada, não só para HTTP.

> [!DICA] FluentValidation: a alternativa às Data Annotations
> Em projetos grandes, muita gente prefere o pacote **FluentValidation** (`dotnet add src/Guilda.Application package FluentValidation`), que tira as regras dos DTOs e as põe em classes próprias, mais expressivas:
>
> ```csharp
> // src/Guilda.Application/Validators/CriarUsuarioDtoValidator.cs
> using FluentValidation;
> using Guilda.Application.Dtos;
>
> namespace Guilda.Application.Validators;
>
> public class CriarUsuarioDtoValidator : AbstractValidator<CriarUsuarioDto>
> {
>     public CriarUsuarioDtoValidator()
>     {
>         RuleFor(x => x.Nome).NotEmpty().MaximumLength(100);
>         RuleFor(x => x.Email).NotEmpty().EmailAddress().MaximumLength(200);
>     }
> }
> ```
>
> Dois cuidados: o pacote de integração automática com o MVC (`FluentValidation.AspNetCore`) não é mais o caminho recomendado, então você chama `validador.ValidateAsync(dto)` à mão (por exemplo, no controller) e devolve `ValidationProblem` se algo falhar; e, se adotar o FluentValidation, **remova** os atributos do DTO, senão as duas validações rodam e as das Data Annotations falam primeiro. Neste livro seguimos com as Data Annotations, que não pedem pacote nenhum.

## Infrastructure: o depósito

Aqui mora tudo o que conhece o banco. O `GuildaDbContext` é **o mesmo do Capítulo 20**; só mudam o namespace e o `using` das entidades:

```csharp
// src/Guilda.Infrastructure/Data/GuildaDbContext.cs (trecho)
using Guilda.Domain.Entities;
using Microsoft.EntityFrameworkCore;

namespace Guilda.Infrastructure.Data;

public class GuildaDbContext : DbContext
{
    // ... o restante (DbSets, OnModelCreating e o seed) não muda
}
```

O **repositório** implementa o contrato da Application usando o EF. Ele esconde `DbContext`, `LINQ` e `SQL` atrás de métodos com nome de negócio:

```csharp
// src/Guilda.Infrastructure/Repositories/UsuarioRepository.cs
using Guilda.Application.Interfaces;
using Guilda.Domain.Entities;
using Guilda.Infrastructure.Data;
using Microsoft.EntityFrameworkCore;

namespace Guilda.Infrastructure.Repositories;

public class UsuarioRepository : IUsuarioRepository
{
    private readonly GuildaDbContext _db;

    public UsuarioRepository(GuildaDbContext db) => _db = db;

    public async Task<(IReadOnlyList<Usuario> Itens, int Total)> ListarAsync(
        int pagina, int tamanho, string? busca, CancellationToken ct)
    {
        var consulta = _db.Usuarios.AsNoTracking();

        if (!string.IsNullOrWhiteSpace(busca))
        {
            var padrao = $"%{busca.Trim()}%";
            consulta = consulta.Where(u =>
                EF.Functions.Like(u.Nome, padrao) ||
                EF.Functions.Like(u.Email, padrao));
        }

        var total = await consulta.CountAsync(ct);

        var itens = await consulta
            .OrderBy(u => u.Nome).ThenBy(u => u.Id)
            .Skip((pagina - 1) * tamanho)
            .Take(tamanho)
            .ToListAsync(ct);

        return (itens, total);
    }

    public async Task<Usuario?> ObterPorIdAsync(int id, CancellationToken ct) =>
        await _db.Usuarios.FindAsync([id], ct);

    public Task<bool> EmailEmUsoAsync(
        string email, int? ignorarId, CancellationToken ct) =>
        _db.Usuarios.AnyAsync(u => u.Email == email && u.Id != ignorarId, ct);

    public async Task AdicionarAsync(Usuario usuario, CancellationToken ct)
    {
        _db.Usuarios.Add(usuario);
        await _db.SaveChangesAsync(ct);
    }

    public Task SalvarAsync(CancellationToken ct) => _db.SaveChangesAsync(ct);

    public async Task RemoverAsync(Usuario usuario, CancellationToken ct)
    {
        _db.Usuarios.Remove(usuario);
        await _db.SaveChangesAsync(ct);
    }
}
```

A listagem é **paginada de verdade**: `CountAsync` conta o total e `Skip`/`Take` pegam só a página, com `OrderBy` determinístico (nome e depois `Id`, para a ordem não variar entre as páginas). O `ObterPorIdAsync` devolve a entidade *rastreada*, e é por isso que `SalvarAsync` basta para gravar as alterações feitas pelo serviço.

> [!CUIDADO] O repositório não é obrigatório
> O `DbContext` já é um repositório (cada `DbSet`) e uma unidade de trabalho (o `SaveChanges`). Embrulhá-lo num repositório vale quando você quer (a) testar a Application sem o EF, (b) esconder o ORM atrás de métodos com nome de negócio ou (c) trocar a tecnologia de acesso a dados. Se nenhuma dessas razões existir, o serviço pode usar o `DbContext` direto. O Capítulo 25 compara as duas escolhas.

Cada camada oferece uma **extensão de registro**, para que a Api não precise conhecer os detalhes de dentro. Na Infrastructure:

```csharp
// src/Guilda.Infrastructure/DependencyInjection.cs
using Guilda.Application.Interfaces;
using Guilda.Infrastructure.Data;
using Guilda.Infrastructure.Repositories;
using Microsoft.EntityFrameworkCore;
using Microsoft.Extensions.Configuration;
using Microsoft.Extensions.DependencyInjection;

namespace Guilda.Infrastructure;

public static class DependencyInjection
{
    public static IServiceCollection AddInfrastructure(
        this IServiceCollection services, IConfiguration configuration)
    {
        services.AddDbContext<GuildaDbContext>(opcoes =>
            opcoes.UseSqlite(configuration.GetConnectionString("Guilda")));

        services.AddScoped<IUsuarioRepository, UsuarioRepository>();
        return services;
    }
}
```

Gere a migration, agora no projeto certo. O `--project` diz **onde** as migrations moram (onde está o `DbContext`); o `--startup-project` diz **qual aplicação** fornece a configuração e a DI (a Api):

```bash
dotnet ef migrations add Inicial \
  --project src/Guilda.Infrastructure \
  --startup-project src/Guilda.Api
```

## Api: o controller fino

O controller agora só **traduz**: lê o HTTP, chama o serviço e transforma o resultado em status code.

```csharp
// src/Guilda.Api/Controllers/UsuariosController.cs
using Guilda.Application.Dtos;
using Guilda.Application.Interfaces;
using Guilda.Domain.Exceptions;
using Microsoft.AspNetCore.Mvc;

namespace Guilda.Api.Controllers;

[ApiController]
[Route("api/[controller]")]
public class UsuariosController : ControllerBase
{
    private readonly IUsuarioService _servico;

    public UsuariosController(IUsuarioService servico) => _servico = servico;

    // GET /api/usuarios?pagina=1&tamanho=10&busca=ana
    [HttpGet]
    public async Task<ActionResult<PagedResult<UsuarioDto>>> Listar(
        [FromQuery] int pagina = 1,
        [FromQuery] int tamanho = 10,
        [FromQuery] string? busca = null,
        CancellationToken ct = default)
    {
        return await _servico.ListarAsync(pagina, tamanho, busca, ct);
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
        try
        {
            var criado = await _servico.CriarAsync(dto, ct);
            return CreatedAtAction(
                nameof(ObterPorId), new { id = criado.Id }, criado);
        }
        catch (RegraDeNegocioException ex)
        {
            return RegraViolada(ex);
        }
    }

    // PUT /api/usuarios/1
    [HttpPut("{id:int}")]
    public async Task<IActionResult> Atualizar(
        int id, AtualizarUsuarioDto dto, CancellationToken ct)
    {
        try
        {
            var achou = await _servico.AtualizarAsync(id, dto, ct);
            return achou ? NoContent() : NotFound();
        }
        catch (RegraDeNegocioException ex)
        {
            return RegraViolada(ex);
        }
    }

    // DELETE /api/usuarios/1
    [HttpDelete("{id:int}")]
    public async Task<IActionResult> Excluir(int id, CancellationToken ct)
    {
        var achou = await _servico.ExcluirAsync(id, ct);
        return achou ? NoContent() : NotFound();
    }

    // Traduz a regra violada para 400 + ProblemDetails.
    private ObjectResult RegraViolada(RegraDeNegocioException ex) =>
        Problem(
            title: "Regra de negócio violada",
            detail: ex.Message,
            statusCode: StatusCodes.Status400BadRequest);
}
```

O `try/catch` aparece duas vezes, e na Missão 21.2 aparecerá três: esse cheiro de repetição é o que o **middleware global de exceções** resolve no Capítulo 24. E o `Program.cs`, o **ponto de composição**, que liga as camadas:

```csharp
// src/Guilda.Api/Program.cs
using Guilda.Application.Interfaces;
using Guilda.Application.Services;
using Guilda.Infrastructure;
using Guilda.Infrastructure.Data;
using Microsoft.EntityFrameworkCore;

var builder = WebApplication.CreateBuilder(args);

builder.Services.AddControllers();
builder.Services.AddOpenApi();
builder.Services.AddSingleton(TimeProvider.System);
builder.Services.AddScoped<IUsuarioService, UsuarioService>();
builder.Services.AddInfrastructure(builder.Configuration);

var app = builder.Build();

if (app.Environment.IsDevelopment())
{
    app.MapOpenApi();

    // Só em desenvolvimento: aplica as migrations pendentes ao subir.
    using var escopo = app.Services.CreateScope();
    var db = escopo.ServiceProvider.GetRequiredService<GuildaDbContext>();
    db.Database.Migrate();
}

app.UseHttpsRedirection();
app.UseAuthorization();
app.MapControllers();

app.Run();
```

Na DI, o encadeamento é automático: o contêiner vê que o controller pede `IUsuarioService`, que o `UsuarioService` pede `IUsuarioRepository` e `TimeProvider`, que o `UsuarioRepository` pede `GuildaDbContext`. Todos Scoped (o `TimeProvider`, Singleton), então uma requisição inteira compartilha o mesmo contexto.

## O caminho de uma requisição

Acompanhe um `POST /api/usuarios` do começo ao fim:

| Passo | Quem | O que acontece |
|---|---|---|
| 1 | Kestrel e middlewares | a requisição chega e é roteada até `UsuariosController.Criar` |
| 2 | model binding e `[ApiController]` | o JSON vira `CriarUsuarioDto`; o formato é validado (`400` se falhar) |
| 3 | `UsuariosController` | chama `IUsuarioService.CriarAsync(dto)` |
| 4 | `Usuario.Criar` (Domain) | normaliza nome e e-mail; recusa nome vazio |
| 5 | `UsuarioService` | pergunta ao repositório se o e-mail está em uso |
| 6 | `UsuarioRepository` | `SELECT EXISTS ...`, depois `INSERT` via EF |
| 7 | `UsuarioService` e controller | mapeiam para `UsuarioDto` e respondem `201` com `Location` |

A API final da Guilda, com os nomes que os próximos capítulos vão usar:

| Verbo | Rota | Resultado |
|---|---|---|
| GET | `/api/usuarios?pagina=1&tamanho=10&busca=ana` | `200` `PagedResult<UsuarioDto>` |
| GET | `/api/usuarios/{id}` | `200` `UsuarioDto` / `404` |
| POST | `/api/usuarios` | `201` + `Location` / `400` (`ProblemDetails`) |
| PUT | `/api/usuarios/{id}` | `204` / `404` |
| DELETE | `/api/usuarios/{id}` | `204` / `404` |

O `AuthController` (`POST /api/auth/login`) e o `TokenService` chegam no Capítulo 23. Suba a API e experimente:

```bash
curl -k "https://localhost:5001/api/usuarios?busca=car"
curl -k -X POST https://localhost:5001/api/usuarios \
  -H "Content-Type: application/json" \
  -d '{"nome":"Carla","email":"ana@guilda.dev"}'
```

```text
{"itens":[{"id":4,"nome":"Carla","email":"carla@guilda.dev","ativo":true},
 {"id":5,"nome":"Carlos","email":"carlos@guilda.dev","ativo":true}],
 "total":2,"pagina":1,"tamanho":10}

{"type":"https://tools.ietf.org/html/rfc9110#section-15.5.1",
 "title":"Regra de negócio violada","status":400,
 "detail":"Já existe um usuário com este e-mail.","traceId":"00-..."}
```

(Os `id` dependem do que você já cadastrou, e a saída real vem numa linha só. O segundo comando falha de propósito: o e-mail já pertence à Ana, do seed.)

> [!ROSETA] Pedra de Roseta: o mesmo nome, outros papéis
> | Mundo Angular | Mundo ASP.NET Core |
> |---|---|
> | componente "esperto" (*smart*) | `UsuariosController` |
> | `UsuarioService` (guarda a chamada HTTP) | `UsuarioService` (guarda a **regra**) |
> | `HttpClient` e a API | `UsuarioRepository` e o banco |
> | `interface Usuario` | `UsuarioDto` (contrato) e `Usuario` (entidade) |
> | `core/` (interceptors e guards) | middlewares e filtros da Api |
>
> Cuidado com a pegadinha de nomes: o `UsuarioService` do Angular fala **HTTP** com o servidor, e o `UsuarioService` do .NET aplica **regras** de negócio. Mesmo nome, camadas e responsabilidades diferentes.

## Testando a camada de serviço

O prêmio das camadas aparece nos testes. Como o `UsuarioService` só conhece a **interface** `IUsuarioRepository`, você a substitui por um repositório falso, em memória: sem HTTP, sem EF, sem SQLite. O teste roda em milissegundos. Abaixo, um teste (o `RepositorioFalso` completo está na Missão 21.3, e o Capítulo 26 mostra como o Moq ou o NSubstitute o geram para você):

```csharp
// tests/Guilda.Tests/UsuarioServiceTests.cs (trecho)
[Fact]
public async Task Criar_com_email_repetido_lanca_regra_de_negocio()
{
    var servico = new UsuarioService(
        new RepositorioFalso(), TimeProvider.System);
    await servico.CriarAsync(new CriarUsuarioDto("Ana", "ana@guilda.dev"));

    // O e-mail é normalizado (minúsculas) antes da comparação.
    var erro = await Assert.ThrowsAsync<RegraDeNegocioException>(() =>
        servico.CriarAsync(new CriarUsuarioDto("Outra", "ANA@guilda.dev")));

    Assert.Contains("e-mail", erro.Message);
}
```

Rode com `dotnet test`. Esse teste cobre, de uma vez, a normalização do domínio, a consulta ao repositório e a regra do serviço.

## Clean Architecture e DDD no nível essencial

O que você montou tem nome: **Clean Architecture** (e, com variações, *Onion* e *Hexagonal*). As três dizem a mesma coisa: o **domínio no centro**, os casos de uso em volta e os detalhes tecnológicos (banco, web, e-mail) na borda, com as dependências sempre apontando para o centro. Os benefícios: regras testáveis sem infraestrutura, tecnologia trocável e código organizado por significado, não por framework. O preço: mais arquivos e mais mapeamento.

Um checklist pragmático para não exagerar:

- **Crie interface onde há fronteira** (banco, e-mail, relógio, serviços externos), não para toda classe.
- **Nunca devolva entidades pela API.** Devolva DTOs.
- **O Domain não referencia pacote nenhum** (nem EF, nem ASP.NET). Se ele precisar de um `using` de infraestrutura, a regra de dependência foi quebrada.
- **Regras de negócio no Domain e na Application**, nunca no controller nem no repositório.
- Uma organização alternativa, por *funcionalidade* (as chamadas *vertical slices*), também é comum; os princípios acima valem do mesmo jeito.

> [!DICA] O teste do "e se eu trocasse?"
> Diante de um arquivo, pergunte: *se eu trocasse o banco (ou o framework web), esse arquivo teria de mudar?* Se a resposta for "sim" e o arquivo estiver no Domain ou na Application, ele está no bairro errado. Ferramentas de teste de arquitetura automatizam a pergunta; na Missão 21.3 você escreverá uma versão caseira.

> [!DICA] Mapeie nas bordas, não no meio
> Converta entidade em DTO no **serviço** (ou num método de mapeamento da Application), e DTO em entidade só ao criar ou atualizar. Evite que o controller conheça a entidade e que o repositório conheça o DTO. Cada fronteira, uma tradução.

## Missões práticas

> [!MISSAO] Missão 21.1 — Os quatro bairros
> Crie (ou ajuste) a solution `Guilda` com `Guilda.Api`, `Guilda.Application`, `Guilda.Domain`, `Guilda.Infrastructure` e `Guilda.Tests`, ligando as referências exatamente como na tabela do capítulo. Em seguida, **quebre a regra de propósito**: rode `dotnet add src/Guilda.Domain reference src/Guilda.Infrastructure`, observe o erro do build e desfaça com `dotnet remove`.
>
> **Quando terminar:** `dotnet build` passa; `dotnet list src/Guilda.Domain reference` não lista nenhum projeto; a referência proibida faz o build falhar (dependência circular) e, depois de removida, tudo volta a compilar. *Gabarito no Apêndice D.*

> [!MISSAO] Missão 21.2 — Uma regra que atravessa as camadas
> Implemente a regra **"não é possível excluir um usuário que tenha tarefas pendentes"** (`Concluida == false`), tocando cada camada no lugar certo: a pergunta ao banco (na Infrastructure, exposta por um método novo do `IUsuarioRepository`), a decisão (no `UsuarioService`, com `RegraDeNegocioException`) e a tradução para `400` (no controller).
>
> **Quando terminar:** `DELETE /api/usuarios/1` (a Ana do seed tem tarefas pendentes) devolve `400` com `ProblemDetails`; um usuário novo, sem tarefas, é excluído com `204`; o projeto continua compilando (inclusive os testes, que agora precisam do método novo). *Gabarito no Apêndice D.*

> [!MISSAO] Missão 21.3 — Blindagem (desafio do chefe)
> Escreva, em `Guilda.Tests`, testes de unidade com xUnit para o domínio e o serviço, sem banco e sem HTTP:
>
> 1. `Usuario`: `Criar` normaliza nome e e-mail; `Atualizar` recusa nome em branco (`[Theory]` com `""` e `"   "`).
> 2. `UsuarioService` com um `RepositorioFalso` (uma classe sua, em memória, que implementa `IUsuarioRepository`): e-mail repetido lança `RegraDeNegocioException`; `ListarAsync(0, 9999, null)` devolve `Pagina` 1 e `Tamanho` 50; `ExcluirAsync` de usuário inexistente devolve `false`; excluir um usuário com tarefa pendente (Missão 21.2) lança a regra.
> 3. Um **teste de arquitetura caseiro**: usando `assembly.GetReferencedAssemblies()`, garanta que o Domain não referencia `Guilda.Application`, `Guilda.Infrastructure` nem `Microsoft.EntityFrameworkCore`, e que a Application não referencia a Infrastructure nem o EF.
>
> **Quando terminar:** `dotnet test` passa com todos os testes; se você adicionar `using Microsoft.EntityFrameworkCore;` e usar um tipo do EF numa classe do Domain, o teste de arquitetura **falha**. *Gabarito no Apêndice D.*

> [!LOOT] Loot do Capítulo 21
> - Camadas separam responsabilidades: `Api` (HTTP), `Application` (casos de uso), `Domain` (regras), `Infrastructure` (banco e afins). Comece simples; separe quando doer.
> - A **regra de dependência**: as setas apontam para dentro. O Domain não conhece ninguém; a Application declara os contratos, e a Infrastructure os implementa (inversão de dependência).
> - Controller fino (traduz HTTP), serviço (orquestra o caso de uso), repositório (acesso a dados), entidade rica (regras que valem sempre).
> - DTOs fazem a fronteira; o mapeamento manual é claro. Validação de formato nos DTOs, validação de negócio no domínio e no serviço.
> - A DI liga tudo em `Program.cs`, com `AddInfrastructure` para esconder os detalhes. As migrations usam `--project` e `--startup-project`.
> - Com interfaces, o serviço é testável com um repositório falso, sem banco.
> - DDD essencial: entidade, value object, agregado (raiz), repositório, evento. Clean, Onion e Hexagonal compartilham a regra de dependência.
>
> **Perguntas de revisão**
> 1. Por que a interface `IUsuarioRepository` fica na Application e a classe `UsuarioRepository` fica na Infrastructure?
> 2. Em qual camada você colocaria a regra "um usuário inativo não pode receber novas tarefas"? Por quê?
> 3. Qual é a diferença entre validação de formato e validação de negócio, e onde cada uma mora no projeto da Guilda?

## Gabarito

### Missão 21.1

```bash
dotnet new classlib -n Guilda.Domain -o src/Guilda.Domain
dotnet new classlib -n Guilda.Application -o src/Guilda.Application
dotnet new classlib -n Guilda.Infrastructure -o src/Guilda.Infrastructure
dotnet new xunit -n Guilda.Tests -o tests/Guilda.Tests
dotnet sln add src/Guilda.Domain src/Guilda.Application
dotnet sln add src/Guilda.Infrastructure tests/Guilda.Tests

dotnet add src/Guilda.Application reference src/Guilda.Domain
dotnet add src/Guilda.Infrastructure reference src/Guilda.Application
dotnet add src/Guilda.Infrastructure reference src/Guilda.Domain
dotnet add src/Guilda.Api reference src/Guilda.Application
dotnet add src/Guilda.Api reference src/Guilda.Infrastructure
dotnet add tests/Guilda.Tests reference src/Guilda.Application
dotnet add tests/Guilda.Tests reference src/Guilda.Domain

dotnet build
dotnet list src/Guilda.Domain reference

# Quebrando a regra de propósito:
dotnet add src/Guilda.Domain reference src/Guilda.Infrastructure
dotnet build
dotnet remove src/Guilda.Domain reference src/Guilda.Infrastructure
dotnet build
```

Como a Infrastructure já referencia o Domain, ligar o Domain à Infrastructure fecha um ciclo, e o build falha com um erro de dependência circular (`MSB4006`). O `dotnet remove` desfaz o estrago. A regra "as setas apontam para dentro" é checada pelo próprio compilador.

### Missão 21.2

```csharp
// src/Guilda.Application/Interfaces/IUsuarioRepository.cs (método novo)
Task<bool> TemTarefasPendentesAsync(int usuarioId, CancellationToken ct);
```

```csharp
// src/Guilda.Infrastructure/Repositories/UsuarioRepository.cs (método novo)
public Task<bool> TemTarefasPendentesAsync(
    int usuarioId, CancellationToken ct) =>
    _db.Tarefas.AnyAsync(
        t => t.UsuarioId == usuarioId && !t.Concluida, ct);
```

```csharp
// src/Guilda.Application/Services/UsuarioService.cs (ExcluirAsync alterado)
public async Task<bool> ExcluirAsync(int id, CancellationToken ct = default)
{
    var usuario = await _repositorio.ObterPorIdAsync(id, ct);
    if (usuario is null)
        return false;

    if (await _repositorio.TemTarefasPendentesAsync(id, ct))
        throw new RegraDeNegocioException(
            "Não é possível excluir um usuário com tarefas pendentes.");

    await _repositorio.RemoverAsync(usuario, ct);
    return true;
}
```

```csharp
// src/Guilda.Api/Controllers/UsuariosController.cs (Excluir alterado)
[HttpDelete("{id:int}")]
public async Task<IActionResult> Excluir(int id, CancellationToken ct)
{
    try
    {
        var achou = await _servico.ExcluirAsync(id, ct);
        return achou ? NoContent() : NotFound();
    }
    catch (RegraDeNegocioException ex)
    {
        return RegraViolada(ex);
    }
}
```

A pergunta "tem tarefa pendente?" é uma consulta ao banco, então mora na Infrastructure (um `AnyAsync`, que vira `SELECT EXISTS`, sem carregar tarefa nenhuma). A **decisão** é uma regra de negócio, então mora no serviço. A Api só traduz a exceção para `400`. Como a interface ganhou um método, o `RepositorioFalso` dos testes também precisa implementá-lo, e o compilador avisa na hora, uma das vantagens de depender de contratos. Repare no terceiro `try/catch` idêntico: o Capítulo 24 o aposenta.

### Missão 21.3

```csharp
// tests/Guilda.Tests/UsuarioTests.cs
using Guilda.Domain.Entities;
using Guilda.Domain.Exceptions;

namespace Guilda.Tests;

public class UsuarioTests
{
    [Fact]
    public void Criar_normaliza_nome_e_email()
    {
        var usuario = Usuario.Criar(
            "  Ana ", " ANA@Guilda.dev ", DateTime.UtcNow);

        Assert.Equal("Ana", usuario.Nome);
        Assert.Equal("ana@guilda.dev", usuario.Email);
        Assert.True(usuario.Ativo);
    }

    [Theory]
    [InlineData("")]
    [InlineData("   ")]
    public void Atualizar_recusa_nome_em_branco(string nome)
    {
        var usuario = Usuario.Criar("Ana", "ana@guilda.dev", DateTime.UtcNow);

        Assert.Throws<RegraDeNegocioException>(() =>
            usuario.Atualizar(nome, "ana@guilda.dev", ativo: true));
    }
}
```

```csharp
// tests/Guilda.Tests/UsuarioServiceTests.cs
using Guilda.Application.Dtos;
using Guilda.Application.Interfaces;
using Guilda.Application.Services;
using Guilda.Domain.Entities;
using Guilda.Domain.Exceptions;

namespace Guilda.Tests;

public class UsuarioServiceTests
{
    [Fact]
    public async Task Criar_com_email_repetido_lanca_regra_de_negocio()
    {
        var servico = new UsuarioService(
            new RepositorioFalso(), TimeProvider.System);
        await servico.CriarAsync(new CriarUsuarioDto("Ana", "ana@guilda.dev"));

        // O e-mail é normalizado (minúsculas) antes da comparação.
        var erro = await Assert.ThrowsAsync<RegraDeNegocioException>(() =>
            servico.CriarAsync(new CriarUsuarioDto("Outra", "ANA@guilda.dev")));

        Assert.Contains("e-mail", erro.Message);
    }

    [Fact]
    public async Task Listar_limita_o_tamanho_da_pagina()
    {
        var servico = new UsuarioService(
            new RepositorioFalso(), TimeProvider.System);

        var resultado = await servico.ListarAsync(0, 9999, null);

        Assert.Equal(1, resultado.Pagina);
        Assert.Equal(50, resultado.Tamanho);
    }

    [Fact]
    public async Task Excluir_usuario_inexistente_devolve_false()
    {
        var servico = new UsuarioService(
            new RepositorioFalso(), TimeProvider.System);

        Assert.False(await servico.ExcluirAsync(123));
    }

    [Fact]
    public async Task Excluir_usuario_com_tarefa_pendente_lanca_regra()
    {
        var repositorio = new RepositorioFalso();
        var servico = new UsuarioService(repositorio, TimeProvider.System);
        var dto = await servico.CriarAsync(
            new CriarUsuarioDto("Ana", "ana@guilda.dev"));
        var ana = await repositorio.ObterPorIdAsync(dto.Id, default);
        ana!.Tarefas.Add(
            new Tarefa { Titulo = "Pendente", UsuarioId = dto.Id });

        await Assert.ThrowsAsync<RegraDeNegocioException>(() =>
            servico.ExcluirAsync(dto.Id));
    }
}

// Repositório falso, só na memória: sem banco, sem EF, sem Moq.
internal class RepositorioFalso : IUsuarioRepository
{
    private readonly List<Usuario> _itens = [];

    public Task<(IReadOnlyList<Usuario> Itens, int Total)> ListarAsync(
        int pagina, int tamanho, string? busca, CancellationToken ct)
    {
        var pagina1 = _itens.Skip((pagina - 1) * tamanho).Take(tamanho);
        return Task.FromResult(((IReadOnlyList<Usuario>)pagina1.ToList(),
            _itens.Count));
    }

    public Task<Usuario?> ObterPorIdAsync(int id, CancellationToken ct) =>
        Task.FromResult(_itens.FirstOrDefault(u => u.Id == id));

    public Task<bool> EmailEmUsoAsync(
        string email, int? ignorarId, CancellationToken ct) =>
        Task.FromResult(_itens.Any(u => u.Email == email && u.Id != ignorarId));

    public Task<bool> TemTarefasPendentesAsync(
        int usuarioId, CancellationToken ct) =>
        Task.FromResult(_itens.Any(u => u.Id == usuarioId &&
            u.Tarefas.Any(t => !t.Concluida)));

    public Task AdicionarAsync(Usuario usuario, CancellationToken ct)
    {
        usuario.Id = _itens.Count + 1;
        _itens.Add(usuario);
        return Task.CompletedTask;
    }

    public Task SalvarAsync(CancellationToken ct) => Task.CompletedTask;

    public Task RemoverAsync(Usuario usuario, CancellationToken ct)
    {
        _itens.Remove(usuario);
        return Task.CompletedTask;
    }
}
```

```csharp
// tests/Guilda.Tests/ArquiteturaTests.cs
using System.Reflection;
using Guilda.Application.Services;
using Guilda.Domain.Entities;

namespace Guilda.Tests;

public class ArquiteturaTests
{
    [Fact]
    public void Domain_nao_depende_de_outras_camadas_nem_de_EF()
    {
        var referencias = ReferenciasDe(typeof(Usuario).Assembly);

        Assert.DoesNotContain("Guilda.Application", referencias);
        Assert.DoesNotContain("Guilda.Infrastructure", referencias);
        Assert.DoesNotContain(referencias,
            r => r.StartsWith("Microsoft.EntityFrameworkCore"));
    }

    [Fact]
    public void Application_nao_conhece_a_infraestrutura()
    {
        var referencias = ReferenciasDe(typeof(UsuarioService).Assembly);

        Assert.DoesNotContain("Guilda.Infrastructure", referencias);
        Assert.DoesNotContain(referencias,
            r => r.StartsWith("Microsoft.EntityFrameworkCore"));
    }

    private static IEnumerable<string> ReferenciasDe(Assembly assembly) =>
        assembly.GetReferencedAssemblies().Select(a => a.Name ?? "");
}
```

O `RepositorioFalso` implementa o contrato inteiro com uma `List<Usuario>`, o suficiente para exercitar o serviço sem tocar em banco algum. O teste de arquitetura lê os assemblies que cada projeto **realmente referencia** (o compilador só inclui uma referência no assembly se o código usa algo dela), e falha se uma camada de dentro passar a depender de uma de fora. São 9 testes no total: 3 de domínio (o `[Theory]` conta duas execuções), 4 de serviço e 2 de arquitetura.
