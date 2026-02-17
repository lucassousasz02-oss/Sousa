import { Injectable, HttpException, HttpStatus } from '@nestjs/common';
import { PrismaService } from '../../common/prisma.service';
import { WebsocketGateway } from '../../common/websocket.gateway';
import { PagarmeService } from './pagarme.service';
import * as crypto from 'crypto';

@Injectable()
export class WithdrawalsService {
  constructor(
    private prisma: PrismaService,
    private websocket: WebsocketGateway,
    private pagarme: PagarmeService,
  ) {}

  async createWithdrawal(data: any) {
    const balance = await this.getAvailableBalance();

    if (data.amount > balance.available) {
      throw new HttpException(
        'Saldo insuficiente',
        HttpStatus.BAD_REQUEST,
      );
    }

    if (data.amount < 10) {
      throw new HttpException(
        'Valor mínimo de saque: R$ 10,00',
        HttpStatus.BAD_REQUEST,
      );
    }

    const withdrawal = await this.prisma.withdrawal.create({
      data: {
        amount: data.amount,
        pixKey: data.pixKey,
        pixKeyType: data.pixKeyType,
        status: 'pending',
      },
    });

    try {
      const paymentResult = await this.pagarme.createPixPayment({
        amount: data.amount,
        pixKey: data.pixKey,
        pixKeyType: data.pixKeyType,
        metadata: {
          withdrawalId: withdrawal.id,
        },
      });

      await this.prisma.withdrawal.update({
        where: { id: withdrawal.id },
        data: {
          status: 'processing',
          transactionIdReal: paymentResult.transactionId,
          gatewayResponse: paymentResult.response,
        },
      });

      await this.prisma.auditLog.create({
        data: {
          action: 'withdrawal_created',
          entity: 'Withdrawal',
          entityId: withdrawal.id,
          data: data,
        },
      });

      this.websocket.emitWithdrawalUpdate(withdrawal.id, {
        status: 'processing',
      });

      return {
        ...withdrawal,
        status: 'processing',
        transactionId: paymentResult.transactionId,
      };
    } catch (error) {
      await this.prisma.withdrawal.update({
        where: { id: withdrawal.id },
        data: {
          status: 'failed',
          failureReason: error.message,
        },
      });

      throw new HttpException(
        `Erro ao processar saque: ${error.message}`,
        HttpStatus.INTERNAL_SERVER_ERROR,
      );
    }
  }

  async listWithdrawals() {
    return this.prisma.withdrawal.findMany({
      orderBy: { requestedAt: 'desc' },
      take: 50,
    });
  }

  async getAvailableBalance() {
    const revenueData = await this.prisma.adEvent.aggregate({
      where: { validated: true },
      _sum: { revenue: true },
    });

    const withdrawnData = await this.prisma.withdrawal.aggregate({
      where: { status: 'paid' },
      _sum: { amount: true },
    });

    const totalRevenue = revenueData._sum.revenue || 0;
    const totalWithdrawn = withdrawnData._sum.amount || 0;
    const available = totalRevenue - totalWithdrawn;

    return {
      totalRevenue,
      totalWithdrawn,
      available,
    };
  }

  async handlePagarmeWebhook(rawBody: Buffer, signature: string) {
    if (!this.verifyWebhookSignature(rawBody, signature)) {
      throw new HttpException('Assinatura inválida', HttpStatus.FORBIDDEN);
    }

    const data = JSON.parse(rawBody.toString());

    if (data.type === 'transfer.paid') {
      await this.confirmWithdrawal(data.data.id, data.data);
    } else if (data.type === 'transfer.failed') {
      await this.failWithdrawal(data.data.id, data.data.failure_reason);
    }

    return { success: true };
  }

  private async confirmWithdrawal(transactionId: string, webhookData: any) {
    const withdrawal = await this.prisma.withdrawal.findFirst({
      where: { transactionIdReal: transactionId },
    });

    if (!withdrawal) {
      console.error(`Withdrawal não encontrado para transactionId: ${transactionId}`);
      return;
    }

    await this.prisma.withdrawal.update({
      where: { id: withdrawal.id },
      data: {
        status: 'paid',
        paidAt: new Date(),
        webhookData,
      },
    });

    await this.prisma.auditLog.create({
      data: {
        action: 'withdrawal_paid',
        entity: 'Withdrawal',
        entityId: withdrawal.id,
        data: webhookData,
      },
    });

    this.websocket.emitWithdrawalUpdate(withdrawal.id, {
      status: 'paid',
      paidAt: new Date(),
    });
  }

  private async failWithdrawal(transactionId: string, reason: string) {
    const withdrawal = await this.prisma.withdrawal.findFirst({
      where: { transactionIdReal: transactionId },
    });

    if (!withdrawal) {
      console.error(`Withdrawal não encontrado para transactionId: ${transactionId}`);
      return;
    }

    await this.prisma.withdrawal.update({
      where: { id: withdrawal.id },
      data: {
        status: 'failed',
        failureReason: reason,
      },
    });

    this.websocket.emitWithdrawalUpdate(withdrawal.id, {
      status: 'failed',
      failureReason: reason,
    });
  }

  private verifyWebhookSignature(body: Buffer, signature: string): boolean {
    const secret = process.env.PAGARME_WEBHOOK_SECRET;
    if (!secret) return false;

    const hmac = crypto.createHmac('sha256', secret);
    hmac.update(body);
    const digest = hmac.digest('hex');

    return crypto.timingSafeEqual(
      Buffer.from(signature),
      Buffer.from(digest),
    );
  }
}
