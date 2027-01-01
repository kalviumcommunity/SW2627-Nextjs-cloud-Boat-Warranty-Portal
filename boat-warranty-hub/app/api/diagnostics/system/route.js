import { NextResponse } from "next/server";
import { runFullSystemDiagnostics } from "@/services/hoistingDiagnostics.service";
import { requireAdmin } from "@/lib/authz";
import { handleApiError } from "@/lib/errors";

/**
 * GET /api/diagnostics/system
 * Returns a comprehensive system diagnostics report with runtime telemetry and engine status.
 */
export async function GET(request) {
    const { errorResponse } = await requireAdmin(request);
    if (errorResponse) return errorResponse;

    try {
        const { searchParams } = new URL(request.url);
        const includeDetails = searchParams.get("includeDetails") === "true";

        const diagnosticReport = await runFullSystemDiagnostics({ includeDetails });

        return NextResponse.json(
            {
                success: true,
                data: diagnosticReport,
            },
            { status: 200 }
        );
    } catch (error) {
        return handleApiError(error, "Failed to generate system diagnostics report", {
            route: "/api/diagnostics/system",
        });
    }
}
