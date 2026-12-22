---
title: SIP Message Parser
summary: Lê uma mensagem SIP crua e explica cada header.
cover_alt: "Um INVITE SIP com os headers Via, From, To, Call-ID, CSeq e Contact."
---

## O que ele lê

Você cola uma mensagem SIP e a ferramenta lista os headers na ordem em que chegaram. Pode vir do sngrep, do Wireshark, de um pcap exportado ou de um log: request line ou status line, os headers, uma linha vazia e o corpo.

Antes de listar, ela:

- expande as formas compactas: `v` é Via, `f` From, `t` To, `i` Call-ID, `m` Contact, `l` Content-Length, `c` Content-Type, `k` Supported, `s` Subject, `e` Content-Encoding, mais as que vieram de RFCs posteriores, como `o` Event e `r` Refer-To
- junta as linhas dobradas
- separa os headers que carregam lista (Via, Contact, Route, Record-Route, Allow, Supported…) em um valor por linha

Embaixo da lista vem o que eu olho primeiro quando leio um trace: cada hop de Via, From e To com as tags, CSeq, Call-ID, Max-Forwards, Contact, o route set, o corpo e o tamanho dele.

Os headers de autenticação aparecem completos, inclusive o `response` do digest, porque foi você quem colou. Nada sai da página: sem requisição, sem armazenamento, sem estado na URL.

## O que cada verificação significa

- Headers obrigatórios. Requisição precisa de To, From, CSeq, Call-ID, Max-Forwards e Via (RFC 3261 §8.1.1). Resposta precisa dos mesmos, menos Max-Forwards (§8.2.6). Se falta um, a maioria das pilhas rejeita, às vezes com 400, às vezes em silêncio.
- Método do CSeq. Na requisição, o método do CSeq tem que ser o da request line. Quando não bate, costuma ser um B2BUA ou um script que reescreveu um e esqueceu o outro.
- Via e branch. Todo Via precisa de `branch`. Branch gerado por elemento RFC 3261 começa com o magic cookie `z9hG4bK`. Sem o cookie, a transação é casada pelas regras antigas da RFC 2543, que muito servidor nem implementa mais. `rport` sem valor pede a resposta na porta de origem. Com valor, foi o servidor que preencheu. Se o `received` é diferente do host do sent-by, tem alguém atrás de NAT ou algum endereço foi reescrito no caminho. É aí que começa boa parte dos registros com áudio ou sinalização num sentido só.
- Tag do From. Requisição precisa de tag no From. A tag no To diz se a requisição está dentro de um diálogo. Com tag é re-INVITE, BYE ou UPDATE. Sem tag ela abre um diálogo ou é avulsa (OPTIONS, REGISTER).
- Tag do To nas respostas. Toda resposta, menos 100 Trying, deve ter tag no To, e na 2xx ela é obrigatória (§8.2.6.2). Um 200 OK sem tag quebra o diálogo, porque o ACK e o BYE não têm com o que casar.
- Contact. O INVITE e o 2xx que responde a ele precisam de Contact. É o alvo remoto do diálogo, para onde vai a próxima requisição dentro dele. Contact com endereço privado numa chamada que atravessa NAT é motivo comum de BYE ou re-INVITE que nunca chega.
- Route e Record-Route. Entrada com `lr` é loose router. Sem ele o hop é strict router (RFC 2543) e reescreve a Request-URI, coisa que proxy moderno não espera.
- Content-Length. A ferramenta conta os bytes reais do corpo e compara com o header. Ao colar, o navegador troca as quebras de linha por LF, então eu conto cada uma como CRLF, como na rede. Se a diferença é exatamente uma quebra de linha no final, provavelmente ela se perdeu na colagem. Em TCP e TLS o Content-Length é obrigatório, porque é o único jeito de quem recebe saber onde a mensagem termina. Em UDP, SCTP e WebSocket o transporte preserva os limites da mensagem (RFC 7118 §5). Aí ele pode faltar, e o corpo é o resto da mensagem.
- Content-Type. Mensagem com corpo precisa de um (§20.15). Se for `application/sdp`, a ferramenta aponta para o SDP Inspector, onde você cola o corpo.
- Max-Forwards 0. O proxy responde 483 Too Many Hops. Normalmente é loop.
- Autenticação. Desafio digest sem `algorithm` quer dizer MD5. 401 precisa de WWW-Authenticate, e 407 de Proxy-Authenticate.

## Limites

Ela lê uma mensagem por vez e não acompanha a chamada. Então não sabe:

- se o CSeq é o próximo número certo
- se um branch foi reutilizado
- se o Call-ID da resposta bate com uma requisição anterior

Também não calcula nem confere o response do digest, e não separa corpos multipart, só mostra como texto. A gramática de cada valor de header é lida de forma frouxa. Valor estranho aparece como está e só é apontado quando eu conheço a regra.

## Referências

- [RFC 3261](https://www.rfc-editor.org/rfc/rfc3261) §7 (mensagens), §8.1.1 e §8.2.6 (headers obrigatórios), §18.3 (framing), §20 (headers)
- [RFC 3263](https://www.rfc-editor.org/rfc/rfc3263), localização de servidores SIP
- [RFC 3581](https://www.rfc-editor.org/rfc/rfc3581), `rport`
- [RFC 7118](https://www.rfc-editor.org/rfc/rfc7118) §5, SIP sobre WebSocket
- [RFC 3265](https://www.rfc-editor.org/rfc/rfc3265) e [RFC 3515](https://www.rfc-editor.org/rfc/rfc3515), as formas compactas de Event e Refer-To
