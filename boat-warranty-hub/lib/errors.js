import { NextResponse } from "next/server";
import logger from "@/lib/logger";

export class AppError extends Error {
  constructor(message, statusCode = 500, code = "INTERNAL_ERROR") {
    super(message);
    this.name = this.constructor.name;
    this.statusCode = statusCode;
    this.code = code;
    this.isOperational = true;
  }
}

export class ValidationError extends AppError {
  constructor(message = "Validation failed", details = undefined) {
    super(message, 400, "VALIDATION_ERROR");
    this.details = details;
  }
}

export class UnauthorizedError extends AppError {
  constructor(message = "Unauthorized") {
    super(message, 401, "UNAUTHORIZED");
  }
}

export class ForbiddenError extends AppError {
  constructor(message = "Forbidden") {
    super(message, 403, "FORBIDDEN");
  }
}

export class NotFoundError extends AppError {
  constructor(message = "Resource not found") {
    super(message, 404, "NOT_FOUND");
  }
}

export class ConflictError extends AppError {
  constructor(message = "Resource already exists") {
    super(message, 409, "CONFLICT");
  }
}

export function parsePositiveIntId(raw) {
  if (typeof raw === "number") {
    return Number.isSafeInteger(raw) && raw > 0 ? raw : null;
  }
  if (typeof raw !== "string" || !/^\d+$/.test(raw.trim())) {
    return null;
  }
  const parsed = Number(raw.trim());
  return Number.isSafeInteger(parsed) && parsed > 0 ? parsed : null;
}

export function handleApiError(error, defaultMessage = "Internal server error", context = {}) {
  if (error instanceof AppError) {
    const payload = {
      success: false,
      message: error.message,
    };
    if (error.details) {
      payload.errors = error.details;
    }
    return NextResponse.json(payload, { status: error.statusCode });
  }

  // Map common Prisma errors without exposing raw database details
  if (error?.code === "P2002") {
    return NextResponse.json(
      { success: false, message: "A record with this value already exists" },
      { status: 409 }
    );
  }
  if (error?.code === "P2025") {
    return NextResponse.json(
      { success: false, message: "Resource not found" },
      { status: 404 }
    );
  }
  if (error?.code === "P2003") {
    return NextResponse.json(
      { success: false, message: "Invalid reference provided" },
      { status: 400 }
    );
  }

  // Log safe error summary without leaking secrets or tokens
  logger.error(
    {
      ...context,
      errorName: error?.name,
      errorCode: error?.code,
      errorMessage: error?.message,
    },
    defaultMessage
  );

  return NextResponse.json(
    { success: false, message: defaultMessage },
    { status: 500 }
  );
}

export function sanitizeFileNameSegment(value) {
  return String(value || "document")
    .replace(/[^a-zA-Z0-9_-]/g, "_")
    .replace(/_+/g, "_")
    .slice(0, 64);
}
