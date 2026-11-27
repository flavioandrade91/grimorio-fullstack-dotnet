---
numero: 23
titulo: Autenticação e Autorização
subtitulo: Os portões, as chaves e o selo real
---

> [!CONTO] O guarda do portão e o selo real
> A ponte entre os reinos tem um portão, e o guarda do portão tem péssima memória: não lembra de ninguém entre uma visita e outra. Por isso cada viajante carrega uma **carta com o selo real**, que o guarda confere a cada travessia.
>
> Qualquer um pode *ler* a carta (ela não está lacrada), mas só o rei tem o anel que produz um selo autêntico. Se alguém rabiscar "sou o Mestre" nela, o selo deixa de combinar e o falsário vai preso. Essa carta é o **JWT**.

## O que você vai conquistar

- Distinguir autenticação de autorização e `401` de `403`.
- Explicar a estrutura de um JWT e por que ele é **assinado, não cifrado**.
- Implementar login, `TokenService`, `[Authorize]`, roles e policies no .NET.
- Montar `AuthService`, interceptor e guard no Angular e entender o CORS de verdade.
- Escolher onde guardar o token (XSS x CSRF) e entender o refresh token.

## Autenticação, autorização e o fluxo completo

**Autenticação** (*authentication*) responde "quem é você?". **Autorização** (*authorization*) responde "o que você pode fazer?". Os códigos HTTP seguem essa divisão:

| Status | Significa |
|---|---|
| `401` | Não autenticado: sem token, token inválido ou expirado |
| `403` | Autenticado, mas sem permissão (um `Membro` tentando excluir usuário) |

O HTTP é **sem estado**: o servidor não lembra de você entre requisições, então cada uma leva a prova de identidade. O fluxo com JWT tem cinco passos:

1. O Angular envia `POST /auth/login` com e-mail e senha (por HTTPS).
2. A API confere a senha contra o hash e emite um **JWT** assinado.
3. O Angular guarda o token; um interceptor o anexa como `Authorization: Bearer <token>`.
4. O middleware da API valida assinatura, expiração, emissor e audiência, e monta o `User`.
5. O `[Authorize]` decide: sem usuário válido, `401`; sem o papel exigido, `403`.

## JWT por dentro

O **JWT** (*JSON Web Token*) é formado por três trechos em Base64Url, separados por pontos:

```text
eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9.         <- header
eyJhdWQiOiJndWlsZGEtd2ViIiwiaXNzIjoiZ3Vp...   <- payload (as claims)
eoI5yA0m5FHgxDWJ7MkEVCR1fb4dRXow2zqJB5u-FU    <- assinatura
```

Decodificados, o header (`{ "alg": "HS256", "typ": "JWT" }`) e o payload são JSON puro. Este é o payload real emitido pelo `TokenService` abaixo:

```json
{
  "aud": "guilda-web",
  "iss": "guilda-api",
  "exp": 1794849848,
  "iat": 1794848948,
  "nbf": 1794848948,
  "sub": "1",
  "name": "Ana",
  "role": "Admin"
}
```

Cada campo do payload é uma **claim** (uma afirmação sobre o usuário):

| Claim | Significado |
|---|---|
| `sub` | *subject*: o dono do token (aqui, o `Id` do usuário) |
| `iss`, `aud` | *issuer* (quem emitiu: a API) e *audience* (para quem vale: o front) |
| `exp` | *expiration*: quando expira, em **segundos** desde 1970-01-01 UTC |
| `iat`, `nbf` | emitido em, e válido a partir de |
| `name`, `role` | claims nossas: nome e papel |

A **assinatura** é um HMAC-SHA256 calculado sobre `header.payload` com a chave secreta da API. Quem altera uma vírgula do payload (digamos, trocar `Membro` por `Admin`) invalida a assinatura, e a API recusa o token.

> [!CUIDADO] Assinado não é cifrado
> **Qualquer pessoa** decodifica o payload: é só Base64Url, sem segredo nenhum. Portanto, **nada sensível** nele: nem senha, nem CPF, nem cartão, nem nada que você não escreveria num cartão-postal. E quem roubar um token válido *é* você até o `exp`, por isso o token de acesso deve durar minutos, não semanas.

O `HS256` usa a **mesma chave** para assinar e verificar, o que serve a uma API que valida os próprios tokens. Com vários serviços verificando, usa-se `RS256` (chave **privada** assina, **pública** verifica, como no Keycloak e no Microsoft Entra ID). Em produção, delegar o login a um provedor assim costuma ser mais seguro do que escrever o seu: o login manual daqui é didático.

## O lado .NET: login, TokenService e [Authorize]

Tudo aqui **evolui** a solução do Capítulo 21. O que muda, camada por camada:

| Camada | O que muda |
|---|---|
| `Domain` | `Usuario` ganha `SenhaHash` e `Papel` |
| `Application` | `LoginDto` e `TokenDto`; o `IUsuarioRepository` ganha `ObterPorEmailAsync` |
| `Infrastructure` | uma migration nova, o seed com papel e o método novo do repositório |
| `Api` | `TokenService`, `AuthController`, JwtBearer no `Program.cs` e `[Authorize]` |

Instale em `Guilda.Api` o pacote do JwtBearer. Como nos Capítulos 19 a 21, fixe o *major* com `--version "10.*"` (o mesmo do seu SDK; troque o `10` se o seu for outro): sem isso, o NuGet traz a versão mais nova, que pode mirar um .NET à frente do seu e falhar com `NU1202`.

