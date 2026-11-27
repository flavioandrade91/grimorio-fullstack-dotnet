---
numero: 5
titulo: JavaScript no Navegador e Assíncrono
subtitulo: Feitiços que reagem e que sabem esperar
---

> [!CONTO] A cidade acorda
> Você já domina a gramática dos feitiços. Agora eles ganham plateia: a cidade (o navegador) tem portas, botões, janelas e sinos, e cada um pode ser acionado por um feitiço seu. O mapa dessa cidade se chama **DOM**, e os sinos que tocam quando alguém clica são os **eventos**.
>
> Mas a cidade também depende de mensageiros: para buscar dados em reinos distantes (APIs), você envia uma coruja e **segue trabalhando** até ela voltar. O JavaScript tem três pergaminhos para lidar com isso: callbacks, Promises e, o mais legível de todos, `async/await`.

## O que você vai conquistar

- Selecionar, criar e alterar elementos da página com o DOM, sem abrir brechas de segurança.
- Reagir ao usuário com eventos, inclusive com delegação de eventos.
- Converter dados com JSON e guardá-los no `localStorage`.
- Explicar o event loop e por que o JavaScript não "trava" ao esperar.
- Consumir APIs com Promises, `async/await` e `fetch` (GET e POST), tratando erros do jeito certo.

## O navegador como ambiente

O DOM, o `fetch`, o `localStorage` e os timers **não fazem parte da linguagem**: são APIs que o navegador oferece (o Node.js não tem `document`). O objeto global do navegador é o `window`, e a porta de entrada da página é o `document`. Para carregar seu código, use `<script type="module" src="app.js">`: módulos só executam depois que o HTML foi lido, então os elementos já existem quando o script roda (`<script defer>` tem o mesmo efeito).

## DOM: o mapa da cidade

O **DOM** (*Document Object Model*) é a representação em árvore do HTML: cada tag vira um **nó**, e o JavaScript pode ler e alterar essa árvore. O que aparece na tela é o DOM, não o arquivo `.html`: mudou o DOM, mudou a tela.

```text
document
 +-- html
      +-- head
      |    +-- title
      +-- body
           +-- h1#placa-taverna
           +-- ul.lista
                +-- li
                +-- li
```

```js
// Selecionar
const placa = document.querySelector("#placa-taverna");   // o 1º que casa
const mesas = document.querySelectorAll(".mesa");         // NodeList
mesas.forEach((m) => m.classList.add("limpa"));
const comoArray = [...mesas];       // array de verdade: map, filter...

// Alterar conteúdo, classes e atributos
placa.textContent = "Taverna do Dragão Cansado";
placa.classList.add("aberta");
placa.classList.remove("fechada");
placa.classList.toggle("em-festa");    // liga se não tem, desliga se tem
placa.style.color = "goldenrod";       // estilo inline: prefira classes
placa.setAttribute("title", "Entrada liberada");
console.log(placa.dataset.salaoId);    // lê o data-salao-id do HTML
```

O `querySelector` aceita qualquer seletor CSS (Capítulo 3) e devolve `null` se nada casar, o que causa `TypeError` ao usar o resultado: confira ou use `?.`. O `querySelectorAll` devolve uma `NodeList`, que tem `forEach` mas não `map`: converta com o spread, como acima. Para **criar** elementos:

```js
const ul = document.querySelector("#lista-produtos");
const produtos = [
  { nome: "Poção de Cura", preco: 45 },
  { nome: "Poção de Mana", preco: 60 },
];

ul.replaceChildren();                           // esvazia a lista
for (const p of produtos) {
  const li = document.createElement("li");
  li.textContent = `${p.nome}: R$ ${p.preco}`;  // texto puro: seguro
  ul.append(li);
}
```

> [!CUIDADO] innerHTML com dado de usuário abre a porta para XSS
> `textContent` trata o valor como **texto**. `innerHTML` o trata como **HTML**, e se esse valor veio de um formulário, de uma API ou da URL, um atacante pode injetar um script (ataque **XSS**, *cross-site scripting*).
>
> ```js
> const nome = '<img src=x onerror="alert(1)">';  // "nome" digitado por alguém
> // el.innerHTML = nome;     // PERIGO: o navegador executa o onerror
> el.textContent = nome;      // seguro: aparece como texto literal
> ```
>
> Só use `innerHTML` com HTML que **você** escreveu. O Angular escapa tudo por padrão (Capítulos 9 e 27), mas a regra vale em qualquer lugar.

