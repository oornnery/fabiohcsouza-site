---
title: Store POS
summary: Ponto de venda desktop para loja pequena, em Python e Flet.
---

O Store POS é um ponto de venda para loja pequena, escrito em Python com Flet. O objetivo é rodar num computador só,
sem servidor.

## O que entrega

- Caixa com busca de produtos, carrinho, venda em espera e pagamento em dinheiro, débito, crédito ou PIX
- Abertura e fechamento de caixa, com sangrias
- Estoque com importação e exportação por CSV
- Clientes, histórico de vendas e painel com gráficos
- Usuários Admin e Caixa, em português e inglês

## Arquitetura

Cada tela é uma view, as regras de venda, caixa, estoque e login ficam em serviços e os dados em SQLite, com
SQLModel. Vira um executável de Windows com `flet pack`.
