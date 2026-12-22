# Tests and formal verification (scope to be defined)

[Back to the backlog](../README.md)

| Field | Value |
| --- | --- |
| Working title (EN) | Tests and formal verification (scope to be defined) |
| Working title (PT) | Testes e verificação formal (escopo a definir) |
| Slug | `tests-formal-verification` |
| Category | `automation` (Automation) |
| Tags | testing, formal-verification, python |
| Series | none |
| Project | none |
| Labs tools | none |
| State | outline |
| Blocked by | needs Fabio: scope |

## Reader and outcome

To be defined once Fabio says what he means by formal verification in his own work.

## Angle: questions for Fabio

The article is his only if he answers these from his own experience. Nothing here is an answer.

- Question: What do you want to write about: test strategy (unit, integration, property-based), or verifying a model or a protocol with a formal tool, or both?
- Question: Which formal methods have you used for real (a model checker, a proof assistant, type-level guarantees, property tests)? Say none if none.
- Question: Is there a concrete system to apply it to, for example the transaction state machines in `sipx`, a parser, or the Ardor state model?
- Question: What counts as a result you can show: a found bug, a property proved, a model that disagreed with the code?

## Outline

1. Needs Fabio: scope. No outline until the questions above are answered.
1. If he picks testing: a pyramid for his projects with real counts re-run on his machine.
1. If he picks verification: one small state machine, its model and the properties checked, with the tool's real output.

## Material to collect

- The real tests and tools he used and their output.
- A bug found by the method, with the failing case.

## References to check

- Add the documentation of the chosen tool once known; candidates he might mean include Hypothesis (https://hypothesis.readthedocs.io/) and TLA+ (https://lamport.azurewebsites.net/tla/tla.html), listed only as possibilities.

## Risks: what not to publish

- Do not present a technique as used if it was only read about.
