---
title: ponto
summary: "Cliente de linha de comando não oficial da Central do Funcionário do Secullum Ponto Web: espelho de ponto, ajustes em lote e justificativas pelo terminal."
---

O ponto lê o espelho de ponto, envia ajustes e lança justificativas na Central do Funcionário da Secullum sem abrir
o navegador. É um cliente não oficial: ele conversa com a API web do próprio portal, cujo contrato eu li no JavaScript
público da Central, então pode quebrar quando a Secullum mudar essa API.

## Comandos

- `status` mostra o espelho de ponto de um período. Uma solicitação aguardando aprovação vem marcada com `*`, para
  não ser confundida com batida registrada, e uma batida com nome desconhecido aparece abaixo da tabela em vez de
  sumir.
- `adjust` monta o plano de ajustes de um período e envia. Pula dias já preenchidos, fora da jornada, fins de semana,
  feriados e dias que já têm solicitação. Se um envio falhar, o lote para.
- `justify` lista os motivos de ausência, busca entre eles e lança a justificativa de uma data.
- `requests` lista as solicitações já enviadas, com motivo e observação.
- `setup` grava o arquivo de configuração. `status` e `requests` também saem em JSON com `--json`.

Sempre confira o plano antes:

```bash
uv run ponto --env .env adjust \
  --start 2026-07-28 \
  --end 2026-08-24 \
  --note "Ajuste" \
  --dry-run
```

## Como é feito

Python com Typer nos comandos, Rich nas tabelas e httpx na API. A configuração vem de flags, `--env`, variáveis de
ambiente, um `.env` local ou `~/.config/ponto/settings.toml`, nessa ordem. Os testes rodam contra uma versão falsa da
API, e o CI roda pytest, ruff e ty no Python 3.13 e 3.14.

As credenciais ficam em texto puro no `.env` ou no TOML. O README é só em português.
