import { getServerSession } from 'next-auth';
import { GET } from '../../app/api/admin/notifications/route';
import * as repairService from '../../services/repair.service';

jest.mock('../../services/repair.service');

describe('Admin Notifications API', () => {
    beforeEach(() => {
        jest.clearAllMocks();
        getServerSession.mockResolvedValue({ user: { id: 1, role: 'ADMIN', email: 'admin@boat.com' } });
    });

    describe('GET /api/admin/notifications', () => {
        test('returns 200 and notifications mapped correctly', async () => {
            repairService.getAdminNotifications.mockResolvedValue({
                pendingCount: 1,
                totalCount: 2,
                notifications: [
                    {
                        id: 'repair-1',
                        repairId: 1,
                        type: 'REPAIR_REQUEST',
                        title: 'Repair Ticket #1',
                        status: 'PENDING',
                        context: 'warning',
                    },
                    {
                        id: 'repair-2',
                        repairId: 2,
                        type: 'REPAIR_REQUEST',
                        title: 'Repair Ticket #2',
                        status: 'COMPLETED',
                        context: 'success',
                    },
                ],
            });

            const req = new Request('http://localhost/api/admin/notifications');
            const res = await GET(req);
            
            expect(res.status).toBe(200);
            const body = await res.json();
            expect(body.success).toBe(true);
            expect(body.pendingCount).toBe(1);
            expect(body.totalCount).toBe(2);
            expect(body.data[0].context).toBe('warning'); // because PENDING
            expect(body.data[1].context).toBe('success'); // because COMPLETED
        });

        test('returns 500 on error', async () => {
            repairService.getAdminNotifications.mockRejectedValue(new Error('DB error'));
            
            const req = new Request('http://localhost/api/admin/notifications');
            const res = await GET(req);
            
            expect(res.status).toBe(500);
            const body = await res.json();
            expect(body.success).toBe(false);
            expect(body.message).toBe("Failed to fetch notifications");
        });
    });
});
