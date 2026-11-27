---
numero: 2
titulo: HTML5
subtitulo: A planta da casa
---

> [!CONTO] O arquiteto antes do decorador
> Toda cidade começa numa planta. Antes de pintar as paredes (CSS) ou de acender as luzes e abrir as portas automáticas (JavaScript), alguém precisa dizer **onde ficam as paredes, as portas e os cômodos**. Esse alguém é o HTML.
>
> O HTML não decide cor, nem animação, nem regra de negócio. Ele diz *o que cada pedaço do conteúdo é*: isto é um título, aquilo é uma lista, aqui mora um formulário. Quem acerta a planta facilita a vida de todo mundo que vem depois: o CSS, o JavaScript, o leitor de tela e até o robô do Google.

## O que você vai conquistar

- Montar o esqueleto de um documento HTML5 sem consultar a cola.
- Usar elementos, atributos, links, imagens, listas e tabelas do jeito certo.
- Construir formulários completos, com os campos e as validações nativas do navegador.
- Trocar "sopa de `div`" por HTML semântico.
- Acertar o básico de acessibilidade e SEO, que o mercado cobra e quase ninguém ensina.

## O esqueleto de todo documento HTML5

**HTML** (*HyperText Markup Language*) é uma linguagem de **marcação**: você envolve o conteúdo com *etiquetas* (tags) que dão significado a ele. Não é uma linguagem de programação, pois não tem variáveis nem `if`. É a estrutura do documento.

Todo documento HTML5 começa assim:

```html
<!DOCTYPE html>
<html lang="pt-BR">
<head>
  <meta charset="UTF-8">
  <meta name="viewport" content="width=device-width, initial-scale=1.0">
  <title>Taverna do Javali Dourado</title>
</head>
<body>
  <h1>Bem-vindo, viajante!</h1>
  <p>O fogo está aceso e a mesa do canto está livre.</p>
</body>
</html>
```

Peça por peça:

| Trecho | Para que serve |
|---|---|
| `<!DOCTYPE html>` | Avisa o navegador para usar o modo moderno ("standards mode"). Sem ele, o navegador entra em *quirks mode* e imita bugs de navegadores antigos. |
| `<html lang="pt-BR">` | Raiz do documento. O `lang` informa o idioma a leitores de tela, tradutores e buscadores. |
| `<head>` | Metadados: informações **sobre** a página. Nada aqui aparece na tela, exceto o `<title>` na aba do navegador. |
| `<meta charset="UTF-8">` | Codificação de caracteres. Sem ela, "ação" vira "aÃ§Ã£o". |
| `<meta name="viewport" ...>` | Faz a página se ajustar à largura do celular. Sem ela, o celular finge ser um desktop e encolhe tudo. |
| `<title>` | Texto da aba, dos favoritos e do resultado no Google. |
| `<body>` | Tudo o que o usuário vê: o conteúdo da página. |

> [!DICA] Decore o esqueleto, mas não digite
> Em editores como o VS Code, digitar `!` e apertar `Tab` gera o esqueleto completo (atalho do Emmet). Entender cada linha importa; digitar tudo à mão, não.

## Tags, elementos e atributos

Um **elemento** é composto por uma tag de abertura, o conteúdo e uma tag de fechamento:

```html
<p>Conteúdo do parágrafo</p>
```

Alguns elementos não têm conteúdo nem tag de fechamento. Os guias populares os chamam de "autofechados", mas o nome oficial é **elementos vazios** (*void elements*). Os mais comuns: `<img>`, `<br>`, `<hr>`, `<input>`, `<meta>` e `<link>`.

### Títulos, parágrafos e destaques

```html
<h1>Crônicas de Eldoria</h1>
<h2>Ato I: A chegada à vila</h2>
<h3>O mercador do portão norte</h3>

<p>O portão range.<br>Ninguém na vila ousa olhar para trás.</p>

<p>O mapa é a <strong>única pista confiável</strong>, mas o mercador
  jura, com <em>muita</em> ênfase, que ele mente.</p>
```

Regras de ouro dos títulos, de `<h1>` a `<h6>`:

- Use **um** `<h1>` por página, que descreve o assunto principal.
- Não pule níveis (de `<h2>` direto para `<h4>`). Os títulos formam o **índice** da página, e é por ele que leitores de tela navegam.
- Escolha o nível pelo **significado**, não pelo tamanho da fonte. Tamanho é assunto do CSS.

