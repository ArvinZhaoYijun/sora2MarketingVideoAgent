import axios, { type AxiosInstance } from 'axios';

export interface Sora2Config {
  apiKey: string;
  apiUrl: string;
}

export interface Sora2GenerateParams {
  prompt: string;
  duration?: number; // seconds
  aspectRatio?: '16:9' | '9:16' | '1:1';
  model?: string;
}

export interface Sora2Job {
  jobId: string;
  status: 'pending' | 'processing' | 'completed' | 'failed';
  videoUrl?: string;
  thumbnailUrl?: string;
  duration?: number;
  error?: string;
}

export class Sora2Client {
  private client: AxiosInstance;

  constructor(config: Sora2Config) {
    this.client = axios.create({
      baseURL: config.apiUrl,
      headers: {
        'Authorization': `Bearer ${config.apiKey}`,
        'Content-Type': 'application/json',
      },
      timeout: 30000,
    });
  }

  /**
   * Generate a video from a text prompt
   */
  async generate(params: Sora2GenerateParams): Promise<Sora2Job> {
    try {
      const response = await this.client.post('/generate', {
        prompt: params.prompt,
        duration: params.duration || 5,
        aspect_ratio: params.aspectRatio || '16:9',
        model: params.model || 'sora-2.0',
      });

      return {
        jobId: response.data.job_id || response.data.id,
        status: this.normalizeStatus(response.data.status),
        videoUrl: response.data.video_url,
        thumbnailUrl: response.data.thumbnail_url,
        duration: response.data.duration,
      };
    } catch (error) {
      console.error('Sora2 generation error:', error);
      throw new Error(
        `Failed to generate video: ${error instanceof Error ? error.message : 'Unknown error'}`
      );
    }
  }

  /**
   * Check the status of a video generation job
   */
  async getJobStatus(jobId: string): Promise<Sora2Job> {
    try {
      const response = await this.client.get(`/jobs/${jobId}`);

      return {
        jobId: response.data.job_id || response.data.id,
        status: this.normalizeStatus(response.data.status),
        videoUrl: response.data.video_url,
        thumbnailUrl: response.data.thumbnail_url,
        duration: response.data.duration,
        error: response.data.error,
      };
    } catch (error) {
      console.error('Sora2 status check error:', error);
      throw new Error(
        `Failed to check job status: ${error instanceof Error ? error.message : 'Unknown error'}`
      );
    }
  }

  /**
   * Wait for a job to complete (with polling)
   */
  async waitForCompletion(
    jobId: string,
    maxWaitTime: number = 300000, // 5 minutes
    pollInterval: number = 5000 // 5 seconds
  ): Promise<Sora2Job> {
    const startTime = Date.now();

    while (Date.now() - startTime < maxWaitTime) {
      const job = await this.getJobStatus(jobId);

      if (job.status === 'completed') {
        return job;
      }

      if (job.status === 'failed') {
        throw new Error(`Video generation failed: ${job.error || 'Unknown error'}`);
      }

      // Wait before next poll
      await new Promise(resolve => setTimeout(resolve, pollInterval));
    }

    throw new Error('Video generation timeout');
  }

  /**
   * Cancel a video generation job
   */
  async cancelJob(jobId: string): Promise<void> {
    try {
      await this.client.delete(`/jobs/${jobId}`);
    } catch (error) {
      console.error('Sora2 cancellation error:', error);
      throw new Error(
        `Failed to cancel job: ${error instanceof Error ? error.message : 'Unknown error'}`
      );
    }
  }

  private normalizeStatus(status: string): Sora2Job['status'] {
    const normalized = status.toLowerCase();

    if (normalized.includes('complet') || normalized === 'success') {
      return 'completed';
    }
    if (normalized.includes('fail') || normalized === 'error') {
      return 'failed';
    }
    if (normalized.includes('process') || normalized === 'running') {
      return 'processing';
    }

    return 'pending';
  }
}

// Singleton instance
let sora2Client: Sora2Client | null = null;

export function getSora2Client(): Sora2Client {
  if (!sora2Client) {
    const apiKey = process.env.SORA2_API_KEY;
    const apiUrl = process.env.SORA2_API_URL;

    if (!apiKey || !apiUrl) {
      throw new Error('Sora2 API credentials not configured');
    }

    sora2Client = new Sora2Client({ apiKey, apiUrl });
  }

  return sora2Client;
}
