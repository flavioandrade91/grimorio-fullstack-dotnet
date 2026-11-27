---
numero: 20
titulo: EF Core e Banco de Dados
subtitulo: O arquivo vivo da Guilda
---

> [!CONTO] O arquivista bilíngue
> No porão da Guilda fica o Arquivo: prateleiras (tabelas), gavetas numeradas (linhas) e etiquetas cruzadas que ligam fichas parentes (chaves estrangeiras). O Arquivo só entende uma língua, o SQL. Você e o seu código falam em objetos. No meio, trabalha um arquivista bilíngue, o **Entity Framework Core**: você entrega um `Usuario`, ele escreve o pedido em SQL, guarda ou busca a ficha e devolve um `Usuario`.
>
> Para o Arquivo não virar bagunça quando a Guilda crescer, o arquivista mantém um **diário de obras**: as *migrations*. Cada reforma nas prateleiras é anotada, datada e pode ser repetida em outro porão.

## O que você vai conquistar

- Entender tabelas, chaves e o essencial do SQL, e como o EF Core os traduz.
- Modelar `Usuario` → `Tarefa` com `DbContext` e Fluent API.
- Criar e aplicar migrations com SQLite.
- Escrever CRUD e consultas LINQ (`Include`, `AsNoTracking`, projeções) e ler o SQL gerado.
- Reconhecer e evitar o problema do N+1.

## Banco de dados e SQL: o essencial

Um banco **relacional** guarda dados em **tabelas**: colunas (campos) e linhas (registros). Cada linha tem uma **chave primária** (PK) que a identifica, o `Id`. Uma tabela se liga a outra por uma **chave estrangeira** (FK): cada `Tarefa` guarda o `UsuarioId` do dono. É a relação **1:N** do livro, na qual um `Usuario` tem várias `Tarefas`. Um **índice** acelera buscas por uma coluna (e pode impor unicidade, como no e-mail). Uma **transação** agrupa operações que valem todas ou nenhuma.

```text
Usuarios                          Tarefas
Id | Nome   | Email               Id | Titulo      | UsuarioId
 1 | Ana    | ana@guilda.dev       1 | Aprender C# | 1
 2 | Carlos | carlos@guilda.dev    2 | Criar a API | 1
```

O **SQL** é a língua do banco. Cinco comandos cobrem o dia a dia (aqui, no SQLite, com o esquema deste capítulo):

```sql
-- Usuários ativos, em ordem alfabética
SELECT Id, Nome FROM Usuarios WHERE Ativo = 1 ORDER BY Nome;

-- Quantas tarefas cada usuário tem (inclusive quem não tem nenhuma)
SELECT u.Nome, COUNT(t.Id) AS Total
FROM Usuarios u
LEFT JOIN Tarefas t ON t.UsuarioId = u.Id
GROUP BY u.Nome;

INSERT INTO Usuarios (Nome, Email, Ativo, CriadoEm)
VALUES ('Bia', 'bia@guilda.dev', 1, '2026-11-16 10:00:00');

UPDATE Usuarios SET Ativo = 0 WHERE Email = 'bia@guilda.dev';

DELETE FROM Usuarios WHERE Email = 'bia@guilda.dev';
```

`SELECT` lê, `INSERT` cria, `UPDATE` altera, `DELETE` apaga, e o `JOIN` costura tabelas pela FK. O resto do capítulo mostra o EF Core escrevendo esses comandos por você, e você precisa saber lê-los para conferir o trabalho dele.

## O que é um ORM e o que é o EF Core

Objetos e tabelas pensam de modo diferente. Um **ORM** (*Object-Relational Mapper*) faz a ponte:

| Mundo orientado a objetos | Mundo relacional |
|---|---|
| classe `Usuario` | tabela `Usuarios` |
| propriedade `Nome` | coluna `Nome` |
| objeto `Usuario` | linha da tabela |
| lista `usuario.Tarefas` | FK `Tarefas.UsuarioId` |
| consulta LINQ | `SELECT ... WHERE ...` |

O **EF Core** é o ORM oficial da Microsoft. Ele traduz LINQ em SQL, acompanha as mudanças nos objetos (*change tracking*) e versiona o esquema (migrations). Cada banco tem seu *provider*: SQLite (o deste livro, que não exige instalação), SQL Server, PostgreSQL e outros. Trocar de banco costuma ser trocar o pacote e a linha `UseSqlite` por `UseSqlServer` (ou `UseNpgsql`), mas funções e tipos específicos de cada banco podem exigir ajustes.

## Instalando e configurando

