import { Injectable } from '@nestjs/common';
import { ConfigService } from '@nestjs/config';
import {
  S3Client, PutObjectCommand, DeleteObjectCommand, GetObjectCommand,
} from '@aws-sdk/client-s3';
import { getSignedUrl } from '@aws-sdk/s3-request-presigner';
import { v4 as uuidv4 } from 'uuid';

@Injectable()
export class MediaService {
  private readonly s3: S3Client;
  private readonly bucket: string;

  constructor(private readonly config: ConfigService) {
    this.s3 = new S3Client({
      endpoint: config.get('S3_ENDPOINT'),
      region: config.get('S3_REGION', 'us-east-1'),
      credentials: {
        accessKeyId: config.get('S3_ACCESS_KEY'),
        secretAccessKey: config.get('S3_SECRET_KEY'),
      },
      forcePathStyle: config.get('NODE_ENV') !== 'production', // for MinIO local dev
    });
    this.bucket = config.get('S3_BUCKET', 'podcas-media');
  }

  /**
   * Generate a pre-signed URL for direct browser upload.
   * The client uploads directly to S3 — no file goes through our API.
   */
  async getUploadUrl(userId: string, contentType: string, folder = 'audio') {
    const ext = contentType.split('/')[1] || 'bin';
    const key = `${folder}/${userId}/${uuidv4()}.${ext}`;

    const command = new PutObjectCommand({
      Bucket: this.bucket,
      Key: key,
      ContentType: contentType,
    });

    const uploadUrl = await getSignedUrl(this.s3, command, { expiresIn: 300 }); // 5 min
    const fileUrl = `${this.config.get('S3_ENDPOINT')}/${this.bucket}/${key}`;

    return { uploadUrl, fileUrl, key };
  }

  async deleteFile(key: string) {
    await this.s3.send(
      new DeleteObjectCommand({ Bucket: this.bucket, Key: key }),
    );
  }
}
