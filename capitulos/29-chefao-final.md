---
numero: 29
titulo: O Chefão Final
subtitulo: A Guilda de ponta a ponta
---

> [!CONTO] A masmorra de três andares
> No fundo do reino há uma masmorra de três andares, e no último mora o **Chefão**: um sistema inteiro, rodando, que você precisa montar com as próprias mãos. Ninguém passa de andar sem o equipamento do andar anterior, e ninguém derrota o Chefão com truques novos. Ele só cai com o que você já carrega na mochila: HTML, TypeScript, Angular, C#, EF Core, JWT, testes e Docker.
>
> No primeiro andar você confere a **API** (a Guilda) e lhe dá o último cômodo: as tarefas. No segundo, forja o **site** (o `guilda-web`). No terceiro, testa a **fechadura** (o login), treina com os **bonecos de palha** (os testes) e sela o **baú** (o Docker). Cada andar termina numa missão com critérios claros de vitória.

## O que você vai conquistar

- Costurar a API em camadas dos Capítulos 21 a 25 e completá-la com as tarefas de cada usuário.
- Fechar o `guilda-web`: lista paginada com busca e debounce, formulário reativo de criação e edição, e detalhe com tarefas.
- Provar o login JWT de ponta a ponta, do `curl` ao guard do Angular.
- Cobrir o sistema com testes de unidade, de integração e de ponta a ponta, e empacotá-lo com Docker.
- Descobrir, na prática, onde os dois reinos se encontram (o contrato JSON) e o que costuma travar.

## O mapa da masmorra

A **Guilda** é um cadastro de aventureiros (`Usuario`) e das tarefas de cada um (`Tarefa`), a relação 1:N que atravessa o livro. Este capítulo é a **costura final**: ele **não** repete o que você construiu nos Capítulos 21 a 25. Cada seção diz de que capítulo vem cada peça e mostra só o código **novo**: as tarefas no back-end, as telas de formulário e detalhe no front-end, os testes que ainda faltam e o Docker.

| Etapa | O que você entrega | Capítulos de apoio |
|---|---|---|
| 1. A API Guilda | base conferida e as rotas de tarefas | 19 a 21, 23, 24 |
| 2. `guilda-web` | lista, formulário (criar e editar) e detalhe com tarefas | 8 a 16, 22 a 24 |
| 3. Testes, Docker e o login | suíte de testes e `docker compose up` | 23, 26 e 28 |

Eis o **inventário de partida**. Se alguma linha ainda não existe no seu computador, volte ao capítulo indicado e faça as missões dele: o Chefão é a soma deles, não uma segunda cópia.

| Peça | Onde nasceu |
|---|---|
| Solução em quatro camadas, `UsuarioService`, `UsuarioRepository`, controller fino | Capítulo 21 |
| Contrato: DTOs, `PagedResult<T>`, `ProblemDetails`, camelCase | Capítulo 22 |
| Login JWT: `SenhaHash` e `Papel`, `TokenService`, `AuthController`, `[Authorize]`, CORS; no front, `AuthService`, guard e tela de login | Capítulo 23 |
| `RegraDeNegocioException` com `Campo`, `GlobalExceptionHandler`, `ConsultaUsuarios`, lista com debounce, erros do servidor no formulário, SignalR | Capítulo 24 |
| Interceptors de autenticação e de erro | Capítulos 16 e 23 |
| xUnit, Moq, `WebApplicationFactory`, Vitest e Playwright | Capítulo 26 |
| Dockerfiles, `docker-compose.yml` e CI | Capítulo 28 |

A estrutura de pastas, com uma pasta-mãe que reúne os dois projetos (e que será o repositório Git):

```text
guilda-fullstack/
├─ docker-compose.yml        (Etapa 3)
├─ .env.example              (Etapa 3)
├─ .github/workflows/ci.yml  (Capítulo 28)
├─ Guilda/                   (back-end, Etapa 1)
│  ├─ src/
│  │  ├─ Guilda.Domain/
│  │  ├─ Guilda.Application/
│  │  ├─ Guilda.Infrastructure/
│  │  └─ Guilda.Api/
│  └─ tests/Guilda.Tests/
└─ guilda-web/               (front-end, Etapa 2)
```

O contrato entre os reinos é o que os Capítulos 22 a 24 desenharam. As duas últimas linhas são **acréscimos deste capítulo**, para a tela de detalhe:

| Verbo | Rota | Resultado |
|---|---|---|
| GET | `/api/usuarios?pagina=1&tamanho=10&busca=ana` | `200` `PagedResult<UsuarioDto>` |
| GET | `/api/usuarios/{id}` | `200` `UsuarioDto` ou `404` |
| POST | `/api/usuarios` | `201` + `Location` ou `400` (`ProblemDetails`) |
| PUT | `/api/usuarios/{id}` | `204`, `400` ou `404` |
| DELETE | `/api/usuarios/{id}` | `204` ou `404` (só `Admin`) |
| POST | `/api/auth/login` | `200` `{ accessToken, expiresIn }` ou `401` |
| GET, POST | `/api/usuarios/{id}/tarefas` | `200` lista; `201` `TarefaDto` |
| PUT | `/api/usuarios/{id}/tarefas/{tarefaId}` | `204` ou `404` |

Todas as rotas de `/usuarios` exigem o token (`401` sem ele). E-mail repetido é `400` com `errors.email`, como no Capítulo 24.

Combine com você mesmo duas regras de jogo. **Um commit por etapa** (Capítulo 28: `feat(api): tarefas dos usuários`, `feat(web): formulário e detalhe`, `test: suíte e docker`), porque cada etapa deixa o sistema num estado que funciona. E **leia os erros**: quando algo travar, a seção "Gabarito" tem uma lista das armadilhas mais comuns de cada andar.

## Etapa 1: a API Guilda

### Conferir a base

Antes de acrescentar uma linha, prove que o chão aguenta. Na pasta `Guilda/`, quatro conferências:

- `dotnet build` e `dotnet test` passam (os testes do Capítulo 21 e os que você tiver somado desde então).
- `src/Guilda.Infrastructure/Migrations` tem a `Inicial` e a `AdicionaSenhaEPapel` (Capítulo 23).
- A chave do JWT está nos *user-secrets* (`dotnet user-secrets list --project src/Guilda.Api` mostra `Jwt:Key`) e tem 32 caracteres ou mais.
- O perfil `https` do `launchSettings.json` usa `https://localhost:5001`, como o `environment.development.ts` do front vai esperar (a porta do seu projeto pode variar).

Suba a API (`dotnet run --launch-profile https --project src/Guilda.Api`) e percorra o caminho que o front vai percorrer: login, token, lista. O login devolve um JSON; a linha com `sed` guarda só o `accessToken` numa variável (no Windows, use o Git Bash):

```bash
API=https://localhost:5001/api

TOKEN=$(curl -sk -X POST $API/auth/login \
  -H "Content-Type: application/json" \
  -d '{"email":"ana@guilda.dev","senha":"guilda-dev-123"}' \
  | sed -E 's/.*"accessToken":"([^"]+)".*/\1/')
echo "${TOKEN:0:20}..."    # eyJhbGciOiJIUzI1NiIs...  (um JWT)

# g = curl com o token (e -k para o certificado de desenvolvimento)
g() { curl -sk -H "Authorization: Bearer $TOKEN" "$@"; }

curl -sk -o /dev/null -w "%{http_code}\n" $API/usuarios   # 401: sem token
g "$API/usuarios?tamanho=1"           # 200: PagedResult com 1 item
g "$API/usuarios?busca=bru"           # 200: só o Bruno
g "$API/usuarios?tamanho=1000"        # 200, com "tamanho":50 (limite)
g "$API/usuarios/9999"                # 404, ProblemDetails
```

A senha `guilda-dev-123` é a de laboratório do Capítulo 23: ela só é gravada quando a API roda em `Development`. Agora os dois erros de escrita, que o Capítulo 24 padronizou:

```bash
# 201 + Location (repetir o comando: 400 com errors.email)
g -i -X POST $API/usuarios -H "Content-Type: application/json" \
  -d '{"nome":"Zeca","email":"zeca@guilda.dev"}'

# 400, com "errors" por campo ("Nome" e "Email", em PascalCase)
g -X POST $API/usuarios -H "Content-Type: application/json" \
  -d '{"nome":"","email":"x"}'
```

> [!CUIDADO] Acentos no `curl` do Windows
> No Git Bash do Windows, um acento dentro do `-d` pode virar um byte inválido, e a API responde `400` com "The JSON value could not be converted". Se o seu JSON tem acento, grave-o num arquivo UTF-8 e envie com `--data-binary @arquivo.json`. Nos exemplos deste capítulo, os JSONs são todos ASCII.

Se alguma conferência falhar, o defeito é do capítulo de origem, não do Chefão: corrija lá (a seção "Gabarito" ajuda).

