# Code0 development record

**Assessment evidence pending.** CodeZero 2.3.2 was installed and opened in VS Code. Its sidebar reported no connected repositories and offered to add a repository to the team's graph. The chat composer could not be accessed through the available editor controls. No repository was shared, no prompt was confirmed sent and no Code0 response was verified. Codex development and test results are documented separately in [testing](testing.md).

The three prompts below are proposed review activities. They are not a transcript. Run each in Code0, replace the proposal with the exact submitted prompt, summarize the actual suggestion and record what changed. Personal verification must be filled in by the developer after independent review. Do not paste credentials, environment files or tokens.

## 1. Ownership and API input review

**Proposed prompt**

> Review a private Express and Mongoose issue tracker. Every issue has an immutable createdBy reference. How should I scope list, single-record, update, delete and dashboard queries? Suggest two negative Supertest cases and explain the expected status codes. Do not edit files.

- Candidate files — server/controllers/issueController.js, server/middleware/validate.js, server/tests/api.test.js
- Reason for review — a valid token identifies a user but cannot grant access to other owners' documents.
- Actual prompt and Code0 suggestions — pending
- Files affected and reasoning for accepted or rejected changes — pending
- Independent developer verification — pending
- Final outcome — pending

## 2. Resolution and concurrent edits

**Proposed prompt**

> Review the lifecycle of a Mongoose issue with Open, In Progress and Resolved statuses. When should resolvedAt change on create, update, repeated resolution and reopening? Explain one concurrency failure and propose a regression test. Do not edit files.

- Candidate files — server/models/Issue.js, server/controllers/issueController.js, server/tests/api.test.js
- Reason for review — unrelated edits must preserve a meaningful resolution date.
- Actual prompt and Code0 suggestions — pending
- Files affected and reasoning for accepted or rejected changes — pending
- Independent developer verification — pending
- Final outcome — pending

## 3. React edit regression

**Proposed prompt**

> A React Router detail route and edit route render the same component with the same ID. PATCH succeeds but the old title stays visible until reload. Compare remounting via a route key with invalidating the fetched data, and propose a React Testing Library regression test. Do not edit files.

- Candidate files — client/src/App.js, client/src/pages/Issue.js, client/src/pages/IssueForm.js, client/src/App.test.js
- Reason for review — the browser showed stale data after a successful API write. Compare the suggestion with the implemented regression fix.
- Actual prompt and Code0 suggestions — pending
- Files affected and reasoning for accepted or rejected changes — pending
- Independent developer verification — pending
- Final outcome — pending
