import { NextResponse } from "next/server";
import { editRepair, getRepairById, removeRepair } from "../../../../services/repair.service";
import { updateRepairSchema } from "../../../../lib/validations";
import { requireAdmin, requireAuth, requireOwnerOrAdmin } from "@/lib/authz";
import { handleApiError, parsePositiveIntId } from "@/lib/errors";

export async function GET(request, context) {
    const { errorResponse: authError } = await requireAuth(request);
    if (authError) return authError;

    try {
        const { id } = await context.params;
        const repairId = parsePositiveIntId(id);
        if (!repairId) {
            return NextResponse.json({ success: false, message: "Invalid repair ID" }, { status: 400 });
        }

        const repair = await getRepairById(repairId);
        if (!repair) {
            return NextResponse.json({ success: false, message: "Repair not found" }, { status: 404 });
        }

        const { errorResponse: ownerError } = await requireOwnerOrAdmin(repair.product?.userId, request);
        if (ownerError) return ownerError;

        return NextResponse.json(
            {
                success: true,
                data: repair,
            },
            { status: 200 }
        );
    } catch (error) {
        return handleApiError(error, "Failed to fetch repair", { route: "/api/repairs/[id]" });
    }
}

export async function PUT(request, context) {
    const { errorResponse } = await requireAdmin(request);
    if (errorResponse) return errorResponse;

    try {
        const { id } = await context.params;
        const repairId = parsePositiveIntId(id);
        if (!repairId) {
            return NextResponse.json({ success: false, message: "Invalid repair ID" }, { status: 400 });
        }

        const body = await request.json();
        const validation = updateRepairSchema.safeParse(body);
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

        const newData = await editRepair(repairId, validation.data);
        return NextResponse.json(
            {
                success: true,
                data: newData,
            },
            { status: 200 }
        );
    } catch (error) {
        return handleApiError(error, "Failed to update repair", { route: "/api/repairs/[id]" });
    }
}

export async function DELETE(request, context) {
    const { errorResponse } = await requireAdmin(request);
    if (errorResponse) return errorResponse;

    try {
        const { id } = await context.params;
        const repairId = parsePositiveIntId(id);
        if (!repairId) {
            return NextResponse.json({ success: false, message: "Invalid repair ID" }, { status: 400 });
        }

        const deletedRepair = await removeRepair(repairId);
        return NextResponse.json(
            {
                success: true,
                data: deletedRepair,
            },
            { status: 200 }
        );
    } catch (error) {
        return handleApiError(error, "Failed to delete repair", { route: "/api/repairs/[id]" });
    }
}
