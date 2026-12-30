import { expect, test } from "vitest";
import { withPatience } from "./patience";

const wait = (address: string) => {
  const { searchParams } = new URL(withPatience(address));
  return [searchParams.get("connect_timeout"), searchParams.get("pool_timeout")];
};

test("the API waits long enough for a sleeping database", () => {
  expect(wait("postgresql://user:pass@db.example/app?sslmode=require")).toEqual(["30", "30"]);
});

test("the rest of the address, and a wait that was already chosen, stay as they are", () => {
  const address = "postgresql://user:p%40ss@db.example/app?sslmode=require&connect_timeout=15";
  expect(wait(address)).toEqual(["15", "30"]);
  expect(withPatience(address).startsWith(address)).toBe(true);
});
