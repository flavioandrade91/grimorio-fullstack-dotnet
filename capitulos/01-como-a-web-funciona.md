---
numero: 1
titulo: Como a Web funciona
subtitulo: O mapa do reino e as estradas entre as cidades
---

> [!CONTO] O viajante e os portões
> Antes de construir cidades, todo aprendiz precisa conhecer o reino. Quem mora onde? Como se descobre o endereço de uma cidade? Em que idioma conversam os guardas dos portões? E por que algumas estradas são vigiadas e outras não?
>
> Neste capítulo você desenha o mapa. Nada de código bonito ainda: o objetivo é entender o que acontece entre o instante em que você aperta `Enter` e o instante em que a página aparece. Quem domina esse caminho depura em minutos o que outros levam horas para entender.

## O que você vai conquistar

- Explicar o modelo cliente/servidor e dizer onde cada tecnologia do livro mora.
- Dissecar uma URL e narrar, passo a passo, o que acontece ao abri-la.
- Ler e escrever pedidos e respostas HTTP: métodos, headers e status codes.
- Reconhecer JSON, desenhar uma API REST simples e distinguir SPA de página servida.
- Usar a aba **Network** das DevTools como raio-X de qualquer site.

## Cliente e servidor

Pense numa taverna. Você (o **cliente**) senta, faz um pedido ao atendente (o **servidor**) e recebe o prato. Você nunca entra na cozinha: só vê o que chega à mesa. E o atendente atende a taverna inteira, não só você.

Tecnicamente, **cliente** é o programa que *inicia* a conversa (navegador, aplicativo de celular, `curl` ou o seu app Angular). **Servidor** é o programa que fica *escutando* em um endereço e uma porta, esperando pedidos para responder. "Servidor" é um processo, não necessariamente uma máquina enorme: o seu notebook pode ser cliente e servidor ao mesmo tempo (é o que acontece em `localhost`).

```text
  +-----------+     1. pedido (request)      +-----------+
  | Navegador | ---------------------------> |  Servidor |
  | (cliente) | <--------------------------- | (Web/API) |
  +-----------+     2. resposta (response)   +-----------+
```

Isso divide o mundo do desenvolvimento em dois lados:

