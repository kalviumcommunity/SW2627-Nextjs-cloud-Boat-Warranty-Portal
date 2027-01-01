import { buildAuthOptions, isGoogleOAuthConfigured } from '../../lib/auth';
import * as authService from '../../services/auth.service';

jest.unmock('@/lib/auth');
jest.mock('../../services/auth.service');

describe('Google OAuth & NextAuth Configuration', () => {
    beforeEach(() => {
        jest.clearAllMocks();
    });

    describe('isGoogleOAuthConfigured', () => {
        test('returns false when env vars are missing', () => {
            expect(isGoogleOAuthConfigured({})).toBe(false);
            expect(isGoogleOAuthConfigured({ GOOGLE_CLIENT_ID: 'only-id' })).toBe(false);
            expect(isGoogleOAuthConfigured({ GOOGLE_CLIENT_SECRET: 'only-secret' })).toBe(false);
            expect(isGoogleOAuthConfigured({ GOOGLE_CLIENT_ID: '   ', GOOGLE_CLIENT_SECRET: 'secret' })).toBe(false);
        });

        test('returns true when both client id and secret are set', () => {
            expect(
                isGoogleOAuthConfigured({
                    GOOGLE_CLIENT_ID: 'client-id.apps.googleusercontent.com',
                    GOOGLE_CLIENT_SECRET: 'client-secret',
                })
            ).toBe(true);
        });
    });

    describe('buildAuthOptions providers', () => {
        test('registers only Credentials provider when Google env vars are missing', () => {
            const options = buildAuthOptions({ NEXTAUTH_SECRET: 'test-secret' });
            expect(options.providers).toHaveLength(1);
            expect(options.providers[0].id).toBe('credentials');
        });

        test('registers Credentials and Google providers when Google env vars are set', () => {
            const options = buildAuthOptions({
                NEXTAUTH_SECRET: 'test-secret',
                GOOGLE_CLIENT_ID: 'google-id',
                GOOGLE_CLIENT_SECRET: 'google-secret',
            });
            const providerIds = options.providers.map((p) => p.id);
            expect(providerIds).toContain('credentials');
            expect(providerIds).toContain('google');
        });

        test('sets JWT strategy with explicit session maxAge', () => {
            const options = buildAuthOptions({ NEXTAUTH_SECRET: 'test-secret' });
            expect(options.session.strategy).toBe('jwt');
            expect(options.session.maxAge).toBe(24 * 60 * 60);
        });
    });

    describe('callbacks.signIn (Google OAuth)', () => {
        const options = buildAuthOptions({
            NEXTAUTH_SECRET: 'test-secret',
            GOOGLE_CLIENT_ID: 'google-id',
            GOOGLE_CLIENT_SECRET: 'google-secret',
        });

        test('links/creates OAuth user and assigns server-verified id and USER role', async () => {
            authService.findOrCreateOAuthUser.mockResolvedValue({
                id: 42,
                name: 'Jane Doe',
                email: 'jane@example.com',
                role: 'USER',
            });

            const user = { name: 'Jane Doe', email: 'jane@example.com', role: 'ADMIN' };
            const result = await options.callbacks.signIn({
                user,
                account: { provider: 'google' },
                profile: { email_verified: true, email: 'jane@example.com', name: 'Jane Doe' },
            });

            expect(result).toBe(true);
            expect(authService.findOrCreateOAuthUser).toHaveBeenCalledWith({
                name: 'Jane Doe',
                email: 'jane@example.com',
                emailVerified: true,
            });
            expect(user.id).toBe(42);
            expect(user.role).toBe('USER');
        });

        test('preserves existing ADMIN role when existing admin links Google account', async () => {
            authService.findOrCreateOAuthUser.mockResolvedValue({
                id: 1,
                name: 'Admin User',
                email: 'admin@boat.com',
                role: 'ADMIN',
            });

            const user = { name: 'Admin User', email: 'admin@boat.com' };
            const result = await options.callbacks.signIn({
                user,
                account: { provider: 'google' },
                profile: { email_verified: true },
            });

            expect(result).toBe(true);
            expect(user.id).toBe(1);
            expect(user.role).toBe('ADMIN');
        });

        test('rejects Google OAuth sign-in safely when account resolution fails', async () => {
            authService.findOrCreateOAuthUser.mockRejectedValue(
                new Error('OAuth email address is not verified')
            );

            const result = await options.callbacks.signIn({
                user: { name: 'Unverified', email: 'bad@example.com' },
                account: { provider: 'google' },
                profile: { email_verified: false },
            });

            expect(result).toBe('/login?error=OAuthAccountError');
        });

        test('allows credentials provider signIn without calling OAuth helper', async () => {
            const result = await options.callbacks.signIn({
                user: { id: 1, role: 'USER' },
                account: { provider: 'credentials' },
            });

            expect(result).toBe(true);
            expect(authService.findOrCreateOAuthUser).not.toHaveBeenCalled();
        });
    });

    describe('callbacks.jwt and callbacks.session', () => {
        const options = buildAuthOptions({ NEXTAUTH_SECRET: 'test-secret' });

        test('clamps unknown roles to USER in jwt callback', async () => {
            const token = await options.callbacks.jwt({
                token: {},
                user: { id: 7, role: 'SUPERADMIN' },
                account: { provider: 'google' },
            });
            expect(token.id).toBe(7);
            expect(token.role).toBe('USER');
            expect(token.provider).toBe('google');
        });

        test('returns safe session object without password hash', async () => {
            const session = await options.callbacks.session({
                session: { user: { name: 'Jane', email: 'jane@example.com', password: 'secret-hash' } },
                token: { id: 7, role: 'USER' },
            });

            expect(session.user).toEqual({
                name: 'Jane',
                email: 'jane@example.com',
                image: null,
                id: 7,
                role: 'USER',
            });
            expect(session.user).not.toHaveProperty('password');
        });

        test('returns null session when token is missing id', async () => {
            const session = await options.callbacks.session({
                session: { user: {} },
                token: {},
            });
            expect(session).toBeNull();
        });
    });
});
