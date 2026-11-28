import { NextRequest, NextResponse } from "next/server";
import { restrictTo } from "@/shared/kernel/guards";
import { trustSafetyRepository, logger } from "@/shared/infrastructure/di-container";

export const dynamic = "force-dynamic";

export async function GET(req: NextRequest) {
  try {
    // 1. Enforce ADMIN authentication guard
    await restrictTo("ADMIN");

    const { searchParams } = new URL(req.url);
    const limit = searchParams.has("limit") ? Math.min(100, Math.max(1, Number(searchParams.get("limit")))) : 50;

    // 2. Fetch reports via TrustSafety domain repository
    const reports = await trustSafetyRepository.getReports(limit);

    return NextResponse.json({
      success: true,
      reports,
      count: reports.length,
    });
  } catch (error: any) {
    if (error.message === "Unauthorized" || error.message === "Forbidden") {
      return NextResponse.json({ success: false, error: "Forbidden: Admin access required" }, { status: 403 });
    }
    logger.error("Error fetching moderation reports", error, { path: "/api/admin/reports" });
    return NextResponse.json({ success: false, error: "Failed to retrieve moderation reports" }, { status: 500 });
  }
}
