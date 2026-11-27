---
numero: 9
titulo: Componentes, Templates e Bindings
subtitulo: As oficinas da cidade
---

> [!CONTO] As oficinas da cidade
> Você cruzou os portões e agora caminha pelas ruas da Cidade de Angular. Cada porta que vê é uma **oficina**. Na vitrine (o **template**) o cliente enxerga o que interessa; no balcão e no estoque (a **classe**) fica a lógica e a mercadoria; a decoração (os **estilos**) é só daquela loja; e uma placa sobre a porta (o **selector**) diz como chamá-la.
>
> A cidade inteira é uma árvore de oficinas: bairros contêm ruas, ruas contêm lojas. Entre elas, a regra de trânsito é simples: **os pedidos descem** (dados vão do pai para o filho) e **os recados sobem** (eventos vão do filho para o pai). Dominar oficinas e trânsito é dominar o Angular.

## O que você vai conquistar

- Criar componentes com `@Component` e usá-los em templates pelo `selector`.
- Exibir dados com interpolação e conectá-los ao DOM com property, event e two-way binding.
- Passar dados entre componentes com `@Input`/`@Output` e com `input()`/`output()`.
- Usar template reference variables e os primeiros signals (`signal`, `computed`, `effect`).
- Isolar o visual de cada componente com encapsulamento e `:host`.

## O que é um componente

Um **componente** é o bloco fundamental do Angular. Ele une quatro coisas: uma **classe** TypeScript (dados e comportamento), um **template** HTML (o visual), **estilos** opcionais e **metadados** no decorator `@Component` (o que você conheceu no Capítulo 7). Cada componente vira uma tag HTML nova, definida pelo seu `selector`.

### Estilo clássico (o que tutoriais e projetos legados usam)

```ts
// src/app/features/produtos/produto-destaque.component.ts (clássico)
import { Component } from '@angular/core';

@Component({
  selector: 'app-produto-destaque',
  templateUrl: './produto-destaque.component.html',
  styleUrls: ['./produto-destaque.component.css'],
  // Angular 19 ou superior: acrescente standalone: false
})
export class ProdutoDestaqueComponent {
  nome = 'Elmo de Ferro Negro';
  preco = 1890;
}
```

No estilo clássico, o componente precisa constar no `declarations` de um NgModule (Capítulo 8) e só enxerga o que esse módulo importa. O `CommonModule` (já incluído pelo `BrowserModule` no módulo raiz) traz `*ngIf`, `*ngFor` e os pipes.

### Estilo moderno (o que o Angular recomenda hoje)

```ts
// src/app/features/produtos/produto-destaque.component.ts (moderno)
import { Component } from '@angular/core';
import { CurrencyPipe } from '@angular/common';

@Component({
  selector: 'app-produto-destaque',
  imports: [CurrencyPipe], // standalone: declara o que o template usa
  templateUrl: './produto-destaque.component.html',
  styleUrl: './produto-destaque.component.css',
})
export class ProdutoDestaqueComponent {
  protected readonly nome = 'Elmo de Ferro Negro';
  protected readonly preco = 1890;
}
```

O componente é *standalone*: não precisa de módulo e lista no próprio `imports` o que o seu template usa (aqui, o pipe `currency`). Os membros usados só pelo template podem ser `protected`: o template os lê, mas o código externo não. O template é o mesmo nos dois estilos:

```html
<!-- src/app/features/produtos/produto-destaque.component.html -->
<article class="destaque">
  <h2>{{ nome }}</h2>
  <p>Valor: {{ preco | currency:'BRL' }}</p>
</article>
```

Para usar o componente em outro template, escreva a tag: `<app-produto-destaque />`. A diferença de `styleUrl` (um arquivo) e `styleUrls` (uma lista) é só de versão: ambos funcionam, e o singular é o que o CLI gera hoje. Repare no `| currency:'BRL'`: é um **pipe**, que formata o valor sem alterá-lo (o Capítulo 11 cuida deles).

