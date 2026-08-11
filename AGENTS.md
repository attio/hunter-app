# AGENTS.md

This file provides guidance to AI agents working on the Hunter app for Attio.

## Context

[Hunter.io](https://hunter.io) integration for Attio. Exposes Hunter's Email Finder, Email Verifier,
and Domain Search as workflow step blocks.

| Block (`src/app/blocks/`) | What it does | Outcomes |
| --- | --- | --- |
| `find-email/` | Work email from a company (domain or name) plus a person's name, or a LinkedIn URL | `email-found`, `email-not-found` |
| `verify-email/` | Status, score and flags for an email | `success` on any completed verification — gate on `status` / `score` in later steps |
| `domain-search/` | Emails for a company domain or name | `emails-found`, `emails-not-found` |

Everything else: `src/hunter/` (API client), `src/utils/` (logger), `src/__mocks__/` (Vitest stub for
`attio/server`).

### External service

- **API:** REST `https://api.hunter.io/v2` ([docs](https://hunter.io/api-documentation/v2))
- **Auth:** workspace Secret connection; send the key as `X-API-KEY` (not the `api_key` query param)
- **Endpoints:** `GET /email-finder`, `GET /email-verifier`, `GET /domain-search`

## Environment

### Client-side code

Runs in the browser inside a sandboxed custom JS runtime, so client code:

- MUST NOT render HTML tags (`<div>` etc.) — use App SDK components only
- MUST NOT use custom CSS or styles, and MUST NOT read the DOM
- MUST NOT call `fetch` directly — go via server-side functions
- MUST use the `.tsx` extension when rendering React components

Some browser APIs are unavailable.

### Server-side code

Runs in `.server.ts`, `.webhook.ts` and `.event.ts` files, anything they import, and workflow block
files (excluding configurators). This is a custom JS runtime, not Node.js — some Node APIs are
unavailable, which may rule out a package.

## Using the Attio App SDK

`attio/client` for client-side imports, `attio/server` for server-side, `attio` for
environment-agnostic. Before importing, you MUST confirm the import against an existing example in
the codebase, the package's TypeScript types/JSDoc, or the SDK docs (the `attio-docs` MCP server in
`.mcp.json`). Never guess.

## Coding guidelines

- Use Zod to validate data from public APIs, modelling only the properties we need.
- Use try/catch around `.json()` calls.
- Use `createLogger` from `src/utils/logger`, not bare `console.error`.
- Handle API errors gracefully — never throw inside a React component, return a fallback UI.
- API wrappers MUST NOT leak transport-layer details. Return semantic errors via `@attio/fetchable`.
- You MUST NOT wrap `getUserConnection()` / `getWorkspaceConnection()` in a try/catch — they throw
  special `AttioError`s that power the connection dialogs in the UI.
- Prefer named arguments at 3+ arguments. Never use `any`; fix type errors properly.
- Define values before use. Default export goes at the bottom of the file.

### App-specific guidelines

- Do not use the `hunterio` npm package; it does not run in Attio's server runtime. Keep the
  hand-rolled client in `src/hunter/`.
- Hunter overloads HTTP status codes. Keep these distinct (mapped in `src/hunter/wrap.ts`):

  | Status | Error code | Notes |
  | --- | --- | --- |
  | 403 | `RATE_LIMITED` | per-second throttling; retryable |
  | 429 | `CREDITS_EXHAUSTED` | plan credits exhausted; not retryable |
  | 202 | `VERIFICATION_PENDING` | Verifier still working; retryable |
  | 222 | `HUNTER_SERVER_ERROR` | transient Hunter/SMTP fault; retryable |
  | 451 | `CLAIMED_EMAIL` | opt-out; Finder maps it to not-found, Verifier to a synthetic `unknown` success, Domain Search to a step error |

- Do not retry Hunter calls in-process. Surface the error once and set the workflow `retryable` flag
  from `isRetryable`.
- Pass a domain's `root` to Hunter, not `normalized`.
- `email: null` on a 200 is `email-not-found` and an empty Domain Search `emails` array is
  `emails-not-found` — neither is a step failure.
- Domain Search issues a single request; a `limit` above Hunter's per-request maximum is rejected
  as an invalid request, not clamped (see `src/hunter/constants.ts` for the default and ceiling).
  Do not expose `offset` in the configurator.
- Domain Search `seniority` / `department` are arrays of `{value}` rows rather than `.optional()`,
  rendered as an add/remove multi-select (`CollectionInput` + `ComboboxInput`, same pattern as
  `send-actions` in the Slack app). `params.ts` joins the rows into the comma-delimited list Hunter
  expects.
- Reuse the user-facing copy in `src/hunter/messages.ts` from execute handlers. UI messages must
  never contain raw JSON, HTTP status codes, square brackets or other transport detail.
- Never log found addresses, names or raw Hunter response bodies. Log Zod issues as `{code, path}`
  only.

### Testing

- Add Vitest unit tests where they increase confidence in non-trivial logic. Do not test React
  components with React Testing Library or similar.
- Pass functions to `describe` directly — `describe(myFn, () => {})`, not `describe("myFn", …)`.

## Validation

```bash
pnpm run lint:fix
pnpm run format:check
pnpm run test
pnpm run typecheck
pnpm run knip
pnpm run build
```