Pelo mesmo motivo, prefira `<strong>` e `<em>` (importância e ênfase) a `<b>` e `<i>` (apenas visual).

### Atributos

**Atributos** dão informações extras ao elemento. Ficam na tag de abertura, no formato `nome="valor"`:

```html
<a href="/bestiario.html" title="Catálogo de criaturas do reino">Bestiário</a>

<!-- Atributos booleanos: a simples presença já vale "verdadeiro" -->
<button type="button" disabled>Poção esgotada</button>
```

Alguns atributos valem para **qualquer** elemento (atributos globais): `id`, `class`, `lang`, `title`, `hidden` e a família `data-*`, que guarda dados customizados para o JavaScript:

```html
<button data-usuario-id="42">Excluir</button>
<!-- No JS: botao.dataset.usuarioId  ->  "42" -->
```

## Links e imagens

Links são criados com a tag `<a>` (de *anchor*, âncora) e imagens com `<img>`:

```html
<!-- Link externo, em nova aba -->
<a href="https://html.spec.whatwg.org" target="_blank"
   rel="noopener noreferrer">Ler a especificação oficial</a>

<!-- Link interno: salta para o elemento com id="bestiario" -->
<a href="#bestiario">Ir para o bestiário</a>

<!-- Link para outra página do mesmo site (caminho relativo) -->
<a href="/regras-da-taverna.html">Regras da taverna</a>

<!-- Imagem com texto alternativo e dimensões -->
<img src="mapa-eldoria.png" alt="Mapa de Eldoria: floresta ao norte"
     width="320" height="200" loading="lazy">
```

O que importa em cada um:

- `target="_blank"` abre uma nova aba. Combine com `rel="noopener noreferrer"` para que a página aberta não tenha acesso à sua (navegadores modernos já protegem por padrão, mas o hábito é bom e inofensivo).
- **`alt` é obrigatório** em toda imagem. Ele é lido por leitores de tela e aparece se a imagem falhar. Imagem puramente decorativa leva `alt=""` (vazio, de propósito), para ser ignorada.
- `width` e `height` reservam o espaço antes da imagem carregar, evitando que o texto "pule" na tela.
- `loading="lazy"` adia o carregamento de imagens fora da tela.

> [!CUIDADO] alt não é lugar de palavra-chave
> `alt="foto"` ou `alt="comprar notebook barato melhor preço"` são ruins. Descreva o que a imagem *comunica*, em uma frase curta, como se estivesse contando por telefone para alguém que não pode vê-la.

## Listas

O HTML tem listas **não ordenadas** (`<ul>`, com marcadores), **ordenadas** (`<ol>`, numeradas) e itens (`<li>`):

```html
<h3>Itens da mochila</h3>
<ul>
  <li>Corda de quinze metros</li>
  <li>Três tochas</li>
  <li>Poção de cura</li>
</ul>

<h3>Como preparar uma poção de cura</h3>
<ol>
  <li>Ferva a água da nascente</li>
  <li>Junte três folhas de erva-lunar</li>
  <li>Mexa no sentido horário por um minuto</li>
</ol>
```

Use `<ol>` quando a **ordem importa** (receita, ranking, passo a passo) e `<ul>` quando não importa. Listas podem ser aninhadas: o `<ul>` interno vai **dentro** de um `<li>`, nunca solto entre eles. E um detalhe que você verá no Capítulo 3: menus de navegação quase sempre são listas estilizadas.

## Containers genéricos: div e span

Às vezes você só precisa agrupar elementos para estilizar ou manipular o grupo. Para isso existem dois "sacos" sem significado nenhum:

| Elemento | Tipo | Comportamento |
|---|---|---|
| `<div>` | bloco (*block-level*) | ocupa a linha inteira; empilha na vertical |
| `<span>` | em linha (*inline*) | ocupa só o espaço do conteúdo; flui junto com o texto |

```html
<div class="pergaminho">
  <h3>Aviso da Guilda</h3>
  <p>A div reúne o título e o texto num único bloco.</p>
</div>

<p>Estado da ponte: <span class="ponte-aberta">ABERTA</span></p>
```

> [!DICA] Divitis é um mal silencioso
> Páginas feitas só de `<div>` funcionam, mas não *dizem nada* a navegadores, buscadores e leitores de tela. Antes de escrever `<div>`, pergunte-se: existe um elemento com significado para isto? (`<nav>`, `<ul>`, `<button>`, `<article>`…) Use `<div>` e `<span>` quando **nenhum** elemento semântico servir.