```bash
dotnet add src/Guilda.Api package \
  Microsoft.AspNetCore.Authentication.JwtBearer --version "10.*"
```

### Domain e banco: senha e papel

No Capítulo 21 o `Usuario` não tinha senha. Agora ganha duas propriedades (o enum `Papel` é o do Capítulo 22), e o seed passa a dizer quem é Admin:

```csharp
// src/Guilda.Domain/Entities/Usuario.cs  (trecho)
public string SenhaHash { get; set; } = "";
public Papel Papel { get; set; } = Papel.Membro;
```

O `HasData` do `GuildaDbContext` ganha o `Papel = Papel.Admin` na Ana e um segundo usuário, o Bruno (um `Membro`, que servirá para testar o `403`); o trecho está no gabarito da Missão 23.2. O esquema mudou, então há migration nova, gerada como no Capítulo 21:

```bash
dotnet ef migrations add AdicionaSenhaEPapel \
  --project src/Guilda.Infrastructure \
  --startup-project src/Guilda.Api
```

```csharp
// src/Guilda.Infrastructure/Migrations/..._AdicionaSenhaEPapel.cs (trecho)
protected override void Up(MigrationBuilder migrationBuilder)
{
    migrationBuilder.AddColumn<int>(
        name: "Papel", table: "Usuarios", type: "INTEGER",
        nullable: false, defaultValue: 0);

    // ... o mesmo para "SenhaHash" (TEXT), mais UpdateData (a Ana vira
    // Admin) e InsertData (o Bruno): o seed mudou
}
```

O `Program.cs` do Capítulo 21 já aplica as migrations ao subir, em desenvolvimento. Guarde **hash**, nunca a senha: o `PasswordHasher<Usuario>` (namespace `Microsoft.AspNetCore.Identity`, já incluso no ASP.NET Core) aplica um hash lento e com *salt*. Nada de MD5 ou SHA-256 puro. Como o `POST /api/usuarios` do Capítulo 21 cria usuários sem senha (cadastro com senha fica fora do escopo do livro), o `Program.cs` dá uma senha de desenvolvimento a quem ainda não tem, só dentro do `if` de `Development` (o bloco está no gabarito da Missão 23.2).

### Configuração, repositório e DTOs

A configuração fica no `appsettings.json` (acrescente ao que o Capítulo 21 já tem), **sem a chave**:

```json
{
  "Jwt": {
    "Issuer": "guilda-api",
    "Audience": "guilda-web",
    "ExpiraEmMinutos": 15
  },
  "Cors": { "Origens": [ "http://localhost:4200" ] }
}
```

A chave secreta nunca vai para o Git. Em desenvolvimento, use o *user-secrets*; em produção, variável de ambiente (`Jwt__Key`, com dois sublinhados) ou um cofre de segredos:

```bash
dotnet user-secrets init --project src/Guilda.Api
dotnet user-secrets set "Jwt:Key" "uma-chave-longa-com-32-ou-mais-caracteres" \
  --project src/Guilda.Api
```

O login procura o usuário pelo e-mail, e a `Application` ganha um método de repositório e dois DTOs:

```csharp
// src/Guilda.Application/Interfaces/IUsuarioRepository.cs  (trecho)
Task<Usuario?> ObterPorEmailAsync(string email, CancellationToken ct);
```

```csharp
// src/Guilda.Application/Dtos/AuthDtos.cs
namespace Guilda.Application.Dtos;

public record LoginDto(string Email, string Senha);

public record TokenDto(string AccessToken, int ExpiresIn);
```

A implementação em `UsuarioRepository` é uma linha, `_db.Usuarios.FirstOrDefaultAsync(u => u.Email == email, ct)`. (O `RepositorioFalso` dos testes do Capítulo 21 também precisa do método novo: o compilador avisa.) O `TokenService` emite o token. Ele usa o construtor primário do C# 12 (os parâmetros viram campos privados implícitos) e o `TimeProvider` que o Capítulo 21 já registrou, o que facilita testar expiração (Capítulo 26):

```csharp
// src/Guilda.Api/Security/TokenService.cs
using System.Security.Claims;
using System.Text;
using Guilda.Application.Dtos;
using Guilda.Domain.Entities;
using Microsoft.Extensions.Options;
using Microsoft.IdentityModel.JsonWebTokens;
using Microsoft.IdentityModel.Tokens;

namespace Guilda.Api.Security;

public class JwtOptions
{
    public string Issuer { get; set; } = "";
    public string Audience { get; set; } = "";
    public string Key { get; set; } = "";
    public int ExpiraEmMinutos { get; set; } = 15;
}

public class TokenService(IOptions<JwtOptions> opcoes, TimeProvider relogio)
{
    private readonly JwtOptions _jwt = opcoes.Value;

    public TokenDto Gerar(Usuario usuario)
    {
        var agora = relogio.GetUtcNow().UtcDateTime;
        var chave = new SymmetricSecurityKey(
            Encoding.UTF8.GetBytes(_jwt.Key));

        var descritor = new SecurityTokenDescriptor
        {
            Subject = new ClaimsIdentity(new[]
            {
                new Claim("sub", usuario.Id.ToString()),
                new Claim("name", usuario.Nome),
                new Claim("role", usuario.Papel.ToString()),
            }),
            Issuer = _jwt.Issuer,
            Audience = _jwt.Audience,
            IssuedAt = agora,
            NotBefore = agora,
            Expires = agora.AddMinutes(_jwt.ExpiraEmMinutos),
            SigningCredentials = new SigningCredentials(
                chave, SecurityAlgorithms.HmacSha256),
        };

        var token = new JsonWebTokenHandler().CreateToken(descritor);
        return new TokenDto(token, _jwt.ExpiraEmMinutos * 60);
    }
}
```

