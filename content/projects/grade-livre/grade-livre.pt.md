---
title: Grade Livre
summary: Catálogo de cursos gratuitos de universidades e professores no YouTube, organizado por disciplina em trilhas de estudo, com cards de revisão.
cover_alt: A página inicial da Grade Livre no tema claro, com a busca, os números do catálogo e as primeiras trilhas.
gallery:
  - image: assets/map-dark.png
    alt: O mapa de disciplinas no tema escuro, um grafo em que cada linha liga uma disciplina à seguinte na ordem de estudo.
  - image: assets/trail-dark.png
    alt: A trilha "Programação do zero" no tema escuro, com as etapas em quatro módulos e a barra de progresso.
  - image: assets/phone-review.png
    alt: A página de revisão no celular, com baralhos de Cálculo I, estruturas de dados e economia.
---

USP, Unicamp, Univesp, UFMG, MIT, Stanford e muitos professores publicaram cursos completos no YouTube, e eles ficam
espalhados em canais e playlists. A Grade Livre põe esses cursos em ordem: por disciplina e em trilhas de estudo, em
que cada etapa aponta para um curso. O site só indexa; os vídeos continuam no YouTube e são dos autores.

Em 13/12/2026 o catálogo tinha 2.826 materiais em 11 grupos, 46 trilhas e 17 baralhos de revisão com 442 cards. Livros,
repositórios e plataformas de prática entram como complemento dos cursos. A interface é em português.

## O que dá para fazer

Buscar no catálogo inteiro, sem se preocupar com acento ou erro de digitação, e filtrar o resultado. Seguir uma
trilha etapa por etapa e marcar o progresso. Abrir o mapa de disciplinas, um grafo em que cada linha liga uma
disciplina à seguinte na ordem de estudo. Revisar cards com repetição espaçada ou baixar um baralho para o Anki.
Indicar um curso por um formulário que monta o texto de uma issue no GitHub.

## Como é feito

O catálogo é YAML: um arquivo por material, mais as trilhas e os baralhos, tudo validado com JSON Schema. Um script
de validação procura schema quebrado, id duplicado e link morto, e outro gera o arquivo de dados que o navegador baixa
uma vez. Busca, filtros, mapa (d3) e trilhas rodam no navegador em cima desse arquivo.

O Astro gera uma página estática para cada trilha, disciplina e material, com título, descrição, URL canônica, Open
Graph e sitemap, e os buscadores enxergam o catálogo sem JavaScript. O FastAPI serve o resultado e cuida só do que
precisa de servidor. Se o YAML estiver inválido, o build mantém o último site bom.

O código também tem login com Google ou GitHub (OAuth com PKCE) para guardar o progresso no servidor, com exportação e
exclusão da conta, e um assistente de estudo que responde com acesso só de leitura ao catálogo. Os dois ficam
desligados até serem configurados.

As páginas usam uma CSP estrita, sem script nem estilo inline. O contêiner roda sem root, com o sistema de arquivos
só de leitura, e o CI roda bandit, pip-audit e npm audit, além de conferir os links toda semana.

## Limites

Depende de vídeos que outras pessoas publicam e podem apagar. Parte da interface ainda é uma single-page app em
migração para o Astro, e algumas etapas de trilha ainda não têm material.

O código é MIT; os dados do catálogo (materiais, trilhas e baralhos) são CC BY 4.0. Essas licenças não cobrem os
cursos indexados.
