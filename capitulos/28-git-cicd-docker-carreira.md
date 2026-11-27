---
numero: 28
titulo: Git, CI/CD, Docker e Carreira
subtitulo: A forja, a estrada e o salão da guilda
---

> [!CONTO] Da forja ao salão da guilda
> Um ferreiro não entrega a espada na porta da oficina. Ela passa pelo **registro** (cada martelada anotada num livro, para saber quem mudou o quê), pela **inspeção** (um aprendiz confere o fio antes de a espada sair), pelo **baú selado** (que a protege na viagem e garante que chegue igual a como saiu) e, por fim, chega às mãos de quem vai usá-la.
>
> Neste capítulo você percorre essa estrada: **Git** (o livro de registro), **pull requests** e *code review* (a inspeção), **CI/CD** (a esteira automática), **Docker** (o baú selado) e, no fim, o salão da guilda: o que fazer para essa espada levar **você** ao seu primeiro (ou próximo) emprego.

## O que você vai conquistar

- Usar o Git no dia a dia com segurança, resolver conflitos e escrever commits que contam uma história.
- Trabalhar com branches, pull requests e *code review* como numa equipe de verdade.
- Montar um pipeline de GitHub Actions (e reconhecer o equivalente no Azure DevOps) que compila e testa o front e o back.
- Empacotar a API e o front em contêineres com Dockerfiles multi-stage.
- Escrever código limpo e traçar um plano honesto de portfólio, entrevistas e aprendizado contínuo.

## Git: o livro de registro do projeto

O **Git** é um sistema de controle de versão **distribuído**: cada pessoa tem o histórico completo do projeto no próprio computador, e o **GitHub**, o GitLab e o Azure Repos são lugares para compartilhar esse histórico (*remotes*). O Git não é o GitHub: um é a ferramenta, o outro é o serviço.

O modelo mental que desfaz 80% das dúvidas: seus arquivos passam por **quatro lugares**.

| Lugar | O que é | Como os arquivos chegam lá |
|---|---|---|
| Diretório de trabalho | os arquivos que você edita | você edita |
| Área de preparação (*staging*) | o que vai entrar no próximo commit | `git add` |
| Repositório local | o histórico de commits | `git commit` |
| Repositório remoto | a cópia compartilhada | `git push` |

Um **commit** é uma fotografia do projeto com autor, data e mensagem; uma **branch** é só um ponteiro móvel para um commit. Criar branches é barato, então crie à vontade.

```bash
git clone https://github.com/seu-usuario/guilda.git   # copia um repositório
git status                      # o que mudou? o que está preparado?
git switch -c feat/busca-usuarios   # cria a branch e vai para ela
git add src/app/features/usuarios   # prepara os arquivos (ou: git add -p)
git commit -m "feat(usuarios): busca com debounce"
git push -u origin feat/busca-usuarios   # publica (-u liga a branch ao remote)

git fetch                       # baixa novidades, sem mexer nos seus arquivos
git pull --rebase               # fetch + recoloca seus commits por cima
git log --oneline --graph --all # o histórico em forma de árvore
git diff                        # o que mudou e ainda não foi preparado
```

Quando algo dá errado, o Git quase sempre tem uma saída. Os comandos de "desfazer", do mais seguro ao mais perigoso:

| Situação | Comando |
|---|---|
| Descartar a edição de um arquivo (**perde** a edição) | `git restore arquivo` |
| Tirar um arquivo da preparação, mantendo a edição | `git restore --staged arquivo` |
| Guardar o trabalho pela metade e limpar a mesa | `git stash push -m "rascunho"` e depois `git stash pop` |
| Corrigir o **último** commit, ainda não publicado | `git commit --amend` |
| Desfazer um commit **já publicado** | `git revert <sha>` (cria um commit que inverte o outro) |
| Achar um commit "perdido" | `git reflog` (o diário de tudo que o HEAD visitou) |

> [!CUIDADO] Reescrever a história compartilhada
> `git reset --hard` apaga edições que não foram commitadas, e `git push --force` sobrescreve o que está no remoto, possivelmente o trabalho dos colegas. Regra de ouro: **só reescreva commits que ainda não saíram da sua máquina.** Se precisar forçar um push depois de um `rebase` na **sua** branch, use `git push --force-with-lease`: ele recusa se alguém tiver publicado algo novo que você não viu.

### Merge, rebase e squash

Para juntar o trabalho de uma branch em outra há três caminhos, e cada equipe escolhe o seu:

| Estratégia | O que faz | Histórico resultante |
|---|---|---|
| `git merge` | cria um commit de junção | preserva tudo, com "losangos" |
| `git rebase main` | refaz seus commits por cima da `main` | linear, mas **reescreve** seus commits |
| *Squash merge* (no PR) | condensa a branch num único commit | uma linha por funcionalidade |

Os conflitos acontecem quando duas pessoas mexem na mesma linha. O Git para e marca o arquivo; esta é a saída real de um conflito:

```text
$ git merge feat/titulo-b
Auto-merging a.txt
CONFLICT (content): Merge conflict in a.txt
Automatic merge failed; fix conflicts and then commit the result.

$ cat a.txt
<<<<<<< HEAD
titulo = C
=======
titulo = B
>>>>>>> feat/titulo-b

```