O `AuthController` junta tudo. Ele fala direto com o repositório; num projeto maior, essa lógica viraria um serviço na `Application`, mas o hasher e o `TokenService` dependem de pacotes do ASP.NET e ficam na `Api`:

```csharp
// src/Guilda.Api/Controllers/AuthController.cs
using Guilda.Api.Security;
using Guilda.Application.Dtos;
using Guilda.Application.Interfaces;
using Guilda.Domain.Entities;
using Microsoft.AspNetCore.Authorization;
using Microsoft.AspNetCore.Identity;
using Microsoft.AspNetCore.Mvc;

namespace Guilda.Api.Controllers;

[ApiController]
[Route("api/[controller]")]
public class AuthController(
    IUsuarioRepository repositorio,
    IPasswordHasher<Usuario> hasher,
    TokenService tokens) : ControllerBase
{
    // POST /api/auth/login
    [HttpPost("login")]
    [AllowAnonymous]
    public async Task<ActionResult<TokenDto>> Login(
        LoginDto dto, CancellationToken ct)
    {
        // O Capítulo 21 grava o e-mail aparado e em minúsculas: faça igual.
        var email = dto.Email.Trim().ToLowerInvariant();
        var usuario = await repositorio.ObterPorEmailAsync(email, ct);

        var resultado = usuario is null
            ? PasswordVerificationResult.Failed
            : hasher.VerifyHashedPassword(
                usuario, usuario.SenhaHash, dto.Senha);

        // Mesma resposta para "não existe" e "senha errada".
        if (usuario is null || !usuario.Ativo
            || resultado == PasswordVerificationResult.Failed)
        {
            return Unauthorized(new ProblemDetails
            {
                Status = StatusCodes.Status401Unauthorized,
                Title = "E-mail ou senha inválidos.",
            });
        }

        return tokens.Gerar(usuario);
    }
}
```

Falta ensinar a API a **ler** o token. No `Program.cs` do Capítulo 21 entram estas linhas (o `AddSingleton(TimeProvider.System)` já está lá):

```csharp
// src/Guilda.Api/Program.cs  (trecho: o que o Capítulo 23 acrescenta)
// Novos usings: System.Text, Guilda.Api.Security, Guilda.Domain.Entities,
// Microsoft.AspNetCore.Authentication.JwtBearer,
// Microsoft.AspNetCore.Identity e Microsoft.IdentityModel.Tokens.

var jwt = builder.Configuration.GetSection("Jwt").Get<JwtOptions>()
    ?? throw new InvalidOperationException("Falta a seção Jwt.");
if (jwt.Key.Length < 32)
    throw new InvalidOperationException("Jwt:Key precisa de 32+ chars.");

builder.Services.Configure<JwtOptions>(
    builder.Configuration.GetSection("Jwt"));
builder.Services.AddScoped<TokenService>();
builder.Services.AddScoped<IPasswordHasher<Usuario>,
    PasswordHasher<Usuario>>();

builder.Services
    .AddAuthentication(JwtBearerDefaults.AuthenticationScheme)
    .AddJwtBearer(o =>
    {
        o.MapInboundClaims = false; // mantém "sub" e "role" do token
        o.TokenValidationParameters = new TokenValidationParameters
        {
            ValidateIssuer = true,
            ValidIssuer = jwt.Issuer,
            ValidateAudience = true,
            ValidAudience = jwt.Audience,
            ValidateIssuerSigningKey = true,
            IssuerSigningKey = new SymmetricSecurityKey(
                Encoding.UTF8.GetBytes(jwt.Key)),
            ValidateLifetime = true,
            ClockSkew = TimeSpan.FromSeconds(30), // padrão: 5 minutos
            NameClaimType = "name",
            RoleClaimType = "role",
        };
    });

builder.Services.AddAuthorizationBuilder()
    .AddPolicy("SoAdmin", p => p.RequireRole("Admin"));

// ... depois de builder.Build(), no lugar do UseAuthorization() solto:
app.UseHttpsRedirection();
app.UseCors("Angular");     // 1º: veja a seção sobre CORS
app.UseAuthentication();    // 2º: quem é você?
app.UseAuthorization();     // 3º: você pode?
```

Duas consequências práticas. A primeira: o `dotnet ef` executa o `Program.cs` até o `Build()`, então, sem a chave configurada, ele falha com "Jwt:Key precisa de 32+ chars" e "Unable to create a 'DbContext'": configure o *user-secrets* antes de gerar a próxima migration. A segunda: os `curl` do Capítulo 21 passam a responder `401`. No `UsuariosController` do Capítulo 21, basta um atributo para trancar a porta:

```csharp
// src/Guilda.Api/Controllers/UsuariosController.cs  (trecho; novo using:
// Microsoft.AspNetCore.Authorization)
[Authorize]                          // todo o controller exige login
public class UsuariosController : ControllerBase { /* como no Cap. 21 */ }

// ... e, na ação Excluir:
[HttpDelete("{id:int}")]
[Authorize(Roles = "Admin")]         // só Admin; os outros recebem 403
```

