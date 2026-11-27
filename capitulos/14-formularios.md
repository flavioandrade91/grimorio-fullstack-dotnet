---
numero: 14
titulo: Formulários e Validação
subtitulo: O pergaminho de inscrição
---

> [!CONTO] O pergaminho de inscrição
> Para entrar na Guilda, todo aspirante preenche um pergaminho de inscrição: nome, e-mail, senha, as primeiras tarefas que pretende cumprir. Ao lado da mesa fica o escrivão da guilda, que confere cada linha: "o nome tem de ter pelo menos três letras", "este e-mail já foi usado", "a senha repetida não bate com a primeira".
>
> O Angular oferece duas formas de montar esse pergaminho. Na primeira, você **dita** os campos no próprio template e deixa o escrivão se virar. Na segunda, você **desenha o pergaminho inteiro em código** antes de qualquer aspirante chegar. Veremos as duas, e por que o mercado prefere a segunda.

## O que você vai conquistar

- Escolher entre formulários *template-driven* e *reactive*, e saber por quê.
- Montar um formulário reativo tipado, com `FormBuilder` e `Validators`.
- Mostrar mensagens de erro no momento certo, usando os estados `touched` e `dirty`.
- Escrever validadores customizados, cruzados (entre campos) e assíncronos.
- Criar campos dinâmicos com `FormArray` e enviar os dados prontos para a API.

## Dois jeitos de escrever o pergaminho

Os dois estilos usam as **mesmas peças** por baixo: `FormControl` (um campo), `FormGroup` (um grupo de campos) e `FormArray` (uma lista deles). A diferença é onde você as constrói:

| | Template-driven | Reactive |
|---|---|---|
| Onde mora o modelo | No template (`ngModel`) | Na classe (`FormGroup`) |
| Módulo | `FormsModule` | `ReactiveFormsModule` |
| Validação | Atributos HTML (`required`, `minlength`) | Funções (`Validators`) |
| Tipagem | Fraca | Forte (formulários tipados) |
| Testes | Precisam renderizar o template | Testam só a classe |
| Bom para | Formulários pequenos e protótipos | O resto: é o padrão do mercado |

Cada controle sabe em que **estado** está, e é nesses estados que você se apoia para decidir o que mostrar:

| Estado | Significa |
|---|---|
| `valid` / `invalid` | Passa nas regras / não passa |
| `pending` | Um validador assíncrono está rodando |
| `touched` / `untouched` | O usuário já passou pelo campo e saiu dele (*blur*) / ainda não |
| `dirty` / `pristine` | O usuário já mudou o valor / ainda não mexeu |
| `disabled` | Está fora da validação e do `value` do grupo |

Esses estados existem para descrever a **interação**, e não só os dados: é por causa deles que você consegue dizer "mostre o erro só depois de o usuário passar pelo campo".

## Template-driven: o escriba preenche por você

Você liga cada campo a uma propriedade com `[(ngModel)]` (o two-way binding do Capítulo 9), e as regras vão como atributos HTML:

```ts
// src/app/contato/contato.component.ts
import { Component } from '@angular/core';
import { FormsModule, NgForm } from '@angular/forms';

@Component({
  selector: 'app-contato',
  imports: [FormsModule],
  template: `
    <form #f="ngForm" (ngSubmit)="enviar(f)">
      <label for="nome">Nome</label>
      <input id="nome" name="nome" [(ngModel)]="modelo.nome"
             required minlength="3" #nome="ngModel">
      @if (nome.invalid && (nome.touched || f.submitted)) {
        <p class="erro">Informe ao menos 3 letras.</p>
      }

      <label for="email">E-mail</label>
      <input id="email" name="email" type="email"
             [(ngModel)]="modelo.email" required email #email="ngModel">
      @if (email.invalid && (email.touched || f.submitted)) {
        <p class="erro">Informe um e-mail válido.</p>
      }

      <button type="submit">Enviar</button>
    </form>
  `,
})
export class ContatoComponent {
  modelo = { nome: '', email: '' };

  enviar(f: NgForm): void {
    if (f.invalid) { return; }
    console.log('Enviando', this.modelo);
    f.resetForm({ nome: '', email: '' });
  }
}
```

Os pedaços importantes:

