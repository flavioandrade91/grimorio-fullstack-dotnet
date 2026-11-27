---
numero: 19
titulo: ASP.NET Core Web API
subtitulo: O balcão de atendimento da Guilda
---

> [!CONTO] O balcão da Guilda
> Toda guilda que se preze tem um salão com balcão de atendimento. O aventureiro (o seu app Angular) chega com um pergaminho (a requisição HTTP) e o entrega na porta. Antes do balcão, o pergaminho atravessa um corredor de guardas: um confere o selo, outro anota a hora, outro verifica a permissão. Só então o atendente certo (o *controller*) lê o pedido, consulta o arquivo (os *serviços*) e devolve a resposta com o carimbo adequado: `200`, `201`, `404`...
>
> Esse salão é o **ASP.NET Core**. Neste capítulo você constrói a porta, o corredor e o balcão da API da Guilda. Ela nasce simples, com os dados na memória, e cresce nos capítulos seguintes.

## O que você vai conquistar

- Criar uma Web API com a CLI e entender o que o template gera no .NET 8, 9 e 10.
- Ler o `Program.cs`: o *builder*, os serviços e o pipeline de middlewares.
- Escrever um controller com rotas, *model binding*, validação e códigos de status.
- Usar a injeção de dependência e a configuração (`appsettings`).
- Comparar controllers com Minimal APIs e saber quando usar cada um.

## Criando o projeto da Guilda

Você precisa do SDK do .NET (`dotnet --version` mostra qual está instalado). Na pasta onde ficará a solução:

```bash
dotnet new sln -n Guilda
dotnet new webapi -n Guilda.Api -o src/Guilda.Api --use-controllers
dotnet sln add src/Guilda.Api
dotnet dev-certs https --trust
dotnet run --project src/Guilda.Api --launch-profile https
```

A **solution** agrupa projetos (hoje um; no Capítulo 21 serão quatro). No SDK do .NET 10 o `dotnet new sln` cria `Guilda.slnx`, o formato novo, em XML; nas versões anteriores, `Guilda.sln`. Os comandos `dotnet` tratam os dois do mesmo jeito. O `dev-certs` instala e confia no certificado HTTPS de desenvolvimento (o sistema pode pedir confirmação).

O template `webapi` gera por padrão uma **Minimal API** (desde o .NET 8); `--use-controllers` pede a versão com controllers, que é a deste livro. O template também sorteia portas. Para bater com o livro e com o Angular, abra `Properties/launchSettings.json` e deixe o perfil `https` com `"applicationUrl": "https://localhost:5001;http://localhost:5000"` (a porta do seu projeto pode variar; o importante é usar a mesma no front).

```text
src/Guilda.Api/
├─ Controllers/WeatherForecastController.cs   (exemplo: apague)
├─ Properties/launchSettings.json
├─ appsettings.json
├─ appsettings.Development.json
├─ Guilda.Api.csproj
├─ Guilda.Api.http
├─ WeatherForecast.cs                         (exemplo: apague)
└─ Program.cs
```

> [!CUIDADO] O template mudou entre as versões do .NET
> **.NET 8:** vem com Swashbuckle (`AddSwaggerGen`, `UseSwagger`, `UseSwaggerUI`) e uma tela do Swagger UI em `/swagger`. **.NET 9 e 10:** o Swashbuckle saiu do template, e entram `AddOpenApi()` e `MapOpenApi()`, que publicam só o **documento** OpenAPI (JSON) em `/openapi/v1.json`, e apenas em Development. Não existe tela de testes pronta: vamos montar uma no Capítulo 22. Se você usa o .NET 8, `AddOpenApi` não existe; mantenha as linhas do Swashbuckle que o seu template gerou. O resto do capítulo vale igual.

## Program.cs: o mapa do castelo

Sem os comentários, o `Program.cs` gerado pelo template com controllers é este:

```csharp
// src/Guilda.Api/Program.cs
var builder = WebApplication.CreateBuilder(args);

builder.Services.AddControllers();
builder.Services.AddOpenApi();

var app = builder.Build();

if (app.Environment.IsDevelopment())
{
    app.MapOpenApi();
}

app.UseHttpsRedirection();
app.UseAuthorization();
app.MapControllers();

app.Run();
```

O arquivo tem duas metades, separadas pelo `Build()`:

- **Antes do `Build()` (cadastro de serviços).** `CreateBuilder` monta o essencial: lê a configuração, liga o log, escolhe o servidor web (o **Kestrel**, que vem embutido) e cria o contêiner de injeção de dependência. Em `builder.Services` você *registra* o que a aplicação precisa (`AddControllers`, `AddOpenApi`...).
- **Depois do `Build()` (pipeline).** `app.Use...` e `app.Map...` montam a fila de middlewares por onde cada requisição passará. `app.Run()` coloca o servidor para ouvir.

Esse arquivo é o **ponto de composição** da aplicação: tudo se liga aqui.

## O pipeline de middlewares

Um **middleware** é uma peça que recebe a requisição, faz algo e decide se passa a bola para o próximo. A requisição entra pela primeira peça, segue pelas outras em **ordem** e, no fim, a resposta volta pelo mesmo caminho, na ordem inversa. É o corredor de guardas do conto. Um middleware pode ainda **interromper** a fila e responder na hora (é o que um guarda faz ao barrar quem não tem permissão).

```csharp
// src/Guilda.Api/Program.cs (trecho)
app.Use(async (contexto, proximo) =>
{
    Console.WriteLine($"-> {contexto.Request.Method} {contexto.Request.Path}");
    await proximo(contexto);        // chama o próximo da fila
    Console.WriteLine($"<- {contexto.Response.StatusCode}");
});

app.UseHttpsRedirection();
app.UseAuthorization();
app.MapControllers();
```

O trecho antes do `await proximo(contexto)` roda na **ida**; o trecho depois, na **volta**. As peças prontas seguem a mesma regra: `UseHttpsRedirection` redireciona HTTP para HTTPS, `UseAuthorization` confere permissões e `MapControllers` é a última parada, onde os controllers atendem. A **ordem importa**: autenticação vem antes da autorização, e o CORS (Capítulo 23) vem antes de ambas. Inverter a ordem costuma quebrar sem erro óbvio.

> [!ROSETA] Pedra de Roseta: do Mundo Angular ao Mundo ASP.NET
> | Mundo Angular | Mundo ASP.NET Core |
> |---|---|
> | interceptor do `HttpClient` | middleware do pipeline |
> | `Routes` e `path: 'usuarios/:id'` | `[Route]` e `[HttpGet("{id:int}")]` |
> | `@Injectable({ providedIn: 'root' })` | `AddSingleton` (ou `AddScoped`) |
> | `environment.ts` | `appsettings.json` |
> | `http.get<Usuario[]>(url)` | `ActionResult<IEnumerable<UsuarioDto>>` |
>
> O interceptor do Capítulo 16 age no **cliente**, antes de o pedido sair. O middleware age no **servidor**, antes de o pedido chegar ao controller. Os dois seguem a mesma ideia: uma fila de peças que enxergam a requisição e a resposta.

## Entidades e DTOs

Apague o exemplo `WeatherForecast` e crie as entidades do fio condutor do livro, em `Models/`. (No Capítulo 21 elas vão para o projeto `Guilda.Domain`.)

```csharp
// src/Guilda.Api/Models/Usuario.cs
namespace Guilda.Api.Models;

public class Usuario
{
    public int Id { get; set; }
    public string Nome { get; set; } = "";
    public string Email { get; set; } = "";
    public bool Ativo { get; set; } = true;
    public DateTime CriadoEm { get; set; }
    public List<Tarefa> Tarefas { get; set; } = new();
}
```

```csharp
// src/Guilda.Api/Models/Tarefa.cs
namespace Guilda.Api.Models;

public class Tarefa
{
    public int Id { get; set; }
    public string Titulo { get; set; } = "";
    public bool Concluida { get; set; }
    public int UsuarioId { get; set; }
}
```

Por que não devolver o `Usuario` direto? Porque a entidade é o **modelo interno** (inclui `Tarefas`, e amanhã incluiria uma senha). O que atravessa a fronteira é um **DTO** (*Data Transfer Object*): um record só com o que o cliente deve ver ou enviar. Ter um DTO para a entrada (`CriarUsuarioDto`) e outro para a saída (`UsuarioDto`) também impede que o cliente preencha campos que não deveria, como o `Id`.

