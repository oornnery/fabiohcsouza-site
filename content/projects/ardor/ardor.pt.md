---
title: Ardor
summary: Biblioteca Python para apps desktop com o visual do shadcn, em que o estado e a view são Python e uma janela pywebview só desenha.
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

Com o Ardor eu escrevo um app desktop como um `State` em Python e uma função `view`. A janela é do pywebview e nada
escuta em porta nenhuma; o mesmo app abre no navegador com `--web`. No PyPI o pacote se chama `pyardor`, o import é
`ardor`, e ele exige Python 3.14.

```python counter.py
from ardor import App, Button, Column, Row, State, Switch, Text, toast


class Counter(State):
    count: int = 0
    dark: bool = False

    def inc(self) -> None:
        self.count += 1  # inside a handler the state accepts assignment

    def reset(self) -> None:
        self.count = 0
        toast("Reset")  # effects are plain functions


def view(s: Counter):
    with Column(align="center", gap=4):
        yield Text(str(s.count), size="xl")
        with Row():
            yield Button("Reset", on_click=Counter.reset, variant="ghost")
            yield Button(icon="plus", on_click=Counter.inc, tooltip="Increase")
        yield Switch(Counter.dark, "Dark")  # bound to the field: reads and writes by itself


App(Counter(), view, title="Counter").run()  # --web opens in the browser
```

O `uvx --from "pyardor[qt]" ardor-demo` abre o showcase: cada componente com preview, variações, código e tabela de
propriedades, com busca no Ctrl+K e um painel que troca o tema ao vivo.

## Como funciona

Um `State` é um dataclass congelado. Cada evento recebe um rascunho, o handler altera esse rascunho e ele é
congelado de novo; um erro no handler descarta o rascunho, então o estado nunca fica escrito pela metade. Os eventos
rodam um por vez numa thread de trabalho, handlers `async def` rodam num loop próprio e o `background()` manda o
trabalho lento para um pool de threads.

Depois de cada evento a view inteira roda de novo e o Python compara a árvore nova com a anterior pela `key=`. Só os
patches vão para a janela, em JSON: no modo nativo pelo `js_api` e pelo `evaluate_js` do pywebview, no modo web por
Server-Sent Events e POST em 127.0.0.1 com um token por execução, só com a biblioteca padrão. O renderer é
JavaScript puro, sem framework. Tabelas grandes ficam fora da árvore: o JavaScript pede ao Python o pedaço de linhas
que está na tela.

As decisões por trás disso, registradas com as medições no `docs/design.md`:

- Refazer o diff da view inteira é mais simples que reatividade por campo, e mediu 0,6 ms para uns 300 nós e 7 ms
  para uns 3.000. O `lazy()` pula subárvores caras.
- Com o diff feito no Python, React ou signals na WebView repetiriam o mesmo trabalho.
- Select, Combobox, menus e a paleta de comandos são JavaScript meu, em cima do `<dialog>` e do `popover` nativos,
  uma dependência a menos que Zag.js e Floating UI.
- `Html(t"<p>{name}</p>")` escapa cada valor conforme o contexto (texto, atributo, URL, `on*=`). Essas t-strings
  (PEP 750) são o motivo de exigir Python 3.14.
- O tema é feito de variáveis CSS com os nomes do shadcn, geradas no Python. Contraste abaixo do AA vira aviso no
  log.

## O que tem

Layout, campos, overlays, uma DataTable com linhas virtuais, gráficos desenhados em SVG pelo Python, chat, um editor
de blocos e um de Markdown, whiteboard, editor de fluxo, Kanban, Gantt e calendários, além de Mermaid, Leaflet,
xterm.js e CodeMirror empacotados. Um app pode ter várias páginas com layout comum, várias janelas sobre o mesmo
estado, janela sem moldura com barra de título própria e menu nativo com atalhos. O `ardor.testing.Tester` dirige o
app sem janela. Qualquer app aceita `--dev`, com hot reload que mantém o estado, e `--screenshot` para salvar um PNG.
As imagens desta página saem do script de screenshots do repositório.

```python
from ardor.testing import Tester

t = Tester(App(Todo(), view))
t.type("entry", "Bread")  # by key= or by text
t.click("Add")
assert t.state.tasks[-1].title == "Bread"
```

## Limites

Versão 0.0.38, e versões minor ainda quebram a API. É desenvolvido no Linux com Qt WebEngine (`pyardor[qt]`), o que
deixa a instalação pesada: o README mede de 571 a 616 MB de memória num app com 500 servidores, e um build com
PyInstaller, testado só no Linux, chega a 639 MB. No Windows e no macOS a janela abre e os testes de clique passam no
CI, mas soltar arquivo, segunda janela e empacotamento não foram testados lá. Não tem ícone na bandeja, nem
notificação do sistema, nem modo mobile. O modo web atende um usuário por processo, sem login, então não serve para
publicar site. Ainda não foi feito teste com leitor de tela.

O [Sonare](/projects/sonare), meu softphone SIP, é construído sobre o Ardor.