Uma **policy** é uma regra nomeada: `[Authorize(Policy = "SoAdmin")]` equivale ao `Roles` acima, e regras mais ricas usam `RequireClaim`, `RequireAssertion` ou requisitos customizados. Outras nenhum atributo expressa, como "só o **dono** (ou um Admin) altera". Essa fica no código:

```csharp
// "Só o dono, ou um Admin": checagem por recurso.
if (!User.IsInRole("Admin") &&
    User.FindFirstValue("sub") != id.ToString())
    return Forbid();                 // 403
```

Sem essa checagem nasce a falha IDOR (acesso a objeto de outro usuário), que o Capítulo 27 trata entre as do OWASP.

> [!CUIDADO] O 403 misterioso: o nome da claim de papel
> Por padrão, o JwtBearer **renomeia** claims curtas para nomes longos da Microsoft: `role` vira `http://schemas.microsoft.com/ws/2008/06/identity/claims/role`. Se você declarar `RoleClaimType = "role"` **sem** `MapInboundClaims = false`, o ASP.NET procura um tipo que não existe mais, e todo `[Authorize(Roles = "Admin")]` responde `403`, até para o Admin de verdade. Escolha um lado: desligue o mapeamento (como acima) ou mantenha o padrão e leia `ClaimTypes.Role`. Na dúvida, devolva `User.Claims` num endpoint de laboratório e olhe.

> [!CUIDADO] [AllowAnonymous] sempre vence
> Um `[AllowAnonymous]` no controller ou na ação libera o acesso **mesmo que exista um `[Authorize]` mais perto da ação**. Use-o só no `login` e em poucos endpoints realmente públicos.

> [!ROSETA] Pedra de Roseta: as duas pontas da autenticação
> Cada peça do Angular tem um par exato no .NET:
>
> | Mundo TS/Angular | Mundo C#/.NET |
> |---|---|
> | `AuthService.login()` | `AuthController.Login` + `TokenService` |
> | Interceptor que põe `Authorization` | JwtBearer, que lê e valida o header |
> | `autenticadoGuard`, `papelGuard` | `[Authorize]`, `[Authorize(Roles = ...)]` |

## O lado Angular: AuthService, guard e interceptors

No Capítulo 16 você criou um `AuthService` mínimo (o token vivia na memória) e, no Capítulo 13, um `SessaoService` de brinquedo para o guard. Agora os dois dão lugar a uma peça real, **com a mesma API pública** (`token`, `guardarToken`, `sair`): por isso os interceptors do Capítulo 16 não mudam. O código completo está na Missão 23.3; estes são os membros novos:

```ts
// src/app/core/auth/auth.service.ts  (trecho)
// O token agora vive no localStorage e num signal:
private readonly _token = signal<string | null>(
  localStorage.getItem('guilda_token'),
);

// A mesma API do Capítulo 16: só aqui se sabe ONDE o token mora.
get token(): string | null {
  return this._token();
}

// Só para a INTERFACE: lê o payload do JWT (nome, papel, exp).
readonly usuario = computed(() => {
  const t = this._token();
  return t ? lerPayload(t) : null;
});

estaAutenticado(): boolean {
  const u = this.usuario();
  return u !== null && u.exp * 1000 > Date.now(); // segundos -> ms
}

login(dto: LoginDto): Observable<TokenDto> {
  return this.http
    .post<TokenDto>(`${environment.apiUrl}/auth/login`, dto)
    .pipe(tap((t) => this.guardarToken(t.accessToken)));
}
```

O `usuario` lê o payload **só para a interface** (mostrar o nome, esconder um botão): a segurança de verdade é a validação da assinatura, que só o servidor faz. A função `lerPayload` cuida de um detalhe: o JWT usa Base64Url (`-` e `_`), não Base64, e o nome pode ter acento, então o texto é decodificado como UTF-8.

### Estilo clássico (o que tutoriais e projetos legados usam)

O interceptor de autenticação é uma **classe** que implementa `HttpInterceptor` (o código está no Capítulo 16 e funciona com este `AuthService`), registrada no `NgModule` com `{ provide: HTTP_INTERCEPTORS, useClass: AuthInterceptor, multi: true }`. O guard também era uma classe, `AutenticadoGuard implements CanActivate`, com o mesmo corpo do `autenticadoGuard` abaixo dentro do método `canActivate`, e entrava nas rotas como `canActivate: [AutenticadoGuard]`. Funciona, mas hoje se recomendam funções.

### Estilo moderno (o que o Angular recomenda hoje)

O `authInterceptor` funcional do Capítulo 16 continua igual: lê `inject(AuthService).token` e **só anexa o cabeçalho a URLs que começam com `environment.apiUrl`** (senão o JWT vazaria para qualquer site que o app chamar). O `erroInterceptor` já reage ao `401` com `auth.sair()`; falta um ajuste, na Missão 23.3. O que muda é o guard do Capítulo 13: o `autenticadoGuard` consulta o `AuthService` real, e ganha um irmão que confere o papel:

```ts
// src/app/core/autenticado.guard.ts
import { inject } from '@angular/core';
import { CanActivateFn, Router } from '@angular/router';
import { AuthService } from './auth/auth.service';

export const autenticadoGuard: CanActivateFn = (_route, state) => {
  const auth = inject(AuthService);
  const router = inject(Router);

  // Sem login: redireciona, lembrando para onde o usuário ia.
  return auth.estaAutenticado()
    ? true
    : router.createUrlTree(['/login'], {
        queryParams: { retorno: state.url },
      });
};

// Fábrica de guards: papelGuard('Admin') devolve um CanActivateFn.
export const papelGuard =
  (papel: string): CanActivateFn =>
  () => {
    const auth = inject(AuthService);
    const router = inject(Router);
    return auth.usuario()?.role === papel
      ? true
      : router.createUrlTree(['/acesso-negado']);
  };
```