```csharp
// src/Guilda.Api/Dtos/UsuarioDtos.cs
using System.ComponentModel.DataAnnotations;

namespace Guilda.Api.Dtos;

public record UsuarioDto(int Id, string Nome, string Email, bool Ativo);

public record CriarUsuarioDto(
    [Required, StringLength(100)] string Nome,
    [Required, EmailAddress] string Email);

public record AtualizarUsuarioDto(
    [Required, StringLength(100)] string Nome,
    [Required, EmailAddress] string Email,
    bool Ativo);
```

Os atributos entre colchetes (`[Required]`, `[EmailAddress]`...) são as regras de validação, as **Data Annotations**. Voltamos a elas já.

## Um banco de brinquedo na memória

Ainda não temos banco. Para o CRUD funcionar já, guardamos os usuários numa lista em memória. É um andaime: o Capítulo 20 o troca pelo Entity Framework Core.

```csharp
// src/Guilda.Api/Data/UsuariosEmMemoria.cs
using Guilda.Api.Models;

namespace Guilda.Api.Data;

// Banco de brinquedo, só para este capítulo.
// É singleton: precisa ser seguro para várias requisições simultâneas.
public class UsuariosEmMemoria
{
    private readonly object _trava = new();
    private readonly List<Usuario> _itens = [];
    private int _proximoId = 1;

    public UsuariosEmMemoria()
    {
        Adicionar(new Usuario { Nome = "Ana", Email = "ana@guilda.dev" });
        Adicionar(new Usuario { Nome = "Carlos", Email = "carlos@guilda.dev" });
    }

    public IReadOnlyList<Usuario> Listar(string? busca)
    {
        lock (_trava)
        {
            return _itens.Where(u => Combina(u, busca)).ToList();
        }
    }

    public Usuario? Obter(int id)
    {
        lock (_trava)
        {
            return _itens.FirstOrDefault(u => u.Id == id);
        }
    }

    public Usuario Adicionar(Usuario usuario)
    {
        lock (_trava)
        {
            usuario.Id = _proximoId++;
            _itens.Add(usuario);
            return usuario;
        }
    }

    private static bool Combina(Usuario u, string? busca) =>
        string.IsNullOrWhiteSpace(busca)
        || u.Nome.Contains(busca, StringComparison.OrdinalIgnoreCase);
}
```

> [!CUIDADO] Servidor é multitarefa: estado compartilhado exige trava
> Cada requisição roda em sua própria thread (Capítulo 18). Se duas delas mexerem na mesma `List<T>` ao mesmo tempo, a lista pode corromper. O `lock` garante que só uma entre por vez. Isso é um sinal: **estado compartilhado em memória é perigoso num servidor**. Por isso o dado vai para um banco no próximo capítulo.

## Controllers, rotas e status

Um **controller** é uma classe cujos métodos (as *actions*) atendem as rotas HTTP. Ele herda de `ControllerBase` e leva `[ApiController]`:

```csharp
// src/Guilda.Api/Controllers/UsuariosController.cs
using Guilda.Api.Data;
using Guilda.Api.Dtos;
using Guilda.Api.Models;
using Microsoft.AspNetCore.Mvc;

namespace Guilda.Api.Controllers;

[ApiController]
[Route("api/[controller]")]
public class UsuariosController : ControllerBase
{
    private readonly UsuariosEmMemoria _banco;
    private readonly TimeProvider _relogio;

    // O contêiner de DI entrega as duas dependências pelo construtor.
    public UsuariosController(UsuariosEmMemoria banco, TimeProvider relogio)
    {
        _banco = banco;
        _relogio = relogio;
    }

    // GET /api/usuarios?busca=ana
    [HttpGet]
    public ActionResult<IEnumerable<UsuarioDto>> Listar(
        [FromQuery] string? busca)
    {
        var dtos = _banco.Listar(busca).Select(ParaDto);
        return Ok(dtos);
    }

    // GET /api/usuarios/1
    [HttpGet("{id:int}")]
    public ActionResult<UsuarioDto> ObterPorId(int id)
    {
        var usuario = _banco.Obter(id);
        if (usuario is null)
            return NotFound();

        return ParaDto(usuario);
    }

    // POST /api/usuarios
    [HttpPost]
    public ActionResult<UsuarioDto> Criar(CriarUsuarioDto dto)
    {
        var usuario = _banco.Adicionar(new Usuario
        {
            Nome = dto.Nome,
            Email = dto.Email,
            CriadoEm = _relogio.GetUtcNow().UtcDateTime
        });

        return CreatedAtAction(
            nameof(ObterPorId), new { id = usuario.Id }, ParaDto(usuario));
    }

    private static UsuarioDto ParaDto(Usuario u) =>
        new(u.Id, u.Nome, u.Email, u.Ativo);
}
```

