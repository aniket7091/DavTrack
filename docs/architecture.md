# Architecture decisions

## Startup and request flow

The entry point validates JWT configuration, waits for Mongoose and index initialization, then opens the HTTP listener. SIGINT and SIGTERM close the listener before disconnecting. The app factory lets Supertest exercise the same routes without loading development credentials or starting a persistent listener.

Helmet, a single configured browser origin, no-store caching and a 40 KB JSON limit apply before routes. Registration and login share 30 requests per IP per 15 minutes. Profile checks, issue writes and overall issue/statistics traffic have [separate limits](api.md#request-limits). A signed HS256 token identifies the user by subject. Each protected request reloads that user. Browser origin checks complement authorization, which also applies to direct API clients.

## Persistence and concurrency

- The unique normalized email index resolves concurrent registration attempts. Hashing runs in the user save hook. Both projection and serialization protect passwords.
- Issue keys use five cryptographic random bytes displayed as ten hexadecimal characters after DT-. A unique index prevents duplicates even across processes. A rare collision returns 409 and can be retried. Deleted keys do not affect generation.
- All writes use validated fields. Creation attaches the authenticated owner. Reading, updating and deleting begin with a lookup on both ID and owner. The owner is immutable. Optimistic concurrency detects overlapping document saves, though editing an old browser form can still overwrite intervening changes.
- The issue validation hook updates resolvedAt only on a status transition. Saving a resolved issue with an unrelated edit retains its original timestamp.
- List queries filter the owner first, escape search metacharacters and rank priorities using their enum order. Creation time and ObjectId break ties. Page count and page contents are separate reads and can briefly diverge during concurrent changes.
- One aggregation groups by status and priority. The controller sums the groups and fills empty categories with zero. Resolution rate is the nearest integer percentage of resolved reports among all reports, or zero for an empty set. Recent activity is a separate query for the newest five creations.

## Browser state

AuthProvider restores a tab session with /auth/me before rendering routes. Axios adds the bearer token, unwraps data and converts failures into readable errors. A 401 clears the matching session. A network or server failure preserves the token and withholds private content until a subsequent refresh verifies the profile. sessionStorage survives refresh and usually ends with the tab, limiting persistence compared with localStorage. XSS can still read it. An HttpOnly cookie design would require a different server contract and CSRF defenses.

The issue list keeps filters, ordering and pagination in URL search parameters. Search is debounced. The loading hook ignores responses after a query changes or a component unmounts. Edit and detail routes mount separately so a save triggers a fresh read. A native modal dialog supplies keyboard focus containment and Escape handling for the mobile drawer and delete prompt.
