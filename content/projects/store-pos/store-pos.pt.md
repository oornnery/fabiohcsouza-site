---
title: Store POS
summary: "Ponto de venda desktop para loja pequena, em Python e Flet: caixa com PIX e parcelamento, sessões de caixa, estoque e painel de vendas."
---

Um ponto de venda para loja pequena, escrito em Python com Flet, que desenha a interface com Flutter. Roda num
computador só, guarda os dados num arquivo SQLite local e vira um executável de Windows com `flet pack`. A interface é
em português e inglês.

## O que funciona

No caixa você busca produtos, monta o carrinho, deixa uma venda em espera para retomar depois e recebe em dinheiro,
débito, crédito parcelado ou PIX. O caixa abre e fecha sessões e registra sangrias. O painel mostra a evolução das
vendas num gráfico e separa as vendas por forma de pagamento.

O estoque tem produtos e categorias, com importação e exportação por CSV a partir de um modelo. Há telas de clientes e
de histórico de vendas, e configurações de tema, idioma, usuários e dados da empresa. Os usuários são Admin ou Caixa,
e as senhas usam bcrypt.

## Como é feito

Cada tela é uma view; as regras de venda, caixa, estoque e login ficam em serviços; as tabelas são modelos do SQLModel
sobre SQLite.

## Limites

Não imprime recibo nem emite nota fiscal (NF-e). As vendas em espera ficam num arquivo JSON, fora do banco. Não há
testes nem CI, e o histórico é um commit só. Impressora, leitor de código de barras, relatórios e sincronização na
nuvem estão no roadmap, não no código.