## Identificadores: class e id

Os atributos `class` e `id` são as "etiquetas de nome" que o CSS e o JavaScript usam para encontrar elementos.

| Atributo | Para quê | Unicidade | Seleção no CSS |
|---|---|---|---|
| `class` | agrupar elementos com o mesmo estilo/comportamento | pode repetir à vontade | `.minha-classe { }` |
| `id` | identificar **um** elemento específico | **único** na página | `#meu-id { }` |

```html
<!-- Classes: vários elementos; um elemento pode ter várias classes -->
<button class="acao acao-perigo" type="button">Abandonar missão</button>
<button class="acao acao-neutra" type="button">Voltar ao mapa</button>

<!-- ID: elemento único -->
<section id="quadro-de-missoes">
  <h2>Quadro de Missões</h2>
</section>
```

Convenção de mercado: nomes em `kebab-case` (`acao-perigo`, não `acaoPerigo`), descrevendo **função** e não aparência (`.alerta-erro`, não `.vermelho`; amanhã o erro pode ser laranja).

Os `id`s também têm usos fora do estilo: servem de destino para links internos (`href="#id"`) e fazem o par com `<label for="id">` nos formulários. No dia a dia de CSS, porém, prefira **classes**; deixe o `id` para esses casos.

## Tabelas

Tabelas exibem **dados tabulares**, aqueles que fazem sentido em linhas e colunas. Nunca use tabela para montar o layout da página (isso era moda nos anos 90, e os leitores de tela ainda sofrem com os sobreviventes).

```html
<table>
  <caption>Poções à venda na loja do alquimista</caption>
  <thead>
    <tr>
      <th scope="col">Poção</th>
      <th scope="col">Efeito</th>
      <th scope="col">Preço (moedas)</th>
    </tr>
  </thead>
  <tbody>
    <tr>
      <td>Cura menor</td>
      <td>Recupera 20 pontos de vida</td>
      <td>15</td>
    </tr>
    <tr>
      <td>Passo veloz</td>
      <td>Dobra a velocidade por um minuto</td>
      <td>40</td>
    </tr>
  </tbody>
</table>
```

| Elemento | Papel |
|---|---|
| `<table>` | a tabela inteira |
| `<caption>` | título da tabela (acessibilidade e contexto) |
| `<thead>`, `<tbody>`, `<tfoot>` | cabeçalho, corpo e rodapé |
| `<tr>` | uma linha (*table row*) |
| `<th>` | célula de **cabeçalho** (`scope="col"` ou `"row"` diz a quem ele se refere) |
| `<td>` | célula de **dado** |

Guarde esta tabela na memória: no Capítulo 11, o Angular vai gerar as linhas `<tr>` sozinho, a partir de uma lista vinda da API.

## Formulários, inputs e buttons

O formulário é o canal por onde o usuário **fala com o sistema**. O elemento `<form>` agrupa os campos; cada campo coleta um dado:

```html
<form action="/api/usuarios" method="POST">

  <div class="campo">
    <label for="nome">Nome de aventureiro:</label>
    <input type="text" id="nome" name="nome"
           placeholder="Como os bardos cantarão o seu nome" required>
  </div>

  <div class="campo">
    <label for="email">E-mail para o corvo-mensageiro:</label>
    <input type="email" id="email" name="email"
           placeholder="lyra@exemplo.dev" required>
  </div>

  <div class="campo">
    <label for="senha">Palavra-passe:</label>
    <input type="password" id="senha" name="senha"
           minlength="10" required>
  </div>

  <div class="campo">
    <label for="regiao">Região de origem:</label>
    <select id="regiao" name="regiao">
      <option value="planicies">Planícies do Sol</option>
      <option value="montanhas">Montanhas de Ferro</option>
      <option value="costa">Costa das Brumas</option>
    </select>
  </div>

  <fieldset>
    <legend>Estilo de viagem</legend>
    <input type="radio" id="viagem-solo" name="viagem" value="solo" checked>
    <label for="viagem-solo">Solitário</label>
    <input type="radio" id="viagem-grupo" name="viagem" value="grupo">
    <label for="viagem-grupo">Em grupo</label>
  </fieldset>

  <div class="campo">
    <label for="lenda">Conte a sua lenda:</label>
    <textarea id="lenda" name="lenda" rows="4" maxlength="300"></textarea>
  </div>

  <div class="campo">
    <input type="checkbox" id="codigo" name="codigo" required>
    <label for="codigo">Aceito o código de conduta da Guilda</label>
  </div>

  <button type="submit">Cadastrar</button>
  <button type="reset">Limpar campos</button>
</form>
```

