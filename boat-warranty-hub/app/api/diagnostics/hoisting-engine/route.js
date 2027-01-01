import { NextResponse } from "next/server";
import {
    analyzeHoistingMechanics,
    evaluateWarrantyDiagnostics,
} from "@/services/hoistingDiagnostics.service";
import { diagnosticPayloadSchema } from "@/lib/validations";
import { requireAdmin } from "@/lib/authz";
import { handleApiError } from "@/lib/errors";

/**
 * GET /api/diagnostics/hoisting-engine
 * Runs hoisting simulation benchmarks and returns execution context introspection details.
 */
export async function GET(request) {
    const { errorResponse } = await requireAdmin(request);
    if (errorResponse) return errorResponse;

    try {
        const hoistingAnalysis = analyzeHoistingMechanics();
        return NextResponse.json(
            {
                success: true,
                data: hoistingAnalysis,
            },
            { status: 200 }
        );
    } catch (error) {
        return handleApiError(error, "Failed to analyze JavaScript hoisting mechanics", {
            route: "/api/diagnostics/hoisting-engine",
        });
    }
}

/**
 * POST /api/diagnostics/hoisting-engine
 * Evaluates custom claim or telemetry payloads through the hoisting-powered pipeline.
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

        const diagnosticResult = evaluateWarrantyDiagnostics(validation.data);

        return NextResponse.json(
            {
                success: true,
                data: diagnosticResult,
            },
            { status: 200 }
        );
    } catch (error) {
        return handleApiError(error, "Failed to execute diagnostic evaluation", {
            route: "/api/diagnostics/hoisting-engine",
        });
    }
}