O componente raiz, `<app-root>`, contém outros componentes, que contêm outros, formando a **árvore de componentes** que você vê nas Angular DevTools. Gere cada oficina com o CLI (`ng generate component features/produtos/produto-destaque`, Capítulo 8): o `selector` ganha o prefixo do projeto (`app-`) e fica em `kebab-case`, como toda tag HTML personalizada.

> [!DICA] Uma oficina, uma responsabilidade
> Se o template passa de umas cem linhas, ou se você copia o mesmo trecho de HTML em dois lugares, está na hora de extrair um componente. Componentes pequenos, com nome claro e entradas explícitas, são fáceis de testar e de reaproveitar. É a mesma regra do Clean Code para funções, aplicada ao visual.

> [!CUIDADO] `currency` e o idioma da aplicação
> Por padrão o Angular formata em inglês dos Estados Unidos, e `1890 | currency:'BRL'` aparece como `R$1,890.00`. Para o formato brasileiro (`R$ 1.890,00`), registre os dados do idioma e informe o `LOCALE_ID`:
>
> ```ts
> // src/app/app.config.ts (trecho)
> import { ApplicationConfig, LOCALE_ID } from '@angular/core';
> import { registerLocaleData } from '@angular/common';
> import localePt from '@angular/common/locales/pt';
>
> registerLocaleData(localePt); // dados de formatação do pt-BR
>
> export const appConfig: ApplicationConfig = {
>   providers: [{ provide: LOCALE_ID, useValue: 'pt-BR' }],
> };
> ```

## Templates e interpolação

O **template** é HTML com superpoderes. A **interpolação** `{{ expressão }}` avalia uma expressão da classe e imprime o resultado como texto:

```html
<h1>{{ titulo }}</h1>
<p>{{ usuario.nome }} tem {{ idade + 1 }} anos no ano que vem.</p>
<p>{{ ativo ? 'Ativo' : 'Inativo' }} | {{ usuario.email?.toLowerCase() }}</p>
<p>Total: {{ calcularTotal() }}</p>
```

Uma expressão de template é um subconjunto enxuto do TypeScript. Cabem acesso a propriedades, operadores, ternário, `?.`, chamadas de método e pipes. **Não cabem** atribuições (`x = 1`), `new`, encadeamento com `;` e incrementos (`x++`), e não há acesso a globais como `window`. Duas consequências práticas. Primeira: o Angular reavalia as expressões a cada verificação, então evite métodos pesados no template; guarde o resultado numa propriedade ou num `computed` (mais adiante). Segunda: a interpolação **escapa HTML**. Se `titulo` valer `<b>oi</b>`, a tela mostra o texto literal, e é isso que protege você de XSS (Capítulo 27).

## Property binding

A interpolação cuida de texto. Para ligar um valor a uma **propriedade** de um elemento, usa-se o **property binding**, com colchetes: `[propriedade]="expressão"`.

```html
<button [disabled]="carregando">Salvar</button>
<img [src]="produto.imagemUrl" [alt]="produto.nome">
<li [class.ativo]="usuario.ativo">{{ usuario.nome }}</li>
<div [style.width.px]="largura"></div>
<button [attr.aria-label]="'Excluir ' + usuario.nome">X</button>
```

| Forma | Efeito |
|---|---|
| `[prop]="x"` | define a propriedade do elemento no DOM (`disabled`, `src`, `value`...) |
| `[class.nome]="x"` | liga ou desliga uma classe CSS conforme `x` ser verdadeiro |
| `[style.largura.unidade]="x"` | define um estilo inline, com unidade opcional |
| `[attr.nome]="x"` | define um **atributo** HTML (para os que não têm propriedade, como `aria-*`) |

A pegadinha é conceitual: o HTML tem **atributos** (o que você escreve no código-fonte) e o DOM tem **propriedades** (o estado vivo do elemento). O colchete mexe na propriedade. Por isso o `disabled="false"` do HTML continua desabilitando o botão (para atributos booleanos, a mera presença vale `true`, como você viu no Capítulo 2), enquanto `[disabled]="false"` o habilita. Escrever `src="{{ url }}"` é o mesmo que `[src]="url"`.

