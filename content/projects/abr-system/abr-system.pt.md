---
title: Sistema ABR
summary: Aplicação web interna que mantém sincronizados os BAs de interconexão de uma operadora na ABR Telecom, acompanha cada prazo e liga os BAs ao Jira e ao Slack.
cover_alt: O painel dos últimos 30 dias, com a contagem de BAs por papel e por SLA, um gráfico de linha dos BAs abertos por dia e os BAs mais recentes. Todos os dados são fictícios.
gallery:
  - image: assets/tickets.png
    alt: A lista dos BAs abertos contra a operadora, cada um com o status, se está dentro ou fora do SLA, o tipo, a outra operadora e o chamado do Jira vinculado.
  - image: assets/ticket-detail.png
    alt: A página de um BA fechado, com os dados, a situação do SLA e o histórico de status de aberto a resolvido e fechado.
  - image: assets/automation-editor.png
    alt: O editor visual de automações com uma regra de três nós, um gatilho quando o BA sai do SLA, um filtro para BAs com chamado no Jira e uma ação que comenta nesse chamado.
---

As operadoras brasileiras registram falhas e alterações na interconexão entre as redes delas por um sistema de
chamados da [ABR Telecom](https://www.abrtelecom.com.br/servicos/outras-solucoes/ba%27s-de-interconexao). Cada chamado
é um BA (boletim de alteração), e cada um tem prazo. Uma equipe de operação trabalha duas filas ali: os BAs que ela
abriu contra outras operadoras e os que outras operadoras abriram contra ela.

Criei esta aplicação para que uma equipe trate as duas filas num lugar só, com todos os prazos à vista e o
acompanhamento nas ferramentas que ela já usa. É uma ferramenta interna de uma equipe, não um produto.

## O que faz

Ela lê os BAs pelo web service SOAP oficial da ABR, guarda uma cópia local e registra cada mudança como um evento. Os
operadores abrem, alteram, reabrem e encerram BAs por ela, um de cada vez ou em lote, e podem importar BAs já
encerrados. Modelos preenchem o texto de um BA novo, e cada usuário pode ter os seus.

Um BA pode abrir um chamado no Jira e ficar ligado a ele: os comentários vão e voltam, e quando o BA é reaberto o
chamado volta no fluxo. Os avisos saem por e-mail e no Slack. O SLA de cada BA é acompanhado e, com o escalonamento
ligado, e-mails saem a cada nível conforme o prazo se aproxima.

## Automações

As regras são desenhadas num editor visual, como um grafo: um gatilho, condições com ramos se/senão e ações como
comentar no chamado do Jira ou postar no Slack. Uma regra dispara por evento de um BA, por agendamento ou por evento
do sistema. Ela roda uma vez por evento, uma ação que falha é repetida um número limitado de vezes, e cada execução
fica num histórico com o resultado. Regras e modelos de mensagem exportam para YAML e voltam por importação, o que
facilita revisar e copiar.

## Painel e administração

O painel mostra gráficos dos BAs e do SLA em 7, 30 ou 90 dias, e um modo de exibição em tela põe tudo numa TV da sala
de operação. As listas filtram, ordenam, copiam como tabela e exportam para CSV ou Excel.

Os administradores cuidam dos usuários e definem, recurso por recurso, quem usa o quê. As ações vão para um log de
auditoria que pode ser exportado, e os logs da aplicação escondem as credenciais.

## Como é feito

O backend é em Python, com FastAPI, SQLModel e Alembic. As páginas são renderizadas no servidor; Preact com
TypeScript só entra onde a página precisa: os gráficos em ECharts, os diálogos, os controles de tabela e o editor de
automações, feito com React Flow. Quase toda a interface é HTML puro, então há menos JavaScript para carregar e para
testar.

No desenvolvimento ela roda offline contra versões simuladas da ABR, do Jira e do Slack, e dá para testar uma mudança
sem encostar em BA de verdade.

## Limites

Foi feita para uma equipe só; não é multi-tenant. Sem credenciais da ABR ela não serve para nada, e algumas regras da
própria ABR limitam o que o web service permite.
