---
numero: 22
titulo: O Contrato entre os Reinos
subtitulo: O tratado que o Angular e o .NET assinam
---

> [!CONTO] O tratado da fronteira
> Dois reinos dividem uma fronteira. Ao norte, o Reino Angular fala TypeScript. Ao sul, o Reino .NET fala C#. Nenhum entende a língua do outro, então tudo o que cruza a ponte viaja em cartas escritas num idioma neutro: o JSON.
>
> Só que carta sem tratado vira briga. Se o sul escreve `nome` e o norte espera `name`, o mensageiro entrega o pergaminho e ninguém consegue ler. Neste capítulo você vai redigir o **contrato** da ponte: o que cada carta contém, como os erros são avisados e como mudar o tratado sem declarar guerra.

## O que você vai conquistar

- Escrever, lado a lado, o DTO em C# e a `interface` em TypeScript que descrevem o mesmo JSON.
- Defender, com argumentos, por que a API usa status HTTP + corpo direto + `ProblemDetails` em vez de um envelope.
- Publicar o contrato com OpenAPI e consumi-lo, inclusive gerando tipos TypeScript a partir dele.
- Evitar as armadilhas da fronteira: datas, enums, `decimal` e `long`.
- Evoluir a API sem quebrar o front (versionamento).

## O que é um contrato e por que ele quebra em silêncio

Um **contrato de API** é o conjunto de acordos entre quem serve e quem consome: rotas e verbos, formato dos corpos de requisição e resposta, códigos de status, formato dos erros e o tipo de cada campo. Ele existe nos dois lados da ponte, e é aí que mora o perigo: o `UsuarioDto` do C# e a `interface Usuario` do TypeScript são **duas cópias manuais** do mesmo desenho. Se alguém muda uma e esquece a outra, nada avisa.

> [!CUIDADO] O generic do HttpClient não valida nada
> TypeScript só existe até a compilação. No navegador, o que chega é JSON puro, e o `<Usuario>` em `http.get<Usuario>()` é uma **promessa sua** ao compilador, não uma verificação.
>
> ```ts
> // Compila. Mas se a API passar a mandar "name" em vez de "nome",
> // u.nome será undefined e o erro estoura aqui, em runtime.
> this.http.get<Usuario>(`${this.url}/1`)
>   .subscribe((u) => console.log(u.nome.length));
> ```
>
> A defesa é tornar o contrato **explícito, versionado e, sempre que possível, gerado** a partir de uma única fonte da verdade. É o que você verá neste capítulo.

## DTO e interface: o mesmo JSON, dois idiomas

Um **DTO** (*Data Transfer Object*) é um objeto feito só para viajar pela rede. Ele não é a entidade `Usuario` do banco: a entidade tem `Tarefas` e, a partir do Capítulo 23, o hash da senha; o DTO tem apenas o que o cliente pode ver. Expor a entidade direto é o jeito mais rápido de vazar um campo secreto.

Do lado do C#, o `UsuarioDto` que você criou no Capítulo 21:

```csharp
// src/Guilda.Application/Dtos/UsuarioDtos.cs  (trecho)
public record UsuarioDto(int Id, string Nome, string Email, bool Ativo);
```

Do lado do TypeScript, a `interface` que já criamos no Capítulo 16, em `usuario.model.ts`, junto com `CriarUsuario`, `AtualizarUsuario` e `PagedResult<T>`. Nenhum deles é redefinido aqui: o objetivo é ver os dois lados **juntos**. As peças realmente novas do capítulo (`Papel`, `ProblemDetails`) aparecem mais adiante.

```ts
// src/app/features/usuarios/usuario.model.ts  (já existe: Capítulo 16)
export interface Usuario {
  id: number;
  nome: string;
  email: string;
  ativo: boolean;
}
```

No meio, o JSON que de fato atravessa a ponte:

```json
{ "id": 1, "nome": "Ana", "email": "ana@guilda.dev", "ativo": true }
```

O ASP.NET Core usa o `System.Text.Json` com os padrões "web": escreve em **camelCase** (`Nome` vira `nome`) e lê sem diferenciar maiúsculas. Por isso o front nunca precisa saber que o C# usa PascalCase. Para fugir do padrão em um campo específico, existe `[JsonPropertyName("nome_completo")]`.

> [!ROSETA] Pedra de Roseta: os tipos que cruzam a ponte
> Cada tipo de um lado tem o seu equivalente do outro:
>
> | Mundo TS/Angular | Mundo C#/.NET |
> |---|---|
> | `number` | `int`, `double` (e, com cuidado, `decimal` e `long`) |
> | `string` | `string`, `Guid` |
> | `boolean` | `bool` |
> | `string` em ISO 8601 | `DateTime`, `DateTimeOffset` |
> | `T[]` | `List<T>`, `IReadOnlyList<T>` |
> | união com `null` | `T?` (com nullable habilitado) |
> | `Record<string, T>` | `Dictionary<string, T>` |
> | união de literais (`'Admin'`...) | `enum Papel` (serializado como texto) |
> | `interface Usuario` | `record UsuarioDto` |

