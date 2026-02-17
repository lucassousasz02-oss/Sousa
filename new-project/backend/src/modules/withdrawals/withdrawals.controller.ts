import { Controller, Post, Get, Body, HttpCode, HttpStatus, RawBodyRequest, Req, Headers } from '@nestjs/common';
import { WithdrawalsService } from './withdrawals.service';
import { Request } from 'express';

export class CreateWithdrawalDto {
  amount: number;
  pixKey: string;
  pixKeyType: 'cpf' | 'cnpj' | 'email' | 'phone' | 'random';
}

@Controller('withdrawals')
export class WithdrawalsController {
  constructor(private readonly withdrawalsService: WithdrawalsService) {}

  @Post()
  @HttpCode(HttpStatus.CREATED)
  async createWithdrawal(@Body() dto: CreateWithdrawalDto) {
    return this.withdrawalsService.createWithdrawal(dto);
  }

  @Get()
  async listWithdrawals() {
    return this.withdrawalsService.listWithdrawals();
  }

  @Get('balance')
  async getBalance() {
    return this.withdrawalsService.getAvailableBalance();
  }

  @Post('webhooks/pagarme')
  @HttpCode(HttpStatus.OK)
  async pagarmeWebhook(
    @Req() req: RawBodyRequest<Request>,
    @Headers('x-hub-signature') signature: string,
  ) {
    return this.withdrawalsService.handlePagarmeWebhook(req.rawBody, signature);
  }
}
