import { Prisma, PrismaClient } from "@prisma/client";

export const prisma = new PrismaClient();

/** True when the database refused a value that has to be unique. */
export const isDuplicate = (error: unknown) =>
  error instanceof Prisma.PrismaClientKnownRequestError && error.code === "P2002";
