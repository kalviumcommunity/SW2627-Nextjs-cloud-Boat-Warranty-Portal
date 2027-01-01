import { NextResponse } from "next/server";
import { getRepairsBySerialNumber, addRepair } from "@/services/repair.service";
import { findProductBySerialNumber } from "@/repositories/product.repository";
import { customerRepairRequestSchema } from "@/lib/validations";
import { requireAuth, requireOwnerOrAdmin } from "@/lib/authz";
import { handleApiError } from "@/lib/errors";

export async function GET(request, context) {
    const { errorResponse: authError } = await requireAuth(request);
    if (authError) return authError;

    try {
        const { serial } = await context.params;
        if (!serial || !serial.trim()) {
            return NextResponse.json(
                { success: false, message: "Serial number is required" },
                { status: 400 }
            );
        }

        const product = await findProductBySerialNumber(serial.trim());
        if (!product) {
            return NextResponse.json(
                { success: false, message: "Product not found" },
                { status: 404 }
            );
        }

        const { errorResponse: ownerError } = await requireOwnerOrAdmin(product.userId, request);
        if (ownerError) return ownerError;

        const repairs = await getRepairsBySerialNumber(serial.trim());

        return NextResponse.json(
            {
                success: true,
                data: repairs,
            },
            { status: 200 }
        );
    } catch (error) {
        return handleApiError(error, "Failed to fetch repair history", {
            route: "/api/warranty/[serial]/repairs",
        });
    }
}

export async function POST(request, context) {
    const { errorResponse: authError } = await requireAuth(request);
    if (authError) return authError;

    try {
        const { serial } = await context.params;
        if (!serial || !serial.trim()) {
            return NextResponse.json(
                { success: false, message: "Serial number is required" },
                { status: 400 }
            );
        }

        const body = await request.json();
        const validation = customerRepairRequestSchema.safeParse(body);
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

        const product = await findProductBySerialNumber(serial.trim());
        if (!product) {
            return NextResponse.json(
                { success: false, message: "Product not found" },
                { status: 404 }
            );
        }

        const { errorResponse: ownerError } = await requireOwnerOrAdmin(product.userId, request);
        if (ownerError) return ownerError;

        const repair = await addRepair({
            issue: validation.data.issue,
            productId: product.id,
        });

        return NextResponse.json(
            {
                success: true,
                data: repair,
            },
            { status: 201 }
        );
    } catch (error) {
        return handleApiError(error, "Failed to submit repair request", {
            route: "/api/warranty/[serial]/repairs",
        });
    }
}
