import { z } from "zod";

export const productSchema = z.object({
    serialNumber: z.string().trim().min(1, "Serial number is required").max(64, "Serial number is too long"),
    productName: z.string().trim().min(1, "Product name is required").max(120, "Product name is too long"),
    purchaseDate: z.string().min(1, "Purchase date is required").refine((v) => !Number.isNaN(Date.parse(v)), "Invalid purchase date"),
    warrantyExpiry: z.string().min(1, "Warranty expiry is required").refine((v) => !Number.isNaN(Date.parse(v)), "Invalid warranty expiry date"),
    isActive: z.boolean().optional(),
    userId: z.number().int("User ID must be an integer").positive("User ID must be greater than 0").nullable().optional(),
});

export const updateProductSchema = productSchema.partial().refine(
    (data) => Object.keys(data).length > 0,
    { message: "At least one field must be provided for update" }
);

export const registerSchema = z.object({
    name: z.string().trim().min(3, "Name must be at least 3 characters").max(50, "Name must not exceed 50 characters"),
    email: z.string().trim().email("Invalid email address entered"),
    password: z.string().min(8, "Password must be at least 8 characters").max(128, "Password must not exceed 128 characters"),
    phone: z.string().regex(/^[0-9]{10}$/, "Phone number must contain exactly 10 digits").optional(),
});

export const loginSchema = z.object({
    email: z.string().trim().min(1, "Email or phone number is required").refine(
        (val) => /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(val) || /^[0-9]{10}$/.test(val),
        "Invalid email address"
    ),
    password: z.string().min(8, "Password must be at least 8 characters"),
});

export const createRepairSchema = z.object({
    issue: z.string().trim().min(5, "Issue must be at least 5 characters").max(1000, "Issue description is too long"),
    repairStatus: z.enum(["PENDING", "IN_PROGRESS", "COMPLETED", "CANCELLED"]),
    estimatedCompletion: z.string().regex(/^\d{4}-\d{2}-\d{2}$/, "Invalid Date format").transform((val) => new Date(val).toISOString()).optional(),
    technicianNotes: z.string().trim().max(2000, "Technician notes are too long").optional(),
    serviceCenter: z.string().trim().max(200, "Service center name is too long").optional(),
    technician: z.string().trim().max(120, "Technician name is too long").optional(),
    productId: z.number().int("Product ID must be an integer").positive("Product ID must be greater than 0"),
});

export const customerRepairRequestSchema = z.object({
    issue: z.string().trim().min(5, "Issue must be at least 5 characters").max(1000, "Issue description is too long"),
});

export const updateRepairSchema = createRepairSchema
    .omit({
        productId: true,
    })
    .partial();

export const diagnosticPayloadSchema = z.object({
    serialNumber: z.string().trim().max(64).optional(),
    productName: z.string().trim().max(120).optional(),
    purchaseDate: z.string().optional(),
    warrantyExpiry: z.string().optional(),
    isActive: z.boolean().optional(),
    repairsCount: z.number().int().min(0).max(1000).optional(),
    claimAmount: z.number().min(0).max(1000000).optional(),
    claimDescription: z.string().trim().max(1000).optional(),
});