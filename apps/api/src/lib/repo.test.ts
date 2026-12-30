import { expect, test } from "vitest";
import { isWebAddress, readRepo } from "./repo";

test.each([
  ["https://github.com/Ada/Engine", "https://github.com/Ada/Engine"],
  ["http://www.github.com/Ada/Engine.git", "https://github.com/Ada/Engine"],
  ["https://github.com/Ada/Engine/tree/main/src?tab=readme#top", "https://github.com/Ada/Engine"],
  [" https://GitHub.com/Ada/Engine/ ", "https://github.com/Ada/Engine"],
  ["https://gitlab.com/group/sub/tool/-/tree/main", "https://gitlab.com/group/sub/tool"],
  ["https://bitbucket.org/team/tool/src/main", "https://bitbucket.org/team/tool"],
])("%s is the repository %s", (typed, clean) => expect(readRepo(typed)).toBe(clean));

test.each([
  "javascript://github.com/a/b",
  "https://github.com/Ada",
  "https://github.com",
  "https://github.com.evil.com/a/b",
  "https://user:secret@github.com/a/b",
  "https://github.com/a/.git",
  "https://example.com/a/b",
  "not a link",
])("%s is not a repository", (typed) => expect(readRepo(typed)).toBeNull());

test("a live link must be a web address", () => {
  expect(isWebAddress("https://my-app.example")).toBe(true);
  expect(isWebAddress("javascript:alert(1)")).toBe(false);
  expect(isWebAddress("data:text/html,hi")).toBe(false);
  expect(isWebAddress("my-app")).toBe(false);
});