Entre `<<<<<<<` e `=======` está a **sua** versão; entre `=======` e `>>>>>>>`, a **do outro lado**. Resolver é editar o arquivo, deixar o texto final correto, **apagar os marcadores**, e então `git add a.txt` e `git commit` (ou `git rebase --continue`). O VS Code mostra botões "Aceitar atual / Aceitar entrante / Aceitar ambos", mas confira o resultado: aceitar sem ler transforma conflito em bug.

### O `.gitignore` do projeto

Nem tudo vai para o repositório: dependências baixadas, saídas de build, segredos e arquivos do seu editor ficam de fora. Na raiz do projeto da Guilda:

```text
# .gitignore
bin/
obj/
*.db
.vs/
node_modules/
dist/
.angular/
.idea/
.env
appsettings.*.local.json
playwright-report/
```

> [!DICA] Windows, Linux e as quebras de linha
> Se o Git reclamou de "LF will be replaced by CRLF", é o Windows (que termina linhas com CRLF) conversando com o resto do mundo (LF). Um arquivo `.gitattributes` com a linha `* text=auto` na raiz padroniza isso para toda a equipe, sem depender da configuração de cada máquina.

## Branches, commits e fluxo de trabalho

Modelos de ramificação sofisticados (como o *GitFlow*, com `develop`, `release` e `hotfix`) fazem sentido para software distribuído em versões. Para a maioria dos times web, o mais simples vence: o **desenvolvimento baseado no tronco** (*trunk-based*).

- A `main` está **sempre pronta para implantar**. Ninguém commita direto nela.
- Cada tarefa vive numa **branch curta** (horas ou poucos dias), com nome que diz o tipo e o assunto: `feat/busca-usuarios`, `fix/paginacao-vazia`, `docs/readme`.
- A branch volta à `main` por um **pull request**, depois de revisão e de o CI passar.
- Branches grandes e longevas são o caminho para o inferno dos conflitos: **integre cedo e em pedaços pequenos.**

### Commits convencionais

Mensagens como "arrumei", "ajustes" e "agora vai" são inúteis daqui a seis meses. O padrão **Conventional Commits** dá estrutura: `tipo(escopo): descrição`.

```text
feat(usuarios): adiciona busca com debounce na lista
fix(api): impede e-mail duplicado ao atualizar usuário
docs: explica como rodar a Guilda com Docker
refactor(auth): extrai a leitura do token para o AuthService
test(usuarios): cobre a paginação do UsuarioService
perf(api): troca o laço com N+1 por uma projeção
chore: atualiza dependências do Angular
feat(api)!: remove o envelope RespostaAPI das respostas
```

Os tipos mais comuns: `feat` (funcionalidade), `fix` (correção), `docs`, `refactor`, `test`, `perf`, `build`, `ci` e `chore` (tarefas de manutenção). O `!` após o tipo (ou um rodapé `BREAKING CHANGE:`) marca uma mudança que quebra compatibilidade. A convenção tem um bônus: ferramentas geram o *changelog* e o número de versão sozinhas (`fix` sobe o *patch*, `feat` o *minor* e a quebra o *major*, no versionamento semântico).

Uma boa mensagem usa o imperativo ("adiciona", não "adicionado"), tem a primeira linha com até uns 72 caracteres e explica o **porquê** no corpo quando não é óbvio. **Commits pequenos e coesos** (uma ideia por commit) facilitam a revisão, o `git revert` e o `git bisect` (que acha o commit que introduziu um bug por busca binária).

## Pull request e code review

O **pull request** (PR) é o pedido "revisem e juntem a minha branch à `main`". Mais que um ritual, é onde a qualidade e o conhecimento circulam pela equipe.

**Quem abre o PR:**

- Mantenha-o **pequeno** (idealmente, algumas centenas de linhas). PR gigante recebe aprovação preguiçosa.
- Descreva o que, por que e como testar. Um modelo que funciona:

```text
## O que muda
Adiciona busca com debounce à lista de usuários.

## Por quê
Hoje a lista só pagina; com 2 mil usuários ninguém acha ninguém.

## Como testar
1. Suba a API e o front (docker compose up).
2. Digite "ana" na busca: a lista filtra após 300 ms.

## Checklist
- [x] Testes novos passando
- [x] Sem segredos no diff
```

- **Releia o seu próprio diff** antes de pedir revisão: você achará metade dos problemas.
- Não leve o comentário para o lado pessoal: critica-se o código, não a pessoa.

**Quem revisa:** confira se funciona e se há testes; se está legível (nomes, tamanho das funções); se há riscos de segurança (entrada sem validação, segredo no diff) e de desempenho (consulta dentro de laço). Use prefixos para dosar o peso: `nit:` para detalhes opcionais e `pergunta:` para dúvidas. Elogie o que está bom. E lembre que revisar também é a forma mais rápida de aprender um código novo.

Com a CLI do GitHub, o ciclo todo cabe no terminal:

```bash
gh pr create --fill                 # abre o PR usando os dados dos commits
gh pr checkout 42                   # baixa a branch de um PR para testar
gh pr merge 42 --squash --delete-branch
```

No repositório, ative a **proteção da `main`**: exigir PR, pelo menos uma aprovação e **checks passando** antes do merge. É o CI, descrito a seguir, que faz o papel do aprendiz que confere o fio da espada.

## CI/CD: a esteira automática

**CI** (*Continuous Integration*, integração contínua) significa que, a cada `push` ou PR, uma máquina limpa baixa o código, compila e roda os testes. Se quebrar, você descobre em minutos, ainda com o contexto fresco, em vez de na véspera da entrega. **CD** tem dois sentidos: *Continuous Delivery* (todo commit aprovado fica pronto para ir ao ar, com um botão humano) e *Continuous Deployment* (vai ao ar sozinho).