## Eventos: os sinos da cidade

Um **evento** é um sinal de que algo aconteceu (clique, tecla, envio de formulário). Você registra um **listener** com `addEventListener(tipo, callback)`, e o navegador chama o callback com um objeto `event`.

| Evento | Quando dispara |
|---|---|
| `click` | clique (ou `Enter`/espaço num botão) |
| `input` | a cada alteração do valor de um campo (a cada tecla) |
| `change` | valor confirmado (sair do campo, marcar checkbox) |
| `submit` | envio de um `<form>` |
| `keydown` | tecla pressionada (`event.key` diz qual) |

```js
const botao = document.querySelector("#btn-rolar-dado");
botao.addEventListener("click", (event) => {
  event.preventDefault();         // cancela a ação nativa (ex.: submit)
  console.log("Dado lançado!", event.target);
});

const form = document.querySelector("#form-aventureiro");
form.addEventListener("submit", (e) => {
  e.preventDefault();                                  // não recarrega a página
  const dados = Object.fromEntries(new FormData(form)); // { nome: "...", ... }
  console.log(dados);
});
```

Duas propriedades importantes: `event.target` é o elemento **onde** o evento nasceu, e `event.currentTarget` é aquele em que o listener está registrado. Um erro clássico é escrever `addEventListener("click", minhaFuncao())`: com os parênteses a função roda **na hora** e o que fica registrado é o seu retorno. Passe a função, sem chamá-la.

### Bubbling e delegação de eventos

O evento **sobe** pela árvore, do elemento clicado até o `document` (*bubbling*). Isso permite a **delegação**: em vez de um listener por item, um só no pai, que descobre quem foi clicado:

```text
clique no <button>:   button --> li --> ul --> body --> document
                      (o evento "borbulha" de dentro para fora)
```

```js
const lista = document.querySelector("#lista-produtos");
lista.addEventListener("click", (e) => {
  const item = e.target.closest("li[data-id]");  // sobe até achar o <li>
  if (!item) return;                             // clique fora de um item
  console.log("Clicou no produto", item.dataset.id);
});
```

A delegação usa um único listener e funciona também para itens criados **depois** (algo que você fará o tempo todo). O Angular tem uma sintaxe própria para eventos (Capítulo 9), mas é esse mesmo mecanismo por baixo.

## JSON e localStorage

O **JSON** (Capítulo 1) é texto. Duas funções convertem entre texto e objeto: `JSON.stringify` (objeto para texto, ao **enviar**) e `JSON.parse` (texto para objeto, ao **receber**).

```js
const mago = { nome: "Merlina", chegada: new Date("2026-01-15T10:00:00Z") };
const texto = JSON.stringify(mago);       // objeto -> texto
console.log(texto);   // {"nome":"Merlina","chegada":"2026-01-15T10:00:00.000Z"}
console.log(JSON.stringify(mago, null, 2)); // com indentação, para ler

const volta = JSON.parse(texto);          // texto -> objeto
console.log(volta.nome, typeof volta.chegada);   // Merlina string

try {
  JSON.parse("{nome: 'Merlina'}");        // inválido: faltam aspas duplas
} catch (erro) {
  console.error(erro.name);               // SyntaxError
}
```

O `stringify` descarta `undefined` e funções, e transforma `Date` em **string**: ao voltar com `parse`, a data é só um texto (você precisa recriar o `Date`). O `parse` lança `SyntaxError` com JSON inválido, então envolva dados externos em `try/catch`.

O **`localStorage`** é um pequeno armazém de pares chave-valor no navegador, que **sobrevive** ao fechar a aba (o `sessionStorage` morre com ela). Guarda apenas **strings**, tem espaço limitado (alguns megabytes), é síncrono e separado por origem (domínio + porta). A API é `setItem`, `getItem` (devolve `null` se não existir), `removeItem` e `clear`. Combinado com JSON, guarda estruturas inteiras:

```js
const CHAVE = "guilda.tarefas";

const salvar = (tarefas) =>
  localStorage.setItem(CHAVE, JSON.stringify(tarefas));

const carregar = () => {
  try {
    return JSON.parse(localStorage.getItem(CHAVE)) ?? [];  // null -> []
  } catch {
    return [];                  // JSON corrompido: recomeça do zero
  }
};

salvar([{ id: 1, titulo: "Forjar a espada", concluida: false }]);
console.log(carregar());
```

