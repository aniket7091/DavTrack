import { test, before, after } from "node:test";
import assert from "node:assert/strict";
import { randomUUID } from "node:crypto";
import mongoose from "mongoose";
import jwt from "jsonwebtoken";
import request from "supertest";
import { connectDB } from "../config/db.js";
import { createApp } from "../app.js";
import User from "../models/User.js";

const database = "devtrack_test_" + randomUUID().replaceAll("-", "");
process.env.JWT_SECRET = randomUUID();
process.env.JWT_EXPIRES_IN = "1h";
process.env.CLIENT_URL = "http://localhost:3000";
const api = request(createApp());
const user = {
  name: "Test User",
  email: "User@example.org",
  password: randomUUID(),
};
const issue = {
  title: "Export [CSV]",
  description: "Timeout during download",
  priority: "Critical",
  type: "Incident",
  environment: "Production",
};
let token, id, other;
const call = (method, path = "/issues", key = token) =>
  api[method]("/api" + path).auth(key, { type: "bearer" });
before(async () => {
  await connectDB("mongodb://127.0.0.1:27017/" + database);
});
after(async () => {
  try {
    if (
      mongoose.connection.readyState === 1 &&
      mongoose.connection.name === database
    )
      await mongoose.connection.dropDatabase();
  } finally {
    await mongoose.disconnect();
  }
});
test("health, headers and CORS", async () => {
  await api
    .get("/api/health")
    .expect(200)
    .expect("X-Content-Type-Options", "nosniff");
  await api
    .get("/api/health")
    .set("Origin", "https://invalid.example")
    .expect(403);
});
test("only an HTTP(S) frontend origin is accepted", async () => {
  const original = process.env.CLIENT_URL;
  try {
    for (const invalid of [
      "file:///",
      "https://example.org/path",
      "https://user@example.org",
    ]) {
      process.env.CLIENT_URL = invalid;
      assert.throws(() => createApp(), /CLIENT_URL/);
    }
  } finally {
    process.env.CLIENT_URL = original;
  }
  await api
    .get("/api/health")
    .set("Origin", original)
    .expect("Access-Control-Allow-Origin", original)
    .expect(200);
});
test("register, hash password and normalize email", async () => {
  const {
    body: { data },
  } = await api.post("/api/auth/register").send(user).expect(201);
  assert.equal(data.user.email, user.email.toLowerCase());
  assert.ok(!data.user.password);
  assert.match(
    (await User.findById(data.user._id).select("+password")).password,
    /^\$2/,
  );
  assert.ok(data.token, "The client requires a bearer token in data.token");
  token = data.token;
});
test("case-insensitive duplicate", async () => {
  await api
    .post("/api/auth/register")
    .send({ ...user, email: user.email.toLowerCase() })
    .expect(409);
});
test("login and profile exclude password", async () => {
  const {
    body: { data },
  } = await api
    .post("/api/auth/login")
    .send({ email: user.email, password: user.password })
    .expect(200);
  assert.ok(data.token, "The client requires a bearer token in data.token");
  token = data.token;
  assert.ok(!data.user.password);
  const profile = await call("get", "/auth/me").expect(200);
  assert.equal(profile.body.data.name, user.name);
  assert.ok(!profile.body.data.password);
});
test("incorrect and invalid passwords", async () => {
  await api
    .post("/api/auth/login")
    .send({ email: user.email, password: "wrong-pass" })
    .expect(401);
  for (const password of ["short", "x".repeat(73)])
    await api
      .post("/api/auth/register")
      .send({ ...user, password })
      .expect(400);
});
test("missing, malformed and expired credentials", async () => {
  await api.get("/api/issues").expect(401);
  await call("get", "/stats", "bad").expect(401);
  await call(
    "get",
    "/auth/me",
    jwt.sign({}, process.env.JWT_SECRET, { expiresIn: -1 }),
  ).expect(401);
});
test("empty statistics", async () =>
  assert.equal((await call("get", "/stats")).body.data.resolutionRate, 0));