Peça por peça:

- **`[ApiController]`** liga comportamentos de API: exige rotas por atributo, valida o corpo automaticamente (devolvendo `400` com detalhes), infere de onde vem cada parâmetro e formata os erros como `ProblemDetails`.
- **`[Route("api/[controller]")]`**: o token `[controller]` vira o nome da classe sem o sufixo `Controller`. Resultado: `/api/usuarios`. O roteamento ignora maiúsculas e minúsculas (`/api/Usuarios` funciona igual; é a grafia que o documento OpenAPI mostra).
- **`[HttpGet("{id:int}")]`**: o verbo, mais um *template* de rota. `{id:int}` é uma **restrição**: `/api/usuarios/abc` nem chega à action (devolve `404`).
- **`ActionResult<T>`** permite devolver *ou* o dado (vira `200`) *ou* um resultado de status (`NotFound()`).
- **`CreatedAtAction`** devolve `201 Created` com o cabeçalho `Location` apontando para o novo recurso.
- **Actions síncronas** só servem enquanto o dado está na memória. Quando houver banco (Capítulo 20), elas viram `async Task<ActionResult<T>>`, recebem um `CancellationToken` e usam `await`, como você viu no Capítulo 18.

| Verbo | Atributo | Sucesso | Erro típico |
|---|---|---|---|
| GET (lista) | `[HttpGet]` | `200` + JSON | |
| GET por id | `[HttpGet("{id:int}")]` | `200` | `404` |
| POST | `[HttpPost]` | `201` + `Location` | `400` |
| PUT | `[HttpPut("{id:int}")]` | `204` | `404`, `400` |
| DELETE | `[HttpDelete("{id:int}")]` | `204` | `404` |

Registre o que o controller pede e suba a API:

```csharp
// src/Guilda.Api/Program.cs
using Guilda.Api.Data;

var builder = WebApplication.CreateBuilder(args);

builder.Services.AddControllers();
builder.Services.AddOpenApi();
builder.Services.AddSingleton<UsuariosEmMemoria>();
builder.Services.AddSingleton(TimeProvider.System);

var app = builder.Build();

if (app.Environment.IsDevelopment())
{
    app.MapOpenApi();
}

app.UseHttpsRedirection();
app.UseAuthorization();
app.MapControllers();

app.Run();
```

Teste com o `curl` (a opção `-k` aceita o certificado de desenvolvimento; `-i` mostra os cabeçalhos):

```bash
curl -k https://localhost:5001/api/usuarios/1
curl -k -i -X POST https://localhost:5001/api/usuarios \
  -H "Content-Type: application/json" \
  -d '{"nome":"Bia","email":"bia@guilda.dev"}'
```

```text
{"id":1,"nome":"Ana","email":"ana@guilda.dev","ativo":true}

HTTP/1.1 201 Created
Location: https://localhost:5001/api/Usuarios/3
{"id":3,"nome":"Bia","email":"bia@guilda.dev","ativo":true}
```

Repare que o JSON saiu em **camelCase** (`nome`, não `Nome`): o ASP.NET Core faz essa conversão por padrão, para casar com o seu TypeScript.

> [!DICA] Teste sem Postman: o arquivo .http
> O template cria `Guilda.Api.http`. Editores como o Visual Studio e extensões do VS Code executam esse arquivo com um clique em cada requisição, e ele vai para o Git junto com o projeto. No PowerShell, `curl` é um apelido de outro comando (use `curl.exe`), as aspas do JSON precisam de escape e a continuação de linha é a crase, não a barra invertida; por isso, prefira o `.http`.
>
> ```text
> @host = https://localhost:5001
>
> ### Cria um usuário
> POST {{host}}/api/usuarios
> Content-Type: application/json
>
> { "nome": "Bia", "email": "bia@guilda.dev" }
> ```

## Model binding e validação