> [!CUIDADO] localStorage não é cofre
> Qualquer script que rode na sua página (inclusive um injetado por XSS) lê o `localStorage`. **Nunca** guarde senhas nem tokens de autenticação ali sem entender o risco. Esse é um dos temas do Capítulo 23. Use-o para preferências e rascunhos, como tema e filtros.

## Event loop: por que o JavaScript não trava

O JavaScript tem **uma única thread**: executa uma coisa de cada vez. Imagine um escriba solitário, com uma mesa (a **call stack**). Se ele parasse para esperar cada coruja voltar, a cidade inteira (cliques, rolagem, animações) congelaria. Então ele **delega**: pedidos demorados (timers, rede) vão para o ambiente (as *Web APIs* do navegador) e, quando terminam, deixam um recado numa fila. O escriba só olha a fila quando a mesa está vazia. Quem faz essa checagem é o **event loop**.

```text
 +--------------+  delega  +--------------------------+
 | Call Stack   | -------> | Web APIs do navegador    |
 | (uma coisa   |          | (timers, rede, eventos)  |
 |  por vez)    |          +------------+-------------+
 +------^-------+                       | terminou
        |                  +------------v-------------+
        |  Event Loop      | Microtasks (Promises,    |
        |  pilha vazia?    | await) - têm prioridade  |
        |  1) microtasks   +--------------------------+
        |  2) 1 tarefa     | Fila de tarefas (timers, |
        +----------------- | cliques, eventos)        |
                           +--------------------------+
```

Existem duas filas. As **microtasks** (callbacks de Promises e continuações de `await`) têm prioridade e são esvaziadas por completo antes da próxima **tarefa** (timers, eventos). O quebra-cabeça clássico das entrevistas:

```js
console.log("1: início");
setTimeout(() => console.log("2: timeout"), 0);
Promise.resolve().then(() => console.log("3: promise"));
console.log("4: fim");
// Saída: 1, 4, 3, 2
```

Primeiro roda todo o código síncrono (1 e 4). Com a pilha vazia, o loop esvazia as microtasks (3) e só então pega a tarefa do timer (2). O `setTimeout(fn, 0)` não significa "agora", e sim "assim que a pilha esvaziar, na fila de tarefas". Uma consequência prática: um loop pesado e síncrono **congela a aba**, porque nada mais executa (nem a pintura da tela) até ele terminar.

## Promises: a coruja mensageira

Uma **Promise** representa um valor que ainda não chegou. Tem três estados: **pending** (a coruja voou), **fulfilled** (voltou com a carta, via `resolve`) ou **rejected** (voltou sem carta, via `reject`). Uma vez resolvida ou rejeitada, não muda mais.

```js
const enviarCoruja = (destino, chegou = true) =>
  new Promise((resolve, reject) => {
    setTimeout(() => {
      if (chegou) resolve({ destino, carta: "Os portões estão abertos" });
      else reject(new Error("A coruja se perdeu na tempestade"));
    }, 500);
  });

enviarCoruja("Altavila")
  .then((resposta) => resposta.carta)              // transforma o valor
  .then((texto) => console.log("Li:", texto))      // Li: Os portões ...
  .catch((erro) => console.error(erro.message))    // qualquer falha cai aqui
  .finally(() => console.log("Coruja de volta"));  // roda sempre
```

Cada `.then` devolve uma **nova Promise**, o que permite encadear: o valor devolvido vira a entrada do próximo passo (e, se for uma Promise, a cadeia espera por ela). Um erro lançado em qualquer ponto salta direto para o `.catch` mais próximo. Rejeite sempre com `new Error(...)`, e não com uma string solta: o objeto carrega a pilha de chamadas.

Para trabalhar com várias Promises ao mesmo tempo existem quatro combinadores:

| Combinador | Resolve quando... | Se uma falhar |
|---|---|---|
| `Promise.all([...])` | **todas** terminam; devolve array de valores | rejeita na hora |
| `Promise.allSettled([...])` | todas terminam, com sucesso ou não | nunca rejeita |
| `Promise.race([...])` | a **primeira** termina (ok ou erro) | repassa o resultado dela |
| `Promise.any([...])` | a primeira com **sucesso** | só rejeita se todas falharem |

## Async/await: a mesma coruja, sem a bagunça

Encadear `.then` funciona, mas cansa. O `async/await` (ES2017) permite escrever código assíncrono com **cara de código síncrono**. Duas regras: uma função `async` **sempre devolve uma Promise**, e dentro dela o `await` **pausa aquela função** até a Promise se resolver, devolvendo o valor (ou lançando o erro). O ponto crucial: só *a função* pausa; a thread continua livre, e o event loop segue atendendo o resto da cidade.