## Event binding

O caminho inverso, do template para a classe, usa parênteses: `(evento)="instrução"`. Aqui são permitidas instruções, inclusive atribuições, e o objeto do evento do DOM está disponível como `$event`:

```html
<button (click)="salvar()">Enviar</button>
<button (click)="registrar($event)">Registrar clique</button>
<input #busca (keyup.enter)="buscar(busca.value)" (input)="termo = busca.value">
```

O `(keyup.enter)` é um filtro de teclas: só dispara no `Enter`. No terceiro exemplo, `#busca` é uma *template reference variable* (veremos já já), usada para ler o valor do campo. É o jeito mais simples de ler o que foi digitado: versões mais antigas do Angular recusavam o clássico `$event.target.value` (o `target` do DOM é `EventTarget | null`, sem `value`), e a variável de referência funciona em qualquer versão, sem asserções.

## Two-way binding e FormsModule

Quando o dado precisa ir **e** voltar (o usuário digita, a classe recebe; a classe altera, o campo atualiza), usa-se o *two-way binding*, a "banana na caixa" `[(ngModel)]`:

```html
<input [(ngModel)]="apelido" placeholder="Seu apelido na taverna">
<p>Salve, {{ apelido }}!</p>
```

A sintaxe é açúcar para a combinação dos dois bindings anteriores: `[ngModel]="apelido" (ngModelChange)="apelido = $event"`. O `ngModel` não é do núcleo do Angular: vem do **`FormsModule`**, e sem importá-lo o compilador reclama que `ngModel` não é uma propriedade conhecida de `input`.

```ts
// src/app/features/taverna/boas-vindas.component.ts (moderno)
import { Component, signal } from '@angular/core';
import { FormsModule } from '@angular/forms';

@Component({
  selector: 'app-boas-vindas',
  imports: [FormsModule], // no clássico: imports do NgModule que declara
  template: `
    <input [(ngModel)]="apelido" placeholder="Seu apelido na taverna">
    <p>Salve, {{ apelido() }}!</p>
  `,
})
export class BoasVindasComponent {
  protected readonly apelido = signal('');
}
```

Com a propriedade comum (`apelido = ''`), o template usa `{{ apelido }}`; com um signal, ele é lido como função, `{{ apelido() }}`, e o `[(ngModel)]` aceita o signal diretamente. O `FormsModule` serve aos formulários *template-driven*; os *reactive forms*, mais robustos, são o tema do Capítulo 14.

## Comunicação entre componentes

Componentes são oficinas isoladas, então precisam de canais oficiais de comunicação. O **pai** passa dados ao filho por property binding, e o **filho** avisa o pai emitindo eventos. Com o modelo `Produto`:

```ts
// src/app/features/produtos/produto.ts
export interface Produto {
  id: number;
  nome: string;
  preco: number;
}
```

### Estilo clássico (o que tutoriais e projetos legados usam)

```ts
// src/app/features/produtos/produto-card.component.ts (clássico)
import { Component, EventEmitter, Input, Output } from '@angular/core';
import { Produto } from './produto';

@Component({
  selector: 'app-produto-card',
  templateUrl: './produto-card.component.html',
})
export class ProdutoCardComponent {
  @Input({ required: true }) produto!: Produto; // dado que desce
  @Output() comprar = new EventEmitter<Produto>(); // recado que sobe

  onComprar(): void {
    this.comprar.emit(this.produto);
  }
}
```

O `@Input()` marca uma propriedade como aceitando valores do pai (`required: true` faz o compilador exigir o binding). O `@Output()` expõe um `EventEmitter<T>`, e `emit()` dispara o evento. O `!` em `produto!` diz ao compilador que o Angular vai preencher a propriedade, tema do Capítulo 6.

### Estilo moderno (o que o Angular recomenda hoje)