O **model binding** é a mágica que converte a requisição HTTP em parâmetros C#. Ele olha a *fonte* de cada dado:

| Atributo | De onde vem | Exemplo |
|---|---|---|
| `[FromRoute]` | o caminho da URL | `/usuarios/{id}` |
| `[FromQuery]` | a query string | `?busca=ana` |
| `[FromBody]` | o corpo (JSON) | `CriarUsuarioDto dto` |
| `[FromHeader]` | um cabeçalho HTTP | `Authorization` |

Com `[ApiController]` você quase nunca os escreve: tipos **simples** (`int`, `string`) vêm da rota ou da query, e tipos **complexos** (os DTOs) vêm do corpo. Por isso `Criar(CriarUsuarioDto dto)` funciona sem `[FromBody]`.

A validação também é automática. Mande um nome vazio e um e-mail inválido:

```bash
curl -k -X POST https://localhost:5001/api/usuarios \
  -H "Content-Type: application/json" \
  -d '{"nome":"","email":"nao-e-email"}'
```

```json
{
  "type": "https://tools.ietf.org/html/rfc9110#section-15.5.1",
  "title": "One or more validation errors occurred.",
  "status": 400,
  "errors": {
    "Nome": ["The Nome field is required."],
    "Email": ["The Email field is not a valid e-mail address."]
  },
  "traceId": "00-2b9d685d16da0f20b8e980cfbf9bb603-fa953046f8dbf532-00"
}
```

A action nem chegou a rodar: `[ApiController]` respondeu `400` com um `ProblemDetails` (o formato padrão de erros de API, Capítulo 24). Outras respostas automáticas: JSON malformado vira `400`, e um `Content-Type` que não seja JSON vira `415 Unsupported Media Type`.

> [!CUIDADO] Atributos de validação em records vão no parâmetro
> Num record posicional, escreva `[Required] string Nome`, como acima. Se você usar o alvo `[property: Required]`, o MVC lança `InvalidOperationException` ("Record type ... has validation metadata defined on property ... that will be ignored") e a requisição vira `500`. Em classes comuns, os atributos vão na propriedade, como sempre.

## Injeção de dependência

Você viu o `UsuariosController` pedir `UsuariosEmMemoria` e `TimeProvider` no construtor. Quem os entrega é o **contêiner de injeção de dependência** (DI) embutido no .NET. Você *registra* cada serviço com um **tempo de vida** e, quando alguém o pede, o contêiner cria (ou reaproveita) a instância:

| Registro | Vida do objeto | Uso típico |
|---|---|---|
| `AddSingleton<T>()` | uma instância para a aplicação toda | cache, relógio, nosso banco de brinquedo |
| `AddScoped<T>()` | uma instância **por requisição** | `DbContext` e serviços de negócio |
| `AddTransient<T>()` | uma instância nova a cada pedido | serviços leves e sem estado |

Para trabalhar com contratos, registre interface e implementação: `AddScoped<IUsuarioService, UsuarioService>()` quer dizer "quando alguém pedir `IUsuarioService`, entregue um `UsuarioService`". Você fará isso no Capítulo 21. Alguns serviços já vêm prontos, como `ILogger<T>` (logs) e `IConfiguration` (configuração). O `ILogger<T>` registra eventos com *templates* (`_logger.LogInformation("Usuário {Id} criado", id)`; as chaves, e não a interpolação de texto, deixam o `Id` guardado como dado estruturado). O `T` vira a categoria que aparece no console, e o bloco `Logging` do `appsettings.json` define o nível mínimo de cada categoria (`Information`, `Warning`, `Error`...).

O próprio controller é criado **a cada requisição**, razão pela qual os dados do banco de brinquedo precisaram morar num singleton.

> [!CUIDADO] Um singleton não pode depender de um scoped
> Se `Preso` (singleton) pedir `Escopo` (scoped) no construtor, o objeto escopado ficaria "preso" para sempre dentro do singleton. Em Development, a aplicação nem sobe: `Cannot consume scoped service 'Escopo' from singleton 'Preso'`. Leia a mensagem com calma e ajuste o tempo de vida de quem depende.

## Configuração: appsettings

