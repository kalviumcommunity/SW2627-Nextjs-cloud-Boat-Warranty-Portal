import { NextResponse } from "next/server";
import { addProduct, getAllProducts } from "../../../services/products.service";
import { productSchema } from "../../../lib/validations";
import { requireAdmin, requireAuth } from "@/lib/authz";
import { handleApiError } from "@/lib/errors";
import logger from "@/lib/logger";

export async function GET(request) {
    const { session, errorResponse } = await requireAuth(request);
    if (errorResponse) return errorResponse;

    try {
        const products = await getAllProducts();
        const visibleProducts =
            session.user.role === "ADMIN"
                ? products
                : products.filter(
                    (p) => p.userId === null || p.userId === undefined || String(p.userId) === String(session.user.id)
                );

        return NextResponse.json(visibleProducts);
    } catch (error) {
        logger.error({ errorName: error?.name }, "Failed to fetch products");
        return NextResponse.json(
            {
                success: false,
                error: "Failed to fetch products",
            },
            { status: 500 }
        );
    }
}

export async function POST(request) {
    const { errorResponse } = await requireAdmin(request);
    if (errorResponse) return errorResponse;

    try {
        const body = await request.json();

        const validation = productSchema.safeParse(body);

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

        const product = await addProduct(validation.data);

        return NextResponse.json(
            { success: true, data: product },
            { status: 201 }
        );
    } catch (error) {
        return handleApiError(error, "Failed to create product", { route: "/api/products" });
    }
}