### Tarefas: o que é novo

O `Usuario` já tem a lista `Tarefas`, e o seed do Capítulo 20 deu duas tarefas à Ana. Falta **expô-las**. O desenho segue o que o Capítulo 21 ensinou sobre agregados: a `Tarefa` mora **dentro** do `Usuario`, e quem quer mexer nela passa pela raiz. Por isso a mudança é pequena e cabe em cada camada:

| Camada | O que muda |
|---|---|
| `Domain` | `Usuario` ganha `AdicionarTarefa` e `AtualizarTarefa` (com a regra do título) |
| `Application` | `TarefaDto`, `CriarTarefaDto`, `AtualizarTarefaDto`; `ITarefaService` e `TarefaService`; o repositório ganha `ObterComTarefasAsync` |
| `Infrastructure` | a implementação de `ObterComTarefasAsync` (um `Include`) |
| `Api` | `TarefasController` e uma linha de registro no `Program.cs` |

Nenhuma migration: a tabela `Tarefas` e o relacionamento existem desde o Capítulo 20. Os contratos de entrada e saída, no mesmo estilo do `UsuarioDtos.cs` (o atributo de validação vai **no parâmetro** do `record`):

```csharp
// src/Guilda.Application/Dtos/TarefaDtos.cs
using System.ComponentModel.DataAnnotations;

namespace Guilda.Application.Dtos;

public record TarefaDto(int Id, string Titulo, bool Concluida);

public record CriarTarefaDto(
    [Required, StringLength(200)] string Titulo);

public record AtualizarTarefaDto(
    [Required, StringLength(200)] string Titulo,
    bool Concluida);
```

As regras que valem **sempre** ficam na entidade, ao lado do `Atualizar` que já existe. Repare que o título em branco lança a mesma `RegraDeNegocioException` com `Campo`, e o `GlobalExceptionHandler` do Capítulo 24 cuida do resto:

```csharp
// src/Guilda.Domain/Entities/Usuario.cs  (métodos novos)
    // A Tarefa mora DENTRO do agregado: quem mexe nela passa pela raiz.
    public Tarefa AdicionarTarefa(string titulo)
    {
        var tarefa = new Tarefa { Titulo = TituloValido(titulo) };
        Tarefas.Add(tarefa);
        return tarefa;
    }

    // null = a tarefa não pertence a este usuário.
    public Tarefa? AtualizarTarefa(int tarefaId, string titulo, bool concluida)
    {
        var tarefa = Tarefas.FirstOrDefault(t => t.Id == tarefaId);
        if (tarefa is null)
            return null;

        tarefa.Titulo = TituloValido(titulo);
        tarefa.Concluida = concluida;
        return tarefa;
    }

    private static string TituloValido(string titulo)
    {
        if (string.IsNullOrWhiteSpace(titulo))
            throw new RegraDeNegocioException(
                "titulo", "O título é obrigatório.");
        return titulo.Trim();
    }
```

O repositório ganha **um** método: o usuário com as tarefas carregadas (o `ObterPorIdAsync` do Capítulo 21 usa `FindAsync`, que não traz a lista).

```csharp
// src/Guilda.Application/Interfaces/IUsuarioRepository.cs  (método novo)
Task<Usuario?> ObterComTarefasAsync(int id, CancellationToken ct);
```

```csharp
// src/Guilda.Infrastructure/Repositories/UsuarioRepository.cs  (novo)
    public Task<Usuario?> ObterComTarefasAsync(int id, CancellationToken ct) =>
        _db.Usuarios
            .Include(u => u.Tarefas)
            .FirstOrDefaultAsync(u => u.Id == id, ct);
```

Como na Missão 21.2, a interface cresceu, então o `RepositorioFalso` dos testes do Capítulo 21 precisa do método novo (o compilador avisa; basta devolver `_itens.FirstOrDefault(u => u.Id == id)`). Agora o serviço, no mesmo molde do `UsuarioService`: devolve `null` ou `false` para "não achei" e deixa o domínio lançar a regra.

```csharp
// src/Guilda.Application/Interfaces/ITarefaService.cs
using Guilda.Application.Dtos;

namespace Guilda.Application.Interfaces;

public interface ITarefaService
{
    // null = o usuário não existe (o controller responde 404).
    Task<IReadOnlyList<TarefaDto>?> ListarAsync(
        int usuarioId, CancellationToken ct = default);

    Task<TarefaDto?> AdicionarAsync(
        int usuarioId, CriarTarefaDto dto, CancellationToken ct = default);

    // false = o usuário ou a tarefa não existem.
    Task<bool> AtualizarAsync(
        int usuarioId, int tarefaId, AtualizarTarefaDto dto,
        CancellationToken ct = default);
}
```

```csharp
// src/Guilda.Application/Services/TarefaService.cs
using Guilda.Application.Dtos;
using Guilda.Application.Interfaces;
using Guilda.Application.Mapeamentos;

namespace Guilda.Application.Services;

public class TarefaService : ITarefaService
{
    private readonly IUsuarioRepository _repositorio;

    public TarefaService(IUsuarioRepository repositorio) =>
        _repositorio = repositorio;

    public async Task<IReadOnlyList<TarefaDto>?> ListarAsync(
        int usuarioId, CancellationToken ct = default)
    {
        var usuario = await _repositorio.ObterComTarefasAsync(usuarioId, ct);
        return usuario?.Tarefas
            .OrderBy(t => t.Id)
            .Select(t => t.ParaDto())
            .ToList();
    }

    public async Task<TarefaDto?> AdicionarAsync(
        int usuarioId, CriarTarefaDto dto, CancellationToken ct = default)
    {
        var usuario = await _repositorio.ObterComTarefasAsync(usuarioId, ct);
        if (usuario is null)
            return null;

        var tarefa = usuario.AdicionarTarefa(dto.Titulo);
        await _repositorio.SalvarAsync(ct);
        return tarefa.ParaDto();
    }

    public async Task<bool> AtualizarAsync(
        int usuarioId, int tarefaId, AtualizarTarefaDto dto,
        CancellationToken ct = default)
    {
        var usuario = await _repositorio.ObterComTarefasAsync(usuarioId, ct);
        if (usuario?.AtualizarTarefa(tarefaId, dto.Titulo, dto.Concluida)
            is null)
            return false;

        await _repositorio.SalvarAsync(ct);
        return true;
    }
}
```

O `ParaDto` é o método de extensão de sempre, na linha do `UsuarioMapeamento`:

```csharp
// src/Guilda.Application/Mapeamentos/TarefaMapeamento.cs
using Guilda.Application.Dtos;
using Guilda.Domain.Entities;

namespace Guilda.Application.Mapeamentos;

public static class TarefaMapeamento
{
    public static TarefaDto ParaDto(this Tarefa tarefa) =>
        new(tarefa.Id, tarefa.Titulo, tarefa.Concluida);
}
```

O controller é fino e **aninhado** na rota do usuário, como o `AvatarController` do Capítulo 24. Só o dono da lista (ou um `Admin`) escreve nela; todos os autenticados leem:

```csharp
// src/Guilda.Api/Controllers/TarefasController.cs
using System.Security.Claims;
using Guilda.Application.Dtos;
using Guilda.Application.Interfaces;
using Microsoft.AspNetCore.Authorization;
using Microsoft.AspNetCore.Mvc;

namespace Guilda.Api.Controllers;

[ApiController]
[Route("api/usuarios/{usuarioId:int}/tarefas")]
[Authorize]
public class TarefasController(ITarefaService servico) : ControllerBase
{
    // GET /api/usuarios/1/tarefas
    [HttpGet]
    public async Task<ActionResult<IReadOnlyList<TarefaDto>>> Listar(
        int usuarioId, CancellationToken ct)
    {
        var tarefas = await servico.ListarAsync(usuarioId, ct);
        return tarefas is null ? NotFound() : Ok(tarefas);
    }

    // POST /api/usuarios/1/tarefas
    [HttpPost]
    public async Task<ActionResult<TarefaDto>> Adicionar(
        int usuarioId, CriarTarefaDto dto, CancellationToken ct)
    {
        if (!PodeEditar(usuarioId))
            return Forbid();

        var criada = await servico.AdicionarAsync(usuarioId, dto, ct);
        return criada is null
            ? NotFound()
            : CreatedAtAction(nameof(Listar), new { usuarioId }, criada);
    }

    // PUT /api/usuarios/1/tarefas/7
    [HttpPut("{tarefaId:int}")]
    public async Task<IActionResult> Atualizar(
        int usuarioId, int tarefaId, AtualizarTarefaDto dto,
        CancellationToken ct)
    {
        if (!PodeEditar(usuarioId))
            return Forbid();

        var achou = await servico.AtualizarAsync(usuarioId, tarefaId, dto, ct);
        return achou ? NoContent() : NotFound();
    }

    // Só o dono (ou um Admin) mexe nas tarefas: sem isso, nasce a falha
    // IDOR do Capítulo 23.
    private bool PodeEditar(int usuarioId) =>
        User.IsInRole("Admin") ||
        User.FindFirstValue("sub") == usuarioId.ToString();
}
```