- `#f="ngForm"` guarda o formulário inteiro numa variável de template (com `valid`, `submitted`...), e `#nome="ngModel"` guarda o estado de **um campo**.
- Os atributos `required`, `minlength` e `email` viram **validadores do Angular**. Repare que o Angular desliga a validação nativa do navegador (ele coloca `novalidate` no `<form>` por você), e a que vale é a dele.
- O Angular também aplica **classes CSS automáticas** a cada campo: `ng-valid`/`ng-invalid`, `ng-touched`/`ng-untouched`, `ng-dirty`/`ng-pristine`. Um `input.ng-invalid.ng-touched { border-color: crimson; }` já pinta de vermelho os campos errados que o usuário visitou.

> [!CUIDADO] ngModel dentro de um form exige o atributo name
> Um `<input [(ngModel)]="x">` dentro de um `<form>` **sem `name`** quebra com um erro avisando que o `name` é obrigatório (ou que o controle precisa ser declarado `standalone`). É o `name` que o Angular usa como chave do campo no formulário, lembra do `name` do HTML, no Capítulo 2?

O template-driven é ótimo para um campo de busca ou um contato com três campos. Para formulários grandes, com regras entre campos e listas dinâmicas, o modelo espalhado pelo template vira bagunça e é difícil de testar. É aí que entra o reativo.

## Reactive Forms: o pergaminho desenhado em código

No estilo reativo, o formulário é um **objeto da classe**, criado antes de o template existir. O template apenas se liga a ele com `[formGroup]` e `formControlName`.

### Estilo clássico (o que tutoriais e projetos legados usam)

```ts
// src/app/aventureiro/inscricao.component.ts
import { Component, OnInit } from '@angular/core';
import { NgIf } from '@angular/common';
import {
  FormBuilder, FormGroup, ReactiveFormsModule, Validators,
} from '@angular/forms';

@Component({
  selector: 'app-inscricao',
  // Num projeto com NgModules, estes imports iriam no módulo.
  imports: [ReactiveFormsModule, NgIf],
  template: `
    <form [formGroup]="pergaminho" (ngSubmit)="inscrever()">
      <input formControlName="apelido" placeholder="Apelido"
             aria-label="Apelido">
      <p *ngIf="pergaminho.get('apelido')?.invalid &&
                pergaminho.get('apelido')?.touched">Mínimo de 3 letras.</p>

      <input formControlName="nivel" type="number" placeholder="Nível"
             aria-label="Nível">
      <p *ngIf="pergaminho.get('nivel')?.invalid">Nível de 1 a 99.</p>

      <button type="submit">Inscrever</button>
    </form>
  `,
})
export class InscricaoComponent implements OnInit {
  pergaminho!: FormGroup;

  constructor(private fb: FormBuilder) {}

  ngOnInit(): void {
    this.pergaminho = this.fb.group({
      apelido: ['', [Validators.required, Validators.minLength(3)]],
      nivel: [1, [
        Validators.required, Validators.min(1), Validators.max(99),
      ]],
    });
  }

  inscrever(): void {
    if (this.pergaminho.valid) {
      console.log('Aventureiro inscrito:', this.pergaminho.value);
    }
  }
}
```

O `FormBuilder` é só um atalho: `fb.group({ apelido: ['', validadores] })` cria um `FormGroup` com um `FormControl` por chave (o primeiro item do array é o valor inicial, o segundo, as regras). O `pergaminho!` com exclamação existe porque a propriedade só é atribuída no `ngOnInit`.

### Estilo moderno (o que o Angular recomenda hoje)

```ts
// src/app/features/usuarios/usuario-form.component.ts
import { Component, inject } from '@angular/core';
import {
  AbstractControl, NonNullableFormBuilder, ReactiveFormsModule, Validators,
} from '@angular/forms';

@Component({
  selector: 'app-usuario-form',
  imports: [ReactiveFormsModule],
  template: `
    <form [formGroup]="form" (ngSubmit)="salvar()">
      <label for="nome">Nome</label>
      <input id="nome" formControlName="nome">
      @if (form.controls.nome.touched && form.controls.nome.invalid) {
        <p class="erro">{{ erro(form.controls.nome) }}</p>
      }

      <label for="email">E-mail</label>
      <input id="email" type="email" formControlName="email">
      @if (form.controls.email.touched && form.controls.email.invalid) {
        <p class="erro">{{ erro(form.controls.email) }}</p>
      }

      <button type="submit">Salvar</button>
    </form>
  `,
})
export class UsuarioFormComponent {
  private fb = inject(NonNullableFormBuilder);

  form = this.fb.group({
    nome: ['', [Validators.required, Validators.minLength(3)]],
    email: ['', [Validators.required, Validators.email]],
  });

  erro(c: AbstractControl): string {
    if (c.hasError('required')) { return 'Campo obrigatório.'; }
    if (c.hasError('minlength')) {
      const min = c.getError('minlength').requiredLength;
      return `Mínimo de ${min} caracteres.`;
    }
    if (c.hasError('email')) { return 'E-mail inválido.'; }
    return '';
  }

  salvar(): void {
    if (this.form.invalid) {
      this.form.markAllAsTouched(); // faz todos os erros aparecerem
      return;
    }
    // getRawValue() devolve o tipo completo: { nome: string; email: string }
    console.log('Enviar para a API:', this.form.getRawValue());
  }
}
```

