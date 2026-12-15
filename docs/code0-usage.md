# Code0 development record

**DevTrack · 15 December 2026 · VS Code, CodeZero Chat**

Three project reviews are documented below. The linked PNGs are unedited screenshots supplied by the developer. They show prompts, responses and intermediate changes. The final implementation and automated results were checked separately by Codex. The developer's personal decisions and manual verification remain open for sign-off.

| Activity | Evidence | Outcome |
|---|---|---|
| API security | [Prompt](code0-evidence/01-security-prompt.png) · [Recommendations](code0-evidence/02-security-review.png) · [Follow-up](code0-evidence/03-security-followup.png) · [Blocker](code0-evidence/08-migration-blocker.png) | Stricter origin validation and request limits retained. Cookie migration stopped. |
| Session recovery | [Prompt](code0-evidence/04-session-prompt.png) · [Auth change](code0-evidence/05-session-diff.png) · [Interceptor correction](code0-evidence/06-interceptor-debugging.png) · [Test summary](code0-evidence/09-session-results.png) | Temporary failures preserve the token. Four regression tests added. |
| MongoDB queries | [Prompt](code0-evidence/07-database-prompt.png) · [Review](code0-evidence/10-database-review.png) | Priority tie ordering documented. Query behavior unchanged. |

## 1. API security and issue ownership

### Submitted prompt

> Review my DevTrack Express.js backend, focusing on JWT authentication, password hashing, input validation and issue ownership.
>
> Identify any security weaknesses and suggest practical improvements suitable for a small MERN application.
>
> Explain your reasoning before modifying any files.

### Follow-up from the developer

> yes can you implement these improvements rate limiting, CORS restriction, or cookie-based JWT storage

**Code0 feedback.** The review suggested checking the JWT secret at startup, restricting origins, extending rate limits, excluding owner changes and considering HttpOnly cookies, a higher bcrypt cost and shorter sessions with refresh tokens.

**What changed.** The initial API already checked the JWT secret length, restricted the browser origin and rejected ownership changes. The updated server validates the configured HTTP(S) origin and limits profile, issue and statistics requests. Login and registration still share their original limit.

**Why the cookie change was deferred.** Code0 reported a blocked configuration write. Inspection found partial server edits anyway. Login and registration returned a cookie and only the user in JSON, while Axios and the integration suite expected a token in the response body. The first reproduction passed 6 of 19 API tests. Protected calls returned 401. Codex restored the existing bearer contract, removed the incomplete cookie-only logout flow and added token assertions and an origin test. A cookie migration would also require coordinated browser credential handling, logout, CSRF protection and tests. The current bcrypt cost of 12 was retained pending performance measurements.

**Files.** [Express configuration](../server/app.js), [auth routes](../server/routes/authRoutes.js), [issue routes](../server/routes/issueRoutes.js), [API tests](../server/tests/api.test.js). The [auth controller](../server/controllers/authController.js) and [authentication middleware](../server/middleware/authMiddleware.js) were returned to their prior bearer behavior.

**Outcome.** All 20 API tests passed after repair. The suite checks owner isolation, login, origin handling and the login rate limit. The new profile and issue quotas have not been individually load-tested.

**Developer decision and independent verification — pending.** Confirm the retained controls and deferred cookie change. Sign in, refresh, then use a second account to verify the first account's issue stays private. Record the actual result.

## 2. Preserving a session during a temporary outage

### Submitted prompt

> Review my React authentication context and Axios interceptors.
>
> Currently, a temporary backend connection failure during page refresh can clear the user's authentication session.
>
> Suggest a solution that preserves the session during network failures while correctly handling expired JWTs.
>
> Explain the root cause and propose a regression test.

**Code0 feedback.** The profile lookup previously removed the token after any failed request. Code0 distinguished a network or server failure from an invalid token. It also found that wrapping an Axios failure in a plain Error discarded the HTTP status used by the authentication code.

[![Code0 identifies the missing HTTP status and revises the interceptor](code0-evidence/06-interceptor-debugging.png)](code0-evidence/06-interceptor-debugging.png)

**Final implementation.** [Auth.js](../client/src/context/Auth.js) preserves the token on a failed connection or 500 response and keeps private content hidden until verification succeeds. [api.js](../client/src/services/api.js) preserves the response on the normalized error and expires only a matching session on 401. The initial screenshot includes a 403 branch. The final implementation leaves the token intact on 403 because an origin rejection does not establish token expiry.

**Outcome.** [Auth.test.js](../client/src/context/Auth.test.js) adds four checks for network failure, HTTP 500, the session-expired event and successful restoration. The frontend rerun passed 11 of 11 tests. The tests mock the API service and simulate the expiration event. They do not make a live Axios request. Recovery requires another refresh once connectivity returns.

**Developer decision and independent verification — pending.** Sign in, stop the local API, refresh, restart it and refresh again in the same tab. Confirm whether the account returns without re-entering a password. Record the result without exposing a token.

## 3. MongoDB indexes, pagination and priority sorting

### Submitted prompt

> Review my Mongoose Issue model and issue controller.
>
> Analyze database indexes, pagination, priority sorting, search queries and dashboard aggregation.
>
> Suggest improvements suitable for this application's current scale. Explain the trade-offs and avoid unnecessary complexity.

**Code0 feedback.** Code0 discussed lowering the maximum page or limiting the total offset, keeping deterministic ordering within a priority and preserving the existing response fields. It corrected an earlier index observation. The compound index on owner, status and priority works best when status is supplied. A priority-only filter leaves a gap in that index prefix.

**Review outcome.** The [issue model](../server/models/Issue.js), [controller](../server/controllers/issueController.js) and [query validation](../server/middleware/validate.js) retain the existing behavior. The [API reference](api.md) now explains why priority ties remain newest first in both directions. A stricter offset cap could make valid later pages unreachable. There is no measured workload here to justify an extra index or a change to the response format. No performance improvement is claimed.

**Developer decision and independent verification — pending.** Create two reports with equal priority and different creation times. Check their order with ascending and descending priority and compare the dashboard totals with the issue list.

## Verification record

The [testing guide](testing.md) contains reproducible commands, database isolation details and the manual checklist. Developer sign-off should record the date, decisions accepted or rejected, checks performed and actual observations for each activity.
