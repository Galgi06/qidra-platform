import type { Prisma } from "@prisma/client";

export async function lockDividendProject(tx: Prisma.TransactionClient, projectId: string) {
  // Closure and dividend writes for a project must be serialized.
  await tx.$queryRaw`SELECT "id" FROM "Project" WHERE "id" = ${projectId} FOR UPDATE`;
}

export async function hasExcludedDividendPayment(tx: Prisma.TransactionClient, periodId: string, periodEnd: Date) {
  return Boolean(await tx.dividendPayment.findFirst({
    where: {
      periodId,
      status: { in: ["CALCULATED", "APPROVED"] },
      investment: { dividendExcludedFrom: { lte: periodEnd } }
    },
    select: { id: true }
  }));
}