Na pasta do projeto da API, instale o provider, o pacote de ferramentas de design e a ferramenta de linha de comando `dotnet-ef`, que você instala uma vez por máquina:

```bash
cd src/Guilda.Api
dotnet add package Microsoft.EntityFrameworkCore.Sqlite --version "10.*"
dotnet add package Microsoft.EntityFrameworkCore.Design --version "10.*"
dotnet tool install --global dotnet-ef
```

> [!CUIDADO] Use o mesmo major do seu SDK
> Sem `--version`, o `dotnet add package` traz a versão **mais recente**, que pode ser de um *major* à frente do seu .NET (acontece logo depois de cada lançamento). O erro é `NU1202: o pacote ... não é compatível com net10.0`. A solução é fixar o major com o curinga, como acima: troque `10` pelo número do seu SDK (8, 9...). Com a ferramenta global, `dotnet tool update --global dotnet-ef` a mantém em dia, e `dotnet ef --version` mostra qual você tem.

As entidades `Usuario` e `Tarefa` (pasta `Models`, do Capítulo 19) ficam como estão. O que falta é o **`DbContext`**: a classe que representa uma *sessão* com o banco. Cada `DbSet<T>` é uma tabela; o `OnModelCreating` descreve as regras de persistência com a **Fluent API**.

```csharp
// src/Guilda.Api/Data/GuildaDbContext.cs
using Guilda.Api.Models;
using Microsoft.EntityFrameworkCore;

namespace Guilda.Api.Data;

public class GuildaDbContext : DbContext
{
    public GuildaDbContext(DbContextOptions<GuildaDbContext> options)
        : base(options)
    {
    }

    public DbSet<Usuario> Usuarios => Set<Usuario>();
    public DbSet<Tarefa> Tarefas => Set<Tarefa>();

    protected override void OnModelCreating(ModelBuilder modelBuilder)
    {
        modelBuilder.Entity<Usuario>(e =>
        {
            e.Property(u => u.Nome).IsRequired().HasMaxLength(100);
            e.Property(u => u.Email).IsRequired().HasMaxLength(200);
            e.HasIndex(u => u.Email).IsUnique();

            // 1:N. Tarefa não tem propriedade de navegação de volta,
            // por isso WithOne() fica sem argumento.
            e.HasMany(u => u.Tarefas)
                .WithOne()
                .HasForeignKey(t => t.UsuarioId)
                .OnDelete(DeleteBehavior.Cascade);

            e.HasData(new Usuario
            {
                Id = 1,
                Nome = "Ana",
                Email = "ana@guilda.dev",
                CriadoEm = new DateTime(2026, 1, 10, 0, 0, 0, DateTimeKind.Utc)
            });
        });

        modelBuilder.Entity<Tarefa>(e =>
        {
            e.Property(t => t.Titulo).IsRequired().HasMaxLength(200);

            e.HasData(
                new Tarefa { Id = 1, Titulo = "Aprender C#", UsuarioId = 1 },
                new Tarefa { Id = 2, Titulo = "Criar a API", UsuarioId = 1 });
        });
    }
}
```

O EF já deduz muito por **convenção**: a propriedade `Id` é a chave primária, `UsuarioId` é a FK, e `string` não nula vira coluna `NOT NULL`. A Fluent API cobre o resto: tamanhos, índice único (`HasIndex(...).IsUnique()`), o relacionamento e o `OnDelete(Cascade)`, que apaga as tarefas junto com o usuário. O `HasData` planta dados iniciais (*seed*); o EF exige `Id` explícito e valores constantes (por isso a data fixa), porque o seed vira parte da migration. Preferimos a Fluent API aos atributos nas entidades porque mantém as regras do banco longe das classes de negócio (você verá o benefício no Capítulo 21).

A **string de conexão** vai no `appsettings.json` e, no `Program.cs`, o `AddDbContext` registra o contexto. Ele é **Scoped** por padrão: uma instância por requisição.

```json
{
  "ConnectionStrings": {
    "Guilda": "Data Source=guilda.db"
  }
}
```

No `appsettings.Development.json`, acrescente ao bloco `Logging:LogLevel` a linha `"Microsoft.EntityFrameworkCore.Database.Command": "Information"`. Daqui em diante o console mostra **cada SQL** executado, e é assim que você audita o EF.

## Migrations: versionando o banco

Uma **migration** é um arquivo C# que descreve uma mudança no esquema (`Up`) e como desfazê-la (`Down`). Duas linhas de comando, na pasta do projeto, geram e aplicam a primeira:

```bash
dotnet ef migrations add Inicial
dotnet ef database update
```

