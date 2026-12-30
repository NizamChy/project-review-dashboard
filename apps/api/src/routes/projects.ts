import type { ProjectStatus } from "@prisma/client";
import { Router } from "express";
import { z } from "zod";
import { isDuplicate, prisma } from "../lib/prisma";
import { isWebAddress, readRepo } from "../lib/repo";
import { requireAuth, requireRole } from "../middleware/auth";

const router = Router();
router.use(requireAuth);

const submitSchema = z.object({
  name: z.string().trim().min(3, "Use at least 3 characters.").max(120),
  repoUrl: z
    .string()
    .trim()
    .max(500)
    .refine(readRepo, "Paste the link of a repository on GitHub, GitLab or Bitbucket."),
  liveUrl: z
    .string()
    .trim()
    .max(500)
    .refine((value) => !value || isWebAddress(value), "Start the link with https://")
    .optional(),
  description: z.string().trim().min(30, "Write at least 30 characters.").max(3000),
});

const reviewSchema = z
  .object({
    status: z.enum(["APPROVED", "REJECTED"]),
    reviewNote: z.string().trim().max(1000).default(""),
  })
  .refine(({ status, reviewNote }) => status === "APPROVED" || reviewNote);

const listSchema = z.object({
  page: z.coerce.number().int().min(1).catch(1),
  limit: z.coerce.number().int().min(1).max(50).catch(10),
  status: z.enum(["ALL", "PENDING", "APPROVED", "REJECTED"]).default("ALL"),
});

const shown = {
  id: true,
  name: true,
  repoUrl: true,
  liveUrl: true,
  description: true,
  status: true,
  reviewNote: true,
  reviewedAt: true,
  createdAt: true,
} as const;

/** A mentor sees who made a project. The demo mentor account is public, so never add the email here. */
const shownToMentor = { ...shown, student: { select: { name: true } } } as const;

router.post("/", requireRole("STUDENT"), async (req, res) => {
  const parsed = submitSchema.safeParse(req.body);
  if (!parsed.success)
    return res
      .status(400)
      .json({ message: "Some answers need a change.", errors: z.flattenError(parsed.error).fieldErrors });

  const { name, description, liveUrl } = parsed.data;
  const repoUrl = readRepo(parsed.data.repoUrl)!;
  const repoUrlNormalized = repoUrl.toLowerCase();
  const studentId = req.user!.id;
  const details = { name, description, repoUrl, liveUrl: liveUrl || null };

  // A rejected project goes back in the queue. The mentor's last note stays with it.
  const again = await prisma.project.updateManyAndReturn({
    where: { repoUrlNormalized, studentId, status: "REJECTED" },
    data: { ...details, status: "PENDING", createdAt: new Date() },
    select: shown,
  });
  if (again[0]) return res.json({ project: again[0] });

  try {
    const project = await prisma.project.create({
      data: { ...details, repoUrlNormalized, studentId },
      select: shown,
    });
    res.status(201).json({ project });
  } catch (error) {
    if (!isDuplicate(error)) throw error;
    res.status(409).json({ message: "This repository has already been handed in." });
  }
});

router.get("/mine", requireRole("STUDENT"), async (req, res) => {
  const projects = await prisma.project.findMany({
    where: { studentId: req.user!.id },
    orderBy: { createdAt: "desc" },
    select: shown,
  });
  res.json({ projects });
});

router.get("/stats", requireRole("MENTOR"), async (_req, res) => {
  const groups = await prisma.project.groupBy({ by: ["status"], _count: true });
  const count = (status: ProjectStatus) => groups.find((group) => group.status === status)?._count ?? 0;
  const [pending, approved, rejected] = [count("PENDING"), count("APPROVED"), count("REJECTED")];
  res.json({ stats: { total: pending + approved + rejected, pending, approved, rejected } });
});

router.get("/", requireRole("MENTOR"), async (req, res) => {
  const parsed = listSchema.safeParse(req.query);
  if (!parsed.success) return res.status(400).json({ message: "There is no such status." });
  const { page, limit, status } = parsed.data;
  const where = status === "ALL" ? {} : { status };
  const [projects, total] = await prisma.$transaction([
    prisma.project.findMany({
      where,
      skip: (page - 1) * limit,
      take: limit,
      // Whoever has waited longest is reviewed first.
      orderBy: [{ createdAt: status === "PENDING" ? "asc" : "desc" }, { id: "asc" }],
      select: shownToMentor,
    }),
    prisma.project.count({ where }),
  ]);
  res.json({
    projects,
    pagination: { page, limit, total, totalPages: Math.max(1, Math.ceil(total / limit)) },
  });
});

router.patch("/:id/review", requireRole("MENTOR"), async (req, res) => {
  const parsed = reviewSchema.safeParse(req.body);
  if (!parsed.success)
    return res
      .status(400)
      .json({ message: "Approve the project, or reject it with a note of up to 1000 characters." });
  const id = String(req.params.id);
  // Asking for "still pending" in the update itself keeps two mentors from both deciding.
  const [project] = await prisma.project.updateManyAndReturn({
    where: { id, status: "PENDING" },
    data: {
      status: parsed.data.status,
      reviewNote: parsed.data.reviewNote || null,
      reviewedAt: new Date(),
    },
    select: shownToMentor,
  });
  if (project) return res.json({ project });
  const exists = await prisma.project.count({ where: { id } });
  res
    .status(exists ? 409 : 404)
    .json({ message: exists ? "This project has already been reviewed." : "This project no longer exists." });
});

export default router;
