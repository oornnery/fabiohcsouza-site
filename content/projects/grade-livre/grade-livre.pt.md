---
title: Grade Livre
summary: Catálogo de cursos gratuitos do YouTube, organizado em trilhas de estudo.
cover_alt: A página inicial da Grade Livre no tema claro, com a busca, os números do catálogo e as primeiras trilhas.
gallery:
  - image: assets/map-dark.png
    alt: O mapa de disciplinas no tema escuro, um grafo em que cada linha liga uma disciplina à seguinte na ordem de estudo.
  - image: assets/trail-dark.png
    alt: A trilha "Programação do zero" no tema escuro, com as etapas em quatro módulos e a barra de progresso.
  - image: assets/phone-review.png
    alt: A página de revisão no celular, com baralhos de Cálculo I, estruturas de dados e economia.
---

A Grade Livre é uma curadoria de cursos abertos no YouTube, de USP, Unicamp, Univesp, UFMG, MIT, Stanford e outros.
O objetivo é pôr em ordem cursos que ficam espalhados em canais e playlists. O site só indexa; os vídeos continuam no
YouTube e são dos autores.

São 2.826 materiais, 46 trilhas e 442 cards de revisão.

## O que entrega

- Busca no catálogo inteiro, com filtros
- Trilhas de estudo com progresso, em que cada etapa aponta para um curso
- Mapa de disciplinas na ordem de estudo
- Revisão com repetição espaçada e baralhos para o Anki

## Arquitetura

O catálogo é YAML validado com JSON Schema, um arquivo por material. O Astro gera uma página estática para cada
trilha, disciplina e material, e o FastAPI serve o resultado. Busca, filtros e mapa rodam no navegador.

## Desafios

O catálogo depende de vídeos que outras pessoas podem apagar, então o CI confere os links toda semana. Se o YAML
estiver inválido, o build mantém o último site bom.
