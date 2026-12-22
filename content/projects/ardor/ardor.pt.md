---
title: Ardor
summary: Biblioteca Python para apps desktop com o visual do shadcn.
cover_alt: O showcase de componentes do Ardor no tema escuro, com a lista de componentes à esquerda e a página do Kanban com a linha de import, as abas Preview e Code e um quadro de três colunas.
gallery:
  - image: assets/admin.png
    alt: Aurora, o exemplo de painel de loja, no tema claro, com cartões de receita, pedidos, ticket médio e cancelamentos, um gráfico de área da receita por canal e uma lista de pedidos recentes com nomes fictícios.
  - image: assets/projects.png
    alt: Pillar, o exemplo de gerenciador de projetos, no tema escuro, com um quadro Kanban de quatro colunas, um filtro por responsável e um botão Tour.
  - image: assets/datatable.png
    alt: Uma DataTable com 5.000 pedidos fictícios, campo de filtro, seletor de colunas, checkboxes, cabeçalhos ordenáveis, badges de status e paginação.
  - image: assets/charts.png
    alt: O exemplo de gráficos, com um gráfico de área de visitantes, uma linha de receita e custo, um gráfico de barras e barras horizontais da participação dos navegadores.
  - image: assets/panel.png
    alt: O exemplo Panel no modo escuro compacto, com contadores de requisições, respostas OK, erros e latência e uma lista de cinco servidores em endereços privados com o status de cada um.
---

O Ardor é uma biblioteca Python para apps desktop. O objetivo é escrever o app inteiro em Python, como um `State` e
uma função `view`, sem JavaScript. No PyPI o pacote se chama `pyardor`.

## O que entrega

- Componentes de layout, campos, overlays, DataTable com linhas virtuais e gráficos em SVG
- Chat, editor de blocos e de Markdown, whiteboard, editor de fluxo, Kanban, Gantt e calendários
- Várias páginas e janelas sobre o mesmo estado, menu nativo e temas com os nomes do shadcn
- `--dev` com hot reload que mantém o estado, `--web` para abrir no navegador e um `Tester` que dirige o app sem janela

## Arquitetura

O `State` é um dataclass congelado: cada evento altera um rascunho, que é congelado de novo. Depois de cada evento a
view roda inteira, o Python compara a árvore nova com a anterior e só os patches vão para a janela, em JSON. A janela
é do pywebview e o renderer é JavaScript puro, sem framework.

## Desafios

Refazer o diff da view inteira precisava ser rápido o bastante para dispensar reatividade por campo: mediu 0,6 ms com
uns 300 nós e 7 ms com uns 3.000. Select, Combobox, menus e a paleta de comandos são JavaScript meu, em cima do
`<dialog>` e do `popover` nativos. O escape de HTML usa t-strings (PEP 750), o que exige Python 3.14.

O [Sonare](/projects/sonare) é construído sobre o Ardor.
