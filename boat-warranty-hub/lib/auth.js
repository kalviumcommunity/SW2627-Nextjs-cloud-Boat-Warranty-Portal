import CredentialsProvider from "next-auth/providers/credentials";
import GoogleProvider from "next-auth/providers/google";
import { findOrCreateOAuthUser, loginUser } from "@/services/auth.service";
import logger from "@/lib/logger";

export function isGoogleOAuthConfigured(env = process.env) {
    return Boolean(
        env.GOOGLE_CLIENT_ID &&
        env.GOOGLE_CLIENT_ID.trim().length > 0 &&
        env.GOOGLE_CLIENT_SECRET &&
        env.GOOGLE_CLIENT_SECRET.trim().length > 0
    );
}

export function buildAuthOptions(env = process.env) {
    const providers = [
        CredentialsProvider({
            name: "Credentials",
            credentials: {
                email: {
                    label: "Email",
                    type: "email",
                },
                password: {
                    label: "Password",
                    type: "password",
                },
            },

            async authorize(credentials) {
                try {
                    const user = await loginUser(credentials || {});
                    if (user) {
                        logger.info(
                            { userId: user.id, role: user.role, provider: "credentials" },
                            "User logged in successfully"
                        );
                    }
                    return user;
                } catch {
                    logger.warn({ provider: "credentials" }, "Failed login attempt");
                    return null;
                }
            },
        }),
    ];

    if (isGoogleOAuthConfigured(env)) {
        providers.push(
            GoogleProvider({
                clientId: env.GOOGLE_CLIENT_ID,
                clientSecret: env.GOOGLE_CLIENT_SECRET,
            })
        );
    }

    return {
        providers,

        pages: {
            signIn: "/login",
            error: "/login",
        },

        session: {
            strategy: "jwt",
            maxAge: 24 * 60 * 60, // 24 hours
            updateAge: 60 * 60, // refresh JWT once per hour when active
        },

        callbacks: {
            async signIn({ user, account, profile }) {
                if (account?.provider === "google") {
                    try {
                        const emailVerified = profile?.email_verified;
                        const appUser = await findOrCreateOAuthUser({
                            name: user?.name || profile?.name,
                            email: user?.email || profile?.email,
                            emailVerified: emailVerified !== undefined ? emailVerified : true,
                        });

                        // Attach server-verified DB identity & role; never accept client-supplied roles
                        user.id = appUser.id;
                        user.role = appUser.role;
                        user.name = appUser.name;
                        user.email = appUser.email;

                        logger.info(
                            { userId: appUser.id, role: appUser.role, provider: "google" },
                            "Google OAuth login succeeded"
                        );
                        return true;
                    } catch (error) {
                        logger.warn(
                            { provider: "google", reason: error?.message },
                            "Google OAuth sign-in rejected"
                        );
                        return "/login?error=OAuthAccountError";
                    }
                }

                return true;
            },

            async jwt({ token, user, account }) {
                if (user) {
                    token.id = user.id;
                    token.role = user.role === "ADMIN" ? "ADMIN" : "USER";
                }
                if (account?.provider) {
                    token.provider = account.provider;
                }
                return token;
            },

            async session({ session, token }) {
                if (!token || !token.id) {
                    return null;
                }
                session.user = {
                    name: session.user?.name || token.name || null,
                    email: session.user?.email || token.email || null,
                    image: session.user?.image || token.picture || null,
                    id: token.id,
                    role: token.role === "ADMIN" ? "ADMIN" : "USER",
                };
                return session;
            },
        },

        secret: env.NEXTAUTH_SECRET,
    };
}

export const authOptions = buildAuthOptions();