```js
const API = "https://jsonplaceholder.typicode.com";

// Com .then: a lógica "salta" de callback em callback
function nomeComThen() {
  return fetch(`${API}/users/1`)
    .then((r) => r.json())
    .then((u) => u.name);
}

// Com async/await: mesma coisa, lida de cima para baixo
async function nome() {
  const resposta = await fetch(`${API}/users/1`);
  const usuario = await resposta.json();
  return usuario.name;
}
console.log(await nome());   // "Leanne Graham"
```

(O `await` solto na última linha funciona em **módulos** ES, que é o nosso caso desde o Capítulo 4.)

### Erros com try/catch/finally

No mundo `async`, o erro volta a ser tratado com o `try/catch` que você já conhece, e não com `.catch()` encadeado:

```js
async function abrirPergaminho(id) {
  try {
    const resposta = await fetch(`${API}/posts/${id}`);
    if (!resposta.ok) {
      throw new Error(`O servidor respondeu ${resposta.status}`);
    }
    const pergaminho = await resposta.json();
    console.log(`Pergaminho ${pergaminho.id}:`, pergaminho.title);
    return pergaminho;
  } catch (erro) {
    console.error(`Não foi possível abrir o pergaminho ${id}:`, erro.message);
    return null;
  } finally {
    console.log("Fim da tentativa");   // roda de qualquer jeito
  }
}

await abrirPergaminho(1);        // lê o post 1
await abrirPergaminho(99999);    // não existe: cai no catch e devolve null
```

### Sequencial x paralelo

O erro de desempenho mais comum com `await` é esperar uma coisa de cada vez quando elas **não dependem uma da outra**:

```js
const esperar = (ms) => new Promise((resolve) => setTimeout(resolve, ms));
const pegarUsuario = async () => { await esperar(1000); return "Ana"; };
const pegarTarefas = async () => { await esperar(1000); return ["t1"]; };

console.time("sequencial");
const usuario1 = await pegarUsuario();
const tarefas1 = await pegarTarefas();
console.timeEnd("sequencial");             // ~2000 ms: um depois do outro

console.time("paralelo");
const [usuario2, tarefas2] = await Promise.all([
  pegarUsuario(),
  pegarTarefas(),
]);
console.timeEnd("paralelo");               // ~1000 ms: as duas voam juntas
```

A regra: se o segundo pedido **precisa** do resultado do primeiro, use `await` em sequência; se não, dispare todos e espere juntos com `Promise.all`. Um aviso: o `Promise.all` rejeita assim que uma falhar; se você quer todos os resultados mesmo com falhas parciais, use `allSettled`.

### Loops com await

```js
const ids = [1, 2, 3];
const buscarUsuario = async (id) => (await fetch(`${API}/users/${id}`)).json();

// Sequencial: um por vez (use quando a ordem ou o ritmo importam)
for (const id of ids) {
  const u = await buscarUsuario(id);
  console.log(u.name);
}

// Paralelo: dispara todos e espera todos
const todos = await Promise.all(ids.map((id) => buscarUsuario(id)));

// ARMADILHA: o forEach ignora a Promise que o callback devolve
ids.forEach(async (id) => { await buscarUsuario(id); });
console.log("isto roda ANTES de qualquer usuário chegar");
```

### Timeout e cancelamento

Uma requisição pode demorar para sempre. O `AbortController` permite cancelá-la, e o `AbortSignal.timeout()` é o atalho para um limite de tempo:

```js
const controle = new AbortController();
setTimeout(() => controle.abort(), 3000);        // cancela após 3 segundos
try {
  const r = await fetch(`${API}/users`, { signal: controle.signal });
  console.log("Chegou:", r.status);
} catch (erro) {
  if (erro.name === "AbortError") console.warn("Requisição cancelada");
  else throw erro;
}
// Atalho: fetch(url, { signal: AbortSignal.timeout(3000) })  -> TimeoutError
```

> [!CUIDADO] Cinco tropeços clássicos do async/await
> 1. **Esquecer o `await`**: você recebe `Promise { <pending> }` em vez do valor.
> 2. **`await` fora de `async`**: só vale dentro de uma função `async` ou no topo de um módulo.
> 3. **`forEach(async ...)`**: o `forEach` não espera; use `for...of` ou `Promise.all(map(...))`.
> 4. **Rejeição sem dono**: uma Promise rejeitada que ninguém trata vira *unhandled rejection* (erro no console, ou pior). Todo `await` perigoso precisa de `try/catch` em algum nível acima.
> 5. **`await` em série sem necessidade**: veja a seção "Sequencial x paralelo".