```ts
// src/app/features/produtos/produto-card.component.ts (moderno)
import { Component, input, output } from '@angular/core';
import { CurrencyPipe } from '@angular/common';
import { Produto } from './produto';

@Component({
  selector: 'app-produto-card',
  imports: [CurrencyPipe],
  templateUrl: './produto-card.component.html',
})
export class ProdutoCardComponent {
  produto = input.required<Produto>(); // um signal somente leitura
  comprar = output<Produto>();

  protected onComprar(): void {
    this.comprar.emit(this.produto());
  }
}
```

As funções `input()` e `output()` substituem os decorators. A diferença prática: `input` devolve um **signal**, lido com parênteses (`this.produto()`), o que permite derivar valores com `computed` quando o pai mudar o dado. O template do filho muda de acordo:

```html
<!-- produto-card.component.html (moderno; no clássico: produto.nome) -->
<h3>{{ produto().nome }}</h3>
<p>{{ produto().preco | currency:'BRL' }}</p>
<button (click)="onComprar()">Comprar</button>
```

O pai conecta os dois canais no template, com `[entrada]` e `(saída)`:

```html
<!-- produto-lista.component.html -->
@for (p of produtos; track p.id) {
  <app-produto-card [produto]="p" (comprar)="adicionar($event)" />
}
```

O `$event` de um `@Output` é **o valor emitido** (aqui, o `Produto`), não um evento do DOM. O `@for` é o controle de fluxo moderno; no estilo clássico, seria `<app-produto-card *ngFor="let p of produtos" ...>` (o Capítulo 11 aprofunda os dois).

> [!DICA] Dados descem, eventos sobem
> Um componente filho **nunca altera** o que recebeu por `@Input`: ele emite um evento e o pai decide o que fazer. Esse fluxo de mão única torna fácil descobrir quem mudou o quê. Evite nomes de `@Output` iguais a eventos nativos (`click`, `change`) e prefixos `on`. Para dois sentidos num componente próprio, existe ainda o `model()`, que cria um input editável pelo filho e permite `[(valor)]` no pai.

## Template reference variables

Uma **template reference variable** dá um nome a um elemento do próprio template, com `#nome`, e a deixa disponível em qualquer ponto *daquele* template:

```html
<input #busca type="text" placeholder="Buscar">
<button (click)="busca.focus()">Focar</button>
<button (click)="buscar(busca.value)">Buscar</button>
```

Aqui `busca` é o elemento `HTMLInputElement`, com todas as suas propriedades e métodos. A variável pode referenciar também um componente filho (`<app-produto-card #card />` dá acesso aos membros públicos dele) ou uma diretiva exportada, como `#f="ngForm"` no Capítulo 14. Para alcançar um elemento a partir da *classe*, existe o `@ViewChild`, que vem junto do ciclo de vida (Capítulo 10).

## Signals: uma introdução

Até agora, o estado dos componentes foram propriedades comuns. O Angular moderno prefere **signals**: valores reativos que *avisam* quem os lê quando mudam. Assim, o framework sabe exatamente quais pedaços do template precisam ser redesenhados.

```ts
// src/app/features/produtos/produto-lista.component.ts (moderno)
import { Component, computed, effect, signal } from '@angular/core';
import { Produto } from './produto';
import { ProdutoCardComponent } from './produto-card.component';

@Component({
  selector: 'app-produto-lista',
  imports: [ProdutoCardComponent],
  templateUrl: './produto-lista.component.html',
})
export class ProdutoListaComponent {
  protected readonly produtos: Produto[] = [
    { id: 1, nome: 'Poção de Cura', preco: 25 },
    { id: 2, nome: 'Adaga de Aço', preco: 120 },
  ];
  protected readonly carrinho = signal<Produto[]>([]);
  protected readonly total = computed(() =>
    this.carrinho().reduce((soma, p) => soma + p.preco, 0),
  );

  constructor() {
    // efeito colateral: roda quando um signal lido dentro dele muda
    effect(() => console.log(`Itens no carrinho: ${this.carrinho().length}`));
  }

  protected adicionar(produto: Produto): void {
    this.carrinho.update((itens) => [...itens, produto]); // sem mutar
  }
}
```

Quatro peças de vocabulário resolvem 90% do uso:

| Peça | Papel |
|---|---|
| `signal(valor)` | cria um valor reativo; lê-se chamando `carrinho()` |
| `.set(x)` / `.update(f)` | troca o valor / calcula o novo a partir do antigo |
| `computed(() => ...)` | valor **derivado**, recalculado só quando suas dependências mudam |
| `effect(() => ...)` | executa um efeito colateral (log, sincronizar `localStorage`) |

No template, `{{ total() | currency:'BRL' }}` mostra o total sempre atualizado. Duas regras de ouro. Primeira: signals são comparados por referência, então para listas e objetos **crie um novo** (`[...itens, novo]`) em vez de dar `push`. Segunda: use `computed` para tudo que é derivável, e reserve o `effect` para efeitos externos ao Angular; um `effect` que só copia um signal para outro é um erro de projeto.

> [!CUIDADO] "Mudei a propriedade e a tela não atualizou"
> Em projetos novos, o Angular só redesenha um componente quando algo o avisa: um **evento do template** (`(click)`, `(input)`...), a mudança de um **signal** lido no template, uma mudança de `@Input`, uma emissão do pipe `async` ou um `markForCheck()`. Alterar uma propriedade comum dentro de um `setTimeout` ou do retorno de uma requisição HTTP **não** avisa ninguém: o valor muda na classe, mas o HTML continua velho. Projetos antigos, com `zone.js` e a estratégia clássica, atualizavam tudo automaticamente, e por isso muita gente nem desconfia. A solução moderna é guardar em **signals** o estado que muda com o tempo. O Capítulo 17 trata de estado, e o Capítulo 27, de desempenho.

## Estilos e encapsulamento

Os estilos de um componente valem **só para ele**. Isso se chama *view encapsulation*: por padrão (`Emulated`), o Angular marca cada elemento do componente com um atributo único (algo como `_ngcontent-abc`) e reescreve os seletores CSS para exigir esse atributo. O `.nome { ... }` de um componente não vaza para os outros. Os estilos podem vir de `styleUrl`/`styleUrls` (arquivos), de `styles` (texto no decorator) ou do arquivo global `src/styles.css`, que vale para a aplicação inteira.

```css
/* usuario-item.component.css */
:host {
  display: block;  /* o host é um elemento novo: inline por padrão */
  padding: 0.5rem;
}
:host(.inativo) {
  opacity: 0.5;    /* quando o pai pôs class="inativo" na tag */
}
.nome {
  font-weight: bold; /* só vale dentro deste componente */
}
```

O seletor `:host` (que você viu no Capítulo 3) mira o **elemento do próprio componente**, isto é, a tag `<app-usuario-item>`. Como ela é um elemento desconhecido para o navegador, nasce como `display: inline`, e quase todo componente precisa de um `:host { display: block; }`. O encapsulamento pode ser trocado com `encapsulation: ViewEncapsulation.None` (estilos globais, sem isolamento) ou `ShadowDom` (isolamento nativo do navegador). Evite o `::ng-deep`, que fura o encapsulamento e é considerado legado: prefira expor variáveis CSS (Capítulo 3).

> [!ROSETA] Pedra de Roseta: componentes Angular e componentes Blazor
> O .NET também tem uma UI baseada em componentes, o **Blazor**, escrito em C# e Razor. Neste livro o C# serve JSON (Capítulo 19), mas o espelho ajuda a fixar os conceitos:
>
> | Mundo TS/Angular | Mundo C#/.NET (Blazor) |
> |---|---|
> | `@Component` (classe + template) | componente Razor (`.razor`) |
> | `{{ valor }}` | `@valor` |
> | `[propriedade]="x"` | `propriedade="@x"` |
> | `(click)="salvar()"` | `@onclick="Salvar"` |
> | `[(ngModel)]="nome"` | `@bind="nome"` |
> | `@Input()` / `input()` | `[Parameter]` |
> | `@Output()` / `output()` | `EventCallback<T>` |
> | `#ref` | `@ref` |
> | `@if` / `@for` | `@if` / `@foreach` |
>
> ```csharp
> // trecho do @code { } de um ProdutoCard.razor
> [Parameter, EditorRequired] public Produto Produto { get; set; } = default!;
> [Parameter] public EventCallback<Produto> Comprar { get; set; }
> ```
>
> Em aplicativos de desktop (WPF, MAUI), o bind bidirecional vem do padrão MVVM, com `INotifyPropertyChanged` avisando a tela quando uma propriedade muda: exatamente o papel dos *signals*.

