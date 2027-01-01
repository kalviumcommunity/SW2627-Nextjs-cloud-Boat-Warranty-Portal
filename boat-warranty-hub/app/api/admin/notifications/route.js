import { NextResponse } from "next/server";
import { getAdminNotifications } from "@/services/repair.service";
import { requireAdmin } from "@/lib/authz";
import { handleApiError } from "@/lib/errors";

export async function GET(request) {
  const { errorResponse } = await requireAdmin(request);
  if (errorResponse) return errorResponse;

  try {
    const { pendingCount, totalCount, notifications } = await getAdminNotifications(15);

    return NextResponse.json({
      success: true,
      pendingCount,
      totalCount,
      data: notifications,
    });
  } catch (error) {
    return handleApiError(error, "Failed to fetch notifications", {
      route: "/api/admin/notifications",
    });
  }
}