O primeiro comando compara o seu modelo com o último *snapshot* e cria a pasta `Migrations/` com três arquivos: `..._Inicial.cs` (o `Up` e o `Down`), `..._Inicial.Designer.cs` e `GuildaDbContextModelSnapshot.cs` (a foto do modelo). O prefixo é a data e hora de criação, e os nomes das migrations ficam em ordem cronológica. O segundo comando executa o `Up` no banco e anota o nome da migration na tabela `__EFMigrationsHistory`. O `dotnet ef migrations list` mostra o que já foi aplicado e o que está `(Pending)`.

```csharp
// src/Guilda.Api/Migrations/..._Inicial.cs (trecho)
migrationBuilder.CreateTable(
    name: "Usuarios",
    columns: table => new
    {
        Id = table.Column<int>(type: "INTEGER", nullable: false)
            .Annotation("Sqlite:Autoincrement", true),
        Nome = table.Column<string>(
            type: "TEXT", maxLength: 100, nullable: false),
        // ...
    },
    constraints: table =>
    {
        table.PrimaryKey("PK_Usuarios", x => x.Id);
    });
```

Para ver o SQL completo que a migration executa, peça um script (`dotnet ef migrations script`). Um trecho:

```sql
CREATE TABLE "Usuarios" (
    "Id" INTEGER NOT NULL CONSTRAINT "PK_Usuarios" PRIMARY KEY AUTOINCREMENT,
    "Nome" TEXT NOT NULL,
    "Email" TEXT NOT NULL,
    "Ativo" INTEGER NOT NULL,
    "CriadoEm" TEXT NOT NULL
);

CREATE UNIQUE INDEX "IX_Usuarios_Email" ON "Usuarios" ("Email");
```

Repare que o SQLite guarda tudo como `INTEGER` ou `TEXT` (inclusive datas) e **não aplica** o `HasMaxLength(100)`; um SQL Server criaria `nvarchar(100)`. Os limites que importam devem ser validados também no código (Capítulo 21). O arquivo `guilda.db` nasce na pasta de onde a aplicação roda; você verá junto os arquivos `-shm` e `-wal` (o modo de diário do SQLite), e vale pôr `*.db*` no `.gitignore`. Para espiar o banco, use uma ferramenta como o DB Browser for SQLite ou uma extensão do VS Code.

Regras de ouro das migrations:

- Versione as migrations no Git, junto com o código.
- **Nunca edite uma migration já aplicada** (ainda mais se outra pessoa a aplicou). Crie uma nova.
- Uma mudança lógica por migration, com nome claro (`AdicionaPrioridadeEmTarefa`).
- `dotnet ef migrations remove` desfaz a **última**, só se ela ainda não foi aplicada.
- Em produção, gere um script SQL (ou um *bundle*, `dotnet ef migrations bundle`) e aplique no pipeline. Aplicar no startup é cômodo, mas arriscado com várias instâncias subindo juntas.

Em **desenvolvimento**, vale aplicar as migrations pendentes ao iniciar. Esta é a versão do `Program.cs` do capítulo, sem o banco de brinquedo:

```csharp
// src/Guilda.Api/Program.cs
using Guilda.Api.Data;
using Microsoft.EntityFrameworkCore;

var builder = WebApplication.CreateBuilder(args);

builder.Services.AddControllers();
builder.Services.AddOpenApi();
builder.Services.AddSingleton(TimeProvider.System);

// Scoped por padrão: uma instância do DbContext por requisição HTTP.
builder.Services.AddDbContext<GuildaDbContext>(opcoes =>
    opcoes.UseSqlite(builder.Configuration.GetConnectionString("Guilda")));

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

> [!CUIDADO] Mudou o modelo? Gere a migration
> Nas versões atuais do EF Core, se você alterar o modelo e esquecer de criar a migration, o `Migrate()` lança `InvalidOperationException` ("The model for context 'GuildaDbContext' has pending changes. Add a new migration..."). Lembre-se também de **recompilar** antes de rodar com `--no-build`, senão a migration nova não entra no assembly.

## CRUD com EF Core

Agora o `UsuariosController` do Capítulo 19 troca o banco de brinquedo (apague `UsuariosEmMemoria`) pelo `GuildaDbContext`. As actions viram assíncronas, porque falar com o banco é I/O:

```csharp
// src/Guilda.Api/Controllers/UsuariosController.cs
using Guilda.Api.Data;
using Guilda.Api.Dtos;
using Guilda.Api.Models;
using Microsoft.AspNetCore.Mvc;
using Microsoft.EntityFrameworkCore;

