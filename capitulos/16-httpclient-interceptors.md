---
numero: 16
titulo: HttpClient e Interceptors
subtitulo: Mensageiros e guardas dos portões
---

> [!CONTO] O mensageiro e os guardas do portão
> Entre o reino do frontend e o reino da API há uma estrada longa, com chuva e pontes caídas. Quem faz a viagem é o **mensageiro**: o `HttpClient` leva a carta (*request*) até o outro reino e volta com a resposta (*response*).
>
> Mas nenhuma carta sai da cidade sem passar pelos **guardas do portão**, os *interceptors*. Um carimba o brasão do remetente (o token de login). Outro anota cada carta que volta rasgada (os erros). Um terceiro acende a lanterna "mensageiro em viagem" (o indicador de carregamento). Você escreve cada guarda **uma vez**, e ele vigia **todas** as viagens.

## O que você vai conquistar

- Ligar o `HttpClient` à aplicação nos dois estilos (`HttpClientModule` e `provideHttpClient`).
- Escrever um `UsuarioService` tipado, com GET, POST, PUT e DELETE.
- Montar query strings com `HttpParams` e tratar erros e novas tentativas (`retry`).
- Criar interceptors de autenticação (em classe e funcional), de erro e de loading.
- Entender a ordem de execução dos interceptors, e por que ela lembra o middleware do ASP.NET.

## Ligando o mensageiro: configurar o HttpClient

O `HttpClient` é o serviço do Angular para falar com APIs HTTP (protocolo do Capítulo 1). Ele devolve **Observables** (Capítulo 15) e **precisa ser registrado** na aplicação. Sem isso, o Angular lança um `NullInjectorError` ("No provider for HttpClient") assim que um serviço o pede.

A URL base da API vem do arquivo de ambiente (Capítulo 8): o código sempre importa `environment.ts`, e em desenvolvimento o build o troca pelo `environment.development.ts`, onde mora o endereço local:

```ts
// src/environments/environment.development.ts
export const environment = {
  production: false,
  apiUrl: 'https://localhost:5001/api',  // a porta do seu projeto pode variar
};
```

### Estilo clássico (o que tutoriais e projetos legados usam)

No mundo dos `NgModule`, você importa o `HttpClientModule` no módulo raiz:

```ts
// src/app/app.module.ts
import { NgModule } from '@angular/core';
import { BrowserModule } from '@angular/platform-browser';
import { HttpClientModule } from '@angular/common/http';
import { AppComponent } from './app.component';

@NgModule({
  declarations: [AppComponent],
  imports: [BrowserModule, HttpClientModule],
  bootstrap: [AppComponent],
})
export class AppModule {}
```

Nas versões atuais, o `HttpClientModule` está marcado como *deprecated* (obsoleto): ainda funciona, mas a recomendação é migrar para o `provideHttpClient()`.

### Estilo moderno (o que o Angular recomenda hoje)

Em aplicações standalone, o registro é uma função *provider* em `app.config.ts`:

```ts
// src/app/app.config.ts
import { ApplicationConfig } from '@angular/core';
import { provideHttpClient } from '@angular/common/http';
import { provideRouter } from '@angular/router';
import { routes } from './app.routes';

export const appConfig: ApplicationConfig = {
  providers: [provideRouter(routes), provideHttpClient()],
};
```

As **opções entram como argumentos** do `provideHttpClient(...)`; é por ali que você ligará os interceptors.

## UsuarioService: o mensageiro tipado

No Capítulo 12, o `UsuarioService` guardava os usuários em memória. Agora ele passa a falar com a API, e o componente continua sem montar URLs nem saber de verbos HTTP. Primeiro, os **modelos** do que viaja na estrada: o `usuario.model.ts` ganha os demais tipos do contrato, que espelham os DTOs do backend C# (`UsuarioDto` e cia.), com JSON em camelCase:

```ts
// src/app/features/usuarios/usuario.model.ts
export interface Usuario {
  id: number;      // gerado pelo banco de dados
  nome: string;
  email: string;   // único na Guilda
  ativo: boolean;
}

export type CriarUsuario = Omit<Usuario, 'id' | 'ativo'>;
export type AtualizarUsuario = Omit<Usuario, 'id'>;

export interface PagedResult<T> {
  itens: T[];
  total: number;
  pagina: number;
  tamanho: number;
}
```

Cada método do serviço corresponde a uma rota da API do livro:

| Método do serviço | Verbo e rota | Resposta |
|---|---|---|
| `listar(pagina, tamanho, busca)` | `GET /usuarios?pagina=1&tamanho=10&busca=ana` | `200` com `PagedResult<Usuario>` |
| `obter(id)` | `GET /usuarios/{id}` | `200` com `Usuario` / `404` |
| `criar(dados)` | `POST /usuarios` | `201` com o usuário criado |
| `atualizar(id, dados)` | `PUT /usuarios/{id}` | `204` sem corpo |
| `excluir(id)` | `DELETE /usuarios/{id}` | `204` sem corpo |