### null e opcional não são a mesma coisa

Em TypeScript, `campo?: string` significa "o campo pode **não existir**". Em C#, `string? Descricao` significa "o campo existe e pode valer `null`". Por padrão o ASP.NET escreve `"descricao": null`, ou seja, a propriedade **está presente**. O tipo certo no TS é, portanto, `descricao: string | null`. Só use `?` se você configurar o servidor para omitir nulos (`DefaultIgnoreCondition = JsonIgnoreCondition.WhenWritingNull`) e documentar essa escolha.

### `PagedResult<T>`: o mesmo generic nos dois idiomas

Listas grandes não viajam inteiras. A resposta traz uma **página** mais os metadados que a tela precisa para desenhar a paginação. Os dois lados já existem (Capítulos 16 e 21):

```csharp
// src/Guilda.Application/Dtos/PagedResult.cs  (Capítulo 21)
public record PagedResult<T>(
    IReadOnlyList<T> Itens, int Total, int Pagina, int Tamanho);
```

```ts
// usuario.model.ts  (já existe, Capítulo 16; aqui só para comparar)
export interface PagedResult<T> {
  itens: T[];
  total: number;
  pagina: number;
  tamanho: number;
}
```

```json
{ "itens": [ { "id": 1, "nome": "Ana", "email": "ana@guilda.dev",
               "ativo": true } ],
  "total": 25, "pagina": 1, "tamanho": 10 }
```

Repare que `PagedResult<T>` é um tipo **genérico** dos dois lados: o `T` do C# vira o `T` do TypeScript, e `PagedResult<UsuarioDto>` corresponde a `PagedResult<Usuario>`. A paginação completa (consulta, ordenação e tela) fica para o Capítulo 24.

## Envelope ou status HTTP?

No Capítulo 7, para ensinar generics, você embrulhou toda resposta num **envelope**, o `RespostaAPI<TData>`:

```json
{ "status": 404, "mensagem": "Usuário não encontrado", "dados": null }
```

Didaticamente, ele é ótimo para ensinar generics. Na prática REST, o padrão do mercado é outro: **o status HTTP carrega o resultado, o corpo carrega só os dados** (ou, em caso de erro, um `ProblemDetails`).

```csharp
// src/Guilda.Api/Controllers/UsuariosController.cs  (trecho)

// ANTES (envelope): sempre 200, o erro vai escondido no corpo.
[HttpGet("{id:int}")]
public async Task<RespostaApi<UsuarioDto>> ObterPorId(
    int id, CancellationToken ct)
{
    var usuario = await _servico.ObterPorIdAsync(id, ct);
    return usuario is null
        ? new RespostaApi<UsuarioDto>(404, "Não achei", null)
        : new RespostaApi<UsuarioDto>(200, "Sucesso", usuario);
}

// DEPOIS (padrão REST): o `ObterPorId` do Capítulo 21. O 404 é de verdade.
[HttpGet("{id:int}")]
public async Task<ActionResult<UsuarioDto>> ObterPorId(
    int id, CancellationToken ct)
{
    var usuario = await _servico.ObterPorIdAsync(id, ct);
    return usuario is null ? NotFound() : usuario;
}
```

No cliente, a diferença aparece no código de todo mundo que consome a API:

```ts
// ANTES: toda chamada desembrulha e confere o status à mão.
obterNoEnvelope(id: number): Observable<Usuario> {
  return this.http
    .get<RespostaAPI<Usuario>>(`${this.url}/${id}`)
    .pipe(map((r) => {
      if (r.status !== 200) throw new Error(r.mensagem);
      return r.dados; // e dados pode ser null...
    }));
}

// DEPOIS (o `obter` do Capítulo 16): o 404 cai em `error`.
obter(id: number): Observable<Usuario> {
  return this.http.get<Usuario>(`${this.url}/${id}`);
}
```

Por que o segundo modelo vence:

1. **Duas verdades.** Com envelope, a resposta diz `200 OK` no cabeçalho e `404` no corpo. Proxies, CDNs, logs e ferramentas de monitoramento só enxergam o cabeçalho e registram um sucesso.
2. **Ferramentas já entendem status.** O `HttpClient` manda qualquer resposta fora da faixa 2xx para o canal de erro do Observable. Interceptors, `retry` e `catchError` (Capítulo 16) dependem disso. O envelope joga fora esse trabalho de graça.
3. **Cache e semântica.** Um `200` com erro dentro pode ser guardado em cache. Um `429` com `Retry-After` ou um `401` com `WWW-Authenticate` têm comportamento definido no protocolo.
4. **Tipos mais honestos.** No envelope, `dados` é sempre opcional. Sem ele, o corpo de sucesso é só o dado, e o OpenAPI consegue descrever **cada status** com o seu tipo (200 → `UsuarioDto`, 404 → `ProblemDetails`).
5. **Padrão público.** A **RFC 9457** (sucessora da RFC 7807) define o `application/problem+json`. Qualquer cliente HTTP do mundo sabe lê-lo.

Um erro no padrão fica assim (o texto de `type` varia conforme a versão do .NET):

```json
{
  "type": "https://tools.ietf.org/html/rfc9110#section-15.5.5",
  "title": "Not Found",
  "status": 404,
  "traceId": "00-b359c2a1ff28f3c0be484e37d829efc8-a8b0dcbcad19d62d-00"
}
```

E o espelho dele no TypeScript, que você vai usar até o fim do livro:

```ts
// src/app/shared/models/problem-details.ts
export interface ProblemDetails {
  type?: string;
  title?: string;
  status?: number;
  detail?: string;
  instance?: string;
  traceId?: string;
  errors?: Record<string, string[]>; // só nos erros de validação
}
```

**Quando o envelope ainda aparece?** Em quatro situações legítimas. Primeira: APIs de terceiros ou sistemas legados que você não controla (a solução é isolá-los com um *Adapter*, no Capítulo 25). Segunda: GraphQL, que responde `200` e leva os erros no corpo por design. Terceira: operações em lote com sucesso parcial, em que cada item tem o seu resultado (o HTTP até tem o `207 Multi-Status` para isso). Quarta: envelopes de **metadados**, como o próprio `PagedResult<T>`. Ele não duplica o status, apenas acompanha os dados com o que a tela precisa.

> [!DICA] Regra de bolso
> Se o HTTP já tem uma palavra para o que você quer dizer, use a palavra do HTTP. `201 Created` com `Location` para criação, `204 No Content` para atualizar e excluir, `404`, `409` e `401` para o que eles significam. O corpo fica para o que o HTTP não consegue dizer: os dados e o detalhe do erro.

## Documentando o contrato com OpenAPI

**OpenAPI** é uma especificação (um arquivo JSON ou YAML) que descreve a API inteira: rotas, parâmetros, corpos, status e schemas. **Swagger** é o nome histórico do projeto e das ferramentas em torno dele, como a Swagger UI, a página interativa onde você testa os endpoints. Documento OpenAPI é o contrato em forma legível por máquina.

No .NET 9 em diante, o template de Web API gera o documento sozinho com `AddOpenApi()` e `MapOpenApi()` (o pacote `Microsoft.AspNetCore.OpenApi`), e o `Program.cs` do Capítulo 21 já os tem. Falta só a interface visual, que vem do pacote `Swashbuckle.AspNetCore.SwaggerUI`. Como nos Capítulos 19 a 21, fixe o *major* com `--version "10.*"` (o mesmo do seu SDK; troque o `10` se o seu for outro), senão o `dotnet add package` pode trazer uma versão que mira um .NET mais novo e falhar com `NU1202`:

```bash
dotnet add src/Guilda.Api package \
  Swashbuckle.AspNetCore.SwaggerUI --version "10.*"
```

```csharp
// src/Guilda.Api/Program.cs  (trecho: o bloco de desenvolvimento)
if (app.Environment.IsDevelopment())
{
    app.MapOpenApi();                     // GET /openapi/v1.json
    app.UseSwaggerUI(o =>                 // a página interativa: /swagger
        o.SwaggerEndpoint("/openapi/v1.json", "Guilda v1"));
    // ... o Migrate() do Capítulo 21 continua aqui
}
```

No .NET 8, o template usava o **Swashbuckle** completo:

```csharp
// .NET 8 (template com Swashbuckle.AspNetCore)
builder.Services.AddEndpointsApiExplorer();
builder.Services.AddSwaggerGen();
// ...
app.UseSwagger();       // /swagger/v1/swagger.json
app.UseSwaggerUI();     // /swagger
```

Os pacotes mudam de nome com o tempo: se o seu template for diferente, siga o que ele gerou. Outras bibliotecas, como a Scalar (`Scalar.AspNetCore`), oferecem uma interface alternativa sobre o mesmo documento.

Para o documento ficar rico, declare o que cada rota devolve. Com `ActionResult<T>`, o tipo do sucesso é inferido. Os erros você anuncia com atributos:

```csharp
// src/Guilda.Api/Controllers/UsuariosController.cs  (trecho)
[HttpGet("{id:int}")]
[ProducesResponseType<UsuarioDto>(StatusCodes.Status200OK)]
[ProducesResponseType<ProblemDetails>(StatusCodes.Status404NotFound)]
public async Task<ActionResult<UsuarioDto>> ObterPorId(
    int id, CancellationToken ct) { /* ... como no Capítulo 21 ... */ }
```

Abrindo `/openapi/v1.json`, o seu `PagedResult<UsuarioDto>` aparece assim (trecho simplificado):

```json
{
  "PagedResultOfUsuarioDto": {
    "type": "object",
    "properties": {
      "itens": { "type": "array",
                 "items": { "$ref": "#/components/schemas/UsuarioDto" } },
      "total": { "type": "integer", "format": "int32" }
    }
  }
}
```

Note o nome: o OpenAPI não tem generics. Cada versão fechada do tipo (`PagedResult<UsuarioDto>`) vira um schema próprio, `PagedResultOfUsuarioDto`.

> [!CUIDADO] O documento pode mentir
> O OpenAPI gerado reflete as **opções de JSON usadas na geração**, e elas nem sempre coincidem com as dos controllers. Dois casos reais, vistos ao testar os exemplos deste livro no .NET 10:
>
> - Registrar `JsonStringEnumConverter` só em `AddControllers().AddJsonOptions(...)` faz a **resposta** sair como texto (`"Admin"`), mas o **documento** continuar descrevendo o enum como `integer`. A saída é pôr `[JsonConverter(typeof(JsonStringEnumConverter))]` no próprio `enum`: um lugar só, valendo para os dois.
> - Inteiros podem aparecer como `integer` **ou** `string` no schema, porque o JSON web aceita números escritos como texto na leitura. O client gerado sai com `number | string`. Se isso acontecer, ajuste o `Program.cs` e gere de novo:
>
> ```csharp
> // src/Guilda.Api/Program.cs  (trecho; precisa de
> // using System.Text.Json.Serialization;)
> builder.Services.ConfigureHttpJsonOptions(o =>
>     o.SerializerOptions.NumberHandling = JsonNumberHandling.Strict);
> ```
>
> Moral: **olhe o documento gerado**. Ele é o contrato que o front vai receber.

## Gerando o client TypeScript

Com o documento em mãos, você não precisa digitar interfaces à mão. O fluxo é sempre o mesmo, e só a ferramenta muda:

1. Exportar o `openapi.json` da API (e versioná-lo no repositório).
2. Rodar um gerador para produzir código TypeScript.
3. Importar o resultado no Angular. Jamais editar o código gerado à mão: a próxima geração apaga a alteração.

```bash
# Com a API rodando (o -k aceita o certificado de desenvolvimento):
curl -k https://localhost:5001/openapi/v1.json -o openapi.json

# Opção leve: só os TIPOS (pacote npm openapi-typescript):
npx openapi-typescript openapi.json -o src/app/api/schema.d.ts

# Opção completa: tipos + serviços Angular (openapi-generator, exige Java):
npx @openapitools/openapi-generator-cli generate \
  -i openapi.json -g typescript-angular -o src/app/api
```

A opção leve, aplicada ao documento da Guilda, produz tipos como estes (trecho real, reformatado):

```ts
// src/app/api/schema.d.ts  (gerado, trecho; não edite)
Categoria: "Arma" | "Armadura" | "Pocao";
PagedResultOfUsuarioDto: {
    itens: components["schemas"]["UsuarioDto"][];
    total: number;
    pagina: number;
    tamanho: number;
};
```

O **NSwag** é a alternativa mais popular entre times .NET: gera tanto o documento quanto o client TypeScript (com templates para Angular). Ele costuma ser configurado por um arquivo de configuração versionado no repositório, e a documentação oficial descreve o formato e as opções de linha de comando atuais. Consulte-a em vez de copiar comandos de tutoriais antigos.

| Abordagem | Vantagem | Custo |
|---|---|---|
| Interfaces à mão | Simples, legível, sem dependência | Deriva em silêncio |
| Só tipos gerados | Sem deriva, código seu | Nomes como `PagedResultOfUsuarioDto` |
| Client completo gerado | Zero código de HTTP à mão | Código verboso, atrelado ao gerador |

Não existe resposta única. Para uma API de dez endpoints, interfaces à mão com disciplina funcionam. Quando a API cresce ou há vários times, gere.

> [!DICA] Faça o build falhar quando o contrato mudar
> Exporte o `openapi.json` no pipeline (Capítulo 28), regenere os tipos e rode `git diff --exit-code`. Se o back mudou o contrato e o front não acompanhou, a pipeline fica vermelha **antes** de a tela quebrar no navegador do usuário.