No **GitHub Actions**, o vocabulário é: *workflow* (um arquivo YAML em `.github/workflows/`), *evento* (o que o dispara: `push`, `pull_request`...), *job* (um conjunto de passos numa máquina), *runner* (a máquina), *step* (um passo: um comando `run` ou uma *action* reutilizável com `uses`). Os jobs rodam em paralelo, a menos que um declare `needs`. Esta é a primeira metade do pipeline da Guilda, o job do back-end:

```yaml
# .github/workflows/ci.yml
name: CI

on:
  push:
    branches: [main]
  pull_request:

permissions:
  contents: read          # princípio do menor privilégio para o GITHUB_TOKEN

jobs:
  backend:
    runs-on: ubuntu-latest
    defaults:
      run:
        working-directory: Guilda
    steps:
      - uses: actions/checkout@v7
      - uses: actions/setup-dotnet@v6
        with:
          dotnet-version: 10.0.x
      - run: dotnet restore
      - run: dotnet build --no-restore -c Release
      - run: dotnet test --no-build -c Release
```

Cada passo importa: `checkout` baixa o código; `setup-dotnet` instala o SDK; `restore`, `build` e `test` são exatamente o que você roda no seu computador (com `-c Release`, como em produção; e `--no-restore`/`--no-build` para não repetir trabalho). Se qualquer comando sair com erro, o job fica vermelho e o PR não pode ser integrado. O job do front é o mesmo molde com `setup-node`, `npm ci` (instala exatamente o que o `package-lock.json` manda), `npm test -- --watch=false` e `npm run build`: você o escreve na Missão 28.2.

E os segredos? Os testes de integração do Capítulo 26 trazem a própria `Jwt:Key` de teste (a fábrica a injeta), então o job `backend` **não precisa de nenhum segredo**. Se os seus testes dependessem de uma variável de ambiente, declare-a no passo com `env:` (por exemplo, `Jwt__Key: ${{ secrets.JWT_KEY_TESTE }}`), nunca com o valor escrito no YAML. Os segredos de verdade (a chave de produção, a string de conexão) só aparecem **na hora de executar** a imagem, não no build.

> [!CUIDADO] Os números de versão das actions
> As versões `@v7`, `@v6` etc. eram as mais recentes ao escrever este capítulo (novembro de 2026). Actions evoluem: confira a versão atual na página de releases de cada uma. Versões antigas costumam continuar funcionando por um tempo, mas acabam gerando avisos de depreciação e, por fim, falhas. Evite apontar para `@main` ou `@latest` de ações de terceiros: uma mudança alheia pode quebrar (ou comprometer) o seu pipeline.

O **CD** entra como um novo job que só roda quando os anteriores passam e só na `main`. Aqui, publicando a imagem Docker no registro do GitHub (o *GitHub Container Registry*):

```yaml
  docker:
    # Só publica a imagem se back e front passaram, e só na main.
    needs: [backend, frontend]
    if: github.ref == 'refs/heads/main'
    runs-on: ubuntu-latest
    permissions:
      contents: read
      packages: write     # permite publicar no GitHub Container Registry
    steps:
      - uses: actions/checkout@v7
      - uses: docker/login-action@v4
        with:
          registry: ghcr.io
          username: ${{ github.actor }}
          password: ${{ secrets.GITHUB_TOKEN }}
      - uses: docker/build-push-action@v7
        with:
          context: Guilda
          push: true
          # O nome da imagem precisa estar em minúsculas.
          tags: ghcr.io/seu-usuario/guilda-api:${{ github.sha }}
```

O job de deploy em si (copiar para um servidor, para o Azure App Service, para um serviço de contêineres) varia com a hospedagem, mas o esqueleto é esse. Duas regras valem em qualquer destino: **a mesma imagem** testada é a que sobe para produção (nada de recompilar por ambiente) e **segredos** (senhas, chaves de acesso) ficam em *Settings → Secrets* do repositório, lidos com `${{ secrets.NOME }}`. Nunca no YAML. Lembre que PRs vindos de *forks* não recebem os secrets, de propósito.

### O mesmo pipeline no Azure DevOps

Em muitas empresas o repositório e a esteira vivem no **Azure DevOps** (Repos, Pipelines, Boards, Artifacts). Os conceitos são os mesmos, com outro sotaque: o arquivo é `azure-pipelines.yml`, o *runner* chama-se **agente** (*agent*), as *actions* são **tasks**, e segredos moram em **variable groups** ou no Azure Key Vault.

```yaml
# azure-pipelines.yml
trigger:
  branches:
    include:
      - main

pool:
  vmImage: ubuntu-latest

steps:
  - task: UseDotNet@2
    displayName: SDK do .NET
    inputs:
      packageType: sdk
      version: 10.0.x

  - script: dotnet test Guilda.slnx -c Release
    workingDirectory: Guilda
    displayName: Build e testes do back-end

  - task: NodeTool@0
    displayName: Node.js
    inputs:
      versionSpec: 22.x

  - script: |
      npm ci
      npm test -- --watch=false
      npm run build
    workingDirectory: guilda-web
    displayName: Build e testes do front-end
```