### Estilo clássico (o que tutoriais e projetos legados usam)

A injeção é **por construtor**: o Angular lê o tipo do parâmetro e entrega o `HttpClient`. Só o topo da classe muda; os métodos são exatamente os do estilo moderno, logo abaixo.

```ts
// src/app/features/usuarios/usuario.service.ts
import { HttpClient, HttpParams } from '@angular/common/http';
import { Injectable } from '@angular/core';
import { Observable } from 'rxjs';
import { environment } from '../../../environments/environment';
import { PagedResult, Usuario } from './usuario.model';

@Injectable({ providedIn: 'root' })
export class UsuarioService {
  private readonly url = `${environment.apiUrl}/usuarios`;

  // Clássico: o parâmetro do constructor vira o campo `http`
  constructor(private http: HttpClient) {}

  listar(
    pagina = 1,
    tamanho = 10,
    busca = ''
  ): Observable<PagedResult<Usuario>> {
    let params = new HttpParams()
      .set('pagina', pagina)
      .set('tamanho', tamanho);
    if (busca.trim()) {
      params = params.set('busca', busca.trim());
    }
    return this.http.get<PagedResult<Usuario>>(this.url, { params });
  }

  // ... buscar, obter, criar, atualizar e excluir: iguais aos abaixo
}
```

### Estilo moderno (o que o Angular recomenda hoje)

Com `inject()`, a dependência vira um campo da classe, sem construtor:

```ts
// src/app/features/usuarios/usuario.service.ts
import { HttpClient, HttpParams } from '@angular/common/http';
import { Injectable, inject } from '@angular/core';
import { Observable, map } from 'rxjs';
import { environment } from '../../../environments/environment';
import {
  AtualizarUsuario, CriarUsuario, PagedResult, Usuario,
} from './usuario.model';

@Injectable({ providedIn: 'root' })
export class UsuarioService {
  private readonly http = inject(HttpClient);
  private readonly url = `${environment.apiUrl}/usuarios`;

  listar(
    pagina = 1,
    tamanho = 10,
    busca = ''
  ): Observable<PagedResult<Usuario>> {
    let params = new HttpParams()
      .set('pagina', pagina)
      .set('tamanho', tamanho);
    if (busca.trim()) {
      params = params.set('busca', busca.trim());
    }
    return this.http.get<PagedResult<Usuario>>(this.url, { params });
  }

  // Usado pela busca com debounce do Capítulo 15
  buscar(termo: string): Observable<Usuario[]> {
    return this.listar(1, 10, termo).pipe(map(r => r.itens));
  }

  obter(id: number): Observable<Usuario> {
    return this.http.get<Usuario>(`${this.url}/${id}`);
  }

  criar(dados: CriarUsuario): Observable<Usuario> {
    return this.http.post<Usuario>(this.url, dados);
  }

  // PUT e DELETE respondem 204 (sem corpo): por isso Observable<void>
  atualizar(id: number, dados: AtualizarUsuario): Observable<void> {
    return this.http.put<void>(`${this.url}/${id}`, dados);
  }

  excluir(id: number): Observable<void> {
    return this.http.delete<void>(`${this.url}/${id}`);
  }
}
```

Repare: o serviço **devolve o Observable** e não assina. Quem abre a torneira é o componente (ou o `async` pipe, ou o `toSignal`). E lembre-se do Capítulo 15: o Observable do `HttpClient` é **frio**. Sem `subscribe` (ou `async`), **nenhuma requisição sai**, o primeiro suspeito quando "a chamada não aparece na aba Network".

> [!CUIDADO] O `<Usuario>` é uma promessa, não uma verificação
> O genérico em `http.get<Usuario>()` só diz ao compilador **o que você espera**. Em tempo de execução, o TypeScript não valida nada: se o backend mandar `Nome` em vez de `nome`, o erro só aparece mais tarde, como `undefined` na tela. O contrato entre front e back é assunto do Capítulo 22.

## Parâmetros, cabeçalhos e a resposta completa

### HttpParams: a query string sem sofrimento

Montar `?pagina=1&busca=ana` na mão com concatenação de strings é pedir para esquecer um `&` ou um caractere especial. `HttpParams` monta e **codifica** os valores para você (um termo como `joão & maria` vira `jo%C3%A3o%20%26%20maria` sozinho).

