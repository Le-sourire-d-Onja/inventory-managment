/**
 * Detects a Prisma error code without depending on the runtime class shape.
 * Prisma 7 may surface driver-adapter errors whose message carries the
 * constraint name, so the message is checked as a fallback.
 */
export function isPrismaErrorCode(error: unknown, code: string): boolean {
  if (typeof error !== "object" || error === null) return false;
  const candidate = error as { code?: unknown; message?: unknown };
  if (candidate.code === code) return true;
  if (typeof candidate.message !== "string") return false;
  if (code === "P2002") return /unique constraint/i.test(candidate.message);
  if (code === "P2003") {
    return /foreign key constraint|violates RESTRICT/i.test(candidate.message);
  }
  return false;
}
