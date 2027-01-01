import {
    findProductById,
    updateWarrantyPdf,
} from "@/repositories/product.repository";

import { uploadWarrantyPdf, generateSignedUrl, deleteWarrantyPdf } from "@/lib/storage";
import { ConflictError, NotFoundError, sanitizeFileNameSegment } from "@/lib/errors";

export async function uploadProductWarrantyPdf(productId, file, forceReplace = false) {

    const product = await findProductById(productId);

    if (!product) {
        throw new NotFoundError("Product not found.");
    }

    if (product.warrantyPdfUrl) {
        if(!forceReplace){
            throw new ConflictError("Warranty certificate already exists.");
        }
        await deleteWarrantyPdf(product.warrantyPdfUrl);
    }

    const fileName = `${sanitizeFileNameSegment(product.serialNumber)}.pdf`;

    const warrantyPdfUrl = await uploadWarrantyPdf(file, fileName);

    return await updateWarrantyPdf(productId, warrantyPdfUrl);
}

export async function getWarrantyPdf(productId){

    const product = await findProductById(productId);

    if(!product){
        throw new NotFoundError("Product not found.");
    }

    if(!product.warrantyPdfUrl){
        throw new NotFoundError("Warranty certificate not uploaded.");
    }

    return await generateSignedUrl(product.warrantyPdfUrl);
}