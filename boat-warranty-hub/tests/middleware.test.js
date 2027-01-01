import { middleware } from '../middleware';
import { getToken } from 'next-auth/jwt';
import { NextRequest } from 'next/server';

jest.mock('next-auth/jwt');

describe('Middleware', () => {
    beforeEach(() => {
        jest.clearAllMocks();
    });

    const createRequest = (pathname, method = 'GET') => {
        return new NextRequest(`http://localhost${pathname}`, { method });
    };

    test('allows public routes', async () => {
        const req = createRequest('/api/auth/login');
        const res = await middleware(req);
        expect(res).toBeDefined();
        expect(getToken).not.toHaveBeenCalled();
    });

    test('returns 401 if no token on protected route', async () => {
        getToken.mockResolvedValue(null);
        const req = createRequest('/api/dashboard');
        
        const res = await middleware(req);
        
        expect(res.status).toBe(401);
        const body = await res.json();
        expect(body.success).toBe(false);
    });

    test('returns 403 if admin route and user is not admin', async () => {
        getToken.mockResolvedValue({ role: 'USER' });
        const req = createRequest('/api/dashboard');
        
        const res = await middleware(req);
        
        expect(res.status).toBe(403);
        const body = await res.json();
        expect(body.success).toBe(false);
    });

    test('allows admin route if user is admin', async () => {
        getToken.mockResolvedValue({ role: 'ADMIN' });
        const req = createRequest('/api/dashboard');
        
        const res = await middleware(req);
        
        expect(res).toBeDefined();
    });

    test('allows normal protected route if user is authenticated', async () => {
        // e.g. GET /api/products is not in ADMIN_ONLY_ROUTES with GET method
        getToken.mockResolvedValue({ role: 'USER' });
        const req = createRequest('/api/products', 'GET');
        
        const res = await middleware(req);
        
        expect(res).toBeDefined();
    });

    test('allows public GET warranty lookup without token', async () => {
        const req = createRequest('/api/warranty/SN12345', 'GET');
        const res = await middleware(req);
        expect(res).toBeDefined();
        expect(getToken).not.toHaveBeenCalled();
    });

    test('requires authentication for POST /api/warranty/[serial]/repairs', async () => {
        getToken.mockResolvedValue(null);
        const req = createRequest('/api/warranty/SN12345/repairs', 'POST');
        const res = await middleware(req);
        expect(res.status).toBe(401);
    });

    test('blocks USER from /api/diagnostics routes with 403', async () => {
        getToken.mockResolvedValue({ role: 'USER' });
        const req = createRequest('/api/diagnostics/system', 'GET');
        const res = await middleware(req);
        expect(res.status).toBe(403);
    });

    test('redirects unauthenticated visitors from /admin to /admin/login', async () => {
        getToken.mockResolvedValue(null);
        const req = createRequest('/admin', 'GET');
        const res = await middleware(req);
        expect([302, 307]).toContain(res.status);
        expect(res.headers.get('location')).toContain('/admin/login');
    });

    test('redirects USER role from /add-product to /home', async () => {
        getToken.mockResolvedValue({ role: 'USER', id: 2 });
        const req = createRequest('/add-product', 'GET');
        const res = await middleware(req);
        expect([302, 307]).toContain(res.status);
        expect(res.headers.get('location')).toContain('/home');
    });

    test('allows /admin/login without token', async () => {
        const req = createRequest('/admin/login', 'GET');
        const res = await middleware(req);
        expect(res).toBeDefined();
        expect(getToken).not.toHaveBeenCalled();
    });
});
