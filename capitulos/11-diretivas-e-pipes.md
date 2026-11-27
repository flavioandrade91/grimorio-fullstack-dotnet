---
numero: 11
titulo: Diretivas e Pipes
subtitulo: Poções de transformação
---

> [!CONTO] O laboratório do alquimista
> Num canto da cidade fica o laboratório do alquimista, com duas prateleiras de poções. Na primeira estão as de **transformação da forma**: uma faz um cômodo sumir e reaparecer, outra multiplica uma estátua em cem cópias, outra pinta uma parede só quando alguém se aproxima. Na segunda estão as de **tradução**: você derrama um número cru e sai uma etiqueta de preço em reais; derrama uma data de máquina e sai "11/08/2026".
>
> As da primeira prateleira são as **diretivas**; as da segunda, os **pipes**. O alquimista tem duas regras de ouro: nenhuma poção altera o ingrediente original (o pipe só muda o que é *exibido*), e quem esquece de rotular a poção de multiplicação (o `track`) acaba com o laboratório em chamas.

## O que você vai conquistar

- Mostrar, repetir e escolher trechos do template com `@if`, `@for` e `@switch`, e ler o estilo clássico (`*ngIf`, `*ngFor`).
- Explicar para que serve o `track` e escolher a expressão certa.
- Aplicar classes e estilos condicionais sem sujar o HTML.
- Formatar datas, moedas e números em português com pipes nativos e o pipe `async`.
- Criar o seu próprio pipe e a sua própria diretiva de atributo.

## O que é uma diretiva

Uma **diretiva** é uma classe que o Angular ativa quando encontra o seu seletor num elemento do template, dando a ela poder sobre aquele elemento. Há três famílias:

| Família | O que faz | Exemplos |
|---|---|---|
| Componentes | Diretiva **com template próprio** | `<app-produto-destaque>` (Capítulo 9) |
| Estruturais | Adicionam, removem ou repetem elementos no DOM | `*ngIf`, `*ngFor`; `@if`, `@for`, `@switch` |
| De atributo | Mudam aparência ou comportamento de um elemento existente | `ngClass`, `ngStyle`, `ngModel` |

Uma nuance honesta: os blocos `@if`, `@for` e `@switch` não são diretivas de verdade. São sintaxe do próprio template, entendida pelo compilador. Mas cumprem o mesmo papel das diretivas estruturais, e é assim que costumamos tratá-los.

## Diretivas estruturais: mudando a forma do DOM

Elas decidem **se** e **quantas vezes** um pedaço do template existe. Existir é literal: um bloco falso não fica escondido, ele **deixa de existir** no DOM. Se for um componente, ele é destruído (lembra do `ngOnDestroy`, Capítulo 10?) e recriado do zero quando voltar.

### Estilo clássico (o que tutoriais e projetos legados usam)

```ts
// src/app/features/produtos/vitrine.component.ts
import { Component } from '@angular/core';
import { NgFor, NgIf, NgSwitch, NgSwitchCase, NgSwitchDefault }
  from '@angular/common';
import { Produto } from './produto.model';

@Component({
  selector: 'app-vitrine',
  imports: [NgIf, NgFor, NgSwitch, NgSwitchCase, NgSwitchDefault],
  template: `
    <section *ngIf="lojaAberta; else fechadaTemplate">
      <p>O balcão está aberto. Entre, viajante!</p>
    </section>
    <ng-template #fechadaTemplate>
      <p>Voltamos ao nascer do sol.</p>
    </ng-template>

    <ul>
      <li *ngFor="let p of produtos; let i = index; trackBy: porId">
        {{ i + 1 }}. {{ p.nome }}
      </li>
    </ul>

    <span [ngSwitch]="raridade">
      <b *ngSwitchCase="'lendario'">Lendário</b>
      <b *ngSwitchCase="'raro'">Raro</b>
      <b *ngSwitchDefault>Comum</b>
    </span>
  `,
})
export class VitrineComponent {
  lojaAberta = true;
  raridade: 'comum' | 'raro' | 'lendario' = 'raro';
  produtos: Produto[] = [
    { id: 1, nome: 'Poção de Cura', preco: 25 },
    { id: 2, nome: 'Adaga de Aço', preco: 120 },
  ];

  porId(indice: number, p: Produto): number { return p.id; }
}
```

