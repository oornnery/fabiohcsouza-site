# Developing AI agents

[Back to the backlog](../README.md)

| Field | Value |
| --- | --- |
| Working title (EN) | Developing AI agents |
| Working title (PT) | Desenvolvendo agentes de IA |
| Slug | `developing-ai-agents` |
| Category | `ai` (Artificial Intelligence) |
| Tags | ai, agents, llm, tools, python |
| Series | `ai-agents`, part 1 |
| Project | none |
| Labs tools | none |
| State | outline |

## Reader and outcome

A developer building an agent: after reading, they can build a loop with tools, state and limits, and know where it fails.

## Angle: questions for Fabio

The article is his only if he answers these from his own experience. Nothing here is an answer.

- Question: What agent did you build (a voice agent for calls, a coding agent setup, something else)? simple-phone has a `voice_agent` example and the `sipx` workspace sketches an LLM app, but nothing says which is yours to write about.
- Question: Which failure mode cost you the most time (loops, tool errors, cost, latency)?
- Question: What would you never let an agent do without a human?

## Outline

1. What an agent is here: an LLM in a loop with tools and a stop condition.
1. The loop: messages, tool definitions with JSON schemas, executing calls, feeding results back, a turn limit.
1. State and memory: what goes in the context, summaries, files.
1. Safety: permission model, dry runs, sandboxing, validating tool input like any other input.
1. Evaluation: a small set of cases that you re-run after each change.
1. Telephony case (only if yours): speech-to-text, the model, text-to-speech and the latency budget per turn.
1. Costs and limits: tokens, timeouts, retries.

## Material to collect

- The agent you built, in a repo or a gist you can publish, and one transcript with a failure.
- A table of latencies measured per stage, if voice.
- The eval cases and results.

## References to check

- Anthropic documentation: https://docs.anthropic.com/
- OpenAI documentation: https://platform.openai.com/docs

## Risks: what not to publish

- Prompts, data or tools from an employer; transcripts with real customer speech.
