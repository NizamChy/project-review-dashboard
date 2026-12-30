/**
 * Lets the API wait half a minute for the database. Neon puts an unused database to sleep, and
 * Prisma's own limit of 5 seconds is too short for it to wake up.
 */
export const withPatience = (address: string) => {
  const url = new URL(address);
  for (const limit of ["connect_timeout", "pool_timeout"])
    if (!url.searchParams.has(limit)) url.searchParams.set(limit, "30");
  return url.toString();
};