### Os três atributos que fazem o formulário funcionar

- **`<label for="x">` + `<input id="x">`**: o par que liga o texto ao campo. Clicar no texto foca o campo, e o leitor de tela anuncia o que o campo pede. Placeholder **não** substitui label: ele some quando o usuário digita.
- **`name`**: é o *nome do dado* que viaja até o servidor. Sem `name`, o campo não é enviado.
- **`type`**: define o comportamento do `<input>`.

### Tipos de input que você vai usar

| `type` | Comportamento |
|---|---|
| `text`, `email`, `password`, `tel`, `url` | texto, com teclado e validação adequados (`email` exige formato `a@b`) |
| `number` | número, com `min`, `max` e `step` |
| `date`, `time` | seletores nativos de data e hora |
| `checkbox` | liga/desliga independente |
| `radio` | escolha **única** dentro do grupo; todos os rádios do grupo compartilham o mesmo `name` |
| `hidden` | dado invisível, enviado junto |
| `file` | upload de arquivo |

### Validação nativa

O navegador valida **antes de enviar** com `required`, `minlength`/`maxlength`, `min`/`max`, `pattern` (expressão regular) e o próprio `type`. Dá mensagens prontas, sem uma linha de JavaScript.

### Botões

Dentro de um `<form>`, o `<button>` sem `type` se comporta como `submit`! Seja explícito: `type="submit"` envia, `type="reset"` limpa e `type="button"` não faz nada sozinho (é o que você usa para botões que só disparam JavaScript).

### O que acontece no "Cadastrar"

Ao enviar, o navegador monta pares `nome=valor` (`nome=Lyra+Ventobravo&email=lyra%40exemplo.dev&...`) e faz uma requisição `POST` para o endereço do `action`, recarregando a página com a resposta. Em aplicações Angular, esse recarregamento não acontece: o framework intercepta o envio e chama a API por conta própria (Capítulos 14 e 16). Mas **todos** os conceitos acima (`name`, `type`, validação, `label`) continuam valendo.

