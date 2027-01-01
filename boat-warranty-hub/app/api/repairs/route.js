import { NextResponse } from "next/server";
import { addRepair } from "../../../services/repair.service";
import { createRepairSchema } from "../../../lib/validations";
import { requireAdmin } from "@/lib/authz";
import { handleApiError } from "@/lib/errors";

export async function POST(request) {
    const { errorResponse } = await requireAdmin(request);
    if (errorResponse) return errorResponse;

    try {
        const body = await request.json();

        const validation = createRepairSchema.safeParse(body);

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

        const repair = await addRepair(validation.data);

        return NextResponse.json(
            {
                success: true,
                data: repair,
            },
            { status: 201 }
        );
    } catch (error) {
        return handleApiError(error, "Failed to add repair", { route: "/api/repairs" });
    }
}
