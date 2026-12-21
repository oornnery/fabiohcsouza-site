---
title: fabiohcsouza.dev
summary: Este portfólio e o blog, em português e inglês, numa aplicação FastAPI renderizada no servidor.
cover_alt: A home do portfólio no tema claro, com meu nome e cargo, três linhas sobre meu trabalho e os primeiros cards de projeto ao lado dos posts mais recentes.
gallery:
  - image: assets/projects.png
    alt: O catálogo de Projetos filtrado por Bibliotecas e Ferramentas, com campo de busca, filtros de categoria e cards de projeto.
  - image: assets/lab.png
    alt: A calculadora de sub-redes, uma ferramenta dentro de um post do blog, depois de digitar 192.0.2.0/24, com rede, máscara, broadcast e faixa de hosts abaixo do campo.
  - image: assets/blog-post.png
    alt: Um post do blog com um bloco de código com legenda e botão de copiar, e o início de um diagrama de ladder SIP.
---

O site em que você está, e o blog ao lado. Escrevi os dois em Python, e o código é aberto.

## O que tem nele

A home começa pelo trabalho: projetos com galeria de telas na própria página e os Serviços que faço como freelancer.
O blog separa os posts por categoria e agrupa assuntos longos em séries; um post pode apontar para o projeto de que
trata, e a página do projeto aponta de volta.

## Arquitetura

Um código Python 3.14 em quatro partes: `api` (rotas e páginas dos dois sites), `core` (configuração, banco,
segurança, tradução), `content` (lê o Markdown) e `utils` (renderização, e-mail, dados estruturados). Gera uma imagem
Docker, e uma variável de ambiente escolhe o site que cada contêiner serve; no desenvolvimento um processo serve os
dois. O cabeçalho `Host` leva cada requisição ao seu site, e o prefixo `/pt` troca o idioma sem duplicar rota.

O FastAPI renderiza todas as páginas no servidor com Jinja2. Uma página é declarada uma vez, numa linha, e essa linha
cria a rota, a entrada do sitemap com as alternativas hreflang, o link do menu e o teste que a abre nos dois idiomas.
As páginas têm ETag, e uma página que não mudou responde 304.

Posts, projetos e páginas são pastas de Markdown com um front matter validado pelo Pydantic na
inicialização: um arquivo quebrado para a aplicação com o nome dele no erro. O markdown-it-py renderiza com HTML cru
desligado, o Pygments colore o código, e as imagens ganham tamanho e cópias em WebP. Os textos da interface passam
pelo gettext (Babel), e as datas vêm do CLDR.

CSS e JavaScript são arquivos simples, com fontes hospedadas no próprio site e sem etapa de build. As páginas funcionam
sem JavaScript; os scripts acrescentam as ferramentas, o visualizador de imagens e a troca de tema. Não há script nem
estilo inline, então a Content-Security-Policy só libera o próprio site.

## Dados e e-mail

SQLite em modo WAL pelo SQLModel, um arquivo de banco por site. O formulário de contato salva a mensagem e manda por
e-mail depois da resposta, por SMTP para o meu próprio servidor de e-mail (Stalwart). A newsletter confirma cada
endereço por e-mail, assina os links com HMAC, aceita descadastro com um clique (RFC 8058) e envia cada post com um
comando que retoma de onde parou. Os posts têm curtidas: só o total por post fica guardado. Dados antigos são apagados
todo dia.

## Segurança

Um middleware ASGI confere cada requisição antes de chegar a uma rota: host conhecido, CSRF por Origin e
Sec-Fetch-Site, limite de requisições por IP, tamanho máximo do corpo e os cabeçalhos de segurança, HSTS incluído. Os
formulários têm honeypot e Cloudflare Turnstile, que recusa o envio quando a Cloudflare não responde. Em produção a
aplicação se recusa a subir com configuração insegura.

## Deploy e testes

Docker Compose numa VPS, atrás de um Cloudflare Tunnel. O pytest abre todas as páginas nos dois idiomas e cobre os
formulários, a newsletter, as curtidas, a leitura do conteúdo e as regras de segurança; a lógica de cada ferramenta do
navegador tem testes próprios no test runner do Node. O CI roda tudo isso com ruff, ty, bandit, djlint e pip-audit a cada
push.
