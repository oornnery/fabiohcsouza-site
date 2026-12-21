# Integrating LLM providers

[Back to the backlog](../README.md)

| Field | Value |
| --- | --- |
| Working title (EN) | Integrating LLM providers |
| Working title (PT) | Integrando provedores de LLM |
| Slug | `integrating-llm-providers` |
| Category | `ai` (Artificial Intelligence) |
| Tags | llm, api, litellm, streaming, tools |
| Series | `ai-agents`, part 3 |
| Project | `self-hosted` |
| Labs tools | none |
| State | outline |

## Reader and outcome

A developer who calls more than one model API: after reading, they can design a provider layer with streaming, retries, limits and cost tracking.

## Angle: questions for Fabio

The article is his only if he answers these from his own experience. Nothing here is an answer.

- Question: Which providers do you use and why more than one?
- Question: Direct SDKs or a gateway (your self-hosted stack runs a LiteLLM gateway with local models behind it)? What did the gateway cost and save?
- Question: What changed between providers that broke your code (tool call format, streaming events, errors)?

## Outline

1. Why a layer: switching providers, local models, central keys and logging.
1. Differences that matter: message and tool formats, streaming events, token accounting, error codes and rate limits.
1. A gateway: what it normalises and what it hides; where to put keys.
1. Reliability: timeouts, retries with backoff, fallbacks, idempotency.
1. Cost and observability: log tokens and latency, never prompts with personal data.
1. Local models with Ollama behind the same interface: where quality or speed differs.
1. Testing without calling the API: recorded responses and fakes.

## Material to collect

- A small client that talks to two providers and a local model through the same interface, with timings from your machine.
- The gateway config with placeholders.
- One provider-specific bug and its fix.

## References to check

- LiteLLM: https://docs.litellm.ai/
- Anthropic: https://docs.anthropic.com/
- OpenAI: https://platform.openai.com/docs
- Ollama: https://ollama.com/

## Risks: what not to publish

- API keys, base URLs of private gateways, prompts or logs with personal data.
