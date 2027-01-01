import { NextResponse } from "next/server";
import { getToken } from "next-auth/jwt";
import logger from "./lib/logger";

const PUBLIC_API_ROUTES = [
    "/api/health",
];

function isPublicApiRequest(pathname, method) {
    if (pathname.startsWith("/api/auth") || PUBLIC_API_ROUTES.includes(pathname)) {
        return true;
    }

    // Public warranty lookup ONLY for GET /api/warranty/[serial]
    // /api/warranty/[serial]/repairs requires authentication
    if (
        method === "GET" &&
        pathname.startsWith("/api/warranty/") &&
        !pathname.endsWith("/repairs")
    ) {
        return true;
    }

    return false;
}

function isAdminOnlyApiRequest(pathname, method) {
    const ADMIN_ONLY_ROUTES = [
        { path: "/api/dashboard", methods: ["GET", "POST", "PUT", "DELETE"] },
        { path: "/api/admin", methods: ["GET", "POST", "PUT", "DELETE"] },
        { path: "/api/diagnostics", methods: ["GET", "POST", "PUT", "DELETE"] },
        { path: "/api/products", methods: ["POST", "PUT", "DELETE"] },
        { path: "/api/repairs", methods: ["POST", "PUT", "DELETE"] },
    ];

    if (
        ADMIN_ONLY_ROUTES.some(
            (route) => pathname.startsWith(route.path) && route.methods.includes(method)
        )
    ) {
        return true;
    }

    // Collection GET /api/repairs is admin-only; GET /api/repairs/[id] enforces ownership in handler
    if (pathname === "/api/repairs" && method === "GET") {
        return true;
    }

    return false;
}

function isProtectedAdminPage(pathname) {
    if (pathname === "/admin/login") {
        return false;
    }
    return pathname === "/admin" || pathname.startsWith("/admin/") || pathname.startsWith("/add-product");
}

export async function middleware(request) {
    const pathname = request.nextUrl.pathname;
    const isApiRoute = pathname.startsWith("/api/");

    logger.info(
        {
            method: request.method,
            path: pathname,
        },
        "Incoming Request"
    );

    if (isApiRoute && isPublicApiRequest(pathname, request.method)) {
        return NextResponse.next();
    }

    if (!isApiRoute && !isProtectedAdminPage(pathname)) {
        return NextResponse.next();
    }

    const token = await getToken({
        req: request,
        secret: process.env.NEXTAUTH_SECRET,
    });

    if (!token) {
        logger.warn({ path: pathname }, "Unauthorized access attempt");
        if (!isApiRoute) {
            return NextResponse.redirect(new URL("/admin/login", request.url));
        }
        return NextResponse.json(
            {
                success: false,
                message: "Unauthorized",
            },
            { status: 401 }
        );
    }

    if (!isApiRoute && isProtectedAdminPage(pathname)) {
        if (token.role !== "ADMIN") {
            logger.warn(
                { path: pathname, userId: token.id, role: token.role },
                "Forbidden admin page access attempt"
            );
            return NextResponse.redirect(new URL("/home", request.url));
        }
        return NextResponse.next();
    }

    if (isAdminOnlyApiRequest(pathname, request.method) && token.role !== "ADMIN") {
        logger.warn(
            { path: pathname, userId: token.id, role: token.role },
            "Forbidden access attempt"
        );
        return NextResponse.json(
            { success: false, message: "Forbidden" },
            { status: 403 }
        );
    }

    logger.info(
        {
            userId: token.id,
            role: token.role,
            path: pathname,
        },
        "Authenticated request"
    );

    return NextResponse.next();
}

export const config = {
    matcher: [
        "/api/:path*",
        "/admin/:path*",
        "/add-product/:path*",
    ],
};