namespace Guilda.Api.Controllers;

[ApiController]
[Route("api/[controller]")]
public class UsuariosController : ControllerBase
{
    private readonly GuildaDbContext _db;
    private readonly TimeProvider _relogio;

    public UsuariosController(GuildaDbContext db, TimeProvider relogio)
    {
        _db = db;
        _relogio = relogio;
    }

    // GET /api/usuarios?busca=ana
    [HttpGet]
    public async Task<ActionResult<IEnumerable<UsuarioDto>>> Listar(
        [FromQuery] string? busca, CancellationToken ct)
    {
        var consulta = _db.Usuarios.AsNoTracking();

        if (!string.IsNullOrWhiteSpace(busca))
        {
            var padrao = $"%{busca}%";
            consulta = consulta.Where(u => EF.Functions.Like(u.Nome, padrao));
        }

        var dtos = await consulta
            .OrderBy(u => u.Nome)
            .Select(u => new UsuarioDto(u.Id, u.Nome, u.Email, u.Ativo))
            .ToListAsync(ct);

        return dtos;
    }

    // GET /api/usuarios/1
    [HttpGet("{id:int}")]
    public async Task<ActionResult<UsuarioDto>> ObterPorId(
        int id, CancellationToken ct)
    {
        var dto = await _db.Usuarios
            .AsNoTracking()
            .Where(u => u.Id == id)
            .Select(u => new UsuarioDto(u.Id, u.Nome, u.Email, u.Ativo))
            .FirstOrDefaultAsync(ct);

        return dto is null ? NotFound() : dto;
    }

    // POST /api/usuarios
    [HttpPost]
    public async Task<ActionResult<UsuarioDto>> Criar(
        CriarUsuarioDto dto, CancellationToken ct)
    {
        var usuario = new Usuario
        {
            Nome = dto.Nome,
            Email = dto.Email,
            CriadoEm = _relogio.GetUtcNow().UtcDateTime
        };

        _db.Usuarios.Add(usuario);
        await _db.SaveChangesAsync(ct); // aqui sai o INSERT e o Id é preenchido

        var criado = new UsuarioDto(
            usuario.Id, usuario.Nome, usuario.Email, usuario.Ativo);
        return CreatedAtAction(
            nameof(ObterPorId), new { id = usuario.Id }, criado);
    }
}
```

O que acontece por baixo:

- O EF mantém um **rastreador de mudanças** (*change tracker*). Todo objeto que ele carrega ou recebe tem um estado: `Added`, `Unchanged`, `Modified`, `Deleted` ou `Detached`. O `Add` marca o objeto como `Added`; alterar uma propriedade de um objeto carregado o marca como `Modified`; o `Remove` o marca como `Deleted`.
- Nada vai ao banco até o **`SaveChangesAsync`**: ele compara o estado dos objetos e dispara os `INSERT`, `UPDATE` e `DELETE` necessários, todos numa **transação**. O `Id` gerado volta preenchido no objeto.
- O `INSERT` do `POST`, como aparece no log:

```sql
INSERT INTO "Usuarios" ("Ativo", "CriadoEm", "Email", "Nome")
VALUES (@p0, @p1, @p2, @p3)
RETURNING "Id";
```

- O `FindAsync([id], ct)` busca pela chave primária (olhando primeiro o rastreador) e devolve a entidade **rastreada**, pronta para ser alterada ou removida. Você o usará na Missão 20.2.
- Para alterar muitas linhas de uma vez, sem carregá-las, existem `ExecuteUpdateAsync` e `ExecuteDeleteAsync`, que geram um único `UPDATE`/`DELETE` com `WHERE`.

> [!CUIDADO] O DbContext não é thread-safe
> Uma instância de `DbContext` atende **uma** requisição por vez e não pode ser usada em operações paralelas (nada de `Task.WhenAll` com consultas no mesmo contexto). Por isso o registro padrão é Scoped, e por isso você **nunca** deve guardar o contexto num singleton ou num campo estático.

> [!CUIDADO] E-mail repetido? Por enquanto, um erro 500
> O índice único do e-mail protege o banco: se você enviar o mesmo e-mail duas vezes, o `SaveChangesAsync` lança `DbUpdateException` (`UNIQUE constraint failed: Usuarios.Email`), e a API responde `500`. O banco é a **última** linha de defesa. No Capítulo 21 a regra passa a ser verificada antes, com uma resposta `400` decente, e o Capítulo 24 centraliza o tratamento de erros.

## Consultas LINQ e o SQL por trás

`_db.Usuarios` é um `IQueryable<Usuario>`. Diferente de um `IEnumerable<T>` (que opera sobre objetos já na memória), o `IQueryable` **monta uma consulta**: cada `Where`, `OrderBy` e `Select` acrescenta uma peça, e só ao *materializar* (`ToListAsync`, `FirstOrDefaultAsync`, `CountAsync`, `AnyAsync`) o EF traduz tudo em **um** SQL e o executa. É a execução adiada do Capítulo 18, agora com consequências reais. Para ver o SQL de uma consulta sem executá-la, use `ToQueryString()`:

```csharp
var consulta = db.Usuarios
    .AsNoTracking()
    .Where(u => u.Ativo && u.Nome.StartsWith("A"))
    .OrderBy(u => u.Nome)
    .Skip(10)
    .Take(10);