Por fim, o registro no `Program.cs` e a linha que os testes do Capítulo 26 exigem, no fim do arquivo:

```csharp
// src/Guilda.Api/Program.cs  (trechos)
builder.Services.AddScoped<IUsuarioService, UsuarioService>();
builder.Services.AddScoped<ITarefaService, TarefaService>();   // novo

// ... no fim do arquivo, depois de app.Run():
// Torna a classe Program visível para o WebApplicationFactory (Cap. 26).
public partial class Program { }
```

> [!CUIDADO] Sem a checagem de dono, nasce o IDOR
> Sem o `PodeEditar`, qualquer usuário logado alteraria as tarefas de qualquer outro, bastando trocar o número na URL. É a falha **IDOR** (acesso direto a objeto) que o Capítulo 23 apresentou e o 27 detalha. O `[Authorize]` sozinho só diz "quem é você"; "isto é seu?" é código nosso. Repare também que a **leitura** ficou aberta de propósito: é o que deixa o detalhe de qualquer aventureiro aparecer na lista.

Teste as rotas novas com o mesmo `g` de antes (o Bruno é o usuário `2`; a Ana, o `1`):

```bash
g $API/usuarios/1/tarefas                          # 200: as 2 do seed
g -X POST $API/usuarios/1/tarefas \
  -H "Content-Type: application/json" \
  -d '{"titulo":"  Derrotar o chefe "}'            # 201, sem os espaços
g -X PUT $API/usuarios/1/tarefas/1 \
  -H "Content-Type: application/json" \
  -d '{"titulo":"Aprender C#","concluida":true}'   # 204 (sem corpo)
g -o /dev/null -w "%{http_code}\n" $API/usuarios/999/tarefas   # 404
```

E o teste de segurança: o login do Bruno (`bruno@guilda.dev`, a mesma senha de laboratório) tentando escrever na lista da Ana deve receber `403`. Com a API conferida, um commit: `feat(api): tarefas dos usuários`.

### Povoar a lista

Com dois usuários, a paginação não tem o que mostrar. Um laço com o token da Ana cria 25 aventureiros (a API aceita; o limite de `tamanho` é 50):

```bash
for i in $(seq 1 25); do
  g -o /dev/null -X POST $API/usuarios \
    -H "Content-Type: application/json" \
    -d "{\"nome\":\"Aventureiro $i\",\"email\":\"aventureiro$i@guilda.dev\"}"
done

g "$API/usuarios?pagina=3&tamanho=10&busca=aventureiro"   # 5 itens
```

> [!DICA] Guarde as chamadas num arquivo `.http`
> O Visual Studio e o VS Code (com a extensão *REST Client*) executam arquivos `.http`: uma requisição por bloco, separadas por `###`. Versionar essas chamadas ao lado do código documenta a API, serve de teste manual e substitui o `curl` gigante no terminal.

## Etapa 2: guilda-web

### Criar o projeto

Em `guilda-fullstack/`, crie o app e gere os ambientes (que o Capítulo 8 apresentou). Se o assistente perguntar sobre SSR, responda que não; nas demais perguntas, o padrão serve. O cliente do SignalR vem do Capítulo 24:

```bash
ng new guilda-web --style=css --ssr=false
cd guilda-web
ng generate environments
npm install @microsoft/signalr
```

Edite os dois arquivos: o de **desenvolvimento** aponta para a API local; o de **produção** usa caminhos relativos, porque no Docker o nginx servirá o front e a API sob a mesma origem (Capítulo 28).

```ts
// src/environments/environment.development.ts
// A porta do seu projeto pode variar (veja launchSettings.json da API).
export const environment = {
  apiUrl: 'http://localhost:5101/api',
  hubUrl: 'http://localhost:5101/hubs/guilda',
};
```

```ts
// src/environments/environment.ts  (produção: o front e a API
// ficam na mesma origem; um proxy repassa /api e /hubs para a API)
export const environment = {
  apiUrl: '/api',
  hubUrl: '/hubs/guilda',
};
```

(Na sua máquina, a porta do `apiUrl` é a do `launchSettings.json` da API.)

### O que já existe e o que é novo

Mais uma vez, o front que você tem reúne vários capítulos. Confira que cada arquivo está no lugar antes de seguir:

| Arquivo | Capítulo |
|---|---|
| `features/usuarios/usuario.model.ts` (`Usuario`, `PagedResult<T>`, `Papel`) | 16 e 22 |
| `features/usuarios/usuario.service.ts` (`listar(pagina, tamanho, busca, ordem?)`, `obter`, `criar`, `atualizar`, `excluir`) | 16 e 24 |
| `core/auth/auth.service.ts`, `login.component.ts` e `core/autenticado.guard.ts` | 23 |
| `core/interceptors/auth.interceptor.ts` e `erro.interceptor.ts` | 16 e 23 |
| `shared/models/problem-details.ts` e `shared/erros/mensagem-de-erro.ts` | 22 |
| `shared/forms/erros-servidor.ts` | 24 |
| `core/tempo-real/guilda-hub.service.ts` | 24 |
| `shared/paginacao.ts` (`totalPaginas`) | 26 |
| `features/usuarios/usuario-lista.component.ts` | 24 (Missão 24.3) |

Quatro peças são novas ou mudam: o modelo e o serviço ganham as tarefas, a lista ganha links, o formulário passa a editar, e o detalhe nasce. Primeiro, o contrato das tarefas, espelho do `TarefaDto` do C# (JSON em camelCase), e os três métodos que falam com a API:

```ts
// src/app/features/usuarios/usuario.model.ts  (acrescente)
// Novo no Capítulo 29: o espelho do TarefaDto do C#.
export interface Tarefa {
  id: number;
  titulo: string;
  concluida: boolean;
}
```

```ts
// src/app/features/usuarios/usuario.service.ts  (acrescente à classe)
  // ---- Novo no Capítulo 29: as tarefas do usuário ----

  listarTarefas(usuarioId: number): Observable<Tarefa[]> {
    return this.http.get<Tarefa[]>(`${this.url}/${usuarioId}/tarefas`);
  }

  adicionarTarefa(usuarioId: number, titulo: string): Observable<Tarefa> {
    return this.http.post<Tarefa>(`${this.url}/${usuarioId}/tarefas`, {
      titulo,
    });
  }

  atualizarTarefa(usuarioId: number, tarefa: Tarefa): Observable<void> {
    const { titulo, concluida } = tarefa;
    return this.http.put<void>(
      `${this.url}/${usuarioId}/tarefas/${tarefa.id}`,
      { titulo, concluida },
    );
  }
```

Os métodos devolvem `Observable`, e quem chama decide quando assinar (Capítulo 16). O `atualizarTarefa` manda só `titulo` e `concluida`: é o que o `AtualizarTarefaDto` do servidor espera.

### A lista: três ajustes

A lista é a da Missão 24.3, com busca (debounce de 300 ms), ordenação, paginação e tempo real; o `switchMap` cancela a requisição anterior, e o `catchError` fica **dentro** dele. Faltam três ajustes pequenos. O primeiro: um `<label>` de verdade no campo (acessibilidade, e é por ele que o Playwright o encontra), o link para o formulário e uma coluna de ações:

```html
<!-- usuario-lista.component.ts, template: o topo -->
<div class="barra">
  <label for="busca">Buscar</label>
  <input id="busca" type="search" [formControl]="busca"
         placeholder="Nome ou e-mail" />
  <a routerLink="/usuarios/novo" class="botao">Novo usuário</a>
</div>

<!-- ... no <thead>, uma coluna a mais: -->
<th scope="col">Ações</th>

<!-- ... e em cada linha do @for (o @empty passa a ter colspan="4"): -->
<td>
  <a [routerLink]="['/usuarios', u.id]">Detalhe</a>
  <a [routerLink]="['/usuarios', u.id, 'editar']">Editar</a>
</td>
```

O segundo: o `RouterLink` entra nos `imports` do componente (`imports: [ReactiveFormsModule, RouterLink]`, com `import { RouterLink } from '@angular/router'`). O terceiro: o cálculo do total de páginas deixa de ser uma conta solta e passa a usar a função que você escreveu com TDD no Capítulo 26:

```ts
// src/app/features/usuarios/usuario-lista.component.ts  (trecho)
import { totalPaginas as contarPaginas } from '../../shared/paginacao';

// ... na classe:
totalPaginas = computed(() => {
  const r = this.resultado();
  return r ? contarPaginas(r.total, r.tamanho) : 1;
});
```

(O `as contarPaginas` evita o choque de nomes entre a função importada e o `computed` que o template já chama de `totalPaginas()`.)

