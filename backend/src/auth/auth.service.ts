import {
  Injectable,
  UnauthorizedException,
  BadRequestException,
  Logger,
} from '@nestjs/common';
import { JwtService } from '@nestjs/jwt';
import { ConfigService } from '@nestjs/config';
import { InjectRepository } from '@nestjs/typeorm';
import { Repository } from 'typeorm';
import * as bcrypt from 'bcrypt';
import { User } from '../users/entities/user.entity';
import { UserStatus } from '../users/enums/user-status.enum';
import { LoginHistory, LoginAction } from './entities/login-history.entity';
import { LoginDto, ChangePasswordDto } from './dto';
import { JwtPayload } from './strategies/jwt.strategy';
import { ErrorCodes } from '../common/constants/error-codes';

@Injectable()
export class AuthService {
  private readonly logger = new Logger(AuthService.name);

  constructor(
    @InjectRepository(User)
    private readonly userRepository: Repository<User>,
    @InjectRepository(LoginHistory)
    private readonly loginHistoryRepository: Repository<LoginHistory>,
    private readonly jwtService: JwtService,
    private readonly configService: ConfigService,
  ) {}

  async login(loginDto: LoginDto, ipAddress?: string, userAgent?: string) {
    const { email, password } = loginDto;

    // Find user with roles
    const user = await this.userRepository.findOne({
      where: { email: email.toLowerCase() },
      relations: ['roles', 'roles.permissions'],
    });

    if (!user) {
      await this.recordLoginHistory(null, LoginAction.FAILED, ipAddress, userAgent);
      throw new UnauthorizedException({
        code: ErrorCodes.AUTH_INVALID_CREDENTIALS,
        message: 'Invalid email or password',
      });
    }

    // Check account status
    if (user.status === UserStatus.INACTIVE) {
      throw new UnauthorizedException({
        code: ErrorCodes.AUTH_ACCOUNT_INACTIVE,
        message: 'Account is inactive. Please contact administrator.',
      });
    }

    if (user.status === UserStatus.SUSPENDED) {
      throw new UnauthorizedException({
        code: ErrorCodes.AUTH_ACCOUNT_SUSPENDED,
        message: 'Account is suspended. Please contact administrator.',
      });
    }

    // Verify password
    const isPasswordValid = await bcrypt.compare(password, user.password);
    if (!isPasswordValid) {
      await this.recordLoginHistory(user.id, LoginAction.FAILED, ipAddress, userAgent);
      throw new UnauthorizedException({
        code: ErrorCodes.AUTH_INVALID_CREDENTIALS,
        message: 'Invalid email or password',
      });
    }

    // Generate tokens
    const tokens = await this.generateTokens(user);

    // Save refresh token hash
    const refreshTokenHash = await bcrypt.hash(tokens.refreshToken, 10);
    await this.userRepository.update(user.id, {
      refreshToken: refreshTokenHash,
      lastLoginAt: new Date(),
    });

    // Record login
    await this.recordLoginHistory(user.id, LoginAction.LOGIN, ipAddress, userAgent);

    this.logger.log(`User ${user.email} logged in successfully`);

    return {
      user: {
        id: user.id,
        email: user.email,
        firstName: user.firstName,
        lastName: user.lastName,
        phone: user.phone,
        avatar: user.avatar,
        status: user.status,
        roles: user.roles.map((r) => r.name),
        permissions: [...new Set(user.roles.flatMap((r) => r.permissions.map((p) => p.name)))],
      },
      tokens,
    };
  }

  async refreshTokenFromBody(refreshToken: string) {
    try {
      const payload = await this.jwtService.verifyAsync(refreshToken, {
        secret: this.configService.get<string>('JWT_REFRESH_SECRET'),
      });
      return this.refreshToken(payload.sub, refreshToken);
    } catch {
      throw new UnauthorizedException({
        code: ErrorCodes.AUTH_REFRESH_TOKEN_INVALID,
        message: 'Invalid or expired refresh token',
      });
    }
  }