Console.WriteLine(consulta.ToQueryString());
```

```sql
SELECT "u"."Id", "u"."Ativo", "u"."CriadoEm", "u"."Email", "u"."Nome"
FROM "Usuarios" AS "u"
WHERE "u"."Ativo" AND "u"."Nome" LIKE 'A%'
ORDER BY "u"."Nome"
LIMIT @p OFFSET @p
```

> [!ROSETA] Pedra de Roseta: de array.filter() a SELECT
> | JavaScript (na memória) | LINQ | SQL |
> |---|---|---|
> | `filter` | `Where` | `WHERE` |
> | `map` | `Select` | colunas do `SELECT` |
> | `sort` | `OrderBy` | `ORDER BY` |
> | `slice(10, 20)` | `Skip(10).Take(10)` | `LIMIT` e `OFFSET` |
> | `length` | `CountAsync()` | `COUNT(*)` |
> | `some` | `AnyAsync()` | `EXISTS` |
>
> A sintaxe do LINQ é a mesma sobre uma `List<T>` ou sobre o banco. A diferença: sobre a lista, a conta é feita pelo seu programa; sobre o `IQueryable`, quem faz é o banco, e isso é muito mais eficiente.

> [!CUIDADO] Contains no SQLite diferencia maiúsculas de minúsculas
> `u.Nome.Contains("ana")` vira `instr("u"."Nome", 'ana') > 0` no SQLite, que **diferencia** maiúsculas: não acha "Ana". Em bancos como o SQL Server, a comparação depende da *collation* da coluna. Por isso o controller usa `EF.Functions.Like(u.Nome, padrao)`, que vira `LIKE` (e o `LIKE` do SQLite ignora a caixa para letras ASCII). Outra regra: o EF só traduz o que sabe traduzir. Chamar um método seu dentro do lambda do `Where` gera `InvalidOperationException` ("could not be translated"), e o EF não executa o filtro em silêncio na memória.

## Relacionamentos: Include

Carregar um `Usuario` **não** carrega as suas `Tarefas`: a propriedade fica com a lista vazia. Para trazê-las no mesmo pedido, use **`Include`** (carregamento *eager*), que gera um `JOIN`:

```csharp
var ana = await db.Usuarios
    .Include(u => u.Tarefas)
    .FirstAsync(u => u.Id == 1);

Console.WriteLine(ana.Tarefas.Count);   // 2
```

```sql
SELECT "u"."Id", "u"."Ativo", "u"."CriadoEm", "u"."Email", "u"."Nome",
       "t"."Id", "t"."Concluida", "t"."Titulo", "t"."UsuarioId"
FROM "Usuarios" AS "u"
LEFT JOIN "Tarefas" AS "t" ON "u"."Id" = "t"."UsuarioId"
WHERE "u"."Id" = 1
ORDER BY "u"."Id"
```

Para descer mais um nível, existe o `ThenInclude`. Se o `Include` trouxer coleções grandes, o `JOIN` repete as colunas do pai em cada linha filha; o `AsSplitQuery()` divide o pedido em duas consultas menores. Existe ainda o carregamento preguiçoso (*lazy loading*), que busca sob demanda, mas ele não vem ligado e costuma causar o problema da próxima seção. E repare: a API devolve **DTOs**, não entidades, porque o JSON de uma entidade com relações poderia expor dados demais e entrar em ciclos.

## Performance: AsNoTracking, projeção e N+1

Três hábitos que valem ouro:

- **`AsNoTracking()`** em toda consulta só de leitura. O rastreamento custa memória e tempo, e só serve para quem vai alterar o objeto e salvar.
- **Projeção com `Select`**: traga só as colunas de que precisa, direto num DTO, como o controller faz. Menos dados trafegam, e não há rastreamento.
- **Evite o N+1.** É o clássico: uma consulta traz N itens e, num laço, você dispara mais uma consulta **por item**.

```csharp
// N+1: 1 consulta para os usuários + 1 para cada usuário
var usuarios = await db.Usuarios.AsNoTracking().ToListAsync();
foreach (var u in usuarios)
{
    var pendentes = await db.Tarefas
        .CountAsync(t => t.UsuarioId == u.Id && !t.Concluida);
    Console.WriteLine($"{u.Nome}: {pendentes}");
}
```

Com 3 usuários, são 4 comandos SQL; com mil usuários, 1.001. O banco responde rápido a cada pedido, mas o tempo vai embora em idas e vindas. A cura é deixar o banco contar, numa só consulta:

```csharp
var linhas = await db.Usuarios.AsNoTracking()
    .Select(u => new
    {
        u.Nome,
        Pendentes = u.Tarefas.Count(t => !t.Concluida)
    })
    .ToListAsync();
