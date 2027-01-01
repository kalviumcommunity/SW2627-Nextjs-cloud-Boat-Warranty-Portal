import { createProduct, deleteProduct, findAllProducts, findProductById, findProductBySerialNumber, updateProduct } from "../repositories/product.repository";
import { ConflictError, NotFoundError } from "@/lib/errors";

export async function getAllProducts(){
    return await findAllProducts();
}

export async function addProduct(data){
    const existingProduct = await findProductBySerialNumber(data.serialNumber);

    if (existingProduct){
        throw new ConflictError("Product already exists");
    }

    return await createProduct({
        ...data,
        purchaseDate: new Date(data.purchaseDate),
        warrantyExpiry: new Date(data.warrantyExpiry),
    });
}

export async function getProductById(id){
    const product = await findProductById(id);

    if(!product){
        throw new NotFoundError("Product not found");
    }

    return product;
}

export async function updateExistingProduct(id,data){
    const product = await findProductById(id);

    if(!product){
        throw new NotFoundError("Product not found");
    }

    const updatePayload = { ...data };
    if (updatePayload.purchaseDate) {
        updatePayload.purchaseDate = new Date(updatePayload.purchaseDate);
    }
    if (updatePayload.warrantyExpiry) {
        updatePayload.warrantyExpiry = new Date(updatePayload.warrantyExpiry);
    }

    return await updateProduct(id, updatePayload);
}

export async function deleteExistingProduct(id){
    const product = await findProductById(id);

    if(!product){
        throw new NotFoundError("Product does not exist");
    }

    return await deleteProduct(id);
}

export const deleteExisitingProduct = deleteExistingProduct;