> [!ROSETA] Pedra de Roseta: Task e async no C#
> O `async/await` do JavaScript segue a mesma ideia (e quase a mesma sintaxe) do C#:
>
> | JavaScript | C# |
> |---|---|
> | `Promise<T>` | `Task<T>` (e `Task` sem retorno) |
> | `async function f()` | `async Task<T> FAsync()` |
> | `await promessa` | `await tarefa` (igual) |
> | `Promise.all([...])` | `await Task.WhenAll(...)` |
> | `Promise.race([...])` | `await Task.WhenAny(...)` |
> | `esperar(ms)` (`setTimeout`) | `await Task.Delay(ms)` |
> | `fetch` + `resposta.json()` | `HttpClient.GetFromJsonAsync<T>()` |
> | `AbortController` | `CancellationToken` |
>
> ```csharp
> using System.Net.Http.Json;
>
> using var http = new HttpClient
> {
>     BaseAddress = new("https://localhost:5001/api/"),
> };
>
> // As duas chamadas começam juntas, como no Promise.all
> var tarefaUsuario = http.GetFromJsonAsync<UsuarioDto>("usuarios/42");
> var tarefaPagina = http.GetFromJsonAsync<PagedResult<UsuarioDto>>("usuarios");
> await Task.WhenAll(tarefaUsuario, tarefaPagina);
>
> var usuario = await tarefaUsuario;      // já concluída: devolve na hora
> var pagina = await tarefaPagina;
> Console.WriteLine($"{usuario?.Nome}; total: {pagina?.Total}");
>
> public record UsuarioDto(int Id, string Nome, string Email, bool Ativo);
> public record PagedResult<T>(IReadOnlyList<T> Itens, int Total,
>                              int Pagina, int Tamanho);
> ```
>
> Diferenças que importam: **(1)** por convenção, métodos que devolvem `Task` terminam em `Async` (`ObterUsuarioAsync`). **(2)** O JavaScript roda numa thread só, com event loop; o C# tem várias threads, então o `await` pode retomar em outra thread e o código concorrente exige cuidado com dados compartilhados. **(3)** Evite `async void` (use `async Task`), e prefira `await` a `.Result`/`.Wait()`, que podem travar a aplicação. Vamos fundo nisso no Capítulo 18.

## fetch: GET e POST

O **`fetch(url, opcoes)`** é a API nativa para fazer requisições HTTP (Capítulo 1) e devolve uma `Promise<Response>`. Há uma pegadinha que derruba muita gente: a Promise **só é rejeitada em falha de rede** (sem conexão, DNS, bloqueio por CORS). Um `404` ou `500` é uma resposta *válida*: a Promise se resolve e você precisa olhar `resposta.ok` (`true` para status 200 a 299) ou `resposta.status`. Para ler o corpo, use `resposta.json()` ou `resposta.text()` (ambos devolvem Promises, e o corpo só pode ser lido uma vez).

```js
// GET com parâmetros de query (o URL e o searchParams cuidam da codificação)
const url = new URL(`${API}/todos`);
url.searchParams.set("userId", 1);               // vira ?userId=1
const resposta = await fetch(url);
if (!resposta.ok) throw new Error(`HTTP ${resposta.status}`);
const tarefas = await resposta.json();
console.log(tarefas.length);                      // 20
```

Para enviar dados, informe o método, o header `Content-Type` e o corpo **já convertido em texto**:

```js
const resp = await fetch(`${API}/posts`, {
  method: "POST",
  headers: { "Content-Type": "application/json" },
  body: JSON.stringify({ title: "Olá", body: "Primeiro post", userId: 1 }),
});
const criado = await resp.json();
console.log(resp.status, criado.id);             // 201 101
```

Em projetos reais, ninguém repete isso em cada chamada: cria-se uma função central que cuida da URL base, dos headers, do `ok` e do corpo vazio. Este é o desenho que o Angular vai refinar com o `HttpClient` (Capítulo 16), e que fala com a API da Guilda, a ser construída nos Capítulos 19 a 24:

