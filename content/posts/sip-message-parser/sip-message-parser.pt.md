---
title: SIP Message Parser
summary: "Lê uma requisição ou resposta SIP crua, expande os headers compactos, explica Via, From, To, CSeq, Contact, Route e os headers de autenticação, e confere Content-Length e os headers obrigatórios."
---

## O que ele lê

Cole uma mensagem SIP como sai do sngrep, do Wireshark, de um pcap exportado ou de um log: request line ou status line, os headers, uma linha vazia e o corpo. A ferramenta lista cada header na ordem em que chegou, com as formas compactas expandidas (`v` é Via, `f` From, `t` To, `i` Call-ID, `m` Contact, `l` Content-Length, `c` Content-Type, `k` Supported, `s` Subject, `e` Content-Encoding, mais as criadas por RFCs posteriores, como `o` Event e `r` Refer-To). Linhas dobradas são juntadas, e os headers que carregam listas (Via, Contact, Route, Record-Route, Allow, Supported…) são separados em um valor por linha.

Depois da lista vêm as partes que eu olho primeiro quando leio um trace: cada hop de Via, From e To com as tags, CSeq, Call-ID, Max-Forwards, Contact, o route set, o corpo e o tamanho dele.

Os headers de autenticação aparecem completos, inclusive o `response` do digest, porque foi você quem colou. Nada sai da página: não há requisição, nem armazenamento, nem estado na URL.

## O que cada verificação significa

- Headers obrigatórios. Uma requisição precisa de To, From, CSeq, Call-ID, Max-Forwards e Via (RFC 3261 §8.1.1). A resposta precisa dos mesmos, menos Max-Forwards (§8.2.6). Mensagem sem um deles é rejeitada pela maioria das pilhas, às vezes com 400, às vezes em silêncio.
- Método do CSeq. Na requisição, o método do CSeq tem que ser o da request line. Divergência costuma vir de um B2BUA ou script que reescreveu um e esqueceu o outro.
- Via e branch. Todo Via precisa de `branch`, e um branch gerado por elemento RFC 3261 começa com o magic cookie `z9hG4bK`. Sem o cookie, a transação é casada pelas regras antigas da RFC 2543, que muito servidor não implementa mais. `rport` sem valor pede resposta para a porta de origem. Com valor, o servidor preencheu. Quando `received` é diferente do host do sent-by, alguém está atrás de NAT ou um endereço foi reescrito no caminho. É onde começa boa parte dos registros com áudio ou sinalização num sentido só.
- Tag do From. A requisição precisa de tag no From. A tag no To diz se a requisição está dentro de um diálogo: com tag é re-INVITE, BYE ou UPDATE, sem tag ela abre um diálogo ou é avulsa (OPTIONS, REGISTER).
- Tag do To nas respostas. Toda resposta, menos 100 Trying, deve ter tag no To, e a 2xx tem que ter (§8.2.6.2). Um 200 OK sem ela quebra o diálogo: o ACK e o BYE não têm com o que casar.
- Contact. O INVITE e o 2xx que responde a ele precisam de Contact. É o alvo remoto do diálogo, o endereço para onde vai a próxima requisição dentro dele. Contact com endereço privado numa chamada que atravessa NAT é motivo comum de BYE ou re-INVITE que nunca chega.
- Route e Record-Route. Entrada com `lr` é loose router. Sem ele o hop é strict router (RFC 2543) e reescreve a Request-URI, o que um proxy moderno não espera.
- Content-Length. A ferramenta conta os bytes reais do corpo e compara com o header. O navegador converte as quebras de linha em LF ao colar, então cada uma conta como CRLF, como é na rede. Se os números diferem por exatamente uma quebra de linha final, a colagem provavelmente perdeu essa quebra. Em TCP e TLS o Content-Length é obrigatório, porque é a única forma de o receptor saber onde a mensagem termina. Em UDP, SCTP e WebSocket o transporte preserva os limites da mensagem (RFC 7118 §5), então ele pode faltar e o corpo é o resto da mensagem.
- Content-Type. Mensagem com corpo precisa de um (§20.15). Quando é `application/sdp`, a ferramenta aponta para o SDP Inspector, onde você cola o corpo.
- Max-Forwards 0. O proxy responde 483 Too Many Hops. Costuma indicar loop.
- Autenticação. Desafio digest sem `algorithm` significa MD5. 401 precisa de WWW-Authenticate e 407 precisa de Proxy-Authenticate.

## Limites

Ela lê uma mensagem por vez e não acompanha a chamada: não sabe se o CSeq é o próximo número certo, se um branch foi reutilizado nem se o Call-ID da resposta bate com uma requisição anterior. Não calcula nem confere o response do digest e não separa corpos multipart, só mostra como texto. A gramática de cada valor de header é lida de forma frouxa: um valor estranho aparece como está e só é apontado quando eu conheço a regra.

## Referências

- [RFC 3261](https://www.rfc-editor.org/rfc/rfc3261) §7 (mensagens), §8.1.1 e §8.2.6 (headers obrigatórios), §18.3 (framing), §20 (headers)
- [RFC 3263](https://www.rfc-editor.org/rfc/rfc3263), localização de servidores SIP
- [RFC 3581](https://www.rfc-editor.org/rfc/rfc3581), `rport`
- [RFC 7118](https://www.rfc-editor.org/rfc/rfc7118) §5, SIP sobre WebSocket
- [RFC 3265](https://www.rfc-editor.org/rfc/rfc3265) e [RFC 3515](https://www.rfc-editor.org/rfc/rfc3515), as formas compactas de Event e Refer-To
