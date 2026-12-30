import { useRouter } from "next/navigation";
import { useEffect, useMemo, useSyncExternalStore } from "react";
import { homeOf, readUser, type User } from "./api";

const never = () => () => {};

/** False while the page is still the one built ahead of time, which knows nothing about this browser. */
export const useInBrowser = () =>
  useSyncExternalStore(
    never,
    () => true,
    () => false,
  );

/** The logged in user of a page that is only for one role. Everyone else is sent to their own page. */
export const useUser = (role: User["role"]) => {
  const router = useRouter();
  const inBrowser = useInBrowser();
  const user = useMemo(() => (inBrowser ? readUser() : null), [inBrowser]);
  const allowed = user?.role === role;
  useEffect(() => {
    if (inBrowser && !allowed) router.replace(user ? homeOf(user) : "/login");
  }, [inBrowser, allowed, user, router]);
  return allowed ? user : null;
};
