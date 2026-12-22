---
title: ponto
summary: Cliente de linha de comando não oficial do Secullum Ponto Web.
---

O ponto é um cliente de linha de comando para a Central do Funcionário da Secullum. O objetivo é ler o espelho de
ponto, enviar ajustes e lançar justificativas sem abrir o navegador.

## O que entrega

- `status` mostra o espelho de ponto de um período
- `adjust` monta o plano de ajustes e envia, com `--dry-run` para conferir antes
- `justify` lança a justificativa de uma data
- `requests` lista as solicitações já enviadas

## Arquitetura

Python com Typer nos comandos, Rich nas tabelas e httpx na API.

## Desafios

É um cliente não oficial: o contrato da API eu li no JavaScript público do portal, e ele pode quebrar quando a
Secullum mudar. Os testes rodam contra uma versão falsa da API.
