import { NextResponse } from "next/server";
import { loginUser } from "../../../../services/auth.service";
import { loginSchema } from "../../../../lib/validations";
import { handleApiError } from "@/lib/errors";
import logger from "@/lib/logger";

export async function POST(request) {
    try {
        const body = await request.json();

        const validation = loginSchema.safeParse(body);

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

        const user = await loginUser(validation.data);

        return NextResponse.json(
            { success: true, data: user },
            { status: 200 }
        );
    } catch (error) {
        if (error?.statusCode === 401 || error?.message === "Invalid password or email" || error?.message === "Invalid email or password") {
            logger.warn("Failed login API attempt");
            return NextResponse.json(
                { success: false, message: error.message || "Invalid email or password" },
                { status: 401 }
            );
        }
        return handleApiError(error, "Login failed", { route: "/api/auth/login" });
    }
}