> [!ROSETA] Pedra de Roseta: a esteira dos dois reinos
> | Mundo TS/Angular | Mundo C#/.NET |
> |---|---|
> | `npm ci` | `dotnet restore` |
> | `ng build` / `npm run build` | `dotnet publish -c Release` |
> | `npm test` (`ng test`) | `dotnet test` |
> | `package.json` + `package-lock.json` | `.csproj` + `packages.lock.json` (opcional) |
> | `node_modules/` (ignorado no Git) | `bin/` e `obj/` (ignorados no Git) |
> | `ng add angular-eslint`, Prettier | `dotnet format`, `.editorconfig`, analyzers |

> [!DICA] Boa esteira é rápida e barulhenta
> Pipelines que levam 30 minutos viram pipelines que ninguém espera. Mire em menos de 10: cache de dependências (o `cache: npm` acima), jobs em paralelo e testes lentos (E2E) numa etapa separada. E trate o vermelho como prioridade da equipe: a regra de ouro é **não empilhar commits sobre uma `main` quebrada**.

## Docker: o baú selado

"Na minha máquina funciona" é o clássico. O **Docker** resolve empacotando a aplicação **com tudo de que ela precisa** (runtime, dependências, configuração) numa **imagem**, e executando essa imagem como um **contêiner**, um processo isolado, igual em qualquer lugar.

| Termo | Significado |
|---|---|
| **Imagem** | o "molde" imutável: sistema base + sua aplicação |
| **Contêiner** | uma execução viva de uma imagem (descartável) |
| **Dockerfile** | a receita para construir a imagem |
| **Registry** | onde se guardam imagens (Docker Hub, GHCR, Azure Container Registry) |
| **Volume** | pasta que **sobrevive** ao contêiner (para dados) |

Um contêiner não é uma máquina virtual: compartilha o kernel do sistema hospedeiro, por isso é leve e sobe em segundos. Cada instrução do Dockerfile cria uma **camada** em cache; por isso a ordem importa: o que muda pouco (as dependências) vem antes do que muda sempre (o seu código). E o **multi-stage build** usa um estágio grande, com as ferramentas de compilar (SDK, Node), e entrega num estágio final pequeno só o resultado.

O Dockerfile da **API** (`Guilda/Dockerfile`, com a pasta `Guilda/` como contexto):

```dockerfile
# Guilda/Dockerfile   (contexto de build: a pasta Guilda/)

# ---- Estágio 1: compilar (imagem grande, com o SDK) ----
FROM mcr.microsoft.com/dotnet/sdk:10.0 AS build
WORKDIR /src

# Primeiro só os .csproj: a camada do "restore" fica em cache e só é
# refeita quando as dependências mudam, não a cada linha de código.
COPY src/Guilda.Domain/Guilda.Domain.csproj src/Guilda.Domain/
COPY src/Guilda.Application/Guilda.Application.csproj \
     src/Guilda.Application/
COPY src/Guilda.Infrastructure/Guilda.Infrastructure.csproj \
     src/Guilda.Infrastructure/
COPY src/Guilda.Api/Guilda.Api.csproj src/Guilda.Api/
RUN dotnet restore src/Guilda.Api/Guilda.Api.csproj

COPY src/ src/
RUN dotnet publish src/Guilda.Api/Guilda.Api.csproj \
    -c Release -o /app/publish --no-restore

# ---- Estágio 2: executar (imagem pequena, só o runtime) ----
FROM mcr.microsoft.com/dotnet/aspnet:10.0 AS final
WORKDIR /app

# O usuário padrão da imagem NÃO é root: crie uma pasta gravável
# para o arquivo do SQLite e entregue-a a ele.
RUN mkdir /data && chown $APP_UID /data
VOLUME /data

COPY --from=build /app/publish .

# Imagens do .NET 8+ escutam na 8080 (HTTP). O TLS fica no proxy.
ENV ASPNETCORE_HTTP_PORTS=8080 \
    ConnectionStrings__Guilda="Data Source=/data/guilda.db"
EXPOSE 8080

USER $APP_UID
ENTRYPOINT ["dotnet", "Guilda.Api.dll"]
```

Quatro detalhes de quem já se queimou: copiar **só os `.csproj`** antes do `restore` mantém o cache das dependências; o estágio final usa a imagem `aspnet` (só runtime, bem menor que a `sdk`); a imagem roda como **usuário comum**, não como root; e por isso o SQLite precisa de uma pasta **gravável**, o volume `/data`. Sem isso, a API cai com "unable to open database file". Um `Guilda/.dockerignore` (com `bin/`, `obj/`, `*.db` e `tests/`) evita mandar lixo para o contexto de build. Um quinto aviso: pela mesma razão, a pasta `uploads` do Capítulo 24 não é gravável nessa imagem (só importa se você usar o envio de avatar; a saída é gravar em `/data`).

O Dockerfile do **front** compila o Angular com Node e entrega só arquivos estáticos para um servidor leve, o **nginx**:

```dockerfile
# guilda-web/Dockerfile   (contexto de build: a pasta guilda-web/)

# ---- Estágio 1: compilar o Angular (Node só existe aqui) ----
FROM node:22-alpine AS build
WORKDIR /app

# package*.json primeiro: o "npm ci" fica em cache enquanto as
# dependências não mudam.
COPY package.json package-lock.json ./
RUN npm ci

COPY . .
RUN npm run build -- --configuration production

# ---- Estágio 2: servir os arquivos estáticos com nginx ----
FROM nginx:stable-alpine
COPY nginx.conf /etc/nginx/conf.d/default.conf
COPY --from=build /app/dist/guilda-web/browser /usr/share/nginx/html
EXPOSE 80
```