  async refreshToken(userId: string, refreshToken: string) {
    const user = await this.userRepository.findOne({
      where: { id: userId },
      relations: ['roles', 'roles.permissions'],
    });

    if (!user || !user.refreshToken) {
      throw new UnauthorizedException({
        code: ErrorCodes.AUTH_REFRESH_TOKEN_INVALID,
        message: 'Invalid refresh token',
      });
    }

    // Verify refresh token hash
    const isRefreshTokenValid = await bcrypt.compare(refreshToken, user.refreshToken);
    if (!isRefreshTokenValid) {
      throw new UnauthorizedException({
        code: ErrorCodes.AUTH_REFRESH_TOKEN_INVALID,
        message: 'Invalid refresh token',
      });
    }

    // Generate new tokens
    const tokens = await this.generateTokens(user);

    // Save new refresh token hash
    const refreshTokenHash = await bcrypt.hash(tokens.refreshToken, 10);
    await this.userRepository.update(user.id, { refreshToken: refreshTokenHash });

    return { tokens };
  }

  async logout(userId: string, ipAddress?: string, userAgent?: string) {
    await this.userRepository.update(userId, { refreshToken: null });
    await this.recordLoginHistory(userId, LoginAction.LOGOUT, ipAddress, userAgent);
    this.logger.log(`User ${userId} logged out`);
    return { message: 'Logged out successfully' };
  }

  async changePassword(userId: string, changePasswordDto: ChangePasswordDto) {
    const { currentPassword, newPassword } = changePasswordDto;

    const user = await this.userRepository.findOne({ where: { id: userId } });
    if (!user) {
      throw new UnauthorizedException('User not found');
    }

    // Verify current password
    const isCurrentPasswordValid = await bcrypt.compare(currentPassword, user.password);
    if (!isCurrentPasswordValid) {
      throw new BadRequestException('Current password is incorrect');
    }

    // Prevent using same password
    const isSamePassword = await bcrypt.compare(newPassword, user.password);
    if (isSamePassword) {
      throw new BadRequestException('New password must be different from current password');
    }

    // Hash and save new password
    const hashedPassword = await bcrypt.hash(newPassword, 12);
    await this.userRepository.update(userId, {
      password: hashedPassword,
      refreshToken: null, // Force re-login after password change
    });

    this.logger.log(`User ${userId} changed password`);
    return { message: 'Password changed successfully' };
  }

  async getProfile(userId: string) {
    const user = await this.userRepository.findOne({
      where: { id: userId },
      relations: ['roles', 'roles.permissions'],
    });

    if (!user) {
      throw new UnauthorizedException('User not found');
    }

    return {
      id: user.id,
      email: user.email,
      firstName: user.firstName,
      lastName: user.lastName,
      phone: user.phone,
      avatar: user.avatar,
      status: user.status,
      roles: user.roles.map((r) => r.name),
      permissions: [...new Set(user.roles.flatMap((r) => r.permissions.map((p) => p.name)))],
      lastLoginAt: user.lastLoginAt,
      createdAt: user.createdAt,
    };
  }

  private async generateTokens(user: User) {
    const payload: JwtPayload = {
      sub: user.id,
      email: user.email,
      roles: user.roles.map((r) => r.name),
    };

    const [accessToken, refreshToken] = await Promise.all([
      this.jwtService.signAsync(payload as any, {
        secret: this.configService.get<string>('JWT_SECRET'),
        expiresIn: this.configService.get<string>('JWT_ACCESS_EXPIRATION', '15m') as any,
      }),
      this.jwtService.signAsync(
        { sub: user.id, email: user.email } as any,
        {
          secret: this.configService.get<string>('JWT_REFRESH_SECRET'),
          expiresIn: this.configService.get<string>('JWT_REFRESH_EXPIRATION', '7d') as any,
        },
      ),
    ]);

    return { accessToken, refreshToken };
  }

  private async recordLoginHistory(
    userId: string | null,
    action: LoginAction,
    ipAddress?: string,
    userAgent?: string,
  ) {
    if (!userId) return;

    try {
      const history = this.loginHistoryRepository.create({
        userId,
        action,
        ipAddress: ipAddress || null,
        userAgent: userAgent || null,
      });
      await this.loginHistoryRepository.save(history);
    } catch (error) {
      this.logger.error(`Failed to record login history: ${error}`);
    }
  }
}
