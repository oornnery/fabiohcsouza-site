---
title: Site da Lohana Paz
summary: Portfólio da Lohana Paz, que trabalha com publicidade e audiovisual em São Paulo.
cover_alt: O topo do lohanapaz.com no desktop, uma seção escura com a chamada em fonte serifada, dois botões e três frames inclinados de vídeos dela.
gallery:
  - image: assets/mobile.png
    alt: A mesma chamada no celular, com o botão de menu no topo e o botão verde do WhatsApp flutuando no canto inferior direito.
  - image: assets/services.png
    alt: A seção de serviços no desktop, o título à esquerda e três serviços numerados à direita, estratégia social, direção visual e foto e audiovisual, acima de um card sobre cobertura de eventos.
---

O site da Lohana Paz, que trabalha com publicidade, comunicação e audiovisual em São Paulo. O objetivo é apresentar
o trabalho dela e levar a pessoa a uma conversa no WhatsApp. Eu fiz o site e mantenho o código e os deploys.

## O que entrega

- Uma página com apresentação, serviços, trabalhos, processo e contato
- Cada trabalho abre um modal com galeria e vídeo
- Os vídeos mais recentes dela no Vimeo entram a cada deploy

## Arquitetura

O Astro gera HTML estático, servido por um Worker da Cloudflare. Cada seção é um componente com o próprio CSS, e os
textos são content collections validadas com zod. Não tem Tailwind nem framework de front-end.

## Desafios

Medir os cliques sem cookie: uma rota registra o tipo do clique, o país e se veio do celular, sem IP nem
identificador. A tag do Google Ads só carrega depois que a pessoa aceita os cookies.