> [!CUIDADO] HttpParams e HttpHeaders são imutáveis
> `params.set('busca', 'ana')` **não altera** `params`: devolve um **novo** objeto. Se você não guardar o retorno, o parâmetro simplesmente não existe.
>
> ```ts
> let params = new HttpParams();
> params.set('busca', 'ana');            // ERRADO: resultado jogado fora
> params = params.set('busca', 'ana');   // CERTO: reatribui
> ```
>
> A mesma regra vale para `HttpHeaders`. Para casos simples, dá para passar um objeto direto: `{ params: { pagina: 1, tamanho: 10 } }`.

### As opções da requisição

Todo método do `HttpClient` aceita um objeto de opções como último argumento. As que você mais usa:

| Opção | Para quê |
|---|---|
| `params` | query string (`HttpParams` ou objeto simples) |
| `headers` | cabeçalhos extras |
| `observe: 'response'` | receber a resposta **completa** (status, headers e corpo), não só o corpo |
| `responseType: 'text'` | quando a resposta não é JSON (`'blob'` para arquivos, Capítulo 24) |

Com `observe: 'response'` você lê, por exemplo, o status e o cabeçalho `Location` que o `POST` devolve no `201`:

```ts
criarComResposta(dados: CriarUsuario): Observable<HttpResponse<Usuario>> {
  return this.http.post<Usuario>(this.url, dados, { observe: 'response' });
}

// No consumidor:
//   resposta.status                  -> 201
//   resposta.headers.get('Location') -> URL do novo recurso
//   resposta.body                    -> Usuario | null
```

Um detalhe: entre origens diferentes (Angular em `localhost:4200`, API em `localhost:5001`), o navegador só deixa o JavaScript ler certos cabeçalhos, como o `Location`, se o servidor os **expuser** explicitamente. Isso é CORS (Capítulo 23).

## Quando a carta volta rasgada: erros e retry

Quando a requisição falha, o Observable emite um **erro** do tipo `HttpErrorResponse`, com o `status` HTTP e, em `error`, o corpo devolvido pelo servidor (num `400`, o `ProblemDetails` do Capítulo 24).

| `status` | Significado | Reação típica |
|---|---|---|
| `0` | a carta nem chegou: rede caiu, servidor fora do ar, CORS | "Sem conexão"; vale tentar de novo |
| `400` | requisição inválida (dados rejeitados) | mostrar os erros de validação |
| `401` | sem login, ou token expirado | mandar para o login (Capítulo 23) |
| `403` | logado, mas sem permissão | mensagem de acesso negado |
| `404` | recurso não existe | "não encontrado" |
| `5xx` | falha no servidor | mensagem genérica; vale tentar de novo |

Um tradutor de erros evita `if`s espalhados:

```ts
// src/app/core/http-erro.ts
import { HttpErrorResponse } from '@angular/common/http';

export function mensagemDeErro(erro: HttpErrorResponse): string {
  if (erro.status === 0) return 'Sem conexão com o servidor.';
  if (erro.status === 401) return 'Sua sessão expirou. Entre novamente.';
  if (erro.status === 403) return 'Você não tem permissão para isso.';
  if (erro.status === 404) return 'Não encontramos o que você procurou.';
  if (erro.status >= 500) return 'O servidor tropeçou. Tente de novo.';
  return 'Não foi possível concluir a operação.';
}
```

Há duas formas de reagir a um erro, e a escolha depende de quem deve decidir:

```ts
// Trechos de um componente (imports: HttpErrorResponse, map, catchError, of)

// 1) O componente decide: subscribe com callback de erro
this.usuarioService.obter(7).subscribe({
  next: u => (this.usuario = u),
  error: (erro: HttpErrorResponse) =>
    (this.mensagem = mensagemDeErro(erro)),
});

// 2) Valor de reserva: catchError devolve um novo Observable
usuarios$ = this.usuarioService.listar().pipe(
  map(r => r.itens),
  catchError(() => of<Usuario[]>([]))
);
```

### retry: tentar de novo, com juízo

Redes falham por motivos passageiros (Wi-Fi do café, servidor reiniciando). O `retry` reassina o Observable quando ele falha, e como o `HttpClient` é frio, isso **refaz a requisição**. A forma com configuração permite esperar entre as tentativas (*backoff*):

```ts
import { HttpErrorResponse } from '@angular/common/http';
import { retry, throwError, timer } from 'rxjs';

// Método a mais no UsuarioService
listarComRetry() {
  return this.listar().pipe(
    retry({
      count: 2,                      // até 2 novas tentativas
      delay: (erro: HttpErrorResponse, tentativa: number) =>
        erro.status === 0 || erro.status >= 500
          ? timer(tentativa * 1000)  // espera 1 s, depois 2 s
          : throwError(() => erro),  // 4xx: repetir não adianta
    })
  );
}
```

