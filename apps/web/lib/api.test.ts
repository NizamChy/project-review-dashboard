import { beforeEach, expect, test, vi } from "vitest";
import { api, ApiError, enter, readUser } from "./api";
import { day, isWebAddress } from "./projects";

const stored = new Map<string, string>();
const assign = vi.fn();
const fetchMock = vi.fn();
const answer = (status: number, body: unknown) =>
  fetchMock.mockResolvedValueOnce(
    new Response(typeof body === "string" ? body : JSON.stringify(body), { status }),
  );

beforeEach(() => {
  stored.clear();
  assign.mockReset();
  fetchMock.mockReset();
  vi.stubGlobal("fetch", fetchMock);
  vi.stubGlobal("window", { location: { assign } });
  vi.stubGlobal("localStorage", {
    getItem: (key: string) => stored.get(key) ?? null,
    setItem: (key: string, value: string) => stored.set(key, value),
    removeItem: (key: string) => stored.delete(key),
  });
});

const ADA = { name: "Ada", role: "STUDENT" };

test("logging in is remembered and sent with later requests", async () => {
  answer(200, { token: "t1", user: ADA });
  await enter("/auth/login", {});
  expect(readUser()).toEqual(ADA);
  answer(200, { projects: [] });
  await api("/projects/mine");
  expect(fetchMock.mock.lastCall?.[1].headers.Authorization).toBe("Bearer t1");
});

test("an ended session logs out and goes to the login page", async () => {
  stored.set("pr_token", "old").set("pr_user", JSON.stringify(ADA));
  answer(401, { message: "Your session has ended." });
  await expect(api("/projects/mine")).rejects.toThrow("ended");
  expect(readUser()).toBeNull();
  expect(assign).toHaveBeenCalledWith("/login?ended");
});

test("a wrong password stays on the page", async () => {
  stored.set("pr_token", "old");
  answer(401, { message: "The email or password is wrong." });
  await expect(enter("/auth/login", {})).rejects.toThrow("wrong");
  expect(assign).not.toHaveBeenCalled();
});

test("the errors of a form come with their fields", async () => {
  answer(400, { message: "Some answers need a change.", errors: { name: ["Too short"] } });
  const error = await api("/projects", "POST", {}).catch((reason: ApiError) => reason);
  expect(error).toBeInstanceOf(ApiError);
  expect((error as ApiError).fields).toEqual({ name: ["Too short"] });
});

test("no connection and answers that are not JSON are explained", async () => {
  fetchMock.mockRejectedValueOnce(new TypeError("Failed to fetch"));
  await expect(api("/projects")).rejects.toThrow("cannot be reached");
  answer(502, "<html>Bad gateway</html>");
  await expect(api("/projects")).rejects.toThrow("Something went wrong on the server");
});

test("a damaged saved user counts as logged out", () => {
  stored.set("pr_token", "t").set("pr_user", "{oops");
  expect(readUser()).toBeNull();
});

test("only web addresses become links", () => {
  expect(isWebAddress("https://ada.example")).toBe(true);
  expect(isWebAddress("javascript:alert(1)")).toBe(false);
  expect(isWebAddress(null)).toBe(false);
});

test("dates are short and clear", () => expect(day("2026-12-30T12:00:00Z")).toBe("30 Dec 2026"));