test("create and apply defaults", async () => {
  const {
    body: { data },
  } = await call("post").send(issue).expect(201);
  assert.match(data.issueKey, /^DT-[A-F0-9]{10}$/);
  assert.equal(data.status, "Open");
  id = "/issues/" + data._id;
});
test("reject malformed data, mass assignment and query operators", async () => {
  for (const invalid of [
    { title: " " },
    { description: {} },
    { priority: "urgent" },
    { createdBy: new mongoose.Types.ObjectId() },
    { resolvedAt: null },
  ])
    await call("post")
      .send({ ...issue, ...invalid })
      .expect(400);
  await call("patch", id).send({ issueKey: "DT-1" }).expect(400);
  for (const q of [
    "status[$ne]=x",
    "limit=101",
    "page=-1",
    "search=x&search=y",
    "sort=title",
  ])
    await call("get", "/issues?" + q).expect(400);
  await call("post")
    .send({ title: "x".repeat(45000) })
    .expect(413);
});
test("only owner can read, change, or delete", async () => {
  other = (
    await api
      .post("/api/auth/register")
      .send({ ...user, email: "second@example.org" })
      .expect(201)
  ).body.data.token;
  for (const method of ["get", "patch", "delete"])
    await call(method, id, other).send({ title: "changed" }).expect(404);
  assert.equal((await call("get", "/issues", other)).body.data.total, 0);
  assert.equal((await call("get", "/stats", other)).body.data.total, 0);
  assert.equal((await call("get", id)).body.data.title, issue.title);
});
test("invalid ID", async () => {
  await call("get", "/issues/bad").expect(400);
});
test("update priority and title", async () => {
  const updated = await call("patch", id)
    .send({ priority: "High", title: "CSV export [CSV]" })
    .expect(200);
  assert.equal(updated.body.data.priority, "High");
});
test("resolve, preserve timestamp and reopen", async () => {
  const patch = async (fields) =>
    (await call("patch", id).send(fields).expect(200)).body.data;
  const { resolvedAt } = await patch({ status: "Resolved" });
  assert.ok(Date.parse(resolvedAt));
  assert.equal((await patch({ priority: "Critical" })).resolvedAt, resolvedAt);
  assert.equal((await patch({ status: "Open" })).resolvedAt, null);
});
test("concurrent creation yields distinct keys", async () => {
  const rows = await Promise.all(
    ["In Progress", "Resolved"].map((status) =>
      call("post")
        .send({
          title: status,
          description: "Example",
          status,
          priority: status === "Resolved" ? "Critical" : "Low",
        })
        .expect(201),
    ),
  );
  assert.ok(rows[1].body.data.resolvedAt);
  assert.notEqual(rows[0].body.data.issueKey, rows[1].body.data.issueKey);
});
test("literal search and all facets", async () => {
  for (const search of ["[CSV]", "timeout", ".*"]) {
    const res = await call("get")
      .query({
        search,
        status: "Open",
        priority: "Critical",
        type: "Incident",
        environment: "Production",
      })
      .expect(200);
    assert.equal(res.body.data.total, search === ".*" ? 0 : 1);
  }
});
test("pagination, stable priority and date ordering", async () => {
  const page = async (query) =>
    (
      await call("get")
        .query({ limit: 1, ...query })
        .expect(200)
    ).body.data;
  const first = await page({ sort: "priority", order: "asc" });
  assert.equal(first.pages, 3);
  assert.equal(first.items[0].priority, "Low");
  assert.equal(
    (await page({ sort: "priority", order: "asc", page: 2 })).items[0].priority,
    "Critical",
  );
  assert.equal("/issues/" + (await page({ order: "asc" })).items[0]._id, id);
});
test("dashboard counts exclude resolved critical and other users", async () => {
  await call("post", "/issues", other).send(issue).expect(201);
  const stats = (await call("get", "/stats").expect(200)).body.data;
  assert.deepEqual(
    [
      stats.total,
      stats.open,
      stats.inProgress,
      stats.resolved,
      stats.criticalUnresolved,
      stats.resolutionRate,
      stats.byPriority.Critical,
      stats.byStatus.Open,
      stats.recent.length,
    ],
    [3, 1, 1, 1, 1, 33, 2, 1, 3],
  );
});
test("delete persists", async () => {
  await call("delete", id).expect(200);
  await call("get", id).expect(404);
  assert.equal((await call("get")).body.data.total, 2);
});
test("authentication rate limit", async () => {
  for (let i = 0; i < 30; i++) await api.post("/api/auth/login").send({});
  await api.post("/api/auth/login").send({}).expect(429);
});
