import { S3Client, PutObjectCommand, GetObjectCommand, DeleteObjectCommand } from '@aws-sdk/client-s3';
import { getSignedUrl } from '@aws-sdk/s3-request-presigner';
import fs from 'fs/promises';
import path from 'path';

export interface StorageConfig {
  provider: 's3' | 'oss';
  accessKeyId: string;
  secretAccessKey: string;
  region: string;
  bucket: string;
}

export class S3Storage {
  private client: S3Client;
  private bucket: string;

  constructor(config: StorageConfig) {
    this.client = new S3Client({
      region: config.region,
      credentials: {
        accessKeyId: config.accessKeyId,
        secretAccessKey: config.secretAccessKey,
      },
    });
    this.bucket = config.bucket;
  }

  /**
   * Upload file to S3
   */
  async uploadFile(
    filePath: string,
    key: string,
    contentType: string = 'video/mp4'
  ): Promise<string> {
    const fileContent = await fs.readFile(filePath);

    await this.client.send(
      new PutObjectCommand({
        Bucket: this.bucket,
        Key: key,
        Body: fileContent,
        ContentType: contentType,
      })
    );

    return `https://${this.bucket}.s3.amazonaws.com/${key}`;
  }

  /**
   * Get signed URL for private file access
   */
  async getSignedUrl(key: string, expiresIn: number = 3600): Promise<string> {
    const command = new GetObjectCommand({
      Bucket: this.bucket,
      Key: key,
    });

    return await getSignedUrl(this.client, command, { expiresIn });
  }

  /**
   * Delete file from S3
   */
  async deleteFile(key: string): Promise<void> {
    await this.client.send(
      new DeleteObjectCommand({
        Bucket: this.bucket,
        Key: key,
      })
    );
  }

  /**
   * Upload video and thumbnail
   */
  async uploadVideo(
    videoPath: string,
    thumbnailPath: string,
    userId: string,
    videoId: string
  ): Promise<{ videoUrl: string; thumbnailUrl: string }> {
    const timestamp = Date.now();
    const videoKey = `videos/${userId}/${videoId}/${timestamp}_${path.basename(videoPath)}`;
    const thumbnailKey = `videos/${userId}/${videoId}/${timestamp}_${path.basename(thumbnailPath)}`;

    const [videoUrl, thumbnailUrl] = await Promise.all([
      this.uploadFile(videoPath, videoKey, 'video/mp4'),
      this.uploadFile(thumbnailPath, thumbnailKey, 'image/jpeg'),
    ]);

    return { videoUrl, thumbnailUrl };
  }
}

let storageInstance: S3Storage | null = null;

export function getStorage(): S3Storage {
  if (!storageInstance) {
    const provider = process.env.STORAGE_PROVIDER || 's3';

    if (provider === 's3') {
      storageInstance = new S3Storage({
        provider: 's3',
        accessKeyId: process.env.AWS_ACCESS_KEY_ID!,
        secretAccessKey: process.env.AWS_SECRET_ACCESS_KEY!,
        region: process.env.AWS_REGION || 'us-east-1',
        bucket: process.env.AWS_BUCKET_NAME!,
      });
    } else {
      throw new Error('Only S3 storage is currently supported');
    }
  }

  return storageInstance;
}
