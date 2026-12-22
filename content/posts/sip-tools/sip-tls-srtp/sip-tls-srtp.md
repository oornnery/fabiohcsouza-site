---
title: SIP over TLS and SRTP
summary: What I check in the certificate and the SDP when an encrypted call does not register, does not connect or sounds like noise.
cover: assets/cover.png
cover_alt: "Signaling protected by TLS and media protected separately by SRTP."
created: 2026-12-22
status: published
category: voice
tags: [SIP, TLS, SRTP, SDP]
part: 15
labs: [sdp-inspector]
---

TLS encrypts the signaling and SRTP encrypts the audio. They are two separate settings, and the call fails when the two sides disagree on either.

## TLS

The default port is 5061 and the URI carries `transport=tls`. A `sips:` URI requires TLS on every hop.

```bash
openssl s_client -connect pbx.lab.example:5061 -servername pbx.lab.example \
  -verify_hostname pbx.lab.example -showcerts </dev/null
```

I read the last line of the output:

| Verify return code | What it is |
| --- | --- |
| `0 (ok)` | The certificate is valid for this machine |
| `10 (certificate has expired)` | Expired |
| `21 (unable to verify the first certificate)` | The client could not build a trusted chain. I check the intermediates and the local trust store |
| `18` or `19 (self-signed…)` | Self-signed, or the CA is not installed on the client |
| `62 (hostname mismatch)` | The name in the certificate is not the one the client uses |

Two cases I check in the handshake and server logs: an old device that only speaks TLS 1.0 or 1.1 against a server that turned those off, and a server that requires a client certificate (mTLS). In both the handshake fails and the phone only says it did not register.

## SRTP

The SDP says how the audio is encrypted. There are two ways:

```text
m=audio 40000 RTP/SAVP 0 8 101
a=crypto:1 AES_CM_128_HMAC_SHA1_80 inline:<redacted>
```

This is SDES. The key travels in the SDP itself, so it only makes sense with TLS on the signaling.

```text
m=audio 40000 UDP/TLS/RTP/SAVP 0 8 101
a=fingerprint:sha-256 4A:AD:B9:B1:3F:82:18:3B:54:02:12:DF:3E:5D:49:6B:19:E5:7C:AB:3F:82:18:3B:54:02:12:DF:3E:5D:49:6B
a=setup:actpass
```

This is DTLS-SRTP, which WebRTC uses. The key is negotiated on the media path and does not appear in the capture.

The [SDP Inspector](./sdp-inspector) reads both.

## What breaks

- 488 Not Acceptable Here: one side offered `RTP/SAVP` and the other only accepts `RTP/AVP`, or the `a=crypto` suites do not match.
- Noise instead of voice: the two sides encrypt with different keys, or only one of them encrypts. I compare the `a=crypto` of the offer and the answer on each leg.
- An unencrypted call that should be encrypted: SRTP is optional and the other side answered `RTP/AVP`. In Asterisk PJSIP, `media_encryption=sdes` requires it and `media_encryption_optimistic=yes` accepts both.

## References

- [RFC 3261](https://www.rfc-editor.org/rfc/rfc3261) §26 and [RFC 5630](https://www.rfc-editor.org/rfc/rfc5630), `sips`
- [RFC 3711](https://www.rfc-editor.org/rfc/rfc3711), SRTP
- [RFC 4568](https://www.rfc-editor.org/rfc/rfc4568), SDES
- [RFC 5763](https://www.rfc-editor.org/rfc/rfc5763) and [RFC 5764](https://www.rfc-editor.org/rfc/rfc5764), DTLS-SRTP
