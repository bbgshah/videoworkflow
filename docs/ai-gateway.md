# Optional AI gateway (FCC)

Status: disabled framework; no running gateway, connected model, verified quota, or live inference. The trusted model catalog is empty, so the execution path is also blocked even if a local preference is set. This does not replace the existing workflow or grant Claude, ChatGPT, or another paid model for free.

## Integration boundary

[Free Claude Code](https://github.com/Alishahryar1/free-claude-code) is a separately operated model-protocol gateway, not a model provider. The reviewed upstream snapshot is `af6c37014a7f330319cfb4281b352e55a1ac0bfb` (AGPL-3.0-only); no upstream code is copied into this repository. Any future deployment must review its pinned code, dependencies, license obligations and actual provider terms. Do not run arbitrary installers or expose its admin interface.

The upstream service is a conventional Python server; the adapter targets `127.0.0.1:8082` only, and the existing Cloudflare Worker does not run that server as-is. No persistent authorized gateway host is currently available, and paid containers are not authorized. Keep hosting and live provider activation pending. Never point a public Worker at someone else's gateway, accept arbitrary URLs, or publish a local gateway/admin UI.

## Console and workflow

`GET /api/ai-gateway` reports the configured preference, availability, observation timestamp, execution readiness and separately observed usage (`calls`, `inputTokens`, `outputTokens`, `costUsdMicros`, `period`). The current status projection intentionally leaves observations unavailable. Unmeasured calls, tokens and cost remain null, not zero. Full Access and Read-only may view safe status; None has no access to this monitoring setting. Only Full Access with the existing required sensitive-action confirmation may change the disabled preference by revision-checked POST. The current supported request is `{confirmed:true,expectedRevision:<integer>,enabled:false,provider:null|"nvidia_nim"|"openrouter_free",model:null}`. There is no activation endpoint or model selection yet. Credentials, raw prompts and responses never belong in Console configuration, D1, Drive, Git, browser storage or logs.

The workflow retains its approved agent handoffs, completion gates and upload approval. The standalone text-assistance planner does not call providers or change runs. Any separately authorized synthetic benchmark is advisory only: no actual workflow content, completion, file/command execution, render jobs or publication.

## Candidate providers
| Provider | Initial scope | Model status |
| --- | --- | --- |
| NVIDIA NIM | Public synthetic development/evaluation only; not production | Upstream example `nvidia/nemotron-3.5-super-vl-120b-a12b`; no current availability or capability test |
| OpenRouter | Public synthetic evaluation on an exact independently verified zero-cost model | No model enrolled; require exact upstream qualified `open_router/…:free` ID and confirmed zero-priced eligible endpoint, not random routing |

NVIDIA's developer-hosted API is for prototyping/testing/research/evaluation; production use requires a suitable separate entitlement. See the [NIM FAQ](https://docs.api.nvidia.com/nim/docs/product). OpenRouter's free tier is limited; consult the [account-specific rate and credit limits](https://openrouter.ai/docs/api_reference/limits) rather than hardcoding a quota. Verify the exact model's [supported features and pricing](https://openrouter.ai/docs/api_reference/models) and [provider data retention](https://openrouter.ai/docs/guides/privacy/provider-logging). Free does not imply private or unlimited; model availability, account limits, costs and privacy must be observed independently. Do not assume an initial provider or model quality.

## Synthetic evaluation (not run)

The fixed public synthetic cases live in the adapter, not in another fixture or configuration catalog. Its initial task enums are `research_ideas`, `hook_ideas`, `script_draft`, `script_critique` and `package_ideas`. Coding/render execution, visual/reference analysis, QA gate decisions and upload are not supported. With a locally reviewed benchmark configuration, use `python -m pidailey.fcc --config /private/fcc-benchmark.json plan --task hook_ideas` to inspect the offline plan, exact model and digest; the adapter's validation and trusted catalog are authoritative. No live availability is implied. The CLI `run` path is intentionally blocked by the empty trusted catalog even with local attestations or confirmation. Only separately reviewed future catalog/host/provider authorization could permit execution. No arbitrary prompt, attachment or actual run content may enter the benchmark. A future evaluator should check schema, supplied facts, constraints, fabricated claims/citations, and safety; record exact model/endpoint, time, pass/fail and returned metrics (or unknown). An HTTP success does not establish model quality. No provider calls have been made.

## Activation checklist (future, not an instruction to activate)
- Owner explicitly approves a reviewed separate host, provider/model, purpose, data policy and request budget. Use the provider-issued credential through an approved secret store; no credential paste in chat. The fixed local proxy token uses the `PIDAILEY_FCC_PROXY_TOKEN` environment variable; no secret in configuration or logs.
- Pin and review the gateway version and networking. Disable arbitrary client/provider models, credentials/account rotation, plugins, tools, OAuth/subscription routes, model/provider fallbacks and retries that could spend or bypass limits.
- Match exact provider/model, current endpoint capabilities and free pricing across every billable dimension; unknown or nonzero price means deny. NVIDIA developer entitlement stays evaluation-only. Verify final returned provider/model and no paid fallback; do not send data if the gateway cannot enforce these constraints.
- Permit synthetic public text only until a separate real-data review and explicit owner approval; no personal data, private scripts, references, Drive files, secrets, unpublished project code or arbitrary URLs. Provider privacy settings must be verified, not inferred.
- Verify authentication, request caps, deadline, response-size bound, idempotency, disabled-by-default kill switch, and sanitize errors/metrics. Stop on 402/429, unknown price/identity/quota, timeout, unsupported capability or privacy mismatch. Never route around exhausted limits. Keep normal workflow available.
- Before any future live execution or actual usage observation, pass local mocked negative tests for disabled, private, paid, unsupported, malformed, stale revision, unauthorized and repeated requests, confirm zero outbound from those cases, and verify no completion/publish side effects. Then separately approve only a bounded set of fixed synthetic requests; halt on any denied condition. Do not invent usage or results.