```ts
// src/app/features/produtos/produto.model.ts
export interface Produto { id: number; nome: string; preco: number; }
```

O que há de importante aqui:

- O asterisco é **açúcar sintático**: `<p *ngIf="x">` vira, por baixo, `<ng-template [ngIf]="x"><p>...</p></ng-template>`. Por isso o `else` precisa de um `<ng-template>` com nome.
- Em componentes standalone, cada diretiva precisa estar em `imports`. Em projetos com NgModules, o `CommonModule` já traz todas.
- O `trackBy` é uma **função** e é opcional (e muita gente esquece).
- As versões recentes (a partir do Angular 20) marcam `*ngIf`, `*ngFor` e `ngSwitch` como **depreciados**, em favor do controle de fluxo nativo. Eles continuam funcionando, e você os encontrará aos montes em código existente.

### Estilo moderno (o que o Angular recomenda hoje)

```ts
// src/app/features/produtos/vitrine.component.ts
import { Component } from '@angular/core';
import { Produto } from './produto.model';

@Component({
  selector: 'app-vitrine',
  template: `
    @if (lojaAberta) {
      <p>O balcão está aberto. Entre, viajante!</p>
    } @else {
      <p>Voltamos ao nascer do sol.</p>
    }

    <ul>
      @for (p of produtos; track p.id; let i = $index) {
        <li>{{ i + 1 }}. {{ p.nome }}</li>
      } @empty {
        <li>Nenhum produto cadastrado.</li>
      }
    </ul>

    @switch (raridade) {
      @case ('lendario') { <b>Lendário</b> }
      @case ('raro') { <b>Raro</b> }
      @default { <b>Comum</b> }
    }
  `,
})
export class VitrineComponent {
  lojaAberta = true;
  raridade: 'comum' | 'raro' | 'lendario' = 'raro';
  produtos: Produto[] = [
    { id: 1, nome: 'Poção de Cura', preco: 25 },
    { id: 2, nome: 'Adaga de Aço', preco: 120 },
  ];
}
```

Sem `imports`, sem `<ng-template>`, e com leitura quase de código comum. Veja o mapa entre os dois estilos:

| Clássico | Moderno |
|---|---|
| `*ngIf="x; else b"` + `<ng-template #b>` | `@if (x) { } @else { }` (e `@else if (y) { }`) |
| `*ngFor="let p of ps; trackBy: f"` | `@for (p of ps; track p.id) { }` |
| `let i = index` | `let i = $index` |
| Sem equivalente para lista vazia | `@empty { }` |
| `[ngSwitch]` / `*ngSwitchCase` | `@switch` / `@case` / `@default` |
| `NgIf`, `NgFor`... em `imports` | Nada para importar |
| `trackBy` opcional | `track` **obrigatório** |

Dentro de um `@for`, o Angular oferece variáveis implícitas: `$index`, `$count`, `$first`, `$last`, `$even` e `$odd`. Você as pega com `let`, separadas por vírgula: `@for (p of produtos; track p.id; let i = $index, ultimo = $last)`.

Ainda sobre `@if`, existe a forma `@if (usuario$ | async; as usuario)`, que guarda o resultado numa variável. Ela volta quando falarmos do pipe `async`.

### Por que o track é obrigatório

Quando a lista muda, o Angular precisa saber **qual item é qual**, para reaproveitar os elementos do DOM em vez de destruir e recriar todos. A expressão do `track` é essa identidade:

| Situação | Use |
|---|---|
| Entidades com identificador (`Usuario`, `Produto`) | `track p.id` |
| Lista de valores primitivos (strings, números) | `track item` |
| Lista estática, que nunca reordena nem remove | `track $index` |

Sem identidade estável, uma lista recarregada da API (objetos novos, mesmos ids) recria **todas** as linhas: o campo digitado se perde, o foco some, a rolagem pula.

> [!CUIDADO] track $index não é "o padrão seguro"
> Com `track $index`, o Angular entende "a linha 0 continua sendo a linha 0". Se você remove o primeiro item de uma lista que tem campos de texto por linha, o que o usuário digitou na linha 0 **permanece na linha 0**, agora ligada a outro item. Para listas que reordenam, filtram ou removem, a identidade correta é o `id`.

