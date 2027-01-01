import { getServerSession } from 'next-auth';
import { GET as dashboardGET } from '../../app/api/dashboard/stats/route';
import { GET as notificationsGET } from '../../app/api/admin/notifications/route';
import { GET as productsGET, POST as productsPOST } from '../../app/api/products/route';
import { GET as productIdGET, PUT as productIdPUT, DELETE as productIdDELETE } from '../../app/api/products/[id]/route';
import { POST as repairsPOST } from '../../app/api/repairs/route';
import { GET as repairIdGET, PUT as repairIdPUT, DELETE as repairIdDELETE } from '../../app/api/repairs/[id]/route';
import { GET as warrantyRepairsGET, POST as warrantyRepairsPOST } from '../../app/api/warranty/[serial]/repairs/route';
import { GET as diagSystemGET } from '../../app/api/diagnostics/system/route';
import { GET as diagHoistingGET } from '../../app/api/diagnostics/hoisting-engine/route';
import { GET as diagRulesGET } from '../../app/api/diagnostics/rules/route';
import * as productsService from '../../services/products.service';
import * as repairService from '../../services/repair.service';
import * as productRepository from '../../repositories/product.repository';

jest.mock('../../services/products.service');
jest.mock('../../services/repair.service');
jest.mock('../../repositories/product.repository');