```js
// api.js
const BASE = "https://localhost:5001/api";   // a porta pode variar

async function requisitar(caminho, { metodo = "GET", corpo } = {}) {
  const resposta = await fetch(`${BASE}${caminho}`, {
    method: metodo,
    headers: corpo ? { "Content-Type": "application/json" } : {},
    body: corpo ? JSON.stringify(corpo) : undefined,
  });
  if (!resposta.ok) {
    throw new Error(`HTTP ${resposta.status} em ${metodo} ${caminho}`);
  }
  return resposta.status === 204 ? null : resposta.json();  // 204: sem corpo
}

export const UsuarioApi = {
  listar: (pagina = 1, tamanho = 10) =>
    requisitar(`/usuarios?pagina=${pagina}&tamanho=${tamanho}`),
  obter: (id) => requisitar(`/usuarios/${id}`),
  criar: (dados) => requisitar("/usuarios", { metodo: "POST", corpo: dados }),
  atualizar: (id, dados) =>
    requisitar(`/usuarios/${id}`, { metodo: "PUT", corpo: dados }),
  excluir: (id) => requisitar(`/usuarios/${id}`, { metodo: "DELETE" }),
};
```

Repare no `204`: respostas sem corpo (típicas de `PUT` e `DELETE`) fariam o `.json()` falhar. E lembre-se do Capítulo 1: se o seu front roda em `localhost:4200` e a API em `localhost:5001`, o navegador exige que o servidor autorize a origem (CORS, Capítulo 23).

> [!DICA] A ponte para o Angular
> O `HttpClient` do Angular não devolve Promises: devolve **Observables** (Capítulos 15 e 16). A diferença, em uma linha: uma Promise entrega **um** valor e não se cancela; um Observable entrega **vários valores ao longo do tempo** e pode ser cancelado. Quem entende Promise e `async/await` já domina metade do caminho, e o RxJS oferece `firstValueFrom` para converter um Observable em Promise quando você quiser usar `await`.

> [!DICA] Estados de tela são parte do trabalho
> Toda chamada assíncrona tem pelo menos **três** estados visíveis: carregando, sucesso e erro. Iniciantes só programam o sucesso. Mostrar "Carregando..." antes do `await` e uma mensagem clara no `catch` separa um protótipo de uma aplicação de verdade (você vai exercitar isso nas missões).

## Missões práticas

> [!MISSAO] Missão 5.1 — O tema que não esquece
> Crie `index.html` com um título, um botão **"Alternar tema"** e um CSS com a classe `.escuro` (fundo escuro e texto claro) para o `<body>`. Em `tema.js` (carregado como módulo), faça o clique no botão alternar essa classe **e** salvar a escolha no `localStorage` (chave `tema`, valores `"escuro"`/`"claro"`). Ao abrir a página, aplique o tema salvo.
>
> **Quando terminar:** recarregar a página mantém o tema escolhido; a aba *Application* das DevTools mostra a chave `tema`; o código usa `classList.toggle`, `addEventListener` e `localStorage`. *Gabarito no Apêndice D.*

> [!MISSAO] Missão 5.2 — O mural de aventureiros
> Monte uma página com um campo de busca e uma lista. Com `async/await`, carregue `https://jsonplaceholder.typicode.com/users` e mostre nome e e-mail de cada usuário. Requisitos: exibir **"Carregando..."** durante a requisição; checar `resposta.ok` e mostrar uma mensagem de erro no `catch`; filtrar a lista **enquanto o usuário digita** (evento `input`, sem nova requisição); usar `textContent`, nunca `innerHTML`.
>
> **Quando terminar:** aparecem 10 usuários; digitar `ervin` deixa só um; apagar o texto traz todos de volta; trocar a URL por uma inexistente (`/usuarioss`) mostra a mensagem de erro em vez de uma tela vazia. *Gabarito no Apêndice D.*

> [!MISSAO] Missão 5.3 — O quadro de tarefas (desafio do chefe)
> Construa `tarefas.html` + `tarefas.js`, um quadro que integra tudo:
>
> 1. Ao abrir, carregue **em paralelo** (`Promise.all`) o usuário `/users/1` (o título vira "Quadro de *nome*") e as tarefas `/todos?userId=1` (mostre só as 8 primeiras).
> 2. Cada tarefa é um item com `checkbox`. Marque/desmarque por **delegação de eventos** (um único listener na lista) e mostre o contador "X de Y concluídas".
> 3. Um formulário adiciona tarefas com `POST /todos` (`Content-Type: application/json`). A API de teste devolve sempre o mesmo `id` (201), então gere um `id` local único.
> 4. Persista a lista no `localStorage`; ao reabrir, use a lista salva em vez de buscar as tarefas de novo.
> 5. Tratamento de erros: se a rede falhar, mostre uma mensagem e mantenha a página utilizável.
>
> **Quando terminar:** na primeira visita, a aba Network mostra `users/1` e `todos?userId=1` disparados juntos; marcar uma tarefa atualiza o contador e sobrevive ao recarregar; adicionar uma tarefa mostra um `POST` com status `201`; com a rede em *Offline* aparece a mensagem de erro; e nenhum dado da API passa por `innerHTML`. *Gabarito no Apêndice D.*

