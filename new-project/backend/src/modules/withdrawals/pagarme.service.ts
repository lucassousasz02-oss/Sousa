import { Injectable, HttpException, HttpStatus } from '@nestjs/common';
import axios from 'axios';

@Injectable()
export class PagarmeService {
  private readonly apiKey = process.env.PAGARME_API_KEY;
  private readonly baseUrl = 'https://api.pagar.me/core/v5';

  async createPixPayment(data: {
    amount: number;
    pixKey: string;
    pixKeyType: string;
    metadata: any;
  }) {
    try {
      const response = await axios.post(
        `${this.baseUrl}/recipients/transfers`,
        {
          amount: Math.round(data.amount * 100),
          recipient: {
            type: 'pix',
            pix_key: data.pixKey,
            pix_key_type: data.pixKeyType,
          },
          metadata: data.metadata,
        },
        {
          headers: {
            Authorization: `Bearer ${this.apiKey}`,
            'Content-Type': 'application/json',
          },
        },
      );

      return {
        transactionId: response.data.id,
        status: response.data.status,
        response: response.data,
      };
    } catch (error) {
      throw new HttpException(
        `Erro ao criar pagamento PIX: ${error.response?.data?.message || error.message}`,
        HttpStatus.INTERNAL_SERVER_ERROR,
      );
    }
  }

  async getTransferStatus(transactionId: string) {
    try {
      const response = await axios.get(
        `${this.baseUrl}/transfers/${transactionId}`,
        {
          headers: {
            Authorization: `Bearer ${this.apiKey}`,
          },
        },
      );

      return response.data;
    } catch (error) {
      throw new HttpException(
        `Erro ao consultar status do pagamento: ${error.message}`,
        HttpStatus.INTERNAL_SERVER_ERROR,
      );
    }
  }
}