O que mudou, e por quê:

- **`inject(NonNullableFormBuilder)`** em vez de constructor. A variante *non-nullable* cria controles que **nunca valem `null`**: o `reset()` volta ao valor inicial (`''`), e não a `null`.
- O formulário é criado no inicializador do campo, **sem `ngOnInit` e sem `!`**.
- É um formulário **tipado**: `form.controls.nome` é um `FormControl<string>`, e um erro de digitação (`form.controls.nomee`) o TypeScript pega na hora. Já o `form.value` é `Partial<...>` (campos desabilitados somem dele); para o tipo completo, use `getRawValue()`.
- Os erros usam `@if`, e uma função `erro()` traduz os códigos de erro (`required`, `minlength`, `email`) em mensagens, em um lugar só.

> [!DICA] Não desabilite o botão às cegas
> `[disabled]="form.invalid"` parece elegante, mas o usuário clica num botão morto e **não sabe por quê**. Deixe o botão ativo, e no clique use `markAllAsTouched()` para exibir todas as mensagens. Quem não preenche algo precisa ver *o quê*. Mostre erro quando o campo foi visitado (`touched`) ou o envio foi tentado, nunca com o formulário recém-aberto, para não receber o usuário com uma tela vermelha.

> [!DICA] Erro também é para quem não enxerga a tela
> Aprendiz, uma mensagem vermelha que só aparece visualmente deixa de fora quem usa leitor de tela (Capítulo 2). Ligue a mensagem ao campo com `aria-describedby`, marque o campo com `aria-invalid` e dê `role="alert"` ao erro, para ele ser anunciado quando surgir:
>
> ```html
> <input id="nome" formControlName="nome" aria-describedby="nome-erro"
>        [attr.aria-invalid]="form.controls.nome.invalid">
> @if (form.controls.nome.touched && form.controls.nome.invalid) {
>   <p id="nome-erro" role="alert">{{ erro(form.controls.nome) }}</p>
> }
> ```

## Os validadores nativos

| Validador | Regra |
|---|---|
| `Validators.required` | Não pode ser vazio |
| `Validators.minLength(n)` / `maxLength(n)` | Tamanho do texto |
| `Validators.min(n)` / `max(n)` | Valor numérico |
| `Validators.email` | Formato de e-mail |
| `Validators.pattern(regex)` | Expressão regular |

Cada validador devolve `null` quando o valor está **válido** e um objeto de erro quando não (`{ minlength: { requiredLength: 3, actualLength: 1 } }`). A chave é o código do erro, e é por ela que o `hasError('minlength')` pergunta.

> [!CUIDADO] minLength e pattern ignoram campo vazio
> Os validadores de tamanho, de padrão e de faixa só reclamam de um valor **preenchido**: um campo vazio passa em `minLength(3)` e em `pattern(...)`. Quem cobra "não pode ficar vazio" é o `required`. Por isso as listas aparecem em dupla, como `[Validators.required, Validators.minLength(3)]`. Para um CEP, por exemplo: `Validators.pattern(/^\d{5}-?\d{3}$/)` junto de `required`.

## Validadores customizados e cruzados

Quando as regras do negócio não cabem nos nativos, você escreve **uma função**. Ela recebe o controle e devolve `null` (válido) ou um objeto de erro:

```ts
// src/app/shared/validadores.ts
import { AbstractControl, ValidationErrors, ValidatorFn } from '@angular/forms';

// Validador com parâmetro: uma função que DEVOLVE o validador.
export function palavrasProibidas(proibidas: string[]): ValidatorFn {
  return (controle: AbstractControl): ValidationErrors | null => {
    const valor = String(controle.value ?? '').toLowerCase();
    const achada = proibidas.find((p) => valor.includes(p));
    return achada ? { proibida: { palavra: achada } } : null;
  };
}

// Validador de GRUPO (cruzado): compara dois campos.
export const senhasIguais: ValidatorFn = (grupo: AbstractControl) => {
  const senha = grupo.get('senha')?.value;
  const confirmar = grupo.get('confirmarSenha')?.value;
  return senha === confirmar ? null : { senhasDiferentes: true };
};
```