## Diretivas de atributo: classes e estilos condicionais

As diretivas de atributo mudam um elemento que já existe. As duas clássicas são `ngClass` e `ngStyle`:

```html
<div [ngClass]="{ raro: raridade === 'raro',
                  lendario: raridade === 'lendario' }">
  Item da vitrine
</div>
<div class="barra"
     [ngStyle]="{ 'width.%': vida, 'background-color': cor }"></div>
```

Em Angular moderno, o próprio template resolve a maior parte dos casos com **bindings de classe e de estilo**, que não exigem nenhum import:

```html
<div [class.raro]="raridade === 'raro'"
     [class.lendario]="raridade === 'lendario'">
  Item da vitrine
</div>
<div class="barra"
     [style.width.%]="vida" [style.background-color]="cor"></div>
```

`[class.raro]="expressao"` liga e desliga **uma** classe, sem tocar nas demais. `[style.width.%]` já embute a unidade. O `ngClass` continua útil quando há várias classes condicionais ao mesmo tempo, e também aceita arrays e strings.

> [!DICA] Descreva o estado, não a aparência
> Prefira `[class.inativo]="!u.ativo"` e deixe o CSS (Capítulo 3) decidir como é um usuário inativo. Reserve `[style.*]` e `ngStyle` para valores que **só existem em tempo de execução**, como a largura de uma barra de progresso. Estilo espalhado pelo template é o `<div>` da formatação: funciona, mas ninguém quer manter.

## Pipes: as poções de tradução

Um **pipe** é uma função de formatação aplicada no template com o operador `|`. Ele recebe o valor da esquerda e devolve o texto a exibir, **sem alterar o dado original**. Parâmetros vêm depois de `:`, e pipes podem ser encadeados:

```html
<p>{{ 'espada longa' | uppercase }}</p>                <!-- ESPADA LONGA -->
<p>{{ 1840.9 | currency:'BRL':'symbol':'1.2-2' }}</p>  <!-- R$ 1.840,90 -->
<p>{{ inicio | date:'dd/MM/yyyy HH:mm' }}</p>
<p>{{ 'excalibur' | slice:0:3 | uppercase }}</p>        <!-- EXC -->
```

Os pipes nativos que você mais vai usar:

| Pipe | Exemplo | Resultado em pt-BR |
|---|---|---|
| `uppercase`, `lowercase`, `titlecase` | `'ana maria' \| titlecase` | Ana Maria |
| `currency` | `1840.9 \| currency:'BRL'` | R$ 1.840,90 |
| `number` | `3.14159 \| number:'1.2-2'` | 3,14 |
| `percent` | `0.256 \| percent:'1.1-1'` | 25,6% |
| `date` | `data \| date:'dd/MM/yyyy'` | 11/08/2026 |
| `slice` | `'Guilda' \| slice:0:3` | Gui |
| `json` | `usuario \| json` | o objeto como texto (ótimo para depurar) |
| `keyvalue` | `@for (par of obj \| keyvalue; track par.key)` | percorre as chaves de um objeto |

O formato `'1.2-2'` do `number` e do `currency` significa *mínimo de dígitos inteiros . mínimo de decimais - máximo de decimais*.

### Configurando o idioma

Por padrão, os pipes formatam em inglês americano: `currency:'BRL'` mostraria `R$1,840.90`. Para o formato brasileiro, registre os dados de idioma e informe o `LOCALE_ID` (o mesmo ajuste que você viu de relance no Capítulo 9):

```ts
// src/app/app.config.ts
import { ApplicationConfig, LOCALE_ID } from '@angular/core';
import { registerLocaleData } from '@angular/common';
import localePt from '@angular/common/locales/pt';

registerLocaleData(localePt);

export const appConfig: ApplicationConfig = {
  providers: [
    { provide: LOCALE_ID, useValue: 'pt-BR' },
    // ... demais providers do projeto (provideRouter, etc.)
  ],
};
```

O `registerLocaleData` precisa rodar antes de a aplicação renderizar, e o espaço entre `R$` e o número é um espaço **inseparável**, para o preço nunca quebrar de linha.

