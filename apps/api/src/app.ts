import cors from "cors";
import express, { type NextFunction, type Request, type Response } from "express";
import rateLimit from "express-rate-limit";
import helmet from "helmet";
import authRoutes from "./routes/auth";
import projectRoutes from "./routes/projects";

const MINUTE = 60 * 1000;

const limited = (minutes: number, limit: number, message: string) =>
  rateLimit({
    windowMs: minutes * MINUTE,
    limit,
    standardHeaders: "draft-7",
    legacyHeaders: false,
    message: { message },
    skip: (req) => req.method !== "POST",
    // Render sits behind Cloudflare, so without this header every visitor would share one limit.
    keyGenerator: (req) => req.get("cf-connecting-ip") ?? req.ip ?? "unknown",
  });

export const createApp = () => {
  const app = express();
  app.use(helmet());
  app.use(cors({ origin: process.env.WEB_ORIGIN ?? "http://localhost:3000" }));
  app.use(express.json({ limit: "32kb" }));

  app.get("/api/health", (_req, res) => res.json({ status: "ok" }));
  app.use("/api/auth", limited(15, 30, "Too many tries. Wait 15 minutes and try again."), authRoutes);
  app.use(
    "/api/projects",
    limited(60, 10, "You can hand in 10 projects an hour. Try again later."),
    projectRoutes,
  );
  app.use((_req, res) => res.status(404).json({ message: "There is nothing at this address." }));

  // Express knows this is the error handler by its four parameters.
  app.use((error: Error & { status?: number }, _req: Request, res: Response, _next: NextFunction) => {
    if (error.status && error.status < 500)
      return res.status(error.status).json({ message: "This request could not be read." });
    console.error(error);
    res.status(500).json({ message: "Something went wrong on the server. Try again." });
  });
  return app;
};