## Versionamento

Nem toda mudança quebra o front. A pergunta que decide tudo é: *um cliente antigo continua funcionando?*

| Mudança no servidor | Quebra o front? |
|---|---|
| Adicionar campo na resposta | Não (o TS ignora o que não conhece) |
| Adicionar endpoint novo | Não |
| Renomear ou remover campo | **Sim** |
| Mudar o tipo de um campo | **Sim** |
| Tornar obrigatório um campo antes opcional na requisição | **Sim** |
| Adicionar valor a um enum | Pode, se o front tiver um `switch` sem `default` |

O princípio do **leitor tolerante** ajuda: o cliente usa só o que precisa e ignora o resto. Quando a quebra é inevitável, publique uma **nova versão** e mantenha a antiga por um tempo combinado. As três estratégias mais comuns:

| Estratégia | Exemplo |
|---|---|
| Na URL | `/api/v2/usuarios` |
| Na query string | `/api/usuarios?api-version=2.0` |
| Em header | `X-Api-Version: 2.0` |

A versão na URL é a mais visível e fácil de testar no navegador. No ASP.NET, o pacote `Asp.Versioning.Mvc` implementa as três (veja sua documentação para a configuração). A Guilda segue sem versão enquanto existir um só front, mas agora você sabe onde a porta está.

## Datas, enums, decimais e números grandes na fronteira

É aqui que contratos aparentemente corretos explodem. Quatro tipos do C# **não** viajam do mesmo jeito que parecem.

### Datas: ISO 8601 e UTC

Datas viajam como texto no formato **ISO 8601**. O que decide o comportamento no navegador é o sufixo:

```text
DateTimeKind.Utc         -> "2026-03-01T14:30:00Z"
DateTimeKind.Unspecified -> "2026-03-01T14:30:00"         (sem Z!)
DateTimeOffset (-03:00)  -> "2026-03-01T11:30:00-03:00"
```

No JavaScript, `new Date("2026-03-01T14:30:00")` (sem `Z`) é interpretado como **hora local**; com `Z`, como UTC. Uma data sem sufixo vira horários diferentes em máquinas diferentes. E há uma pegadinha clássica no .NET: o EF Core **não guarda o `Kind`**. O SQLite grava a data como texto, e um `DateTime` lido do banco chega como `Unspecified`, que sai sem `Z` no JSON. O seed do Capítulo 20 até usa `DateTimeKind.Utc`, e o serviço do Capítulo 21 grava `GetUtcNow().UtcDateTime`, mas isso só vale enquanto o objeto está na memória: na volta do banco o `Kind` se perde (veja também os Capítulos 20 e 21).

O `UsuarioDto` do Capítulo 21 não carrega `CriadoEm`, então a pegadinha não aparece nas rotas da Guilda. Para vê-la (e para o dia em que algum DTO expuser uma data), um endpoint de laboratório basta; apague-o depois:

```csharp
// src/Guilda.Api/Controllers/LabDatasController.cs  (só para o laboratório)
using Guilda.Infrastructure.Data;
using Microsoft.AspNetCore.Mvc;
using Microsoft.EntityFrameworkCore;

namespace Guilda.Api.Controllers;

[ApiController]
[Route("api/lab/data")]
public class LabDatasController(GuildaDbContext db) : ControllerBase
{
    [HttpGet("{id:int}")]
    public async Task<object> Obter(int id)
    {
        var u = await db.Usuarios.AsNoTracking().FirstAsync(x => x.Id == id);
        return new { u.Id, u.CriadoEm };
    }
}
```

Com o código do Capítulo 21 como está, `GET /api/lab/data/1` responde `{"id":1,"criadoEm":"2026-01-10T00:00:00"}`, sem `Z`. A correção fica no `GuildaDbContext` do Capítulo 21, dentro do bloco `Entity<Usuario>` do `OnModelCreating`:

```csharp
// src/Guilda.Infrastructure/Data/GuildaDbContext.cs  (trecho)
e.Property(u => u.CriadoEm).HasConversion(
    v => v,                                     // gravar: como está
    v => DateTime.SpecifyKind(v, DateTimeKind.Utc)); // ler: é UTC
```

Agora a mesma rota devolve `"criadoEm":"2026-01-10T00:00:00Z"`. É só configuração do modelo: o esquema do banco não muda e **não** há migration nova (o `dotnet ef migrations has-pending-model-changes` confirma).

Para datas **sem hora** (aniversário, vencimento), o C# tem `DateOnly`, que viaja como `"2026-03-01"`. Cuidado no front: `new Date("2026-03-01")` (só data) é lido como meia-noite **UTC**, e no Brasil isso aparece como 28 de fevereiro às 21h. Trate datas puras como texto ou monte o `Date` pelas partes.