> [!LOOT] Loot do Capítulo 5
> - O DOM é a árvore viva da página; `querySelector` seleciona, `textContent` escreve com segurança, `classList` troca estilos. `innerHTML` com dado externo é XSS.
> - `addEventListener` registra listeners; eventos sobem pela árvore, e a **delegação** usa um listener no pai com `event.target.closest(...)`.
> - `JSON.stringify`/`parse` convertem texto e objeto (datas viram string); `localStorage` guarda só strings, e não é lugar de segredos.
> - O JavaScript tem uma thread e um event loop: código síncrono, depois microtasks (Promises), depois tarefas (timers, eventos).
> - Promise tem estados pending/fulfilled/rejected; `all`, `allSettled`, `race` e `any` combinam várias.
> - `async/await` é açúcar sobre Promises: `await` pausa a função, não a thread; erros vão para `try/catch`; independentes vão em `Promise.all`.
> - `fetch` só rejeita em falha de rede: confira `resposta.ok`; POST exige `method`, `Content-Type` e `JSON.stringify`.
> - No C#, `Promise` vira `Task`, e `Promise.all` vira `Task.WhenAll`.
>
> **Perguntas de revisão**
> 1. Por que, no quebra-cabeça do event loop, o `.then` da Promise roda antes do `setTimeout(..., 0)`?
> 2. O que acontece se o servidor responder `404` a um `fetch`: a Promise é rejeitada? Como detectar o erro?
> 3. Por que `ids.forEach(async (id) => await buscar(id))` não espera as requisições terminarem?

## Gabarito

### Missão 5.1

```html
<!-- index.html (sobre o esqueleto do Capítulo 2; só o que muda) -->
<head>
  <!-- ...charset e viewport, como no esqueleto... -->
  <title>Tema persistente</title>
  <style>
    body { font-family: system-ui, sans-serif; padding: 2rem; }
    body.escuro { background: #12181f; color: #e8edf2; }
  </style>
</head>
<body>
  <h1>A Taverna</h1>
  <button id="btn-tema" type="button">Alternar tema</button>
  <script type="module" src="tema.js"></script>
</body>
```

```js
// tema.js
const CHAVE = "tema";
const botao = document.querySelector("#btn-tema");

if (localStorage.getItem(CHAVE) === "escuro") {
  document.body.classList.add("escuro");
}

botao.addEventListener("click", () => {
  // toggle devolve true se a classe ficou presente
  const escuro = document.body.classList.toggle("escuro");
  localStorage.setItem(CHAVE, escuro ? "escuro" : "claro");
});
```

O script é um módulo, então só roda depois do HTML pronto. O valor devolvido por `classList.toggle` indica o estado final e evita consultar a classe de novo.

### Missão 5.2

```html
<!-- mural.html (corpo da página) -->
<label for="busca">Buscar por nome:</label>
<input id="busca" type="search">
<p id="aviso" role="status"></p>
<ul id="lista"></ul>
<script type="module" src="mural.js"></script>
```

```js
// mural.js
const API = "https://jsonplaceholder.typicode.com";
const lista = document.querySelector("#lista");
const aviso = document.querySelector("#aviso");
const busca = document.querySelector("#busca");
let usuarios = [];

function desenhar(itens) {
  lista.replaceChildren();
  for (const u of itens) {
    const li = document.createElement("li");
    li.textContent = `${u.name} (${u.email})`;   // textContent: seguro
    lista.append(li);
  }
  aviso.textContent = `${itens.length} aventureiro(s)`;
}

async function carregar() {
  aviso.textContent = "Carregando...";
  try {
    const resposta = await fetch(`${API}/users`);
    if (!resposta.ok) throw new Error(`HTTP ${resposta.status}`);
    usuarios = await resposta.json();
    desenhar(usuarios);
  } catch (erro) {
    aviso.textContent = `Falha ao carregar: ${erro.message}`;
  }
}

busca.addEventListener("input", () => {
  const termo = busca.value.trim().toLowerCase();
  desenhar(usuarios.filter((u) => u.name.toLowerCase().includes(termo)));
});

carregar();
```

