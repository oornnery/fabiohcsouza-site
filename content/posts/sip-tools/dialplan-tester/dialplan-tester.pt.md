---
title: Testador de padrões de dialplan
summary: Testa um número discado contra padrões do Asterisk e expressões regulares.
cover_alt: "O ramal 2001 corresponde ao padrão _2XXX do Asterisk."
---

## O que faz

Você informa um número e um padrão por linha. A ferramenta diz quais padrões casam e marca o mais específico. Roda no navegador.

## O que confere

- Uma linha que começa com `_` é um padrão do Asterisk: `X` é de 0 a 9, `Z` de 1 a 9, `N` de 2 a 9, `[1-5]` é um conjunto, `.` é um ou mais caracteres, `!` é zero ou mais
- Uma linha só com dígitos, `*`, `#` ou um `+` no começo é um ramal ou extension, comparado inteiro
- Qualquer outra linha é uma expressão regular (sintaxe do JavaScript), que casa em qualquer posição se você não usar `^` e `$`
- O mais específico: primeiro a extension, depois o prefixo literal mais longo, depois o conjunto menor
- Números de até 64 caracteres e até 200 linhas

## Como eu uso

Antes de mexer em um dialplan, eu colo os padrões de um contexto e testo os números que me interessam. Assim eu vejo quando um padrão curto também pega um número que era de outra rota.

## Referências

- [Documentação do Asterisk, pattern matching](https://docs.asterisk.org/Configuration/Dialplan/Pattern-Matching/)
- [MDN, expressões regulares](https://developer.mozilla.org/pt-BR/docs/Web/JavaScript/Guide/Regular_expressions)
