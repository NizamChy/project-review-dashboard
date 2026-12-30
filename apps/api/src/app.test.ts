import type { Role } from "@prisma/client";
import request from "supertest";
import { afterAll, beforeEach, expect, test } from "vitest";
import { createApp } from "./app";
import { prisma } from "./lib/prisma";
import { issueToken } from "./middleware/auth";

let app: ReturnType<typeof createApp>;

beforeEach(async () => {
  await prisma.user.deleteMany(); // Their projects go with them.
  app = createApp(); // With fresh rate limits.
});
afterAll(() => prisma.$disconnect());

const DESCRIPTION = "A small program that counts the words in a text.";
const project = (repo = "engine", more = {}) => ({
  name: "Word counter",
  repoUrl: `https://github.com/ada/${repo}`,
  description: DESCRIPTION,
  ...more,
});

const person = async (name: string, role: Role = "STUDENT") => {
  const user = await prisma.user.create({
    data: { name, email: `${name.toLowerCase()}@example.com`, passwordHash: "-", role },
  });
  const token = `Bearer ${issueToken(user)}`;
  return {
    get: (path: string) => request(app).get(`/api${path}`).set("Authorization", token),
    post: (path: string, body: object) =>
      request(app).post(`/api${path}`).set("Authorization", token).send(body),
    patch: (path: string, body: object) =>
      request(app).patch(`/api${path}`).set("Authorization", token).send(body),
  };
};

const ACCOUNT = { name: "Ada", email: "Ada@Example.com", password: "engine-1843" };

test("a new student can sign up, then log in", async () => {
  const signup = await request(app).post("/api/auth/signup").send(ACCOUNT).expect(201);
  expect(signup.body.user).toMatchObject({ name: "Ada", email: "ada@example.com", role: "STUDENT" });
  const login = await request(app)
    .post("/api/auth/login")
    .send({ email: "ADA@example.com", password: ACCOUNT.password })
    .expect(200);
  await request(app).get("/api/auth/me").set("Authorization", `Bearer ${login.body.token}`).expect(200);
  await request(app).post("/api/auth/login").send({ email: ACCOUNT.email, password: "wrong" }).expect(401);
});

test("nobody can sign up as a mentor", async () => {
  const { body } = await request(app)
    .post("/api/auth/signup")
    .send({ ...ACCOUNT, role: "MENTOR" })
    .expect(201);
  expect(body.user.role).toBe("STUDENT");
});

test("one email makes one account, even when it is sent twice at once", async () => {
  const send = () => request(app).post("/api/auth/signup").send(ACCOUNT);
  const answers = await Promise.all([send(), send()]);
  expect(answers.map(({ status }) => status).sort()).toEqual([201, 409]);
});

test("a student hands in a project and sees it in their own list only", async () => {
  const [ada, bob] = [await person("Ada"), await person("Bob")];
  const { body } = await ada
    .post("/projects", project("engine.git", { liveUrl: "https://ada.example" }))
    .expect(201);
  expect(body.project).toMatchObject({ status: "PENDING", repoUrl: "https://github.com/ada/engine" });
  expect((await ada.get("/projects/mine")).body.projects).toHaveLength(1);
  expect((await bob.get("/projects/mine")).body.projects).toEqual([]);
});

test.each([
  ["repoUrl", { repoUrl: "javascript://github.com/a/b" }],
  ["repoUrl", { repoUrl: "https://github.com/ada" }],
  ["liveUrl", { liveUrl: "javascript:alert(1)" }],
  ["description", { description: "Too short" }],
  ["name", { name: " a " }],
])("a wrong %s is refused and named", async (field, wrong) => {
  const ada = await person("Ada");
  const { body } = await ada.post("/projects", project("engine", wrong)).expect(400);
  expect(Object.keys(body.errors)).toEqual([field]);
});

test("a repository is handed in once, however its link is written", async () => {
  const [ada, bob] = [await person("Ada"), await person("Bob")];
  await ada.post("/projects", project("engine")).expect(201);
  await bob.post("/projects", project("Engine.git")).expect(409);
  await ada.post("/projects", project("engine/tree/main")).expect(409);
});

