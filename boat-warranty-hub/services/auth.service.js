import { createUser, findUserByEmail, findUserByEmailOrPhone } from "../repositories/user.repository";
import bcrypt from "bcryptjs";
import { ConflictError, UnauthorizedError, ValidationError } from "@/lib/errors";

function sanitizeUser(user) {
    if (!user) return null;
    const { password: _password, ...safeUser } = user;
    void _password;
    return safeUser;
}

function normalizeEmail(email) {
    if (typeof email !== "string") return "";
    return email.trim().toLowerCase();
}

export async function registration(data) {
    // Explicitly strip client-supplied role and confirmPassword to prevent privilege escalation
    const { confirmPassword: _confirmPassword, role: _clientRole, ...userData } = data;
    void _confirmPassword;
    void _clientRole;

    const normalizedEmail = normalizeEmail(userData.email);
    const existingUser = await findUserByEmail(normalizedEmail);

    if (existingUser) {
        throw new ConflictError("User already exists");
    }

    const hashedPassword = await bcrypt.hash(userData.password, 10);

    const user = await createUser({
        ...userData,
        email: normalizedEmail,
        password: hashedPassword,
        role: "USER",
    });

    return sanitizeUser(user);
}

export async function loginUser({ email, password }) {
    const identifier = typeof email === "string" ? email.trim() : "";
    const normalizedIdentifier = identifier.includes("@") ? identifier.toLowerCase() : identifier;

    const user = await findUserByEmailOrPhone(normalizedIdentifier);
    if (!user || !user.password || typeof password !== "string") {
        throw new UnauthorizedError("Invalid email or password");
    }

    const isPassword = await bcrypt.compare(password, user.password);
    if (!isPassword) {
        throw new UnauthorizedError("Invalid email or password");
    }

    return sanitizeUser(user);
}

export async function findOrCreateOAuthUser({ name, email, emailVerified = true }) {
    const normalizedEmail = normalizeEmail(email);
    if (!normalizedEmail) {
        throw new ValidationError("OAuth provider did not return a valid email address");
    }

    if (emailVerified === false) {
        throw new UnauthorizedError("OAuth email address is not verified");
    }

    const existingUser = await findUserByEmail(normalizedEmail);
    if (existingUser) {
        // Associate login with existing account; preserve DB role and never overwrite password
        return sanitizeUser(existingUser);
    }

    const fallbackName = normalizedEmail.split("@")[0].slice(0, 100) || "boAt User";
    const safeName = typeof name === "string" && name.trim().length > 0
        ? name.trim().slice(0, 100)
        : fallbackName;

    // New OAuth users ALWAYS receive the least-privilege USER role
    const newUser = await createUser({
        name: safeName,
        email: normalizedEmail,
        password: null,
        phone: null,
        role: "USER",
    });

    return sanitizeUser(newUser);
}
