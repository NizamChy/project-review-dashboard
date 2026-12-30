import { Prisma, PrismaClient } from "@prisma/client";
import { withPatience } from "./patience";

const address = process.env.DATABASE_URL;

export const prisma = new PrismaClient(address ? { datasourceUrl: withPatience(address) } : undefined);

/** True when the database refused a value that has to be unique. */
export const isDuplicate = (error: unknown) =>
  error instanceof Prisma.PrismaClientKnownRequestError && error.code === "P2002";
