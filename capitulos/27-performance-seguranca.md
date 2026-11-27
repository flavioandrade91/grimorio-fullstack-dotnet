---
numero: 27
titulo: Performance e Segurança
subtitulo: Muralhas altas e mensageiros velozes
---

> [!CONTO] A cidade que corria e a cidade que se trancava
> Duas cidades vizinhas tinham problemas opostos. A primeira tinha mensageiros velocíssimos, mas nenhuma muralha: o primeiro bando de saqueadores levou o tesouro. A segunda construiu muralhas tão altas e portões tão pesados que os mercadores desistiram de entrar, e ela morreu de fome atrás da própria segurança.
>
> Um sistema de verdade precisa das duas coisas, e na ordem certa. Primeiro **funciona**, depois **protege** o que é valioso, depois **acelera** o que de fato está lento. O Mestre repete: quem otimiza sem medir apenas muda a poeira de lugar.

## O que você vai conquistar

- Medir antes de otimizar e reconhecer a otimização prematura.
- Acelerar o Angular com `OnPush`, `track`, lazy loading, `@defer` e imagens otimizadas.
- Acelerar o backend: cortar N+1, paginar, indexar e usar cache com critério.
- Reconhecer e bloquear XSS, CSRF e injeção de SQL, e mapear o OWASP Top 10 para a Guilda.
- Configurar cabeçalhos de segurança, limite de tentativas de login e segredos fora do código.

## Meça antes de otimizar

Donald Knuth escreveu que a otimização prematura é a raiz de todo mal, e o aviso envelheceu bem. Código "esperto" para ganhar microssegundos que ninguém notaria custa leitura, bugs e tempo. O ciclo honesto tem quatro passos:

1. **Meça** com uma ferramenta, não com a intuição.
2. **Ache** o gargalo real (quase sempre é um só).
3. **Mude** uma coisa.
4. **Meça de novo.** Não melhorou? Desfaça.

As ferramentas que você já tem: **Lighthouse** e a aba **Performance** das DevTools (front); o **Angular DevTools** (extensão com um *Profiler* de detecção de mudanças); a aba **Network** (peso e número de requisições); o **log de SQL do EF Core** e contadores de consulta (back, mais adiante). No navegador, o Google resume a experiência em três **Core Web Vitals**: **LCP** (quando o maior elemento aparece; bom é até 2,5 s), **INP** (a resposta aos cliques e teclas; bom é até 200 ms) e **CLS** (quanto o layout "pula"; bom é até 0,1).

> [!DICA] Orçamento antes de otimização
> Combine com a equipe números-alvo (por exemplo, "listar usuários em menos de 300 ms", "bundle inicial abaixo de 500 kB") e deixe o pipeline avisar quando forem violados. Otimizar sem alvo não termina nunca; com alvo, você sabe quando parar.

## Performance no Angular

### Detecção de mudanças, OnPush e signals

A cada evento (clique, resposta HTTP, timer), o Angular precisa descobrir o que mudou na tela. Na estratégia **padrão**, ele revisita **todos** os componentes da árvore. Com a estratégia **`OnPush`**, um componente só é revisitado quando: um `input` recebe um **novo valor** (referência diferente), um evento nasce dentro dele, um **signal** lido no template muda, ou o `async` pipe emite. Os signals do Capítulo 9 foram desenhados para isso: o Angular sabe exatamente qual trecho do template depende de qual signal.

```ts
// src/app/capitulo27/usuario-card.component.ts
import {
  ChangeDetectionStrategy,
  Component,
  computed,
  input,
} from '@angular/core';
import { Usuario } from '../features/usuarios/usuario.model';

@Component({
  selector: 'app-usuario-card',
  changeDetection: ChangeDetectionStrategy.OnPush,
  template: `
    <article>
      <h3>{{ usuario().nome }}</h3>
      <p>{{ iniciais() }} · {{ usuario().ativo ? 'ativo' : 'inativo' }}</p>
    </article>
  `,
})
export class UsuarioCardComponent {
  readonly usuario = input.required<Usuario>();

  // computed é memorizado: só recalcula quando 'usuario' muda.
  readonly iniciais = computed(() =>
    this.usuario()
      .nome.split(' ')
      .map((parte) => parte[0])
      .join(''),
  );
}
```

O `computed` é memorizado: `iniciais()` só é recalculado quando `usuario` muda, e não a cada passada de detecção.

> [!CUIDADO] OnPush e a mutação silenciosa
> Com `OnPush`, `this.lista.push(novo)` **não** atualiza a tela, pois a referência do array não mudou. Crie uma nova: `this.lista = [...this.lista, novo]` (como fizemos nas tarefas do Capítulo 29), ou use um signal e `update`. Em projetos *zoneless* (o padrão do CLI 21), signals e eventos já são o único gatilho, e esse cuidado vira regra geral.

### `track` e trabalho evitável no template

