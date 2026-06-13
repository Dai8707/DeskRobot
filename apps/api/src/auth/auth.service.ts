import { Injectable, OnModuleInit, UnauthorizedException } from '@nestjs/common';
import { JwtService } from '@nestjs/jwt';
import { ConfigService } from '@nestjs/config';
import * as bcrypt from 'bcryptjs';
import { PrismaService } from '../prisma/prisma.service';
import { AdminLoginDto, RefreshTokenDto, SmsLoginDto } from './auth.dto';

@Injectable()
export class AuthService implements OnModuleInit {
  constructor(
    private readonly prisma: PrismaService,
    private readonly jwt: JwtService,
    private readonly config: ConfigService,
  ) {}

  async onModuleInit() {
    const username = this.config.get<string>('ADMIN_DEFAULT_USER', 'admin');
    const password = this.config.get<string>('ADMIN_DEFAULT_PASSWORD', 'admin123');
    const existing = await this.prisma.adminUser.findUnique({ where: { username } });
    if (!existing) {
      const passwordHash = await bcrypt.hash(password, 10);
      await this.prisma.adminUser.create({ data: { username, passwordHash } });
      console.log(`[Auth] 已创建默认管理员: ${username}`);
    }
  }

  /** 开发阶段：手机号直接登录，无验证码 */
  async smsLogin(dto: SmsLoginDto) {
    let user = await this.prisma.user.findUnique({ where: { phone: dto.phone } });
    if (!user) {
      user = await this.prisma.user.create({
        data: { phone: dto.phone, nickname: dto.nickname ?? `用户${dto.phone.slice(-4)}` },
      });
    }
    return this.issueUserTokens(user.id);
  }

  async adminLogin(dto: AdminLoginDto) {
    const admin = await this.prisma.adminUser.findUnique({ where: { username: dto.username } });
    if (!admin) {
      throw new UnauthorizedException('用户名或密码错误');
    }
    const ok = await bcrypt.compare(dto.password, admin.passwordHash);
    if (!ok) {
      throw new UnauthorizedException('用户名或密码错误');
    }
    const accessToken = this.jwt.sign({ sub: admin.id, role: 'admin' });
    return { accessToken, expiresIn: 900 };
  }

  refresh(dto: RefreshTokenDto) {
    try {
      const payload = this.jwt.verify<{ sub: string; role: string; type?: string }>(dto.refreshToken);
      if (payload.role !== 'user' || payload.type !== 'refresh') {
        throw new UnauthorizedException('无效的 refresh token');
      }
      return this.issueUserTokens(payload.sub);
    } catch {
      throw new UnauthorizedException('refresh token 已失效');
    }
  }

  private issueUserTokens(userId: string) {
    const accessToken = this.jwt.sign({ sub: userId, role: 'user' });
    const refreshToken = this.jwt.sign({ sub: userId, role: 'user', type: 'refresh' }, { expiresIn: '30d' });
    return { accessToken, refreshToken, expiresIn: 900 };
  }
}
