import { NextResponse } from "next/server";
import { getDashboardStats } from "../../../../services/dashboard.service";
import { requireAdmin } from "@/lib/authz";
import { handleApiError } from "@/lib/errors";

export async function GET(request) {
    const { errorResponse } = await requireAdmin(request);
    if (errorResponse) return errorResponse;

    try {
        const stats = await getDashboardStats();

        return NextResponse.json(
            {
                success: true,
                data: stats,
            },
            { status: 200 }
        );
    } catch (error) {
        return handleApiError(error, "Failed to fetch dashboard statistics", {
            route: "/api/dashboard/stats",
        });
    }
}
