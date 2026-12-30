const API_URL = process.env.NEXT_PUBLIC_API_URL ?? "http://localhost:4000/api";
const TOKEN = "pr_token";
const USER = "pr_user";

export interface User {
  name: string;
  role: "STUDENT" | "MENTOR";
}

export class ApiError extends Error {
  constructor(
    message: string,
    /** What is wrong with each answer of a form. */
    readonly fields: Record<string, string[]> = {},
  ) {
    super(message);
  }
}

export const homeOf = (user: User) => (user.role === "MENTOR" ? "/dashboard" : "/submit");

export const readUser = (): User | null => {
  try {
    const user = JSON.parse(localStorage.getItem(USER) ?? "null");
    return localStorage.getItem(TOKEN) && typeof user?.name === "string" ? user : null;
  } catch {
    return null;
  }
};

const forgetUser = () => {
  localStorage.removeItem(TOKEN);
  localStorage.removeItem(USER);
};

export const logOut = () => {
  forgetUser();
  window.location.assign("/login");
};

export async function api<T>(path: string, method = "GET", body?: unknown): Promise<T> {
  const token = path.startsWith("/auth/") ? null : localStorage.getItem(TOKEN);
  const response = await fetch(API_URL + path, {
    method,
    headers: {
      ...(body ? { "Content-Type": "application/json" } : {}),
      ...(token ? { Authorization: `Bearer ${token}` } : {}),
    },
    body: body ? JSON.stringify(body) : undefined,
    cache: "no-store",
  }).catch(() => {
    throw new ApiError("The server cannot be reached. Check your connection and try again.");
  });
  const data = await response.json().catch(() => ({}));
  if (response.ok) return data;
  if (response.status === 401 && token) {
    forgetUser();
    window.location.assign("/login?ended");
  }
  throw new ApiError(data.message ?? "Something went wrong on the server. Try again.", data.errors);
}

export const enter = async (path: "/auth/login" | "/auth/signup", answers: object) => {
  const { token, user } = await api<{ token: string; user: User }>(path, "POST", answers);
  localStorage.setItem(TOKEN, token);
  localStorage.setItem(USER, JSON.stringify(user));
  return user;
};

/** The server sleeps when nobody uses it. This wakes it while someone is still typing. */
export const wakeServer = () => void fetch(`${API_URL}/health`).catch(() => {});

export const messageOf = (error: unknown) =>
  error instanceof Error ? error.message : "Something went wrong. Try again.";
