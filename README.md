# DevTrack – Developer Bug & Incident Tracking System

DevTrack is a MERN application for recording software problems, prioritizing work and tracking resolution. Small teams can lose incident details across messages and informal lists. This assessment project gives each developer a private queue with searchable reports, lifecycle timestamps and a dashboard calculated from their records.

## Workflows and objectives

1. Register or sign in. A new account starts with an empty dashboard.
2. Choose **New issue**, describe the behavior and select a type, priority, environment and status. The API assigns a permanent issue key.
3. Use **All issues** to search titles, descriptions or keys. Combine filters, sort by urgency or creation date, and page through results. Filters live in the URL.
4. Open a report to edit it or change its status. Resolving records a timestamp. Reopening clears it. Deletion requires confirmation in the UI.
5. Review counts, unresolved critical issues, resolution rate, status and priority distributions, and the five most recently created issues. Select a status total to open its queue.

## Architecture and stack

```mermaid
flowchart LR
  UI[React pages and React Router] --> Auth[Auth context]
  UI --> API[Axios service]
  Auth --> API
  API -->|JSON and bearer JWT| HTTP[Express routes]
  HTTP --> Guard[Authentication and validation]
  Guard --> C[Controllers]
  C --> M[Mongoose models]
  M --> DB[(MongoDB)]
  C -->|Scoped statistics| Charts[Recharts dashboard]
```

The existing Create React App configuration builds React 19, React Router 7, Axios, Lucide React, Recharts and CSS. The ES module API uses Node, Express 5, Mongoose, bcryptjs, jsonwebtoken, express-validator, dotenv, cors, Helmet and express-rate-limit. Node's test runner and Supertest cover the API. Jest and React Testing Library cover the UI. See [architecture decisions](docs/architecture.md).

```text
devtrack/
├── README.md
├── client/
│   ├── public/                 index.html, mark.svg, robots.txt
│   ├── src/
│   │   ├── components/         Layout, feedback, issue table and badges
│   │   ├── context/            Auth provider
│   │   ├── pages/              SignIn, Dashboard, Issues, Issue, IssueForm
│   │   ├── services/           Axios API and session handling
│   │   └── App.js, index.js, CSS, App.test.js, setupTests.js
│   └── .env.example, package.json, package-lock.json, README.md
├── server/
│   ├── index.js, app.js        startup and Express factory
│   ├── config/, models/        connection, User and Issue
│   ├── middleware/             authentication, validation and errors
│   ├── routes/, controllers/   HTTP endpoints and business rules
│   ├── tests/                  API integration suite
│   └── .env.example, package.json, package-lock.json
└── docs/
    ├── architecture.md, api.md, testing.md, code0-usage.md
    ├── code0-evidence/           CodeZero prompts, reviews and debugging screenshots
    └── screenshots/
```

## Database schema

| Collection | Fields and constraints |
|---|---|
| users | ObjectId, name, unique normalized email, bcrypt password hash excluded from JSON, createdAt, updatedAt |
| issues | ObjectId, unique immutable issueKey, title, description, type, priority, status, environment, immutable createdBy → users._id, nullable resolvedAt, createdAt, updatedAt |

Indexes support unique email and issue keys, per-owner date ordering, and owner/status/priority queries. The [API reference](docs/api.md) gives field limits, enum values and request examples.

## Run locally

Use Node 22.13+ or a newer compatible release, npm, and MongoDB. The verified setup used Node 26.3.0, npm 12.0.2 and MongoDB 8.3.4 on macOS. For local development start MongoDB on 127.0.0.1 port 27017. Atlas also works through a connection URI with a database name, an authorized database user and an allowed client IP. Integration tests require local MongoDB even when the app uses Atlas.

From the project root, install the locked dependencies and create missing configuration files. The copy commands preserve existing settings.

```sh
npm ci --prefix server
npm ci --prefix client
cp -n server/.env.example server/.env
cp -n client/.env.example client/.env
openssl rand -hex 48
```

Paste the random output into JWT_SECRET in server/.env. Keep it private. Use the following local values or substitute your Atlas URI.

```dotenv
PORT=5001
NODE_ENV=development
MONGO_URI=mongodb://127.0.0.1:27017/devtrack
JWT_SECRET=
JWT_EXPIRES_IN=1d
CLIENT_URL=http://localhost:3000
```

The blank secret above is intentionally invalid. Supply at least 32 random characters. Set client/.env to `REACT_APP_API_URL=http://localhost:5001/api`. Browser variables are public. Restart the relevant process after changes.

In terminal one, from the project root, run the API with automatic restart.

```sh
npm run dev --prefix server
```

Use `npm start --prefix server` for normal startup. MongoDB and indexes must be ready before HTTP starts. Check [health](http://localhost:5001/api/health). In a second terminal run the client.

```sh
npm start --prefix client
```

Open [DevTrack](http://localhost:3000). Use the exact configured origin. When deploying, serve client/build over HTTPS and send unmatched browser routes to index.html. Keep the development server private.

## REST API

All paths below use the /api prefix. Only health, registration and login are public.

| Method | Path | Result |
|---|---|---|
| GET | /health | Process health |
| POST | /auth/register | User and token, 201 |
| POST | /auth/login | User and token |
| GET | /auth/me | Current user |
| GET | /issues | Filtered page and totals |
| POST | /issues | Created issue, 201 |
| GET | /issues/:id | Owned issue |
| PATCH | /issues/:id | Updated issue |
| DELETE | /issues/:id | Confirmation |
| GET | /stats | Counts, distributions, rate and recent records |

## Verification

```sh
npm test --prefix server
CI=true npm test --prefix client -- --watchAll=false --runInBand
npm run build --prefix client
```

The December 15, 2026 run passed 20 API tests and 11 UI tests. The production build compiled successfully. See [test isolation, results and manual checklist](docs/testing.md) and [API testing](docs/api.md).

## Screenshots

These captures show a local QA account populated through the UI. New users see their own data.

![Dashboard with four QA issues](docs/screenshots/dashboard.jpg)

[Issue list](docs/screenshots/issues.jpg) · [Mobile dashboard](docs/screenshots/mobile.jpg) · [Sign in](docs/screenshots/login.jpg)

## Security and known limitations

- Each query uses the authenticated owner. A missing or foreign issue returns 404. Passwords are hashed with bcrypt cost 12. Validation rejects unknown write fields and unsafe query shapes.
- Tokens live in sessionStorage and are cleared on sign-out or a matching HTTP 401 response. Same-origin injected JavaScript could read them. A copied token remains valid until expiry. Use HTTPS, a restrictive frontend content security policy and short lifetimes for deployment.
- The authentication limit is per process. Deployments with multiple nodes need a shared limiter and carefully configured proxy trust.
- There is no shared team queue, assignment, password recovery or audit trail. Literal substring search and computed priority sorting suit smaller queues. Future improvements include indexed search, team roles and session revocation.
- The retained CRA toolchain has unresolved npm advisories. See [testing notes](docs/testing.md) before deployment.

## AI-assisted development and submission

Codex assisted with implementation, tests and browser verification. A live edit exposed stale issue details after a successful save. Separating the edit route's component identity fixed it, and a regression test now checks the immediate result. The [Code0 development record](docs/code0-usage.md) links three reviews and ten original screenshots. It covers API security, session recovery and MongoDB query design, including a partial cookie migration that failed integration tests and was deferred. Personal developer verification is pending. Follow the [submission checklist](docs/testing.md#github-submission) before publishing.