> [!CUIDADO] yyyy não é YYYY, e MM não é mm
> No `date`, `yyyy` é o ano do calendário. Já `YYYY` é o *ano de semana* (*week-numbering year*), que nas viradas de ano pode cair no ano seguinte e causa bugs silenciosos em várias linguagens. O Angular recente protege você: um formato com `Y` sem `w` dispara o erro `NG02300`, sugerindo `y`. Já trocar `MM` (**mês**) por `mm` (**minutos**) não tem proteção: `dd/mm/yyyy` às 13:30 de 11/08/2026 sai `11/30/2026`, sem aviso algum.

### O pipe async

Respostas da API e eventos chegam como **Observables** (Capítulo 15), por convenção nomeados com `$` no final. O pipe `async` assina o Observable, entrega cada valor ao template e **cancela a assinatura sozinho** quando o componente morre, sem vazamento.

#### Estilo clássico (o que tutoriais e projetos legados usam)

```html
<!-- exige NgIf e AsyncPipe em imports -->
<p *ngIf="usuario$ | async as usuario; else carregando">
  Usuário do dia: {{ usuario.nome }}
</p>
<ng-template #carregando><p>Carregando...</p></ng-template>
```

#### Estilo moderno (o que o Angular recomenda hoje)

```ts
// src/app/features/usuarios/usuario-destaque.component.ts
import { Component } from '@angular/core';
import { AsyncPipe } from '@angular/common';
import { Observable, delay, of } from 'rxjs';
import { Usuario } from './usuario.model';

@Component({
  selector: 'app-usuario-destaque',
  imports: [AsyncPipe],
  template: `
    @if (usuario$ | async; as usuario) {
      <p>Usuário do dia: {{ usuario.nome }}</p>
    } @else {
      <p>Carregando...</p>
    }
  `,
})
export class UsuarioDestaqueComponent {
  // Simula uma resposta da API que demora 1 segundo.
  usuario$: Observable<Usuario> = of<Usuario>({
    id: 1, nome: 'Ana', email: 'ana@guilda.dev', ativo: true,
  }).pipe(delay(1000));
}
```

Antes da primeira emissão, o `async` devolve `null`, e por isso o `@else` mostra o "Carregando...". Não invoque `| async` duas vezes no mesmo Observable: cada uso é uma **assinatura nova** (e, com HTTP, uma requisição nova). Guarde o resultado com `as`, como acima.

> [!DICA] Dado cru no estado, formatação na borda
> Guarde `preco` como número e `criadoEm` como data ou texto ISO 8601, exatamente como a API devolve. Formate **só no template**, com pipes. Quem formata cedo demais (`'R$ 1.840,90'` como texto) perde a capacidade de somar, ordenar e traduzir para outro idioma.

## Criando a sua própria poção: pipe customizado

Quando o formato é seu (e se repete), crie um pipe. Ele é uma classe com `@Pipe` e um método `transform`:

```ts
// src/app/shared/iniciais.pipe.ts
import { Pipe, PipeTransform } from '@angular/core';

@Pipe({ name: 'iniciais' })
export class IniciaisPipe implements PipeTransform {
  transform(nome: string | null | undefined, max = 2): string {
    if (!nome) { return ''; }
    return nome
      .split(/\s+/)
      .filter(Boolean)
      .slice(0, max)
      .map((parte) => parte[0].toUpperCase())
      .join('');
  }
}
```

Para usar, importe-o no componente (`imports: [IniciaisPipe]`) e aplique no template:

```html
<span class="avatar">{{ usuario.nome | iniciais }}</span>
<span>{{ 'Ana Maria Souza' | iniciais:3 }}</span> <!-- AMS -->
```

Por padrão, todo pipe é **puro**: o Angular só o executa de novo quando a *entrada muda*. Isso é rápido e previsível. Existe `pure: false`, que o executa em **toda** rodada de detecção de mudanças (lembra do `ngDoCheck`, Capítulo 10?).

> [!CUIDADO] Não faça pipes de filtrar e ordenar
> Um pipe impuro que filtra uma lista roda a cada rodada e pode derrubar o desempenho; um puro não percebe quando você faz `push` na lista. Filtre e ordene na **classe**, com `computed()` (como na Missão 11.3), e deixe o pipe só para formatar.

## Criando uma diretiva de atributo

Para mudar o comportamento de **qualquer elemento** com um atributo, como `<li appDestaque>`, você cria uma diretiva de atributo. O seletor entre colchetes (`[appDestaque]`) diz "aplique em todo elemento que tenha este atributo".