A configuração vem de várias fontes empilhadas; a de baixo vence a de cima: `appsettings.json` → `appsettings.{Ambiente}.json` → *user secrets* (só em Development) → variáveis de ambiente → argumentos de linha de comando. O ambiente vem da variável `ASPNETCORE_ENVIRONMENT` (o `launchSettings.json` a define como `Development` no `dotnet run`; sem ela, o padrão é `Production`). É o `environment.ts` do Angular, só que sem recompilar.

```json
{
  "Guilda": {
    "Nome": "Guilda dos Magos",
    "TamanhoMaximoPagina": 50
  }
}
```

Para ler, use o indexador, com `:` separando os níveis (`builder.Configuration["Guilda:Nome"]`), ou, melhor, o **padrão Options**: uma classe tipada ligada a uma seção do JSON.

```csharp
// src/Guilda.Api/Options/GuildaOptions.cs
namespace Guilda.Api.Options;

public class GuildaOptions
{
    public const string Secao = "Guilda";

    public string Nome { get; set; } = "";
    public int TamanhoMaximoPagina { get; set; } = 50;
}
```

```csharp
// src/Guilda.Api/Program.cs (trecho)
builder.Services.Configure<GuildaOptions>(
    builder.Configuration.GetSection(GuildaOptions.Secao));

// Em qualquer classe: injete IOptions<GuildaOptions> e use opcoes.Value
```

Nas variáveis de ambiente, o separador é o duplo sublinhado (`Guilda__Nome`). Uma string de conexão vive em `ConnectionStrings:Guilda` e é lida com `GetConnectionString("Guilda")`; você a usará no Capítulo 20.

> [!DICA] Segredos nunca vão para o appsettings.json
> O `appsettings.json` vai para o Git. Chaves e senhas, não. Em desenvolvimento, use o *user secrets*: `dotnet user-secrets init` e `dotnet user-secrets set "Jwt:Chave" "valor"` guardam o dado fora do projeto, e a configuração o lê sozinha. Em produção, variáveis de ambiente ou um cofre de segredos. O Capítulo 27 volta ao tema.

## Minimal APIs, para comparar

O mesmo "GET por id" escrito em **Minimal API**, que declara a rota e o código numa lambda, direto no `Program.cs`:

```csharp
// Program.cs (comparação: não use junto com o controller)
app.MapGet("/api/usuarios/{id:int}",
    (int id, UsuariosEmMemoria banco) =>
        banco.Obter(id) is { } u
            ? Results.Ok(new UsuarioDto(u.Id, u.Nome, u.Email, u.Ativo))
            : Results.NotFound());
```

| Critério | Controllers | Minimal APIs |
|---|---|---|
| Estrutura | uma classe por recurso, atributos | lambdas e `MapGroup` |
| Cerimônia | maior | menor |
| Filtros, validação, convenções | maduros e ricos | mais manuais |
| Organização em time grande | natural | exige disciplina |
| Cenário ideal | APIs grandes e duradouras | microsserviços e protótipos |

As duas coisas rodam no mesmo pipeline, e a escolha é de estilo. Este livro usa **controllers** porque o mercado corporativo os usa muito, porque dão uma organização previsível (um arquivo por recurso) e porque o projeto da Guilda vai crescer.

## Missões práticas

> [!MISSAO] Missão 19.1 — O primeiro "pong"
> Crie a solution `Guilda` e o projeto `Guilda.Api` com controllers (como no início do capítulo), apague o exemplo do tempo, fixe as portas `5000`/`5001` e adicione um `PingController` com a rota `GET /api/ping`, que devolve `{ "mensagem": "pong", "hora": ... }` com a hora UTC.
>
> **Quando terminar:** `curl -k https://localhost:5001/api/ping` devolve `200` com JSON em camelCase; `/api/PING` funciona igual; em Development, `/openapi/v1.json` (ou `/swagger` no .NET 8) lista a rota. *Gabarito no Apêndice D.*

> [!MISSAO] Missão 19.2 — O CRUD completo
> Implemente o `UsuariosController` e o `UsuariosEmMemoria` como no capítulo e **complete o CRUD**: adicione `Remover(int id)` ao banco de brinquedo e as actions `Atualizar` (`PUT /api/usuarios/{id}`, com `AtualizarUsuarioDto`) e `Excluir` (`DELETE /api/usuarios/{id}`).
>
> **Quando terminar:** `PUT` e `DELETE` de um id existente devolvem `204`; de um id inexistente, `404`; um `PUT` com e-mail inválido devolve `400` com `errors`; depois do `DELETE`, o `GET` do mesmo id devolve `404`. Teste os seis casos com o `.http` ou o `curl`. *Gabarito no Apêndice D.*