```

O EF traduz isso em um único `SELECT` com subconsultas `COUNT(*)`. O sinal para desconfiar: **uma requisição que dispara dezenas de linhas `SELECT` no log**. Combine tudo com **paginação** (`Skip`/`Take`: nunca devolva a tabela inteira) e **índices** nas colunas que você filtra ou ordena (o `HasIndex` do `GuildaDbContext`).

Duas ferramentas finais. Para SQL cru, `FromSqlInterpolated` transforma cada `{variável}` em **parâmetro** (seguro contra injeção de SQL); jamais monte o texto concatenando strings (Capítulo 27). E, para várias gravações que precisam valer juntas, abra uma transação explícita:

```csharp
var email = "ana@guilda.dev";
var usuarios = await db.Usuarios
    .FromSqlInterpolated($"SELECT * FROM Usuarios WHERE Email = {email}")
    .AsNoTracking()
    .ToListAsync();

await using var transacao = await db.Database.BeginTransactionAsync();
// ... várias chamadas a SaveChangesAsync ...
await transacao.CommitAsync();
```

> [!DICA] Se você não olha o SQL, o ORM manda em você
> Deixe o log `Microsoft.EntityFrameworkCore.Database.Command` ligado em Development e abra o console a cada endpoint novo. Uma regra de bolso: *uma* ação do usuário deve gerar *poucas* consultas, independentemente do tamanho dos dados. Se a quantidade cresce com o número de linhas, procure um N+1.

> [!DICA] Seed é para dados de referência
> O `HasData` entra na migration e, portanto, vai para **todos** os bancos, produção inclusive. É ótimo para dados de referência (perfis, categorias). Aqui o usamos para um usuário de exemplo só por conveniência didática: num projeto real, dados de teste ficam em código de carga separado (como a `Bancada` da Missão 20.3). Para recomeçar do zero em desenvolvimento, rode `dotnet ef database drop` e depois `dotnet ef database update`.

## Missões práticas

> [!MISSAO] Missão 20.1 — Acordando o Arquivo
> Na API do Capítulo 19, instale `Microsoft.EntityFrameworkCore.Sqlite` e `...Design` (mesmo major do seu SDK), crie o `GuildaDbContext` com as entidades `Usuario` e `Tarefa`, configure a string de conexão, gere a migration `Inicial` e aplique-a com `dotnet ef database update`.
>
> **Quando terminar:** `dotnet ef migrations list` mostra `Inicial` sem `(Pending)`; o arquivo `guilda.db` existe; o script (`dotnet ef migrations script`) contém `CREATE TABLE "Usuarios"`, `CREATE TABLE "Tarefas"` com `ON DELETE CASCADE` e o índice único do e-mail. *Gabarito no Apêndice D.*

> [!MISSAO] Missão 20.2 — O balcão ligado ao Arquivo
> Troque o banco de brinquedo pelo `GuildaDbContext` no `UsuariosController` (apague `UsuariosEmMemoria` e seu registro). Use o código do capítulo para `Listar`, `ObterPorId` e `Criar` e **implemente você mesmo** `Atualizar` (`PUT`) e `Excluir` (`DELETE`) com `FindAsync` e `SaveChangesAsync`.
>
> **Quando terminar:** reiniciar a API **não** perde os dados; `PUT` e `DELETE` devolvem `204` para ids existentes e `404` para os demais; o log mostra o `UPDATE` e o `DELETE` correspondentes; apagar o usuário `1` apaga também as suas tarefas (cascata); enviar o mesmo e-mail duas vezes produz o `500` descrito no capítulo. *Gabarito no Apêndice D.*

> [!MISSAO] Missão 20.3 — A caçada ao N+1 (desafio do chefe)
> 1. Acrescente ao `GuildaDbContext` um índice composto em `Tarefa` por `UsuarioId` e `Concluida` (`HasIndex(t => new { t.UsuarioId, t.Concluida })`) e gere a migration `IndiceTarefasPendentes`.
> 2. Crie uma classe `Bancada` (arquivo de experimentos, para apagar depois) que, em Development, semeia 10 usuários com 3 tarefas cada (uma concluída) e mede, com `LogTo` e `RelationalEventId.CommandExecuted`, quantos comandos SQL cada versão executa: **(a)** a versão N+1 (lista os usuários e conta as tarefas pendentes em um laço) e **(b)** a versão com projeção (`Select` com `Count`).
> 3. Confirme que as duas devolvem exatamente o mesmo resultado.
>
> **Quando terminar:** a versão N+1 executa 1 + N comandos (N é o número de usuários; num banco recém-criado, 11 usuários, ou seja, 12 comandos) e a de projeção, 1; os resultados são idênticos; `dotnet ef migrations list` mostra as duas migrations aplicadas. *Gabarito no Apêndice D.*

> [!LOOT] Loot do Capítulo 20
> - Tabelas, PK, FK e índices são a base; `SELECT`, `INSERT`, `UPDATE`, `DELETE` e `JOIN` cobrem o essencial do SQL.
> - O EF Core mapeia classes em tabelas e LINQ em SQL; o `DbContext` é a sessão, e cada `DbSet<T>` é uma tabela. Use o mesmo major do seu SDK nos pacotes.
> - Fluent API para regras de persistência; migrations (`migrations add`, `database update`) versionam o esquema. Nunca edite uma migration aplicada.
> - `SaveChangesAsync` grava tudo numa transação; o *change tracker* sabe o que é `Added`, `Modified` e `Deleted`. `DbContext` é Scoped e não é thread-safe.
> - `IQueryable` monta a consulta e o banco a executa; veja o SQL no log ou com `ToQueryString()`. No SQLite, `Contains` diferencia caixa; use `EF.Functions.Like`.
> - `Include` carrega relacionamentos; `AsNoTracking` e projeções com `Select` aceleram leituras; N+1 se resolve deixando o banco fazer a conta.
>
> **Perguntas de revisão**
> 1. Qual a diferença entre `IEnumerable<T>` e `IQueryable<T>`, e por que isso importa para a performance?
> 2. O que é o problema do N+1, como você o reconhece no log e quais são duas formas de resolvê-lo?
> 3. Por que não se deve editar uma migration já aplicada? O que fazer no lugar?

## Gabarito

### Missão 20.1

```bash
cd src/Guilda.Api
dotnet add package Microsoft.EntityFrameworkCore.Sqlite --version "10.*"
dotnet add package Microsoft.EntityFrameworkCore.Design --version "10.*"
dotnet ef migrations add Inicial
dotnet ef database update
dotnet ef migrations list
dotnet ef migrations script
```

O `GuildaDbContext` é o mostrado no capítulo, e o `appsettings.json` ganha `"ConnectionStrings": { "Guilda": "Data Source=guilda.db" }`. Se aparecer `NU1202`, o major dos pacotes não bate com o do SDK (use `--version "8.*"` ou `"9.*"`). No script gerado, procure `FOREIGN KEY ("UsuarioId") REFERENCES "Usuarios" ("Id") ON DELETE CASCADE` e `CREATE UNIQUE INDEX "IX_Usuarios_Email"`.

### Missão 20.2

```csharp
// src/Guilda.Api/Controllers/UsuariosController.cs (actions novas)
// PUT /api/usuarios/1
[HttpPut("{id:int}")]
public async Task<IActionResult> Atualizar(
    int id, AtualizarUsuarioDto dto, CancellationToken ct)
{
    var usuario = await _db.Usuarios.FindAsync([id], ct);
    if (usuario is null)
        return NotFound();

    usuario.Nome = dto.Nome;
    usuario.Email = dto.Email;
    usuario.Ativo = dto.Ativo;
    await _db.SaveChangesAsync(ct); // o EF detecta o que mudou: UPDATE

    return NoContent();
}