- **Frontend**: o código que roda no **navegador do usuário** (HTML, CSS, JavaScript/TypeScript, Angular). O usuário pode ler, alterar e depurar tudo.
- **Backend**: o código que roda no **servidor** (C#/.NET, banco de dados). O usuário só enxerga o que o servidor decide devolver.

Esta divisão tem uma consequência de segurança que você já viu no Capítulo 2: **nunca confie no cliente**. Tudo o que vem do navegador pode ter sido forjado.

O projeto deste livro tem exatamente esse desenho: o Angular (`guilda-web`) roda no navegador, a API em ASP.NET Core (`Guilda.Api`) roda no servidor, e os dois conversam por HTTP, trocando JSON.

```text
 Navegador (guilda-web)                  Servidor (Guilda.Api)
 +--------------------+  GET /api/usuarios   +----------------------+
 | HTML + CSS + TS    | -------------------> | Controllers (C#)     |
 | (Angular)          | <------------------- |   |                  |
 +--------------------+   JSON (200 OK)      |   v                  |
                                             | Banco de dados       |
                                             +----------------------+
```

## Anatomia de uma URL

**URL** (*Uniform Resource Locator*) é o endereço completo de um recurso. Cada pedaço tem uma função:

```text
https://www.guilda.dev:443/api/usuarios?pagina=1&busca=ana#topo
\___/   \____________/\__/\___________/\_________________/\___/
  1           2        3        4               5           6
```

| Parte | Exemplo | Papel |
|---|---|---|
| 1. esquema | `https` | protocolo: *como* conversar |
| 2. host | `www.guilda.dev` | *quem* atende (nome de domínio ou IP) |
| 3. porta | `:443` | qual "porta" do servidor; padrão 80 (HTTP) e 443 (HTTPS), então costuma ser omitida |
| 4. caminho (*path*) | `/api/usuarios` | *qual recurso* pedir |
| 5. query string | `?pagina=1&busca=ana` | parâmetros `chave=valor` separados por `&` |
| 6. fragmento | `#topo` | posição dentro da página; **não é enviado ao servidor** |

Caracteres especiais precisam de *percent-encoding*: o espaço vira `%20` e o `ã` vira `%C3%A3`. O JavaScript faz isso por você com `encodeURIComponent` (Capítulo 5). Em desenvolvimento você vai ver muito `localhost:4200` (o servidor do Angular) e `localhost:5001` (a API): mesmo host, portas diferentes, aplicações diferentes.

## DNS em resumo

Você sabe o *nome* de uma cidade (`guilda.dev`), mas o mensageiro precisa das *coordenadas*. O **DNS** (*Domain Name System*) é a lista telefônica da internet: traduz nomes de domínio em **endereços IP**, que são os endereços reais das máquinas (como `203.0.113.10`, no formato IPv4, ou os mais longos do IPv6).

A resolução segue uma cascata de caches: primeiro o navegador, depois o sistema operacional, depois o servidor DNS do seu provedor. Só se ninguém souber a resposta é que a pergunta sobe a hierarquia (servidores raiz, depois o do `.dev`, depois o servidor autoritativo do domínio). Cada resposta traz um **TTL** (*time to live*): por quanto tempo pode ser guardada em cache.

Você mesmo pode consultar:

```bash
nslookup example.com
```

E o nome especial `localhost` aponta sempre para a sua própria máquina (`127.0.0.1` no IPv4, `::1` no IPv6). Por isso você pode rodar cliente e servidor no mesmo computador durante o desenvolvimento.

## O que acontece quando você digita uma URL

Esta é uma das perguntas favoritas de entrevistas. A resposta, em ordem:

1. O navegador **interpreta a URL**: esquema, host, porta, caminho.
2. Resolve o host via **DNS** (a menos que já tenha em cache).
3. Abre uma conexão **TCP** com o servidor (a "ligação" confiável sobre a qual o resto trafega).
4. Se o esquema é `https`, faz o **handshake TLS**: verifica o certificado e combina as chaves de criptografia.
5. Envia o **pedido HTTP** (`GET /caminho`).
6. O servidor processa e devolve a **resposta HTTP**: status, headers e o corpo (normalmente HTML).
7. O navegador lê o HTML, monta a árvore de elementos (o **DOM**, Capítulo 5) e descobre novos recursos (CSS, scripts, imagens, fontes). Cada um vira **um novo pedido**.
8. Aplica o CSS, executa o JavaScript e pinta a tela.

```text
 digita URL --> DNS --> TCP --> TLS --> GET / --> HTML
                                                   |
                          CSS, JS, imagens <-- novos GETs
                                                   |
                         DOM + CSS + JS --> pixels na tela
```

> [!DICA] Uma página são dezenas de pedidos
> Abrir uma "página" raramente é um pedido só: é um para o HTML e mais dezenas para todo o resto. É por isso que performance web se resume, em boa parte, a **fazer menos pedidos e menores**. Você vai enxergar isso na prática na aba Network, ainda neste capítulo.

## HTTP: o idioma dos portões

**HTTP** (*HyperText Transfer Protocol*) é o protocolo de requisição e resposta da Web. É **sem estado** (*stateless*): cada pedido é independente, e o servidor não lembra de você entre um e outro. Para "lembrar" quem é quem, o cliente reenvia uma identificação a cada pedido (cookie ou token, assunto do Capítulo 23).

Um pedido HTTP é texto puro, com três partes: linha inicial, **headers** (cabeçalhos) e, opcionalmente, um corpo:

```text
GET /api/usuarios/42 HTTP/1.1
Host: localhost:5001
Accept: application/json
Authorization: Bearer eyJhbGciOi...
```

A resposta tem a mesma anatomia, com o **status code** na linha inicial:

```text
HTTP/1.1 200 OK
Content-Type: application/json; charset=utf-8
Content-Length: 60

{"id":42,"nome":"Ana","email":"ana@guilda.dev","ativo":true}
```

As versões HTTP/2 e HTTP/3 empacotam os bytes de outro jeito (mais eficiente), mas o vocabulário é o mesmo: métodos, headers e status. O que você aprende aqui vale para todas.

### Métodos: o verbo do pedido

O método diz **o que você quer fazer** com o recurso:

| Método | Intenção | Corpo | Idempotente |
|---|---|---|---|
| `GET` | ler um recurso | não | sim |
| `POST` | criar um recurso ou disparar uma ação | sim | não |
| `PUT` | substituir um recurso inteiro | sim | sim |
| `PATCH` | alterar parte de um recurso | sim | não garantido |
| `DELETE` | remover um recurso | em geral não | sim |

**Idempotente** quer dizer: repetir o pedido N vezes deixa o servidor no mesmo estado que repetir uma vez. Apagar o usuário 42 duas vezes é igual a apagar uma vez; criar um usuário duas vezes cria dois. O `GET` também é **seguro**: nunca deveria alterar nada no servidor. Existem ainda `HEAD` e `OPTIONS`; este último aparece nos bastidores do CORS (Capítulo 23).

### Headers: as etiquetas da carga

Headers são pares `Nome: valor` com metadados do pedido ou da resposta. Os que você mais vai encontrar:

| Header | Sentido | Para quê |
|---|---|---|
| `Host` | pedido | qual domínio está sendo pedido |
| `Accept` | pedido | formatos que o cliente aceita (`application/json`) |
| `Content-Type` | ambos | formato do **corpo** enviado (`application/json`) |
| `Authorization` | pedido | credencial, como `Bearer <token>` |
| `Cache-Control` | resposta | por quanto tempo o cliente pode reaproveitar a resposta |
| `Location` | resposta | endereço de um recurso recém-criado ou de um redirecionamento |
| `Set-Cookie` / `Cookie` | resposta / pedido | servidor grava um cookie; cliente o devolve a cada pedido |

### Status codes: o código no peito do guarda

O status é um número de três dígitos, e o **primeiro dígito** diz a família:

| Faixa | Significado | Os que importam |
|---|---|---|
| `1xx` | informativo | raramente você os vê |
| `2xx` | sucesso | `200 OK`, `201 Created`, `204 No Content` |
| `3xx` | redirecionamento | `301` (mudou para sempre), `302` (temporário), `304` (use seu cache) |
| `4xx` | **erro do cliente** | `400`, `401`, `403`, `404`, `409`, `422` |
| `5xx` | **erro do servidor** | `500`, `502`, `503` |

Detalhando os mais cobrados:

- `201 Created`: criou algo. Costuma vir com o header `Location` apontando para o novo recurso.
- `204 No Content`: deu certo, e não há corpo para devolver (típico de `PUT` e `DELETE`).
- `400 Bad Request`: o pedido é inválido (JSON malformado, campo obrigatório ausente).
- `404 Not Found`: o recurso não existe.
- `409 Conflict`: conflita com o estado atual (e-mail já cadastrado, por exemplo).
- `422 Unprocessable Content`: a sintaxe está certa, mas as regras de negócio rejeitam os dados.
- `500 Internal Server Error`: o servidor quebrou. O erro é **dele**, não seu.

> [!CUIDADO] 401 e 403 não são a mesma coisa
> `401 Unauthorized` significa "não sei quem você é" (não autenticado: falta login ou o token é inválido). `403 Forbidden` significa "sei quem você é, mas você não pode isso" (não autorizado). O nome `Unauthorized` do 401 é um erro histórico de nomenclatura. Dica de leitura: a faixa 4xx diz que o problema está no **pedido**; a 5xx, que está no **servidor**. Isso poupa horas de busca de bug no lugar errado.

## JSON: a caixa padronizada das carroças

Para duas aplicações escritas em linguagens diferentes (TypeScript e C#) trocarem dados, elas precisam de um formato comum, como uma caixa padronizada que qualquer carroça aceita. O formato dominante é o **JSON** (*JavaScript Object Notation*): texto puro, legível por humanos e por máquinas.

```json
{
  "id": 42,
  "nome": "Ana",
  "email": "ana@guilda.dev",
  "ativo": true,
  "criadoEm": "2026-03-15T14:30:00Z",
  "tarefas": [
    { "id": 1, "titulo": "Forjar a espada", "concluida": false },
    { "id": 2, "titulo": "Treinar o dragão", "concluida": true }
  ],
  "apelido": null
}
```

JSON parece um objeto JavaScript, mas é **mais rígido**:

- Chaves **sempre** entre aspas duplas, e strings também (aspas simples não valem).
- Sem comentários e sem vírgula sobrando no final.
- Só seis tipos: string, número, booleano, `null`, objeto e array. Não existem `undefined`, funções nem datas: datas viajam como **string** (o padrão é ISO 8601, como `"2026-03-15T14:30:00Z"`).
- O tipo do conteúdo declara-se com `Content-Type: application/json`.

Neste livro o JSON usa **camelCase** nas chaves (`criadoEm`, não `CriadoEm`), que é o padrão do ASP.NET Core e combina com as convenções do JavaScript. No Capítulo 5 você aprende a converter entre JSON e objetos com `JSON.parse` e `JSON.stringify`.

## REST em uma página

**REST** (*Representational State Transfer*) é um estilo de desenhar APIs HTTP em torno de **recursos**: as "coisas" do seu sistema (usuários, tarefas, produtos). A ideia cabe em cinco regras práticas:

1. **URLs são substantivos, no plural**: `/usuarios`, `/usuarios/42`. Nunca `/buscarUsuarios` nem `/criarUsuario`.
2. **O verbo HTTP é a ação**: ler (`GET`), criar (`POST`), substituir (`PUT`), remover (`DELETE`).
3. **O status code é o resultado**: `200`, `201`, `404`... em vez de um campo "sucesso" no corpo.
4. **Sem estado**: cada pedido carrega tudo de que o servidor precisa.
5. **A hierarquia reflete a relação**: `/usuarios/42/tarefas` são as tarefas do usuário 42.

Este é o **contrato** que a API da Guilda vai cumprir ao longo do livro:

| Verbo | Rota | Resultado |
|---|---|---|
| `GET` | `/usuarios?pagina=1&tamanho=10&busca=ana` | `200` + lista paginada |
| `GET` | `/usuarios/{id}` | `200` + usuário, ou `404` |
| `POST` | `/usuarios` | `201` + `Location`, ou `400` |
| `PUT` | `/usuarios/{id}` | `204`, ou `404` |
| `DELETE` | `/usuarios/{id}` | `204`, ou `404` |
| `POST` | `/auth/login` | `200` + token, ou `401` |

O prefixo `https://localhost:5001/api` é só o endereço base em desenvolvimento (a porta do seu projeto pode variar). Repare que `/auth/login` é um `POST` mesmo sem "criar" um recurso: login é uma ação, e o pragmatismo vence o purismo. O mercado chama isso de "REST pragmático", e é o que você vai encontrar na maioria dos projetos.

> [!DICA] Fale em status code
> Em um bug report, "deu erro" não ajuda ninguém. "O `POST /usuarios` devolve `500`" ajuda: já diz que o problema é do servidor e aponta a rota. Treine o hábito de descrever falhas com **método, rota e status**.

## Páginas servidas x SPA

Existem duas formas de entregar uma aplicação web.

**Páginas servidas (MPA, *multi-page application*)**: a cada clique, o navegador pede uma página nova e o **servidor devolve o HTML pronto**. A tela inteira recarrega. É o modelo clássico (PHP, ASP.NET MVC com Razor).

**SPA (*single-page application*)**: o servidor entrega **uma vez** um `index.html` quase vazio e os arquivos JavaScript. Dali em diante o JavaScript, no navegador, monta as telas e troca de "página" sem recarregar. Os dados vêm da API, em JSON. O Angular é uma SPA.

```text
 PÁGINA SERVIDA                      SPA
 clique --> GET /usuarios            1ª visita --> GET / (index.html + JS)
        <-- HTML completo                  clique --> (sem pedido de página)
 clique --> GET /usuarios/42                JS --> GET /api/usuarios (JSON)
        <-- HTML completo (recarrega)       JS desenha a tela sozinho
```

| Critério | Página servida | SPA |
|---|---|---|
| Primeiro carregamento | rápido (HTML pronto) | mais pesado (baixa o JS antes) |
| Navegação | recarrega a tela | instantânea, sem recarga |
| Quem monta o HTML | o servidor | o JavaScript no navegador |
| SEO | direto | exige cuidado extra |
| Servidor devolve | HTML | JSON |

Nenhum dos dois é "o certo". Aplicações com muita interação (painéis, sistemas internos, editores) vão bem como SPA. O Angular também oferece renderização no servidor (SSR) para os casos em que SEO e primeira carga importam, mas isso está fora do escopo deste livro.

A consequência prática é a divisão do trabalho que você vai usar até o fim: o **Angular cuida da interface**, o **.NET cuida dos dados e das regras**, e a fronteira entre os dois é uma API REST que fala JSON.

> [!CUIDADO] O navegador desconfia de outros domínios
> Em desenvolvimento, o Angular roda em `localhost:4200` e a API em `localhost:5001`: origens diferentes. Por segurança, o navegador **bloqueia** por padrão uma página de pedir dados a outra origem, a menos que o servidor autorize explicitamente. Esse mecanismo se chama **CORS**, e o erro vermelho no console assusta todo iniciante. A boa notícia: o problema não está no seu código TypeScript, e a solução é configurar o servidor. Vamos resolver isso no Capítulo 23.

## HTTPS: o portão blindado

Em **HTTP** puro, o texto viaja sem proteção: quem estiver no caminho (o Wi-Fi do café, por exemplo) pode **ler** e até **alterar** a conversa, inclusive senhas. O **HTTPS** é o HTTP dentro de um túnel criptografado chamado **TLS**. Ele entrega três garantias:

- **Confidencialidade**: ninguém no caminho lê o conteúdo.
- **Integridade**: ninguém altera o conteúdo sem que se perceba.
- **Autenticidade**: um **certificado**, emitido por uma autoridade certificadora (CA) em que o navegador confia, prova que o servidor é mesmo o `guilda.dev` e não um impostor.

No handshake, o servidor apresenta o certificado, o navegador valida a cadeia de confiança, e ambos combinam uma chave de sessão que cifra o resto da conversa. Você não implementa nada disso: o servidor e o navegador cuidam.

O que o HTTPS **não** faz: não prova que o site é honesto (sites de golpe também têm cadeado), não esconde o domínio visitado e não substitui validação de dados nem autenticação. É uma estrada blindada, não um salvo-conduto.

Em desenvolvimento, o .NET gera um certificado de teste que você autoriza uma única vez:

```bash
dotnet dev-certs https --trust
```

> [!DICA] HTTPS sempre, até no desenvolvimento
> Em produção, todo site deve usar HTTPS (certificados gratuitos existem há anos). Em desenvolvimento, usar `https://localhost:5001` desde o início evita surpresas, como o navegador bloquear uma página HTTPS que tenta chamar uma API em HTTP (o chamado *mixed content*).

## DevTools: seu raio-X

As **DevTools** (ferramentas do desenvolvedor) vêm de graça no Chrome, Edge e Firefox. Abra com `F12` ou `Ctrl+Shift+I`. As abas que você vai usar ao longo do livro inteiro:

| Aba | Para quê |
|---|---|
| Elements | inspecionar e editar o HTML e o CSS ao vivo |
| Console | ver mensagens e testar JavaScript |
| Network | listar **cada pedido** feito pela página |
| Application | ver cookies, `localStorage` e outros dados guardados |

Na aba **Network**, abra as DevTools **antes** de carregar a página (ou recarregue com elas abertas). Cada linha é um pedido, com nome, status, tipo, tamanho e tempo. Clique em uma linha para abrir os detalhes:

- **Headers**: URL, método, status, headers do pedido e da resposta.
- **Payload**: o que foi enviado (query string ou corpo).
- **Preview** e **Response**: o que voltou, formatado ou cru.
- **Timing**: quanto tempo cada fase levou (espera, download).

Dois recursos poupam muito tempo: o filtro **Fetch/XHR** mostra só as chamadas a APIs (as que o seu código faz), e a opção **Disable cache** (com as DevTools abertas) força o navegador a baixar tudo de novo.

> [!DICA] Copie como cURL
> Clique com o botão direito numa requisição da aba Network, escolha *Copy* e depois *Copy as cURL*. Você ganha o comando exato para reproduzi-la no terminal, ótimo para isolar se o problema está no front ou na API.

> [!ROSETA] Pedra de Roseta: quem responde ao pedido é o ASP.NET
> Do outro lado de todo `GET /api/usuarios/42` há um programa C# esperando. O ASP.NET Core é o guarda do portão. Cada peça do protocolo tem uma peça correspondente no código:
>
> | Mundo Web | Mundo C#/.NET |
> |---|---|
> | servidor escutando numa porta | **Kestrel**, servidor HTTP embutido no ASP.NET Core |
> | pedido que chega | passa pelo *pipeline* de **middlewares** (Cap. 19) |
> | rota `GET /api/usuarios/42` | método com `[HttpGet("{id}")]` num `Controller` |
> | status `200`, `404`, `201` | `Ok(...)`, `NotFound()`, `CreatedAtAction(...)` |
> | corpo JSON | objeto C# serializado automaticamente (`System.Text.Json`) |
> | header `Authorization` | middleware de autenticação (Cap. 23) |
>
> ```csharp
> // src/Guilda.Api/Controllers/UsuariosController.cs
> using Microsoft.AspNetCore.Mvc;
>
> [ApiController]
> [Route("api/[controller]")]
> public class UsuariosController : ControllerBase
> {
>     [HttpGet("{id:int}")]
>     public ActionResult<UsuarioDto> ObterPorId(int id)
>     {
>         if (id != 42) return NotFound();   // vira "404 Not Found"
>         var dto = new UsuarioDto(42, "Ana", "ana@guilda.dev", true);
>         return Ok(dto);                    // vira "200 OK" + JSON
>     }
> }
> ```
>
> O Angular nunca sabe que atrás do portão existe C#. Para ele, a API é qualquer programa que fale HTTP e JSON. Você vai construir esse lado nos Capítulos 19 a 24.

## Missões práticas

> [!MISSAO] Missão 1.1 — Dissecando URLs
> Para cada URL abaixo, escreva numa tabela o **esquema, host, porta (a efetiva, mesmo se omitida), caminho, query string e fragmento**:
>
> 1. `https://api.guilda.dev/v1/usuarios/42/tarefas?concluida=false&pagina=2`
> 2. `http://localhost:4200/usuarios#lista`
> 3. `https://www.exemplo.com.br:8443/busca?q=po%C3%A7%C3%A3o%20de%20cura`
>
> **Quando terminar:** a tabela tem 3 linhas completas, você identificou qual parte **nunca** chega ao servidor e sabe dizer que palavra está codificada no terceiro endereço. *Gabarito no Apêndice D.*

> [!MISSAO] Missão 1.2 — Espiando o tráfego
> Abra `https://jsonplaceholder.typicode.com/users` no navegador, com as DevTools na aba **Network** (marque *Disable cache* e recarregue). Depois, no terminal, rode `curl.exe -i` (com o `.exe`, porque no Windows PowerShell `curl` é um apelido para outro comando) em duas URLs: `.../users/1` e `.../users/9999`.
>
> **Quando terminar:** você anotou, para a primeira requisição, o **método, o status, o `Content-Type` e o formato do corpo**; e anotou o **status** devolvido por `users/9999`, explicando em uma frase o que a família desse código significa. *Gabarito no Apêndice D.*

> [!MISSAO] Missão 1.3 — O contrato da Guilda no papel (desafio do chefe)
> A Guilda vai ganhar o recurso `Tarefa`, que pertence a um usuário. Sem escrever código de programa, entregue três coisas:
>
> 1. **A tabela REST** (verbo, rota, status de sucesso, status de erro) para: listar as tarefas de um usuário, criar uma tarefa, marcar como concluída (alteração parcial) e excluir uma tarefa.
> 2. **Um par pedido/resposta HTTP bruto** para `POST /api/usuarios` com o corpo JSON de um novo usuário (`nome` e `email`), e a resposta `201`, com `Location` e o JSON do usuário criado (o `id` é gerado pelo servidor).
> 3. **Um parágrafo de 5 a 8 linhas** explicando o que o navegador faz ao abrir pela primeira vez uma SPA Angular e o que muda quando o usuário clica em outro link do menu (mencione DNS, TLS, `index.html`, JSON e a aba Network).
>
> **Quando terminar:** URLs só têm substantivos no plural; cada verbo combina com a ação; o `201` traz `Location`; e o parágrafo cita a diferença entre carregar a aplicação e carregar dados. *Gabarito no Apêndice D.*

> [!LOOT] Loot do Capítulo 1
> - Cliente **inicia** o pedido; servidor **escuta** e responde. Frontend roda no navegador (não confie nele); backend roda no servidor.
> - URL = esquema + host + porta + caminho + query string + fragmento. O fragmento fica no navegador.
> - DNS traduz nome em IP; `localhost` é a sua própria máquina.
> - HTTP é texto, sem estado, em pares pedido/resposta. Método = intenção; header = metadado; status = resultado (2xx ok, 4xx culpa do cliente, 5xx culpa do servidor).
> - JSON: chaves e strings com aspas duplas, só seis tipos, datas como string; no livro, camelCase.
> - REST: URLs com substantivos no plural, verbo é a ação, status é o resultado.
> - SPA entrega a aplicação uma vez e depois só troca JSON com a API; página servida devolve HTML a cada clique.
> - HTTPS = HTTP + TLS (sigilo, integridade, autenticidade). A aba Network mostra tudo.
>
> **Perguntas de revisão**
> 1. Por que o fragmento (`#topo`) de uma URL não chega ao servidor?
> 2. Qual a diferença entre `401` e `403`, e entre `400` e `500`?
> 3. Por que uma SPA, ao trocar de tela, não pede um novo HTML ao servidor?

## Gabarito

### Missão 1.1

| URL | Esquema | Host | Porta | Caminho | Query | Fragmento |
|---|---|---|---|---|---|---|
| 1 | `https` | `api.guilda.dev` | 443 | `/v1/usuarios/42/tarefas` | `concluida=false&pagina=2` | nenhum |
| 2 | `http` | `localhost` | 4200 | `/usuarios` | nenhuma | `lista` |
| 3 | `https` | `www.exemplo.com.br` | 8443 | `/busca` | `q=po%C3%A7%C3%A3o%20de%20cura` | nenhum |

O **fragmento** (`#lista`) nunca é enviado ao servidor: quem o usa é o navegador. No terceiro endereço, `%C3%A7%C3%A3` é "çã", então a busca é por "poção de cura" (`%20` é o espaço). Na URL 1, a porta 443 é a padrão do `https`, por isso foi omitida.

### Missão 1.2

```bash
curl.exe -i https://jsonplaceholder.typicode.com/users/1
curl.exe -i https://jsonplaceholder.typicode.com/users/9999
```

Para `GET /users`: método `GET`, status `200`, `Content-Type: application/json; charset=utf-8`, e corpo em **JSON** (um array de objetos, um por usuário). O primeiro comando mostra a linha de status (algo como `HTTP/2 200`), os headers e o JSON de um único usuário. O segundo devolve `404`: família `4xx`, o erro está no **pedido** (o recurso 9999 não existe), não no servidor.

### Missão 1.3

**1. Tabela REST**

| Verbo | Rota | Sucesso | Erros |
|---|---|---|---|
| `GET` | `/usuarios/{id}/tarefas` | `200` + lista | `404` (usuário inexistente) |
| `POST` | `/usuarios/{id}/tarefas` | `201` + `Location` | `400` (dados inválidos), `404` |
| `PATCH` | `/tarefas/{id}` | `204` (ou `200` + tarefa) | `400`, `404` |
| `DELETE` | `/tarefas/{id}` | `204` | `404` |

A rota da tarefa individual pode ser aninhada (`/usuarios/{id}/tarefas/{tarefaId}`) ou direta (`/tarefas/{id}`); o importante é manter **um** padrão em toda a API.

**2. Pedido e resposta**

```text
POST /api/usuarios HTTP/1.1
Host: localhost:5001
Content-Type: application/json
Content-Length: 43

{"nome":"Bruno","email":"bruno@guilda.dev"}
```

```text
HTTP/1.1 201 Created
Content-Type: application/json; charset=utf-8
Location: https://localhost:5001/api/usuarios/7
Content-Length: 63

{"id":7,"nome":"Bruno","email":"bruno@guilda.dev","ativo":true}
```

**3. Parágrafo (modelo)**

Ao abrir a SPA pela primeira vez, o navegador resolve o domínio por DNS, abre a conexão TCP, faz o handshake TLS e pede `GET /`. O servidor devolve um `index.html` quase vazio, e o navegador baixa os arquivos JavaScript e CSS listados nele. Só então o Angular executa e monta a tela, e o código dispara chamadas `fetch` ou `HttpClient` à API, que respondem com JSON (visíveis no filtro Fetch/XHR da aba Network). Quando o usuário clica em outro link do menu, o roteador do Angular troca a tela **sem pedir outro HTML**: o único tráfego novo são as chamadas JSON de que aquela tela precisa. A aplicação é carregada uma vez; depois só os dados trafegam.
