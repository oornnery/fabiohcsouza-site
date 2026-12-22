---
title: E.164 number normalizer
summary: Turns a number as dialed in Brazil into E.164.
cover: assets/cover.png
cover_alt: "A Brazilian mobile number written in national format and E.164."
created: 2026-12-22
status: published
category: voice
tags: [VoIP, E164]
part: 16
tool: e164-normalizer
---

## What it does

You paste a number as it is dialed in Brazil and get the E.164 form, the national form and whether it looks like a mobile or a landline. It runs in the browser.

## What it checks

- `0` and a two-digit carrier code, a leading `0` and the international prefix `00`
- Mobile: 9 digits starting with 9; landline: 8 digits starting with 2 to 5
- A missing area code and a number that is too short or too long (E.164 has at most 15 digits)
- 0300, 0800, 4004 and the like, which stay in the national form
- A number of another country, with `+` or `00`: only cleaned and length-checked

One example, with area code 11:

```
0 15 11 91234-5678  →  +5511912345678  (11) 91234-5678  mobile
```

## How I use it

When a trunk or a SIP header wants E.164 and the list I have mixes formats, I check the odd numbers here before writing the rule on the PBX.

## References

- [ITU-T E.164, the international numbering plan](https://www.itu.int/rec/T-REC-E.164)
- [RFC 3966](https://www.rfc-editor.org/rfc/rfc3966), the `tel` URI
- [Anatel, numbering](https://www.gov.br/anatel/pt-br/regulado/numeracao)