> [!CUIDADO] Retry em POST pode criar duplicatas
> Só repita requisições **idempotentes**: GET, PUT e DELETE, que dão o mesmo resultado se executadas duas vezes. Um `POST /usuarios` repetido depois de um timeout pode criar **dois** usuários, porque o servidor talvez tenha processado o primeiro. E nunca repita erros `4xx`: o servidor entendeu o pedido e o recusou; insistir só gasta rede.

## Interceptors: os guardas do portão

Imagine que **toda** requisição precise do cabeçalho `Authorization`. Copiá-lo em cada método do serviço é repetição e esquecimento garantidos. Um **interceptor** fica **no caminho** de todas as requisições (e respostas) do `HttpClient`, e pode inspecioná-las, alterá-las, medi-las ou barrá-las: é o padrão de **middleware**.

Duas regras valem para qualquer interceptor:

1. A requisição é **imutável**: para alterá-la, chame `req.clone({ ... })`, que devolve uma cópia com a mudança.
2. Ele sempre decide se **repassa** a requisição adiante (`next`). Se não repassar, ela nunca sai.

O interceptor de autenticação precisa de um token. O login de verdade (`POST /auth/login`) nasce no Capítulo 23; por ora, um `AuthService` mínimo basta, e o interceptor só **lê** o token dele:

```ts
// src/app/core/auth/auth.service.ts
import { Injectable } from '@angular/core';

// Versão mínima: o token vive só na memória (o Capítulo 23 a evolui)
@Injectable({ providedIn: 'root' })
export class AuthService {
  private tokenAtual: string | null = null;

  get token(): string | null {
    return this.tokenAtual;
  }

  guardarToken(token: string): void {
    this.tokenAtual = token;
  }

  sair(): void {
    this.tokenAtual = null;
  }
}
```

> [!CUIDADO] Onde o token mora? Esta pergunta vale um capítulo inteiro
> Muitos guias guardam o JWT no `localStorage` e o leem direto no interceptor. Funciona, mas **qualquer script** que rode na página (uma biblioteca comprometida, um ataque XSS) consegue ler o `localStorage` e roubar o token. Por isso o interceptor deste capítulo **não sabe** onde o token mora: só pergunta ao `AuthService`. Quando o Capítulo 23 comparar `localStorage`, cookies `HttpOnly` e memória, você troca o armazenamento em **um** lugar, sem mexer nos interceptors.

### Estilo clássico (o que tutoriais e projetos legados usam)

O interceptor é uma **classe** que implementa `HttpInterceptor`, com o método `intercept`:

```ts
// src/app/core/interceptors/auth.interceptor.ts
import {
  HttpEvent, HttpHandler, HttpInterceptor, HttpRequest,
} from '@angular/common/http';
import { Injectable } from '@angular/core';
import { Observable } from 'rxjs';
import { environment } from '../../../environments/environment';
import { AuthService } from '../auth/auth.service';

@Injectable()
export class AuthInterceptor implements HttpInterceptor {
  constructor(private auth: AuthService) {}

  intercept(
    req: HttpRequest<unknown>,
    next: HttpHandler
  ): Observable<HttpEvent<unknown>> {
    const token = this.auth.token;

    // Só carimba cartas para o NOSSO reino: nunca vaze o token a terceiros
    if (!token || !req.url.startsWith(environment.apiUrl)) {
      return next.handle(req);
    }

    // clone(): a requisição original é imutável
    const cabecalho = `Bearer ${token}`;
    const comToken = req.clone({
      setHeaders: { Authorization: cabecalho },
    });
    return next.handle(comToken);
  }
}
```

O registro usa o token de DI `HTTP_INTERCEPTORS`, com `multi: true` (adicionar à fila em vez de substituir):

```ts
// src/app/app.module.ts (trecho)
import { HTTP_INTERCEPTORS, HttpClientModule } from '@angular/common/http';
import { AuthInterceptor } from './core/interceptors/auth.interceptor';

@NgModule({
  // declarations e bootstrap como antes
  imports: [BrowserModule, HttpClientModule],
  providers: [
    { provide: HTTP_INTERCEPTORS, useClass: AuthInterceptor, multi: true },
  ],
})
export class AppModule {}
```

Se você já migrou para `provideHttpClient()`, mas ainda tem interceptors em classe, a ponte é `withInterceptorsFromDi()`:

```ts
// src/app/app.config.ts (trecho)
providers: [
  provideHttpClient(withInterceptorsFromDi()),
  { provide: HTTP_INTERCEPTORS, useClass: AuthInterceptor, multi: true },
],
```

> [!CUIDADO] Sem `withInterceptorsFromDi()`, o guarda dorme
> Com `provideHttpClient()` puro, os interceptors registrados em `HTTP_INTERCEPTORS` são **ignorados em silêncio**: nenhum erro, nenhum cabeçalho. Se o token "sumiu" depois de uma migração, comece por aqui.

