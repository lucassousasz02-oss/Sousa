import { Injectable, HttpException, HttpStatus } from '@nestjs/common';
import axios from 'axios';

@Injectable()
export class RendererService {
  private readonly rendererUrl = process.env.RENDERER_SERVICE_URL;
  private readonly apiKey = process.env.RENDERER_API_KEY;

  async renderVideo(renderData: any): Promise<Buffer> {
    try {
      const response = await axios.post(
        `${this.rendererUrl}/render`,
        renderData,
        {
          headers: {
            'X-API-Key': this.apiKey,
          },
          responseType: 'arraybuffer',
          timeout: 300000,
        },
      );

      return Buffer.from(response.data);
    } catch (error) {
      throw new HttpException(
        `Erro ao renderizar vídeo: ${error.message}`,
        HttpStatus.INTERNAL_SERVER_ERROR,
      );
    }
  }
}