Você os usa como os nativos. O `palavrasProibidas` vai na lista do campo; o `senhasIguais`, no **grupo**, porque precisa enxergar dois campos:

```ts
nome: ['', [Validators.required, palavrasProibidas(['admin', 'root'])]],
// ...
}, { validators: senhasIguais });  // segundo argumento do fb.group(...)
```

A pegadinha da validação cruzada: o erro `senhasDiferentes` pertence ao **grupo**, não ao campo `confirmarSenha`. Para exibi-lo, pergunte ao grupo: `form.hasError('senhasDiferentes')`.

## Validação assíncrona

Algumas regras só o servidor conhece, como "este e-mail já está em uso?". O validador assíncrono devolve um **Observable** (ou uma `Promise`) que emite o resultado (o RxJS inteiro é o Capítulo 15):

```ts
// src/app/shared/email-disponivel.validator.ts
import { inject } from '@angular/core';
import { AbstractControl, AsyncValidatorFn } from '@angular/forms';
import { map } from 'rxjs';
import { UsuarioService } from '../features/usuarios/usuario.service';

// Chame no constructor ou num campo: usa inject().
export function emailDisponivel(): AsyncValidatorFn {
  const servico = inject(UsuarioService);
  return (controle: AbstractControl) =>
    servico.emailEmUso(controle.value).pipe(
      map((emUso) => (emUso ? { emailEmUso: true } : null)),
    );
}
```

Para o exemplo rodar sem API, acrescente ao `UsuarioService` do Capítulo 12 um método que simula a latência da rede (com `import { Observable, delay, of } from 'rxjs'`):

```ts
// src/app/features/usuarios/usuario.service.ts (acrescente)
emailEmUso(email: string): Observable<boolean> {
  const emUso = this.usuarios.some((u) => u.email === email.toLowerCase());
  return of(emUso).pipe(delay(500)); // no Capítulo 16 vira uma chamada HTTP
}
```

Ligue-o ao campo com `asyncValidators` e `updateOn: 'blur'`, para não consultar o servidor a cada tecla:

```ts
email: ['', {
  validators: [Validators.required, Validators.email],
  asyncValidators: [emailDisponivel()],
  updateOn: 'blur',          // valida quando o usuário sai do campo
}],
```

Três regras do jogo assíncrono: (1) ele **só roda se os validadores síncronos passarem**, para não gastar uma chamada com "abc"; (2) enquanto roda, o estado do campo é `pending`, ótimo para um "verificando..." (`form.controls.email.pending`); (3) o Observable **precisa completar** (`of` e as chamadas HTTP completam sozinhos).

## FormArray: campos que se multiplicam

E se o usuário puder cadastrar **várias tarefas** no mesmo pergaminho (a relação `Usuario` → `Tarefa`)? O `FormArray` é uma lista de controles que cresce e encolhe:

```ts
// dentro do UsuarioFormComponent
form = this.fb.group({
  nome: ['', Validators.required],
  tarefas: this.fb.array(
    [this.fb.control('', Validators.required)], // começa com uma
    Validators.required,                        // e exige ao menos uma
  ),
});

get tarefas() { return this.form.controls.tarefas; }

adicionarTarefa(): void {
  this.tarefas.push(this.fb.control('', Validators.required));
}

removerTarefa(indice: number): void {
  this.tarefas.removeAt(indice);
}
```

```html
<div formArrayName="tarefas">
  @for (ctrl of tarefas.controls; track ctrl; let i = $index) {
    <div>
      <input [formControlName]="i" placeholder="Título da tarefa">
      <button type="button" (click)="removerTarefa(i)">Remover</button>
    </div>
  }
</div>
<button type="button" (click)="adicionarTarefa()">+ Tarefa</button>
```

Repare no `track ctrl`: o próprio **controle** é a identidade da linha (lembra do `track` do Capítulo 11?). Assim, ao remover a segunda tarefa, o campo digitado na terceira não "escorrega" para o lugar errado. E os botões têm `type="button"`, senão cada um **enviaria o formulário** (lembra do `<button>` sem `type`, no Capítulo 2?).

## Enviando e preenchendo