### O formulário reativo: criar e editar

O formulário do Capítulo 24 (Missão 24.2) só criava, e deixava o usuário na tela depois de salvar. Agora **um** componente atende as duas rotas: `/usuarios/novo` (sem `id`) e `/usuarios/:id/editar`. O `id` chega pela rota como um `input()`, graças ao `withComponentInputBinding()` do Capítulo 13. No modo de edição, o formulário se preenche com `obter(id)`, ganha a caixa "Ativo" e chama `atualizar`. Os erros do servidor continuam passando por `aplicarErrosDoServidor`: o e-mail repetido aparece **colado ao campo** `email`.

```ts
// src/app/features/usuarios/usuario-form.component.ts
import { HttpErrorResponse } from '@angular/common/http';
import {
  Component,
  OnInit,
  computed,
  inject,
  input,
  signal,
} from '@angular/core';
import {
  NonNullableFormBuilder,
  ReactiveFormsModule,
  Validators,
} from '@angular/forms';
import { Router, RouterLink } from '@angular/router';
import { Observable } from 'rxjs';
import { aplicarErrosDoServidor } from '../../shared/forms/erros-servidor';
import { ProblemDetails } from '../../shared/models/problem-details';
import { UsuarioService } from './usuario.service';

@Component({
  selector: 'app-usuario-form',
  imports: [ReactiveFormsModule, RouterLink],
  template: `
    <h1>{{ idNumero() === null ? 'Novo usuário' : 'Editar usuário' }}</h1>

    <form [formGroup]="form" (ngSubmit)="salvar()" novalidate>
      @for (msg of errosGerais(); track msg) {
        <p role="alert">{{ msg }}</p>
      }

      <label for="nome">Nome</label>
      <input id="nome" formControlName="nome" autocomplete="off" />
      @if (form.controls.nome.touched && form.controls.nome.errors; as e) {
        @if (e['required'] || e['minlength']) {
          <small>Informe o nome (mínimo 2 letras).</small>
        }
        @if (e['servidor']) { <small>{{ e['servidor'] }}</small> }
      }

      <label for="email">E-mail</label>
      <input id="email" type="email" formControlName="email" />
      @if (form.controls.email.touched && form.controls.email.errors; as e) {
        @if (e['required'] || e['email']) { <small>E-mail inválido.</small> }
        @if (e['servidor']) { <small>{{ e['servidor'] }}</small> }
      }

      @if (idNumero() !== null) {
        <label>
          <input type="checkbox" formControlName="ativo" /> Ativo
        </label>
      }

      <button type="submit" [disabled]="salvando()">Salvar</button>
      <a routerLink="/usuarios">Cancelar</a>
    </form>
  `,
})
export class UsuarioFormComponent implements OnInit {
  // Preenchido pela rota (withComponentInputBinding): /usuarios/:id/editar
  readonly id = input<string>();
  readonly idNumero = computed(() => {
    const valor = this.id();
    return valor ? Number(valor) : null;
  });

  private readonly fb = inject(NonNullableFormBuilder);
  private readonly servico = inject(UsuarioService);
  private readonly router = inject(Router);

  readonly salvando = signal(false);
  readonly errosGerais = signal<string[]>([]);

  readonly form = this.fb.group({
    nome: ['', [Validators.required, Validators.minLength(2)]],
    email: ['', [Validators.required, Validators.email]],
    ativo: [true],
  });

  ngOnInit(): void {
    const id = this.idNumero();
    if (id === null) return;

    this.servico.obter(id).subscribe({
      next: (usuario) => this.form.patchValue(usuario),
      error: () => this.errosGerais.set(['Usuário não encontrado.']),
    });
  }

  salvar(): void {
    if (this.form.invalid) {
      this.form.markAllAsTouched();
      return;
    }
    this.salvando.set(true);
    this.errosGerais.set([]);

    const { nome, email, ativo } = this.form.getRawValue();
    const id = this.idNumero();
    const operacao: Observable<unknown> =
      id === null
        ? this.servico.criar({ nome, email })
        : this.servico.atualizar(id, { nome, email, ativo });

    operacao.subscribe({
      next: () => void this.router.navigate(['/usuarios']),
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
}
```

### O detalhe: usuário e tarefas

A tela de detalhe carrega o usuário **e** as tarefas em paralelo (`forkJoin`), permite marcar uma tarefa como concluída e adicionar outras. A lista local é atualizada **sem recarregar** tudo, sempre com uma **nova referência** (`[...lista, nova]`, `map`), que é o que signals e `OnPush` esperam. O `catchError` fica dentro do `switchMap`, pelo mesmo motivo da lista: um erro não pode matar o fluxo principal.

```ts
// src/app/features/usuarios/usuario-detalhe.component.ts
import {
  Component,
  inject,
  input,
  numberAttribute,
  signal,
} from '@angular/core';
import { takeUntilDestroyed, toObservable } from '@angular/core/rxjs-interop';
import { FormControl, ReactiveFormsModule, Validators } from '@angular/forms';
import { RouterLink } from '@angular/router';
import { EMPTY, catchError, forkJoin, switchMap } from 'rxjs';
import { mensagemDeErro } from '../../shared/erros/mensagem-de-erro';
import { Tarefa, Usuario } from './usuario.model';
import { UsuarioService } from './usuario.service';

@Component({
  selector: 'app-usuario-detalhe',
  imports: [ReactiveFormsModule, RouterLink],
  template: `
    @if (erro()) {
      <p role="alert">{{ erro() }}</p>
    }

    @if (usuario(); as u) {
      <h1>{{ u.nome }}</h1>
      <p>{{ u.email }} — {{ u.ativo ? 'ativo' : 'inativo' }}</p>
      <a [routerLink]="['/usuarios', u.id, 'editar']">Editar</a>
      <a routerLink="/usuarios">Voltar</a>

      <h2>Tarefas</h2>
      <ul>
        @for (t of tarefas(); track t.id) {
          <li>
            <label>
              <input type="checkbox" [checked]="t.concluida"
                     (change)="alternar(t)" />
              <span [class.feita]="t.concluida">{{ t.titulo }}</span>
            </label>
          </li>
        } @empty {
          <li>Nenhuma tarefa ainda.</li>
        }
      </ul>

      <form (submit)="adicionar($event)">
        <label for="titulo">Nova tarefa</label>
        <input id="titulo" [formControl]="titulo" autocomplete="off" />
        <button type="submit" [disabled]="titulo.invalid">Adicionar</button>
      </form>
    }
  `,
})
export class UsuarioDetalheComponent {
  // /usuarios/:id → string da URL convertida em número.
  readonly id = input.required({ transform: numberAttribute });

  private readonly servico = inject(UsuarioService);

  readonly usuario = signal<Usuario | null>(null);
  readonly tarefas = signal<Tarefa[]>([]);
  readonly erro = signal('');
  readonly titulo = new FormControl('', {
    nonNullable: true,
    validators: [Validators.required, Validators.maxLength(200)],
  });

  constructor() {
    toObservable(this.id)
      .pipe(
        switchMap((id) =>
          forkJoin({
            usuario: this.servico.obter(id),
            tarefas: this.servico.listarTarefas(id),
          }).pipe(
            // O catchError fica DENTRO do switchMap: se uma consulta
            // falhar, o fluxo principal continua vivo.
            catchError((e) => {
              this.erro.set(mensagemDeErro(e));
              return EMPTY;
            }),
          ),
        ),
        takeUntilDestroyed(),
      )
      .subscribe(({ usuario, tarefas }) => {
        this.erro.set('');
        this.usuario.set(usuario);
        this.tarefas.set(tarefas);
      });
  }

  adicionar(evento: Event): void {
    evento.preventDefault();
    if (this.titulo.invalid) return;

    const titulo = this.titulo.value.trim();
    this.servico.adicionarTarefa(this.id(), titulo).subscribe({
      next: (nova) => {
        this.tarefas.update((lista) => [...lista, nova]);
        this.titulo.reset();
      },
      error: (e) => this.erro.set(mensagemDeErro(e)),
    });
  }

  alternar(tarefa: Tarefa): void {
    const atualizada = { ...tarefa, concluida: !tarefa.concluida };
    this.servico.atualizarTarefa(this.id(), atualizada).subscribe({
      next: () =>
        this.tarefas.update((lista) =>
          lista.map((t) => (t.id === tarefa.id ? atualizada : t)),
        ),
      error: (e) => this.erro.set(mensagemDeErro(e)),
    });
  }
}
```

### Rotas, configuração e casca

As rotas da feature usam a ordem que importa: `novo` **antes** de `:id`, senão "novo" seria tomado por um id. A rota raiz `usuarios` carrega a feature por *lazy loading* e fica atrás do `autenticadoGuard` do Capítulo 23:

```ts
// src/app/features/usuarios/usuarios.routes.ts
import { Routes } from '@angular/router';
import { UsuarioDetalheComponent } from './usuario-detalhe.component';
import { UsuarioFormComponent } from './usuario-form.component';
import { UsuarioListaComponent } from './usuario-lista.component';

export const USUARIOS_ROUTES: Routes = [
  { path: '', component: UsuarioListaComponent },
  // 'novo' ANTES de ':id', senão "novo" seria lido como um id.
  { path: 'novo', component: UsuarioFormComponent },
  { path: ':id', component: UsuarioDetalheComponent },
  { path: ':id/editar', component: UsuarioFormComponent },
];
```

```ts
// src/app/app.routes.ts
import { Routes } from '@angular/router';
import { LoginComponent } from './core/auth/login.component';
import { autenticadoGuard } from './core/autenticado.guard';

export const routes: Routes = [
  { path: 'login', component: LoginComponent },
  {
    path: 'usuarios',
    canActivate: [autenticadoGuard],
    // lazy loading: o código da feature só baixa quando a rota é visitada
    loadChildren: () =>
      import('./features/usuarios/usuarios.routes').then(
        (m) => m.USUARIOS_ROUTES,
      ),
  },
  { path: '', pathMatch: 'full', redirectTo: 'usuarios' },
  { path: '**', redirectTo: 'usuarios' },
];
```

O `app.config.ts` registra os dois interceptors (a ordem é a do Capítulo 16) e liga o `withComponentInputBinding()`; o `App` mostra o nome do usuário (lido do payload do token) e o botão "Sair" só com sessão ativa:

```ts
// src/app/app.config.ts
import {
  ApplicationConfig,
  provideBrowserGlobalErrorListeners,
} from '@angular/core';
import { provideHttpClient, withInterceptors } from '@angular/common/http';
import { provideRouter, withComponentInputBinding } from '@angular/router';
import { authInterceptor } from './core/interceptors/auth.interceptor';
import { erroInterceptor } from './core/interceptors/erro.interceptor';
import { routes } from './app.routes';

export const appConfig: ApplicationConfig = {
  providers: [
    provideBrowserGlobalErrorListeners(),
    provideRouter(routes, withComponentInputBinding()),
    provideHttpClient(withInterceptors([authInterceptor, erroInterceptor])),
  ],
};
```

```ts
// src/app/app.ts
import { Component, inject } from '@angular/core';
import { Router, RouterLink, RouterOutlet } from '@angular/router';
import { AuthService } from './core/auth/auth.service';

@Component({
  selector: 'app-root',
  imports: [RouterOutlet, RouterLink],
  template: `
    <header class="topo">
      <a routerLink="/usuarios" class="marca">Guilda</a>
      @if (auth.estaAutenticado()) {
        <span>{{ auth.usuario()?.name }}</span>
        <button type="button" (click)="sair()">Sair</button>
      }
    </header>
    <main>
      <router-outlet />
    </main>
  `,
})
export class App {
  protected readonly auth = inject(AuthService);
  private readonly router = inject(Router);

  sair(): void {
    this.auth.sair();
    void this.router.navigate(['/login']);
  }
}
```

Apague os arquivos `app.html` e `app.css` que o CLI gerou (o template agora é inline). Para a Guilda não ficar tão crua, um CSS mínimo (o visual é seu: Capítulo 3):

```css
/* src/styles.css: o mínimo para a Guilda não ficar cinza demais */
body { font-family: system-ui, sans-serif; margin: 0;
       background: #fff; color: #1f2430; }
main { max-width: 52rem; margin: 1.5rem auto; padding: 0 1rem; }
.topo { display: flex; gap: 1rem; align-items: center;
        padding: .75rem 1rem; background: #2d2a4a; color: #fff; }
.topo a { color: #fff; font-weight: 700; text-decoration: none; }
.barra { display: flex; gap: .5rem; align-items: center; margin: 1rem 0; }
table { width: 100%; border-collapse: collapse; }
th, td { text-align: left; padding: .4rem .5rem;
         border-bottom: 1px solid #ddd; }
main a { margin-right: .75rem; }
form label { display: block; font-weight: 600; margin-top: .75rem; }
[role="alert"], small { color: #b00020; }
.botao { background: #4b3fa0; color: #fff; padding: .4rem .8rem;
         border-radius: 4px; text-decoration: none; }
.feita { text-decoration: line-through; color: #777; }
```

Suba os dois lados (`dotnet run` e `ng serve`) e abra `http://localhost:4200`: o guard leva ao login, e o login leva à lista. Digite "aventureiro" na busca e observe a aba **Network**: **uma** requisição, 300 ms depois da última tecla. Crie um usuário, repita o e-mail e veja o erro da API sob o campo. Abra o detalhe da Ana, marque uma tarefa, recarregue a página: a marcação persiste. Um commit (`feat(web): formulário e detalhe com tarefas`) e a Missão 29.2 fecha o andar.

## Etapa 3: testes, Docker e o login de ponta a ponta

### O login, de ponta a ponta

O login nasceu no Capítulo 23, nos dois lados. Aqui você só **prova** que as peças conversam, à mão, no navegador (cada item é um teste de aceitação):

1. Sem login, abrir `/usuarios` redireciona para `/login?retorno=%2Fusuarios`; depois do login você volta à rota pedida.
2. Senha errada mostra "E-mail ou senha inválidos." e **não** derruba nada (o `erroInterceptor` ignora o `401` do próprio login).
3. Logado, o cabeçalho mostra o seu nome e o botão "Sair"; "Sair" leva ao login e o `localStorage` perde a chave `guilda_token`.
4. Na aba Network, as chamadas à API levam `Authorization: Bearer ...`, e o WebSocket do SignalR leva o token em `access_token`.
5. Com um token vencido ou adulterado (apague o último caractere dele no `localStorage`: a assinatura deixa de bater; ou espere os 15 minutos), a primeira chamada recebe `401`, o interceptor faz o logout e a tela volta ao login.
6. Entre como Bruno e tente marcar uma tarefa da Ana: a API responde `403`, e a tela mostra o `title` do `ProblemDetails` (em inglês, "Forbidden"; traduzir as mensagens padrão é uma boa evolução).

### Testes

O Capítulo 26 já escreveu a maior parte da suíte. Copie para o projeto:

- **Back-end** (`Guilda.Tests`, com `Moq` e `Microsoft.AspNetCore.Mvc.Testing`, e as referências à `Infrastructure` e à `Api`): `UsuarioServiceMoqTests`, `UsuarioRepositoryTests` (SQLite em memória), `GuildaApiFactory` e `UsuariosApiTests` (a API inteira, **com login de verdade**). Some os testes do Capítulo 21 e `dotnet test` deve ficar verde.
- **Front-end**: `paginacao.spec.ts`, `usuario.service.spec.ts` e `usuario-lista.component.spec.ts` (com o dublê do hub).
- **E2E**: o `e2e/usuarios.spec.ts` do Capítulo 26.

Falta o que o Chefão trouxe de novo. No back-end, as tarefas: um teste de integração com a fábrica do Capítulo 26 (note o `Admin` escrevendo e o `Membro` barrado) e um teste de unidade do `TarefaService`, com o repositório dublado.

```csharp
// tests/Guilda.Tests/Api/TarefasApiTests.cs
using System.Net;
using System.Net.Http.Json;
using Guilda.Application.Dtos;

namespace Guilda.Tests.Api;

public class TarefasApiTests(GuildaApiFactory fabrica)
    : IClassFixture<GuildaApiFactory>
{
    [Fact]
    public async Task Adicionar_EConcluir_PersisteNoBanco()
    {
        var http = await fabrica.ClienteAutenticadoAsync(
            GuildaApiFactory.Admin);

        var criar = await http.PostAsJsonAsync("/api/usuarios/1/tarefas",
            new CriarTarefaDto("  Derrotar o chefão "));

        Assert.Equal(HttpStatusCode.Created, criar.StatusCode);
        var tarefa = await criar.Content.ReadFromJsonAsync<TarefaDto>();
        Assert.Equal("Derrotar o chefão", tarefa!.Titulo);   // sem espaços
        Assert.False(tarefa.Concluida);

        var put = await http.PutAsJsonAsync(
            $"/api/usuarios/1/tarefas/{tarefa.Id}",
            new AtualizarTarefaDto(tarefa.Titulo, true));
        Assert.Equal(HttpStatusCode.NoContent, put.StatusCode);

        var lista = await http.GetFromJsonAsync<List<TarefaDto>>(
            "/api/usuarios/1/tarefas");
        Assert.Contains(lista!, t => t.Id == tarefa.Id && t.Concluida);
    }

    [Fact]
    public async Task Listar_UsuarioInexistente_Retorna404()
    {
        var http = await fabrica.ClienteAutenticadoAsync(
            GuildaApiFactory.Admin);

        var resposta = await http.GetAsync("/api/usuarios/9999/tarefas");

        Assert.Equal(HttpStatusCode.NotFound, resposta.StatusCode);
    }

    [Fact]
    public async Task Adicionar_NaListaDeOutroUsuario_ComoMembro_Retorna403()
    {
        var http = await fabrica.ClienteAutenticadoAsync(
            GuildaApiFactory.Membro);   // Bruno (Id 2)

        var resposta = await http.PostAsJsonAsync("/api/usuarios/1/tarefas",
            new CriarTarefaDto("Tarefa invasora"));

        Assert.Equal(HttpStatusCode.Forbidden, resposta.StatusCode);
    }
}
```