> [!MISSAO] Missão 19.3 — O portão com regras (desafio do chefe)
> Evolua a API com quatro peças que usam DI, configuração, pipeline e binding:
>
> 1. Uma classe `CronometroMiddleware` (com `RequestDelegate` no construtor e `InvokeAsync`) que registra no log o método, o caminho, o status e os milissegundos de cada requisição, registrada com `app.UseMiddleware<CronometroMiddleware>()` **antes** de `UseHttpsRedirection`.
> 2. Em `GuildaOptions`, a propriedade `LimiteDeUsuarios` (padrão 100), lida da seção `Guilda`.
> 3. O `POST /api/usuarios` devolve `409 Conflict` (com `Problem`) quando o banco já tem `LimiteDeUsuarios` usuários.
> 4. O `GET /api/usuarios` ganha o parâmetro `somenteAtivos` (padrão `false`).
>
> Para testar, ponha `"LimiteDeUsuarios": 3` no `appsettings.Development.json`.
>
> **Quando terminar:** o terceiro `POST` devolve `201` e o quarto, `409`; o log mostra uma linha por requisição, com o tempo; depois de um `PUT` desativar um usuário, `?somenteAtivos=true` o esconde. *Gabarito no Apêndice D.*

> [!LOOT] Loot do Capítulo 19
> - `dotnet new webapi --use-controllers` cria a API; o template varia por versão (Swashbuckle no .NET 8; `AddOpenApi`/`MapOpenApi`, só com o documento, no .NET 9 e 10).
> - `Program.cs` tem duas fases: cadastrar serviços (`builder.Services`) e montar o pipeline (`app.Use...`/`Map...`). A ordem dos middlewares importa.
> - Controller = `ControllerBase` + `[ApiController]` + `[Route]` + `[HttpGet/Post/Put/Delete]`; `ActionResult<T>` devolve dado ou status (`200`, `201`, `204`, `400`, `404`).
> - O model binding lê rota, query e corpo; `[ApiController]` valida DTOs com Data Annotations e responde `400` sozinho. Em records, o atributo vai no parâmetro.
> - A DI tem três vidas: singleton (aplicação), scoped (requisição) e transient (cada pedido). Singleton não depende de scoped.
> - Configuração em camadas (`appsettings`, ambiente, segredos, variáveis); o padrão Options tipa as seções.
> - Controllers e Minimal APIs convivem; o livro usa controllers.
>
> **Perguntas de revisão**
> 1. O que acontece, em ordem, com uma requisição que atravessa três middlewares até o controller e volta?
> 2. Por que o banco de brinquedo é `Singleton` e o controller não guarda a lista num campo dele?
> 3. Qual a diferença entre devolver `Ok(dto)`, `CreatedAtAction(...)` e `NoContent()`? Em qual verbo HTTP cada um é o mais comum?

## Gabarito

### Missão 19.1

```csharp
// src/Guilda.Api/Controllers/PingController.cs
using Microsoft.AspNetCore.Mvc;

namespace Guilda.Api.Controllers;

[ApiController]
[Route("api/[controller]")]
public class PingController : ControllerBase
{
    [HttpGet]
    public IActionResult Get() =>
        Ok(new { mensagem = "pong", hora = DateTime.UtcNow });
}
```

O `[controller]` transforma `PingController` em `/api/ping`, e o roteamento ignora a caixa das letras. O objeto anônimo é serializado em camelCase (`mensagem`, `hora`). Apague o `PingController` quando terminar: ele é só de treino.

### Missão 19.2

```csharp
// src/Guilda.Api/Data/UsuariosEmMemoria.cs (método novo)
public bool Remover(int id)
{
    lock (_trava)
    {
        return _itens.RemoveAll(u => u.Id == id) > 0;
    }
}
```