Na hora de enviar, `getRawValue()` entrega o objeto pronto, e você o ajusta ao que a API espera (o `CriarUsuario` do contrato, Capítulo 22). Para o caminho de volta, o de **editar** um usuário existente, o `patchValue` preenche o formulário com os dados que vieram da API:

```ts
salvar(): void {
  if (this.form.invalid) { this.form.markAllAsTouched(); return; }

  const { nome, email, tarefas } = this.form.getRawValue();
  const dto = { nome, email };          // o que POST /usuarios espera
  console.log('Enviar', dto, 'tarefas:', tarefas);

  this.form.reset();                    // volta aos valores iniciais
}

carregar(u: Usuario): void {
  this.form.patchValue({ nome: u.nome, email: u.email }); // parcial: ok
}
```

Dois hábitos de quem já viu usuário clicar duas vezes. Ligue o envio ao `(ngSubmit)` do `<form>`, e não ao `(click)` do botão: assim a tecla Enter, dentro de um campo, também envia, e o formulário funciona só com o teclado (Capítulo 2). E, quando o envio chamar a API (Capítulo 16), guarde um estado `enviando` e ignore novos envios até a resposta chegar, para o usuário impaciente não criar o mesmo usuário três vezes.

Repare que o **modelo do formulário não precisa ser igual ao DTO**: o `confirmarSenha` existe só para a validação, e as tarefas talvez vão numa chamada à parte. Monte o objeto que a API pede, em vez de despejar o `form.value` inteiro.

Outro uso dos estados: o `form.dirty` diz se o usuário **mexeu** no formulário, e é a base do `canDeactivate` do Capítulo 13, que pergunta "descartar as alterações?" antes de deixar o usuário sair da tela. Já o `control.disable()` tira um campo da validação e do `form.value` (mas o `getRawValue()` continua trazendo o valor dele).

O `setValue` exige **todos** os campos; o `patchValue` aceita um pedaço. Quando a **API** recusar o que o navegador aceitou (um e-mail duplicado, por exemplo), você pode pendurar o erro no campo com `controle.setErrors({ servidor: 'mensagem' })`. O Capítulo 24 mostra esse caminho completo.

## Reagindo ao que o usuário digita

Todo controle expõe **Observables** que emitem a cada mudança: `valueChanges` (o valor) e `statusChanges` (o estado de validade). E um campo solto, sem `FormGroup`, também pode ser um `FormControl`, ligado com `[formControl]`, como uma caixa de busca:

```ts
// src/app/features/usuarios/busca-usuario.component.ts
import { Component } from '@angular/core';
import { FormControl, ReactiveFormsModule } from '@angular/forms';

@Component({
  selector: 'app-busca-usuario',
  imports: [ReactiveFormsModule],
  template: `<input type="search" [formControl]="busca" placeholder="Buscar">`,
})
export class BuscaUsuarioComponent {
  busca = new FormControl('', { nonNullable: true });

  constructor() {
    this.busca.valueChanges.subscribe((termo) => {
      console.log('Digitou:', termo);
    });
  }
}
```

O Angular emite um valor **a cada tecla**. Para esperar o usuário parar de digitar (`debounceTime`) e cancelar buscas obsoletas (`switchMap`), você precisa do RxJS, que é o Capítulo 15 (e o exemplo clássico dele é justamente este campo de busca). Como o controle pertence ao componente, o `subscribe` acima morre junto com ele, sem vazamento.

> [!ROSETA] Pedra de Roseta: validação no .NET
> As mesmas regras vão existir **de novo** no servidor, e nesse mundo elas têm nomes quase iguais:
>
> | Mundo TS/Angular | Mundo C#/.NET |
> |---|---|
> | `Validators.required` | `[Required]` |
> | `Validators.minLength(3)` | `[MinLength(3)]` ou `[StringLength]` |
> | `Validators.email` | `[EmailAddress]` |
> | `Validators.min/max` | `[Range(min, max)]` |
> | `Validators.pattern(regex)` | `[RegularExpression("...")]` |
> | Validador customizado (função) | `ValidationAttribute` ou `Must(...)` do FluentValidation |
> | Validador de grupo (cruzado) | `IValidatableObject.Validate` |
> | Validador assíncrono | `MustAsync(...)` do FluentValidation |
> | `form.valid` | `ModelState.IsValid` (automático com `[ApiController]`) |
>
> ```csharp
> using System.ComponentModel.DataAnnotations;
>
> public record CriarUsuarioDto(
>     [property: Required, MinLength(3)] string Nome,
>     [property: Required, EmailAddress] string Email);
> ```
>
> Se a regra falhar, o `[ApiController]` responde sozinho `400` com um `ProblemDetails` cujo campo `errors` lista as mensagens por propriedade (`"Nome": ["..."]`). É isso que o Capítulo 24 devolve ao `setErrors` do formulário. Voltaremos ao FluentValidation no Capítulo 21.
>
> **Onde o paralelo acaba:** no Angular, cada erro é um **código** (`minlength`) com parâmetros, e você escreve as mensagens; no .NET, o servidor já devolve **mensagens** prontas. E, principalmente, a validação do Angular é **conforto** (o usuário pode burlar tudo pelas DevTools); a do .NET é a que **protege** o sistema. Escreva as duas.

