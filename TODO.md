# TODO

What may come later: pieces left out on purpose (with why and where they go back), the plan for observability and
what is still to do.

## Needs the owner

Content only the owner can supply or confirm; the redesign leaves these open.

Screenshots (1440×900, light theme, fictitious data only):

- Sonare: the main window with two registered accounts and a call, the SIP ladder of an ended call, its RTP report,
  the script editor.
- ABR System: screenshots with fictitious data (see docs/content.md, project gallery).
- store-pos: the sale screen with sample data. ponto: a terminal running `adjust --dry-run` on made-up data.
- dotfiles: the theme picker and the launcher with a neutral wallpaper.
- icmpx: a traceroute and an MTR against a lab path.
- lohanapaz: new desktop and mobile captures. yealink-manager: an optional cover.

To confirm:

- Education, certifications and jobs between 2018 and 2020 have no source and are left out of About.
- Whether "I built this application" is right on the ABR System page; whether the third-party faces and the channel
  label in the lohanapaz images are cleared; whether grade-livre's login and assistant are live.
- The release year of ardor and sipx; the test counts quoted for tuitela and Sonare; the Dashboard link of Sonare.
- Labs: the Ie/Bpl values for G.726, GSM-FR, iLBC and G.729 without VAD, the sentence about G.729 patents, the
  "how I use it" texts and the practical notes of the SIP table, and the Portuguese terms (post-dial delay, caller
  and callee, trunk).
- Services: the IP PBX line (Asterisk and Issabel), SIPp, and whether telephony plus AI jobs are accepted.

## To do

- Check each published Labs tool against its RFC or standard once more: `sip-uri-parser` (default WebSocket ports,
  `sips:` with `transport=udp`) and `sip-response-codes` (the 505 row of RFC 3398).
- Write the posts in [docs/editorial](docs/editorial/README.md).

## Webhook for new contacts

**What it was:** besides the e-mail, each contact was POSTed to a URL (n8n → WhatsApp, for example).

**Why it is out:** not used yet, and it was the only reason to keep an HTTP client and a signing secret around.

**Where it goes:** `app/utils/mail.py`, called from `notify_owner` next to `send_email`.

```python
import hashlib, hmac, json
import httpx

async def fire_webhook(settings: Settings, event_id: str, event: str, data: dict) -> None:
    """POST {"id","event","data"}; header X-Signature-SHA256 = hex HMAC-SHA256(body, WEBHOOK_SECRET)."""
    if not settings.webhook_url:
        return
    body = json.dumps({"id": event_id, "event": event, "data": data}, ensure_ascii=False).encode()
    signature = hmac.new(settings.webhook_secret.encode(), body, hashlib.sha256).hexdigest()
    async with httpx.AsyncClient(timeout=15) as client:
        res = await client.post(settings.webhook_url, content=body, headers={
            "Content-Type": "application/json", "X-Signature-SHA256": signature})
    if res.is_error:
        raise ProviderError(f"webhook answered {res.status_code}")
```

What comes with it:

- `app/core/config.py`: `webhook_url: str = ""` and `webhook_secret: str = ""`; in `_safe`, refuse a URL with a
  secret shorter than 32 characters.
- `notify_owner`: call it with `f"lead-{lead.id}"` as the id and the lead's fields as `data`, inside its own
  `try`, so a webhook failure doesn't stop the e-mail (and the other way round).
- The receiver must check the signature and drop ids it has already seen.
- Privacy page: name whoever receives the data (the n8n host, WhatsApp).

## Send queue (outbox)

**What it was:** a table of notifications saved in the same transaction as the record, drained after the response
and every 30 s, with retries (30 s doubling up to 6 h, 12 tries) and a `python -m app outbox [--retry]` command.

**Why it is out:** the mail server runs on the same machine and has its own queue and retries. The only gap is the
mail server being down at the moment of a contact; then the message is still in the database.

**When to bring it back:** if the e-mail moves to a remote provider (an API or a relay that can be unreachable), or
if the webhook above becomes important. The newsletter doesn't need it: `send-post` records each delivery as it
goes and a second run continues where the first stopped.

**Shape:** a table `outbox(id, event, channel, ref, status, attempts, next_at, locked_until, last_error,
created_at)`; `enqueue()` in the route's transaction; `drain()` claims a batch in one `UPDATE … RETURNING` (so two
workers never send the same job), runs a handler per event and records the result; a loop in the app's lifespan.
Rows hold ids, never personal data. Retention: delivered or failed rows go after 30 days.

## Observability

Not built yet. The plan:

- **Logs:** the app already writes to the container's output. Collect with Grafana Alloy or Promtail into Loki.
  The access log holds the tunnel's address (127.0.0.1), not the visitor's; if that changes, so must the privacy
  page.
- **Metrics:** `node_exporter`, `cAdvisor` and a `blackbox_exporter` probe on `/healthz` need no code. For
  application metrics, `prometheus-client` and a `/metrics` route on the outer app (next to `/healthz`), on a port
  the tunnel doesn't publish.
- **Google Analytics:** sets cookies and sends data to Google, so it needs a consent notice, CSP exceptions and a
  rewrite of the privacy page ("no cross-site tracking" stops being true). Cloudflare Web Analytics is already wired
  in and needs none of that.