O `@for` exige `track` por um motivo de desempenho: ele diz ao Angular **qual item é qual** entre uma renderização e outra. Com `track u.id`, se a lista muda, os elementos do DOM são **reaproveitados** e só os itens novos são criados. Com `track $index`, ou sem identidade estável, uma inserção no topo faz o Angular reescrever o DOM de todos os itens abaixo. A versão clássica é o `trackBy` do `*ngFor`.

Outro vilão discreto é **chamar função no template**: `{{ calcularTotal(itens) }}` roda a cada detecção. Prefira um `computed`, um pipe puro (Capítulo 11) ou um valor guardado.

### Lazy loading e `@defer`

Quanto menos JavaScript o navegador baixar no início, mais rápido o usuário vê algo útil. Você já usa **lazy loading de rotas** (Capítulo 13): `loadChildren`/`loadComponent` separam a feature `usuarios` em um *chunk* que só baixa quando a rota é visitada. O `@defer` aplica a mesma ideia a **pedaços do template**:

```ts
// src/app/capitulo27/painel.component.ts
import { Component } from '@angular/core';
import { GraficoComponent } from './grafico.component';

@Component({
  selector: 'app-painel',
  imports: [GraficoComponent],
  template: `
    <h2>Painel da Guilda</h2>

    @defer (on viewport; prefetch on idle) {
      <app-grafico />
    } @placeholder {
      <div class="reserva">O gráfico aparece aqui</div>
    } @loading (minimum 300ms) {
      <p>Carregando o gráfico…</p>
    } @error {
      <p role="alert">Não foi possível carregar o gráfico.</p>
    }
  `,
})
export class PainelComponent {}
```

O bloco principal só é baixado e criado quando o gatilho dispara (`on viewport`: quando o placeholder entra na tela). O `prefetch on idle` baixa o código em tempo ocioso, para o clique ser instantâneo. Outros gatilhos: `on idle` (padrão), `on interaction`, `on hover`, `on timer(5s)` e `when expressão`. O `@placeholder` reserva o espaço (evita CLS), o `@loading` aparece enquanto baixa e o `@error` cobre falhas de rede.

> [!CUIDADO] O `@defer` que nunca adia
> Se o mesmo componente aparece **fora** de um `@defer` no mesmo template, ou é importado e usado em outro lugar do arquivo, ele volta para o bundle principal e o `@defer` não adia mais nada. Confira no relatório do build se o chunk lazy existe de fato.

### Bundle e imagens

O `ng build` de produção já minifica e elimina código morto (*tree-shaking*). Veja o relatório; esta é a saída real (resumida) do build da `guilda-web`, que o Capítulo 29 monta:

```text
Initial chunk files     Raw size   Transfer
main.js                  3.60 kB    1.56 kB
chunk (Angular, RxJS)  279.83 kB   73.50 kB
styles.css                744 B      744 B
Initial total          284.17 kB   75.81 kB

Lazy chunk files
usuarios-routes         10.19 kB    3.59 kB
```

Duas colunas contam histórias diferentes: *Raw size* é o arquivo em disco e *Transfer* é o estimado depois da compressão (gzip/brotli) que o servidor aplica. O `angular.json` já traz **orçamentos** (`budgets`): o projeto novo avisa se o bundle inicial passar de 500 kB e **falha o build** acima de 1 MB. Mantenha-os ligados e ajuste para a sua realidade.

Para achar o que pesa, gere `ng build --stats-json` e abra o arquivo num analisador de bundle (por exemplo, o de esbuild em `esbuild.github.io/analyze`). Os suspeitos de sempre: biblioteca inteira importada para usar uma função (traga só o que usa), duas bibliotecas fazendo o mesmo trabalho e polyfills desnecessários.

> [!DICA] Meça o build de produção, não o `ng serve`
> O servidor de desenvolvimento não minifica nem faz *tree-shaking*, então um Lighthouse nele conta uma história falsa. Rode `ng build`, sirva a pasta `dist/guilda-web/browser` com qualquer servidor estático e audite numa janela anônima, para as extensões do navegador não atrapalharem.

As **imagens** costumam ser o maior peso da página. O `NgOptimizedImage` aplica as boas práticas por você:

```ts
// src/app/capitulo27/brasao.component.ts
import { NgOptimizedImage } from '@angular/common';
import { Component } from '@angular/core';

@Component({
  selector: 'app-brasao',
  imports: [NgOptimizedImage],
  template: `
    <!-- priority: é a imagem do topo (candidata a LCP): carrega já -->
    <img ngSrc="brasao.webp" width="160" height="160" priority
         alt="Brasão da Guilda: um dragão sobre um escudo" />

    <!-- Imagens abaixo da dobra carregam sob demanda (lazy é o padrão) -->
    <img ngSrc="mapa.webp" width="640" height="360" alt="Mapa do reino" />
  `,
})
export class BrasaoComponent {}
```

