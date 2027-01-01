import { NextResponse } from "next/server";
import { deleteExistingProduct, getProductById, updateExistingProduct } from "../../../../services/products.service";
import { updateProductSchema } from "../../../../lib/validations";
import { requireAdmin, requireAuth, requireOwnerOrAdmin } from "@/lib/authz";
import { handleApiError, parsePositiveIntId } from "@/lib/errors";

export async function GET(request, context) {
    const { errorResponse: authError } = await requireAuth(request);
    if (authError) return authError;

    try {
        const { id } = await context.params;
        const productId = parsePositiveIntId(id);
        if (!productId) {
            return NextResponse.json(
                { success: false, message: "Invalid product ID" },
                { status: 400 }
            );
        }

        const product = await getProductById(productId);
        const { errorResponse: ownerError } = await requireOwnerOrAdmin(product.userId, request);
        if (ownerError) return ownerError;

        return NextResponse.json(
            {
                success: true,
                data: product,
            },
            { status: 200 }
        );
    } catch (error) {
        return handleApiError(error, "Failed to fetch product", { route: "/api/products/[id]" });
    }
}

export async function PUT(request, context) {
    const { errorResponse } = await requireAdmin(request);
    if (errorResponse) return errorResponse;

    try {
        const { id } = await context.params;
        const productId = parsePositiveIntId(id);
        if (!productId) {
            return NextResponse.json(
                { success: false, message: "Invalid product ID" },
                { status: 400 }
            );
        }

        const body = await request.json();
        const validation = updateProductSchema.safeParse(body);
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

        const product = await updateExistingProduct(productId, validation.data);

        return NextResponse.json(
            {
                success: true,
                data: product,
            },
            { status: 200 }
        );
    } catch (error) {
        return handleApiError(error, "Failed to update product", { route: "/api/products/[id]" });
    }
}

export async function DELETE(request, context) {
    const { errorResponse } = await requireAdmin(request);
    if (errorResponse) return errorResponse;

    try {
        const { id } = await context.params;
        const productId = parsePositiveIntId(id);
        if (!productId) {
            return NextResponse.json(
                { success: false, message: "Invalid product ID" },
                { status: 400 }
            );
        }

        await deleteExistingProduct(productId);
        return NextResponse.json(
            {
                success: true,
                message: "Product deleted successfully",
            },
            { status: 200 }
        );
    } catch (error) {
        return handleApiError(error, "Failed to delete product", { route: "/api/products/[id]" });
    }
}
