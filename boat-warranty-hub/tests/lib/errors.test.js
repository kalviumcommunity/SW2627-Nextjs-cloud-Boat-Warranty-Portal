import {
    ConflictError,
    NotFoundError,
    ValidationError,
    handleApiError,
    parsePositiveIntId,
    sanitizeFileNameSegment,
} from '../../lib/errors';

describe('Error & Safety Helpers (lib/errors)', () => {
    test('parsePositiveIntId accepts positive integers only', () => {
        expect(parsePositiveIntId('42')).toBe(42);
        expect(parsePositiveIntId(7)).toBe(7);
        expect(parsePositiveIntId('0')).toBeNull();
        expect(parsePositiveIntId('-5')).toBeNull();
        expect(parsePositiveIntId('12abc')).toBeNull();
        expect(parsePositiveIntId('1.5')).toBeNull();
        expect(parsePositiveIntId(null)).toBeNull();
    });

    test('sanitizeFileNameSegment removes path traversal characters', () => {
        expect(sanitizeFileNameSegment('../../etc/passwd')).toBe('_etc_passwd');
        expect(sanitizeFileNameSegment('SN-123_ABC')).toBe('SN-123_ABC');
    });

    test('handleApiError maps AppError subclasses to exact status codes', async () => {
        const res409 = handleApiError(new ConflictError('Already exists'));
        expect(res409.status).toBe(409);
        expect((await res409.json()).message).toBe('Already exists');

        const res404 = handleApiError(new NotFoundError('Missing'));
        expect(res404.status).toBe(404);

        const res400 = handleApiError(new ValidationError('Bad input', { email: ['Invalid'] }));
        expect(res400.status).toBe(400);
        expect((await res400.json()).errors.email).toEqual(['Invalid']);
    });

    test('handleApiError maps Prisma error codes safely', async () => {
        expect(handleApiError({ code: 'P2002' }).status).toBe(409);
        expect(handleApiError({ code: 'P2025' }).status).toBe(404);
        expect(handleApiError({ code: 'P2003' }).status).toBe(400);
    });

    test('handleApiError hides raw database errors on 500', async () => {
        const res = handleApiError(new Error('SELECT * FROM users WHERE password = secret'), 'Safe failure');
        expect(res.status).toBe(500);
        const body = await res.json();
        expect(body.message).toBe('Safe failure');
        expect(body.message).not.toContain('SELECT');
        expect(body).not.toHaveProperty('stack');
    });
});