test("a rejected project can be handed in again by its student, and keeps the mentor's note", async () => {
  const [ada, bob, mentor] = [await person("Ada"), await person("Bob"), await person("Mina", "MENTOR")];
  const { id } = (await ada.post("/projects", project())).body.project;
  await mentor
    .patch(`/projects/${id}/review`, { status: "REJECTED", reviewNote: "Add a README." })
    .expect(200);
  await bob.post("/projects", project()).expect(409);
  const again = await ada.post("/projects", project("engine", { name: "Word counter 2" })).expect(200);
  expect(again.body.project).toMatchObject({
    id,
    name: "Word counter 2",
    status: "PENDING",
    reviewNote: "Add a README.",
  });
  await ada.post("/projects", project()).expect(409);
});

test("an approved project cannot be handed in again", async () => {
  const [ada, mentor] = [await person("Ada"), await person("Mina", "MENTOR")];
  const { id } = (await ada.post("/projects", project())).body.project;
  await mentor.patch(`/projects/${id}/review`, { status: "APPROVED" }).expect(200);
  await ada.post("/projects", project()).expect(409);
});

test("of two reviews at the same moment, only one counts", async () => {
  const [ada, mentor] = [await person("Ada"), await person("Mina", "MENTOR")];
  const { id } = (await ada.post("/projects", project())).body.project;
  const answers = await Promise.all([
    mentor.patch(`/projects/${id}/review`, { status: "APPROVED" }),
    mentor.patch(`/projects/${id}/review`, { status: "REJECTED", reviewNote: "No tests." }),
  ]);
  expect(answers.map(({ status }) => status).sort()).toEqual([200, 409]);
});

test("a rejection needs a note, and the project has to exist", async () => {
  const [ada, mentor] = [await person("Ada"), await person("Mina", "MENTOR")];
  const { id } = (await ada.post("/projects", project())).body.project;
  await mentor.patch(`/projects/${id}/review`, { status: "REJECTED", reviewNote: "  " }).expect(400);
  await mentor.patch("/projects/gone/review", { status: "APPROVED" }).expect(404);
});

test("the mentor's list shows who made a project but not their email", async () => {
  const [ada, mentor] = [await person("Ada"), await person("Mina", "MENTOR")];
  await ada.post("/projects", project());
  const answer = await mentor.get("/projects").expect(200);
  expect(answer.body.projects[0].student).toEqual({ name: "Ada" });
  expect(answer.text).not.toContain("@example.com");
});

test("the waiting list starts with the oldest, the other lists with the newest", async () => {
  const [ada, mentor] = [await person("Ada"), await person("Mina", "MENTOR")];
  for (const repo of ["one", "two", "three"])
    await ada.post("/projects", project(repo, { name: `Project ${repo}` }));
  const names = async (query: string) =>
    (await mentor.get(`/projects?${query}`).expect(200)).body.projects.map(
      (item: { name: string }) => item.name,
    );
  expect(await names("status=PENDING&limit=2")).toEqual(["Project one", "Project two"]);
  expect(await names("status=PENDING&limit=2&page=2")).toEqual(["Project three"]);
  expect(await names("")).toEqual(["Project three", "Project two", "Project one"]);
  await mentor.get("/projects?status=LOST").expect(400);
  expect((await mentor.get("/projects/stats")).body.stats).toEqual({
    total: 3,
    pending: 3,
    approved: 0,
    rejected: 0,
  });
});

test("students cannot do a mentor's work, and strangers cannot do anything", async () => {
  const ada = await person("Ada");
  const { id } = (await ada.post("/projects", project())).body.project;
  await ada.get("/projects").expect(403);
  await ada.get("/projects/stats").expect(403);
  await ada.patch(`/projects/${id}/review`, { status: "APPROVED" }).expect(403);
  await request(app).get("/api/projects/mine").expect(401);
  await request(app).get("/api/projects/mine").set("Authorization", "Bearer nonsense").expect(401);
});

test("broken requests get a clear answer", async () => {
  await request(app)
    .post("/api/auth/login")
    .set("Content-Type", "application/json")
    .send("{oops")
    .expect(400);
  await request(app).get("/api/nothing").expect(404);
  await request(app).get("/api/health").expect(200, { status: "ok" });
});

test("the submission limit counts each visitor apart", async () => {
  const ada = await person("Ada");
  const send = (address: string) => ada.post("/projects", {}).set("CF-Connecting-IP", address);
  for (let count = 0; count < 10; count++) await send("203.0.113.1").expect(400);
  await send("203.0.113.1").expect(429);
  await send("203.0.113.2").expect(400);
});