## Missões práticas

> [!MISSAO] Missão 14.1 — O pergaminho simples
> Crie um formulário *template-driven* de contato com **nome** (obrigatório, mínimo 3 letras), **e-mail** (obrigatório, formato válido) e **mensagem** (obrigatória). Mostre cada erro só depois de o campo ser visitado ou de o envio ser tentado, pinte de vermelho os campos inválidos visitados usando as classes `ng-invalid` e `ng-touched`, e, ao enviar um formulário válido, registre os dados no console e limpe o formulário.
>
> **Quando terminar:** (1) nenhum erro aparece com o formulário recém-aberto; (2) clicar em "Enviar" vazio mostra os três erros; (3) a borda vermelha vem do CSS das classes `ng-*`, sem código extra; (4) depois de enviar, o formulário volta limpo e sem erros. *Gabarito no Apêndice D.*

> [!MISSAO] Missão 14.2 — O selo da inscrição
> Crie um formulário **reativo tipado** para inscrever um grupo numa expedição, com `NonNullableFormBuilder`: **contato** (o e-mail do líder; obrigatório e válido) e **lema** do grupo (obrigatório, mínimo 8 caracteres). Use uma função `erro()` para as mensagens, `markAllAsTouched()` quando o envio for inválido e `getRawValue()` para registrar os dados no console.
>
> **Quando terminar:** (1) `form.controls.contato` é um `FormControl<string>` (o editor reconhece o tipo); (2) enviar vazio mostra os dois erros de uma vez; (3) a mensagem de lema curto diz o mínimo (8) lendo `requiredLength`; (4) enviar válido imprime `{ contato, lema }`. *Gabarito no Apêndice D.*

> [!MISSAO] Missão 14.3 — O pergaminho completo (desafio do chefe)
> Monte o `UsuarioFormComponent` completo, com:
>
> - **nome** (obrigatório, mínimo 3, e sem as palavras `admin` e `root`, com um validador customizado);
> - **e-mail** (obrigatório e válido), com validador **assíncrono** "já em uso" (usando `emailEmUso` do `UsuarioService`, com `updateOn: 'blur'`) e um "Verificando..." enquanto o estado for `pending`;
> - **senha** e **confirmar senha**, com validador de grupo `senhasIguais` e mensagem própria;
> - **tarefas** em um `FormArray`, com botões de adicionar e remover e **pelo menos uma** obrigatória;
> - envio que monta `{ nome, email, tarefas }`, registra no console e reinicia o formulário.
>
> **Quando terminar:** (1) `admin` no nome mostra o erro customizado; (2) o e-mail `ana@guilda.dev` mostra "já em uso" meio segundo depois de sair do campo; (3) senhas diferentes mostram a mensagem de grupo; (4) remover a segunda tarefa preserva o texto digitado na terceira; (5) enviar inválido mostra todos os erros, e enviar válido imprime o objeto e limpa tudo. *Gabarito no Apêndice D.*