### Estilo clássico (o que tutoriais e projetos legados usam)

```ts
// src/app/shared/destaque.directive.ts
import { Directive, ElementRef, HostListener, Input } from '@angular/core';

@Directive({ selector: '[appDestaque]' })
export class DestaqueDirective {
  @Input() appDestaque = '';

  constructor(private el: ElementRef<HTMLElement>) {}

  @HostListener('mouseenter')
  aoEntrar(): void {
    this.el.nativeElement.style.backgroundColor = this.appDestaque || 'gold';
  }

  @HostListener('mouseleave')
  aoSair(): void {
    this.el.nativeElement.style.backgroundColor = '';
  }
}
```

O `ElementRef` é a ponte para o elemento real, e o `@HostListener` ouve eventos **do elemento hospedeiro** (o que carrega o atributo).

### Estilo moderno (o que o Angular recomenda hoje)

```ts
// src/app/shared/destaque.directive.ts
import { Directive, input, signal } from '@angular/core';

@Directive({
  selector: '[appDestaque]',
  host: {
    '[style.background-color]': 'ativo() ? cor() : null',
    '(mouseenter)': 'ativo.set(true)',
    '(mouseleave)': 'ativo.set(false)',
  },
})
export class DestaqueDirective {
  cor = input('gold', {
    alias: 'appDestaque',
    transform: (valor: string) => valor || 'gold',
  });
  ativo = signal(false);
}
```

Em vez de manipular o DOM na mão, a diretiva **declara** no `host` o que vale para o elemento: o estilo e os eventos. O guia de estilo atual do Angular prefere essa forma aos decorators `@HostListener` e `@HostBinding`. O `transform` aceita o uso sem valor (`<li appDestaque>`), que chega como texto vazio. Uso:

```html
<li appDestaque>Destaque dourado</li>
<li appDestaque="lightblue">Destaque azul</li>
<li [appDestaque]="corDoTema">Destaque dinâmico</li>
```

Lembra do `ngModel`, que você usou no Capítulo 9? Ele é exatamente isto: uma diretiva de atributo (do `FormsModule`) que cuida do valor e dos eventos de um campo.

> [!DICA] Prefixe o seletor
> Aprendiz, use sempre um prefixo do projeto (`app` ou o nome da sua feature) nos seletores de diretivas, componentes e pipes. Evita colisões com o HTML e com bibliotecas, e deixa claro, ao ler o template, o que é seu e o que é do Angular.

> [!ROSETA] Pedra de Roseta: formatar e repetir no mundo .NET
> O C# também tem laços e formatação por cultura. E, se você já viu **Razor** (as views do ASP.NET Core), vai notar que `@if` e `@foreach` têm sintaxe quase igual à do Angular moderno.
>
> | Mundo TS/Angular | Mundo C#/.NET |
> |---|---|
> | `@for`, `@if`, `@switch` | `foreach`, `if`, `switch` (no Razor: `@foreach`, `@if`) |
> | `{{ preco \| currency:'BRL' }}` | `preco.ToString("C", ptBr)` |
> | `{{ data \| date:'dd/MM/yyyy' }}` | `data.ToString("dd/MM/yyyy")` |
> | `LOCALE_ID` | `CultureInfo` (`CurrentCulture`) |
> | Pipe customizado | Método de extensão (`this string nome`) |
> | Diretiva de atributo | Mais próximo: *Tag Helpers* do Razor |
>
> ```csharp
> using System.Globalization;
>
> var ptBr = new CultureInfo("pt-BR");
> decimal preco = 1840.9m;
> var criadoEm = new DateTime(2026, 8, 11, 13, 30, 0);
>
> Console.WriteLine(preco.ToString("C", ptBr));            // R$ 1.840,90
> Console.WriteLine(criadoEm.ToString("dd/MM/yyyy HH:mm", ptBr));
> Console.WriteLine("Ana Maria Souza".Iniciais());         // AM
>
> public static class StringExtensions
> {
>     // O "pipe" do C#: um método de extensão chamado como se fosse da string
>     public static string Iniciais(this string nome, int max = 2) =>
>         string.Concat(nome.Split(' ', StringSplitOptions.RemoveEmptyEntries)
>                           .Take(max).Select(p => char.ToUpper(p[0])));
> }
> ```
>
> **Onde o paralelo acaba:** o `track` do `@for` não tem par direto (o mais próximo é a chave do EF Core, no Capítulo 20), e atributos C# como `[Authorize]` são só metadados, sem o comportamento de uma diretiva. Regra de ouro full stack: a **API devolve dados crus** (número, data ISO), e quem formata para exibição é o frontend. O servidor que devolve `"R$ 1.840,90"` trava o seu cliente em um único idioma.

