const HOSTS = ["github.com", "gitlab.com", "bitbucket.org"];

const parse = (value: string) => {
  try {
    const url = new URL(value.trim());
    // Anything else, such as "javascript:", would run when a mentor clicks it.
    return url.protocol === "https:" || url.protocol === "http:" ? url : null;
  } catch {
    return null;
  }
};

export const isWebAddress = (value: string) => parse(value) !== null;

/** The plain address of the repository a link points to, so one repository has only one address. */
export const readRepo = (value: string): string | null => {
  const url = parse(value);
  if (!url || url.username || url.password || url.port) return null;
  const host = url.hostname.replace(/^www\./, "");
  if (!HOSTS.includes(host)) return null;

  let parts = url.pathname.split("/").filter(Boolean);
  // GitLab allows groups inside groups and marks the end of the repository with "-".
  if (host === "gitlab.com") parts = parts.includes("-") ? parts.slice(0, parts.indexOf("-")) : parts;
  else parts = parts.slice(0, 2);

  const name = parts.pop()?.replace(/\.git$/i, "");
  return name && parts.length > 0 ? `https://${host}/${[...parts, name].join("/")}` : null;
};
