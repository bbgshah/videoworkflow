# Pidailey agent quick guide

Follow [agent policy](../AGENTS.md#choose-the-task-first) and your card. Open only the section needed for this task.

## Live work

With the configured runner, use one command per task from the project root.

| Need | Command |
| --- | --- |
| Recorded progress only | `python3 -m pidailey status --brief --run RUN` |
| Readiness and blockers | `python3 -m pidailey status --run RUN` |
| Assigned work | `python3 -m pidailey prepare --run RUN --step STEP --agent AGENT` |

Brief status reads fresh state and the artifact registry. It cannot establish readiness or authorize work. For “check” or “continue”, follow your card and complete the ready step. Never act on stale data.

Use the packet for your role, inputs and relevant skill sections. Reuse only unchanged instructions still in context. Keep full evidence for checks. Without the runner use [Composio step packets](mcp.md#step-packets).

## Open as needed

- [Claims, completion, upload reservation, approvals and resume](production-reference.md#live-work)
- [Private setup, connectors and dispatch](production-reference.md#private-profiles-and-integration)
- [Scripts, media, rendering and workflow editor](production-reference.md#editorial-and-production)
- [Analytics and learning](production-reference.md#measurements)
- [Feature index](production-reference.md#implementation-index)
