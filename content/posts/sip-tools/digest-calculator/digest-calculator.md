---
title: SIP digest calculator
summary: Computes HA1, HA2 and the response of SIP digest authentication.
cover: assets/cover.png
cover_alt: "A SIP registration challenge and a subsequent request with Authorization."
created: 2026-12-22
status: published
category: voice
tags: [SIP, authentication]
part: 13
tool: digest-calculator
---

## What it does

You enter the username, realm, password, method, digest URI and nonce, and get HA1, HA2 and the response. You can paste a `WWW-Authenticate`, `Proxy-Authenticate` or `Authorization` header to fill the fields. With an `Authorization` header, the tool says whether its response matches. It does MD5, MD5-sess and SHA-256, with `qop=auth` or without `qop`. It runs in the browser.

## Formulas

The example of RFC 2617, section 3.5:

```
HA1      = MD5(username:realm:password)        = MD5(Mufasa:testrealm@host.com:Circle Of Life)
HA2      = MD5(method:digest-uri)              = MD5(GET:/dir/index.html)
response = MD5(HA1:nonce:nc:cnonce:qop:HA2)
         = 6629fae49393a05397450978507c4ef1
```

Without `qop`, the response is `MD5(HA1:nonce:HA2)`. With MD5-sess, HA1 becomes `MD5(HA1:nonce:cnonce)`. With SHA-256, every `MD5` becomes `SHA-256`.

## How I use it

When a REGISTER or an INVITE keeps coming back with 401 or 407, I paste the `Authorization` header from the capture and type the password. If the response does not match, the password, the username or the realm is wrong. The method is not in the header, so I set it from the request line.

## References

- [RFC 3261](https://www.rfc-editor.org/rfc/rfc3261#section-22) §22, digest authentication in SIP
- [RFC 2617](https://www.rfc-editor.org/rfc/rfc2617), HTTP digest
- [RFC 7616](https://www.rfc-editor.org/rfc/rfc7616), digest with SHA-256
- [RFC 8760](https://www.rfc-editor.org/rfc/rfc8760), new digest algorithms in SIP