A lista fica em memória (`usuarios`), então a busca filtra sem nova requisição. Com a URL errada, o `404` não rejeita o `fetch`: é o `if (!resposta.ok) throw` que leva ao `catch`.

### Missão 5.3

```html
<!-- tarefas.html (sobre o esqueleto do Capítulo 2; só o que muda) -->
<head>
  <!-- ...charset e viewport, como no esqueleto... -->
  <title>Quadro de tarefas</title>
</head>
<body>
  <h1 id="titulo">Quadro de tarefas</h1>
  <p id="contador" role="status"></p>
  <p id="erro" role="alert" hidden></p>
  <form id="form-tarefa">
    <label for="titulo-tarefa">Nova tarefa:</label>
    <input id="titulo-tarefa" name="titulo" required>
    <button type="submit">Adicionar</button>
  </form>
  <ul id="lista"></ul>
  <script type="module" src="tarefas.js"></script>
</body>
```

```js
// tarefas.js
const API = "https://jsonplaceholder.typicode.com";
const CHAVE = "guilda.tarefas";

const el = {
  titulo: document.querySelector("#titulo"),
  contador: document.querySelector("#contador"),
  erro: document.querySelector("#erro"),
  form: document.querySelector("#form-tarefa"),
  lista: document.querySelector("#lista"),
};
let tarefas = [];

const salvar = () => localStorage.setItem(CHAVE, JSON.stringify(tarefas));
const lerSalvas = () => {
  try { return JSON.parse(localStorage.getItem(CHAVE)); }
  catch { return null; }
};

async function obterJson(caminho, opcoes) {
  const resposta = await fetch(`${API}${caminho}`, opcoes);
  if (!resposta.ok) throw new Error(`HTTP ${resposta.status} em ${caminho}`);
  return resposta.json();
}

function mostrarErro(mensagem) {
  el.erro.textContent = mensagem;
  el.erro.hidden = !mensagem;
}

function desenhar() {
  el.lista.replaceChildren();
  for (const t of tarefas) {
    const li = document.createElement("li");
    li.dataset.id = t.id;
    const caixa = document.createElement("input");
    caixa.type = "checkbox";
    caixa.checked = t.completed;
    const texto = document.createElement("span");
    texto.textContent = ` ${t.title}`;
    li.append(caixa, texto);
    el.lista.append(li);
  }
  const feitas = tarefas.filter((t) => t.completed).length;
  el.contador.textContent = `${feitas} de ${tarefas.length} concluídas`;
}

// Delegação: um único listener cuida de todas as caixas, até as futuras
el.lista.addEventListener("change", (e) => {
  const li = e.target.closest("li[data-id]");
  if (!li) return;
  const tarefa = tarefas.find((t) => t.id === Number(li.dataset.id));
  tarefa.completed = e.target.checked;
  salvar();
  desenhar();
});

el.form.addEventListener("submit", async (e) => {
  e.preventDefault();
  const titulo = new FormData(el.form).get("titulo").trim();
  if (!titulo) return;
  try {
    mostrarErro("");
    const criada = await obterJson("/todos", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ title: titulo, completed: false, userId: 1 }),
    });
    // a API de teste devolve sempre id 201: geramos um id local único
    const novoId = Math.max(0, ...tarefas.map((t) => t.id)) + 1;
    tarefas.push({ ...criada, id: novoId });
    salvar();
    desenhar();
    el.form.reset();
  } catch (erro) {
    mostrarErro(`Não foi possível criar a tarefa. ${erro.message}`);
  }
});

async function iniciar() {
  const salvas = lerSalvas();
  try {
    const [usuario, doServidor] = await Promise.all([
      obterJson("/users/1"),
      salvas ? Promise.resolve(salvas) : obterJson("/todos?userId=1"),
    ]);
    el.titulo.textContent = `Quadro de ${usuario.name}`;
    tarefas = salvas ?? doServidor.slice(0, 8);
    salvar();
  } catch (erro) {
    mostrarErro(`Falha ao carregar: ${erro.message}`);
    tarefas = salvas ?? [];
  }
  desenhar();
}

iniciar();
```

As duas requisições partem juntas por causa do `Promise.all`; com a lista já salva, só `/users/1` é buscado. A delegação no `change` serve inclusive para tarefas adicionadas depois. O `catch` de `iniciar` mantém a página utilizável (com a lista salva ou vazia) e o texto da API só entra via `textContent`.