// DELETE /api/usuarios/1
[HttpDelete("{id:int}")]
public async Task<IActionResult> Excluir(int id, CancellationToken ct)
{
    var usuario = await _db.Usuarios.FindAsync([id], ct);
    if (usuario is null)
        return NotFound();

    _db.Usuarios.Remove(usuario);
    await _db.SaveChangesAsync(ct);
    return NoContent();
}
```

O `FindAsync` devolve uma entidade **rastreada**. Alterar suas propriedades a deixa `Modified`, e o `SaveChangesAsync` emite o `UPDATE` só das colunas alteradas. O `Remove` a marca `Deleted`, e o `ON DELETE CASCADE` do banco apaga as tarefas. Atualizar para o e-mail de outro usuário dá `DbUpdateException` (`500`), que é o esperado por enquanto.

### Missão 20.3

```csharp
// src/Guilda.Api/Data/GuildaDbContext.cs (trecho alterado, em Tarefa)
modelBuilder.Entity<Tarefa>(e =>
{
    e.Property(t => t.Titulo).IsRequired().HasMaxLength(200);

    // Acelera "tarefas pendentes de um usuário".
    e.HasIndex(t => new { t.UsuarioId, t.Concluida });

    // ... o HasData continua igual
});
```

```bash
dotnet ef migrations add IndiceTarefasPendentes
```

```csharp
// src/Guilda.Api/Bancada.cs
using Guilda.Api.Data;
using Guilda.Api.Models;
using Microsoft.EntityFrameworkCore;
using Microsoft.EntityFrameworkCore.Diagnostics;