> [!CUIDADO] Validação do navegador não é segurança
> Qualquer pessoa pode abrir as DevTools, remover o `required` e enviar o que quiser. Validação no HTML melhora a **experiência**; a validação que protege o sistema é a do **servidor** (você vai montá-la no C# a partir do Capítulo 21).

> [!ROSETA] Pedra de Roseta: o formulário e o endpoint
> O que você escreve no HTML tem um par exato no backend:
>
> | Mundo HTML | Mundo C#/.NET |
> |---|---|
> | `<form action="/api/usuarios" method="POST">` | método com `[HttpPost]` no `UsuariosController` |
> | `name="nome"`, `name="email"` | propriedades `Nome` e `Email` do DTO `CriarUsuarioDto` (o *model binding* casa os nomes, ignorando maiúsculas) |
> | `required`, `minlength` | `[Required]`, `[MinLength]` ou regras de validação no servidor |
>
> Formulários HTML puros enviam dados no formato `application/x-www-form-urlencoded` (no C#, `[FromForm]`). Já uma aplicação Angular manda **JSON** (`[FromBody]`, que é o padrão em APIs). O DTO é o mesmo; o formato do corpo é que muda.

## HTML semântico

Hoje você sabe construir uma página inteira com `<div>`. O HTML5 trouxe elementos que dizem o **papel** de cada região, e é isso que separa uma planta bem desenhada de um galpão vazio:

| Elemento | Significado |
|---|---|
| `<header>` | cabeçalho da página (ou de uma seção/artigo): logotipo, título, navegação |
| `<nav>` | bloco de navegação **principal** (menus) |
| `<main>` | o conteúdo principal; **um** por página |
| `<section>` | agrupamento temático de conteúdo, normalmente com um título |
| `<article>` | conteúdo independente, que faria sentido sozinho (post, notícia, card de produto) |
| `<aside>` | conteúdo relacionado, mas secundário (barra lateral, "sobre o autor") |
| `<footer>` | rodapé (da página ou de uma seção) |
| `<figure>` / `<figcaption>` | imagem, gráfico ou código com legenda |
| `<time datetime="...">` | data/hora legível por máquinas |

Uma página semântica completa:

```html
<!DOCTYPE html>
<html lang="pt-BR">
<head>
  <meta charset="UTF-8">
  <meta name="viewport" content="width=device-width, initial-scale=1.0">
  <title>Gazeta de Eldoria</title>
</head>
<body>
  <header>
    <h1>Gazeta de Eldoria</h1>
    <nav>
      <ul>
        <li><a href="#noticias">Notícias</a></li>
        <li><a href="#mercado">Mercado</a></li>
        <li><a href="#expediente">Expediente</a></li>
      </ul>
    </nav>
  </header>

  <main>
    <section id="noticias">
      <h2>Últimas do Reino</h2>
      <article>
        <h3>Ponte do Norte é reaberta após o desabamento</h3>
        <p>Publicado em
          <time datetime="2026-09-03">3 de setembro de 2026</time></p>
        <figure>
          <img src="ponte.jpg" alt="Ponte de pedra sobre um rio caudaloso"
               width="400" height="250">
          <figcaption>A Ponte do Norte ao amanhecer.</figcaption>
        </figure>
        <p>Os pedreiros da Guilda concluíram o reparo em apenas três dias.</p>
      </article>
    </section>
  </main>

  <aside id="mercado">
    <h2>Aviso do mercado</h2>
    <p>Poções de cura em promoção até o fim da lua cheia.</p>
  </aside>

  <footer id="expediente">
    <p>© 2026 Gazeta de Eldoria. Impressa com tinta de lula.</p>
  </footer>
</body>
</html>
```

Por que isso paga o aluguel?

- **Acessibilidade**: leitores de tela listam as regiões (`navegação`, `principal`, `rodapé`) e deixam o usuário pular direto para onde quer.
- **SEO**: buscadores entendem o que é conteúdo principal e o que é enfeite.
- **Manutenção**: ler `<nav>` diz mais do que `<div class="div-3">`.

> [!DICA] O teste do "e se o CSS sumisse?"
> Desligue o CSS mentalmente (ou de verdade, nas DevTools). A página ainda faz sentido? Títulos em ordem, listas como listas, formulário com labels? Se sim, sua planta está boa. Esse mesmo teste vai guiar seus componentes Angular: o template HTML que você escreve lá é **este** HTML.

## Acessibilidade e SEO: o mínimo que o mercado cobra

Muita gente usa leitor de tela ou navega só pelo teclado (por deficiência, por uma lesão temporária ou por simples preferência). Acessibilidade não é luxo, é requisito (e, em muitos contextos, obrigação legal). O mínimo viável:

- **Teclado**: toda ação precisa funcionar sem mouse. Use `<button>` e `<a>` de verdade; eles já recebem foco (`Tab`) e respondem a `Enter`. Um `<div onclick>` não faz nada disso.
- **Labels** em todo campo; **`alt`** em toda imagem; **`lang`** no `<html>`.
- **Contraste**: texto normal pede razão de contraste de pelo menos **4,5:1** com o fundo (critério AA das diretrizes WCAG). Ferramentas como o painel de acessibilidade das DevTools e o Lighthouse medem isso.
- **ARIA com moderação**: os atributos `aria-*` complementam o HTML quando não há elemento nativo adequado (por exemplo, `aria-label="Fechar"` num botão que só tem um ícone). A primeira regra do ARIA: *se existe um elemento nativo para isso, use-o.*

Para SEO básico, três itens resolvem a maior parte:

```html
<title>Cadastro de Usuários | Guilda</title>
<meta name="description"
      content="Cadastre e gerencie os usuários da Guilda em poucos cliques.">
<!-- E uma hierarquia de títulos (h1, h2, h3...) coerente no <body> -->
```

O `<title>` deve ser curto, único por página e descritivo (algo em torno de 50 a 60 caracteres costuma aparecer inteiro nos resultados de busca). A `description` é o texto que costuma aparecer abaixo dele.

> [!DICA] Auditoria de 30 segundos
> Abra as DevTools do Chrome ou do Edge, aba **Lighthouse**, e rode a auditoria de *Accessibility* e *SEO* em qualquer página sua. Ele devolve uma lista objetiva do que consertar, e é o jeito mais rápido de criar o hábito.

## Missões práticas

> [!MISSAO] Missão 2.1 — A ficha do herói
> Crie o arquivo `ficha.html` do zero (sem copiar), contendo:
>
> 1. O esqueleto HTML5 completo, com idioma `pt-BR`, charset, viewport e `<title>`.
> 2. Um `<h1>` com o nome do seu personagem e dois `<h2>`: "Atributos" e "Equipamentos".
> 3. Sob "Atributos", uma lista não ordenada com pelo menos 4 itens (força, destreza, etc.); sob "Equipamentos", uma lista **ordenada** pela prioridade de uso.
> 4. Uma imagem com `alt` descritivo e `width`/`height`, e um link que abre em nova aba com `rel="noopener noreferrer"`.
>
> **Quando terminar:** a página abre no navegador, a ordem dos títulos é h1 → h2, e a imagem tem `alt` não vazio. *Gabarito no Apêndice D.*

> [!MISSAO] Missão 2.2 — O quadro de aventureiros
> Monte uma tabela de usuários com as colunas **ID**, **Nome**, **E-mail** e **Ativo** (Sim/Não), com pelo menos 4 linhas. Use `<caption>`, `<thead>`, `<tbody>` e `scope="col"` nos cabeçalhos.
>
> **Quando terminar:** a tabela tem legenda, todo `<th>` tem `scope`, e nenhuma célula de dado usa `<th>`. *Gabarito no Apêndice D.*

> [!MISSAO] Missão 2.3 — O portal da Guilda (desafio do chefe)
> Construa `guilda.html`, uma página **semântica** com:
>
> - `<header>` com título e `<nav>` (3 links âncora), `<main>` com duas `<section>`, `<aside>` e `<footer>`;
> - Na primeira seção, um `<article>` descrevendo a Guilda, com `<time datetime>`;
> - Na segunda, um formulário de recrutamento: nome (`text`, obrigatório), e-mail (`email`, obrigatório), idade (`number`, entre 16 e 99), classe do personagem (grupo de `radio` dentro de `<fieldset>` com `<legend>`: Guerreiro, Mago, Ladino), motivação (`textarea`, máx. 200 caracteres), aceite dos termos (`checkbox`, obrigatório) e botões enviar e limpar.
>
> **Quando terminar:** (1) todo campo tem `label` associado por `for`/`id`; (2) o navegador bloqueia o envio com campos obrigatórios vazios; (3) dá para preencher e enviar o formulário usando **só o teclado**; (4) a auditoria de Accessibility do Lighthouse não aponta labels ou alts faltando. *Gabarito no Apêndice D.*

> [!LOOT] Loot do Capítulo 2
> - Todo documento HTML5 tem `<!DOCTYPE html>`, `<html lang>`, `<head>` (charset, viewport, title) e `<body>`.
> - Elementos têm tags de abertura/fechamento; os **vazios** (`img`, `br`, `input`, `meta`) não fecham. Atributos vão na abertura, no formato `nome="valor"`.
> - `class` agrupa e pode repetir; `id` é único. Nomeie pela função, em `kebab-case`.
> - `alt` em toda imagem; `label for` em todo campo; `name` é o que viaja para o servidor; `<button>` sem `type` dentro de form é `submit`.
> - Tabelas são para dados (`caption`, `thead`, `tbody`, `th scope`), nunca para layout.
> - Semântica (`header`, `nav`, `main`, `section`, `article`, `aside`, `footer`) vale mais que dez `div`s: ajuda acessibilidade, SEO e manutenção.
> - Validação no HTML é conforto; segurança é no servidor.
>
> **Perguntas de revisão**
> 1. Qual a diferença entre `<section>` e `<article>`? Dê um exemplo de cada.
> 2. Por que `placeholder` não substitui `<label>`?
> 3. Se um campo do formulário não tiver o atributo `name`, o que acontece ao enviar?

## Gabarito

### Missão 2.1

```html
<!DOCTYPE html>
<html lang="pt-BR">
<head>
  <meta charset="UTF-8">
  <meta name="viewport" content="width=device-width, initial-scale=1.0">
  <title>Ficha do Herói</title>
</head>
<body>
  <h1>Aragorn, o Montanhista</h1>
  <img src="aragorn.png" alt="Guerreiro de capa verde empunhando uma espada"
       width="200" height="200">

  <h2>Atributos</h2>
  <ul>
    <li>Força: 16</li>
    <li>Destreza: 14</li>
    <li>Inteligência: 12</li>
    <li>Carisma: 15</li>
  </ul>

  <h2>Equipamentos</h2>
  <ol>
    <li>Espada longa</li>
    <li>Arco curto</li>
    <li>Poção de cura</li>
  </ol>

  <p>Inspirado em
    <a href="https://pt.wikipedia.org/wiki/Aragorn" target="_blank"
       rel="noopener noreferrer">Aragorn</a>.</p>
</body>
</html>
```

A ordem h1 → h2 está correta e a lista de equipamentos é ordenada (`<ol>`) porque a prioridade importa.

### Missão 2.2

```html
<table>
  <caption>Usuários da Guilda</caption>
  <thead>
    <tr>
      <th scope="col">ID</th>
      <th scope="col">Nome</th>
      <th scope="col">E-mail</th>
      <th scope="col">Ativo</th>
    </tr>
  </thead>
  <tbody>
    <tr><td>7</td><td>Lyra</td><td>lyra@guilda.dev</td><td>Sim</td></tr>
    <tr><td>8</td><td>Brom</td><td>brom@guilda.dev</td><td>Sim</td></tr>
    <tr><td>9</td><td>Isolde</td><td>isolde@guilda.dev</td><td>Não</td></tr>
    <tr><td>10</td><td>Tarin</td><td>tarin@guilda.dev</td><td>Sim</td></tr>
  </tbody>
</table>
```

Só `<th>` nos cabeçalhos, só `<td>` nos dados.

### Missão 2.3

```html
<!DOCTYPE html>
<html lang="pt-BR">
<head>
  <meta charset="UTF-8">
  <meta name="viewport" content="width=device-width, initial-scale=1.0">
  <title>Portal da Guilda | Recrutamento</title>
  <meta name="description" content="Conheça a Guilda e candidate-se.">
</head>
<body>
  <header>
    <h1>Portal da Guilda</h1>
    <nav>
      <ul>
        <li><a href="#sobre">Sobre</a></li>
        <li><a href="#recrutamento">Recrutamento</a></li>
        <li><a href="#rodape">Contato</a></li>
      </ul>
    </nav>
  </header>

  <main>
    <section id="sobre">
      <h2>Sobre a Guilda</h2>
      <article>
        <h3>Fundação</h3>
        <p>Fundada em <time datetime="2026-01-10">10 de janeiro de 2026</time>
          para reunir os melhores aventureiros do reino.</p>
      </article>
    </section>

    <section id="recrutamento">
      <h2>Recrutamento</h2>
      <form action="/api/recrutamento" method="POST">
        <div>
          <label for="nome">Nome:</label>
          <input type="text" id="nome" name="nome" required>
        </div>
        <div>
          <label for="email">E-mail:</label>
          <input type="email" id="email" name="email" required>
        </div>
        <div>
          <label for="idade">Idade:</label>
          <input type="number" id="idade" name="idade" min="16" max="99">
        </div>
        <fieldset>
          <legend>Classe</legend>
          <input type="radio" id="c-guerreiro" name="classe"
                 value="guerreiro" checked>
          <label for="c-guerreiro">Guerreiro</label>
          <input type="radio" id="c-mago" name="classe" value="mago">
          <label for="c-mago">Mago</label>
          <input type="radio" id="c-ladino" name="classe" value="ladino">
          <label for="c-ladino">Ladino</label>
        </fieldset>
        <div>
          <label for="motivacao">Motivação:</label>
          <textarea id="motivacao" name="motivacao" rows="4"
                    maxlength="200"></textarea>
        </div>
        <div>
          <input type="checkbox" id="termos" name="termos" required>
          <label for="termos">Aceito os termos</label>
        </div>
        <button type="submit">Enviar</button>
        <button type="reset">Limpar</button>
      </form>
    </section>
  </main>

  <aside>
    <h2>Você sabia?</h2>
    <p>A Guilda já cumpriu mais de mil missões.</p>
  </aside>

  <footer id="rodape">
    <p>Contato: guilda@exemplo.dev</p>
  </footer>
</body>
</html>
```

Os três rádios compartilham `name="classe"` (é isso que os torna um grupo de escolha única). Cada `label for` aponta para um `id` único.
