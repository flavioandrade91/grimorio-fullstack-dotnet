---
numero: 0
titulo: O Mapa-Múndi
subtitulo: Antes de partir, estude o mapa
---

> [!CONTO] Bem-vindo, aprendiz
> Você está diante do portão de uma vila pequena. Na mochila: curiosidade, um pouco de HTML e a vontade de virar alguém que o mercado disputa. À frente, uma estrada com **99 níveis**. Ela atravessa vilas, florestas, cidades planejadas e reinos distantes, e termina numa torre onde mora o **Chefão Final**: um sistema completo, do banco de dados à tela do usuário.
>
> Eu sou o Mestre Mago do Código. Já caí em todos os buracos desta estrada, e vou apontá-los um a um. Não vou carregar você no colo (ninguém aprende a programar de graça no colo), mas prometo que você nunca vai ficar sem mapa.

## O que é este grimório

O **Grimório do Desenvolvedor Full Stack** é uma apostila de estudos que leva você de frontend a Full Stack, com foco no que é **essencial, prático e cobrado no dia a dia do mercado**. Ele cobre:

- **A base da Web:** HTML, CSS e JavaScript moderno.
- **TypeScript:** a camada de segurança que o Angular exige e que o mercado adora.
- **Angular:** o framework completo, do componente ao interceptor, nos estilos **clássico** (o que você encontra em projetos legados) e **moderno** (o que o Angular recomenda hoje).
- **C# e ASP.NET Core:** o backend que vai servir os dados, aprendido por quem já conhece TypeScript.
- **A ponte entre os dois mundos:** contratos de API, autenticação, erros, paginação, padrões de projeto.
- **Ofício:** testes, desempenho, segurança, Git, CI/CD, Docker e carreira.

Os capítulos de HTML, CSS, JavaScript, TypeScript e Angular partem de cinco guias de estudo objetivos e vão muito além deles: explicam o *porquê*, mostram as armadilhas e colocam você para praticar. A parte de C#/.NET e de integração é conteúdo novo, escrito para quem vem do frontend.

## A trilha: do Nível 1 ao Nível 99

| Parte | Região do mapa | Níveis | Capítulos | O que você domina ao final |
|---|---|---|---|---|
| I | A Vila Inicial | 1–20 | 1 a 5 | Web, HTML, CSS, JavaScript e assincronismo |
| II | A Floresta dos Tipos | 21–40 | 6 e 7 | TypeScript: tipos, classes e generics |
| III | A Cidade de Angular | 41–65 | 8 a 17 | Componentes, rotas, formulários, RxJS, HTTP, estado |
| IV | O Reino do C# | 66–80 | 18 a 21 | C#, ASP.NET Core, EF Core, arquitetura em camadas |
| V | A Ponte de Cristal | 81–92 | 22 a 25 | Contrato de API, JWT, erros, tempo real, padrões |
| VI | A Torre do Arquimago | 93–99 | 26 a 29 | Testes, desempenho, segurança, DevOps e o projeto final |

> [!DICA] Já sabe parte do caminho? Pule com consciência
> - **Já domina HTML, CSS e JavaScript?** Leia o Capítulo 1 (HTTP é a base de tudo o que vem depois), folheie os Capítulos 2 a 5 só nos blocos **Cuidado** e **Missão**, e vá ao Capítulo 6.
> - **Já escreve TypeScript?** Comece no Capítulo 8.
> - **Já conhece Angular e quer só a parte de backend?** Vá ao Capítulo 18 e siga até o 29.
> - **Já programa em C#?** Leia o Capítulo 18 como revisão e a Parte V com atenção: é onde os dois mundos se encontram.
>
> Mas faça as **Missões Desafio** dos capítulos que pular. Se elas saírem de primeira, você pulou certo.

## Anatomia de um capítulo

Todo capítulo segue o mesmo ritual, para você nunca se perder:

| Bloco | O que é |
|---|---|
| 📜 **Conto** | A abertura: uma analogia (RPG, cidades, quebra-cabeças) que dá a *ideia* do conceito. |
| 🎯 **O que você vai conquistar** | A lista de habilidades que você terá no final. |
| 🧙 **Dica do Mestre** | Boas práticas de mercado: o que equipes experientes fazem e por quê. |
| ⚠️ **Cuidado** | Armadilhas e erros clássicos. Leia antes de cair. |
| 🪨 **Pedra de Roseta** | Tradução do conceito para o mundo C#/.NET. É a ponte entre os dois idiomas. |
| 🧪 **Missão Prática** | Três exercícios por capítulo: aquecimento, aventura e desafio do chefe. |
| 🎒 **Loot do Capítulo** | O resumo que você leva na mochila, mais três perguntas de revisão. |
| 🗝️ **Gabarito** | As soluções de todas as missões, reunidas no Apêndice D. **Tente antes de espiar.** |

As analogias explicam a ideia; o texto logo depois dá a definição técnica exata. Se a analogia e o rigor brigarem, **o rigor ganha**.

## O fio condutor: a Guilda