`ngSrc` no lugar de `src`; `width` e `height` obrigatórios (reservam espaço e evitam CLS); `priority` na imagem de topo, candidata a LCP; as demais carregam de forma preguiçosa. Complete com formatos modernos (WebP ou AVIF) e imagens do tamanho em que realmente aparecem.

## Performance no backend

### O problema N+1

Você conheceu o N+1 no Capítulo 20. Aqui, a técnica de **caçá-lo**. Ele nasce quando o código faz **1** consulta para a lista e depois **1 por item**:

```csharp
    // RUIM: 1 consulta para os usuários + 1 consulta POR usuário (N+1).
    public static async Task<List<UsuarioResumoDto>> NMaisUmAsync(
        GuildaDbContext db)
    {
        var resultado = new List<UsuarioResumoDto>();
        var usuarios = await db.Usuarios.AsNoTracking().ToListAsync();

        foreach (var u in usuarios)
        {
            var abertas = await db.Tarefas
                .CountAsync(t => t.UsuarioId == u.Id && !t.Concluida);
            resultado.Add(new UsuarioResumoDto(u.Id, u.Nome, abertas));
        }
        return resultado;
    }

    // BOM: uma consulta só; o banco faz a contagem.
    public static Task<List<UsuarioResumoDto>> UmaConsultaAsync(
        GuildaDbContext db) =>
        db.Usuarios
            .AsNoTracking()
            .Select(u => new UsuarioResumoDto(
                u.Id, u.Nome, u.Tarefas.Count(t => !t.Concluida)))
            .ToListAsync();
```

Com 5 usuários são 6 idas ao banco; com 5.000, são 5.001, e cada ida paga a latência de rede. A versão boa usa uma **projeção** (`Select`): o EF Core traduz tudo para **uma** consulta com subconsulta de contagem e traz só as colunas necessárias. Para a lista de usuários *com* as tarefas inteiras, o remédio é o `Include`; com vários `Include` em coleções, avalie `AsSplitQuery()` para evitar a explosão cartesiana.

Como não confiar na vista? **Conte as consultas num teste.** O EF Core registra cada comando executado, e basta guardar essas linhas:

```csharp
    public DesempenhoESegurancaTests()
    {
        _conexao.Open();
        var opcoes = new DbContextOptionsBuilder<GuildaDbContext>()
            .UseSqlite(_conexao)
            // Registra uma linha de log para cada comando SQL executado.
            .LogTo(_comandos.Add, [RelationalEventId.CommandExecuted])
            .Options;
        _db = new GuildaDbContext(opcoes);
        _db.Database.EnsureCreated();
        Semear();
        _comandos.Clear();   // só nos interessa o que vem depois
    }
```

```csharp
    [Fact]
    public async Task ResumoPorUsuario_NaoPodeFazerUmaConsultaPorLinha()
    {
        var resumo = await ConsultasExemplo.UmaConsultaAsync(_db);

        Assert.Equal(5, resumo.Count);
        Assert.All(resumo, r => Assert.Equal(1, r.TarefasAbertas));
        Assert.Single(_comandos);   // 1 ida ao banco, não 6
    }
```

O teste vira um guarda: se alguém trocar o `Select` por um laço, o `Assert.Single` quebra. E o `AsNoTracking()` das consultas só de leitura poupa memória e CPU, pois o EF não precisa vigiar entidades que ninguém vai alterar.

### Paginação, índices e limites

- **Nunca devolva uma lista sem limite.** `GET /usuarios` sem paginação funciona com 20 linhas e derruba o servidor com 2 milhões. O `UsuarioService` do Capítulo 21 limita o `tamanho` a 50, e o cliente não manda nisso.
- **Ordene de forma estável** (`OrderBy(u => u.Nome).ThenBy(u => u.Id)`), senão itens se repetem ou somem entre páginas.
- **`Skip` grande é lento**: o banco ainda percorre as linhas puladas. Para tabelas enormes, a alternativa é a paginação por **cursor** (*keyset*): "me dê os 10 seguintes ao `Id` 12345".
- **Índices**: colunas usadas em `WHERE` e `ORDER BY` merecem `HasIndex`. Mas o nosso `LIKE '%ana%'` (curinga no começo) não usa índice: para busca de texto em volume alto, o caminho é busca de texto completo do banco ou um motor de busca.

### Cache, com critério

Cache troca **frescor** por **velocidade**: você guarda uma resposta cara para reaproveitá-la. Há camadas, da mais próxima do usuário à mais distante: cache do **navegador/HTTP** (`Cache-Control`, `ETag`), cache de **resposta no servidor** (*output cache*), cache de **objetos em memória** (`IMemoryCache`) e cache **distribuído** (Redis), necessário quando há várias instâncias da API.

