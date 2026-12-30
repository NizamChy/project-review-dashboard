import type { Role } from "@prisma/client";
import type { NextFunction, Request, Response } from "express";
import jwt from "jsonwebtoken";

export type AuthUser = { id: string; email: string; role: Role; name: string };

declare global {
  // eslint-disable-next-line @typescript-eslint/no-namespace
  namespace Express {
    interface Request {
      user?: AuthUser;
    }
  }
}

const secret = () => {
  const value = process.env.JWT_SECRET;
  if (!value || value.length < 32) throw new Error("JWT_SECRET must have at least 32 characters.");
  return value;
};

export const issueToken = ({ id, email, role, name }: AuthUser) =>
  jwt.sign({ id, email, role, name }, secret(), {
    algorithm: "HS256",
    expiresIn: (process.env.JWT_EXPIRES_IN ?? "1d") as jwt.SignOptions["expiresIn"],
  });

export function requireAuth(req: Request, res: Response, next: NextFunction) {
  const key = secret();
  const token = req.headers.authorization?.match(/^Bearer (.+)$/)?.[1];
  if (!token) return res.status(401).json({ message: "Log in first." });
  try {
    req.user = jwt.verify(token, key, { algorithms: ["HS256"] }) as AuthUser;
  } catch {
    return res.status(401).json({ message: "Your session has ended. Log in again." });
  }
  next();
}

export const requireRole = (role: Role) => (req: Request, res: Response, next: NextFunction) => {
  if (req.user?.role !== role)
    return res.status(403).json({ message: `Only a ${role.toLowerCase()} can do this.` });
  next();
};
