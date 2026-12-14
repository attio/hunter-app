# Hunter

Workflows find and verify email addresses and search domains through the
[Hunter API](https://hunter.io/api-documentation/v2) at `https://api.hunter.io/v2`.
The workspace API key goes in `X-API-KEY`. The official `hunterio` package doesn't run in Attio.

## Results and retries

- Leave retries to the workflow. Hunter uses `403` for temporary throttling and `429` for
  exhausted plan credits. Only the former is retryable. Retry `202` (verification pending)
  and `222` (transient Hunter or SMTP fault).
- A `451` means the person opted out. Finder returns not found, Verifier succeeds with
  `unknown`, and Domain Search fails the step.
- A successful lookup with `email: null` or an empty domain result follows the corresponding
  not-found outcome. Completed verifications succeed regardless of verdict so later steps
  can branch on status and score.
- Domain Search uses the root domain and makes one request. Reject limits above Hunter's
  per-request maximum to avoid silently returning fewer results than requested.
