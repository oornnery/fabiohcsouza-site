# fabiohcsouza.dev

[English](README.md) · **Português**

Meu portfólio e posts do blog.

| Site | Domínio |
| --- | --- |
| Portfólio | [fabiohcsouza.dev](https://fabiohcsouza.dev) |
| Blog: textos sobre VoIP, redes, automação, desenvolvimento e IA | [blog.fabiohcsouza.dev](https://blog.fabiohcsouza.dev) |

![A home do portfólio](docs/screenshots/home-light.png)

<p>
  <img src="docs/screenshots/home-dark.png" alt="A home no tema escuro" width="49%">
  <img src="docs/screenshots/projects.png" alt="O catálogo de projetos, filtrado por categoria" width="49%">
</p>
<p>
  <img src="docs/screenshots/project-light.png" alt="A página de um projeto, com a capa" width="49%">
  <img src="docs/screenshots/lab.png" alt="Uma ferramenta do navegador com o resultado" width="49%">
</p>
<p>
  <img src="docs/screenshots/blog-home-dark.png" alt="A home do blog, com a newsletter e as categorias" width="49%">
  <img src="docs/screenshots/blog-post-light.png" alt="Um post com bloco de código e diagrama de ladder SIP" width="49%">
</p>
<p>
  <img src="docs/screenshots/home-mobile.png" alt="A home no celular" width="24%">
</p>

Os prints do blog usam os posts de exemplo de `tests/sample/`.

## O que tem nos sites

| Portfólio | |
| --- | --- |
| `/` | o trabalho primeiro: projetos em destaque (card para quem tem capa, linha para os outros), os posts mais recentes ao lado (com `BLOG=true`) |
| `/projects`, `/projects/<slug>` | o catálogo, com busca e filtros por categoria; cada projeto tem capa, galeria e lightbox |
| `/about`, `/services`, `/contact`, `/privacy` | quem sou, o que faço como freelancer (com o formulário de contato), contato, privacidade |

| Blog | |
| --- | --- |
| `/`, `/posts` | os posts mais recentes; todos os posts, com filtro por mês |
| `/category/<chave>`, `/series`, `/tags`, `/timeline` | por categoria, por série, por tag, e o arquivo por ano |
| `/posts/<slug>` | um post: sumário, código com botão de copiar, diagramas de ladder SIP, posts relacionados, curtidas; a série `labs` são onze posts, cada um com uma ferramenta de VoIP ou redes que roda no navegador (nada do que se digita vai para o servidor) |
| `/subscribe`, `/rss.xml`, `/atom.xml` | newsletter e feeds |

Os dois sites servem também `/sitemap.xml` (com hreflang e imagens), `/robots.txt` e imagens de compartilhamento
geradas (`/og.png`, `/og/<tipo>/<slug>.png`). O português fica em `/pt/`. Os nomes em português `/projetos`, `/sobre`,
`/servicos` e `/contato`, e o slug antigo de um projeto (`/projects/ba-manager`), redirecionam para a página atual; os endereços antigos
`/labs` do portfólio redirecionam para os posts das ferramentas depois que eles são publicados.

Python 3.14 e FastAPI geram todas as páginas no servidor com Jinja2. Páginas, projetos e posts
são pastas de Markdown em `content/`. O SQLite guarda as mensagens de contato e a newsletter, e os e-mails saem por SMTP.

## Rodar

```bash
uv sync
```

```bash
uv run task dev
```

Abra http://portfolio.localhost:8000 e http://blog.localhost:8000 (`*.localhost` aponta para a sua máquina); o
português fica em `/pt/`. Para mudar uma configuração, ponha essa linha num `.env` (o `.env.example` lista todas, com os valores de desenvolvimento). Com Docker:
`docker compose -f docker/compose.dev.yml up --build`.

## Comandos

`uv run python -m app <comando>`

| Comando | O que faz |
| --- | --- |
| `serve [--reload]` | roda os sites |
| `leads [--last N]`, `stats` | mensagens de contato |
| `subscribers` | assinantes da newsletter |
| `export <email>`, `forget <email>` | tudo o que está guardado sobre um endereço, em JSON; apagar |
| `send-post <slug> [--send]` | manda um post publicado para os assinantes (sem `--send`, só mostra o que sairia) |
| `projects-dates` | põe em cada projeto a data do último commit no GitHub (`updated`) |
| `images` | gera cópias WebP dos PNG/JPEG de `content/`, em tamanho cheio e em 640 e 1280 px (não vão para o git; a imagem de produção as gera) |
| `i18n` | junta os textos da interface no catálogo em português |
| `purge` | aplica agora as regras de retenção de dados |

## Tarefas

`uv run task <tarefa>` (taskipy; `uv run task --list` mostra todas)

| Tarefa | O que faz |
| --- | --- |
| `dev` | roda os dois sites com reload |
| `check` | tudo o que o CI confere: `lint`, `types`, `sec`, `templates`, `test` (os testes de lógica das ferramentas precisam do Node.js) |
| `lint`, `types`, `sec`, `templates`, `test` | Ruff, ty, Bandit, djLint e pytest, um por vez |
| `audit` | vulnerabilidades conhecidas nos pacotes instalados |
| `i18n` | junta os textos da interface no catálogo em português |

## Estrutura

```
app/main.py     o app: middleware, um sub-app por site, a limpeza diária
app/api/        rotas (portfolio, blog, contact, newsletter, seo), dependências, o registro de páginas
app/core/       configuração, banco, segurança (middleware, limites, Turnstile), i18n
app/models.py   tabelas e entrada dos formulários        app/crud.py   leituras e gravações
app/content/    lê o content/: páginas, projetos, posts
app/utils/      Markdown (com os diagramas ladder), e-mail, renderização, JSON-LD, imagens de compartilhamento
app/templates/  templates Jinja (labs/tools/ tem os formulários das ferramentas); app/locales/ o catálogo em português
content/        páginas, projetos e posts, uma pasta cada, imagens no assets/; site.yml
app/static/     CSS, JavaScript (js/labs/ tem os scripts das ferramentas), fontes, ícones
docker/         Dockerfile, compose.yml (produção), compose.dev.yml
.env.example    todas as configurações, com os valores de desenvolvimento
tests/          pytest, com posts de exemplo em tests/sample/; tests/js/ tem os testes de lógica das ferramentas (Node)
docs/           a documentação; docs/editorial/ é o backlog de posts a escrever
```

## Documentação

- [Content](docs/content.md): como escrever páginas, projetos e posts (ferramentas do navegador incluídas), com imagens
- [Deploy](docs/deploy.md): produção, um site ou os dois, atualizações, backup
- [Development](docs/development.md): testes (Node para as ferramentas), tradução, imagens, depuração
- [Architecture](docs/architecture.md): como uma requisição é atendida e onde fica cada parte do código
- [Rules](docs/business-rules.md): contato, newsletter, retenção de dados, limites
- [Privacy](docs/privacy.md): o registro da LGPD, pedidos de titulares, incidentes
- [Security](docs/security.md) · [Design](docs/design.md)
- [Backlog editorial](docs/editorial/README.md): roteiros dos posts que faltam escrever
- [Changelog](CHANGELOG.md)
- [TODO](TODO.md): o que pode vir depois (webhook, fila de envio, observabilidade)
