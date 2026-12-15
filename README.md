# DevTrack – Developer Bug & Incident Tracking System

DevTrack is a MERN application that gives each developer a private queue for bugs, incidents and improvements. Instead of searching through chat messages for the latest update, a developer can open one report to see its priority, affected environment, current status and resolution date.

[Setup](#setup-and-installation) · [Run locally](#run-the-application) · [Screenshots](#screenshots) · [Code0 experience](#ai-development-experience-with-code0) · [Tests](#verification)

## Features and functionality

1. Register or sign in. A new account starts with an empty dashboard.
2. Choose **New issue**, describe the behavior and select a type, priority, environment and status. The API assigns a permanent issue key.
3. Use **All issues** to search titles, descriptions or keys. Combine filters, sort by urgency or creation date, and page through results. Filters live in the URL.
4. Open a report to edit it or change its status. Resolving records a timestamp. Reopening clears it. Deletion requires confirmation in the UI.
5. Review counts, unresolved critical issues, resolution rate, status and priority distributions, and the five most recently created issues. Select a status total to open its queue.

## Technologies used

| Area | Technologies |
|---|---|
| Frontend | React 19, React Router 7, Context API, Axios, CSS, Lucide React, Recharts |
| Build tooling | Create React App, react-scripts |
| Backend | Node.js, Express 5, ES modules, dotenv |
| Data storage | MongoDB and Mongoose |
| Authentication and validation | JSON Web Tokens, bcryptjs, express-validator |
| API protection | Helmet, cors, express-rate-limit |
| Testing | Node.js test runner, Supertest, Jest, React Testing Library |

## Application architecture

```mermaid
flowchart LR
  UI[React pages and dashboard] <--> API[Axios client]
  Auth[React auth context] <--> API
  API <-->|JSON over HTTP| HTTP[Express routes]
  HTTP --> Guard[JWT and input validation]
  Guard --> C[Controllers]
  C --> M[Mongoose models]
  M <--> DB[(MongoDB)]
```

After sign-in, Axios includes the bearer token on protected requests. Express verifies the token and validates the input. Controllers use the authenticated user ID to scope issue queries and dashboard calculations. React renders the returned data in the issue table and Recharts dashboard.

The server waits for MongoDB and its indexes before accepting requests. See [architecture decisions](docs/architecture.md) for details on ownership, resolution timestamps and concurrent edits.

### Project structure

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

### Database schema

| Collection | Fields and constraints |
|---|---|
| users | ObjectId, name, unique normalized email, bcrypt password hash excluded from JSON, createdAt, updatedAt |
| issues | ObjectId, unique immutable issueKey, title, description, type, priority, status, environment, immutable createdBy → users._id, nullable resolvedAt, createdAt, updatedAt |

Indexes support unique email and issue keys, per-owner date ordering, and owner/status/priority queries. The [API reference](docs/api.md) gives field limits, enum values and request examples.

## Setup and installation

### Prerequisites

Use Node 22.13+ or a newer compatible release, npm, and MongoDB. The verified setup used Node 26.3.0, npm 12.0.2 and MongoDB 8.3.4 on macOS. For local development start MongoDB on 127.0.0.1 port 27017. Atlas also works through a connection URI with a database name, an authorized database user and an allowed client IP. Integration tests require local MongoDB even when the app uses Atlas.

### Install dependencies and configure the environment

Clone the repository or download and extract its ZIP. Open a terminal in the directory containing both `client/` and `server/`. Run these commands on macOS or Linux. The copy commands preserve existing settings.

```sh
npm ci --prefix server
npm ci --prefix client
cp -n server/.env.example server/.env
cp -n client/.env.example client/.env
openssl rand -hex 48
```

For a new installation, put the output of `openssl rand -hex 48` in `JWT_SECRET` in `server/.env`. Keep an existing secret if one is already configured. Use these local settings or substitute your Atlas URI.

```dotenv
PORT=5001
NODE_ENV=development
MONGO_URI=mongodb://127.0.0.1:27017/devtrack
JWT_SECRET=
JWT_EXPIRES_IN=1d
CLIENT_URL=http://localhost:3000
```

The blank secret above is intentionally invalid. Supply at least 32 random characters. Set client/.env to `REACT_APP_API_URL=http://localhost:5001/api`. Browser variables are public. Restart the relevant process after changes.

## Run the application

Start your local MongoDB service or confirm your Atlas connection is configured. Open two terminals in the project root.

**Terminal 1 — API with automatic restart**

```sh
npm run dev --prefix server
```

Check the [health endpoint](http://localhost:5001/api/health) for `"success": true`. To run without automatic restart, use `npm start --prefix server` instead. Run only one API process on port 5001.

**Terminal 2 — React client**

```sh
npm start --prefix client
```

Open [DevTrack](http://localhost:3000). Use the exact configured origin. When deploying, serve client/build over HTTPS and send unmatched browser routes to index.html. Keep the development server private.

### Try the main workflow

Register a test account and create a **Critical** issue with status **Open**. The dashboard should show one unresolved critical issue. Change its status to **Resolved** and check the resolution timestamp. With just that one issue, the resolution rate should now be 100%. Reopen it to clear the timestamp.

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

## AI development experience with Code0

I used the Code0 (CodeZero) extension in VS Code to review the Express API, debug a session problem and evaluate MongoDB queries. I asked for the reasoning behind suggested changes and followed up on the security recommendations. The most useful lesson was that a change to how the server returns a token also affects the browser and every API test that signs in.

### Three tasks where I used Code0

**1. Review API security and issue ownership**

I asked Code0 to review JWT authentication, password hashing, input validation and access to other users’ issues. I then asked it to implement stricter CORS rules, rate limiting and cookie-based authentication. The project kept the stricter origin checks and additional request limits. The cookie migration stopped partway through, leaving the client expecting a token in JSON. Thirteen of the original 19 API tests failed. Codex restored the bearer-token response and added checks for the token and allowed origin. All 20 API tests then passed.

[Security prompt](docs/code0-evidence/01-security-prompt.png) · [Recommendations](docs/code0-evidence/02-security-review.png) · [Implementation request](docs/code0-evidence/03-security-followup.png) · [Migration blocker](docs/code0-evidence/08-migration-blocker.png)

**2. Debug session loss during a temporary outage**

I asked Code0 why refreshing the page during a network failure signed the user out. It traced the issue to the profile request and found that the Axios error handler was losing the HTTP status. The revised client keeps the token on network failures and server errors, hides private content until verification succeeds, and clears the matching session on HTTP 401. Code0 added four regression tests covering network failure, HTTP 500, session expiry and successful restoration.

[Session prompt](docs/code0-evidence/04-session-prompt.png) · [Auth change](docs/code0-evidence/05-session-diff.png) · [Interceptor fix](docs/code0-evidence/06-interceptor-debugging.png) · [Test summary](docs/code0-evidence/09-session-results.png)

**3. Review MongoDB indexes and issue ordering**

I asked Code0 to examine pagination, priority sorting, search and dashboard aggregation. It clarified why an index ordered by owner, status and priority is less effective for a priority filter that skips status. The review also explained how sorting equal-priority issues newest first keeps the order predictable. The API guide now documents that behavior. The existing indexes and pagination limits remain unchanged because no measured workload justified changing them.

[Database prompt](docs/code0-evidence/07-database-prompt.png) · [Query review](docs/code0-evidence/10-database-review.png)

The [Code0 development record](docs/code0-usage.md) includes the full prompts, affected files and personal verification checklist. Codex also assisted with implementation, automated testing and browser checks. The automated results are recorded in the [testing guide](docs/testing.md). Personal verification remains pending.