## Missões práticas

> [!MISSAO] Missão 9.1 — A vitrine
> No projeto `guilda-web`, crie (com `ng generate component`) o `ProdutoDestaqueComponent` em `features/produtos`, no estilo moderno. Ele deve ter `nome`, `preco` e `emEstoque` (booleano), e exibir:
>
> 1. o nome e o preço (com o pipe `currency`) por interpolação;
> 2. um botão "Comprar" ligado por `[disabled]` a `emEstoque`;
> 3. um segundo botão que **alterna** `emEstoque` por event binding, e uma classe CSS `esgotado` no `<div>`, ligada com `[class.esgotado]`.
>
> **Quando terminar:** (1) clicar em "Alternar estoque" habilita e desabilita o "Comprar" e muda o visual do cartão; (2) usar `<app-produto-destaque />` no `app.html` funciona; (3) o estilo do `.esgotado` não afeta nenhum outro componente. *Gabarito no Apêndice D.*

> [!MISSAO] Missão 9.2 — O carrinho da guilda
> Construa o par `ProdutoCardComponent` (filho) e `ProdutoListaComponent` (pai), no estilo moderno:
>
> - O filho recebe `produto` por `input.required<Produto>()` e emite `comprar` com `output<Produto>()`.
> - O pai tem uma lista de 3 produtos, renderiza um card para cada (`@for` com `track p.id`), mantém `carrinho` como `signal<Produto[]>` e exibe a **quantidade** de itens e o **total** em reais, ambos derivados com `computed`.
>
> **Quando terminar:** (1) clicar em "Comprar" em um card atualiza a quantidade e o total na hora; (2) o total usa `currency` com `BRL`; (3) o filho não conhece o carrinho, só emite o evento; (4) esquecer o `[produto]` na tag do card gera erro de compilação. *Gabarito no Apêndice D.*

> [!MISSAO] Missão 9.3 — O painel de usuários (desafio do chefe)
> Monte o `PainelUsuariosComponent`, uma tela de usuários em memória, usando o `Usuario` do livro (`id`, `nome`, `email`, `ativo`):
>
> 1. Um formulário (`FormsModule` e `[(ngModel)]`) com nome e e-mail, que adiciona um usuário ativo à lista ao enviar.
> 2. Um campo de busca (`[(ngModel)]` num signal) que filtra a lista por nome, sem diferenciar maiúsculas.
> 3. Um componente filho `UsuarioItemComponent`, com `input.required<Usuario>()` e dois outputs (`alternar`, `excluir`), mostrando nome, e-mail e botões.
> 4. Um contador "N ativos de M" com `computed`, e um `:host(.inativo)` no filho (a classe `inativo` vem do pai, por `[class.inativo]`).
>
> **Quando terminar:** (1) adicionar, alternar, excluir e buscar funcionam; (2) os contadores se atualizam sozinhos; (3) usuários inativos aparecem esmaecidos, com o estilo vindo do próprio filho; (4) nenhum dado do pai é mutado pelo filho. *Gabarito no Apêndice D.*

