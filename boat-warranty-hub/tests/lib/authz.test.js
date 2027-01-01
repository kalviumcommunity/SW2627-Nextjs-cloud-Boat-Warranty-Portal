import { getServerSession } from 'next-auth';
import {
    requireAuth,
    requireAdmin,
    requireOwnerOrAdmin,
    isSafeCallbackUrl,
    isValidRole,
} from '../../lib/authz';

describe('Authorization Helpers (lib/authz)', () => {
    beforeEach(() => {
        jest.clearAllMocks();
    });

    test('isValidRole accepts only USER and ADMIN', () => {
        expect(isValidRole('USER')).toBe(true);
        expect(isValidRole('ADMIN')).toBe(true);
        expect(isValidRole('SUPERADMIN')).toBe(false);
        expect(isValidRole(undefined)).toBe(false);
    });

    test('isSafeCallbackUrl rejects external and protocol-relative redirects', () => {
        expect(isSafeCallbackUrl('/home')).toBe('/home');
        expect(isSafeCallbackUrl('/repair?serial=SN123')).toBe('/repair?serial=SN123');
        expect(isSafeCallbackUrl('https://evil.example/phish')).toBe('/home');
        expect(isSafeCallbackUrl('//evil.example/phish')).toBe('/home');
        expect(isSafeCallbackUrl(null)).toBe('/home');
    });

    test('requireAuth returns 401 when unauthenticated', async () => {
        getServerSession.mockResolvedValue(null);
        const { session, errorResponse } = await requireAuth(new Request('http://localhost/api/products'));
        expect(session).toBeNull();
        expect(errorResponse.status).toBe(401);
    });

    test('requireAuth returns 401 when session has invalid role', async () => {
        getServerSession.mockResolvedValue({ user: { id: 1, role: 'GUEST' } });
        const { session, errorResponse } = await requireAuth(new Request('http://localhost/api/products'));
        expect(session).toBeNull();
        expect(errorResponse.status).toBe(401);
    });

    test('requireAdmin returns 403 for USER role', async () => {
        getServerSession.mockResolvedValue({ user: { id: 2, role: 'USER' } });
        const { session, errorResponse } = await requireAdmin(new Request('http://localhost/api/dashboard/stats'));
        expect(session).toBeNull();
        expect(errorResponse.status).toBe(403);
    });

    test('requireAdmin allows ADMIN role', async () => {
        getServerSession.mockResolvedValue({ user: { id: 1, role: 'ADMIN' } });
        const { session, errorResponse } = await requireAdmin(new Request('http://localhost/api/dashboard/stats'));
        expect(errorResponse).toBeNull();
        expect(session.user.role).toBe('ADMIN');
    });

    test('requireOwnerOrAdmin denies USER accessing another user resource', async () => {
        getServerSession.mockResolvedValue({ user: { id: 2, role: 'USER' } });
        const { errorResponse } = await requireOwnerOrAdmin(99, new Request('http://localhost/api/repairs/1'));
        expect(errorResponse.status).toBe(403);
    });

    test('requireOwnerOrAdmin allows resource owner', async () => {
        getServerSession.mockResolvedValue({ user: { id: 2, role: 'USER' } });
        const { errorResponse } = await requireOwnerOrAdmin(2, new Request('http://localhost/api/repairs/1'));
        expect(errorResponse).toBeNull();
    });

    test('requireOwnerOrAdmin allows ADMIN on any user resource', async () => {
        getServerSession.mockResolvedValue({ user: { id: 1, role: 'ADMIN' } });
        const { errorResponse } = await requireOwnerOrAdmin(99, new Request('http://localhost/api/repairs/1'));
        expect(errorResponse).toBeNull();
    });
});