```csharp
public record ResumoDto(int Usuarios, int TarefasConcluidas);

public class ResumoService(GuildaDbContext db, IMemoryCache cache)
{
    public Task<ResumoDto?> ObterAsync() =>
        cache.GetOrCreateAsync("resumo-da-guilda", async entrada =>
        {
            // Dados "frescos o bastante": vale por 1 minuto.
            entrada.AbsoluteExpirationRelativeToNow =
                TimeSpan.FromMinutes(1);

            return new ResumoDto(
                await db.Usuarios.CountAsync(),
                await db.Tarefas.CountAsync(t => t.Concluida));
        });
}
```

O `GetOrCreateAsync` executa a consulta só se a chave não existe ou expirou. Para cachear a resposta HTTP inteira, o .NET tem o *output caching* (`builder.Services.AddOutputCache()`, `app.UseOutputCache()` e o atributo `[OutputCache(Duration = 30)]` na ação). Na política padrão, ele **não** guarda respostas de requisições autenticadas, justamente para você não entregar os dados de uma pessoa a outra.

> [!CUIDADO] Cache é a fonte mais criativa de bugs
> Dados do **usuário logado** num cache compartilhado vazam entre pessoas. Dados que mudam e não têm expiração ou invalidação mostram informação velha para sempre. Pergunte antes: é caro de verdade (medi)? Tolera ficar velho por X segundos? Quem invalida quando muda? Se não sabe responder, não cacheie.

Dois lembretes finais de backend: use `async/await` **até o fim** (um `.Result` ou `.Wait()` bloqueia uma thread do servidor e, sob carga, esgota o pool) e deixe a compressão de respostas (gzip/brotli) para o proxy, como o nginx.

## Segurança: as muralhas da Guilda

Três princípios guiam tudo: **nunca confie no cliente** (todo dado que chega é suspeito, e a validação do navegador é só conforto); **defesa em profundidade** (várias camadas, de modo que uma falha não derruba tudo); **menor privilégio** (cada peça só pode o que precisa). A lista de referência do mercado é o **OWASP Top 10**, as dez categorias de falha mais comuns em aplicações web, revista a cada poucos anos (a edição citada aqui é a de 2025):

| Categoria | Em uma frase | Na Guilda |
|---|---|---|
| A01 Broken Access Control | acessar o que não é seu | `[Authorize]` e conferir o dono (IDOR) |
| A02 Security Misconfiguration | padrão inseguro ou esquecido | CORS aberto, erro detalhado em produção |
| A03 Software Supply Chain Failures | dependência ou build comprometidos | `npm audit`, lockfile, Dependabot |
| A04 Cryptographic Failures | proteger mal dados sensíveis | HTTPS, senha com hash, nada em texto puro |
| A05 Injection | dado vira comando | SQL (`FromSqlRaw`), XSS |
| A06 Insecure Design | falha de projeto, não de código | login sem limite de tentativas |
| A07 Authentication Failures | autenticar mal | JWT eterno, senha fraca |
| A08 Software or Data Integrity Failures | confiar em código ou dado não verificado | pipeline sem proteção, desserialização frouxa |
| A09 Security Logging and Alerting Failures | não registrar nem alertar | login falho sem log |
| A10 Mishandling of Exceptional Conditions | tratar mal o erro | stack trace vazando, exceção engolida |

### XSS: o script que veio de fora

**XSS** (*Cross-Site Scripting*) é injetar JavaScript numa página que outras pessoas vão abrir: um comentário com `<img src=x onerror="roubarToken()">` exibido como HTML. O script roda **com os poderes do site**: lê o `localStorage`, chama a API como o usuário, desfigura a página.

O Angular é seguro por padrão. A **interpolação** (`{{ texto }}`) escapa tudo e exibe como texto. O `[innerHTML]` passa por um **sanitizador** que remove `<script>`, atributos como `onerror` e URLs `javascript:`. Testamos isso ao escrever este capítulo: o `onerror` é removido, o `<b>` fica. O perigo mora em desligar a proteção:

```ts
// src/app/capitulo27/comentario.component.ts
import { Component, computed, inject, input } from '@angular/core';
import { DomSanitizer } from '@angular/platform-browser';

@Component({
  selector: 'app-comentario',
  template: `
    <!-- SEGURO: interpolação escapa tudo; vira texto, nunca HTML -->
    <p>{{ texto() }}</p>

    <!-- SEGURO: [innerHTML] é sanitizado (remove script, onerror...) -->
    <div [innerHTML]="texto()"></div>

    <!-- PERIGO: o bypass desliga a sanitização -->
    <div [innerHTML]="semProtecao()"></div>
  `,
})
export class ComentarioComponent {
  private readonly sanitizer = inject(DomSanitizer);

  readonly texto = input.required<string>();   // vem do usuário: hostil!

  // NÃO FAÇA ISSO com conteúdo que não é 100% seu.
  readonly semProtecao = computed(() =>
    this.sanitizer.bypassSecurityTrustHtml(this.texto()),
  );
}
```