Regra de ouro: **UTC na rede, fuso local só na tela.** O `date` pipe do Angular (Capítulo 11) aceita a string ISO e já converte para o fuso do usuário.

### Enums: texto, não número

Por padrão, o `System.Text.Json` serializa `enum` como **número** (`Papel.Admin` vira `1`). É frágil: se alguém reordenar o enum no C#, o número muda de significado sem nenhum erro de compilação. Prefira texto:

```csharp
// src/Guilda.Domain/Entities/Papel.cs
using System.Text.Json.Serialization;

namespace Guilda.Domain.Entities;

[JsonConverter(typeof(JsonStringEnumConverter))]
public enum Papel
{
    Membro,
    Admin
}
```

(O `System.Text.Json` faz parte do .NET, não é pacote externo, então o Domain continua puro. O `Papel` é um tipo novo e ainda não é usado por ninguém: no Capítulo 23, o `Usuario` do Capítulo 21 ganha a propriedade `Papel`, com a migration correspondente.)

```ts
// src/app/features/usuarios/usuario.model.ts  (trecho: NOVO neste capítulo)
export type Papel = 'Membro' | 'Admin'; // "Admin" no JSON
```

O texto é o **nome do membro** no C# (`"Admin"`). No front, uma união de literais dá autocompletar e checagem de `switch`, ao contrário do `enum` numérico do TypeScript. Se o servidor ganhar um valor novo, trate o caso `default` no front em vez de assumir que a lista nunca cresce.

### Decimais: o dinheiro e os 53 bits

O C# `decimal` é exato em base 10. O `number` do JavaScript é um *double* binário, e por isso `0.1 + 0.2` dá `0.30000000000000004`. O JSON do `decimal` sai como número (`"preco": 19.90`), e o `JSON.parse` o lê como double: o `19.90` vira `19.9` (o zero final some, o valor se mantém). Para **exibir**, tudo bem. O problema é **calcular**. As regras:

- Cálculo que vale dinheiro (total do pedido, imposto) acontece no servidor.
- O front formata e exibe (o `currency` pipe cuida disso).
- Se o front precisar de exatidão, trafegue **centavos como inteiro** (`long`/`number`) ou o valor como **texto**. No C#, `[JsonNumberHandling(JsonNumberHandling.WriteAsString)]` faz o campo sair como `"19.90"`.

### long: o limite de 2^53

O `number` só representa inteiros exatos até `Number.MAX_SAFE_INTEGER`, que vale 9.007.199.254.740.991 (2^53 − 1). Um `long` do C# vai muito além disso. Veja o que o navegador faz com ele:

```js
JSON.parse('{ "estoque": 9007199254740993 }').estoque;
// 9007199254740992  <- um a menos. Sem erro, sem aviso.
```

Para um `Id` do tipo `int` isso nunca importa (o `int` cabe com folga). Mas IDs `long` gerados por sistemas distribuídos precisam viajar como **texto**, no C# com o mesmo `WriteAsString`, e no TypeScript como `string`. `Guid` já viaja como texto.

| Tipo C# | Na rede | No TypeScript | Regra |
|---|---|---|---|
| `int` | número | `number` | Seguro |
| `long` | número | `string` se > 2^53 | Texto para IDs enormes |
| `decimal` | número | `number` | Exibir sim, calcular não |
| `DateTime` | texto ISO | `string` | Sempre UTC com `Z` |
| `enum` | texto | união de literais | Atributo no próprio enum |
| `Guid` | texto | `string` | Seguro |

## Missões práticas

> [!MISSAO] Missão 22.1 — Traduza o contrato
> O servidor expõe este DTO:
>
> ```csharp
> [JsonConverter(typeof(JsonStringEnumConverter))]
> public enum Categoria { Arma, Armadura, Pocao }
>
> public record ProdutoDetalheDto(int Id, string Nome, decimal Preco,
>     Categoria Categoria, DateTime CriadoEm, string? Descricao);
> ```
>
> Escreva, em `produto.ts`, o tipo `Categoria` e a interface `ProdutoDetalhe` correspondentes, e uma constante `exemplo` tipada com um objeto válido. Escreva também, em comentário, duas coisas que podem dar errado na fronteira com este DTO.
>
> **Quando terminar:** `npx tsc --noEmit` passa em modo `strict`; `categoria` é uma união de literais (nem `string`, nem `number`); `descricao` aceita `null`. *Gabarito no Apêndice D.*

