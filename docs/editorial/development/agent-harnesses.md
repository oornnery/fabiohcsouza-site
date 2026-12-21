# Agent harnesses

[Back to the backlog](../README.md)

| Field | Value |
| --- | --- |
| Working title (EN) | Agent harnesses |
| Working title (PT) | Harnesses de agentes |
| Slug | `agent-harnesses` |
| Category | `ai` (Artificial Intelligence) |
| Tags | ai, agents, harness, claude-code, testing |
| Series | `ai-agents`, part 2 |
| Project | none |
| Labs tools | none |
| State | outline |

## Reader and outcome

A developer who works with coding or voice agents: after reading, they can say what a harness is, which parts it has and how to build one.

## Angle: questions for Fabio

The article is his only if he answers these from his own experience. Nothing here is an answer.

- Question: Which harness do you mean: the instructions, skills and hooks that configure a coding agent (your `agents` repo), or a test harness that drives calls (the one planned in `sipx`)? Possibly both, as two articles.
- Question: What does a hook or a rule in your setup prevent that a prompt cannot?
- Question: How do you know a harness change improved something?

## Outline

1. Definition: everything around the model that makes it useful and bounded: loop, tools, permissions, context, hooks, verification.
1. A coding-agent harness: a short always-loaded base plus skills on demand, role agents, commands, hooks (formatting, safety gates, reminders), project templates.
1. Verification as a part of the harness: tests, linters and checks that run before the agent says done.
1. Context management: what is always loaded and what is loaded on demand.
1. Failure examples from real use, with the rule each produced.: 
1. If the test-harness meaning: actors, scenarios and verdicts for calls, and what is built today and what is only planned.

## Material to collect

- Excerpts of your own skills and hooks that you wrote (third-party ones are credited in the lock file, so credit them).
- A transcript where a hook stopped a mistake.
- Which parts you have measured and which are opinion.

## References to check

- Repository: https://github.com/oornnery/agents
- Claude Code documentation: https://docs.anthropic.com/
- Agent Skills as used by your kit (check the format's own documentation)

## Risks: what not to publish

- Employer's prompts or workflows; secrets in hook scripts; third-party skills presented as yours.