```csharp
// tests/Guilda.Tests/TarefaServiceTests.cs  (um dos três testes)
[Fact]
public async Task AtualizarAsync_TarefaDeOutroUsuario_DevolveFalse()
{
    var ana = Usuario.Criar("Ana", "ana@guilda.dev", DateTime.UtcNow);
    ana.Tarefas.Add(new Tarefa { Id = 5, Titulo = "Dela" });
    _repo.Setup(r => r.ObterComTarefasAsync(
            1, It.IsAny<CancellationToken>()))
         .ReturnsAsync(ana);

    // A tarefa 6 não existe na lista da Ana.
    var ok = await _servico.AtualizarAsync(
        1, 6, new AtualizarTarefaDto("Qualquer", true));

    Assert.False(ok);
    _repo.Verify(r => r.SalvarAsync(It.IsAny<CancellationToken>()),
                 Times.Never);
}
```

Os outros dois seguem o mesmo molde: `AdicionarAsync` com usuário inexistente devolve `null` e não salva; com título em branco lança a regra com `Campo == "titulo"`. O `_repo` e o `_servico` vêm de um construtor, como no `UsuarioServiceMoqTests`.

No front-end, a peça nova que merece teste são os **interceptors**. Dois cenários valem ouro no de autenticação, a começar pelo que **não** pode acontecer (o token vazar para um domínio de terceiros):

```ts
// src/app/core/interceptors/auth.interceptor.spec.ts
import {
  HttpClient,
  provideHttpClient,
  withInterceptors,
} from '@angular/common/http';
import {
  HttpTestingController,
  provideHttpClientTesting,
} from '@angular/common/http/testing';
import { TestBed } from '@angular/core/testing';
import { environment } from '../../../environments/environment';
import { authInterceptor } from './auth.interceptor';

describe('authInterceptor', () => {
  let http: HttpClient;
  let controle: HttpTestingController;

  beforeEach(() => {
    // O AuthService lê o localStorage quando é CRIADO: grave antes.
    localStorage.setItem('guilda_token', 'token-de-teste');

    TestBed.configureTestingModule({
      providers: [
        provideHttpClient(withInterceptors([authInterceptor])),
        provideHttpClientTesting(),
      ],
    });
    http = TestBed.inject(HttpClient);
    controle = TestBed.inject(HttpTestingController);
  });

  afterEach(() => {
    controle.verify();
    localStorage.clear();
  });

  it('anexa o Bearer token nas chamadas à API', () => {
    http.get(`${environment.apiUrl}/usuarios`).subscribe();

    const req = controle.expectOne(`${environment.apiUrl}/usuarios`);
    expect(req.request.headers.get('Authorization')).toBe(
      'Bearer token-de-teste',
    );
    req.flush([]);
  });

  it('NÃO anexa o token em chamadas a outros domínios', () => {
    http.get('https://api.de-terceiros.com/dados').subscribe();

    const req = controle.expectOne('https://api.de-terceiros.com/dados');
    expect(req.request.headers.has('Authorization')).toBe(false);
    req.flush({});
  });
});
```

E o de erro: o `401` derruba a sessão, **exceto** o do próprio login.

```ts
// src/app/core/interceptors/erro.interceptor.spec.ts
import {
  HttpClient,
  provideHttpClient,
  withInterceptors,
} from '@angular/common/http';
import {
  HttpTestingController,
  provideHttpClientTesting,
} from '@angular/common/http/testing';
import { TestBed } from '@angular/core/testing';
import { Router } from '@angular/router';
import { environment } from '../../../environments/environment';
import { AuthService } from '../auth/auth.service';
import { erroInterceptor } from './erro.interceptor';

describe('erroInterceptor', () => {
  let http: HttpClient;
  let controle: HttpTestingController;
  let auth: AuthService;
  const router = { navigate: vi.fn() };

  beforeEach(() => {
    localStorage.setItem('guilda_token', 'token-de-teste');
    router.navigate.mockReset();

    TestBed.configureTestingModule({
      providers: [
        provideHttpClient(withInterceptors([erroInterceptor])),
        provideHttpClientTesting(),
        { provide: Router, useValue: router },
      ],
    });
    http = TestBed.inject(HttpClient);
    controle = TestBed.inject(HttpTestingController);
    auth = TestBed.inject(AuthService);
  });

  afterEach(() => {
    controle.verify();
    localStorage.clear();
  });

  it('em 401 limpa a sessão e redireciona para /login', () => {
    http.get(`${environment.apiUrl}/usuarios`).subscribe({ error: () => {} });

    controle
      .expectOne(`${environment.apiUrl}/usuarios`)
      .flush(null, { status: 401, statusText: 'Unauthorized' });

    expect(auth.token).toBeNull();
    expect(router.navigate).toHaveBeenCalledWith(['/login']);
  });

  it('senha errada no login (401) NÃO derruba a sessão', () => {
    let status = 0;
    http
      .post(`${environment.apiUrl}/auth/login`, {})
      .subscribe({ error: (e) => (status = e.status) });

    controle
      .expectOne(`${environment.apiUrl}/auth/login`)
      .flush(null, { status: 401, statusText: 'Unauthorized' });

    expect(status).toBe(401);                    // o erro segue adiante
    expect(auth.token).toBe('token-de-teste');   // a sessão fica
    expect(router.navigate).not.toHaveBeenCalled();
  });
});
```

Para o E2E, acrescente ao `e2e/usuarios.spec.ts` a jornada do detalhe. Repare no que o teste espera antes de recarregar: o efeito visível (a classe `feita`, que só aparece depois que o servidor respondeu), e não um tempo fixo:

```ts
// e2e/usuarios.spec.ts  (teste novo; aproveita o login do beforeEach)
test('detalhe: adiciona e conclui uma tarefa', async ({ page }) => {
  await page.getByLabel('Buscar').fill('bruno');
  await page
    .getByRole('row', { name: /Bruno/ })
    .getByRole('link', { name: 'Detalhe' })
    .click();

  const titulo = `Missão ${Date.now()}`;
  await page.getByLabel('Nova tarefa').fill(titulo);
  await page.getByRole('button', { name: 'Adicionar' }).click();

  const caixa = page.getByRole('checkbox', { name: titulo });
  await expect(caixa).not.toBeChecked();
  await caixa.check();
  // A classe "feita" só aparece depois que o servidor respondeu 204.
  await expect(page.getByText(titulo)).toHaveClass(/feita/);

  await page.reload();   // persistiu no servidor?
  await expect(page.getByRole('checkbox', { name: titulo })).toBeChecked();
});
```

Rode `dotnet test`, `ng test` e (com a API em `Development` e o `ng serve` no ar) `npx playwright test`. O teste padrão `app.spec.ts` que o CLI gerou **vai falhar**, pois ele procura um título que não existe mais; troque-o pelo do Gabarito.

### Docker: um comando para tudo

Os Dockerfiles da API e do front, o `nginx.conf` (que repassa `/api/` **e** `/hubs/` para a API) e o `docker-compose.yml` são os do Capítulo 28 (Missão 28.3). A conversa entre o compose e a aplicação passa pelas variáveis de ambiente, que o ASP.NET Core transforma em configuração (dois sublinhados viram dois pontos):

| Variável (no compose) | Vira a configuração | Para quê |
|---|---|---|
| `ASPNETCORE_ENVIRONMENT` | o ambiente (`Development`) | liga as migrations e a senha de laboratório |
| `Jwt__Key` | `Jwt:Key` | chave de assinatura (32+ caracteres) |
| `Cors__Origens__0` | `Cors:Origens:0` | a origem que o navegador usa |
| `ConnectionStrings__Guilda` | `ConnectionStrings:Guilda` | arquivo SQLite, no volume `/data` |

```bash
cp .env.example .env            # preencha JWT_KEY
docker compose up --build
# abra http://localhost:8080 e entre com ana@guilda.dev / guilda-dev-123
```

Como o nginx serve o front **e** repassa `/api/` e `/hubs/` para a API, o navegador vê uma única origem: não existe CORS em produção, e é por isso que o `environment.ts` de produção usa `/api`. Para povoar a lista no Docker, refaça o login com `API=http://localhost:8080/api` (o token é assinado com a chave **do contêiner**, e não com a dos seus user-secrets) e rode o mesmo laço de antes.

