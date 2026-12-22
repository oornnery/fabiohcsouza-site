---
title: Sistema ABR
summary: Aplicação interna que sincroniza os BAs de interconexão de uma operadora com a ABR Telecom, o Jira e o Slack.
cover_alt: O painel dos últimos 30 dias, com a contagem de BAs por papel e por SLA, um gráfico de linha dos BAs abertos por dia e os BAs mais recentes. Todos os dados são fictícios.
gallery:
  - image: assets/tickets.png
    alt: A lista dos BAs abertos contra a operadora, cada um com o status, se está dentro ou fora do SLA, o tipo, a outra operadora e o chamado do Jira vinculado.
  - image: assets/ticket-detail.png
    alt: A página de um BA fechado, com os dados, a situação do SLA e o histórico de status de aberto a resolvido e fechado.
  - image: assets/automation-editor.png
    alt: O editor visual de automações com uma regra de três nós, um gatilho quando o BA sai do SLA, um filtro para BAs com chamado no Jira e uma ação que comenta nesse chamado.
---

O ABR System é uma aplicação interna para os BAs (boletins de alteração) de interconexão da
[ABR Telecom](https://www.abrtelecom.com.br/servicos/outras-solucoes/ba%27s-de-interconexao). O objetivo é uma equipe
de operação tratar num lugar só os BAs que abriu e os que recebeu, com os prazos à vista.

## O que entrega

- Abrir, alterar, reabrir e encerrar BAs, um de cada vez ou em lote
- Integração com Jira, e-mail e Slack
- Acompanhamento de SLA com escalonamento
- Automações desenhadas num editor visual, com gatilho, condições e ações
- Painel com gráficos, permissões por recurso e log de auditoria

## Arquitetura

O backend é em Python, com FastAPI, SQLModel e Alembic. Ele lê os BAs pelo web service SOAP da ABR, guarda uma cópia
local e registra cada mudança como evento. As páginas são renderizadas no servidor; Preact com TypeScript entra só
nos gráficos, nos diálogos e no editor de automações.

## Desafios

Testar sem encostar em BA de verdade: no desenvolvimento a aplicação roda offline contra versões simuladas da ABR, do
Jira e do Slack. Uma regra de automação roda uma vez por evento, e uma ação que falha é repetida um número limitado de
vezes.
