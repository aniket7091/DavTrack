# Verification and submission

## Recorded run — December 15, 2026

Tests ran on macOS with Node 26.3.0, npm 12.0.2 and a local MongoDB 8.3.4 service. Run these commands from the repository root.

| Command | Observed result |
|---|---|
| `npm test --prefix server` | 19 passed, 0 failed, 0 skipped |
| `CI=true npm test --prefix client -- --watchAll=false --runInBand` | 7 passed, 0 failed |
| `npm run build --prefix client` | Compiled successfully |
| `npm ci --prefix server --dry-run --offline --no-audit` and equivalent client command | Both lockfiles accepted |
| `npm audit --prefix server` | 0 advisories |
| `npm audit --prefix client` | 61 findings, including 4 low, 45 moderate, 12 high and 0 critical |

The server suite imports the app factory and uses Supertest. It ignores MONGO_URI and generates a random database name beginning with devtrack_test_ on 127.0.0.1 port 27017. Only that exact generated database is dropped after execution. Use a local development MongoDB service allowing database creation and deletion. A failed connection usually means the service is stopped, access is restricted or localhost networking is blocked. The suite requires no Atlas credentials.

Coverage includes health, headers, CORS, registration, email uniqueness, hashing and profile output, login failures, missing/expired credentials, ownership across two accounts, create/read/update/delete, invalid IDs and fields, query operators, body limits, resolution timestamps, simultaneous creation, literal search, four filters, date and priority sorting, pagination, dashboard grouping and rate limiting.

The React tests mock the service layer. They cover redirects, visibility toggling, registration validation, login errors and recovery, logout, session restoration, expiration, issue display, loading, retry, empty state, duplicate submission prevention and fresh details after editing.

## Browser verification

A separate local QA account was registered through the running React client. Four test reports were created through the API using the UI. The browser check covered sign-in, session restoration, creation, status changes, resolution time, reopening, edits, dashboard totals, search, delete confirmation and cancellation, mobile drawer navigation and sign-out. The dashboard showed two open, one in progress and one resolved, with one critical unresolved and a 25% resolution rate. At 390 CSS pixels the issue page measured 390 pixels wide. Deletion itself was verified in the isolated API suite. Atlas and production hosting were not tested.

Saving an edit originally showed old details until refresh. The two routes reused component state. The edit route now has its own React key. A repeat browser edit displayed the changed priority immediately and a regression test verifies the new title. A frontend test initially matched duplicate profile text in the desktop and hidden drawer markup. It now checks the accessible sign-out control.

The dependency review replaced nodemon with Node watch mode, updated React Router, and pinned the CRA development WebSocket driver to 0.8.3. React Router is imported directly to work with the existing Jest resolver. The remaining audited dependency tree is rooted at react-scripts. The forced npm recommendation would replace the build tool with version 0.0.0. Keep development servers private and plan a separate toolchain upgrade. Audit results change over time.

## Personal manual checklist

These boxes are reserved for the developer's own review.

- [ ] Run both test commands and the production build from a fresh checkout.
- [ ] Start MongoDB, API and UI. Check health and verify a session survives refresh.
- [ ] Register two accounts. Test duplicate email, short passwords and a wrong password.
- [ ] Create issues in all environments and priorities. Verify the list and detail values.
- [ ] Resolve, edit without changing status, then reopen. Check the timestamp at each step.
- [ ] Search a phrase and literal punctuation. Combine all four filters. Clear them and verify both sort directions and multiple pages with 11 or more records.
- [ ] Cancel a deletion, then confirm deletion of a disposable record in an isolated database. Recheck counts.
- [ ] Confirm the second user sees no first-user records or statistics. Check GET, PATCH and DELETE of a foreign ID return 404.
- [ ] Check loading and error recovery with the API temporarily stopped. Test token expiry and logout.
- [ ] Navigate using Tab, Enter and Escape. Check the drawer and forms on a phone.
- [ ] Review the authenticated API flow and explain why owner filtering must happen on the server.

## Reproduce screenshots

Use a separate local QA account without personal data. Create issues with distinct statuses and priorities. Capture the dashboard, issue list and signed-out page at desktop width. At 390 × 844 capture a full-page mobile dashboard after charts render. Save JPEGs in docs/screenshots. Check for credentials, personal email addresses, tokens, tabs and unrelated windows before committing.

## GitHub submission

The original workspace has a Git repository only inside client. Adding that folder directly to a new root repository can produce a gitlink and leave reviewers without the React source. Preserve its history before organizing the root. For this original layout only, the following optional commands move the nested Git metadata to a unique backup outside the project. They leave the working files in place. Skip them if the root is already a repository.

```sh
git -C client status --short
backup=$(mktemp -d "$HOME/devtrack-history.XXXXXX")
echo "$backup"
mv client/.git "$backup/client.git"
git init -b main
git check-ignore server/.env client/.env
```

Keep the backup private. To access the original history, use `git --git-dir="$backup/client.git" log --oneline`. The new root will have its own history.

Recommended commit sequence, after reviewing each staged diff with `git diff --cached`.

1. Stage .gitignore, .env.example and server except tests. Commit **Implement authenticated issue API and dashboard statistics**.
2. Stage server/tests. Commit **Cover API validation, ownership and issue lifecycle with Supertest**.
3. Stage client including the client lockfile. Commit **Build responsive React workspace and workflow tests**.
4. Stage README.md and docs after completing the AI record. Commit **Document setup, architecture, verification and development evidence**.

- [ ] Complete three to five real Code0 activities and the personal verification fields.
- [ ] Check `git ls-files --stage client/src/App.js` shows a regular file and `git ls-files --stage client` contains no mode 160000 entry.
- [ ] Check both package-lock.json and both application .env.example files are tracked. Verify `git ls-files server/.env client/.env` is empty.
- [ ] Review staged files, screenshots and history for secrets or generated artifacts. Run `git diff --cached --check`.
- [ ] Create an empty GitHub repository with the assessment's intended visibility. Add its actual URL with `git remote add origin <repository-url>`, review `git remote -v`, then run `git push -u origin main` when ready.
- [ ] Check the README, Mermaid diagram, screenshots and both source directories on GitHub. Verify a fresh clone runs and reviewers have access before submitting the URL.
