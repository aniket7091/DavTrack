# DevTrack API reference

Use http://localhost:5001/api locally. Send JSON with Content-Type application/json. Protected requests require `Authorization: Bearer <token>`. The successful envelope contains success, message and data. Errors contain success=false, message and an errors array. Validation entries include field and message without the submitted value.

## Authentication

- GET /health returns 200 when the process is serving requests. It does not ping MongoDB on each call.
- POST /auth/register accepts name (1–80 trimmed characters), email (up to 254 characters) and password (8 or more characters, at most 72 UTF-8 bytes, no all-whitespace passwords). Returns 201 with data.user and data.token.
- POST /auth/login accepts email and password and returns the same shape with 200. Email lookup ignores case.
- GET /auth/me returns the user in data. The default JWT lifetime is one day.

## Issues

POST /issues requires title (1–160 trimmed characters) and description (1–5000). The optional fields below default to the first value in each row.

| Field | Accepted values |
|---|---|
| type | Bug, Incident, Improvement |
| priority | Medium, Low, High, Critical |
| status | Open, In Progress, Resolved |
| environment | Development, Staging, Production |

Creation returns 201 with data._id, issueKey, owner ID, issue fields and timestamps. Use the 24-character MongoDB _id in paths. GET /issues/:id returns the record. PATCH /issues/:id accepts a nonempty subset of the same six writable fields. A resolved report has a resolution date until it returns to Open or In Progress. DELETE /issues/:id returns 200 with null data.

GET /issues combines exact type, priority, status and environment filters. The search parameter is a case-insensitive literal substring of title, description or key, up to 100 characters. Use sort=createdAt or priority, order=asc or desc, page=1–100000 and limit=1–100. Defaults are newest first, page 1 and 10 rows. Priority descending means Critical, High, Medium, Low. Within each priority, newer issues appear first in both sort directions. The document ID breaks timestamp ties. The data object contains items, page, limit, total and pages.

GET /stats returns total, open, inProgress, resolved, criticalUnresolved, resolutionRate, byStatus, byPriority and recent. Critical unresolved includes Open and In Progress only.

## Try it locally

Register in the UI with a dedicated test account. In a Bash shell the following prompts avoid saving a password or JWT literal in shell history. Node reads the JSON response. Run against your local development instance.

```bash
base=http://localhost:5001/api
curl -sS "$base/health"
read -r -p 'Test email: ' email
read -rs -p 'Test password: ' password
echo
token=$(printf '%s\n%s' "$email" "$password" |
  node -e 'const [email,password]=require("fs").readFileSync(0,"utf8").split("\n");process.stdout.write(JSON.stringify({email,password}))' |
  curl -fsS -H 'Content-Type: application/json' --data-binary @- "$base/auth/login" |
  node -e 'process.stdout.write(JSON.parse(require("fs").readFileSync(0)).data.token)')
unset password
curl -sS -H "Authorization: Bearer $token" "$base/auth/me"
curl -sS -H "Authorization: Bearer $token" -H 'Content-Type: application/json' \
  -d '{"title":"Export timeout","description":"March report fails","priority":"High"}' "$base/issues"
curl -sS -H "Authorization: Bearer $token" "$base/issues?search=export&priority=High&sort=priority&page=1&limit=5"
curl -sS -H "Authorization: Bearer $token" "$base/stats"
unset token email
```

For a full lifecycle without touching development records, use the isolated server suite described in [testing](testing.md).

## Failure responses

| Status | Meaning |
|---|---|
| 400 | Invalid JSON, ID, field or filter |
| 401 | Invalid credentials, missing or expired token |
| 403 | Disallowed browser origin |
| 404 | Unknown route or issue unavailable to this account |
| 409 | Duplicate email/key or concurrent save conflict |
| 413 | Body exceeds 40 KB |
| 429 | Request limit exceeded |
| 500 | Unexpected server error, with internal details withheld |

## Request limits

Each limit uses a 15-minute window per IP and server process. Login and registration share 30 requests. Profile checks allow 100. Issues and statistics share 200. Issue writes are also subject to a 60-request limit. A limit breach returns 429.