As funções `bypassSecurityTrustHtml`, `...Script`, `...Style`, `...Url` e `...ResourceUrl` dizem ao Angular "pode confiar, eu garanto". Se o texto veio de um usuário, você acabou de garantir um XSS. A regra: **só use com conteúdo 100% seu, jamais com dado de entrada**. Outros atalhos perigosos: `elementRef.nativeElement.innerHTML = ...`, `document.write` e montar HTML por concatenação de texto.

Além de não desligar a proteção, aplique camadas: uma **CSP** (*Content-Security-Policy*, mais adiante) restringe de onde scripts podem vir; **dependências** de npm são código que roda no seu site; e o token no `localStorage` (como muitos tutoriais de interceptor costumam guardar) é exatamente o que um XSS rouba. O Capítulo 23 comparou as opções; aqui fica a razão para a regra de ouro: *quem controla o JavaScript da página controla a sessão*.

### CSRF: o pedido que você não fez

No **CSRF** (*Cross-Site Request Forgery*), um site malicioso faz o navegador do usuário disparar uma requisição para o **seu** site, e o navegador anexa **automaticamente** os cookies da sessão. Se a autenticação é por cookie, a API não distingue o pedido forjado do legítimo.

A boa notícia para a Guilda: o JWT vai no cabeçalho `Authorization`, que o **seu** interceptor anexa. O navegador não anexa esse cabeçalho sozinho, então o CSRF clássico **não se aplica**. O preço é o que você viu no XSS: o token fica acessível ao JavaScript. Se um dia usar **cookie** de sessão, a defesa é em camadas: `SameSite=Lax` ou `Strict`, `HttpOnly` e `Secure` no cookie, e *antiforgery token* (o `HttpClient` do Angular já lê o cookie `XSRF-TOKEN` e envia o cabeçalho `X-XSRF-TOKEN` nas requisições que alteram dados para URLs relativas, e o ASP.NET Core valida com `IAntiforgery`).

### Injeção de SQL

Acontece quando o dado do usuário vira **parte do texto** do comando SQL. Se `busca` for `x' OR '1'='1` e o código concatenar, a condição passa a ser sempre verdadeira e a consulta devolve a tabela inteira (ou, em variantes piores, apaga dados).

O EF Core com LINQ **sempre parametriza**: `Where(u => u.Email == email)` envia o valor como parâmetro, nunca como texto. O risco volta quando você escreve SQL à mão:

```csharp
    // VULNERÁVEL: o e-mail vira PARTE do texto do SQL.
    public static IQueryable<Usuario> PorEmailVulneravel(
        GuildaDbContext db, string email) =>
#pragma warning disable EF1002
        db.Usuarios.FromSqlRaw(
            $"SELECT * FROM Usuarios WHERE Email = '{email}'");
#pragma warning restore EF1002

    // SEGURO: cada {valor} da interpolação vira um parâmetro SQL.
    public static IQueryable<Usuario> PorEmailSeguro(
        GuildaDbContext db, string email) =>
        db.Usuarios.FromSqlInterpolated(
            $"SELECT * FROM Usuarios WHERE Email = {email}");
```

O `FromSqlInterpolated` (e o `FromSql`, do EF Core 7 em diante) parece uma interpolação de texto, mas cada `{valor}` vira um **parâmetro SQL**. Já o `FromSqlRaw` recebe a string **pronta**, e o compilador ainda avisa (EF1002). O teste do capítulo prova a diferença: com o ataque, a versão vulnerável devolve os 5 usuários e a segura, nenhum. A regra vale para Dapper e ADO.NET puro: **sempre parâmetros**, nunca concatenação. E vale para além do SQL: comandos do sistema operacional, LDAP e consultas NoSQL sofrem do mesmo mal.

### Quem pode o quê: controle de acesso

A falha número um do OWASP é a mais banal: o usuário A pede `/api/usuarios/7/tarefas` e a API entrega, sem checar que as tarefas são de outro. Chama-se **IDOR** (*Insecure Direct Object Reference*). O `[Authorize]` só prova **quem** é a pessoa; a pergunta "ela pode **este** recurso?" é do seu código (a checagem de dono do Capítulo 23). Esconder o botão no Angular não protege nada: o `curl` ignora a sua tela.

### Cabeçalhos de segurança

São instruções que o servidor manda para o navegador endurecer o comportamento da página:

| Cabeçalho | Efeito |
|---|---|
| `Strict-Transport-Security` (HSTS) | "daqui para frente, só HTTPS" (`app.UseHsts()` em produção) |
| `X-Content-Type-Options: nosniff` | o navegador respeita o `Content-Type`, sem adivinhar |
| `X-Frame-Options: DENY` | ninguém embute o site num `<iframe>` (clickjacking) |
| `Referrer-Policy` | controla o que vaza na URL de origem |
| `Content-Security-Policy` | lista de onde scripts, estilos e imagens podem vir |

Numa API só de JSON, um middleware pequeno resolve. Repare no `OnStarting`: o middleware de exceções **limpa** os cabeçalhos já escritos, então registrar o callback garante que até um `500` saia protegido.