> [!CUIDADO] `Development` no compose é só de laboratório
> O `Program.cs` só aplica as migrations e grava a senha `guilda-dev-123` quando o ambiente é `Development`, por isso o compose deste capítulo o liga. É honesto para um laboratório e um portfólio, mas **jamais** vai para produção: esse ambiente expõe o Swagger e os detalhes das exceções, e a senha está impressa neste livro. Em produção, as migrations viram uma etapa própria do pipeline, os usuários vêm de um cadastro com senha em *hash* (ou de um provedor de identidade) e o ambiente é `Production`.

Se você ainda não tem o CI do Capítulo 28, este é o momento de adicioná-lo: ele roda os testes a cada push e fecha o ciclo.

> [!DICA] O README é o último boss
> Terminado o código, escreva o README (a estrutura está no Capítulo 28): o que é, captura de tela, stack, "como rodar" em três passos, decisões e testes. Para quem avalia o seu portfólio, ele decide se o repositório será aberto ou ignorado.

> [!ROSETA] Pedra de Roseta: cada peça da Guilda e seu espelho
> | Mundo TS/Angular (guilda-web) | Mundo C#/.NET (Guilda) |
> |---|---|
> | `UsuarioListaComponent` | `UsuariosController` |
> | `UsuarioDetalheComponent` (tarefas) | `TarefasController` e `TarefaService` |
> | `UsuarioService` (HTTP) | `UsuarioService` (regras) + `UsuarioRepository` (dados) |
> | `interface Usuario`, `PagedResult<T>` | `UsuarioDto`, `PagedResult<T>` |
> | `Validators`, `aplicarErrosDoServidor` | DataAnnotations e `ProblemDetails` (`errors`) |
> | `authInterceptor` e `autenticadoGuard` | `AddJwtBearer` e `[Authorize]` |
> | `environment.apiUrl` | `appsettings.json` e user-secrets |
> | `ng test` (Vitest) | `dotnet test` (xUnit) |
> | `Dockerfile` do front (nginx) | `Dockerfile` da API (aspnet) |

## Para ir além

O Chefão final cai, mas a masmorra tem andares secretos. Boas evoluções, na ordem em que fazem sentido: **excluir** usuário com confirmação (a API já tem o `DELETE`, só para `Admin`); **cadastro** com senha, em vez de usuários só no seed; **refresh token** (Capítulo 23); **paginação por cursor**; **cache** do resumo e *rate limiting* (Capítulo 27); **deploy** num serviço de contêineres, com `Production` e migrations como etapa do pipeline; e o **upload de avatar** do Capítulo 24 no detalhe do usuário (no Docker, mova a pasta `uploads` para o volume).

## Missões práticas

> [!MISSAO] Missão 29.1 — Etapa 1: a API Guilda
> Confira a base dos Capítulos 21 a 24 (camadas, migrations `Inicial` e `AdicionaSenhaEPapel`, `Jwt:Key` nos user-secrets) e acrescente as **tarefas**: `GET` e `POST` em `/api/usuarios/{id}/tarefas` e `PUT` em `/api/usuarios/{id}/tarefas/{tarefaId}`, com `AdicionarTarefa`/`AtualizarTarefa` no domínio, `ITarefaService`, `ObterComTarefasAsync` no repositório e o `TarefasController`. Termine com `public partial class Program { }`.
>
> **Quando terminar:** (1) `dotnet build` passa sem erros; (2) sem token, `GET /api/usuarios` devolve `401`; o login da Ana devolve o token; (3) com o token, a lista responde `200` com `PagedResult`, `?busca=bru` filtra, e `tamanho=1000` devolve `"tamanho":50`; (4) `POST` válido devolve `201` com `Location`, o mesmo e-mail de novo devolve `400` com `errors.email`, e dados inválidos devolvem `400` com `errors`; um id inexistente devolve `404`; (5) `GET` das tarefas da Ana devolve `200`, o `POST` devolve `201` com o título sem espaços, o `PUT` devolve `204` (e `404` para uma tarefa que não existe), e o Bruno escrevendo na lista da Ana recebe `403`. *Gabarito no Apêndice D.*

> [!MISSAO] Missão 29.2 — Etapa 2: guilda-web
> Complete o front em Angular: a **lista** (Capítulo 24) ganha o rótulo do campo e os links *Novo usuário*, *Detalhe* e *Editar*; o **formulário reativo** serve para criar e para editar, valida no campo e mostra o erro do servidor sob o campo certo; o **detalhe** mostra o usuário e as suas **tarefas** (listar, adicionar, marcar como concluída). Organize em `core`, `shared` e `features/usuarios`, com rota *lazy*, `environment.apiUrl` e o `autenticadoGuard` na rota `usuarios`.
>
> **Quando terminar:** (1) `ng build` passa sem erros; (2) digitar "aventureiro" faz **uma** requisição, 300 ms após a última tecla, e volta à página 1; (3) "Anterior" e "Próxima" ficam desabilitados nos extremos; (4) o formulário bloqueia envio inválido e, com o e-mail de um usuário existente, mostra "Já existe um usuário com este e-mail." sob o campo; (5) em `/usuarios/1`, adicionar e concluir tarefas atualiza a tela e persiste ao recarregar. *Gabarito no Apêndice D.*

> [!MISSAO] Missão 29.3 — Etapa 3: testes, Docker e o login de ponta a ponta (desafio do chefe)
> Tranque e empacote a Guilda: prove o login JWT de ponta a ponta (os seis testes de aceitação da etapa), complete a suíte (xUnit, Moq e `WebApplicationFactory` no back; Vitest ou Jasmine no front, incluindo os dois interceptors; e o E2E com Playwright) e faça `docker compose up --build` servir tudo em `http://localhost:8080`, com `ASPNETCORE_ENVIRONMENT`, `Jwt__Key` e `Cors__Origens__0` no compose.
>
> **Quando terminar:** (1) no navegador, abrir `/usuarios` sem login leva a `/login`, e o login leva à lista; (2) `dotnet test` e `ng test` ficam verdes (o `app.spec.ts` ajustado), e `npx playwright test` passa com a API em `Development`; (3) o teste prova que o interceptor não envia o token a outros domínios; (4) `docker compose up --build` sobe tudo, o login da Ana funciona em `localhost:8080`, e os dados sobrevivem a `docker compose down` + `up`; (5) nenhuma chave está no repositório (`git grep -n "Jwt__Key"` só mostra nomes de variável, e o `.env` está no `.gitignore`). *Gabarito no Apêndice D.*

> [!LOOT] Loot do Capítulo 29
> - Um sistema full stack é um **contrato** (rotas, DTOs, status, `ProblemDetails`) com dois lados que o respeitam: o `UsuarioDto` do C# e a `interface Usuario` do TypeScript descrevem o mesmo JSON.
> - Back em camadas: o controller é fino, as regras moram no domínio e no serviço, o EF Core fica atrás de uma interface, e a seta de dependência aponta para dentro. A `Tarefa` mora dentro do agregado `Usuario`.
> - Lista com busca: um signal de consulta, `debounceTime` + `distinctUntilChanged`, e `switchMap` para cancelar a requisição anterior; erro tratado **dentro** do `switchMap`.
> - Formulário reativo serve criação e edição; o erro de regra de negócio vem como `ProblemDetails` e aparece sob o campo certo.
> - Autenticação em duas pontas: `TokenService` + `[Authorize]` no back; `AuthService`, interceptor (só para a nossa API) e guard no front; "isto é seu?" é código seu (IDOR).
> - A suíte cobre as camadas: unidade (serviço, com Moq), integração (API inteira, com login de verdade) e componente, interceptor e E2E no front.
> - Docker: multi-stage, nginx servindo o front e repassando `/api` e `/hubs`, volume para o SQLite e segredos por variável de ambiente. `Development` no compose é só de laboratório.
> - Um commit por etapa e um README forte transformam o projeto em portfólio.
>
> **Perguntas de revisão**
> 1. Por que o `catchError` da busca fica dentro do `switchMap`, e o que aconteceria se ficasse fora?
> 2. Por que o interceptor só anexa o token a URLs que começam com `environment.apiUrl`, e como o teste prova isso?
> 3. No `docker compose`, por que o front usa `apiUrl: '/api'` e não `https://localhost:5001/api`, e por que o ambiente `Development` do compose nunca deve ir para produção?

## Gabarito

Este gabarito é um **checklist de "como saber que está certo"** por etapa e uma lista dos **trechos que costumam travar**. O código completo está nas seções do capítulo.

### Missão 29.1

**Como saber que está certo:**