### Estilo moderno (o que o Angular recomenda hoje)

O interceptor é uma **função** do tipo `HttpInterceptorFn`. As dependências vêm de `inject()`, que funciona dentro dela:

```ts
// src/app/core/interceptors/auth.interceptor.ts
import { HttpInterceptorFn } from '@angular/common/http';
import { inject } from '@angular/core';
import { environment } from '../../../environments/environment';
import { AuthService } from '../auth/auth.service';

export const authInterceptor: HttpInterceptorFn = (req, next) => {
  const token = inject(AuthService).token;

  if (!token || !req.url.startsWith(environment.apiUrl)) {
    return next(req);
  }
  return next(
    req.clone({ setHeaders: { Authorization: `Bearer ${token}` } })
  );
};
```

Menos cerimônia: sem classe, sem `multi`, sem `@Injectable`. O registro é um argumento do `provideHttpClient`:

```ts
// src/app/app.config.ts (trecho)
provideHttpClient(withInterceptors([authInterceptor])),
```

> [!DICA] Filtre pelo host: o token é só para a sua API
> Interceptors enxergam **todas** as chamadas do `HttpClient`, inclusive as para serviços de terceiros (CEP, clima, analytics). Sem o `startsWith(environment.apiUrl)`, você entregaria o token de login a qualquer servidor que o seu código consultar.

### O interceptor de erro

