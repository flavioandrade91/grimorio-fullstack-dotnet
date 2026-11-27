---
numero: 18
titulo: C# para Quem Vem do TypeScript
subtitulo: O idioma do Reino do Servidor
---

> [!CONTO] A travessia da fronteira
> Você passou meses no Reino do JavaScript e do TypeScript. Conhece as tavernas, os atalhos e até os bandidos (`undefined is not a function`, alguém?). Agora a estrada leva ao Reino do C#, onde mora o servidor. Boa notícia: é um reino vizinho, com idioma parecido (chaves, `class`, `async/await`). Não é coincidência: o arquiteto Anders Hejlsberg está por trás do C# e do TypeScript.
>
> A diferença é de **cultura**. No TypeScript, o guarda da alfândega (o compilador) confere sua bagagem na saída e depois **vai embora**: na viagem, só o JavaScript puro segue em frente. Em C#, cada mala continua etiquetada o caminho inteiro. Os tipos existem de verdade.

## O que você vai conquistar

- Criar e rodar um programa C# com a CLI do .NET, escolhendo o tipo certo para cada dado e lidando com `null` sem sustos.
- Modelar o domínio com classes, propriedades, herança, `abstract` e `record`.
- Usar interfaces, generics e coleções (`List<T>`, `Dictionary<K,V>`).
- Transformar dados com LINQ, o `map/filter/reduce` do C#.
- Escrever código assíncrono com `async`/`await` e `Task`.

## Seu primeiro programa em C#

O TypeScript é *transpilado* para JavaScript, e um motor JS executa o resultado. O C# é *compilado* para uma linguagem intermediária (IL), empacotada num **assembly** (um arquivo `.dll`), que o **runtime do .NET** converte em código de máquina na hora de rodar. Para você, isso vira um comando só:

```bash
dotnet new console -n Aventura
cd Aventura
dotnet run
```

O template cria o `Program.cs`, com **instruções de nível superior** (*top-level statements*: sem `class Program`, sem `Main`, só o código), e o `Aventura.csproj`, o "package.json" do projeto:

```csharp
// Program.cs
Console.WriteLine("Olá, Guilda!");
```

```xml
<Project Sdk="Microsoft.NET.Sdk">
  <PropertyGroup>
    <OutputType>Exe</OutputType>
    <TargetFramework>net10.0</TargetFramework>
    <ImplicitUsings>enable</ImplicitUsings>
    <Nullable>enable</Nullable>
  </PropertyGroup>
</Project>
```

O `net10.0` acompanha o seu SDK (os exemplos do livro valem também para `net8.0` e `net9.0`). `ImplicitUsings` importa sozinho os namespaces comuns (`System`, `System.Linq`...) e `Nullable` liga a checagem de nulos.

| Mundo JS/TS | Mundo .NET |
|---|---|
| `package.json` | arquivo `.csproj` |
| `npm install pacote` | `dotnet add package Pacote` (repositório: NuGet) |
| `tsc`, `ng build` | `dotnet build` |
| `ng serve` | `dotnet run`, `dotnet watch` |
| `import { X } from "..."` | `using Namespace;` |

Cada tipo vive num **namespace** (uma "pasta lógica" de nomes, como `Guilda.Api.Models`). O estilo moderno o declara numa linha no topo do arquivo: `namespace Guilda.Api.Models;`.

## Tipos, var e a decisão entre double e decimal

Em TypeScript existe um `number` para tudo. Em C#, o tipo numérico depende do que você quer guardar:

| TypeScript | C# | Observação |
|---|---|---|
| `number` (inteiro) | `int`, `long` | `int` vai até cerca de 2 bilhões |
| `number` (decimal) | `double`, `decimal` | `decimal` para dinheiro |
| `string` | `string` | aspas duplas; `char` usa aspas simples |
| `boolean` | `bool` | só `true` ou `false` |
| `null`, `undefined` | `null` | existe um só "nada" |
| `any`, `unknown` | `object` | `dynamic` existe, mas evite |
| `Date` | `DateTime`, `DateOnly` | datas e horas |

```csharp
string nome = "Ana";
int nivel = 12;
decimal preco = 19.99m;

var mensagem = $"{nome} (nível {nivel}) custa {preco:C2}";
Console.WriteLine(mensagem);

Console.WriteLine(7 / 2);        // 3 (divisão inteira!)
Console.WriteLine(0.1 + 0.2);    // 0,30000000000000004
Console.WriteLine(0.1m + 0.2m);  // 0,3

var contador = 10;               // inferido como int, para sempre
contador += 5;
// contador = "dez";             // erro CS0029: string não vira int
```

Pontos que mudam a sua cabeça:

- **`var` não é `any`.** O compilador *infere* o tipo pelo valor inicial e o trava, como o `let x = 10` do TypeScript. Só vale para variáveis locais.
- **`$"..."`** é a interpolação, o `` `...${x}` `` do JS. O `:C2` formata como moeda conforme a cultura do sistema (as saídas deste capítulo mostram pt-BR, com vírgula decimal).
- **`decimal`** (sufixo `m`) guarda frações decimais exatas: é o tipo do dinheiro. `double` é binário, como o `number` do JS, e herda o mesmo `0.1 + 0.2`.
- **Valor x referência.** `int`, `bool`, `DateTime` e `struct`s são copiados na atribuição; `class`, arrays e `string` são referências. A `string` é imutável e o `==` compara o **conteúdo**.
- **Não há `const` de execução como o do JS.** O `const` do C# é para constantes de compilação; para valores imutáveis por objeto, use `readonly` ou propriedades só com `get`.

> [!CUIDADO] Divisão de inteiros e estouro silencioso
> `7 / 2` vale `3`, porque dois `int` geram um `int`. E `int.MaxValue + 1` não dá erro: dá a volta e vira um número negativo (o bloco `checked { }` liga a verificação). Dinheiro em `double` acumula erro de arredondamento; em `decimal`, não.

## Nulos: o mesmo inimigo, outras armas

O C# moderno enfrenta o `null` como o TypeScript com `strictNullChecks`. Com `<Nullable>enable</Nullable>`, tipos de referência **não aceitam** `null` a menos que você declare com `?`:

```csharp
string? apelido = null;                    // pode ser nulo: declarado com ?
Console.WriteLine(apelido?.ToUpper());     // ?. devolve null, não explode
Console.WriteLine(apelido ?? "(sem apelido)");

apelido ??= "Mago";                        // atribui só se estiver nulo
Console.WriteLine(apelido.Length);         // o compilador sabe que não é nulo

int? idade = null;                         // tipo valor nulável: Nullable<int>
Console.WriteLine(idade ?? -1);

string nome = null;                        // aviso CS8600
Console.WriteLine(nome.Length);            // aviso CS8602: possível nulo
```

Os operadores `?.`, `??` e `??=` são idênticos aos do JavaScript, e o `!` ("confie em mim, não é nulo") é igual ao do TS. Duas diferenças:

- Os problemas de nulos saem como **avisos** (*warnings*), não erros. O programa compila e, no trecho acima, estoura `NullReferenceException` na execução. Trate-os como erros: no `.csproj`, `<WarningsAsErrors>nullable</WarningsAsErrors>`.
- Tipos de **valor** (`int`, `bool`...) nunca são nulos; para permitir, use `int?`, um `Nullable<int>` com `.HasValue` e `.Value`.

## Fluxo de controle e pattern matching

