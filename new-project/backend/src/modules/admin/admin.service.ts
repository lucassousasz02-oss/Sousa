import { Injectable, UnauthorizedException } from '@nestjs/common';
import { JwtService } from '@nestjs/jwt';
import { PrismaService } from '../../common/prisma.service';
import * as bcrypt from 'bcrypt';

@Injectable()
export class AdminService {
  constructor(
    private prisma: PrismaService,
    private jwtService: JwtService,
  ) {}

  async validateAdmin(email: string, password: string): Promise<any> {
    const admin = await this.prisma.admin.findUnique({
      where: { email },
    });

    if (!admin) {
      throw new UnauthorizedException('Credenciais inválidas');
    }

    const isPasswordValid = await bcrypt.compare(password, admin.password);

    if (!isPasswordValid) {
      throw new UnauthorizedException('Credenciais inválidas');
    }

    const { password: _, ...result } = admin;
    return result;
  }

  async login(admin: any) {
    const payload = { email: admin.email, sub: admin.id };
    return {
      access_token: this.jwtService.sign(payload),
      admin: {
        id: admin.id,
        email: admin.email,
      },
    };
  }

  async getMetrics() {
    const metrics = await this.prisma.adminMetrics.findUnique({
      where: { id: 'main' },
    });

    if (!metrics) {
      return {
        totalClips: 0,
        totalRevenueReal: 0,
        availableBalanceReal: 0,
        totalWithdrawnReal: 0,
        avgRevenuePerClip: 0,
        avgEcpm: 0,
        totalImpressionsValid: 0,
        totalImpressionsFraud: 0,
      };
    }

    return metrics;
  }
}