Nas rotas, `canActivate: [autenticadoGuard]` protege `usuarios`, e `canActivate: [autenticadoGuard, papelGuard('Admin')]` protege uma tela de admin. Mas o `papelGuard` só impede o usuário de *ver* a tela: qualquer pessoa pode chamar a API com `curl`. Guard é conforto, não segurança; a regra de verdade vive no servidor.

## CORS: o porteiro que mora no navegador

Quando o Angular (em `http://localhost:4200`) chama a API (em `https://localhost:5001`), a **origem** muda. Origem é a trinca *esquema + host + porta*. Por padrão, a **política de mesma origem** (*Same-Origin Policy*) do navegador impede o JavaScript de uma origem de **ler** as respostas de outra. O **CORS** (*Cross-Origin Resource Sharing*) é o mecanismo pelo qual o servidor avisa, por cabeçalhos, "essa origem pode".

O ponto que mais confunde: **o servidor não bloqueia nada**. Ele recebe a requisição, executa e responde normalmente. Quem decide se o JavaScript enxerga a resposta é o **navegador**. Veja com `curl`, que não implementa CORS (`$API` é a URL base da API):

```text
$ curl -i $API/usuarios -H "Origin: http://malvado.example"
HTTP/1.1 401 Unauthorized
(sem nenhum cabeçalho Access-Control-Allow-Origin)

$ curl -i $API/usuarios -H "Origin: http://localhost:4200"
HTTP/1.1 401 Unauthorized
Access-Control-Allow-Origin: http://localhost:4200
```

As duas requisições foram processadas, mas só a segunda traz a permissão que faz o navegador entregar a resposta ao JavaScript. Logo, CORS **não protege a sua API** de `curl`, Postman ou scripts (quem protege é a autenticação): ele protege o **usuário** no navegador.

Requisições "não simples" (com `Authorization`, `Content-Type: application/json`, `PUT` ou `DELETE`) disparam antes um **preflight**: um `OPTIONS` com `Origin`, `Access-Control-Request-Method` e `Access-Control-Request-Headers`. O servidor responde `204` com `Access-Control-Allow-Origin`, `Access-Control-Allow-Methods` e `Access-Control-Allow-Headers`, e só então o navegador envia o pedido real. No ASP.NET, a política lê as origens do `appsettings.json` (a seção `Cors` acima):

```csharp
// src/Guilda.Api/Program.cs  (trecho)
var origens = builder.Configuration.GetSection("Cors:Origens")
    .Get<string[]>() ?? [];

builder.Services.AddCors(o => o.AddPolicy("Angular", p => p
    .WithOrigins(origens)   // ["http://localhost:4200"], sem "/" no fim
    .AllowAnyHeader()
    .AllowAnyMethod()
    .AllowCredentials()));  // só se usar cookies ou SignalR (Cap. 24)
```

O `UseCors` precisa vir **antes** de `UseAuthentication` e `UseAuthorization`. Se vier depois (também testado), o `401` sai sem cabeçalhos de CORS, e o navegador mostra "erro de CORS" no lugar do `401` real. E `AllowCredentials()` não combina com `AllowAnyOrigin()`: o protocolo proíbe e o ASP.NET lança exceção.

> [!DICA] Em desenvolvimento, dá para fugir do CORS
> O `ng serve` tem um **proxy**: o navegador fala só com `localhost:4200`, que repassa `/api` para a API, e para o navegador é tudo a mesma origem. Crie um `proxy.conf.json` (`{ "/api": { "target": "https://localhost:5001", "secure": false } }`), aponte para ele na opção `proxyConfig` do `serve` e use `apiUrl: '/api'` em desenvolvimento.

## Onde guardar o token: XSS x CSRF

No Capítulo 16 você recebeu um aviso sobre guardar o JWT no `localStorage`; aqui está a conversa completa (e, como prometido lá, trocar o armazenamento mexe só no `AuthService`). **Nenhuma opção é à prova de tudo.**

| Onde | Quem consegue ler | Risco principal | Observação |
|---|---|---|---|
| `localStorage` | Qualquer JS da página | **XSS** rouba o token | Simples; não vai sozinho, logo é imune a CSRF |
| Cookie `HttpOnly` | Só o navegador | **CSRF** (o cookie vai sozinho) | O JS não lê o token, mas um XSS ainda *usa* a sessão |
| Memória + refresh em cookie `HttpOnly` | Variável da aba | Some no F5 (renova via refresh) | Equilíbrio comum |

**XSS** (*Cross-Site Scripting*) é um script malicioso rodando dentro do **seu** site: com o token no `localStorage`, ele o envia ao atacante. **CSRF** (*Cross-Site Request Forgery*) é um site malicioso fazendo o navegador da vítima disparar uma requisição para a sua API: se a autenticação é um cookie, o navegador o anexa sozinho. As defesas são o atributo `SameSite` e um *token anti-forgery* (o `HttpClient` do Angular já suporta o padrão `XSRF-TOKEN`/`X-XSRF-TOKEN`, com a participação do servidor).