`if`, `for`, `while` e `foreach` (o `for...of` do C#) funcionam como você já sabe. Três diferenças: a condição **tem de ser `bool`** (não existe *truthy/falsy*: `if (texto)` é erro de compilação); `==` **não faz coerção**; e o `switch` clássico não deixa "cair" de um `case` para outro. O brinquedo novo é a **expressão `switch`**, com *pattern matching*:

```csharp
int nivel = 25;

// switch como expressão: devolve valor, sem break
string titulo = nivel switch
{
    < 10 => "Novato",
    < 50 => "Aventureiro",
    _ => "Lenda"
};

// pattern matching: testa o tipo e já converte
object valor = 42;
string descricao = valor switch
{
    int i when i % 2 == 0 => "inteiro par",
    int => "inteiro ímpar",
    string s => $"texto de {s.Length} letras",
    _ => "outra coisa"
};
```

O `_` é o "qualquer outro caso". É o *narrowing* do TypeScript (`typeof x === "number"`), com sintaxe própria e muito mais expressivo.

## Classes, propriedades e herança

No Capítulo 7 você viu uma versão curta de `Funcionario` e `Gerente` em C#. Vamos destrinchá-la, traduzindo o exemplo do próprio Capítulo 7 (`abstract class Funcionario` com `id` público e só de leitura, `nome` protegido e `calcularBonus()` abstrato; `Gerente extends Funcionario` com 20% de bônus). Em C# (as instruções de nível superior vêm **antes** das declarações de tipos):

```csharp
var g = new Gerente(1, "Marina", 9500m, "Arsenal");
Console.WriteLine(g.Apresentar());
Console.WriteLine($"Bônus do Gerente: {g.CalcularBonus():C2}");

// var erro = new Funcionario(2, "Ana", 5000m); // erro CS0144: abstract

public abstract class Funcionario
{
    protected Funcionario(int id, string nome, decimal salario)
    {
        ArgumentOutOfRangeException.ThrowIfNegativeOrZero(salario); // guarda
        Id = id;
        Nome = nome;
        Salario = salario;
    }

    public int Id { get; }                // só leitura: atribuída no construtor
    protected string Nome { get; }        // visível só nesta classe e filhas
    public decimal Salario { get; }

    public abstract decimal CalcularBonus();
}

public class Gerente : Funcionario
{
    public Gerente(int id, string nome, decimal salario, string departamento)
        : base(id, nome, salario)         // equivalente ao super(...)
    {
        Departamento = departamento;
    }

    public string Departamento { get; set; }

    public override decimal CalcularBonus() => Salario * 0.2m;

    public string Apresentar() => $"{Nome} gerencia {Departamento}";
}
```

Saída (pt-BR): `Marina gerencia Arsenal` e `Bônus do Gerente: R$ 1.900,00`. O que há de novo para você:

- **Propriedades** (`{ get; set; }`) substituem o par campo + getter/setter. `{ get; }` sem `set` só pode ser atribuída no construtor (o `readonly` do TS). Existem ainda `{ get; init; }` (atribuída só na criação do objeto) e `{ get; private set; }`.
- **Os modificadores sobrevivem à compilação.** Em TypeScript, `private` e `protected` somem quando o código vira JS; em C#, continuam no assembly e o runtime os respeita.
- **`override` é obrigatório**, e só se sobrescreve o que foi marcado `abstract` ou `virtual`. Por padrão, métodos C# **não** são sobrescrevíveis.
- **`: base(...)`** é o `super(...)`, e vem na assinatura do construtor, antes do corpo.
- **Sobrecarga existe**: o mesmo método com parâmetros diferentes é permitido.
- **`this` nunca muda.** Acabou o drama do `this` perdido em callbacks.

| Modificador | Quem enxerga |
|---|---|
| `public` | todo mundo |
| `private` | só a própria classe (padrão dos membros) |
| `protected` | a classe e as suas filhas |
| `internal` | o mesmo projeto/assembly (padrão dos tipos) |

Duas ferramentas que o mercado usa o tempo todo em entidades:

```csharp
var u = new Usuario { Nome = "Ana", Email = "ana@guilda.dev" };
Console.WriteLine(u.Resumo);

public class Usuario
{
    public int Id { get; set; }
    public required string Nome { get; init; }     // obrigatória na criação
    public string Email { get; init; } = "";
    public bool Ativo { get; set; } = true;
    public string Resumo => $"{Nome} <{Email}>";   // propriedade calculada
}
```

O `new Usuario { ... }` é o **inicializador de objeto**, o *object literal* do C#, e o `required` obriga quem cria o objeto a preencher `Nome`. O C# 12 ainda traz os *construtores primários* (`class Departamento(string nome)`), parecidos com os *parameter properties* do TypeScript, mas em classes o parâmetro não vira propriedade sozinho.

> [!DICA] Convenções de nome do C#
> **Tipos, métodos e propriedades** usam `PascalCase` (`CalcularBonus`, `Nome`); **variáveis locais e parâmetros**, `camelCase`; campos privados costumam ter `_underscore`; interfaces começam com `I` (`IUsuarioService`); métodos assíncronos terminam em `Async`. Quem converte `Nome` em `nome` no JSON que chega ao Angular é o serializador (Capítulo 22). Não renomeie nada à mão.

## Records: DTOs sem cerimônia

Um **record** é uma classe feita para carregar dados. Numa linha, o compilador gera o construtor, as propriedades `init`, a igualdade por valor, um `ToString()` legível e o `with`:

```csharp
var ana = new UsuarioDto(1, "Ana", "ana@guilda.dev", true);

// "Copiar e alterar": o equivalente do spread { ...ana, ativo: false }
var inativa = ana with { Ativo = false };

Console.WriteLine(ana);
Console.WriteLine(inativa);

// Igualdade por valor (em classes comuns, seria por referência)
var copia = new UsuarioDto(1, "Ana", "ana@guilda.dev", true);
Console.WriteLine(ana == copia);               // True

// ana.Nome = "Outra";  // erro CS8852: propriedade só pode ser init

public record UsuarioDto(int Id, string Nome, string Email, bool Ativo);
```

A primeira impressão é `UsuarioDto { Id = 1, Nome = Ana, Email = ana@guilda.dev, Ativo = True }`. Use `record` para **DTOs** e valores imutáveis (você vai usá-los à exaustão nos Capítulos 19 a 22) e `class` para entidades com identidade e estado que muda, como o `Usuario` do banco. O record também aceita desconstrução, como o *destructuring* do JS: `var (id, nome, _, _) = ana;`.

## Interfaces e generics

Uma interface C# descreve um contrato de métodos e propriedades. A grande mudança em relação ao TypeScript é filosófica: o TS tem **tipagem estrutural** (qualquer objeto com a *forma* certa serve), enquanto o C# tem **tipagem nominal** (só serve quem **declara** implementar a interface). Um `IPessoa p = new Robo();` não compila (erro `CS0266`) se `Robo` não declarar `: IPessoa`, mesmo que ele tenha a propriedade `Nome` certinha.

> [!ROSETA] Pedra de Roseta: do Mundo TS ao Mundo C#
> | Mundo TypeScript | Mundo C# |
> |---|---|
> | `interface` descreve uma forma | `interface`/`class`/`record` descrevem um tipo nomeado |
> | qualquer objeto com a forma serve | só quem declara `: IInterface` serve |
> | `T extends { id: number }` | `where T : IEntidade` |
> | genéricos apagados na execução | genéricos reais (`typeof(T)`) |
>
> É por isso que o C# usa tanto interfaces na injeção de dependência (Capítulo 19): o contrato é explícito e o compilador confere.

Os **generics** seguem a ideia do `<T>` do TypeScript, com restrições (`where`) no lugar de `extends`:

```csharp
var repo = new RepositorioEmMemoria<Produto>();
repo.Adicionar(new Produto(1, "Teclado", 150m, "Periféricos"));
repo.Adicionar(new Produto(2, "Mouse", 80m, "Periféricos"));

Console.WriteLine(repo.ObterPorId(2));          // Produto { Id = 2, ... }
Console.WriteLine(repo.ObterPorId(99) is null); // True
Console.WriteLine(repo.Descricao);              // Repositório de Produto

public interface IEntidade
{
    int Id { get; }
}

public record Produto(int Id, string Nome, decimal Preco, string Categoria)
    : IEntidade;

public class RepositorioEmMemoria<T> where T : class, IEntidade
{
    private readonly List<T> _itens = new();

    // Em C#, o T existe em tempo de execução (em TS, é apagado).
    public string Descricao => $"Repositório de {typeof(T).Name}";

    public void Adicionar(T item) => _itens.Add(item);

    public T? ObterPorId(int id) => _itens.FirstOrDefault(i => i.Id == id);
}
```

Métodos também podem ser genéricos, e outras restrições comuns são `where T : struct` (tipo de valor) e `where T : new()` (tem construtor sem argumentos). O `PagedResult<T>` que você vai usar na API é exatamente isto: um record genérico.

## Coleções

O `Array` do JavaScript se divide em vários tipos em C#:

```csharp
// Array: tamanho fixo. List<T>: o "array" do dia a dia.
int[] fixo = [10, 20, 30];
var nomes = new List<string> { "Ana", "Bia" };
nomes.Add("Caio");
Console.WriteLine($"{fixo.Length} / {nomes.Count} / {nomes.Contains("Ana")}");

// Dictionary<TChave, TValor>: parecido com Map
var niveis = new Dictionary<string, int> { ["Ana"] = 12, ["Caio"] = 7 };
if (niveis.TryGetValue("Caio", out var nivelCaio))
    Console.WriteLine($"Caio é nível {nivelCaio}");

// HashSet<T>: parecido com Set (sem duplicatas)
var tags = new HashSet<string> { "csharp", "dotnet", "csharp" };
Console.WriteLine(tags.Count);     // 2
Console.WriteLine(fixo[^1]);       // 30 (o último)
```

Arrays usam `.Length`; `List<T>`, `Dictionary` e `HashSet` usam `.Count`. `[ ... ]` é a *collection expression* (C# 12). Para **receber** uma sequência como parâmetro, prefira `IEnumerable<T>` ou `IReadOnlyList<T>`, que aceitam listas, arrays e resultados de LINQ.

> [!CUIDADO] O indexador do Dicionário lança exceção
> `niveis["Zeca"]` não devolve `undefined`: lança `KeyNotFoundException`. Use `TryGetValue`, como acima. E nunca altere uma coleção dentro de um `foreach` que a percorre (`InvalidOperationException`).

## LINQ: map, filter e reduce com superpoderes

O **LINQ** (*Language Integrated Query*) é o conjunto de métodos do C# para transformar sequências: o seu `map`/`filter`/`reduce`, com bem mais ferramentas. Aqui estão os `produtos` do Capítulo 4, traduzidos:

```csharp
var produtos = new List<Produto>
{
    new(1, "Poção de Cura", 45m, "Poções"),
    new(2, "Poção de Mana", 60m, "Poções"),
    new(3, "Escudo de Madeira", 320m, "Armaduras")
};

// map -> Select
var nomes = produtos.Select(p => p.Nome);
// filter -> Where
var baratos = produtos.Where(p => p.Preco < 100m);
// find -> FirstOrDefault (devolve null se não achar)
var escudo = produtos.FirstOrDefault(p => p.Id == 3);
// reduce -> Sum (ou Aggregate, a versão geral)
var total = produtos.Sum(p => p.Preco);
var total2 = produtos.Aggregate(0m, (acum, p) => acum + p.Preco);
Console.WriteLine($"{total} {total2}");

// Agrupando
var porCategoria = produtos
    .GroupBy(p => p.Categoria)
    .Select(g => new { Categoria = g.Key, Total = g.Sum(p => p.Preco) })
    .OrderByDescending(x => x.Total);
foreach (var c in porCategoria)
    Console.WriteLine($"{c.Categoria}: {c.Total:C2}");

public record Produto(int Id, string Nome, decimal Preco, string Categoria);
```

Aqui `total` vale `425`, e o agrupamento imprime `Armaduras: R$ 320,00` e `Poções: R$ 105,00`. O lambda `p => p.Preco` é a *arrow function* do C#, com a mesma seta.

| JavaScript | LINQ | Observação |
|---|---|---|
| `map` | `Select` | transforma cada item |
| `filter` | `Where` | mantém quem passa no teste |
| `find` | `FirstOrDefault` | `null` se não achar |
| `some` / `every` | `Any` / `All` | devolvem `bool` |
| `reduce` | `Aggregate`, `Sum`, `Max`... | `Sum` cobre 90% dos casos |
| `sort` | `OrderBy`, `ThenBy` | **não** muta a original |
| `slice` | `Skip` + `Take` | paginação |
| `flatMap` | `SelectMany` | achata listas de listas |
| `length` | `Count()` | em `List<T>`, a propriedade `Count` |

> [!CUIDADO] LINQ é preguiçoso (execução adiada)
> `Select` e `Where` **não executam** quando você os chama: só descrevem a consulta. Ela roda quando alguém a consome (`foreach`, `Count()`, `ToList()`). Se a fonte mudar antes disso, o resultado muda:
>
> ```csharp
> var emPromocao = produtos.Where(p => p.Preco < 200m);  // nada executou
> produtos.Add(new Produto(4, "Antídoto", 20m, "Poções"));
> Console.WriteLine(emPromocao.Count());   // 3: o Antídoto entrou!
> var foto = emPromocao.ToList();          // executa agora e guarda
> ```
>
> Chame `ToList()` quando quiser uma fotografia. No Capítulo 20 você verá a vantagem disso: o Entity Framework traduz a consulta preguiçosa em SQL.

Atenção também ao `FirstOrDefault`: numa lista vazia de `int`, ele devolve `0`, que pode ser um valor legítimo. Se "não achar" for um erro, use `First` ou `Single`, que lançam exceção.

## async/await e Task

O `Promise<T>` do TypeScript chama-se **`Task<T>`** em C#, e `async`/`await` funcionam como você já conhece. Uma `Task` sem valor equivale a `Promise<void>`.

```csharp
using System.Diagnostics;
using System.Net.Http.Json;

var relogio = Stopwatch.StartNew();

// Sequencial: 1s + 1s = ~2s
var nome = await EsperarAsync("Ana");
var nivel = await EsperarAsync(12);
Console.WriteLine($"{nome}, nível {nivel}: {relogio.ElapsedMilliseconds} ms");

// Paralelo: as duas Tasks começam juntas = ~1s (como Promise.all)
relogio.Restart();
var tNome = EsperarAsync("Ana");
var tNivel = EsperarAsync(12);
await Task.WhenAll(tNome, tNivel);
Console.WriteLine($"{await tNome}, nível {await tNivel}: " +
    $"{relogio.ElapsedMilliseconds} ms");

// Chamada HTTP tipada: o equivalente do fetch + response.json()
using var http = new HttpClient();
var posts = await http.GetFromJsonAsync<List<Post>>(
    "https://jsonplaceholder.typicode.com/posts");
Console.WriteLine($"Total de posts: {posts?.Count}");

static async Task<T> EsperarAsync<T>(T valor)
{
    await Task.Delay(1000);   // simula uma ida ao banco ou à rede
    return valor;
}

public record Post(int UserId, int Id, string Title, string Body);
```

A grande diferença está por baixo: o JavaScript tem **uma thread e um event loop**; o .NET tem um *pool* de threads, e a continuação depois de um `await` pode rodar em outra thread. Por isso, num servidor web, **várias requisições rodam de verdade ao mesmo tempo**, e estado compartilhado (uma lista estática, um singleton) exige cuidado. Você vai ver isso no Capítulo 19. Regras de ouro:

- Métodos assíncronos devolvem `Task` ou `Task<T>` e terminam em `Async`.
- Evite `async void` (só para manipuladores de evento): ninguém espera por ele nem captura seus erros.
- Evite `.Result` e `.Wait()`: bloqueiam uma thread à toa e podem travar a aplicação. Use `await`.
- `CancellationToken` é o `AbortController` do C#. O ASP.NET Core entrega um a cada requisição, cancelado se o cliente desistir. Repasse-o adiante.

## Exceções e using

`try`/`catch`/`finally` e `throw` funcionam como no JS, com um reforço: dá para **capturar por tipo** (`catch (InvalidOperationException ex)`) e filtrar com `when`. Para relançar preservando a pilha de chamadas, escreva `throw;` (e não `throw ex;`).

A palavra `using` tem **dois usos**:

- **Diretiva** (`using System.Text;` no topo): importa um namespace, como o `import`.
- **Declaração** (`using var x = ...;`): garante que o objeto `IDisposable` seja liberado ao fim do escopo, como um `try/finally` automático. Serve para conexões, arquivos, `HttpClient` e, no Capítulo 20, o `DbContext`. Para recursos assíncronos existe `await using`.

```csharp
try
{
    using var conexao = new ConexaoFalsa();
    Console.WriteLine("usando a conexão...");
    throw new InvalidOperationException("algo deu errado");
}
catch (InvalidOperationException ex)
{
    Console.WriteLine($"capturei: {ex.Message}");
}
finally
{
    Console.WriteLine("finally sempre roda");
}

// IDisposable: o Dispose() roda ao sair do escopo, com ou sem erro.
class ConexaoFalsa : IDisposable
{
    public ConexaoFalsa() => Console.WriteLine("abriu a conexão");

    public void Dispose() => Console.WriteLine("fechou a conexão");
}
```

A saída é `abriu a conexão`, `usando a conexão...`, `fechou a conexão`, `capturei...` e `finally sempre roda`: o `Dispose` roda **antes** do `catch`, porque o `using` encerra o escopo do `try`.

> [!DICA] Deixe o compilador trabalhar por você
> Rode `dotnet build` a cada passo e trate **todo aviso** como um bug em potencial, principalmente os de nulos (`CS86xx`). Equipes costumam ligar `<TreatWarningsAsErrors>true</TreatWarningsAsErrors>` no `.csproj`. Para ciclos rápidos, `dotnet watch run` recompila e reexecuta a cada arquivo salvo, o primo do `ng serve`.

## Tabela de tradução TS ↔ C#

Guarde esta tabela. Ela é o seu passaporte entre os reinos.

| Conceito | TypeScript | C# |
|---|---|---|
| Variável | `let`, `const` | tipo explícito ou `var` |
| Imutável no objeto | `readonly` | `readonly`, `{ get; }`, `init` |
| Texto interpolado | `` `Oi ${n}` `` | `$"Oi {n}"` |
| Nulo e opcional | `null`, `undefined`, `x?: string` | `null`, `string? x` |
| Lista, mapa, conjunto | `T[]`, `Map`, `Set` | `List<T>`, `Dictionary`, `HashSet<T>` |
| Forma de objeto | `interface`, `type` | `record`, `class`, `interface` |
| Cópia com alteração | `{ ...o, a: 1 }` | `o with { A = 1 }` |
| Herança | `extends`, `super` | `:` e `base` |
| Sobrescrever | só reescrever | `virtual` e `override` |
| Genérico com restrição | `T extends X` | `where T : X` |
| Transformar listas | `map`, `filter`, `reduce` | `Select`, `Where`, `Sum` |
| Assíncrono | `Promise<T>`, `await` | `Task<T>`, `await` |
| Em paralelo | `Promise.all` | `Task.WhenAll` |
| Cancelar | `AbortController` | `CancellationToken` |
| Importar | `import { X } from` | `using Namespace;` |
| Pacotes | npm, `package.json` | NuGet, `.csproj` |
| Liberar recurso | `try/finally` | `using` |
| Tipos em execução | apagados | presentes |

## Missões práticas

> [!MISSAO] Missão 18.1 — O primeiro feitiço em C#
> Crie um projeto com `dotnet new console -n Aquecimento` e escreva um programa que:
>
> 1. Declare `nome` (`string`), `nivel` (`int`), `ouro` (`decimal`), `ativo` (`bool`) e `apelido` (`string?`, começando como `null`).
> 2. Use uma **expressão `switch`** para transformar o nível em um título (`Novato` abaixo de 10, `Aventureiro` abaixo de 30, `Lenda` no resto).
> 3. Imprima, com interpolação, o nome, o apelido (ou "sem apelido", usando `??`), o título e o ouro formatado como moeda.
> 4. Atribua um apelido depois e imprima-o em maiúsculas.
>
> **Quando terminar:** `dotnet run` imprime tudo sem avisos de compilação; trocar `nivel` muda o título; escrever `int nivel = "27";` provoca o erro `CS0029`. *Gabarito no Apêndice D.*

> [!MISSAO] Missão 18.2 — A folha de pagamento da Guilda
> Crie `dotnet new console -n FolhaDaGuilda` e modele:
>
> - `Funcionario` (`abstract`): `Id` e `Salario` públicos só de leitura, `Nome` `protected`, `abstract decimal CalcularBonus()` e `virtual string Apresentar()`.
> - `Gerente` (bônus de 20%, com `Departamento`) e `Desenvolvedor` (bônus de 10%, com `Linguagem`), sobrescrevendo `Apresentar()` com `base.Apresentar()`.
> - `record LinhaDeFolha(int Id, decimal Salario, decimal Bonus)` e um método em `Funcionario` que o gera.
>
> No programa, monte uma `List<Funcionario>` (um gerente, dois desenvolvedores), imprima as apresentações, gere as linhas ordenadas por bônus decrescente (LINQ), some os bônus e, com `with`, crie uma cópia da primeira linha com salário 10% maior.
>
> **Quando terminar:** o total de bônus bate com o cálculo manual; `new Funcionario(...)` não compila (`CS0144`); a linha original não foi alterada pelo `with`. *Gabarito no Apêndice D.*

> [!MISSAO] Missão 18.3 — O armazém da Guilda (desafio do chefe)
> Crie `dotnet new console -n ArmazemDaGuilda`. Reúna generics, records, LINQ e `async`:
>
> 1. `IEntidade` (com `int Id`), `record Produto(Id, Nome, Preco, Categoria)` que a implementa e `RepositorioEmMemoria<T> where T : class, IEntidade` com `Adicionar`, `Listar` e `ObterPorId`.
> 2. `ObterDoEstoqueAsync()` e `ObterDoFornecedorAsync()`: esperam 500 ms (`Task.Delay`) e devolvem `List<Produto>` (3 e 4 produtos, com **um repetido** entre eles).
> 3. Consulte as duas fontes **em paralelo** (`Task.WhenAll`), junte as listas (`SelectMany`), remova repetidos pelo `Id` (`DistinctBy`) e guarde no repositório.
> 4. Com LINQ, imprima: (a) os nomes dos produtos acima de R$ 100, do mais caro ao mais barato; (b) o total e o produto mais caro **por categoria**; (c) a página 2 (tamanho 2) ordenada por nome; (d) se algum produto custa mais de R$ 1.000.
>
> **Quando terminar:** a carga das duas fontes leva cerca de 500 ms, não 1.000 ms; não há `Id` repetido; o programa compila sem avisos. *Gabarito no Apêndice D.*

> [!LOOT] Loot do Capítulo 18
> - C# é compilado e fortemente tipado: os tipos existem em tempo de execução (no TS, são apagados).
> - `var` infere o tipo e o trava (não é `any`). Dinheiro é `decimal`; `7 / 2` é `3`.
> - Com `Nullable` ligado, `string?` aceita `null` e `string` não; use `?.`, `??`, `??=` e trate os avisos como erros.
> - Classes têm propriedades, `: base(...)`, `abstract`, `virtual`/`override`. `record` é a escolha para DTOs: igualdade por valor e `with`.
> - Tipagem nominal (`: IInterface` é obrigatório) e generics reais, com `where` para restrições.
> - `List<T>`, `Dictionary<K,V>` e `HashSet<T>` são o dia a dia. LINQ substitui `map/filter/reduce` e é preguiçoso.
> - `Task<T>` é o `Promise<T>`; `Task.WhenAll` é o `Promise.all`; evite `async void` e `.Result`. `using` libera recursos `IDisposable`.
>
> **Perguntas de revisão**
> 1. Por que `0.1m + 0.2m` vale `0,3` e `0.1 + 0.2` não? Qual tipo você usaria para guardar o preço de um produto?
> 2. Qual a diferença entre tipagem estrutural (TypeScript) e nominal (C#)? Dê um exemplo em que um código TS compilaria e o equivalente em C# não.
> 3. O que significa dizer que o LINQ tem "execução adiada" e quando isso pode causar surpresas?

## Gabarito

### Missão 18.1

```csharp
// Aquecimento/Program.cs
string nome = "Aria";
int nivel = 27;
decimal ouro = 1250.75m;
bool ativo = true;
string? apelido = null;

string titulo = nivel switch
{
    < 10 => "Novato",
    < 30 => "Aventureiro",
    _ => "Lenda"
};

var situacao = ativo ? "em missão" : "descansando";
Console.WriteLine($"{nome} ({apelido ?? "sem apelido"}) é {titulo}.");
Console.WriteLine($"Ouro: {ouro:C2} | Situação: {situacao}");

apelido = "Chama Azul";
Console.WriteLine($"Agora todos a chamam de {apelido.ToUpper()}.");
```

O `??` troca o `null` por um texto padrão; depois da atribuição, o compilador sabe que `apelido` não é nulo e permite `.ToUpper()` sem aviso. A saída esperada começa com `Aria (sem apelido) é Aventureiro.`

### Missão 18.2

```csharp
// FolhaDaGuilda/Program.cs
var equipe = new List<Funcionario>
{
    new Gerente(1, "Carlos", 8000m, "TI"),
    new Desenvolvedor(2, "Ana", 6000m, "C#"),
    new Desenvolvedor(3, "Bruno", 5000m, "TypeScript")
};

foreach (var f in equipe)
    Console.WriteLine(f.Apresentar());

var folha = equipe
    .Select(f => f.GerarLinha())
    .OrderByDescending(l => l.Bonus)
    .ToList();

foreach (var linha in folha)
    Console.WriteLine(linha);

Console.WriteLine($"Total de bônus: {folha.Sum(l => l.Bonus):C2}");

// "with" cria uma cópia alterada, sem mexer na original
var reajustada = folha[0] with { Salario = folha[0].Salario * 1.1m };
Console.WriteLine($"{folha[0].Salario:C2} -> {reajustada.Salario:C2}");

public record LinhaDeFolha(int Id, decimal Salario, decimal Bonus);

public abstract class Funcionario
{
    protected Funcionario(int id, string nome, decimal salario)
    {
        Id = id;
        Nome = nome;
        Salario = salario;
    }

    public int Id { get; }
    protected string Nome { get; }
    public decimal Salario { get; }

    public abstract decimal CalcularBonus();

    public virtual string Apresentar() => $"#{Id} {Nome}";

    public LinhaDeFolha GerarLinha() => new(Id, Salario, CalcularBonus());
}

public class Gerente : Funcionario
{
    public Gerente(int id, string nome, decimal salario, string departamento)
        : base(id, nome, salario)
    {
        Departamento = departamento;
    }

    public string Departamento { get; }

    public override decimal CalcularBonus() => Salario * 0.2m;

    public override string Apresentar() =>
        $"{base.Apresentar()} (gerente de {Departamento})";
}

public class Desenvolvedor : Funcionario
{
    public Desenvolvedor(
        int id, string nome, decimal salario, string linguagem)
        : base(id, nome, salario)
    {
        Linguagem = linguagem;
    }

    public string Linguagem { get; }

    public override decimal CalcularBonus() => Salario * 0.1m;

    public override string Apresentar() =>
        $"{base.Apresentar()} (dev {Linguagem})";
}
```

Os bônus são 1.600, 600 e 500 (total R$ 2.700,00). O método `GerarLinha()` mora na classe-base e chama o `CalcularBonus()` da classe concreta (polimorfismo). Como `LinhaDeFolha` é um `record`, o `with` devolve uma cópia nova e a original continua intacta.

### Missão 18.3

```csharp
// ArmazemDaGuilda/Program.cs
using System.Diagnostics;

var relogio = Stopwatch.StartNew();

// 1) Duas fontes assíncronas, consultadas em paralelo
var tEstoque = ObterDoEstoqueAsync();
var tFornecedor = ObterDoFornecedorAsync();
var listas = await Task.WhenAll(tEstoque, tFornecedor);

// 2) Junta as listas e remove repetidos pelo Id
var produtos = listas
    .SelectMany(l => l)
    .DistinctBy(p => p.Id)
    .ToList();
Console.WriteLine($"{produtos.Count} produtos em " +
    $"{relogio.ElapsedMilliseconds} ms");

var repo = new RepositorioEmMemoria<Produto>();
foreach (var p in produtos)
    repo.Adicionar(p);

// 3) Consultas LINQ
var caros = repo.Listar()
    .Where(p => p.Preco > 100m)
    .OrderByDescending(p => p.Preco)
    .Select(p => p.Nome);
Console.WriteLine("Acima de R$ 100: " + string.Join(", ", caros));

var porCategoria = repo.Listar()
    .GroupBy(p => p.Categoria)
    .Select(g => new
    {
        Categoria = g.Key,
        Total = g.Sum(p => p.Preco),
        MaisCaro = g.MaxBy(p => p.Preco)!.Nome
    });
foreach (var c in porCategoria)
    Console.WriteLine($"{c.Categoria}: {c.Total:C2} (mais caro: {c.MaisCaro})");

const int tamanho = 2;
var pagina2 = repo.Listar()
    .OrderBy(p => p.Nome)
    .Skip((2 - 1) * tamanho)
    .Take(tamanho);
Console.WriteLine("Página 2: " +
    string.Join(", ", pagina2.Select(p => p.Nome)));

Console.WriteLine("Tem algo acima de R$ 1.000? " +
    repo.Listar().Any(p => p.Preco > 1000m));

static async Task<List<Produto>> ObterDoEstoqueAsync()
{
    await Task.Delay(500); // simula uma consulta lenta
    return
    [
        new(1, "Teclado", 150m, "Periféricos"),
        new(2, "Mouse", 80m, "Periféricos"),
        new(3, "Monitor", 900m, "Vídeo")
    ];
}

static async Task<List<Produto>> ObterDoFornecedorAsync()
{
    await Task.Delay(500);
    return
    [
        new(3, "Monitor", 900m, "Vídeo"), // repetido de propósito
        new(4, "Webcam", 300m, "Vídeo"),
        new(5, "Cabo HDMI", 25m, "Acessórios"),
        new(6, "Headset", 220m, "Periféricos")
    ];
}

public interface IEntidade
{
    int Id { get; }
}

public record Produto(int Id, string Nome, decimal Preco, string Categoria)
    : IEntidade;

public class RepositorioEmMemoria<T> where T : class, IEntidade
{
    private readonly List<T> _itens = new();

    public void Adicionar(T item) => _itens.Add(item);

    public IReadOnlyList<T> Listar() => _itens;

    public T? ObterPorId(int id) => _itens.FirstOrDefault(i => i.Id == id);
}
```

As duas tarefas começam antes do `await Task.WhenAll`, por isso a espera total é de ~500 ms (com um `await` em cada uma, em sequência, seriam ~1.000 ms). `SelectMany` achata as duas listas em uma, e `DistinctBy` elimina o Monitor duplicado, deixando 6 produtos. Saída das consultas: `Monitor, Webcam, Headset, Teclado`; `Periféricos: R$ 450,00 (mais caro: Headset)`; página 2 `Monitor, Mouse`; e `False` para o teste de R$ 1.000.