> [!MISSAO] Missão 22.2 — O contrato visível
> No projeto `Guilda.Api`, crie `GET /api/produtos/{id}` devolvendo o `ProdutoDetalheDto` da missão anterior (um catálogo fixo em memória com um produto basta). Id inexistente deve resultar em `404`. Anuncie os dois status com `[ProducesResponseType<T>]`. Rode a API e confira a resposta com `curl`, depois abra `/openapi/v1.json` e procure o schema `Categoria`.
>
> **Quando terminar:** (1) o JSON sai em camelCase e com `"categoria":"Pocao"`; (2) `criadoEm` termina em `Z`; (3) `GET /api/produtos/99` responde `404` com `Content-Type: application/problem+json`; (4) o schema `Categoria` lista os três nomes como texto, e não como `integer`. *Gabarito no Apêndice D.*

> [!MISSAO] Missão 22.3 — Desembrulhe o envelope (desafio do chefe)
> Um colega herdou este par de código "legado" e pediu sua ajuda:
>
> ```csharp
> public record RespostaApi<T>(int Status, string Mensagem, T? Dados);
>
> // Controller: sempre 200, erro dentro do corpo.
> [HttpGet("{id:int}")]
> public RespostaApi<ProdutoDetalheDto> Obter(int id)
> {
>     var produto = Catalogo.FirstOrDefault(p => p.Id == id);
>     return produto is null
>         ? new RespostaApi<ProdutoDetalheDto>(404, "Não achei", null)
>         : new RespostaApi<ProdutoDetalheDto>(200, "Sucesso", produto);
> }
> ```
>
> ```ts
> // Serviço Angular: desembrulha na mão.
> obter(id: number): Observable<ProdutoDetalhe> {
>   return this.http
>     .get<RespostaAPI<ProdutoDetalhe>>(
>       `${environment.apiUrl}/produtos/${id}`)
>     .pipe(map((r) => r.dados as ProdutoDetalhe));
> }
> ```
>
> Refatore os dois lados para o padrão REST: (a) o controller devolve `ActionResult<ProdutoDetalheDto>` e usa `NotFound()`; (b) o `ProdutoService` fica sem envelope e tipado com `ProdutoDetalhe`; (c) crie `mensagemDeErro(erro: unknown): string`, que lê o `title` do `ProblemDetails` quando houver e devolve um texto amigável quando não houver; (d) crie `paraProdutoView`, que converte `criadoEm` (string ISO) em `Date`.
>
> **Quando terminar:** (1) o corpo de sucesso não tem `status` nem `mensagem`; (2) o 404 é `404` de verdade, tratado no `error` do Observable; (3) o código TypeScript não tem `map(r => r.dados)`; (4) `mensagemDeErro` devolve o `title` do servidor quando ele existe e uma mensagem padrão quando o servidor está fora do ar (`status` 0). *Gabarito no Apêndice D.*

