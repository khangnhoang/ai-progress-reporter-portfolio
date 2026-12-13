# Development process

The project owner specified the management questions, acceptance criteria,
privacy constraints and manual test cases. Codex assisted with engineering
and review. Codex is not a runtime dependency.

## Guided work and implementation

| Stage | Owner | Codex |
|---|---|---|
| Initial workflow | Created the manual workflow and configuration, corrected stray whitespace and inspected item JSON | Prepared Docker Compose and reviewed node outputs |
| API exercise | Bound authentication, configured an HTTP request, wrote expressions, mapped fields, added IF routing and used a guided JavaScript batch example | Implemented the separate reporting pipeline with page reconciliation, deduplication, typed fields and risk rules |
| Model integration | Set credentials, edited prompt priority and challenged model-based ranking. Proposed checking model output in code and feeding back errors. | Implemented bounded evidence, schema and reference checks, one correction and a rule-based fallback |
| Verification | Simulated invalid output, restored the flag, diagnosed the zero-day threshold in execution history and retested at five days | Implemented HTML generation, wrote automated tests, ran isolated fixtures, reviewed an unsupported inference and refined instructions |
| Assistant | Added and configured the agent and model with guidance, edited the system prompt and tool description, connected tools and inspected calls, missing information and refusal | Prepared the bounded snapshot and read-only tool code and checked execution traces |

The initial practice workflow and intermediate summary exercise are separate
from the finished exports. The owner reviewed the integrated behavior.
The included code reflects substantial Codex implementation. The [test notes](testing.md)
distinguish live evidence from simulations.

## Three uses of AI

Codex helped build and test the artifacts. The reporter invokes Gemini at
predetermined points to write a brief. The assistant lets Gemini select a
tool and arguments at runtime. n8n executes that selection locally over a
filtered snapshot. Counts and access restrictions remain outside the model.
