---
title: SIP sobre TLS e SRTP
summary: O que confiro no certificado e no SDP quando a chamada cifrada não registra, não completa ou sai com ruído.
cover_alt: "Sinalização protegida por TLS e mídia protegida separadamente por SRTP."
---

TLS cifra a sinalização e SRTP cifra o áudio. São duas configurações separadas, e a chamada falha quando os dois lados discordam em uma delas.

## TLS

A porta padrão é a 5061 e a URI leva `transport=tls`. Uma URI `sips:` exige TLS em todos os hops.

```bash
openssl s_client -connect pbx.lab.example:5061 -servername pbx.lab.example \
  -verify_hostname pbx.lab.example -showcerts </dev/null
```

Leio a última linha da saída:

| Verify return code | O que é |
| --- | --- |
| `0 (ok)` | Certificado válido para esta máquina |
| `10 (certificate has expired)` | Venceu |
| `21 (unable to verify the first certificate)` | O cliente não conseguiu montar uma cadeia confiável. Confiro os intermediários e as CAs locais |
| `18` ou `19 (self-signed…)` | Autoassinado, ou a CA não está instalada no cliente |
| `62 (hostname mismatch)` | O nome do certificado não é o que o cliente usa |

Dois casos que confiro no handshake e no log do servidor: aparelho antigo que só fala TLS 1.0 ou 1.1 contra um servidor que já desligou essas versões, e servidor que exige certificado do cliente (mTLS). Nos dois o handshake falha e o telefone só diz que não registrou.

## SRTP

O SDP diz como o áudio é cifrado. Há dois jeitos:

```text
m=audio 40000 RTP/SAVP 0 8 101
a=crypto:1 AES_CM_128_HMAC_SHA1_80 inline:<redacted>
```

Esse é o SDES. A chave vai no próprio SDP, por isso só faz sentido com TLS na sinalização.

```text
m=audio 40000 UDP/TLS/RTP/SAVP 0 8 101
a=fingerprint:sha-256 4A:AD:B9:B1:3F:82:18:3B:54:02:12:DF:3E:5D:49:6B:19:E5:7C:AB:3F:82:18:3B:54:02:12:DF:3E:5D:49:6B
a=setup:actpass
```

Esse é o DTLS-SRTP, que o WebRTC usa. A chave é negociada no caminho da mídia e não aparece na captura.

O [SDP Inspector](./sdp-inspector) lê as duas formas.

## O que quebra

- 488 Not Acceptable Here: um lado ofereceu `RTP/SAVP` e o outro só aceita `RTP/AVP`, ou as suites do `a=crypto` não coincidem.
- Ruído no lugar da voz: os dois lados cifram com chaves diferentes, ou só um deles cifra. Comparo o `a=crypto` da oferta e da resposta em cada leg.
- Chamada sem cifra quando deveria ter: o SRTP está como opcional e o outro lado respondeu `RTP/AVP`. No PJSIP do Asterisk, `media_encryption=sdes` exige e `media_encryption_optimistic=yes` aceita os dois.

## Referências

- [RFC 3261](https://www.rfc-editor.org/rfc/rfc3261) §26 e [RFC 5630](https://www.rfc-editor.org/rfc/rfc5630), `sips`
- [RFC 3711](https://www.rfc-editor.org/rfc/rfc3711), SRTP
- [RFC 4568](https://www.rfc-editor.org/rfc/rfc4568), SDES
- [RFC 5763](https://www.rfc-editor.org/rfc/rfc5763) e [RFC 5764](https://www.rfc-editor.org/rfc/rfc5764), DTLS-SRTP