> [!LOOT] Loot do Capítulo 22
> - Contrato é o acordo entre os lados da ponte: rotas, tipos, status e erros. TypeScript não o valida em runtime.
> - `UsuarioDto` (C#) e `Usuario` (TS) descrevem o mesmo JSON, em camelCase; `PagedResult<T>` é genérico dos dois lados.
> - `string?` do C# vira `string | null` no TS; `?` do TS significa "pode não existir".
> - Padrão REST: status HTTP + corpo direto + `ProblemDetails` (RFC 9457). Envelope só para APIs que você não controla, GraphQL, lotes e metadados.
> - OpenAPI é o contrato em forma de máquina (`AddOpenApi()` e `MapOpenApi()` a partir do .NET 9); gere tipos TS dele e confira o documento.
> - Datas: ISO 8601 em UTC com `Z`; o EF Core não guarda o `Kind`. Enums: texto, com o atributo no próprio `enum`.
> - `decimal` não se calcula no front; `long` acima de 2^53 viaja como texto.
>
> **Perguntas de revisão**
> 1. Por que `http.get<Usuario>()` não protege você de uma API que mudou o nome de um campo?
> 2. Cite três problemas de uma API que responde `200` com `"status": 404` no corpo.
> 3. O que acontece com `new Date("2026-03-01T14:30:00")` em dois computadores em fusos diferentes, e como o servidor evita isso?

## Gabarito

### Missão 22.1

```ts
// src/app/shared/models/produto.ts
export type Categoria = 'Arma' | 'Armadura' | 'Pocao';

export interface ProdutoDetalhe {
  id: number;
  nome: string;
  preco: number;
  categoria: Categoria;
  criadoEm: string; // ISO 8601, vem do servidor em UTC
  descricao: string | null;
}

export const exemplo: ProdutoDetalhe = {
  id: 1,
  nome: 'Poção de cura',
  preco: 19.9,
  categoria: 'Pocao',
  criadoEm: '2026-03-01T14:30:00Z',
  descricao: null,
};

// Riscos: (1) preco é decimal no C# e double no JS: não calcule
// dinheiro no front; (2) criadoEm sem "Z" seria lido como hora local
// (o EF Core devolve DateTime com Kind Unspecified se ninguém corrigir).
```

`descricao` é `string | null` porque `string?` do C# serializa `null` (a propriedade existe). `Categoria` é união de literais porque o enum sai como texto.

### Missão 22.2

```csharp
// src/Guilda.Api/Controllers/ProdutosController.cs
using System.Text.Json.Serialization;
using Microsoft.AspNetCore.Mvc;

namespace Guilda.Api.Controllers;

[JsonConverter(typeof(JsonStringEnumConverter))]
public enum Categoria { Arma, Armadura, Pocao }

public record ProdutoDetalheDto(int Id, string Nome, decimal Preco,
    Categoria Categoria, DateTime CriadoEm, string? Descricao);

[ApiController]
[Route("api/produtos")]
public class ProdutosController : ControllerBase
{
    private static readonly ProdutoDetalheDto[] Catalogo =
    [
        new(1, "Poção de cura", 19.90m, Categoria.Pocao,
            new DateTime(2026, 3, 1, 14, 30, 0, DateTimeKind.Utc), null),
    ];

    [HttpGet("{id:int}")]
    [ProducesResponseType<ProdutoDetalheDto>(StatusCodes.Status200OK)]
    [ProducesResponseType<ProblemDetails>(StatusCodes.Status404NotFound)]
    public ActionResult<ProdutoDetalheDto> Obter(int id)
    {
        var produto = Catalogo.FirstOrDefault(p => p.Id == id);
        return produto is null ? NotFound() : produto;
    }
}
```

Verificação: `curl -k https://localhost:5001/api/produtos/1` devolve `{"id":1,"nome":"Poção de cura","preco":19.90,"categoria":"Pocao","criadoEm":"2026-03-01T14:30:00Z","descricao":null}`. Para o 404, `curl -k -i https://localhost:5001/api/produtos/99` mostra `Content-Type: application/problem+json`: o `[ApiController]` já converte o `NotFound()` em `ProblemDetails`, sem configuração extra (o `AddProblemDetails()` do Capítulo 24 só é preciso para respostas sem corpo, como uma rota que nem existe). Este controller fica público: o `[Authorize]` do Capítulo 23 só vale onde você o colocar. O `DateTimeKind.Utc` no catálogo é o que garante o `Z`; o atributo no `enum` é o que garante o texto no JSON **e** no documento.

### Missão 22.3

```csharp
// src/Guilda.Api/Controllers/ProdutosController.cs  (trecho)
[HttpGet("{id:int}")]
public ActionResult<ProdutoDetalheDto> Obter(int id)
{
    var produto = Catalogo.FirstOrDefault(p => p.Id == id);
    return produto is null ? NotFound() : produto;
}
```

```ts
// src/app/features/produtos/produto.service.ts
import { HttpClient } from '@angular/common/http';
import { Injectable, inject } from '@angular/core';
import { Observable } from 'rxjs';
import { environment } from '../../../environments/environment';
import { ProdutoDetalhe } from '../../shared/models/produto';

@Injectable({ providedIn: 'root' })
export class ProdutoService {
  private http = inject(HttpClient);

  // 200 -> ProdutoDetalhe; 404 -> canal de erro do Observable.
  obter(id: number): Observable<ProdutoDetalhe> {
    return this.http.get<ProdutoDetalhe>(
      `${environment.apiUrl}/produtos/${id}`,
    );
  }
}
```

```ts
// src/app/shared/erros/mensagem-de-erro.ts
import { HttpErrorResponse } from '@angular/common/http';

export function mensagemDeErro(erro: unknown): string {
  if (erro instanceof HttpErrorResponse) {
    const titulo = (erro.error as { title?: string } | null)?.title;
    if (titulo) return titulo;
    if (erro.status === 0) return 'Sem conexão com o servidor.';
  }
  return 'Algo deu errado. Tente novamente.';
}
```

```ts
// src/app/features/produtos/produto.adapter.ts
import { ProdutoDetalhe } from '../../shared/models/produto';

export interface ProdutoView extends Omit<ProdutoDetalhe, 'criadoEm'> {
  criadoEm: Date;
}

export function paraProdutoView(p: ProdutoDetalhe): ProdutoView {
  return { ...p, criadoEm: new Date(p.criadoEm) };
}
```

O envelope sumiu dos dois lados: o `404` agora é um status de verdade, que o `HttpClient` entrega no `error`, onde `mensagemDeErro` o traduz. O `new Date(...)` é seguro porque o servidor manda ISO com `Z`.
