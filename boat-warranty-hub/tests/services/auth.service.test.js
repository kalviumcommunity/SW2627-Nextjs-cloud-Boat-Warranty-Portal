import * as authService from '../../services/auth.service';
import * as userRepository from '../../repositories/user.repository';
import bcrypt from 'bcryptjs';

jest.mock('../../repositories/user.repository');
jest.mock('bcryptjs');

describe('Auth Service', () => {
    beforeEach(() => {
        jest.clearAllMocks();
    });

    describe('registration', () => {
        test('throws error if user already exists', async () => {
            userRepository.findUserByEmail.mockResolvedValue({ id: 1 });
            await expect(authService.registration({ email: 'test@test.com' }))
                .rejects.toThrow("User already exists");
        });

        test('creates user and returns safe user', async () => {
            userRepository.findUserByEmail.mockResolvedValue(null);
            bcrypt.hash.mockResolvedValue('hashed_password');
            const createdUser = { id: 1, email: 'test@test.com', password: 'hashed_password', role: 'USER' };
            userRepository.createUser.mockResolvedValue(createdUser);

            const result = await authService.registration({
                email: 'test@test.com',
                password: 'password123',
                confirmPassword: 'password123'
            });

            expect(userRepository.createUser).toHaveBeenCalledWith({
                email: 'test@test.com',
                password: 'hashed_password',
                role: 'USER'
            });
            expect(result).not.toHaveProperty('password');
            expect(result.email).toBe('test@test.com');
        });
    });

    describe('loginUser', () => {
        test('throws error if user not found', async () => {
            userRepository.findUserByEmailOrPhone.mockResolvedValue(null);
            await expect(authService.loginUser({ email: 'test@test.com', password: 'password123' }))
                .rejects.toThrow("Invalid email or password");
        });

        test('throws error if password does not match', async () => {
            userRepository.findUserByEmailOrPhone.mockResolvedValue({ id: 1, password: 'hashed_password' });
            bcrypt.compare.mockResolvedValue(false);
            await expect(authService.loginUser({ email: 'test@test.com', password: 'wrongpassword' }))
                .rejects.toThrow("Invalid email or password");
        });

        test('rejects credential login for OAuth-only user with null password', async () => {
            userRepository.findUserByEmailOrPhone.mockResolvedValue({ id: 1, email: 'oauth@test.com', password: null });
            await expect(authService.loginUser({ email: 'oauth@test.com', password: 'password123' }))
                .rejects.toThrow("Invalid email or password");
            expect(bcrypt.compare).not.toHaveBeenCalled();
        });

        test('strips client-supplied role during registration', async () => {
            userRepository.findUserByEmail.mockResolvedValue(null);
            bcrypt.hash.mockResolvedValue('hashed_password');
            userRepository.createUser.mockResolvedValue({ id: 2, email: 'attacker@test.com', password: 'hashed_password', role: 'USER' });

            await authService.registration({
                email: 'ATTACKER@TEST.COM',
                password: 'password123',
                role: 'ADMIN',
            });

            expect(userRepository.createUser).toHaveBeenCalledWith({
                email: 'attacker@test.com',
                password: 'hashed_password',
                role: 'USER',
            });
        });

        test('returns safe user if login is successful', async () => {
            userRepository.findUserByEmailOrPhone.mockResolvedValue({ id: 1, email: 'test@test.com', password: 'hashed_password' });
            bcrypt.compare.mockResolvedValue(true);
            
            const result = await authService.loginUser({ email: 'test@test.com', password: 'password123' });
            
            expect(result).not.toHaveProperty('password');
            expect(result.email).toBe('test@test.com');
        });
    });

    describe('findOrCreateOAuthUser', () => {
        test('rejects missing email', async () => {
            await expect(authService.findOrCreateOAuthUser({ name: 'No Email', email: '' }))
                .rejects.toThrow('OAuth provider did not return a valid email address');
        });

        test('rejects unverified email', async () => {
            await expect(authService.findOrCreateOAuthUser({ name: 'Unverified', email: 'u@test.com', emailVerified: false }))
                .rejects.toThrow('OAuth email address is not verified');
        });

        test('associates with existing account without creating duplicate or leaking password', async () => {
            userRepository.findUserByEmail.mockResolvedValue({
                id: 5,
                name: 'Existing',
                email: 'existing@test.com',
                password: 'hashed_password',
                role: 'ADMIN',
            });

            const result = await authService.findOrCreateOAuthUser({
                name: 'Different Name',
                email: 'EXISTING@test.com',
                emailVerified: true,
            });

            expect(userRepository.createUser).not.toHaveBeenCalled();
            expect(result.id).toBe(5);
            expect(result.role).toBe('ADMIN');
            expect(result).not.toHaveProperty('password');
        });

        test('creates new OAuth user with null password and USER role', async () => {
            userRepository.findUserByEmail.mockResolvedValue(null);
            userRepository.createUser.mockResolvedValue({
                id: 9,
                name: 'New Google User',
                email: 'new@test.com',
                password: null,
                role: 'USER',
            });

            const result = await authService.findOrCreateOAuthUser({
                name: 'New Google User',
                email: 'New@Test.com',
                emailVerified: true,
            });

            expect(userRepository.createUser).toHaveBeenCalledWith({
                name: 'New Google User',
                email: 'new@test.com',
                password: null,
                phone: null,
                role: 'USER',
            });
            expect(result.role).toBe('USER');
            expect(result).not.toHaveProperty('password');
        });
    });
});
