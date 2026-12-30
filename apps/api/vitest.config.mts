import { defineConfig } from "vitest/config";
import { testDatabase } from "./test/database.mts";

export default defineConfig({
  test: {
    include: ["src/**/*.test.ts"],
    globalSetup: "./test/setup.mts",
    env: { DATABASE_URL: testDatabase(), JWT_SECRET: "only-for-tests-only-for-tests-only", NODE_ENV: "test" },
  },
});