> [!LOOT] Loot do Capítulo 9
> - Componente = classe + template + estilos + metadados do `@Component`; o `selector` vira uma tag. Clássico: `declarations` num NgModule. Moderno: standalone, com `imports` próprio.
> - `{{ }}` interpola expressões (sem atribuição, `new`, `;`) e escapa HTML. Mantenha o template leve.
> - `[prop]` liga **propriedades** do DOM (e `[class.x]`, `[style.x]`, `[attr.x]`); `(evento)` chama instruções e expõe `$event`.
> - `[(ngModel)]` é `[ngModel]` mais `(ngModelChange)` e exige o `FormsModule`.
> - `@Input`/`@Output` (clássico) ou `input()`/`output()` (moderno): dados descem, eventos sobem. O filho nunca muta o que recebe.
> - `#ref` nomeia um elemento do template. Signals (`signal`, `computed`, `effect`) avisam quem os lê: em projetos novos, use-os para o estado que muda com o tempo.
> - Estilos são encapsulados por componente; `:host` mira a própria tag, que nasce `inline`.
>
> **Perguntas de revisão**
> 1. Qual a diferença entre `[disabled]="x"` e `disabled="x"`? Por que o segundo engana?
> 2. Como o `[(ngModel)]` se desdobra em property e event binding, e que módulo ele exige?
> 3. Por que alterar uma propriedade comum num `setTimeout` pode não atualizar a tela em um projeto novo, e como os signals resolvem isso?

## Gabarito

### Missão 9.1

```ts
// src/app/features/produtos/produto-destaque.component.ts
import { Component } from '@angular/core';
import { CurrencyPipe } from '@angular/common';

@Component({
  selector: 'app-produto-destaque',
  imports: [CurrencyPipe],
  templateUrl: './produto-destaque.component.html',
  styleUrl: './produto-destaque.component.css',
})
export class ProdutoDestaqueComponent {
  protected nome = 'Escudo de Carvalho';
  protected preco = 340;
  protected emEstoque = true;

  protected alternarEstoque(): void {
    this.emEstoque = !this.emEstoque;
  }
}
```

```html
<!-- src/app/features/produtos/produto-destaque.component.html -->
<div class="cartao" [class.esgotado]="!emEstoque">
  <h2>{{ nome }}</h2>
  <p>Valor: {{ preco | currency:'BRL' }}</p>
  <button [disabled]="!emEstoque">Comprar</button>
  <button (click)="alternarEstoque()">Alternar estoque</button>
</div>
```

```css
/* src/app/features/produtos/produto-destaque.component.css */
.cartao { border: 1px solid #888; padding: 1rem; }
.esgotado { opacity: 0.5; }
```

Como o clique acontece no template, o Angular redesenha o componente mesmo com propriedades comuns. O `.esgotado` é encapsulado: só vale nesta oficina.

### Missão 9.2

```ts
// src/app/features/produtos/produto-lista.component.ts
import { Component, computed, signal } from '@angular/core';
import { CurrencyPipe } from '@angular/common';
import { Produto } from './produto';
import { ProdutoCardComponent } from './produto-card.component';

@Component({
  selector: 'app-produto-lista',
  imports: [ProdutoCardComponent, CurrencyPipe],
  templateUrl: './produto-lista.component.html',
})
export class ProdutoListaComponent {
  protected readonly produtos: Produto[] = [
    { id: 1, nome: 'Poção de Cura', preco: 25 },
    { id: 2, nome: 'Adaga de Aço', preco: 120 },
    { id: 3, nome: 'Mapa do Reino', preco: 40 },
  ];
  protected readonly carrinho = signal<Produto[]>([]);
  protected readonly quantidade = computed(() => this.carrinho().length);
  protected readonly total = computed(() =>
    this.carrinho().reduce((soma, p) => soma + p.preco, 0),
  );

  protected adicionar(produto: Produto): void {
    this.carrinho.update((itens) => [...itens, produto]);
  }
}
```

```html
<!-- src/app/features/produtos/produto-lista.component.html -->
@for (p of produtos; track p.id) {
  <app-produto-card [produto]="p" (comprar)="adicionar($event)" />
}
<p>Itens: {{ quantidade() }} | Total: {{ total() | currency:'BRL' }}</p>
```

O `ProdutoCardComponent` é o do capítulo (estilo moderno). O filho só emite `comprar`; quem sabe do carrinho é o pai. Como `produto` é `input.required`, omitir `[produto]` na tag é erro de compilação.

### Missão 9.3

