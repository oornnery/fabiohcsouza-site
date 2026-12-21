---
title: tuitela
summary: Biblioteca de interfaces de terminal em Python puro, em que o app é um modelo imutável, uma função de update e uma view que os widgets ligam sozinhos.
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

No tuitela, o estado do app é um único dataclass congelado. Uma tecla, um clique, um timer ou um job que terminou vira
uma mensagem, o `update` transforma essa mensagem no próximo modelo e a `view` desenha o modelo como uma árvore de
widgets. Só as células do terminal que mudaram são escritas. Roda em Python 3.10+ só com a biblioteca padrão.

```python counter.py
from tuitela import App, Button, Center, Col, Footer, Model, Panel, Row, markup


class Counter(Model):
    count: int = 0


def inc(m: Counter) -> Counter:
    """add"""
    return m.set(count=m.count + 1)


def dec(m: Counter) -> Counter:
    """subtract"""
    return m.set(count=m.count - 1)


def view(m: Counter):
    color = "$success" if m.count >= 0 else "$error"
    with Center(grow=1), Panel(title="Counter", padding=(1, 3)), Col(gap=1):
        yield markup(f"value: [bold {color}]{m.count}[/]")
        with Row(gap=2):
            yield Button("−", on_click=dec)
            yield Button("+", on_click=inc, variant="primary")
    yield Footer()


if __name__ == "__main__":
    final = App(Counter(), {"+": inc, "-": dec}, view).run()
    print(f"ended at {final.count}")
```

![O exemplo counter: um painel com o valor e os botões − e +, mudando conforme são apertados](assets/counter.gif)

## Widgets que se ligam sozinhos

O `Input(m.draft)` recebe o estado direto do modelo. O App descobre onde esse estado está, manda as teclas para ele e
grava o valor novo de volta, então não existe código de binding. Callbacks são funções com nome, e uma ação sobre um
item da lista passa `value=` em vez de uma lambda. Os diálogos (confirmar, escolher, pedir texto, buscar, seletores de
arquivo, data e cor) são efeitos que chamam uma função com a resposta. Jobs em segundo plano informam o progresso e
podem ser cancelados.

![O exemplo todo: uma lista de tarefas com um campo para tarefa nova e os atalhos no rodapé](assets/todo.gif)

## O que tem

O catálogo tem containers de layout, campos de formulário, um editor modal no estilo do Vim, listas, tabelas e
árvores que desenham só as linhas visíveis, Markdown, gráficos, medidores, canvas, imagens, QR codes, diagramas e um
editor de nós. São 13 temas, mouse com arrastar e seleção, bracketed paste, o protocolo de teclado do kitty e apps
inline, que não ocupam a tela toda. O `uvx tuitela` abre uma galeria com 63 páginas, uma para cada parte do catálogo.

O `Tester` roda o app inteiro sem terminal, e é assim que funcionam a suíte de testes e os snapshots:

```python
t = Tester(App(Signup(), signup_view), (60, 12))
t.click("name").type("Ada").press("enter")
assert t.model.saved == ("Ada",) and "saved" in t.toasts
```

Os GIFs e as imagens desta página saem das gravações que o próprio projeto faz dos exemplos.

## Situação

Versão 0.3.2, marcada como pre-alpha: até a 1.0 a API pode mudar em qualquer versão minor. Scroll regions, o teclado
e as imagens do kitty, eventos de foco e o clipboard por OSC 52 foram testados no tmux e num emulador VT, ainda não no
kitty, WezTerm, iTerm2 ou GNOME Terminal. Existe um driver para o console do Windows, mas ele ainda precisa de testes
em terminais Windows de verdade, e o widget de terminal embutido só roda em Linux e macOS. Licença MIT.
