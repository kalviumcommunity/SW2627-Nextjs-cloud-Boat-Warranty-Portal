import { NextResponse } from "next/server";
import { uploadProductWarrantyPdf, getWarrantyPdf } from "@/services/upload.service";
import { getProductById } from "@/services/products.service";
import { requireAdmin, requireAuth, requireOwnerOrAdmin } from "@/lib/authz";
import { handleApiError, parsePositiveIntId } from "@/lib/errors";

const MAX_PDF_SIZE_BYTES = 5 * 1024 * 1024;
const PDF_MAGIC_BYTES = Buffer.from("%PDF-");

async function hasValidPdfSignature(file) {
    if (typeof file?.arrayBuffer !== "function") {
        return false;
    }
    const headerBuffer = Buffer.from(await file.slice(0, 5).arrayBuffer());
    return headerBuffer.equals(PDF_MAGIC_BYTES);
}

export async function POST(request, context) {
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

        const formData = await request.formData();
        const forceReplace = formData.get("forceReplace") === "true";
        const file = formData.get("file");

        if (!file || typeof file === "string") {
            return NextResponse.json(
                { success: false, message: "PDF file is required" },
                { status: 400 }
            );
        }

        if (file.type !== "application/pdf") {
            return NextResponse.json(
                { success: false, message: "Only PDF files are allowed." },
                { status: 400 }
            );
        }

        if (file.size <= 0 || file.size > MAX_PDF_SIZE_BYTES) {
            return NextResponse.json(
                { success: false, message: "PDF size must not exceed 5 MB" },
                { status: 400 }
            );
        }

        const validSignature = await hasValidPdfSignature(file);
        if (!validSignature) {
            return NextResponse.json(
                { success: false, message: "Uploaded file is not a valid PDF document." },
                { status: 400 }
            );
        }

        const product = await uploadProductWarrantyPdf(productId, file, forceReplace);

        return NextResponse.json(
            {
                success: true,
                message: "Warranty certificate uploaded successfully.",
                data: product,
            },
            { status: 200 }
        );
    } catch (error) {
        return handleApiError(error, "Failed to upload warranty PDF", {
            route: "/api/products/[id]/warranty-pdf",
        });
    }
}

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

        const signedUrl = await getWarrantyPdf(productId);

        return Response.redirect(signedUrl);
    } catch (error) {
        return handleApiError(error, "Failed to fetch warranty PDF", {
            route: "/api/products/[id]/warranty-pdf",
        });
    }
}
