---
title: Site da Lohana Paz
summary: Portfólio de uma página para a Lohana Paz, publicitária e audiovisual em São Paulo, feito para começar uma conversa no WhatsApp. Astro estático na Cloudflare.
cover_alt: O topo do lohanapaz.com no desktop, uma seção escura com a chamada em fonte serifada, dois botões e três frames inclinados de vídeos dela.
gallery:
  - image: assets/mobile.png
    alt: A mesma chamada no celular, com o botão de menu no topo e o botão verde do WhatsApp flutuando no canto inferior direito.
  - image: assets/services.png
    alt: A seção de serviços no desktop, o título à esquerda e três serviços numerados à direita, estratégia social, direção visual e foto e audiovisual, acima de um card sobre cobertura de eventos.
---

A Lohana Paz trabalha com publicidade, comunicação e audiovisual em São Paulo. O site dela é uma página só, em
português, que apresenta quem ela é, o que oferece, os trabalhos e como funciona um projeto, e todo caminho ali
termina numa conversa no WhatsApp. Eu fiz o site e cuido dele: o código, a conta da Cloudflare e os deploys. O
conteúdo, os vídeos e a conta de anúncios são dela.

## A página

O visual é editorial: seções escuras se alternam com seções em tom de papel, títulos em Bodoni Moda com um trecho em
itálico na abertura, texto em Montserrat, cores puxando para o violeta. Na ordem: a abertura com frames dos projetos
dela, uma faixa de especialidades, uma faixa de manifesto, sobre, serviços com uma oferta, os trabalhos, o processo em
etapas e o contato. A seção de trabalhos é uma fileira de projetos; cada um abre um modal com a galeria e o vídeo
incorporado, e logo abaixo vem a lista de marcas com que ela já trabalhou.

No celular a tipografia se ajusta com `clamp()`, o menu vira um botão e um botão do WhatsApp flutua sobre a página.
Com a redução de movimento ligada no sistema, as animações ficam desligadas.

## Como é feito

O Astro gera todas as páginas em HTML estático. Cada seção é um componente com o próprio CSS, organizado em cascade
layers, e um script pequeno em TypeScript só onde algo se mexe: o menu, a fileira de projetos, o modal e a revelação
na rolagem. Os textos e os projetos são content collections em JSON validadas com zod, então um campo ou uma imagem
faltando quebra o build. Não tem Tailwind nem framework de front-end. Os design tokens ficam no CSS e são espelhados
num arquivo JSON; um teste falha se os dois divergirem.

No build o site também lê os uploads públicos mais recentes dela no Vimeo e os junta aos trabalhos, pulando os vídeos
que não permitem incorporação. A lista se atualiza a cada deploy.

## Cloudflare

Os arquivos são servidos como static assets de um Worker da Cloudflare. O único código de servidor é uma rota que
registra cliques (WhatsApp, Instagram, projeto aberto, seção alcançada) no Analytics Engine, com checagem de origem e
limite de requisições. Ela guarda o tipo do clique, o país e se a visita veio do celular, sem cookie, IP nem
identificador de usuário. As visitas são contadas pelo Cloudflare Web Analytics, que não usa cookies. Cada push roda
checagem de tipos, testes e o build no GitHub Actions, e a Cloudflare publica o Worker.

## Consentimento, velocidade e busca

A tag do Google Ads só carrega depois que a pessoa aceita os cookies no banner do próprio site, com o Consent Mode
começando em negado. A escolha pode ser mudada pelo rodapé, e uma página de privacidade explica o que é coletado.

As imagens passam pelo pipeline de imagens do Astro: WebP em várias larguras com `srcset`, carregamento tardio abaixo
da dobra. As fontes variáveis ficam hospedadas no próprio site, com preload e fallbacks de métricas ajustadas, e os
arquivos com hash ficam em cache por um ano. Para os buscadores há URL canônica, imagem de Open Graph, JSON-LD de
Person, sitemap, robots.txt e um `llms.txt` gerado a partir do conteúdo.