E o `nginx.conf` faz três coisas: repassa `/api/` para o contêiner da API (o navegador vê tudo como **uma só origem**, então não há CORS em produção), repassa `/hubs/` com os cabeçalhos `Upgrade` que o WebSocket do SignalR (Capítulo 24) exige, e devolve o `index.html` para qualquer rota desconhecida (sem isso, apertar F5 em `/usuarios/1` daria 404):

```text
# guilda-web/nginx.conf
server {
    listen 80;
    root /usr/share/nginx/html;
    index index.html;

    # /api/* vai para o container "api" (nome do serviço no compose).
    # Mesma origem para o navegador: não há CORS em produção.
    location /api/ {
        proxy_pass http://api:8080;
        proxy_set_header Host $host;
        proxy_set_header X-Forwarded-For $proxy_add_x_forwarded_for;
        proxy_set_header X-Forwarded-Proto $scheme;
    }

    # O SignalR (Cap. 24) fala WebSocket: precisa do "Upgrade".
    location /hubs/ {
        proxy_pass http://api:8080;
        proxy_http_version 1.1;
        proxy_set_header Upgrade $http_upgrade;
        proxy_set_header Connection "upgrade";
        proxy_set_header Host $host;
    }

    # Qualquer outra rota cai no index.html: o Angular resolve a rota.
    # Sem isto, F5 em /usuarios/1 devolveria 404 do nginx.
    location / {
        try_files $uri $uri/ /index.html;
    }
}
```

Para experimentar a API sozinha:

```bash
docker build -t guilda-api ./Guilda
docker run --rm -p 8080:8080 \
  -e ASPNETCORE_ENVIRONMENT=Development \
  -e Jwt__Key="um-texto-aleatorio-com-32-ou-mais-caracteres" \
  -e Cors__Origens__0="http://localhost:4200" \
  guilda-api
```

A API **exige** a chave: sem `Jwt__Key` (ou com menos de 32 caracteres) o contêiner morre ao subir, com "Jwt:Key precisa de 32+ chars". As origens do CORS vêm da lista `Cors:Origens` da configuração, e o `Cors__Origens__0` troca o primeiro item dela. O `ASPNETCORE_ENVIRONMENT=Development` é um **atalho de laboratório**: é nesse ambiente que o `Program.cs` aplica as migrations e grava a senha de desenvolvimento nos usuários do seed (o login é `ana@guilda.dev` e `guilda-dev-123`, do Capítulo 23). Nunca use esse ambiente, nem essa senha, em produção.

Outros comandos do dia a dia: `docker images`, `docker ps`, `docker logs -f <contêiner>`, `docker exec -it <contêiner> sh` e `docker compose up --build` / `docker compose down` para subir e derrubar vários contêineres de uma vez (a Missão 28.3 monta o arquivo do compose).

> [!CUIDADO] Segredo na imagem é segredo vazado
> Tudo que você coloca em `ENV` ou `COPY` dentro do Dockerfile fica **gravado na imagem**, e quem baixar a imagem lê. Segredos entram **na hora de executar** (`-e`, `.env`, *secrets* do orquestrador). Do mesmo modo, evite a tag `latest` em produção (você não sabe qual versão está rodando) e lembre que o disco do contêiner é descartável: dados importantes vão em **volume** ou em banco externo.

## Clean Code: escrever para humanos

Código é lido dez vezes mais do que escrito. O livro *Clean Code* (Robert C. Martin) popularizou um conjunto de hábitos cujo núcleo cabe numa frase: **escreva como se o próximo a ler fosse um colega cansado, numa sexta-feira à noite, que sabe onde você mora.**