```csharp
// OnStarting: os cabeçalhos entram mesmo em respostas de erro, porque o
// middleware de exceções limpa os cabeçalhos já escritos.
app.Use((contexto, proximo) =>
{
    contexto.Response.OnStarting(() =>
    {
        var h = contexto.Response.Headers;
        h["X-Content-Type-Options"] = "nosniff";
        h["X-Frame-Options"] = "DENY";
        h["Referrer-Policy"] = "no-referrer";
        h["Content-Security-Policy"] =
            "default-src 'none'; frame-ancestors 'none'";
        return Task.CompletedTask;
    });
    return proximo();
});
```

O Angular é servido por outro lugar (nginx, no Capítulo 28), e é lá que a CSP da interface mora. Comece **em modo relatório**, que só avisa no console o que seria bloqueado, e aperte aos poucos:

```text
add_header Content-Security-Policy-Report-Only
    "default-src 'self'; style-src 'self' 'unsafe-inline'" always;
```

O `'unsafe-inline'` em `style-src` existe porque o Angular injeta os estilos dos componentes; o caminho mais rígido usa *nonce* (o atributo `ngCspNonce` no `<app-root>`). Ferramentas como o painel *Security* das DevTools e sites públicos de teste de cabeçalhos ajudam a conferir o resultado.

### Segredos fora do código

Chave de JWT, senha de banco, token de API: **nenhum vai para o Git**. O histórico do Git é permanente, e repositórios públicos (ou vazados) são varridos por robôs em minutos.

```bash
dotnet user-secrets init --project src/Guilda.Api
dotnet user-secrets set "Jwt:Key" "um-texto-longo-e-aleatorio-32-chars+" \
  --project src/Guilda.Api
dotnet user-secrets list --project src/Guilda.Api
```

O *user-secrets* guarda os valores na pasta do seu usuário, fora do repositório, e o ASP.NET os lê como qualquer configuração. Em contêiner ou servidor, use **variáveis de ambiente** (`Jwt__Key`, com dois sublinhados) ou um cofre (Azure Key Vault, os *secrets* do GitHub Actions). Mantenha `.env` e `appsettings.*.local.json` no `.gitignore`.

> [!CUIDADO] Vazou? Troque, não apague
> Se um segredo foi commitado, **considere-o comprometido**: gere outro e revogue o antigo **agora**. Apagar o arquivo num commit novo não resolve, pois o valor continua no histórico. Ferramentas como o *push protection* do GitHub e o `gitleaks` pegam segredos antes do push. E lembre: **tudo** que vai no bundle do Angular é público. URL de API pode; chave secreta, jamais.

### Força bruta, dependências e logs

O endpoint de login atrai robôs que testam milhares de senhas. A defesa é **limitar tentativas**. O ASP.NET Core traz um *rate limiter*; aqui, uma política que permite poucas tentativas por minuto **por IP**:

```csharp
// Limite de tentativas de login POR IP: freia força bruta.
var loginPorMinuto = builder.Configuration
    .GetValue("Seguranca:LoginPorMinuto", 5);
builder.Services.AddRateLimiter(opcoes =>
{
    opcoes.RejectionStatusCode = StatusCodes.Status429TooManyRequests;
    opcoes.AddPolicy("login", contexto =>
        RateLimitPartition.GetFixedWindowLimiter(
            contexto.Connection.RemoteIpAddress?.ToString() ?? "desconhecido",
            _ => new FixedWindowRateLimiterOptions
            {
                PermitLimit = loginPorMinuto,
                Window = TimeSpan.FromMinutes(1),
                QueueLimit = 0,
            }));
});
```

Depois, `app.UseRateLimiter()` no pipeline e `[EnableRateLimiting("login")]` na ação de login. Estourou o limite, a resposta é `429 Too Many Requests` (o padrão do ASP.NET seria `503`; por isso a configuração define o `RejectionStatusCode`). Atrás de um proxy (o nginx do Capítulo 28), todo mundo parece vir do mesmo IP até você configurar os *forwarded headers* do ASP.NET Core, confiando apenas no seu proxy. Do contrário, **um** usuário malicioso bloqueia o login de todos.

Duas rotinas completam as muralhas. **Dependências**: rode `npm audit` e `dotnet list package --vulnerable --include-transitive` com frequência, e deixe o Dependabot (ou o Renovate) abrir PRs de atualização. **Logs e erros**: registre tentativas de login, mas **nunca** senhas ou tokens; em produção, devolva `ProblemDetails` genérico (o `traceId` permite achar o detalhe no log), jamais o *stack trace*.

