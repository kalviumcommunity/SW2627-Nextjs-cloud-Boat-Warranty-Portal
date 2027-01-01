import { NextResponse } from "next/server";
import {
    getRegisteredDiagnosticRules,
    evaluateWarrantyDiagnostics,
} from "@/services/hoistingDiagnostics.service";
import { diagnosticPayloadSchema } from "@/lib/validations";
import { requireAdmin } from "@/lib/authz";
import { handleApiError } from "@/lib/errors";

/**
 * GET /api/diagnostics/rules
 * Returns all active diagnostic rules and specifications.
 */
export async function GET(request) {
    const { errorResponse } = await requireAdmin(request);
    if (errorResponse) return errorResponse;

    try {
        const rules = getRegisteredDiagnosticRules();
        return NextResponse.json(
            {
                success: true,
                count: rules.length,
                data: rules,
            },
            { status: 200 }
        );
    } catch (error) {
        return handleApiError(error, "Failed to fetch diagnostic rules", {
            route: "/api/diagnostics/rules",
        });
    }
}

/**
 * POST /api/diagnostics/rules
 * Validates a payload directly against the diagnostic rule tree.
 */
export async function POST(request) {
    const { errorResponse } = await requireAdmin(request);
    if (errorResponse) return errorResponse;

    try {
        const body = await request.json();
        const validation = diagnosticPayloadSchema.safeParse(body);
        if (!validation.success) {
            return NextResponse.json(
                {
                    success: false,
                    message: "Validation failed",
                    errors: validation.error.flatten().fieldErrors,
                },
                { status: 400 }
            );
        }

        const evaluation = evaluateWarrantyDiagnostics(validation.data);

        return NextResponse.json(
            {
                success: true,
                data: evaluation,
            },
            { status: 200 }
        );
    } catch (error) {
        return handleApiError(error, "Failed to evaluate diagnostic rules", {
            route: "/api/diagnostics/rules",
        });
    }
}
