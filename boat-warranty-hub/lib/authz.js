import { NextResponse } from "next/server";
import { getServerSession } from "next-auth";
import { authOptions } from "@/lib/auth";
import logger from "@/lib/logger";

export function isValidRole(role) {
  return role === "USER" || role === "ADMIN";
}

export async function getAuthenticatedSession() {
  try {
    const session = await getServerSession(authOptions);
    if (!session || !session.user || !isValidRole(session.user.role)) {
      return null;
    }
    return session;
  } catch (error) {
    logger.warn({ errorName: error?.name }, "Failed to resolve server session");
    return null;
  }
}

export async function requireAuth(request) {
  const session = await getAuthenticatedSession();
  if (!session) {
    logger.warn(
      { path: request?.url ? safePathname(request.url) : undefined },
      "Unauthorized API access attempt"
    );
    return {
      session: null,
      errorResponse: NextResponse.json(
        { success: false, message: "Unauthorized" },
        { status: 401 }
      ),
    };
  }
  return { session, errorResponse: null };
}

export async function requireAdmin(request) {
  const { session, errorResponse } = await requireAuth(request);
  if (errorResponse) {
    return { session: null, errorResponse };
  }

  if (session.user.role !== "ADMIN") {
    logger.warn(
      {
        userId: session.user.id,
        role: session.user.role,
        path: request?.url ? safePathname(request.url) : undefined,
      },
      "Forbidden admin API access attempt"
    );
    return {
      session: null,
      errorResponse: NextResponse.json(
        { success: false, message: "Forbidden: Admin access required" },
        { status: 403 }
      ),
    };
  }

  return { session, errorResponse: null };
}

export async function requireOwnerOrAdmin(ownerUserId, request) {
  const { session, errorResponse } = await requireAuth(request);
  if (errorResponse) {
    return { session: null, errorResponse };
  }

  if (session.user.role === "ADMIN") {
    return { session, errorResponse: null };
  }

  // If the resource has an assigned owner, strictly enforce ownership
  if (ownerUserId !== null && ownerUserId !== undefined) {
    if (String(ownerUserId) !== String(session.user.id)) {
      logger.warn(
        {
          userId: session.user.id,
          ownerUserId,
          path: request?.url ? safePathname(request.url) : undefined,
        },
        "Forbidden cross-user resource access attempt"
      );
      return {
        session: null,
        errorResponse: NextResponse.json(
          { success: false, message: "Forbidden: You do not have access to this resource" },
          { status: 403 }
        ),
      };
    }
  }

  return { session, errorResponse: null };
}

export function isSafeCallbackUrl(url, fallback = "/home") {
  if (typeof url !== "string" || !url.startsWith("/") || url.startsWith("//")) {
    return fallback;
  }
  return url;
}

function safePathname(rawUrl) {
  try {
    return new URL(rawUrl).pathname;
  } catch {
    return undefined;
  }
}