## Missões práticas

> [!MISSAO] Missão 11.1 — A vitrine do alquimista
> Crie um componente com uma lista de 4 `Produto` (`id`, `nome`, `preco`). Mostre-os com `@for` e `track p.id`, exibindo o nome em **maiúsculas** e o preço com o pipe `currency` em **pt-BR** (configure o `LOCALE_ID`). Acrescente um botão "Esvaziar" que zera a lista e use `@empty` para exibir "Vitrine vazia".
>
> **Quando terminar:** (1) um produto de 1840 aparece como `R$ 1.840,00`; (2) os nomes aparecem em maiúsculas sem alterar o dado original; (3) ao esvaziar, aparece "Vitrine vazia"; (4) o `@for` tem um `track` que usa o `id`. *Gabarito no Apêndice D.*

> [!MISSAO] Missão 11.2 — Poções sob medida
> Crie o pipe `iniciais` (com um parâmetro `max`, padrão 2) e a diretiva de atributo `appDestaque` (versão moderna, com `host`). Aplique-os numa lista de 3 `Usuario`: cada linha mostra um "avatar" com as iniciais do nome e ganha cor de fundo quando o mouse passa por cima.
>
> **Quando terminar:** (1) `'Ana Maria Souza' | iniciais` mostra `AM`, e `iniciais:3` mostra `AMS`; (2) um nome nulo ou vazio não quebra a tela (mostra vazio); (3) ao passar o mouse, a linha troca de cor, e ao sair, volta ao normal; (4) uma das linhas usa uma cor própria via `appDestaque="..."`. *Gabarito no Apêndice D.*

> [!MISSAO] Missão 11.3 — O painel do mestre (desafio do chefe)
> Monte `UsuarioPainelComponent`, com uma lista de 5 `Usuario` (alguns inativos) e a data de cadastro (`criadoEm`, texto ISO) de cada um. O painel deve ter:
>
> - três botões de filtro (**Todos**, **Ativos**, **Inativos**) com um `signal` e um `computed` (nada de pipe de filtro);
> - `@for` com `track u.id`, mostrando "n de total" com `$index` e `$count`, o avatar `iniciais`, a data com `date:'dd/MM/yyyy'` e `[class.inativo]` para os inativos;
> - um selo com `@if`/`@else` ("Ativo" ou "Inativo") e `appDestaque` nas linhas;
> - um "Usuário do dia" que chega por um Observable e é exibido com o pipe `async`, mostrando "Carregando..." enquanto espera;
> - bônus: reescreva o `@for` com `*ngFor` e `trackBy`, e confira que o resultado é idêntico.
>
> **Quando terminar:** (1) cada filtro mostra só os usuários certos e o `$count` acompanha; (2) datas aparecem como `11/08/2026`; (3) o "Carregando..." some sozinho depois de cerca de 1 segundo; (4) trocar o filtro não recria as linhas que continuam visíveis (confira no inspetor de elementos). *Gabarito no Apêndice D.*

> [!LOOT] Loot do Capítulo 11
> - Diretivas dão poderes a elementos: estruturais mudam a forma do DOM, de atributo mudam aparência e comportamento.
> - `@if`, `@for` e `@switch` são o estilo moderno; `*ngIf`, `*ngFor` e `ngSwitch` são o clássico, hoje depreciado, e ainda comum em código legado.
> - O `track` dá identidade aos itens: `track p.id` para entidades; `track $index` só para listas estáticas. `@empty` trata a lista vazia.
> - Prefira `[class.x]` e `[style.x]` a `ngClass` e `ngStyle` quando bastarem; descreva o estado e deixe o CSS decidir.
> - Pipes formatam sem alterar o dado: `date`, `currency`, `number`, `percent`; configure `LOCALE_ID` e `registerLocaleData` para pt-BR. Cuidado com `MM` e `mm`.
> - O pipe `async` assina e cancela sozinho; use `as` para não assinar duas vezes.
> - Pipe customizado = `@Pipe` + `transform` (puro por padrão); diretiva de atributo = `@Directive` + `host`.
>
> **Perguntas de revisão**
> 1. Por que `@for` exige `track` e qual expressão você usaria para uma lista de `Usuario`?
> 2. Qual a diferença entre esconder um elemento com CSS e removê-lo com `@if`?
> 3. Por que a API deve devolver o preço como número, e não como `"R$ 1.840,90"`?

