/**
 * The database the tests may empty. It is never the one in .env, which can hold real projects:
 * it has to be on this computer and its name has to end in "_test".
 */
export const testDatabase = () => {
  const address =
    process.env.TEST_DATABASE_URL ??
    "postgresql://project_app:project_app_password@localhost:5432/project_review_test";
  const { hostname, pathname } = new URL(address);
  if (!["localhost", "127.0.0.1"].includes(hostname) || !pathname.endsWith("_test"))
    throw new Error('TEST_DATABASE_URL must be on localhost, with a name that ends in "_test".');
  return address;
};