> [!LOOT] Loot do Capítulo 14
> - Dois estilos, as mesmas peças (`FormControl`, `FormGroup`, `FormArray`): *template-driven* (`ngModel`, `FormsModule`) para o pequeno; *reactive* (`ReactiveFormsModule`) para o resto.
> - Formulários tipados com `NonNullableFormBuilder`: `controls` tipado, `reset()` sem `null`, `getRawValue()` para o tipo completo.
> - Estados: `valid`, `pending`, `touched`, `dirty`. Mostre erros em `touched` ou após tentar enviar; use `markAllAsTouched()` no envio inválido.
> - Validador = função que devolve `null` (válido) ou `{ codigo: ... }`. De grupo para regras entre campos; o erro mora no **grupo**.
> - Assíncrono devolve Observable, só roda se os síncronos passarem, deixa o campo `pending`; combine com `updateOn: 'blur'`.
> - `FormArray` para listas dinâmicas, com `track` no controle e `type="button"` nos botões internos.
> - No .NET: `[Required]`, `[EmailAddress]`, FluentValidation e `ModelState`. A validação do Angular é conforto; a do servidor é segurança.
>
> **Perguntas de revisão**
> 1. Por que o `form.value` de um formulário tipado é `Partial`, e o que usar para o tipo completo?
> 2. Onde fica o erro de um validador de grupo, no grupo ou em um dos campos? Como exibi-lo?
> 3. Por que um validador assíncrono costuma vir com `updateOn: 'blur'`, e por que só roda depois dos síncronos?

## Gabarito

### Missão 14.1

```ts
// src/app/contato/contato.component.ts
import { Component } from '@angular/core';
import { FormsModule, NgForm } from '@angular/forms';

@Component({
  selector: 'app-contato',
  imports: [FormsModule],
  styles: `input.ng-invalid.ng-touched, textarea.ng-invalid.ng-touched {
    border: 2px solid crimson;
  }`,
  template: `
    <form #f="ngForm" (ngSubmit)="enviar(f)">
      <input name="nome" placeholder="Nome" [(ngModel)]="modelo.nome"
             required minlength="3" #nome="ngModel">
      @if (nome.invalid && (nome.touched || f.submitted)) {
        <p>Informe ao menos 3 letras.</p>
      }

      <input name="email" type="email" placeholder="E-mail"
             [(ngModel)]="modelo.email" required email #email="ngModel">
      @if (email.invalid && (email.touched || f.submitted)) {
        <p>Informe um e-mail válido.</p>
      }

      <textarea name="mensagem" placeholder="Mensagem"
                [(ngModel)]="modelo.mensagem" required
                #mensagem="ngModel"></textarea>
      @if (mensagem.invalid && (mensagem.touched || f.submitted)) {
        <p>Escreva uma mensagem.</p>
      }

      <button type="submit">Enviar</button>
    </form>
  `,
})
export class ContatoComponent {
  modelo = { nome: '', email: '', mensagem: '' };

  enviar(f: NgForm): void {
    if (f.invalid) { return; }
    console.log('Contato enviado:', this.modelo);
    f.resetForm({ nome: '', email: '', mensagem: '' });
  }
}
```

O `f.submitted` faz os erros aparecerem no envio vazio; `resetForm` limpa valores **e** estados (`touched`, `submitted`). A borda vermelha vem só do CSS, que usa as classes `ng-invalid` e `ng-touched` aplicadas automaticamente pelo Angular. (Para o gabarito ficar curto, os campos usam só `placeholder`; num projeto de verdade, cada campo leva o seu `<label>`, como no Capítulo 2.)

### Missão 14.2

```ts
// src/app/expedicao/expedicao-form.component.ts
import { Component, inject } from '@angular/core';
import {
  AbstractControl, NonNullableFormBuilder, ReactiveFormsModule, Validators,
} from '@angular/forms';

@Component({
  selector: 'app-expedicao-form',
  imports: [ReactiveFormsModule],
  template: `
    <form [formGroup]="form" (ngSubmit)="enviar()">
      <input type="email" formControlName="contato"
             placeholder="E-mail do líder">
      @if (form.controls.contato.touched && form.controls.contato.invalid) {
        <p>{{ erro(form.controls.contato) }}</p>
      }
      <input formControlName="lema" placeholder="Lema do grupo">
      @if (form.controls.lema.touched && form.controls.lema.invalid) {
        <p>{{ erro(form.controls.lema) }}</p>
      }
      <button type="submit">Partir em expedição</button>
    </form>
  `,
})
export class ExpedicaoFormComponent {
  private fb = inject(NonNullableFormBuilder);

  form = this.fb.group({
    contato: ['', [Validators.required, Validators.email]],
    lema: ['', [Validators.required, Validators.minLength(8)]],
  });

  erro(c: AbstractControl): string {
    if (c.hasError('required')) { return 'Campo obrigatório.'; }
    if (c.hasError('email')) { return 'E-mail inválido.'; }
    if (c.hasError('minlength')) {
      const minimo = c.getError('minlength').requiredLength;
      return `O lema precisa de ao menos ${minimo} caracteres.`;
    }
    return '';
  }

  enviar(): void {
    if (this.form.invalid) {
      this.form.markAllAsTouched();
      return;
    }
    // { contato: '...', lema: '...' }
    console.log('Expedição formada:', this.form.getRawValue());
  }
}
```

