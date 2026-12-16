# Ava: Freemilk routing and Freebuff-style workflow

Ava is a model-powered assistant, not a new trained model. This integration reuses the Freemilk inference layer, keeps the owner in one Telegram thread, and draws on the public [Buffy chat](https://docs.freebuff.page/buffy-chats/) and [Freebuff Code mode](https://docs.freebuff.page/code/) workflows. It does not copy Freebuff source or depend on Freebuff's hosted services.

| Capability | Ava today |
| --- | --- |
| General conversation | Ava has its own model profile, not the desktop portfolio's public facts. Greetings without a task are answered locally. The current request and up to three recent successful exchanges are used to answer follow-ups. |
| Cost and honest failure | Existing Freemilk providers, cooldowns, and paid-lane gate remain in use. An offline persona is not a model reply. The stateless shell cannot answer a contextual follow-up. A reply only names a model that answered that turn. |
| Project context and coding | The engine snapshot is reference data, not a limit on general knowledge. Coding prompts get the coding playbook. Matching project skills supply reference hints and suggested checks, not claims of execution. |
| Real actions | The existing allowlisted Telegram commands and configured GitHub worker still operate on their existing rails. A read, draft, running worker, and verified completion are different. No new permissions, automatic third-party writes, or billing flags are added. |
| Continuity across restarts | Telegram context is isolated per chat and expires after thirty minutes. Instance restarts may lose it; `/reset` clears it immediately. Likely credentials are excluded from replay, but never paste secrets into chat. An approved private store is needed for restart-safe conversation history. |
| Running without a cloud model account | Ava Engine already supports local inference separately; the Vercel process cannot use a laptop's localhost. The Freemilk router can use an operator-configured 9Router endpoint (`NINEROUTER_BASE_URL`, model, and auth where needed). A deployed, authenticated inference host is required for reliable provider independence. Do not expose an unauthenticated local runner. |
| Freebuff hosted products | Its sponsored model capacity, app publishing, account integrations and cross-device infrastructure are not bundled. Reuse capabilities that are already connected and provision missing services explicitly, rather than duplicating them or claiming parity. |

Verification: `npm run check:llm` exercises the Telegram entry point, per-chat history/reset, the provider fallback, coding rules, and the independent Ava persona.