- `dotnet build` e `dotnet test` terminam sem erro; os testes do Capítulo 21 continuam passando (o `RepositorioFalso` ganhou `ObterComTarefasAsync`).
- As conferências com `curl` da seção "Conferir a base" dão exatamente os status do comentário (401, 200, 404, 201, 400) e `GET /api/usuarios?tamanho=1000` devolve `"tamanho":50`.
- Depois de `POST`, o `Location` aponta para `/api/Usuarios/{id}` (o `[controller]` mantém a maiúscula) e esse `GET` devolve `200`.
- A tarefa criada volta sem os espaços das pontas; um `PUT` com id de tarefa que não é do usuário devolve `404`.

**Onde costuma travar:**

- **`dotnet add package` recusa o pacote** ("não é compatível com net10.0"): passe `--version "10.*"` (a mesma versão principal do seu SDK).
- **A API responde `500` ao validar um DTO**, com `InvalidOperationException` falando em "validation metadata ... record primary constructor": você escreveu `[property: Required]`. Em `record` posicional, o atributo vai **no parâmetro**: `[Required] string Titulo`.
- **`dotnet ef` diz "Unable to create a DbContext"** e fala de "Jwt:Key precisa de 32+ chars": o `dotnet ef` executa o `Program.cs` até o `Build()`, e a chave está faltando. Configure o *user-secrets* (Capítulo 23) ou a variável `Jwt__Key`. Outras causas: falta o `--startup-project src/Guilda.Api`, ou o pacote `Microsoft.EntityFrameworkCore.Design` não está na `Api`.
- **Tudo devolve `401` mesmo com token**: `UseAuthentication()` precisa vir **antes** de `UseAuthorization()`; `Issuer` e `Audience` do token e da validação precisam coincidir; o cabeçalho é `Authorization: Bearer <token>` (com espaço); a chave que assina é a mesma que valida.
- **O Admin recebe `403`**: a claim de papel. Sem `MapInboundClaims = false` (Capítulo 23), o `role` do token não é reconhecido.
- **A lista de tarefas vem vazia, ou o `PUT` devolve `404` para uma tarefa que existe**: o serviço usou o `ObterPorIdAsync` (sem `Include`) em vez do `ObterComTarefasAsync`.
- **A página 2 repete itens da página 1**: faltou uma ordenação **estável** (o `ThenBy(u => u.Id)` do Capítulo 24) antes do `Skip`/`Take`.
- **O e-mail duplicado dá `500` em vez de `400`**: falta `AddExceptionHandler<GlobalExceptionHandler>()` ou o `app.UseExceptionHandler()`.
- **O navegador acusa CORS, mas o `curl` funciona**: a origem do `Cors:Origens` precisa ser exatamente `http://localhost:4200` (sem barra no fim) e o `UseCors` vem **antes** da autenticação.
- **`curl` reclama do certificado**: use `-k`, ou confie no certificado com `dotnet dev-certs https --trust`. **O `400` "JSON value could not be converted"** com acentos: veja o aviso sobre o Git Bash.

### Missão 29.2

**Como saber que está certo:**

- `ng build` termina sem erros e o relatório mostra um *chunk* lazy da feature `usuarios`.
- Na aba **Network**, digitar "aventureiro" rapidamente gera **uma** chamada `usuarios?...busca=aventureiro`, e não uma por tecla.
- Na página 1, "Anterior" está desabilitado; na última, "Próxima" também; o texto mostra "Página X de Y" (com 27 usuários e 10 por página, são 3 páginas).
- Editar um usuário (`/usuarios/1/editar`) já abre o formulário **preenchido**; salvar volta à lista.
- Criar com o e-mail de um usuário existente mantém você no formulário e mostra o erro sob o campo; ele some quando você edita o campo.
- Em `/usuarios/1`, marcar uma tarefa e recarregar a página mantém a marcação.

**Onde costuma travar:**

- **"Can't bind to 'formControl'/'formGroup' since it isn't a known property"**: faltou `ReactiveFormsModule` nos `imports` do componente.
- **`routerLink` não faz nada**: faltou importar `RouterLink` no componente.
- **`/usuarios/novo` abre o detalhe**: a rota `novo` precisa vir **antes** de `:id`.
- **O formulário de edição abre vazio, ou o `id` é `undefined`**: faltou `withComponentInputBinding()` no `provideRouter`.
- **`Cannot find module '@microsoft/signalr'`**: rode `npm install @microsoft/signalr` (Capítulo 24).
- **`ERR_CERT_AUTHORITY_INVALID` ou `ERR_CONNECTION_REFUSED`** nas chamadas à API: confie no certificado (`dotnet dev-certs https --trust`), confira a porta do `environment.development.ts` e se a API está no ar. Com a API fora do ar, a lista mostra a mensagem amigável, e o console reclama do hub (sem `AllowCredentials` e origem explícita no CORS, o hub também falha).
- **A lista não reage à busca**: o `FormControl` precisa estar ligado ao `<input>` por `[formControl]`, e a inscrição no `valueChanges` fica no construtor (com `takeUntilDestroyed()`, que exige o contexto de injeção).
- **A tela não atualiza depois de adicionar tarefa**: você fez `lista.push(...)` em vez de criar uma nova lista (`[...lista, nova]`).

### Missão 29.3

**Como saber que está certo:**

- Os seis testes de aceitação do login passam à mão. `curl -k -i https://localhost:5001/api/usuarios` devolve `401`; com o token da Ana, `200`; com senha errada no login, `401` com `ProblemDetails`.
- `dotnet test` (todos os testes), `ng test` e `npx playwright test` terminam com tudo passando.
- `docker compose up --build` termina sem erro; `docker compose ps` mostra `api` e `web` rodando; `http://localhost:8080` abre o login; `docker compose down` e `up` mantêm os usuários criados.
- `git grep -n "Jwt__Key"` mostra só o compose e o `.env.example` (nomes de variável); nenhuma chave real está versionada.

**Onde costuma travar:**

- **A API não inicia** com `InvalidOperationException: Jwt:Key precisa de 32+ chars.`: a chave está ausente ou é curta. Confira `dotnet user-secrets list` (ou a variável `Jwt__Key` no Docker).
- **`ng test` quebra só no `App`**: o teste padrão procura `Hello, guilda-web`. Troque `app.spec.ts` por:

```ts
// src/app/app.spec.ts
import { provideHttpClient } from '@angular/common/http';
import { provideHttpClientTesting } from '@angular/common/http/testing';
import { TestBed } from '@angular/core/testing';
import { provideRouter } from '@angular/router';
import { App } from './app';

describe('App', () => {
  beforeEach(() => {
    localStorage.clear();
    TestBed.configureTestingModule({
      imports: [App],
      providers: [
        provideRouter([]),
        provideHttpClient(),
        provideHttpClientTesting(),
      ],
    });
  });

  it('mostra a marca da Guilda e esconde o botão Sair sem login', async () => {
    const fixture = TestBed.createComponent(App);
    await fixture.whenStable();

    const html = fixture.nativeElement as HTMLElement;
    expect(html.querySelector('.marca')?.textContent).toContain('Guilda');
    expect(html.querySelector('button')).toBeNull();
  });
});
```

- **O teste do interceptor não acha o token**: o `AuthService` lê o `localStorage` quando é **criado**; grave o token antes do primeiro `TestBed.inject`.
- **O teste da lista quebra com erro de WebSocket ou de injeção**: o componente injeta o `GuildaHubService`; entregue um dublê (`{ provide: GuildaHubService, useValue: ... }`).
- **`'Program' is inaccessible due to its protection level`** nos testes de API: falta o `public partial class Program { }` no fim do `Program.cs`. **`no such table: Usuarios`** ou `401` no login de teste: a fábrica não rodou `Migrate()` e a senha dos usuários do seed (o `CreateHost` do Capítulo 26).
- **Os testes de API recebem `429`** (só se você fez a Missão 27.3): suba o limite na fábrica de testes, como no Capítulo 27.
- **O contêiner da API morre ao subir**: rode `docker compose logs api`. Variável faltando no `.env` (ou `JWT_KEY` curta) é a causa número 1; `unable to open database file` indica problema no volume `/data`.
- **A API sobe, mas o login devolve `401` ou aparece `no such table`**: o ambiente não é `Development`, então nem as migrations nem a senha de laboratório rodaram. Confira o `ASPNETCORE_ENVIRONMENT` no compose.
- **O front mostra `502 Bad Gateway`**: o nginx não alcança a API. O nome do serviço no `nginx.conf` (`http://api:8080`) precisa ser o do compose.
- **F5 em `/usuarios/1` dá `404` do nginx**: falta o `try_files $uri $uri/ /index.html;` no `nginx.conf`.
- **A lista funciona, mas o console acusa falha no WebSocket em `localhost:8080`**: falta o bloco `location /hubs/` (com `Upgrade`) no `nginx.conf`.
- **O login funciona em `ng serve`, mas não em `localhost:8080`**: o `environment.ts` de **produção** precisa de `apiUrl: '/api'`.

Chegou aqui com tudo verde? Faça o último commit, escreva o README, publique no GitHub e comemore: você derrotou o Chefão.
