import { findProductById } from "../repositories/product.repository";
import {
    countPendingRepairs,
    createRepair,
    deleteRepair,
    findRepairById,
    findRepairByProductId,
    findRepairsBySerialNumber,
    getRecentRepairs,
    updateRepair,
} from "../repositories/repair.repository";
import { NotFoundError, ValidationError } from "@/lib/errors";

export async function addRepair(data){
    const product = await findProductById(data.productId);
    if(!product){
        throw new NotFoundError("Product does not exist");
    }

    if(!product.isActive){
        throw new ValidationError("Cannot create repair for an inactive product.");
    }
    return await createRepair(data);
}

export async function getRepairById(id){
    return await findRepairById(id);
}

export async function getRepairsByProductId(productId){
    return await findRepairByProductId(productId);
}

export async function getRepairsBySerialNumber(serialNumber){
    return await findRepairsBySerialNumber(serialNumber);
}

export async function editRepair(id,data){
    return await updateRepair(id,data);
}

export async function removeRepair(id){
    return await deleteRepair(id);
}

export async function getAdminNotifications(limit = 15) {
    const [repairs, pendingCount] = await Promise.all([
        getRecentRepairs(limit),
        countPendingRepairs(),
    ]);

    const notifications = repairs.map((repair) => {
        let context = "process";
        if (repair.repairStatus === "PENDING") context = "warning";
        if (repair.repairStatus === "COMPLETED") context = "success";
        if (repair.repairStatus === "CANCELLED") context = "error";

        return {
            id: `repair-${repair.id}`,
            repairId: repair.id,
            type: "REPAIR_REQUEST",
            title: `Repair Ticket #${repair.id}`,
            message: `Issue: "${repair.issue}" — Product: ${repair.product?.productName || "Unknown"} (SN: ${repair.product?.serialNumber || "N/A"})`,
            issue: repair.issue,
            serialNumber: repair.product?.serialNumber || "",
            productName: repair.product?.productName || "boAt Device",
            status: repair.repairStatus,
            context,
            createdAt: repair.createdAt,
        };
    });

    return {
        pendingCount,
        totalCount: notifications.length,
        notifications,
    };
}