## Gabarito

### Missão 11.1

```ts
// src/app/features/produtos/vitrine.component.ts
import { Component } from '@angular/core';
import { CurrencyPipe, UpperCasePipe } from '@angular/common';
import { Produto } from './produto.model';

@Component({
  selector: 'app-vitrine',
  imports: [CurrencyPipe, UpperCasePipe],
  template: `
    <ul>
      @for (p of produtos; track p.id) {
        <li>{{ p.nome | uppercase }} - {{ p.preco | currency:'BRL' }}</li>
      } @empty {
        <li>Vitrine vazia</li>
      }
    </ul>
    <button (click)="produtos = []">Esvaziar</button>
  `,
})
export class VitrineComponent {
  produtos: Produto[] = [
    { id: 1, nome: 'Poção de Cura', preco: 25 },
    { id: 2, nome: 'Adaga de Aço', preco: 120 },
    { id: 3, nome: 'Escudo de Carvalho', preco: 340.9 },
    { id: 4, nome: 'Armadura de Mithril', preco: 1840 },
  ];
}
```

```ts
// src/app/app.config.ts
import { ApplicationConfig, LOCALE_ID } from '@angular/core';
import { registerLocaleData } from '@angular/common';
import localePt from '@angular/common/locales/pt';

registerLocaleData(localePt);

export const appConfig: ApplicationConfig = {
  providers: [{ provide: LOCALE_ID, useValue: 'pt-BR' }],
};
```

O `LOCALE_ID` com `registerLocaleData` faz o `currency` imprimir `R$ 1.840,00`. O pipe `uppercase` só afeta a exibição: o array continua com os nomes originais.

### Missão 11.2

```ts
// src/app/shared/iniciais.pipe.ts
import { Pipe, PipeTransform } from '@angular/core';

@Pipe({ name: 'iniciais' })
export class IniciaisPipe implements PipeTransform {
  transform(nome: string | null | undefined, max = 2): string {
    if (!nome) { return ''; }
    return nome
      .split(/\s+/)
      .filter(Boolean)
      .slice(0, max)
      .map((parte) => parte[0].toUpperCase())
      .join('');
  }
}
```

```ts
// src/app/shared/destaque.directive.ts
import { Directive, input, signal } from '@angular/core';

@Directive({
  selector: '[appDestaque]',
  host: {
    '[style.background-color]': 'ativo() ? cor() : null',
    '(mouseenter)': 'ativo.set(true)',
    '(mouseleave)': 'ativo.set(false)',
  },
})
export class DestaqueDirective {
  cor = input('gold', {
    alias: 'appDestaque',
    transform: (valor: string) => valor || 'gold',
  });
  ativo = signal(false);
}
```

```ts
// src/app/features/usuarios/usuario-avatares.component.ts
import { Component } from '@angular/core';
import { DestaqueDirective } from '../../shared/destaque.directive';
import { IniciaisPipe } from '../../shared/iniciais.pipe';
import { Usuario } from './usuario.model';

@Component({
  selector: 'app-usuario-avatares',
  imports: [IniciaisPipe, DestaqueDirective],
  template: `
    <ul>
      @for (u of usuarios; track u.id) {
        <li [appDestaque]="u.id === 2 ? 'lightblue' : ''">
          <strong>{{ u.nome | iniciais }}</strong> {{ u.nome }}
        </li>
      }
    </ul>
  `,
})
export class UsuarioAvataresComponent {
  usuarios: Usuario[] = [
    { id: 1, nome: 'Ana Maria Souza', email: 'ana@guilda.dev', ativo: true },
    { id: 2, nome: 'Bruno', email: 'bruno@guilda.dev', ativo: true },
    { id: 3, nome: 'Carla Dias', email: 'carla@guilda.dev', ativo: false },
  ];
}
```

