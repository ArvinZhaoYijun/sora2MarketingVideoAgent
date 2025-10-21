import ffmpeg from 'fluent-ffmpeg';
import path from 'path';
import fs from 'fs/promises';
import { createWriteStream } from 'fs';
import axios from 'axios';

export interface VideoProcessingOptions {
  inputPath: string;
  outputPath: string;
  watermarkText?: string;
  lowResolution?: boolean;
  targetWidth?: number;
  targetHeight?: number;
}

export class VideoProcessor {
  /**
   * Download video from URL
   */
  async downloadVideo(url: string, outputPath: string): Promise<string> {
    const response = await axios({
      method: 'get',
      url,
      responseType: 'stream',
    });

    const writer = createWriteStream(outputPath);
    response.data.pipe(writer);

    return new Promise((resolve, reject) => {
      writer.on('finish', () => resolve(outputPath));
      writer.on('error', reject);
    });
  }

  /**
   * Add watermark to video
   */
  async addWatermark(options: VideoProcessingOptions): Promise<string> {
    const { inputPath, outputPath, watermarkText } = options;

    return new Promise((resolve, reject) => {
      ffmpeg(inputPath)
        .videoFilters([
          {
            filter: 'drawtext',
            options: {
              text: watermarkText || 'Sora2 Video - VIP to remove',
              fontsize: 24,
              fontcolor: 'white@0.7',
              x: '(w-text_w)/2',
              y: 'h-th-20',
              shadowcolor: 'black@0.5',
              shadowx: 2,
              shadowy: 2,
            },
          },
        ])
        .output(outputPath)
        .on('end', () => resolve(outputPath))
        .on('error', reject)
        .run();
    });
  }

  /**
   * Reduce video resolution
   */
  async reduceResolution(options: VideoProcessingOptions): Promise<string> {
    const {
      inputPath,
      outputPath,
      targetWidth = 640,
      targetHeight = 360,
    } = options;

    return new Promise((resolve, reject) => {
      ffmpeg(inputPath)
        .size(`${targetWidth}x${targetHeight}`)
        .videoBitrate('500k')
        .audioBitrate('64k')
        .output(outputPath)
        .on('end', () => resolve(outputPath))
        .on('error', reject)
        .run();
    });
  }

  /**
   * Process video for preview (low-res + watermark)
   */
  async createPreviewVideo(
    inputUrl: string,
    outputDir: string,
    fileName: string
  ): Promise<{ previewPath: string; thumbnailPath: string }> {
    // Create temp and output directories
    await fs.mkdir(outputDir, { recursive: true });
    const tempDir = path.join(outputDir, 'temp');
    await fs.mkdir(tempDir, { recursive: true });

    const originalPath = path.join(tempDir, `original_${fileName}`);
    const lowResPath = path.join(tempDir, `lowres_${fileName}`);
    const previewPath = path.join(outputDir, `preview_${fileName}`);
    const thumbnailPath = path.join(outputDir, `thumb_${fileName.replace('.mp4', '.jpg')}`);

    try {
      // Download original
      await this.downloadVideo(inputUrl, originalPath);

      // Reduce resolution
      await this.reduceResolution({
        inputPath: originalPath,
        outputPath: lowResPath,
        targetWidth: parseInt(process.env.LOW_RES_WIDTH || '640'),
        targetHeight: parseInt(process.env.LOW_RES_HEIGHT || '360'),
      });

      // Add watermark
      await this.addWatermark({
        inputPath: lowResPath,
        outputPath: previewPath,
        watermarkText: process.env.WATERMARK_TEXT || 'Sora2 Video - Get VIP',
      });

      // Generate thumbnail
      await this.generateThumbnail(previewPath, thumbnailPath);

      // Cleanup temp files
      await fs.unlink(originalPath).catch(() => {});
      await fs.unlink(lowResPath).catch(() => {});

      return { previewPath, thumbnailPath };
    } catch (error) {
      // Cleanup on error
      await fs.unlink(originalPath).catch(() => {});
      await fs.unlink(lowResPath).catch(() => {});
      throw error;
    }
  }

  /**
   * Generate video thumbnail
   */
  async generateThumbnail(
    videoPath: string,
    thumbnailPath: string,
    timestamp: string = '00:00:01'
  ): Promise<string> {
    return new Promise((resolve, reject) => {
      ffmpeg(videoPath)
        .screenshots({
          timestamps: [timestamp],
          filename: path.basename(thumbnailPath),
          folder: path.dirname(thumbnailPath),
          size: '640x360',
        })
        .on('end', () => resolve(thumbnailPath))
        .on('error', reject);
    });
  }

  /**
   * Get video metadata
   */
  async getVideoMetadata(videoPath: string): Promise<{
    duration: number;
    width: number;
    height: number;
    size: number;
  }> {
    return new Promise((resolve, reject) => {
      ffmpeg.ffprobe(videoPath, async (err, metadata) => {
        if (err) {
          reject(err);
          return;
        }

        const videoStream = metadata.streams.find(s => s.codec_type === 'video');
        if (!videoStream) {
          reject(new Error('No video stream found'));
          return;
        }

        const stats = await fs.stat(videoPath);

        resolve({
          duration: metadata.format.duration || 0,
          width: videoStream.width || 0,
          height: videoStream.height || 0,
          size: stats.size,
        });
      });
    });
  }
}

export const videoProcessor = new VideoProcessor();
