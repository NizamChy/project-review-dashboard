import { execSync } from "node:child_process";
import { testDatabase } from "./database.mts";

/** Creates the test database if needed and brings its tables up to date. */
export default () => {
  execSync("npx prisma migrate deploy", {
    env: { ...process.env, DATABASE_URL: testDatabase() },
    stdio: "pipe",
  });
};