namespace Guilda.Api;

public static class Bancada
{
    public static async Task ExecutarAsync(string connectionString)
    {
        var comandos = 0;
        var opcoes = new DbContextOptionsBuilder<GuildaDbContext>()
            .UseSqlite(connectionString)
            .LogTo(_ => comandos++, [RelationalEventId.CommandExecuted])
            .Options;

        await using var db = new GuildaDbContext(opcoes);
        await SemearAsync(db);

        comandos = 0;
        var lenta = await ListarComN1Async(db);
        Console.WriteLine($"N+1:       {comandos} comandos SQL");

        comandos = 0;
        var rapida = await ListarComProjecaoAsync(db);
        Console.WriteLine($"Projeção:  {comandos} comando(s) SQL");

        Console.WriteLine(lenta.SequenceEqual(rapida)
            ? "Mesmo resultado nas duas versões."
            : "Resultados diferentes!");
    }

    private static async Task SemearAsync(GuildaDbContext db)
    {
        if (await db.Usuarios.AnyAsync(u => u.Id > 1))
            return;

        for (var i = 1; i <= 10; i++)
        {
            var usuario = new Usuario
            {
                Nome = $"Aventureiro {i}",
                Email = $"aventureiro{i}@guilda.dev",
                CriadoEm = DateTime.UtcNow
            };
            for (var t = 1; t <= 3; t++)
                usuario.Tarefas.Add(new Tarefa
                {
                    Titulo = $"Missão {t}",
                    Concluida = t == 1
                });
            db.Usuarios.Add(usuario);
        }
        await db.SaveChangesAsync();
    }

    // Uma consulta para os usuários + uma por usuário: N+1.
    private static async Task<List<string>> ListarComN1Async(GuildaDbContext db)
    {
        var resultado = new List<string>();
        var usuarios = await db.Usuarios.AsNoTracking()
            .OrderBy(u => u.Id).ToListAsync();

        foreach (var u in usuarios)
        {
            var pendentes = await db.Tarefas
                .CountAsync(t => t.UsuarioId == u.Id && !t.Concluida);
            resultado.Add($"{u.Nome}: {pendentes}");
        }
        return resultado;
    }

    // Uma única consulta: o banco conta por nós.
    private static async Task<List<string>> ListarComProjecaoAsync(
        GuildaDbContext db)
    {
        var linhas = await db.Usuarios.AsNoTracking()
            .OrderBy(u => u.Id)
            .Select(u => new
            {
                u.Nome,
                Pendentes = u.Tarefas.Count(t => !t.Concluida)
            })
            .ToListAsync();

        return linhas.Select(l => $"{l.Nome}: {l.Pendentes}").ToList();
    }
}
```

```csharp
// src/Guilda.Api/Program.cs (trecho, dentro do bloco de Development)
db.Database.Migrate();

await Guilda.Api.Bancada.ExecutarAsync(
    builder.Configuration.GetConnectionString("Guilda")!);
```

Com a Ana do seed e os 10 novos, são 11 usuários: o N+1 faz 1 consulta da lista mais 11 contagens (12 comandos), e a projeção faz uma só. O `LogTo` filtra o evento `CommandExecuted`, que dispara a cada SQL executado. A migration só mexe em índices (o EF abandona o índice próprio da FK, porque o composto, que começa por `UsuarioId`, já o cobre), então nenhuma classe de negócio muda. Apague a `Bancada` e a linha do `Program.cs` quando terminar.
