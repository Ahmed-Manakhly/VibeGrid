import { NextResponse } from "next/server";
import { getCurrentSession } from "@/lib/auth/server";
import { exportUserDataUseCase, logger } from "@/shared/infrastructure/di-container";

export const dynamic = "force-dynamic";

export async function GET() {
  try {
    const session = await getCurrentSession();
    if (!session.isAuthenticated || !session.user) {
      return NextResponse.json({ error: "Authentication required" }, { status: 401 });
    }

    const { bundle, filename } = await exportUserDataUseCase.execute(session.user.id);

    return new NextResponse(JSON.stringify(bundle, null, 2), {
      status: 200,
      headers: {
        "Content-Type": "application/json; charset=utf-8",
        "Content-Disposition": `attachment; filename="${filename}"`,
        "Cache-Control": "no-store, no-cache, must-revalidate",
      },
    });
  } catch (error: any) {
    if (error?.message === "User not found") {
      return NextResponse.json({ error: "User not found" }, { status: 404 });
    }
    logger.error("Failed to generate user data export bundle", error, { path: "/api/user/export" });
    return NextResponse.json({ error: "Failed to generate account data export" }, { status: 500 });
  }
}