describe('Server-Side RBAC & Resource Ownership Security', () => {
    beforeEach(() => {
        jest.clearAllMocks();
    });

    describe('Unauthenticated access returns 401', () => {
        beforeEach(() => {
            getServerSession.mockResolvedValue(null);
        });

        test.each([
            ['GET /api/dashboard/stats', () => dashboardGET(new Request('http://localhost/api/dashboard/stats'))],
            ['GET /api/admin/notifications', () => notificationsGET(new Request('http://localhost/api/admin/notifications'))],
            ['GET /api/products', () => productsGET(new Request('http://localhost/api/products'))],
            ['POST /api/products', () => productsPOST(new Request('http://localhost/api/products', { method: 'POST', body: '{}' }))],
            ['GET /api/products/1', () => productIdGET(new Request('http://localhost/api/products/1'), { params: Promise.resolve({ id: '1' }) })],
            ['PUT /api/products/1', () => productIdPUT(new Request('http://localhost/api/products/1', { method: 'PUT', body: '{}' }), { params: Promise.resolve({ id: '1' }) })],
            ['DELETE /api/products/1', () => productIdDELETE(new Request('http://localhost/api/products/1', { method: 'DELETE' }), { params: Promise.resolve({ id: '1' }) })],
            ['POST /api/repairs', () => repairsPOST(new Request('http://localhost/api/repairs', { method: 'POST', body: '{}' }))],
            ['GET /api/repairs/1', () => repairIdGET(new Request('http://localhost/api/repairs/1'), { params: Promise.resolve({ id: '1' }) })],
            ['PUT /api/repairs/1', () => repairIdPUT(new Request('http://localhost/api/repairs/1', { method: 'PUT', body: '{}' }), { params: Promise.resolve({ id: '1' }) })],
            ['DELETE /api/repairs/1', () => repairIdDELETE(new Request('http://localhost/api/repairs/1', { method: 'DELETE' }), { params: Promise.resolve({ id: '1' }) })],
            ['GET /api/warranty/SN1/repairs', () => warrantyRepairsGET(new Request('http://localhost/api/warranty/SN1/repairs'), { params: Promise.resolve({ serial: 'SN1' }) })],
            ['POST /api/warranty/SN1/repairs', () => warrantyRepairsPOST(new Request('http://localhost/api/warranty/SN1/repairs', { method: 'POST', body: '{}' }), { params: Promise.resolve({ serial: 'SN1' }) })],
            ['GET /api/diagnostics/system', () => diagSystemGET(new Request('http://localhost/api/diagnostics/system'))],
            ['GET /api/diagnostics/hoisting-engine', () => diagHoistingGET(new Request('http://localhost/api/diagnostics/hoisting-engine'))],
            ['GET /api/diagnostics/rules', () => diagRulesGET(new Request('http://localhost/api/diagnostics/rules'))],
        ])('%s rejects unauthenticated request with 401', async (_label, invoke) => {
            const res = await invoke();
            expect(res.status).toBe(401);
        });
    });

    describe('USER role cannot access ADMIN-only endpoints (403)', () => {
        beforeEach(() => {
            getServerSession.mockResolvedValue({ user: { id: 2, role: 'USER', email: 'user@boat.com' } });
        });

        test.each([
            ['GET /api/dashboard/stats', () => dashboardGET(new Request('http://localhost/api/dashboard/stats'))],
            ['GET /api/admin/notifications', () => notificationsGET(new Request('http://localhost/api/admin/notifications'))],
            ['POST /api/products', () => productsPOST(new Request('http://localhost/api/products', { method: 'POST', body: '{}' }))],
            ['PUT /api/products/1', () => productIdPUT(new Request('http://localhost/api/products/1', { method: 'PUT', body: '{}' }), { params: Promise.resolve({ id: '1' }) })],
            ['DELETE /api/products/1', () => productIdDELETE(new Request('http://localhost/api/products/1', { method: 'DELETE' }), { params: Promise.resolve({ id: '1' }) })],
            ['POST /api/repairs', () => repairsPOST(new Request('http://localhost/api/repairs', { method: 'POST', body: '{}' }))],
            ['PUT /api/repairs/1', () => repairIdPUT(new Request('http://localhost/api/repairs/1', { method: 'PUT', body: '{}' }), { params: Promise.resolve({ id: '1' }) })],
            ['DELETE /api/repairs/1', () => repairIdDELETE(new Request('http://localhost/api/repairs/1', { method: 'DELETE' }), { params: Promise.resolve({ id: '1' }) })],
            ['GET /api/diagnostics/system', () => diagSystemGET(new Request('http://localhost/api/diagnostics/system'))],
            ['GET /api/diagnostics/hoisting-engine', () => diagHoistingGET(new Request('http://localhost/api/diagnostics/hoisting-engine'))],
            ['GET /api/diagnostics/rules', () => diagRulesGET(new Request('http://localhost/api/diagnostics/rules'))],
        ])('%s rejects USER with 403', async (_label, invoke) => {
            const res = await invoke();
            expect(res.status).toBe(403);
        });
    });

    describe('Cross-user resource ownership enforcement (403)', () => {
        beforeEach(() => {
            getServerSession.mockResolvedValue({ user: { id: 2, role: 'USER', email: 'user2@boat.com' } });
        });

        test('GET /api/products filters out products owned by other users', async () => {
            productsService.getAllProducts.mockResolvedValue([
                { id: 1, serialNumber: 'OWN', userId: 2 },
                { id: 2, serialNumber: 'OTHER', userId: 99 },
                { id: 3, serialNumber: 'SHARED', userId: null },
            ]);

            const res = await productsGET(new Request('http://localhost/api/products'));
            expect(res.status).toBe(200);
            const data = await res.json();
            expect(data.map((p) => p.serialNumber)).toEqual(['OWN', 'SHARED']);
        });

        test('GET /api/products/[id] blocks access to another user product', async () => {
            productsService.getProductById.mockResolvedValue({ id: 5, serialNumber: 'SN5', userId: 99 });
            const res = await productIdGET(new Request('http://localhost/api/products/5'), {
                params: Promise.resolve({ id: '5' }),
            });
            expect(res.status).toBe(403);
        });

        test('GET /api/repairs/[id] blocks access to another user repair', async () => {
            repairService.getRepairById.mockResolvedValue({ id: 10, issue: 'Battery dead', product: { userId: 99 } });
            const res = await repairIdGET(new Request('http://localhost/api/repairs/10'), {
                params: Promise.resolve({ id: '10' }),
            });
            expect(res.status).toBe(403);
        });

        test('GET /api/warranty/[serial]/repairs blocks access to another user product repairs', async () => {
            productRepository.findProductBySerialNumber.mockResolvedValue({ id: 5, serialNumber: 'SN5', userId: 99 });
            const res = await warrantyRepairsGET(new Request('http://localhost/api/warranty/SN5/repairs'), {
                params: Promise.resolve({ serial: 'SN5' }),
            });
            expect(res.status).toBe(403);
        });

        test('POST /api/warranty/[serial]/repairs blocks repair creation on another user product', async () => {
            productRepository.findProductBySerialNumber.mockResolvedValue({ id: 5, serialNumber: 'SN5', userId: 99, isActive: true });
            const res = await warrantyRepairsPOST(
                new Request('http://localhost/api/warranty/SN5/repairs', {
                    method: 'POST',
                    body: JSON.stringify({ issue: 'Left earbud stopped charging' }),
                }),
                { params: Promise.resolve({ serial: 'SN5' }) }
            );
            expect(res.status).toBe(403);
            expect(repairService.addRepair).not.toHaveBeenCalled();
        });

        test('POST /api/warranty/[serial]/repairs validates issue length with Zod', async () => {
            const res = await warrantyRepairsPOST(
                new Request('http://localhost/api/warranty/SN5/repairs', {
                    method: 'POST',
                    body: JSON.stringify({ issue: 'bad' }),
                }),
                { params: Promise.resolve({ serial: 'SN5' }) }
            );
            expect(res.status).toBe(400);
        });

        test('POST /api/warranty/[serial]/repairs allows owner with valid issue', async () => {
            productRepository.findProductBySerialNumber.mockResolvedValue({ id: 5, serialNumber: 'SN5', userId: 2, isActive: true });
            repairService.addRepair.mockResolvedValue({ id: 22, issue: 'Speaker crackling loudly', productId: 5 });

            const res = await warrantyRepairsPOST(
                new Request('http://localhost/api/warranty/SN5/repairs', {
                    method: 'POST',
                    body: JSON.stringify({ issue: 'Speaker crackling loudly' }),
                }),
                { params: Promise.resolve({ serial: 'SN5' }) }
            );
            expect(res.status).toBe(201);
        });
    });

    describe('Input validation & safe error status codes', () => {
        beforeEach(() => {
            getServerSession.mockResolvedValue({ user: { id: 1, role: 'ADMIN', email: 'admin@boat.com' } });
        });

        test('GET /api/products/[id] rejects invalid ID with 400', async () => {
            const res = await productIdGET(new Request('http://localhost/api/products/not-a-number'), {
                params: Promise.resolve({ id: 'not-a-number' }),
            });
            expect(res.status).toBe(400);
        });

        test('PUT /api/products/[id] rejects empty payload with 400', async () => {
            const res = await productIdPUT(
                new Request('http://localhost/api/products/1', {
                    method: 'PUT',
                    body: JSON.stringify({}),
                }),
                { params: Promise.resolve({ id: '1' }) }
            );
            expect(res.status).toBe(400);
        });
    });
});
