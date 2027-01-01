import '@testing-library/jest-dom';

// Global test setup
// Mock Prisma
jest.mock('@/lib/prisma', () => require('./__mocks__/prisma'));

// Mock Auth
jest.mock('@/lib/auth', () => require('./__mocks__/auth'));

// Mock Storage
jest.mock('@/lib/storage', () => require('./__mocks__/storage'));

// Mock Logger
jest.mock('@/lib/logger', () => require('./__mocks__/logger'));

// Mock next-auth getServerSession globally (defaults to null / unauthenticated unless overridden in tests)
jest.mock('next-auth', () => ({
    __esModule: true,
    default: jest.fn(() => jest.fn()),
    getServerSession: jest.fn(),
}));

// Mock Next.js Navigation
jest.mock('next/navigation', () => ({
    useRouter: () => ({
        push: jest.fn(),
        back: jest.fn(),
        forward: jest.fn(),
        refresh: jest.fn(),
        replace: jest.fn(),
    }),
    useParams: () => ({ id: '1' }),
    useSearchParams: () => new URLSearchParams(),
    usePathname: () => '/',
}));

// Mock next/router
jest.mock('next/router', () => ({
    useRouter: () => ({
        push: jest.fn(),
        back: jest.fn(),
    }),
}));

// Mock NextAuth React
jest.mock('next-auth/react', () => ({
    useSession: () => ({
        data: { user: { id: 1, email: 'admin@boat.com', name: 'Admin', role: 'ADMIN' } },
        status: 'authenticated',
    }),
    signIn: jest.fn(),
    signOut: jest.fn(),
    getProviders: jest.fn().mockResolvedValue({ credentials: { id: 'credentials', name: 'Credentials' } }),
}));

// Clear all mocks before each test
beforeEach(() => {
    jest.clearAllMocks();
});
