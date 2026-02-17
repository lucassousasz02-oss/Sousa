import { Injectable, HttpException, HttpStatus } from '@nestjs/common';
import { S3 } from 'aws-sdk';
import { v4 as uuidv4 } from 'uuid';

@Injectable()
export class S3Service {
  private s3: S3;
  private bucketName: string;
  private cloudFrontDomain: string;

  constructor() {
    this.s3 = new S3({
      region: process.env.AWS_REGION,
      credentials: {
        accessKeyId: process.env.AWS_ACCESS_KEY_ID,
        secretAccessKey: process.env.AWS_SECRET_ACCESS_KEY,
      },
    });
    this.bucketName = process.env.S3_BUCKET;
    this.cloudFrontDomain = process.env.CLOUDFRONT_DOMAIN;
  }

  async uploadVideo(clipId: string, videoBuffer: Buffer): Promise<string> {
    const key = `clips/${clipId}/${uuidv4()}.mp4`;

    try {
      await this.s3
        .putObject({
          Bucket: this.bucketName,
          Key: key,
          Body: videoBuffer,
          ContentType: 'video/mp4',
          ACL: 'public-read',
        })
        .promise();

      return `https://${this.cloudFrontDomain}/${key}`;
    } catch (error) {
      throw new HttpException(
        `Erro ao fazer upload para S3: ${error.message}`,
        HttpStatus.INTERNAL_SERVER_ERROR,
      );
    }
  }
}