### Missão 14.3

```ts
// src/app/features/usuarios/usuario-form.component.ts
import { Component, inject } from '@angular/core';
import {
  AbstractControl, NonNullableFormBuilder, ReactiveFormsModule, Validators,
} from '@angular/forms';
import { emailDisponivel } from '../../shared/email-disponivel.validator';
import { palavrasProibidas, senhasIguais } from '../../shared/validadores';

@Component({
  selector: 'app-usuario-form',
  imports: [ReactiveFormsModule],
  template: `
    <form [formGroup]="form" (ngSubmit)="salvar()">
      <input formControlName="nome" placeholder="Nome">
      @if (form.controls.nome.touched && form.controls.nome.invalid) {
        <p>{{ erro(form.controls.nome) }}</p>
      }

      <input type="email" formControlName="email" placeholder="E-mail">
      @if (form.controls.email.pending) { <p>Verificando...</p> }
      @if (form.controls.email.touched && form.controls.email.invalid) {
        <p>{{ erro(form.controls.email) }}</p>
      }

      <input type="password" formControlName="senha" placeholder="Senha">
      <input type="password" formControlName="confirmarSenha"
             placeholder="Confirmar senha">
      @if (form.hasError('senhasDiferentes')
           && form.controls.confirmarSenha.touched) {
        <p>As senhas não coincidem.</p>
      }

      <div formArrayName="tarefas">
        @for (ctrl of tarefas.controls; track ctrl; let i = $index) {
          <div>
            <input [formControlName]="i" placeholder="Título da tarefa">
            <button type="button" (click)="remover(i)">Remover</button>
          </div>
        }
      </div>
      <button type="button" (click)="adicionar()">+ Tarefa</button>

      <button type="submit">Salvar</button>
    </form>
  `,
})
export class UsuarioFormComponent {
  private fb = inject(NonNullableFormBuilder);

  form = this.fb.group(
    {
      nome: ['', [
        Validators.required,
        Validators.minLength(3),
        palavrasProibidas(['admin', 'root']),
      ]],
      email: ['', {
        validators: [Validators.required, Validators.email],
        asyncValidators: [emailDisponivel()],
        updateOn: 'blur',
      }],
      senha: ['', [Validators.required, Validators.minLength(6)]],
      confirmarSenha: ['', Validators.required],
      tarefas: this.fb.array(
        [this.fb.control('', Validators.required)],
        Validators.required, // lista vazia = erro: exige ao menos uma
      ),
    },
    { validators: senhasIguais },
  );

  get tarefas() { return this.form.controls.tarefas; }

  adicionar(): void {
    this.tarefas.push(this.fb.control('', Validators.required));
  }

  remover(indice: number): void { this.tarefas.removeAt(indice); }

  erro(c: AbstractControl): string {
    if (c.hasError('required')) { return 'Campo obrigatório.'; }
    if (c.hasError('minlength')) { return 'Texto curto demais.'; }
    if (c.hasError('email')) { return 'E-mail inválido.'; }
    if (c.hasError('emailEmUso')) { return 'Este e-mail já está em uso.'; }
    if (c.hasError('proibida')) {
      return `Não use "${c.getError('proibida').palavra}".`;
    }
    return '';
  }

  salvar(): void {
    if (this.form.invalid) {
      this.form.markAllAsTouched();
      return;
    }
    const { nome, email, tarefas } = this.form.getRawValue();
    console.log('Enviar:', { nome, email, tarefas });
    this.form.reset();
  }
}
```

Os validadores `palavrasProibidas` e `senhasIguais` (`shared/validadores.ts`) e `emailDisponivel` (`shared/email-disponivel.validator.ts`) são os do capítulo, e o `UsuarioService` ganhou o método `emailEmUso`. O `senhasIguais` está no **grupo** (segundo argumento do `fb.group`), por isso a mensagem consulta `form.hasError(...)`. O `track ctrl` mantém cada linha ligada ao seu controle, então remover a segunda tarefa não desloca o texto da terceira. O `Validators.required` no `FormArray` garante pelo menos uma tarefa: uma lista vazia conta como "sem valor". (Já o `minLength(1)` **não** serve aqui: os validadores de tamanho ignoram valores vazios e deixariam a lista vazia passar.)