```csharp
// src/Guilda.Api/Controllers/UsuariosController.cs (actions novas)
// PUT /api/usuarios/1
[HttpPut("{id:int}")]
public IActionResult Atualizar(int id, AtualizarUsuarioDto dto)
{
    var usuario = _banco.Obter(id);
    if (usuario is null)
        return NotFound();

    usuario.Nome = dto.Nome;
    usuario.Email = dto.Email;
    usuario.Ativo = dto.Ativo;
    return NoContent();
}

// DELETE /api/usuarios/1
[HttpDelete("{id:int}")]
public IActionResult Excluir(int id)
{
    return _banco.Remover(id) ? NoContent() : NotFound();
}
```

O `PUT` busca o usuário, altera os campos e devolve `204` (sem corpo); o `[ApiController]` já devolveu `400` antes se o DTO fosse inválido. `Remover` devolve `true` quando algo foi removido, o que vira `204`, ou `404` caso contrário.

### Missão 19.3

```csharp
// src/Guilda.Api/Middlewares/CronometroMiddleware.cs
using System.Diagnostics;

namespace Guilda.Api.Middlewares;

public class CronometroMiddleware
{
    private readonly RequestDelegate _proximo;
    private readonly ILogger<CronometroMiddleware> _logger;

    public CronometroMiddleware(
        RequestDelegate proximo, ILogger<CronometroMiddleware> logger)
    {
        _proximo = proximo;
        _logger = logger;
    }

    public async Task InvokeAsync(HttpContext contexto)
    {
        var cronometro = Stopwatch.StartNew();

        await _proximo(contexto); // passa a bola para o próximo da fila

        _logger.LogInformation("{Metodo} {Caminho} -> {Status} em {Ms} ms",
            contexto.Request.Method,
            contexto.Request.Path,
            contexto.Response.StatusCode,
            cronometro.ElapsedMilliseconds);
    }
}
```

```csharp
// src/Guilda.Api/Options/GuildaOptions.cs
namespace Guilda.Api.Options;

public class GuildaOptions
{
    public const string Secao = "Guilda";

    public int LimiteDeUsuarios { get; set; } = 100;
}
```

```json
{
  "Guilda": {
    "LimiteDeUsuarios": 3
  }
}
```

```csharp
// src/Guilda.Api/Program.cs (trechos novos)
builder.Services.Configure<GuildaOptions>(
    builder.Configuration.GetSection(GuildaOptions.Secao));

// ...
app.UseMiddleware<CronometroMiddleware>();
app.UseHttpsRedirection();
```

```csharp
// src/Guilda.Api/Data/UsuariosEmMemoria.cs (Listar com o novo filtro)
public IReadOnlyList<Usuario> Listar(
    string? busca, bool somenteAtivos = false)
{
    lock (_trava)
    {
        return _itens
            .Where(u => Combina(u, busca) && (!somenteAtivos || u.Ativo))
            .ToList();
    }
}
```

```csharp
// src/Guilda.Api/Controllers/UsuariosController.cs (trechos alterados)
// usings novos: Guilda.Api.Options e Microsoft.Extensions.Options
private readonly GuildaOptions _opcoes;

public UsuariosController(
    UsuariosEmMemoria banco,
    TimeProvider relogio,
    IOptions<GuildaOptions> opcoes)
{
    _banco = banco;
    _relogio = relogio;
    _opcoes = opcoes.Value;
}

[HttpGet]
public ActionResult<IEnumerable<UsuarioDto>> Listar(
    [FromQuery] string? busca, [FromQuery] bool somenteAtivos = false)
{
    var dtos = _banco.Listar(busca, somenteAtivos).Select(ParaDto);
    return Ok(dtos);
}

[HttpPost]
public ActionResult<UsuarioDto> Criar(CriarUsuarioDto dto)
{
    if (_banco.Listar(null).Count >= _opcoes.LimiteDeUsuarios)
        return Problem(
            title: "Limite de usuários atingido",
            detail: $"A guilda só comporta {_opcoes.LimiteDeUsuarios}.",
            statusCode: StatusCodes.Status409Conflict);

    // ... (o restante do método continua igual)
}
```

O middleware cronometra a requisição inteira porque o `await _proximo(contexto)` só termina quando todo o resto do pipeline respondeu. O `IOptions<GuildaOptions>` chega por injeção e o valor `3` do `appsettings.Development.json` vence o padrão `100` da classe. O `Problem(...)` com `statusCode` `409` gera um `ProblemDetails`. No log, uma linha como `POST /api/usuarios -> 409 em 34 ms`.
