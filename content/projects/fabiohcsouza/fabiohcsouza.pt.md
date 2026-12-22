---
title: fabiohcsouza.dev
summary: Este site e o blog, em FastAPI.
cover_alt: A home do portfólio no tema claro, com meu nome e cargo, três linhas sobre meu trabalho e os primeiros cards de projeto ao lado dos posts mais recentes.
gallery:
  - image: assets/projects.png
    alt: O catálogo de Projetos filtrado por Bibliotecas e Ferramentas, com campo de busca, filtros de categoria e cards de projeto.
  - image: assets/lab.png
    alt: A calculadora de sub-redes, uma ferramenta dentro de um post do blog, depois de digitar 192.0.2.0/24, com rede, máscara, broadcast e faixa de hosts abaixo do campo.
  - image: assets/blog-post.png
    alt: Um post do blog com um bloco de código com legenda e botão de copiar, e o início de um diagrama de ladder SIP.
---

Este site e o blog. O objetivo é ter o portfólio e o blog no mesmo código, em português e inglês. O código é aberto.

## O que entrega

- Portfólio com projetos e galeria de telas
- Blog com categorias, séries e ferramentas que rodam no navegador
- Formulário de contato e newsletter com confirmação por e-mail

## Arquitetura

FastAPI com Jinja2, com as páginas renderizadas no servidor. O conteúdo é Markdown com front matter validado pelo
Pydantic. Os dados ficam em SQLite. CSS e JavaScript são arquivos simples, sem etapa de build. Roda em Docker numa
VPS, atrás de um Cloudflare Tunnel.

## Desafios

Dois sites e dois idiomas sem duplicar rota: o cabeçalho `Host` escolhe o site e o prefixo `/pt` o idioma. Uma página
é declarada numa linha, que cria a rota, a entrada do sitemap, o link do menu e o teste. Não há script nem estilo
inline, então a Content-Security-Policy só libera o próprio site.
