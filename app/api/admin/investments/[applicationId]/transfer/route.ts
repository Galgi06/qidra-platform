import { getServerSession } from "next-auth";
import { NextResponse, type NextRequest } from "next/server";
import { z } from "zod";
import { lockDividendProject } from "@/lib/dividend-transfer-guard";
import { authOptions } from "@/lib/next-auth";
import { prisma } from "@/lib/prisma";

const transferSchema = z.object({
  confirmation: z.literal("TRANSFER"),
  dividendExcludedFrom: z.iso.date(),
  reason: z.string().trim().min(10).max(500)
});

export async function POST(request: NextRequest, { params }: { params: Promise<{ applicationId: string }> }) {
  const ru = request.nextUrl.searchParams.get("lang") !== "en";
  const session = (await getServerSession(authOptions)) as { user?: { id?: string; role?: string } } | null;
  const actorId = session?.user?.id;
  const response = (status: number, title: string, message: string) => NextResponse.json({ title, message }, { status });

  if (!actorId || session?.user?.role !== "SUPER_ADMIN") {
    return response(403, ru ? "Нет доступа" : "Access denied", ru ? "Перенос доступен только главному администратору." : "Only the super administrator may close a transferred contract.");
  }

  const parsed = transferSchema.safeParse(await request.json().catch(() => null));
  if (!parsed.success) {
    return response(400, ru ? "Проверьте поля" : "Check the fields", ru ? "Укажите дату исключения, причину и введите TRANSFER." : "Enter the dividend cutoff, reason and TRANSFER.");
  }

  const { applicationId } = await params;
  const { reason } = parsed.data;
  const dividendExcludedFrom = new Date(`${parsed.data.dividendExcludedFrom}T00:00:00.000Z`);
  const outcome = await prisma.$transaction(async (tx) => {
    const application = await tx.investmentApplication.findUnique({
      where: { id: applicationId },
      select: { projectId: true, userId: true, amountUsdt: true, adminNote: true }
    });
    if (!application) return "missing";

    await lockDividendProject(tx, application.projectId);
    const paid = await tx.dividendPayment.findFirst({
      where: { investmentId: applicationId, status: "PAID", period: { periodEnd: { gte: dividendExcludedFrom } } },
      select: { id: true }
    });
    if (paid) return "paid";

    const closedAt = new Date();
    const closed = await tx.investmentApplication.updateMany({
      where: { id: applicationId, status: "CONFIRMED", reservedUsdt: 0 },
      data: { status: "CLOSED", closedAt, closeReason: reason, dividendExcludedFrom }
    });
    if (closed.count !== 1) return "conflict";

    await tx.adminAuditLog.create({
      data: {
        actorId,
        action: "investment.transfer.close",
        entityType: "InvestmentApplication",
        entityId: applicationId,
        payload: {
          userId: application.userId,
          projectId: application.projectId,
          amountUsdt: application.amountUsdt.toString(),
          previousAdminNote: application.adminNote,
          reason,
          dividendExcludedFrom: dividendExcludedFrom.toISOString()
        }
      }
    });
    return "closed";
  });

  if (outcome === "missing") return response(404, ru ? "Договор не найден" : "Contract not found", ru ? "Обновите досье." : "Refresh the dossier.");
  if (outcome === "paid") return response(409, ru ? "Требуется сверка выплат" : "Reconcile payouts first", ru ? "Есть выплата за период, который требуется исключить. Договор не закрыт." : "A payout already exists for an excluded period. The contract was not closed.");
  if (outcome === "conflict") return response(409, ru ? "Договор не закрыт" : "Contract not closed", ru ? "Требуется подтверждённый договор без резерва. Обновите досье." : "A confirmed contract with no reserve is required. Refresh the dossier.");
  return response(200, ru ? "Договор закрыт как перенесённый" : "Transferred contract closed", ru ? "История сохранена. Кошелёк не изменён." : "History was preserved. The wallet was not changed.");
}