O segundo guarda fica de olho nas respostas. Ele trata o que é **comum a todas as telas**: sessão expirada (`401`) e falhas de infraestrutura. E sempre **repassa o erro**, porque quem fez a chamada ainda precisa saber que falhou:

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
      if (erro.status === 401) {
        // Sessão inválida: limpa e vai ao login (fluxo completo: Cap. 23)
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

Num app real, o `console.error` viraria um aviso na tela (Capítulo 24). Cuidado: a própria chamada de login responde `401` quando a senha está errada, e você não quer "expulsar" o usuário da tela em que ele já está. Ignore essa rota no interceptor (`req.url.endsWith('/auth/login')`).

### O interceptor de loading

O terceiro guarda acende a lanterna enquanto há requisições em viagem. O truque é **contar** as requisições pendentes, e não usar um simples `true/false`: com duas chamadas em paralelo, a primeira que terminar apagaria a luz com a outra ainda correndo.

```ts
// src/app/core/loading/loading.service.ts
import { Injectable, computed, signal } from '@angular/core';

@Injectable({ providedIn: 'root' })
export class LoadingService {
  private readonly pendentes = signal(0);
  readonly carregando = computed(() => this.pendentes() > 0);

  iniciar(): void {
    this.pendentes.update(n => n + 1);
  }

  finalizar(): void {
    this.pendentes.update(n => Math.max(0, n - 1));
  }
}
```

```ts
// src/app/core/interceptors/loading.interceptor.ts
import { HttpInterceptorFn } from '@angular/common/http';
import { inject } from '@angular/core';
import { finalize } from 'rxjs';
import { LoadingService } from '../loading/loading.service';

export const loadingInterceptor: HttpInterceptorFn = (req, next) => {
  const loading = inject(LoadingService);
  loading.iniciar();
  // finalize roda em sucesso, em erro E em cancelamento (unsubscribe)
  return next(req).pipe(finalize(() => loading.finalizar()));
};
```

O `finalize` é a peça-chave: o contador desce **mesmo** quando a requisição falha ou é cancelada por um `switchMap`. Sem ele, o spinner giraria para sempre depois do primeiro erro. O componente raiz só lê o signal:

```ts
// src/app/app.component.ts
import { Component, inject } from '@angular/core';
import { RouterOutlet } from '@angular/router';
import { LoadingService } from './core/loading/loading.service';

@Component({
  selector: 'app-root',
  imports: [RouterOutlet],
  template: `
    @if (loading.carregando()) {
      <div class="barra-carregando" role="status">Carregando...</div>
    }
    <router-outlet />
  `,
})
export class AppComponent {
  protected readonly loading = inject(LoadingService);
}
```

O erro e o loading seguem o mesmo molde do interceptor de autenticação, por isso aparecem só na forma funcional. Em classe, use a assinatura `intercept(req, next)` do estilo clássico; o `LoadingService` clássico usaria um `BehaviorSubject<number>` no lugar do signal (Capítulo 17).

> [!DICA] Nem toda chamada merece spinner
> Uma checagem em segundo plano (*polling*) que acende o spinner a cada 5 segundos irrita o usuário. O Angular oferece `HttpContext` e `HttpContextToken` para **marcar** requisições individuais; o interceptor consulta a marca (`req.context.get(...)`) e decide se conta ou não.

### A ordem dos guardas

Os três interceptors são registrados juntos, e **a ordem da lista importa**:

```ts
// src/app/app.config.ts
import { ApplicationConfig } from '@angular/core';
import { provideHttpClient, withInterceptors } from '@angular/common/http';
import { provideRouter } from '@angular/router';
import { routes } from './app.routes';
import { authInterceptor } from './core/interceptors/auth.interceptor';
import { erroInterceptor } from './core/interceptors/erro.interceptor';
import { loadingInterceptor } from './core/interceptors/loading.interceptor';

export const appConfig: ApplicationConfig = {
  providers: [
    provideRouter(routes),
    provideHttpClient(
      withInterceptors([loadingInterceptor, authInterceptor, erroInterceptor])
    ),
  ],
};
```

O pedido atravessa a lista **na ordem em que ela foi escrita**; a resposta volta pelo **caminho inverso**:

```text
pedido   ->  [loading] -> [auth] -> [erro] ->  servidor
resposta <-  [loading] <- [auth] <- [erro] <-  servidor
```

Consequências: o `loading` é o primeiro a ver o pedido e o último a ver a resposta (o spinner cobre a viagem inteira); o `erro`, mais perto da rede, vê o `HttpErrorResponse` antes de todos; o `auth` precisa vir **antes** de qualquer guarda que dependa do cabeçalho.

> [!ROSETA] Pedra de Roseta: interceptor é middleware
> O mesmo desenho aparece nos dois lados da estrada:
>
> | Mundo Angular | Mundo C#/.NET |
> |---|---|
> | `HttpInterceptorFn` / `HttpInterceptor` | middleware do ASP.NET Core |
> | `next(req)` | `await next(context)` |
> | `req.clone({ ... })` (imutável) | `HttpContext` é mutável, você altera `context.Request` |
> | ordem em `withInterceptors([...])` | ordem das chamadas `app.Use...` no `Program.cs` |
> | interceptor do **cliente** (sai do navegador) | `DelegatingHandler` do `HttpClient` do C# |
>
> O interceptor Angular atua do lado **cliente**: carimba a requisição que sai. O middleware do ASP.NET atua do lado **servidor**: recebe a requisição que chega. Eles se encontram no meio da estrada: o cabeçalho `Authorization` que o seu `authInterceptor` coloca é lido pelo middleware de autenticação do ASP.NET (Capítulo 23).
>
> ```csharp
> // Program.cs (Guilda.Api): um middleware em linha, mesma ideia
> using System.Diagnostics;
>
> app.Use(async (context, next) =>
> {
>     var inicio = Stopwatch.GetTimestamp();
>     await next(context);               // chama o próximo da fila
>     var ms = Stopwatch.GetElapsedTime(inicio).TotalMilliseconds;
>     Console.WriteLine(
>         $"{context.Request.Path} -> {context.Response.StatusCode} " +
>         $"({ms:F0} ms)");
> });
> ```
>
> O pipeline de middleware da API de verdade nasce no Capítulo 19.

## Missões práticas

> [!MISSAO] Missão 16.1 — O primeiro mensageiro
> A API Guilda ainda não existe, então use a API pública de testes JSONPlaceholder (`https://jsonplaceholder.typicode.com`):
>
> 1. Registre o `HttpClient` com `provideHttpClient()` e defina `apiUrl: 'https://jsonplaceholder.typicode.com'` nos arquivos de ambiente.
> 2. Crie a interface `Album` (`userId`, `id`, `title`) e o `AlbumService` com `listar(userId?: number)`, que chama `GET /albums` e, se `userId` vier, acrescenta `?userId=...` com `HttpParams`.
> 3. Num componente, mostre os títulos com `toSignal` e `@for`.
>
> **Quando terminar:** (1) o método tem tipo de retorno `Observable<Album[]>`, sem `any`; (2) na aba Network, `listar(1)` chama `/albums?userId=1`; (3) `listar()` chama `/albums` sem query; (4) nenhum `subscribe` manual no componente. *Gabarito no Apêndice D.*

> [!MISSAO] Missão 16.2 — Os guardas do portão
> Sobre a Missão 16.1, escreva interceptors **funcionais**:
>
> - `authInterceptor`: lê o token de um `AuthService` (comece com `'token-de-teste'`) e envia `Authorization: Bearer ...` **somente** para URLs que começam com `environment.apiUrl`.
> - `erroInterceptor`: registra no console o status de qualquer falha e **repassa** o erro.
> - Registre os dois com `withInterceptors([...])`.
>
> Teste com uma chamada ao `AlbumService` e outra a um host diferente (por exemplo, `GET https://api.github.com/zen` com `responseType: 'text'`). Para forçar um erro, peça `/albums/9999`, que responde `404`.
>
> **Quando terminar:** (1) nos *Request Headers* da aba Network, `Authorization` aparece na chamada para a JSONPlaceholder e **não** aparece na do GitHub; (2) o `404` aparece no console e o `error` do `subscribe` do componente **também** dispara. Uma requisição `OPTIONS` antes da principal é o *preflight* de CORS (Capítulo 23): é normal. *Gabarito no Apêndice D.*

> [!MISSAO] Missão 16.3 — O chefão: lanterna, paciência e dois estilos
> Complete a aventura:
>
> 1. Crie o `LoadingService` (com contador) e o `loadingInterceptor` com `finalize`; mostre "Carregando..." no `AppComponent`.
> 2. No `AlbumService`, adicione `listarComRetry()`: 2 tentativas, espera crescente, **só** para falhas com `status` `0` ou `5xx`.
> 3. Escreva uma **versão em classe** do `authInterceptor` e registre-a com `HTTP_INTERCEPTORS` e `withInterceptorsFromDi()`, no lugar da funcional.
>
> **Quando terminar:** (1) com duas chamadas disparadas ao mesmo tempo, o "Carregando..." só some quando **as duas** terminam; (2) no DevTools, marque *Offline* na aba Network e chame `listarComRetry()`: você vê 3 tentativas (a original e 2 retries) antes do erro final, e o spinner apaga; (3) a versão em classe envia o mesmo cabeçalho que a funcional; (4) um `404` **não** é repetido. *Gabarito no Apêndice D.*

> [!LOOT] Loot do Capítulo 16
> - O `HttpClient` devolve Observables **frios** e precisa ser registrado: `HttpClientModule` (clássico) ou `provideHttpClient()` (moderno).
> - Serviços devolvem o Observable e tipam a resposta: `http.get<Usuario>()`. O genérico é promessa ao compilador, não validação em tempo de execução.
> - `HttpParams` e `HttpHeaders` são **imutáveis**: reatribua o resultado de `set`.
> - Erros chegam como `HttpErrorResponse`; `status` `0` quer dizer que a requisição nem chegou ao servidor.
> - `retry` só para operações idempotentes e falhas transitórias (`0` e `5xx`), com espera crescente. Nunca em POST nem em `4xx`.
> - Interceptor é o middleware do cliente: clona a requisição, repassa adiante e pode tratar a resposta. Clássico: classe + `HTTP_INTERCEPTORS` (+ `withInterceptorsFromDi()`); moderno: `HttpInterceptorFn` + `withInterceptors`.
> - O token só vai para a **sua** API, e o interceptor não deve saber onde ele é guardado (Capítulo 23).
> - A ordem dos interceptors vale na ida e se inverte na volta; `finalize` limpa o loading em qualquer desfecho.
>
> **Perguntas de revisão**
> 1. Por que `params.set('busca', 'ana')` sem reatribuir não adiciona o parâmetro?
> 2. O que acontece com os interceptors em classe se você usar `provideHttpClient()` sem `withInterceptorsFromDi()`?
> 3. Por que o interceptor de loading usa um contador e `finalize`, em vez de um `boolean` ligado e desligado em `next`?

## Gabarito

### Missão 16.1

```ts
// src/environments/environment.ts
export const environment = {
  production: false,
  apiUrl: 'https://jsonplaceholder.typicode.com',
};
```

```ts
// src/app/albuns/album.service.ts
import { HttpClient, HttpParams } from '@angular/common/http';
import { Injectable, inject } from '@angular/core';
import { Observable } from 'rxjs';
import { environment } from '../../environments/environment';

export interface Album {
  userId: number;
  id: number;
  title: string;
}

// Serviço fino: só traduz o método em chamada HTTP e devolve o Observable.
@Injectable({ providedIn: 'root' })
export class AlbumService {
  private readonly http = inject(HttpClient);
  private readonly url = `${environment.apiUrl}/albums`;

  listar(userId?: number): Observable<Album[]> {
    let params = new HttpParams();
    if (userId !== undefined) {
      params = params.set('userId', userId);   // reatribui: imutável
    }
    return this.http.get<Album[]>(this.url, { params });
  }
}
```

```ts
// src/app/albuns/album-lista.component.ts
import { Component, inject } from '@angular/core';
import { toSignal } from '@angular/core/rxjs-interop';
import { AlbumService } from './album.service';

@Component({
  selector: 'app-album-lista',
  template: `
    <ul>
      @for (a of albuns(); track a.id) {
        <li>{{ a.title }}</li>
      }
    </ul>
  `,
})
export class AlbumListaComponent {
  private servico = inject(AlbumService);
  albuns = toSignal(this.servico.listar(1), { initialValue: [] });
}
```

O `HttpParams` é reatribuído a cada `set`; sem `userId`, nenhuma query é enviada. O `toSignal` assina e cancela sozinho.

### Missão 16.2

```ts
// src/app/core/auth/auth.service.ts
import { Injectable } from '@angular/core';

// Atalho só desta missão: um token fixo, sem login de verdade
@Injectable({ providedIn: 'root' })
export class AuthService {
  token: string | null = 'token-de-teste';
}
```

```ts
// src/app/core/interceptors/auth.interceptor.ts
import { HttpInterceptorFn } from '@angular/common/http';
import { inject } from '@angular/core';
import { environment } from '../../../environments/environment';
import { AuthService } from '../auth/auth.service';

export const authInterceptor: HttpInterceptorFn = (req, next) => {
  const token = inject(AuthService).token;
  if (!token || !req.url.startsWith(environment.apiUrl)) {
    return next(req);
  }
  return next(
    req.clone({ setHeaders: { Authorization: `Bearer ${token}` } })
  );
};
```

```ts
// src/app/core/interceptors/erro.interceptor.ts
import { HttpErrorResponse, HttpInterceptorFn } from '@angular/common/http';
import { catchError, throwError } from 'rxjs';

export const erroInterceptor: HttpInterceptorFn = (req, next) =>
  next(req).pipe(
    catchError((erro: HttpErrorResponse) => {
      console.error(`Falha ${erro.status} em ${req.url}`);
      return throwError(() => erro);   // repassa: o componente também sabe
    })
  );
```

```ts
// src/app/app.config.ts (trecho)
provideHttpClient(withInterceptors([authInterceptor, erroInterceptor])),
```

O `startsWith(environment.apiUrl)` impede que o token vá para o GitHub. Como o `erroInterceptor` usa `throwError`, o callback `error` do `subscribe` ainda dispara.

### Missão 16.3

```ts
// src/app/core/loading/loading.service.ts
import { Injectable, computed, signal } from '@angular/core';

@Injectable({ providedIn: 'root' })
export class LoadingService {
  private readonly pendentes = signal(0);
  readonly carregando = computed(() => this.pendentes() > 0);

  iniciar(): void {
    this.pendentes.update(n => n + 1);
  }

  finalizar(): void {
    this.pendentes.update(n => Math.max(0, n - 1));
  }
}
```

```ts
// src/app/core/interceptors/loading.interceptor.ts
import { HttpInterceptorFn } from '@angular/common/http';
import { inject } from '@angular/core';
import { finalize } from 'rxjs';
import { LoadingService } from '../loading/loading.service';

export const loadingInterceptor: HttpInterceptorFn = (req, next) => {
  const loading = inject(LoadingService);
  loading.iniciar();
  return next(req).pipe(finalize(() => loading.finalizar()));
};
```

```ts
// src/app/albuns/album.service.ts (método adicional)
listarComRetry(): Observable<Album[]> {
  return this.listar().pipe(
    retry({
      count: 2,
      delay: (erro: HttpErrorResponse, tentativa: number) =>
        erro.status === 0 || erro.status >= 500
          ? timer(tentativa * 1000)
          : throwError(() => erro),     // 404 e demais 4xx: não repete
    })
  );
}
// imports: HttpErrorResponse; Observable, retry, throwError, timer
```

```ts
// src/app/core/interceptors/auth-classe.interceptor.ts
import {
  HttpEvent, HttpHandler, HttpInterceptor, HttpRequest,
} from '@angular/common/http';
import { Injectable } from '@angular/core';
import { Observable } from 'rxjs';
import { environment } from '../../../environments/environment';
import { AuthService } from '../auth/auth.service';

@Injectable()
export class AuthClasseInterceptor implements HttpInterceptor {
  constructor(private auth: AuthService) {}

  intercept(
    req: HttpRequest<unknown>,
    next: HttpHandler
  ): Observable<HttpEvent<unknown>> {
    const token = this.auth.token;
    if (!token || !req.url.startsWith(environment.apiUrl)) {
      return next.handle(req);
    }
    return next.handle(
      req.clone({ setHeaders: { Authorization: `Bearer ${token}` } })
    );
  }
}
```

```ts
// src/app/app.config.ts (trecho, versão com interceptor em classe)
providers: [
  provideRouter(routes),
  provideHttpClient(
    withInterceptors([loadingInterceptor, erroInterceptor]),
    withInterceptorsFromDi()
  ),
  {
    provide: HTTP_INTERCEPTORS,
    useClass: AuthClasseInterceptor,
    multi: true,
  },
],
```

O contador junto com o `finalize` mantém o spinner correto com chamadas paralelas, erros e cancelamentos. O `retry` só reexecuta quando o `delay` devolve um Observable; ao devolver `throwError`, o erro segue adiante sem nova tentativa. A versão em classe só aparece na cadeia graças ao `withInterceptorsFromDi()`.