Para trocar o `localStorage` por cookie, o servidor o emite com `Response.Cookies.Append("guilda_token", token, new CookieOptions { HttpOnly = true, Secure = true, SameSite = SameSiteMode.Strict })`: o JavaScript não lê (`HttpOnly`), só viaja por HTTPS (`Secure`) e não acompanha requisição de outro site (`SameSite`). No JwtBearer, o evento `OnMessageReceived` lê o cookie (`ctx.Token = ctx.Request.Cookies["guilda_token"]`). No Angular, as chamadas passam a usar `withCredentials: true`, e o CORS exige `AllowCredentials()` com origem explícita.

Sem dogma: para estudo ou intranet, `localStorage` com defesas contra XSS é defensável; para dados sensíveis, prefira o cookie `HttpOnly` (ou, no limite, um BFF, *backend for frontend*, que guarda os tokens no servidor).

> [!DICA] Defenda-se do XSS em camadas
> O Angular já **escapa** o que você interpola em `{{ }}` e sanitiza `[innerHTML]`. Não desligue isso: evite `bypassSecurityTrustHtml` com dados de fora. Some um cabeçalho `Content-Security-Policy`, poucas dependências de terceiros (cada script externo roda com os poderes do seu site) e tokens de vida curta. O Capítulo 27 aprofunda.

## Refresh token: renovar sem pedir a senha de novo

Token de acesso curto é seguro, mas pedir a senha a cada 15 minutos é inviável. A solução é um segundo token, de vida longa e finalidade única, o **refresh token**.