O pipe trata `null`, `undefined` e vazio devolvendo `''`. Na diretiva, o `transform` converte o texto vazio em `gold`; a linha do Bruno usa `lightblue` por meio do binding.

### Missão 11.3

```ts
// src/app/features/usuarios/usuario-painel.component.ts
import { Component, computed, signal } from '@angular/core';
import { AsyncPipe, DatePipe } from '@angular/common';
import { Observable, delay, of } from 'rxjs';
import { DestaqueDirective } from '../../shared/destaque.directive';
import { IniciaisPipe } from '../../shared/iniciais.pipe';
import { Usuario } from './usuario.model';

type UsuarioComData = Usuario & { criadoEm: string };
type Filtro = 'todos' | 'ativos' | 'inativos';

@Component({
  selector: 'app-usuario-painel',
  imports: [AsyncPipe, DatePipe, IniciaisPipe, DestaqueDirective],
  styles: `.inativo { opacity: 0.5; }`,
  template: `
    @if (usuarioDoDia$ | async; as dia) {
      <p>Usuário do dia: {{ dia.nome }}</p>
    } @else {
      <p>Carregando...</p>
    }

    <button (click)="filtro.set('todos')">Todos</button>
    <button (click)="filtro.set('ativos')">Ativos</button>
    <button (click)="filtro.set('inativos')">Inativos</button>

    <ul>
      @for (u of visiveis(); track u.id; let i = $index, n = $count) {
        <li appDestaque [class.inativo]="!u.ativo">
          {{ i + 1 }} de {{ n }} |
          <strong>{{ u.nome | iniciais }}</strong> {{ u.nome }} |
          desde {{ u.criadoEm | date:'dd/MM/yyyy' }} |
          @if (u.ativo) { <b>Ativo</b> } @else { <b>Inativo</b> }
        </li>
      }
    </ul>
  `,
})
export class UsuarioPainelComponent {
  usuarios = signal<UsuarioComData[]>([
    { id: 1, nome: 'Ana Souza', email: 'ana@guilda.dev', ativo: true,
      criadoEm: '2026-08-11T13:30:00' },
    { id: 2, nome: 'Bruno Lima', email: 'bruno@guilda.dev', ativo: false,
      criadoEm: '2026-07-02T09:00:00' },
    { id: 3, nome: 'Carla Dias', email: 'carla@guilda.dev', ativo: true,
      criadoEm: '2026-06-20T18:45:00' },
    { id: 4, nome: 'Davi Reis', email: 'davi@guilda.dev', ativo: false,
      criadoEm: '2026-05-05T08:15:00' },
    { id: 5, nome: 'Elisa Prado', email: 'elisa@guilda.dev', ativo: true,
      criadoEm: '2026-04-30T21:10:00' },
  ]);
  filtro = signal<Filtro>('todos');

  // Filtro na classe, com computed: recalcula só quando algo muda.
  visiveis = computed(() => {
    const f = this.filtro();
    return this.usuarios().filter((u) =>
      f === 'todos' || (f === 'ativos' ? u.ativo : !u.ativo));
  });

  usuarioDoDia$: Observable<Usuario> = of<Usuario>({
    id: 3, nome: 'Carla Dias', email: 'carla@guilda.dev', ativo: true,
  }).pipe(delay(1000));
}
```

Bônus, o mesmo `@for` no estilo clássico (precisa de `NgFor` em `imports` e de uma função `porId`):

```html
<li *ngFor="let u of visiveis(); let i = index; let n = count;
            trackBy: porId" appDestaque [class.inativo]="!u.ativo">
  {{ i + 1 }} de {{ n }} | {{ u.nome }}
</li>
```

```ts
porId(indice: number, u: Usuario): number { return u.id; }
```

O filtro usa `computed`, então nada de pipe impuro; o `track u.id` mantém as linhas que continuam visíveis. O `async` assina o Observable e mostra "Carregando..." enquanto não houver valor. O `i + 1` com `$index` e o `n` com `$count` formam o "n de total". Os dados com `T13:30:00` (sem fuso) são interpretados como horário local, então a data exibida não se desloca.
