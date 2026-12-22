# Cloudflare Tunnel: publishing a service with no open ports

[Back to the backlog](../README.md)

| Field | Value |
| --- | --- |
| Working title (EN) | Cloudflare Tunnel: publishing a service with no open ports |
| Working title (PT) | Cloudflare Tunnel: publicando um serviço sem portas abertas |
| Slug | `cloudflare-tunnel` |
| Category | `web` (Web & Systems) |
| Tags | cloudflare, tunnel, cloudflared, security, docker |
| Series | `homelab-ops`, part 4 |
| Project | `fabiohcsouza` |
| Labs tools | none |
| State | outline |

## Reader and outcome

Someone who wants a service reachable without port forwarding: after reading, they can create a tunnel, route a hostname to a local service and know what it does and does not protect.

## Angle: questions for Fabio

The article is his only if he answers these from his own experience. Nothing here is an answer.

- Question: Which of your sites run behind a tunnel, and why that over port forwarding or a VPS reverse proxy?
- Question: What broke the first time (DNS, origin certificate, the wrong service URL in a container network)?
- Question: Which protections do you add on top (Access, origin firewall)?

## Outline

1. How it works: `cloudflared` opens outbound connections to Cloudflare, so the origin needs no inbound port.
1. Locally managed versus remotely managed tunnels, ingress rules, a catch-all `http_status:404` rule.: 
1. Running it in Docker next to the app: service names as origins, the tunnel token as a secret.
1. Hostnames and DNS: the CNAME created for the tunnel.
1. What it does not do: the app is still public (rate limiting, strict headers, Turnstile on forms, a security middleware), and the origin must trust only the tunnel.
1. Access policies for private services, and how this differs from a VPN.: 
1. Failure handling: replicas, logs, health checks.

## Material to collect

- A tunnel created for a test hostname (example) with the config and `cloudflared tunnel info` output.
- A compose excerpt with the token as an environment variable placeholder.
- How this site's production containers use it (from `docs/deploy.md` of the site repo).

## References to check

- Cloudflare docs: https://developers.cloudflare.com/cloudflare-one/connections/connect-networks/
- `docs/deploy.md` and `docs/security.md` of the site repository

## Risks: what not to publish

- The tunnel token, account and zone IDs, real internal hostnames and origin addresses.
