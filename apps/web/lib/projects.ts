export type Status = "PENDING" | "APPROVED" | "REJECTED";

export interface Project {
  id: string;
  name: string;
  repoUrl: string;
  liveUrl: string | null;
  description: string;
  status: Status;
  reviewNote: string | null;
  reviewedAt: string | null;
  createdAt: string;
}

export interface MentorProject extends Project {
  student: { name: string };
}

export const STATUS_NAMES: Record<Status, string> = {
  PENDING: "Waiting",
  APPROVED: "Approved",
  REJECTED: "Rejected",
};

export const day = (date: string) =>
  new Date(date).toLocaleDateString("en-GB", { day: "numeric", month: "short", year: "numeric" });

/** Projects from before links were checked can hold anything, so only web addresses become links. */
export const isWebAddress = (link: string | null): link is string => /^https?:\/\//i.test(link ?? "");
