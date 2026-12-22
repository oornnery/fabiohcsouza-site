---
title: tuitela
summary: Biblioteca de interfaces de terminal em Python puro.
cover_alt: A galeria de componentes do tuitela na página Form, com campo de nome, área de notas, switch, select e checkbox, no tema tokyo-night.
gallery:
  - image: assets/monitor.png
    alt: O exemplo monitor, com medidores de CPU, núcleos, memória, rede, discos e sistema, e uma tabela de processos filtrada com dados simulados.
  - image: assets/editor.png
    alt: O exemplo do editor modal aberto no counter.py com realce de sintaxe e uma substituição :%s digitada no modo de comando.
  - image: assets/pipeline.png
    alt: O exemplo pipeline, um editor de nós com caixas Number, Add, Negate, Multiply e Result ligadas num fluxo de dados.
  - image: assets/stress.png
    alt: O exemplo stress rodando uma tabela de 100.000 linhas, um log a 5.000 linhas por segundo, gráficos e um painel de Markdown, com o medidor de frames no topo.
---

O tuitela é uma biblioteca Python para interfaces de terminal. O objetivo é escrever um app de terminal com um
modelo, um `update` e uma `view`, só com a biblioteca padrão.

## O que entrega

- Layout, formulários, listas, tabelas e árvores, Markdown, gráficos, canvas, imagens e diagramas
- Editor modal no estilo do Vim e editor de nós
- Diálogos, jobs em segundo plano com progresso e cancelamento, mouse e 13 temas
- Um `Tester` que roda o app sem terminal e uma galeria com 63 páginas: `uvx tuitela`

## Arquitetura

O estado é um dataclass congelado. Uma tecla, um clique, um timer ou um job que terminou vira uma mensagem, o `update`
devolve o próximo modelo e a `view` desenha o modelo como uma árvore de widgets.

## Desafios

Só as células do terminal que mudaram são escritas, e listas e tabelas desenham só as linhas visíveis. Um widget como
o `Input(m.draft)` recebe o estado direto do modelo: o App descobre onde esse estado está e grava o valor de volta,
sem código de binding.

A interface de terminal do [icmpx](/projects/icmpx) é feita com o tuitela.
