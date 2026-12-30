import bcrypt from "bcryptjs";
import { Router } from "express";
import { z } from "zod";
import { isDuplicate, prisma } from "../lib/prisma";
import { issueToken, requireAuth } from "../middleware/auth";

const router = Router();

const signupSchema = z.object({
  name: z.string().trim().min(2, "Use at least 2 characters.").max(80),
  email: z.string().trim().toLowerCase().max(254).email("Enter a full email address."),
  password: z
    .string()
    .min(10, "Use at least 10 characters.")
    .max(72, "Use at most 72 characters.")
    .regex(/[A-Za-z]/, "Use at least one letter.")
    .regex(/[0-9]/, "Use at least one number."),
});
const loginSchema = z.object({
  email: z.string().trim().toLowerCase().email(),
  password: z.string().min(1).max(72),
});
const publicUser = { id: true, name: true, email: true, role: true } as const;

router.post("/signup", async (req, res) => {
  const parsed = signupSchema.safeParse(req.body);
  if (!parsed.success)
    return res
      .status(400)
      .json({ message: "Some answers need a change.", errors: z.flattenError(parsed.error).fieldErrors });
  const { name, email, password } = parsed.data;
  try {
    const user = await prisma.user.create({
      data: { name, email, passwordHash: await bcrypt.hash(password, 12) },
      select: publicUser,
    });
    res.status(201).json({ token: issueToken(user), user });
  } catch (error) {
    if (!isDuplicate(error)) throw error;
    res.status(409).json({ message: "This email already has an account. Log in instead." });
  }
});

router.post("/login", async (req, res) => {
  const parsed = loginSchema.safeParse(req.body);
  if (!parsed.success) return res.status(400).json({ message: "Enter your email and password." });
  const found = await prisma.user.findUnique({
    where: { email: parsed.data.email },
    select: { ...publicUser, passwordHash: true },
  });
  if (!found || !(await bcrypt.compare(parsed.data.password, found.passwordHash)))
    return res.status(401).json({ message: "The email or password is wrong." });
  const { passwordHash: _, ...user } = found;
  res.json({ token: issueToken(user), user });
});

router.get("/me", requireAuth, (req, res) => {
  res.json({ user: req.user });
});

export default router;