Para que os conceitos não fiquem soltos, um mesmo personagem atravessa o livro todo: o **`Usuario`**. Você o encontra como um JSON no Capítulo 1 e acompanha cada metamorfose:

```text
 [Banco de dados]  ->  [Entidade C#]  ->  [DTO]  ->  [JSON na rede]
   tabela                class Usuario     UsuarioDto    {"id":1,...}
                                                              |
 [Tela Angular] <- [Componente] <- [Serviço] <- [interface TS]
   lista/form        usuario-lista   UsuarioService   Usuario
```

No final, tudo isso vira a **Guilda**: uma API em C# (`Guilda`) e uma aplicação Angular (`guilda-web`) que cadastram usuários, listam com busca e paginação, autenticam com JWT e rodam em contêineres. Cada capítulo constrói uma peça desse quebra-cabeça. Quando você chegar ao Capítulo 29, vai montar as peças que já fabricou.

## O kit do aventureiro

Instale estas ferramentas antes do Capítulo 1 (as versões seguem o que está disponível hoje; prefira sempre as versões **LTS**, de suporte estendido):

| Ferramenta | Para quê | Como conferir |
|---|---|---|
| **Visual Studio Code** | Editor principal (HTML, CSS, JS, TS, Angular) | abrir o programa |
| **Node.js** (LTS recente: 22.22.3 ou superior, ou 24.15 ou superior) | Executa JavaScript fora do navegador; traz o `npm` | `node -v` e `npm -v` |
| **Git** | Controle de versão | `git --version` |
| **Angular CLI** | Cria e roda projetos Angular | `ng version` |
| **.NET SDK** (8 ou superior) | Compila e roda C#/ASP.NET Core | `dotnet --version` |
| **Navegador moderno** (Chrome ou Edge) | Rodar e depurar com as DevTools | `F12` |
| **Cliente HTTP** (extensão REST Client do VS Code, Postman ou `curl`) | Testar a API sem frontend | enviar um GET |

> [!CUIDADO] O Node precisa ser recente
> O Angular CLI vigente na escrita deste livro (a série 22) se recusa a rodar em versões antigas do Node, como a 20, e informa o mínimo exigido. Se `node -v` mostrar uma versão antiga, atualize pelo site oficial ou com um gerenciador de versões (`nvm`) **antes** de instalar o CLI. A faixa aceita muda de tempos em tempos; na dúvida, o próprio CLI diz qual é.

No VS Code, as extensões mais úteis nesta jornada são a oficial do **Angular Language Service**, a de **C#** (ou **C# Dev Kit**) e uma de **ESLint/Prettier**, para manter o código limpo.

O Angular CLI instala-se pelo `npm`:

```bash
npm install -g @angular/cli
```

> [!MISSAO] Missão 0 — Confirme o kit
> Abra um terminal e execute, um por vez: `node -v`, `npm -v`, `git --version`, `ng version` e `dotnet --version`.
>
> **Quando terminar:** os cinco comandos respondem com um número de versão, sem erro. Se algum falhar, reinstale a ferramenta correspondente e abra um terminal novo (o PATH só é lido na abertura).

## Como estudar (o método do Mestre)

1. **Digite o código à mão.** Copiar e colar ensina o dedo, não o cérebro. Os erros que você cometer digitando são metade do aprendizado.
2. **Quebre de propósito.** Depois que um exemplo funcionar, estrague-o: apague uma linha, troque um tipo, mude um nome. Entenda a mensagem de erro; ela é sua melhor professora.
3. **Faça as três missões de cada capítulo.** A primeira confirma que você entendeu, a segunda que você consegue aplicar, a terceira que você consegue *combinar*.
4. **Leia a Pedra de Roseta com calma.** Quem entende a mesma ideia em dois idiomas (TS e C#) deixa de decorar sintaxe e passa a pensar em conceitos. É isso que diferencia júnior de pleno.
5. **Revise com o Loot.** Antes de começar um capítulo novo, responda em voz alta as três perguntas de revisão do anterior. Se travar, releia.
6. **Construa um portfólio enquanto estuda.** Cada missão desafio pode virar um repositório no Git. Em seis meses, você terá uma vitrine.

> [!CUIDADO] O que ninguém conta
> Você **vai** travar. Em algum momento, o código parecerá certo e não vai funcionar, e você vai achar que não nasceu para isso. Todo desenvolvedor passa por aqui, inclusive os que parecem fluentes. A saída é sempre a mesma: reduzir o problema ao menor exemplo possível, ler a mensagem de erro inteira e perguntar com precisão. A perseverança, não o talento, é o que o mercado paga.

## Apêndices

No fim do livro, você encontra:

- **Apêndice A, Glossário do Mago:** os termos que o mercado fala, em português claro.
- **Apêndice B, Cheatsheets:** as colas de CLI, sintaxe e comandos para consulta rápida.
- **Apêndice C, Checklist de Entrevista:** o que saber explicar antes de se candidatar.
- **Apêndice D, Gabarito das Missões:** as soluções, capítulo por capítulo.

Respire fundo, aperte a alça da mochila e atravesse o portão. Nos vemos no **Capítulo 1**.