```ts
// src/app/features/usuarios/usuario.ts
export interface Usuario {
  id: number;      // identidade: usada no track e nos eventos
  nome: string;
  email: string;
  ativo: boolean;  // false = item esmaecido na lista
}
```

```ts
// src/app/features/usuarios/usuario-item.component.ts
import { Component, input, output } from '@angular/core';
import { Usuario } from './usuario';

@Component({
  selector: 'app-usuario-item',
  template: `
    <span class="nome">{{ usuario().nome }}</span>
    <small>{{ usuario().email }}</small>
    <button (click)="alternar.emit(usuario().id)">
      {{ usuario().ativo ? 'Desativar' : 'Ativar' }}
    </button>
    <button (click)="excluir.emit(usuario().id)">Excluir</button>
  `,
  styles: `
    :host { display: block; padding: 0.5rem; }
    :host(.inativo) { opacity: 0.5; }
    .nome { font-weight: bold; margin-right: 0.5rem; }
  `,
})
export class UsuarioItemComponent {
  usuario = input.required<Usuario>();
  alternar = output<number>();
  excluir = output<number>();
}
```

```ts
// src/app/features/usuarios/painel-usuarios.component.ts
import { Component, computed, signal } from '@angular/core';
import { FormsModule } from '@angular/forms';
import { Usuario } from './usuario';
import { UsuarioItemComponent } from './usuario-item.component';

@Component({
  selector: 'app-painel-usuarios',
  imports: [FormsModule, UsuarioItemComponent],
  templateUrl: './painel-usuarios.component.html',
})
export class PainelUsuariosComponent {
  protected novoNome = '';
  protected novoEmail = '';
  protected readonly busca = signal('');
  protected readonly usuarios = signal<Usuario[]>([
    { id: 1, nome: 'Ana', email: 'ana@guilda.dev', ativo: true },
    { id: 2, nome: 'Bruno', email: 'bruno@guilda.dev', ativo: false },
  ]);
  protected readonly ativos = computed(
    () => this.usuarios().filter((u) => u.ativo).length,
  );
  protected readonly visiveis = computed(() => {
    const termo = this.busca().toLowerCase();
    return this.usuarios().filter((u) => u.nome.toLowerCase().includes(termo));
  });
  private proximoId = 3;

  protected adicionar(): void {
    if (!this.novoNome.trim()) return;
    const novo: Usuario = {
      id: this.proximoId++,
      nome: this.novoNome.trim(),
      email: this.novoEmail.trim(),
      ativo: true,
    };
    this.usuarios.update((lista) => [...lista, novo]);
    this.novoNome = '';
    this.novoEmail = '';
  }

  protected alternar(id: number): void {
    this.usuarios.update((lista) =>
      lista.map((u) => (u.id === id ? { ...u, ativo: !u.ativo } : u)),
    );
  }

  protected excluir(id: number): void {
    this.usuarios.update((lista) => lista.filter((u) => u.id !== id));
  }
}
```

```html
<!-- src/app/features/usuarios/painel-usuarios.component.html -->
<form (ngSubmit)="adicionar()">
  <input name="nome" [(ngModel)]="novoNome" placeholder="Nome">
  <input name="email" [(ngModel)]="novoEmail" placeholder="E-mail">
  <button type="submit">Adicionar</button>
</form>

<input [(ngModel)]="busca" placeholder="Buscar por nome">
<p>{{ ativos() }} ativos de {{ usuarios().length }}</p>

@for (u of visiveis(); track u.id) {
  <app-usuario-item
    [usuario]="u"
    [class.inativo]="!u.ativo"
    (alternar)="alternar($event)"
    (excluir)="excluir($event)" />
}
```

O formulário usa `name` em cada campo, porque o `ngModel` dentro de um `<form>` exige. Os dados do pai nunca são mutados pelo filho: ele só emite o `id`, e o pai troca a lista por uma nova (`map`, `filter`, `[...lista, novo]`). A classe `inativo` é posta pelo pai na tag do filho, mas o **estilo** (`:host(.inativo)`) pertence ao filho.