- **Nomes que revelam intenção.** `diasDesdeUltimoLogin` em vez de `d`; `UsuarioService` em vez de `Manager`. Se precisa de comentário para explicar o nome, o nome está errado.
- **Funções pequenas que fazem uma coisa.** Se você usa "e" para descrever o que ela faz, são duas funções.
- **Cláusulas de guarda** (*early return*) em vez de `if` aninhado sobre `if`.
- **Sem números e textos mágicos.** `3` solto no meio do código vira constante com nome.
- **Comente o porquê, não o quê.** O código diz o quê; só você sabe a razão de uma decisão estranha.
- **Duplicação com critério.** O princípio **DRY** (*Don't Repeat Yourself*) vale para *conhecimento* repetido, não para qualquer par de linhas parecidas: abstrair cedo demais produz abstrações erradas, que custam mais que a repetição.
- **KISS** (*Keep It Simple*) e **YAGNI** (*You Aren't Gonna Need It*): não construa o que ninguém pediu "porque um dia pode precisar".
- **Regra do escoteiro**: deixe o código um pouco mais limpo do que encontrou.

```ts
// ANTES: nomes enigmáticos, aninhamento, número mágico, tipo any.
export function p(u: any, t: number): string {
  if (u != null) {
    if (u.ativo == true) {
      if (t > 3) {
        return u.nome.toUpperCase() + ' (VIP)';
      } else {
        return u.nome.toUpperCase();
      }
    }
  }
  return '';
}
```

```ts
// DEPOIS: nome que diz o propósito, cláusula de guarda, constante nomeada.
const TAREFAS_PARA_SER_VIP = 3;

export function rotuloDoUsuario(
  usuario: Usuario,
  tarefasConcluidas: number,
): string {
  if (!usuario.ativo) return '';

  const nome = usuario.nome.toUpperCase();
  return tarefasConcluidas > TAREFAS_PARA_SER_VIP ? `${nome} (VIP)` : nome;
}
```

As duas versões fazem o mesmo, mas só a segunda pode ser lida em voz alta. O comportamento ficou idêntico e o risco de erro caiu: `usuario.ativo == true` com `any` aceitava qualquer coisa; agora o compilador confere. Os princípios **SOLID** do Capítulo 25 são a versão arquitetural dessas mesmas ideias.

Não dependa da disciplina de cada pessoa: automatize. **Formatadores** (Prettier no front, `dotnet format` no back) encerram as brigas de estilo; **linters** (`ng add angular-eslint` e depois `ng lint`; os *analyzers* do .NET) pegam erros comuns; um `.editorconfig` alinha o editor de todo mundo; e **hooks de commit** (Husky com lint-staged) rodam as checagens antes de o código sair da sua máquina. O CI repete tudo como última barreira.

## Carreira: do portfólio à primeira vaga (e além)

Tudo o que você aprendeu serve a um fim: trabalhar com isso. Este trecho é prático e honesto. **O mercado de entrada é competitivo**, e nenhum livro garante emprego. O que se controla é a qualidade da preparação e a constância.

### Portfólio: poucos projetos, bem-acabados

Dois ou três projetos completos valem mais do que dez tutoriais copiados. A **Guilda** (Capítulo 29) já é um: full stack, autenticação, testes, Docker, CI. Para que ela *trabalhe por você*:

- **README de verdade.** Quem avalia dá poucos minutos ao seu repositório: o README é a vitrine. Estrutura que funciona:

```text
# Guilda
Uma frase: o problema que resolve e para quem.

![CI](url-do-badge-do-workflow)   <- selo verde do pipeline
Captura de tela ou GIF curto da aplicação.

## Stack
Angular 21, ASP.NET Core 10, EF Core + SQLite, Docker.

## Como rodar
1. cp .env.example .env  (e preencha JWT_KEY)
2. docker compose up --build
3. Abra http://localhost:8080 (login de demonstração: ana@guilda.dev)

## Decisões
Por que camadas, por que JWT, o que ficou de fora e por quê.

## Testes
dotnet test | npm test | npx playwright test
```

- **Online**: um link para a aplicação rodando (mesmo em hospedagem gratuita) vale mais que mil capturas de tela.
- **Histórico limpo**: commits convencionais, PRs mesmo trabalhando sozinho, nenhum segredo no histórico.
- **Honestidade**: saiba dizer o que é seu, o que veio de tutorial ou de IA e o que você **entende**. Em entrevista, você será perguntado sobre qualquer linha.
- **Contribuições a projetos abertos** (*good first issue*, correção de documentação) mostram que você lê código alheio e trabalha com revisão.

No LinkedIn e no currículo: uma página, foco em **projetos e resultados** (o que construiu e com quê), palavras-chave que são verdade e o GitHub com os repositórios principais fixados.

### Entrevistas

Costumam ter etapas: **triagem** (conversa sobre você e a vaga), **entrevista técnica** (conceitos), **teste prático** (*live coding* ou *take-home*, um desafio para fazer em casa) e **comportamental**. As perguntas recorrentes do front e do full stack são as deste livro: HTML semântico, a cascata do CSS, `closure` e *event loop*, Promise e `async/await`, Observable versus Promise, injeção de dependência, REST e códigos de status, JWT, N+1, teste de unidade versus de integração. O Apêndice C reúne um checklist.

- **Pense em voz alta** e faça perguntas de esclarecimento antes de codar: avaliam o raciocínio, não só a resposta.
- **"Não sei" é aceitável; inventar não.** A resposta forte é "não sei, mas eu abordaria assim...".
- **Respostas comportamentais** seguem o método **STAR**: Situação, Tarefa, Ação, Resultado. Deixe duas ou três histórias reais prontas (um bug difícil, um conflito, algo que deu errado e o que você aprendeu).
- **Pergunte também**: como é a revisão de código? Há testes e CI? Entrevista é via de mão dupla.
- **Treine explicando em voz alta** (para um colega ou gravando-se). Isso combate o nervosismo melhor que qualquer dica.

### Soft skills: o que sustenta a carreira

Tecnologia muda; estes hábitos, não. **Escrita clara** (PRs, issues, mensagens que dispensam reunião). **Pedir ajuda bem**: tente por um tempo definido (15 a 30 minutos) e então pergunte, mostrando o que tentou, o erro exato e o que esperava. **Receber feedback** sem se defender, que é o atalho mais barato para evoluir. **Estimar com honestidade** e avisar cedo quando algo atrasar. **Responsabilidade** (*ownership*): o bug que passou pela sua revisão também é seu.

### Aprendizado contínuo

O Angular que você aprendeu já mudou de cara várias vezes (NgModules, componentes standalone, signals, aplicações sem zone.js). Os **fundamentos** (HTTP, JavaScript, modelagem, testes, segurança) não mudam, e são eles que fazem a próxima mudança custar semanas em vez de meses.

- **Leia a documentação oficial** (MDN, angular.dev, learn.microsoft.com): é o melhor professor, e de graça.
- **Construa algo seu e quebre.** Corrigir um bug que você causou ensina mais que dez aulas.
- **Ensine**: um post, uma palestra interna ou um *code review* revelam o que você ainda não entendeu.
- **Use IA como tutora, não como muleta.** Peça explicações e revisões, mas execute, teste e **entenda** o que vai para o seu commit: a responsabilidade é sua.
- **Reserve tempo toda semana**, mesmo pouco: a constância supera o entusiasmo de fim de semana.

Depois deste livro, aprofunde **SQL**, **nuvem** (o básico de Azure ou AWS), **observabilidade** (logs, métricas, *tracing*), **arquitetura** e **acessibilidade**. Escolha **uma** coisa por vez.

> [!DICA] Seja "em forma de T"
> Profissionais valiosos têm **uma** especialidade funda (a perna vertical do T) e **amplitude** suficiente nas áreas vizinhas para conversar com elas (o traço horizontal). Você já tem a amplitude full stack. Escolha onde aprofundar com base no que te dá energia, não no que está na moda.

## Missões práticas

> [!MISSAO] Missão 28.1 — O diário do ferreiro
> Treine o fluxo de equipe, mesmo sozinho:
>
> 1. Crie um repositório (`git init -b main`), com um `README.md` e o `.gitignore` do capítulo, e faça o primeiro commit.
> 2. Crie a branch `feat/saudacao`, adicione um arquivo `saudacao.txt` com uma linha e faça **dois** commits convencionais (`feat(...)` e `docs(...)`).
> 3. Volte à `main` e, nela, crie **também** um `saudacao.txt` com outro conteúdo (e commit). Faça o `merge` da branch e **resolva o conflito** mantendo as duas linhas.
>
> **Quando terminar:** `git log --oneline --graph --all` mostra a junção; `git status` está limpo; nenhuma mensagem de commit é "ajustes"; e o arquivo final não tem marcadores `<<<<<<<`. *Gabarito no Apêndice D.*

> [!MISSAO] Missão 28.2 — A linha de montagem
> Coloque a Guilda sob CI. Usando o job de back-end do capítulo como molde:
>
> 1. Crie `.github/workflows/ci.yml` com os **dois** jobs: `backend` e `frontend` (`setup-node`, `npm ci`, testes sem *watch* e build).
> 2. Faça `push` e confira a aba **Actions** do repositório.
> 3. Quebre um teste de propósito, faça `push` de uma branch e abra um PR; depois conserte.
> 4. Acrescente o selo (*badge*) do workflow no README.
>
> **Quando terminar:** o PR com o teste quebrado mostra o check **vermelho**, e o PR corrigido mostra **verde**; os dois jobs aparecem em paralelo; e o README exibe o selo. *Gabarito no Apêndice D.*

> [!MISSAO] Missão 28.3 — O baú selado e a vitrine (desafio do chefe)
> Una tudo num projeto que qualquer pessoa rode com **um comando**:
>
> 1. Escreva o `docker-compose.yml` (na raiz, ao lado de `Guilda/` e `guilda-web/`) com os serviços `api` e `web`, a porta `8080` publicada pelo `web`, um **volume** para o SQLite, as variáveis que a API exige (`Jwt__Key`, `Cors__Origens__0` e a string de conexão) e o segredo vindo de um `.env` **não versionado** (com um `.env.example` no Git). Como o laboratório depende das migrations e da senha do seed, o ambiente da API é `Development`: deixe um comentário avisando que isso **nunca** vai para produção.
> 2. Escreva o README de portfólio da Guilda, com a estrutura do capítulo.
>
> **Quando terminar:** `docker compose up --build` sobe tudo; `http://localhost:8080` abre a aplicação e o login da Ana (usuária do seed) funciona; `docker compose down` seguido de `up` **mantém** os usuários criados; `git grep` não encontra a chave JWT no repositório (só o nome da variável e o valor de exemplo do `.env.example`); e o README tem seção "Como rodar" que alguém que nunca viu o projeto consegue seguir. *Gabarito no Apêndice D.*

> [!LOOT] Loot do Capítulo 28
> - Git: diretório de trabalho, preparação, repositório local e remoto; `switch`, `add`, `commit`, `push`, `pull --rebase`; `revert` para o que já foi publicado e `--force-with-lease` no lugar de `--force`.
> - Branches curtas a partir de uma `main` sempre implantável; commits convencionais (`feat`, `fix`...) e pequenos.
> - PR pequeno, com descrição; revisão que olha funcionamento, testes, legibilidade, segurança e desempenho, sem personalizar a crítica.
> - CI roda build e testes a cada push/PR (GitHub Actions ou Azure Pipelines); CD publica a mesma imagem testada; segredos ficam no cofre da plataforma.
> - Docker: imagem, contêiner, Dockerfile multi-stage, `.dockerignore`, usuário não-root e volume para dados; segredo entra na execução, nunca na imagem.
> - Clean Code: nomes reveladores, funções pequenas, guardas, sem números mágicos, DRY com critério, automação por formatadores e linters.
> - Carreira: poucos projetos bem-acabados com README e demo, entrevistas com raciocínio em voz alta e método STAR, soft skills e aprendizado contínuo sobre fundamentos.
>
> **Perguntas de revisão**
> 1. Qual a diferença entre `git revert` e `git reset --hard`, e por que só um deles é seguro num commit já publicado?
> 2. Por que o Dockerfile da API copia os `.csproj` e faz o `restore` **antes** de copiar o resto do código?
> 3. O que torna um projeto de portfólio convincente para quem tem poucos minutos para avaliar?

## Gabarito

### Missão 28.1

```bash
git init -b main
printf '# Guilda\n' > README.md
printf 'bin/\nobj/\nnode_modules/\n.env\n' > .gitignore
git add . && git commit -m "chore: inicia o repositório"

git switch -c feat/saudacao
echo "Olá, aventureiro!" > saudacao.txt
git add saudacao.txt && git commit -m "feat: adiciona a saudação"
echo "(texto de exemplo)" >> README.md
git commit -am "docs: menciona a saudação no README"

git switch main
echo "Bem-vindo à Guilda!" > saudacao.txt
git add saudacao.txt && git commit -m "feat: adiciona saudação da main"

git merge feat/saudacao      # CONFLICT em saudacao.txt
# edite o arquivo, mantenha as duas linhas, apague os marcadores
git add saudacao.txt
git commit --no-edit         # aceita a mensagem de merge sugerida
git log --oneline --graph --all
```

O conflito acontece porque as duas branches **criaram** o mesmo arquivo com conteúdos diferentes. O arquivo final deve ter as duas linhas, sem `<<<<<<<`, `=======` ou `>>>>>>>`.

### Missão 28.2

```yaml
# .github/workflows/ci.yml
name: CI

on:
  push:
    branches: [main]
  pull_request:

permissions:
  contents: read          # princípio do menor privilégio para o GITHUB_TOKEN

jobs:
  backend:
    runs-on: ubuntu-latest
    defaults:
      run:
        working-directory: Guilda
    steps:
      - uses: actions/checkout@v7
      - uses: actions/setup-dotnet@v6
        with:
          dotnet-version: 10.0.x
      - run: dotnet restore
      - run: dotnet build --no-restore -c Release
      - run: dotnet test --no-build -c Release

  frontend:
    runs-on: ubuntu-latest
    defaults:
      run:
        working-directory: guilda-web
    steps:
      - uses: actions/checkout@v7
      - uses: actions/setup-node@v7
        with:
          node-version: 22
          cache: npm
          cache-dependency-path: guilda-web/package-lock.json
      - run: npm ci
      - run: npm test -- --watch=false
      - run: npm run build
```

Selo para o README (troque usuário e repositório): `![CI](https://github.com/seu-usuario/guilda/actions/workflows/ci.yml/badge.svg)`. O `needs` entre jobs é opcional; sem ele, `backend` e `frontend` rodam em paralelo. O check vermelho aparece porque o `dotnet test` (ou o `npm test`) sai com código diferente de zero.

### Missão 28.3

```yaml
# docker-compose.yml   (na raiz do projeto, ao lado de Guilda/ e guilda-web/)
services:
  api:
    build: ./Guilda
    environment:
      # LABORATÓRIO: em Development o Program.cs aplica as migrations e
      # grava a senha de desenvolvimento nos usuários do seed. NUNCA use
      # este ambiente (nem esta senha) em produção.
      ASPNETCORE_ENVIRONMENT: Development
      # O valor vem do arquivo .env (NÃO versionado). O ":?" faz o
      # compose falhar com uma mensagem clara se a variável faltar.
      Jwt__Key: ${JWT_KEY:?defina JWT_KEY no arquivo .env}
      # A origem que o navegador usa (o nginx serve tudo na porta 8080).
      Cors__Origens__0: http://localhost:8080
      # Repete o padrão da imagem, para o caminho do banco ficar à vista.
      ConnectionStrings__Guilda: Data Source=/data/guilda.db
    volumes:
      - guilda-dados:/data         # o SQLite sobrevive a reinícios
    restart: unless-stopped

  web:
    build: ./guilda-web
    ports:
      - "8080:80"                  # http://localhost:8080
    depends_on:
      - api
    restart: unless-stopped

volumes:
  guilda-dados:
```

O `.env` fica fora do Git (já está no `.gitignore`); o que vai para o repositório é o modelo:

```text
# .env.example: copie para .env e preencha. O .env NUNCA vai para o Git.
JWT_KEY=troque-por-um-texto-aleatorio-com-32-ou-mais-caracteres
```

Comandos e conferências:

```bash
cp .env.example .env         # preencha JWT_KEY
docker compose up --build    # primeira subida (migrations e seed de dev)
docker compose down          # derruba, mas o volume guilda-dados permanece
docker compose up            # os usuários criados continuam lá
docker compose down -v       # só use -v para APAGAR os dados
```

O `${JWT_KEY:?...}` faz o compose falhar logo, com mensagem clara, se a variável faltar (e a API se recusa a subir com uma chave de menos de 32 caracteres). O login do laboratório é o do seed do Capítulo 23, `ana@guilda.dev` e `guilda-dev-123`. A senha fixa só existe porque o ambiente é `Development`, e é por isso (e para aplicar as migrations) que o compose o liga: **honesto num laboratório, proibido em produção**. Lá, o ambiente é `Production`, as migrations viram uma etapa do pipeline e os usuários vêm de um cadastro com senha em *hash*.

Com o nginx na frente, o navegador usa uma só origem e o CORS nem entra em jogo; o `Cors__Origens__0` fica explícito para que a API também responda certo a quem a chamar de outra origem (o `ng serve`, por exemplo, se você trocar o valor para `http://localhost:4200`). O README segue a estrutura do capítulo; o essencial é que a seção "Como rodar" seja tão curta quanto os três passos acima.
