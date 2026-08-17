import { Test, TestingModule } from '@nestjs/testing';
import { UnauthorizedException, BadRequestException } from '@nestjs/common';
import { JwtService } from '@nestjs/jwt';
import { ConfigService } from '@nestjs/config';
import { getRepositoryToken } from '@nestjs/typeorm';
import * as bcrypt from 'bcrypt';
import { AuthService } from './auth.service';
import { User } from '../users/entities/user.entity';
import { UserStatus } from '../users/enums/user-status.enum';
import { LoginHistory } from './entities/login-history.entity';

describe('AuthService', () => {
  let service: AuthService;
  let userRepository: any;
  let loginHistoryRepository: any;
  let jwtService: any;

  const mockUser = {
    id: 'user-uuid-1',
    email: 'test@example.com',
    password: '', // will be set in beforeEach
    firstName: 'Test',
    lastName: 'User',
    phone: '0800000000',
    avatar: null,
    status: UserStatus.ACTIVE,
    refreshToken: null,
    lastLoginAt: null,
    roles: [{ name: 'SALES', permissions: [{ name: 'customers:read' }] }],
  };

  beforeEach(async () => {
    mockUser.password = await bcrypt.hash('Password123', 10);

    userRepository = {
      findOne: jest.fn(),
      update: jest.fn(),
    };

    loginHistoryRepository = {
      create: jest.fn().mockReturnValue({}),
      save: jest.fn(),
    };

    jwtService = {
      signAsync: jest.fn().mockResolvedValue('mock-token'),
      verifyAsync: jest.fn(),
    };

    const module: TestingModule = await Test.createTestingModule({
      providers: [
        AuthService,
        { provide: getRepositoryToken(User), useValue: userRepository },
        { provide: getRepositoryToken(LoginHistory), useValue: loginHistoryRepository },
        { provide: JwtService, useValue: jwtService },
        {
          provide: ConfigService,
          useValue: {
            get: jest.fn((key: string, defaultVal?: string) => defaultVal || 'test-secret'),
          },
        },
      ],
    }).compile();

    service = module.get<AuthService>(AuthService);
  });

  describe('login', () => {
    it('should login successfully with correct credentials', async () => {
      userRepository.findOne.mockResolvedValue(mockUser);
      userRepository.update.mockResolvedValue({});

      const result = await service.login(
        { email: 'test@example.com', password: 'Password123' },
        '127.0.0.1',
        'test-agent',
      );

      expect(result.user.email).toBe('test@example.com');
      expect(result.tokens.accessToken).toBe('mock-token');
      expect(result.tokens.refreshToken).toBe('mock-token');
      expect(userRepository.update).toHaveBeenCalled();
    });

    it('should throw UnauthorizedException for non-existent user', async () => {
      userRepository.findOne.mockResolvedValue(null);

      await expect(
        service.login({ email: 'nonexist@example.com', password: 'any' }),
      ).rejects.toThrow(UnauthorizedException);
    });

    it('should throw UnauthorizedException for wrong password', async () => {
      userRepository.findOne.mockResolvedValue(mockUser);

      await expect(
        service.login({ email: 'test@example.com', password: 'WrongPassword' }),
      ).rejects.toThrow(UnauthorizedException);
    });

    it('should throw UnauthorizedException for inactive user', async () => {
      userRepository.findOne.mockResolvedValue({ ...mockUser, status: UserStatus.INACTIVE });

      await expect(
        service.login({ email: 'test@example.com', password: 'Password123' }),
      ).rejects.toThrow(UnauthorizedException);
    });

    it('should throw UnauthorizedException for suspended user', async () => {
      userRepository.findOne.mockResolvedValue({ ...mockUser, status: UserStatus.SUSPENDED });

      await expect(
        service.login({ email: 'test@example.com', password: 'Password123' }),
      ).rejects.toThrow(UnauthorizedException);
    });
  });

  describe('changePassword', () => {
    it('should change password successfully', async () => {
      userRepository.findOne.mockResolvedValue(mockUser);
      userRepository.update.mockResolvedValue({});

      const result = await service.changePassword('user-uuid-1', {
        currentPassword: 'Password123',
        newPassword: 'NewPassword456',
      });

      expect(result.message).toBe('Password changed successfully');
      expect(userRepository.update).toHaveBeenCalled();
    });

    it('should throw BadRequestException for wrong current password', async () => {
      userRepository.findOne.mockResolvedValue(mockUser);

      await expect(
        service.changePassword('user-uuid-1', {
          currentPassword: 'WrongCurrent',
          newPassword: 'NewPassword456',
        }),
      ).rejects.toThrow(BadRequestException);
    });

    it('should throw BadRequestException when new password is same as current', async () => {
      userRepository.findOne.mockResolvedValue(mockUser);

      await expect(
        service.changePassword('user-uuid-1', {
          currentPassword: 'Password123',
          newPassword: 'Password123',
        }),
      ).rejects.toThrow(BadRequestException);
    });
  });

  describe('logout', () => {
    it('should clear refresh token on logout', async () => {
      userRepository.update.mockResolvedValue({});

      const result = await service.logout('user-uuid-1', '127.0.0.1', 'agent');

      expect(result.message).toBe('Logged out successfully');
      expect(userRepository.update).toHaveBeenCalledWith('user-uuid-1', { refreshToken: null });
    });
  });
});
