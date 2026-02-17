import { Injectable } from '@nestjs/common';
import axios from 'axios';
import * as crypto from 'crypto';
import { PrismaService } from '../../common/prisma.service';

interface FraudCheckResult {
  isFraud: boolean;
  reason?: string;
  score: number;
  fingerprint: string;
  data: any;
}

@Injectable()
export class FraudService {
  constructor(private prisma: PrismaService) {}

  async checkImpression(data: {
    impressionId: string;
    ipAddress: string;
    userAgent: string;
    clipId: string;
  }): Promise<FraudCheckResult> {
    const fingerprint = this.generateFingerprint(data.ipAddress, data.userAgent);

    const checks = await Promise.all([
      this.checkIpQuality(data.ipAddress),
      this.checkRateLimit(fingerprint, data.clipId),
      this.checkDuplicateImpression(data.impressionId),
      this.checkFingerprint(fingerprint),
    ]);

    const fraudScore = checks.reduce((sum, check) => sum + check.score, 0) / checks.length;

    const isFraud = checks.some((check) => check.isFraud) || fraudScore > 0.7;

    const reasons = checks.filter((check) => check.isFraud).map((check) => check.reason);

    return {
      isFraud,
      reason: reasons.join('; '),
      score: fraudScore,
      fingerprint,
      data: {
        checks: checks.map((c) => ({ reason: c.reason, score: c.score })),
      },
    };
  }

  private async checkIpQuality(ip: string): Promise<{ isFraud: boolean; score: number; reason?: string }> {
    try {
      const apiKey = process.env.IPQUALITYSCORE_API_KEY;
      if (!apiKey) {
        return { isFraud: false, score: 0 };
      }

      const response = await axios.get(
        `https://www.ipqualityscore.com/api/json/ip/${apiKey}/${ip}`,
        { timeout: 5000 },
      );

      const data = response.data;

      if (data.proxy || data.vpn || data.tor) {
        return {
          isFraud: true,
          score: 1.0,
          reason: 'IP usando proxy/VPN/Tor',
        };
      }

      if (data.fraud_score > 75) {
        return {
          isFraud: true,
          score: data.fraud_score / 100,
          reason: `IP com fraud score alto: ${data.fraud_score}`,
        };
      }

      return { isFraud: false, score: data.fraud_score / 100 };
    } catch (error) {
      console.error('Erro ao verificar qualidade do IP:', error);
      return { isFraud: false, score: 0 };
    }
  }

  private async checkRateLimit(fingerprint: string, clipId: string): Promise<{ isFraud: boolean; score: number; reason?: string }> {
    const oneMinuteAgo = new Date(Date.now() - 60 * 1000);

    const recentImpressions = await this.prisma.adEvent.count({
      where: {
        clipId,
        fingerprint,
        timestamp: {
          gte: oneMinuteAgo,
        },
      },
    });

    if (recentImpressions > 5) {
      return {
        isFraud: true,
        score: 1.0,
        reason: `Rate limit excedido: ${recentImpressions} impressões no último minuto`,
      };
    }

    return { isFraud: false, score: recentImpressions / 5 };
  }

  private async checkDuplicateImpression(impressionId: string): Promise<{ isFraud: boolean; score: number; reason?: string }> {
    const existing = await this.prisma.adEvent.findUnique({
      where: { impressionId },
    });

    if (existing) {
      return {
        isFraud: true,
        score: 1.0,
        reason: 'Impression ID duplicado',
      };
    }

    return { isFraud: false, score: 0 };
  }

  private async checkFingerprint(fingerprint: string): Promise<{ isFraud: boolean; score: number; reason?: string }> {
    const oneDayAgo = new Date(Date.now() - 24 * 60 * 60 * 1000);

    const suspiciousActivity = await this.prisma.fraudLog.count({
      where: {
        fingerprint,
        blocked: true,
        timestamp: {
          gte: oneDayAgo,
        },
      },
    });

    if (suspiciousActivity > 3) {
      return {
        isFraud: true,
        score: 1.0,
        reason: `Fingerprint com histórico de fraude: ${suspiciousActivity} ocorrências`,
      };
    }

    return { isFraud: false, score: suspiciousActivity / 3 };
  }

  private generateFingerprint(ip: string, userAgent: string): string {
    const secret = process.env.FINGERPRINT_SECRET || 'default-secret';
    const data = `${ip}|${userAgent}|${secret}`;
    return crypto.createHash('sha256').update(data).digest('hex');
  }
}