> [!ROSETA] Pedra de Roseta: as muralhas dos dois reinos
> | Mundo TS/Angular | Mundo C#/.NET |
> |---|---|
> | `[innerHTML]` sanitizado, `{{ }}` escapa | `HtmlEncoder`, Razor escapa por padrão |
> | `Validators` (conforto) | DataAnnotations, a validação que vale |
> | `authGuard` (esconde a tela) | `[Authorize]` (protege o dado) |
> | `environment.ts` (público) | user-secrets e variáveis de ambiente |
> | `withXsrfConfiguration` | `IAntiforgery` |
> | CSP via nginx | middleware de cabeçalhos |

## Missões práticas

> [!MISSAO] Missão 27.1 — Caça às falhas
> Cada trecho abaixo tem uma vulnerabilidade. Identifique a categoria (XSS, injeção, segredo exposto, vazamento em log) e escreva a correção:
>
> ```ts
> // (a) mostrar o comentário de um usuário
> this.html = this.sanitizer.bypassSecurityTrustHtml(comentario.texto);
> ```
>
> ```csharp
> // (b) busca de usuários
> db.Usuarios.FromSqlRaw($"SELECT * FROM Usuarios WHERE Nome LIKE '%{busca}%'");
> ```
>
> ```json
> { "Jwt": { "Key": "minha-chave-secreta-de-32-caracteres!" } }
> ```
>
> ```csharp
> // (d) no AuthController
> log.LogInformation("Login: {Email} / {Senha}", dto.Email, dto.Senha);
> ```
>
> **Quando terminar:** para cada trecho você nomeou o ataque possível e escreveu uma versão corrigida. *Gabarito no Apêndice D.*

> [!MISSAO] Missão 27.2 — O caçador de N+1
> Crie `UsuarioConcluidasDto(Id, Nome, Concluidas)` (a quantidade de tarefas **concluídas** de cada usuário) e duas formas de obtê-la: uma **ingênua** (um laço com `CountAsync`) e uma com `Select`. Use o contador de comandos do capítulo.
>
> **Quando terminar:** um teste prova que a versão ingênua faz `1 + N` comandos SQL (vermelho para o requisito "1 consulta") e outro prova que a versão com `Select` faz exatamente **1** e devolve os valores certos. *Gabarito no Apêndice D.*

> [!MISSAO] Missão 27.3 — As muralhas da Guilda (desafio do chefe)
> Endureça a API e o front da Guilda:
>
> 1. Cabeçalhos de segurança em todas as respostas da API (`X-Content-Type-Options`, `X-Frame-Options` e uma CSP restritiva).
> 2. Limite de login **por IP**, configurável em `Seguranca:LoginPorMinuto` (padrão 5), com `429` ao estourar.
> 3. A chave do JWT só em *user-secrets* ou variável de ambiente, e `.env` no `.gitignore`.
> 4. Um orçamento de bundle mais apertado no `angular.json` (por exemplo, `maximumWarning` de 400 kB para o bundle inicial).
>
> **Quando terminar:** (a) `curl -i` numa rota da API mostra os três cabeçalhos; (b) um teste de integração recebe `429` na tentativa seguinte ao limite; (c) `git grep -n "Key"` nos `appsettings*.json` não mostra segredo; (d) `ng build` passa dentro do orçamento. *Gabarito no Apêndice D.*

> [!LOOT] Loot do Capítulo 27
> - Meça, ache o gargalo, mude uma coisa, meça de novo. Otimização prematura custa clareza.
> - Angular: `OnPush` + signals reduzem trabalho; `track` por identidade estável; lazy loading e `@defer` baixam menos JavaScript; `NgOptimizedImage` cuida das imagens.
> - Backend: conte as consultas (N+1 se resolve com `Select` ou `Include`), pagine sempre, indexe o que filtra e ordena, cacheie com critério.
> - XSS: interpolação e `[innerHTML]` são seguros por padrão; `bypassSecurityTrust*` desliga a proteção e nunca é para dado de entrada.
> - CSRF só afeta autenticação por cookie; com JWT em cabeçalho o risco passa a ser o XSS roubar o token.
> - Injeção de SQL: LINQ e `FromSqlInterpolated` parametrizam; `FromSqlRaw` com texto montado, não.
> - Cabeçalhos de segurança, limite de tentativas e segredos fora do código (user-secrets, variáveis de ambiente) são camadas baratas e valiosas.
>
> **Perguntas de revisão**
> 1. Por que `this.lista.push(novo)` não atualiza um componente `OnPush`, e o que usar no lugar?
> 2. Por que o CSRF clássico não afeta a Guilda (JWT no cabeçalho), e qual risco ocupa o lugar dele?
> 3. Um segredo foi commitado por engano e removido no commit seguinte. Está resolvido? Justifique.

## Gabarito

### Missão 27.1

(a) **XSS.** Não desligue a sanitização: `[innerHTML]="comentario.texto"` (o Angular remove o perigoso) ou, melhor, interpolação `{{ comentario.texto }}` se não precisa de HTML.

(b) **Injeção de SQL.** Parametrize; o `%` vai no valor, não no texto do SQL:

```csharp
var padrao = $"%{busca}%";
db.Usuarios.FromSqlInterpolated(
    $"SELECT * FROM Usuarios WHERE Nome LIKE {padrao}");
```

Melhor ainda: `db.Usuarios.Where(u => EF.Functions.Like(u.Nome, padrao))`, sem SQL à mão.

(c) **Segredo exposto.** Tire a chave do arquivo versionado (`dotnet user-secrets set "Jwt:Key" "..."` ou a variável `Jwt__Key`), **gere outra chave** (a antiga vazou) e deixe no JSON apenas `Issuer`, `Audience` e `ExpiraEmMinutos`.

(d) **Vazamento em log.** Nunca registre a senha: `log.LogInformation("Tentativa de login de {Email}", dto.Email);`.

### Missão 27.2

```csharp
public record UsuarioConcluidasDto(int Id, string Nome, int Concluidas);

public static class ConcluidasConsultas
{
    // Versão ingênua: 1 consulta + 1 por usuário.
    public static async Task<List<UsuarioConcluidasDto>> IngenuaAsync(
        GuildaDbContext db)
    {
        var lista = new List<UsuarioConcluidasDto>();
        foreach (var u in await db.Usuarios.AsNoTracking().ToListAsync())
        {
            var n = await db.Tarefas
                .CountAsync(t => t.UsuarioId == u.Id && t.Concluida);
            lista.Add(new UsuarioConcluidasDto(u.Id, u.Nome, n));
        }
        return lista;
    }

    // Versão correta: o banco conta; uma ida só.
    public static Task<List<UsuarioConcluidasDto>> UmaConsultaAsync(
        GuildaDbContext db) =>
        db.Usuarios
            .AsNoTracking()
            .Select(u => new UsuarioConcluidasDto(
                u.Id, u.Nome, u.Tarefas.Count(t => t.Concluida)))
            .ToListAsync();
}
```

```csharp
    [Fact]
    public async Task Concluidas_Ingenua_FazUmaConsultaPorUsuario()
    {
        await ConcluidasConsultas.IngenuaAsync(_db);

        Assert.Equal(6, _comandos.Count);        // vermelho: 1 + 5
    }

    [Fact]
    public async Task Concluidas_UmaConsulta_FazSoUma()
    {
        var lista = await ConcluidasConsultas.UmaConsultaAsync(_db);

        Assert.Equal(5, lista.Count);
        Assert.All(lista, r => Assert.Equal(1, r.Concluidas));
        Assert.Single(_comandos);                // verde
    }
```

Os dois testes usam o contador de comandos do capítulo. O da versão ingênua documenta o problema (6 comandos para 5 usuários); em um projeto real você manteria só o teste da versão correta.

### Missão 27.3

O limite fica configurável (por isso o valor padrão 5) e o `UseRateLimiter` entra depois do CORS e antes da autenticação; a ação de login ganha `[EnableRateLimiting("login")]`:

```csharp
app.UseCors();
app.UseRateLimiter();      // depois do CORS, antes da autenticação
app.UseAuthentication();
app.UseAuthorization();

// AuthController.cs
[HttpPost("login")]
[EnableRateLimiting("login")]
public ActionResult<TokenDto> Login(LoginDto dto) { /* ... */ }
```

O teste de integração usa uma fábrica derivada com limite baixo. Já a fábrica principal dos testes (Capítulo 26) sobe o limite para 1000; sem isso, a dezena de logins dos outros testes estouraria o limite:

```csharp
        // Sem isto, a dezena de logins dos testes bateria no rate limit.
        builder.UseSetting("Seguranca:LoginPorMinuto", "1000");
```

```csharp
    [Fact]
    public async Task Login_AposOLimite_Retorna429()
    {
        // Esta fábrica derivada baixa o limite para 3 tentativas/minuto.
        var http = fabrica
            .WithWebHostBuilder(b =>
                b.UseSetting("Seguranca:LoginPorMinuto", "3"))
            .CreateClient();
        var errado = new LoginDto(GuildaApiFactory.Email, "senha-errada");

        for (var i = 0; i < 3; i++)
        {
            var r = await http.PostAsJsonAsync("/api/auth/login", errado);
            Assert.Equal(HttpStatusCode.Unauthorized, r.StatusCode);
        }

        var quarta = await http.PostAsJsonAsync("/api/auth/login", errado);
        Assert.Equal(HttpStatusCode.TooManyRequests, quarta.StatusCode);
    }
```

No `angular.json`, ajuste o orçamento do bundle inicial, na configuração `production`:

```json
{
  "type": "initial",
  "maximumWarning": "400kB",
  "maximumError": "1MB"
}
```

Para os segredos, a chave de teste vem de `UseSetting` na fábrica; a de desenvolvimento, do *user-secrets*; e o `.gitignore` ganha `.env`. Confira com `git grep -n "Key" -- "*.json"`: o resultado não pode conter valores de chave.