O login devolve um token de acesso (15 min) e um refresh token (dias), este em cookie `HttpOnly`. Quando o primeiro expira, a API responde `401`, o Angular chama `POST /auth/refresh` (o cookie vai junto), e o servidor valida o refresh token, **revoga** o antigo (*rotação*) e devolve um par novo. O interceptor repete a requisição original. O refresh token é um valor aleatório e opaco (no C#, `RandomNumberGenerator.GetBytes(64)`), e o servidor guarda só o **hash** dele (`SHA256.HashData`), com dono e validade, para revogá-lo no logout ou diante de suspeita de roubo.

O lado difícil é o interceptor: com várias requisições recebendo `401` ao mesmo tempo, só **uma** deve chamar o refresh (em projetos reais, isso costuma vir de uma biblioteca ou do provedor de identidade).

## HTTPS e o resto do cinto de segurança

Sem **HTTPS**, senha e token trafegam legíveis para qualquer um na mesma rede. O `UseHttpsRedirection()` já está no `Program.cs`; fora do desenvolvimento, some `app.UseHsts()`, e `dotnet dev-certs https --trust` instala o certificado local. Complete o cinto: mensagem de login **única**, limite de tentativas contra força bruta (`AddRateLimiter`, Capítulo 27) e logs que **nunca** registram senha ou token.

## Missões práticas

> [!MISSAO] Missão 23.1 — Leia a carta (decodifique um JWT)
> Este token não tem nada de secreto. Cole-o no console do navegador:
>
> ```js
> const token =
>   'eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9.' +
>   'eyJzdWIiOiI3IiwibmFtZSI6Ik1hZ28gSm_Do28iLCJyb2xlIjoiQWRtaW4i' +
>   'LCJleHAiOjQxMDI0NDQ4MDB9.' +
>   'cANKeA2DN0jQcIO-wAUWvAkarl27IB4Bq0NIOg1KJ3E';
> ```
>
> Escreva `decodificar(token)`, que devolva `{ header, payload }` como objetos, sem bibliotecas. Responda em comentário: qual o algoritmo, qual o papel, quando o token expira (em data legível)? E por que trocar `Admin` por `Membro` no payload não engana a API?
>
> **Quando terminar:** (1) o nome aparece como `Mago João`, com o acento intacto; (2) a data de expiração sai de `new Date(exp * 1000)`; (3) sua resposta diz que o payload é legível por qualquer um e que alterá-lo invalida a assinatura. *Gabarito no Apêndice D.*

> [!MISSAO] Missão 23.2 — Feche o portão (API protegida)
> Evolua a solução do Capítulo 21: `SenhaHash` e `Papel` em `Usuario` (migration `AdicionaSenhaEPapel`, seed da Ana e do Bruno), `ObterPorEmailAsync`, `TokenService`, `AuthController`, o JwtBearer e `[Authorize]`, com `DELETE` restrito a `Admin`. Teste com `curl` ou Swagger.
>
> **Quando terminar:** (1) `GET /api/usuarios` sem token responde `401`; (2) o login correto devolve `accessToken` e `expiresIn`, e a senha errada devolve `401`; (3) com o token, o `GET` responde `200`; (4) `DELETE` com o token do `Membro` responde `403`, e com o do `Admin`, `404` para um id que não existe (e `204` para um usuário sem tarefas pendentes); (5) a chave JWT **não** está em nenhum arquivo versionado. *Gabarito no Apêndice D.*

> [!MISSAO] Missão 23.3 — O portão do lado do Angular (desafio do chefe)
> No `guilda-web`, promova o `AuthService` do Capítulo 16 à versão com login (mesma API pública), troque o `SessaoService` do guard do Capítulo 13 pelo `AuthService`, crie a tela `/login` (formulário reativo) e ajuste o `erroInterceptor` do Capítulo 16 para **não** expulsar o usuário quando o próprio `/auth/login` responde `401`. Configure o CORS na API (ou o proxy).
>
> **Quando terminar:** (1) abrir `/usuarios` sem login redireciona para `/login?retorno=%2Fusuarios`; (2) após o login você volta à rota pedida; (3) a aba Network mostra `Authorization: Bearer ...` nas chamadas à API e **não** nas de terceiros; (4) apagar o token e recarregar leva ao login; (5) um `401` da API faz o logout, mas senha errada no login **não**. *Gabarito no Apêndice D.*

> [!LOOT] Loot do Capítulo 23
> - Autenticação é "quem é você" (`401`); autorização é "o que você pode" (`403`). Cada requisição leva o token.
> - JWT = header.payload.assinatura em Base64Url. **Assinado, não cifrado**: nada sensível no payload. `exp` é em segundos.
> - No .NET (sobre o Capítulo 21): `Usuario` ganha `SenhaHash` e `Papel` (migration), `TokenService` emite, `AddJwtBearer` valida, `[Authorize]` decide. Chave fora do Git; senha com hash. Cuidado com o 403 misterioso e com o `[AllowAnonymous]`.
> - No Angular: `AuthService` + interceptor funcional (só para a sua API) + guard funcional. Guard é conforto, não segurança.
> - CORS é política do **navegador**: o servidor responde, o navegador decide se o JS vê. `UseCors` antes da autenticação.
> - `localStorage` (XSS) x cookie `HttpOnly` (CSRF): sem dogma. Refresh token com rotação; HTTPS sempre.
>
> **Perguntas de revisão**
> 1. Por que não se coloca o CPF do usuário no payload do JWT, se o token é assinado?
> 2. Um `curl` com `Origin: http://malvado.example` consegue chamar a sua API mesmo com CORS configurado? Por quê?
> 3. Qual a vantagem e qual o risco de guardar o token em cookie `HttpOnly`, em comparação ao `localStorage`?

## Gabarito

### Missão 23.1

```js
function decodificar(token) {
  const [h, p] = token.split('.');
  const ler = (parte) => {
    const base64 = parte.replace(/-/g, '+').replace(/_/g, '/');
    const bytes = Uint8Array.from(atob(base64), (c) => c.charCodeAt(0));
    return JSON.parse(new TextDecoder().decode(bytes)); // UTF-8
  };
  return { header: ler(h), payload: ler(p) };
}

const { header, payload } = decodificar(token);
console.log(header);  // { alg: 'HS256', typ: 'JWT' }
console.log(payload); // { sub: '7', name: 'Mago João', role: 'Admin',
                      //   exp: 4102444800 }
console.log(new Date(payload.exp * 1000).toISOString());
// 2100-01-01T00:00:00.000Z
```

Respostas: algoritmo HS256; papel `Admin`; expira em 1º de janeiro de 2100 (UTC). Alterar o `role` muda o payload, mas a assinatura foi calculada sobre o texto original com a chave da API: ao recalcular, o servidor encontra outro valor e recusa o token com `401`. Sem o `TextDecoder`, `atob` sozinho devolveria `JoÃ£o`, porque trata cada byte como um caractere.

### Missão 23.2

Os arquivos e trechos são os do capítulo. O bloco que dá senha aos usuários do seed (dentro do `if` de `Development` do `Program.cs`, depois do `Migrate()`):

```csharp
// src/Guilda.Api/Program.cs  (trecho)
var hasher = escopo.ServiceProvider
    .GetRequiredService<IPasswordHasher<Usuario>>();
foreach (var u in db.Usuarios.Where(u => u.SenhaHash == ""))
    u.SenhaHash = hasher.HashPassword(u, "guilda-dev-123");
db.SaveChanges();
```

O `HasData` do `GuildaDbContext`, com o papel da Ana e o Bruno:

```csharp
// src/Guilda.Infrastructure/Data/GuildaDbContext.cs  (trecho)
e.HasData(
    new Usuario { Id = 1, Nome = "Ana", Email = "ana@guilda.dev",
        Papel = Papel.Admin,
        CriadoEm = new DateTime(2026, 1, 10, 0, 0, 0, DateTimeKind.Utc) },
    new Usuario { Id = 2, Nome = "Bruno", Email = "bruno@guilda.dev",
        CriadoEm = new DateTime(2026, 1, 11, 0, 0, 0, DateTimeKind.Utc) });
```

E a sequência de comandos:

```bash
dotnet ef migrations add AdicionaSenhaEPapel \
  --project src/Guilda.Infrastructure \
  --startup-project src/Guilda.Api

dotnet user-secrets init --project src/Guilda.Api
dotnet user-secrets set "Jwt:Key" "uma-chave-longa-com-32-ou-mais-caracteres" \
  --project src/Guilda.Api

dotnet run --project src/Guilda.Api
```

```bash
curl -k https://localhost:5001/api/usuarios                         # 401
curl -k -X POST https://localhost:5001/api/auth/login \
  -H "Content-Type: application/json" \
  -d '{"email":"ana@guilda.dev","senha":"guilda-dev-123"}'   # 200 + token
curl -k https://localhost:5001/api/usuarios \
  -H "Authorization: Bearer $TOKEN_DA_ANA"                          # 200
curl -k -X DELETE https://localhost:5001/api/usuarios/2 \
  -H "Authorization: Bearer $TOKEN_DO_BRUNO"                        # 403
```

Gere a migration **antes** de alterar o `Program.cs` (depois dele, o `dotnet ef` exige a chave configurada). A Ana (Admin) e o Bruno (Membro) vêm do seed, e a senha de desenvolvimento é gravada, já com hash, pelo bloco de `Development` do `Program.cs`. A chave vive no *user-secrets*, fora do repositório; uma senha fixa nunca vai para produção. A Ana tem tarefas pendentes (seed do Capítulo 20), então o `DELETE` do Admin nela responde `400` (regra da Missão 21.2); o Bruno é o alvo seguro.

### Missão 23.3

```ts
// src/app/core/auth/auth.service.ts
import { HttpClient } from '@angular/common/http';
import { Injectable, computed, inject, signal } from '@angular/core';
import { Observable, tap } from 'rxjs';
import { environment } from '../../../environments/environment';

export interface LoginDto { email: string; senha: string; }
export interface TokenDto { accessToken: string; expiresIn: number; }
export interface PayloadJwt {
  sub: string; name: string; role: string;
  exp: number; // em SEGUNDOS desde 1970
}

const CHAVE = 'guilda_token';

export function lerPayload(token: string): PayloadJwt | null {
  try {
    const base64 = token.split('.')[1].replace(/-/g, '+').replace(/_/g, '/');
    const bytes = Uint8Array.from(atob(base64), (c) => c.charCodeAt(0));
    return JSON.parse(new TextDecoder().decode(bytes)) as PayloadJwt;
  } catch {
    return null;
  }
}

@Injectable({ providedIn: 'root' })
export class AuthService {
  private http = inject(HttpClient);

  private readonly _token = signal<string | null>(
    localStorage.getItem(CHAVE),
  );
  readonly usuario = computed(() => {
    const t = this._token();
    return t ? lerPayload(t) : null;
  });

  // A API do Capítulo 16: só aqui se sabe ONDE o token mora.
  get token(): string | null {
    return this._token();
  }

  estaAutenticado(): boolean {
    const u = this.usuario();
    return u !== null && u.exp * 1000 > Date.now(); // segundos -> ms
  }

  login(dto: LoginDto): Observable<TokenDto> {
    return this.http
      .post<TokenDto>(`${environment.apiUrl}/auth/login`, dto)
      .pipe(tap((t) => this.guardarToken(t.accessToken)));
  }

  guardarToken(token: string): void {
    localStorage.setItem(CHAVE, token);
    this._token.set(token);
  }

  sair(): void {
    localStorage.removeItem(CHAVE);
    this._token.set(null);
  }
}
```

```ts
// src/app/core/auth/login.component.ts
import { Component, inject, signal } from '@angular/core';
import { FormBuilder, ReactiveFormsModule, Validators } from '@angular/forms';
import { ActivatedRoute, Router } from '@angular/router';
import { AuthService } from './auth.service';

@Component({
  selector: 'app-login',
  imports: [ReactiveFormsModule],
  template: `
    <form [formGroup]="form" (ngSubmit)="entrar()">
      <label for="email">E-mail</label>
      <input id="email" type="email" formControlName="email" />

      <label for="senha">Senha</label>
      <input id="senha" type="password" formControlName="senha" />

      @if (erro()) {
        <p role="alert">{{ erro() }}</p>
      }
      <button type="submit" [disabled]="form.invalid">Entrar</button>
    </form>
  `,
})
export class LoginComponent {
  private fb = inject(FormBuilder);
  private auth = inject(AuthService);
  private router = inject(Router);
  private rota = inject(ActivatedRoute);

  erro = signal<string | null>(null);
  form = this.fb.nonNullable.group({
    email: ['', [Validators.required, Validators.email]],
    senha: ['', Validators.required],
  });

  entrar(): void {
    if (this.form.invalid) return;
    this.auth.login(this.form.getRawValue()).subscribe({
      next: () => {
        const destino =
          this.rota.snapshot.queryParamMap.get('retorno') ?? '/usuarios';
        void this.router.navigateByUrl(destino);
      },
      // Mensagem única, como no servidor: não revele o que errou.
      error: () => this.erro.set('E-mail ou senha inválidos.'),
    });
  }
}
```

```ts
// src/app/core/interceptors/erro.interceptor.ts
import { HttpErrorResponse, HttpInterceptorFn } from '@angular/common/http';
import { inject } from '@angular/core';
import { Router } from '@angular/router';
import { catchError, throwError } from 'rxjs';
import { AuthService } from '../auth/auth.service';

export const erroInterceptor: HttpInterceptorFn = (req, next) => {
  const auth = inject(AuthService);
  const router = inject(Router);

  return next(req).pipe(
    catchError((erro: HttpErrorResponse) => {
      // Senha errada no login também é 401, mas não é sessão expirada.
      const ehLogin = req.url.endsWith('/auth/login');
      if (erro.status === 401 && !ehLogin) {
        auth.sair();
        router.navigate(['/login']);
      } else if (erro.status === 0 || erro.status >= 500) {
        console.error(`Falha de infraestrutura em ${req.url}`, erro.status);
      }
      return throwError(() => erro);   // sempre repasse o erro
    })
  );
};
```

O `AuthService` e o `autenticadoGuard` são os do capítulo; a rota é `{ path: 'usuarios', component: UsuarioListaComponent, canActivate: [autenticadoGuard] }`. O `retorno` faz o usuário voltar à rota pedida; o `ehLogin` impede que uma senha errada dispare o logout; e o `startsWith(environment.apiUrl)` do `authInterceptor` (Capítulo 16) impede o vazamento do token. No servidor, `WithOrigins("http://localhost:4200")` e o `UseCors` antes da autenticação resolvem o CORS.
