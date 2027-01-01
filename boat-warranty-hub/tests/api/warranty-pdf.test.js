import { getServerSession } from 'next-auth';
import { GET, POST } from '../../app/api/products/[id]/warranty-pdf/route';
import * as uploadService from '../../services/upload.service';
import * as productsService from '../../services/products.service';

jest.mock('../../services/upload.service');
jest.mock('../../services/products.service');

describe('Warranty PDF API Security & Validation', () => {
    beforeEach(() => {
        jest.clearAllMocks();
    });

    const makePdfRequest = (file) => {
        const formData = new FormData();
        if (file) formData.append('file', file);
        return {
            url: 'http://localhost/api/products/1/warranty-pdf',
            formData: async () => formData,
        };
    };

    test('POST rejects unauthenticated upload with 401', async () => {
        getServerSession.mockResolvedValue(null);
        const res = await POST(makePdfRequest(null), { params: Promise.resolve({ id: '1' }) });
        expect(res.status).toBe(401);
    });

    test('POST rejects USER role with 403', async () => {
        getServerSession.mockResolvedValue({ user: { id: 2, role: 'USER' } });
        const res = await POST(makePdfRequest(null), { params: Promise.resolve({ id: '1' }) });
        expect(res.status).toBe(403);
    });

    test('POST rejects non-PDF MIME type with 400', async () => {
        getServerSession.mockResolvedValue({ user: { id: 1, role: 'ADMIN' } });
        const fakeText = new File(['hello'], 'doc.txt', { type: 'text/plain' });
        const res = await POST(makePdfRequest(fakeText), { params: Promise.resolve({ id: '1' }) });
        expect(res.status).toBe(400);
    });

    test('POST rejects spoofed PDF without %PDF- magic bytes', async () => {
        getServerSession.mockResolvedValue({ user: { id: 1, role: 'ADMIN' } });
        const spoofed = new File(['not a real pdf'], 'evil.pdf', { type: 'application/pdf' });
        const res = await POST(makePdfRequest(spoofed), { params: Promise.resolve({ id: '1' }) });
        expect(res.status).toBe(400);
        expect((await res.json()).message).toMatch(/valid PDF/i);
    });

    test('POST rejects PDF larger than 5 MB', async () => {
        getServerSession.mockResolvedValue({ user: { id: 1, role: 'ADMIN' } });
        const bigBuffer = Buffer.alloc(5 * 1024 * 1024 + 10);
        Buffer.from('%PDF-1.4').copy(bigBuffer);
        const bigFile = new File([bigBuffer], 'huge.pdf', { type: 'application/pdf' });
        const res = await POST(makePdfRequest(bigFile), { params: Promise.resolve({ id: '1' }) });
        expect(res.status).toBe(400);
    });

    test('POST uploads valid PDF for ADMIN', async () => {
        getServerSession.mockResolvedValue({ user: { id: 1, role: 'ADMIN' } });
        const validPdf = new File(['%PDF-1.4\nvalid content'], 'cert.pdf', { type: 'application/pdf' });
        uploadService.uploadProductWarrantyPdf.mockResolvedValue({ id: 1, warrantyPdfUrl: 'SN1.pdf' });

        const res = await POST(makePdfRequest(validPdf), { params: Promise.resolve({ id: '1' }) });
        expect(res.status).toBe(200);
        expect((await res.json()).success).toBe(true);
    });

    test('GET blocks USER from downloading another user certificate', async () => {
        getServerSession.mockResolvedValue({ user: { id: 2, role: 'USER' } });
        productsService.getProductById.mockResolvedValue({ id: 1, userId: 99 });

        const res = await GET(new Request('http://localhost/api/products/1/warranty-pdf'), {
            params: Promise.resolve({ id: '1' }),
        });
        expect(res.status).toBe(403);
    });

    test('GET redirects owner to signed URL', async () => {
        getServerSession.mockResolvedValue({ user: { id: 2, role: 'USER' } });
        productsService.getProductById.mockResolvedValue({ id: 1, userId: 2 });
        uploadService.getWarrantyPdf.mockResolvedValue('https://storage.example.com/signed.pdf');

        const res = await GET(new Request('http://localhost/api/products/1/warranty-pdf'), {
            params: Promise.resolve({ id: '1' }),
        });
        expect([302, 307]).toContain(res.status);
        expect(res.headers.get('location')).toBe('https://storage.example.com/signed.pdf');
    });
});
