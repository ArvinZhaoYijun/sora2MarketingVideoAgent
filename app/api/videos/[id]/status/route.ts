import { NextRequest, NextResponse } from 'next/server';
import { getServerSession } from 'next-auth';
import { authOptions } from '../../../auth/[...nextauth]/route';
import { getSora2Client } from '@/lib/video/sora2-client';
import { videoProcessor } from '@/lib/video/processor';
import { getStorage } from '@/lib/storage/s3';
import prisma from '@/lib/db';

export async function GET(
  request: NextRequest,
  { params }: { params: { id: string } }
) {
  try {
    const session = await getServerSession(authOptions);
    if (!session?.user?.id) {
      return NextResponse.json(
        { error: 'Unauthorized' },
        { status: 401 }
      );
    }

    const video = await prisma.video.findUnique({
      where: { id: params.id },
    });

    if (!video) {
      return NextResponse.json(
        { error: 'Video not found' },
        { status: 404 }
      );
    }

    if (video.userId !== session.user.id) {
      return NextResponse.json(
        { error: 'Forbidden' },
        { status: 403 }
      );
    }

    // If video is already completed, return cached result
    if (video.status === 'COMPLETED') {
      return NextResponse.json({
        success: true,
        video: {
          id: video.id,
          status: video.status,
          previewUrl: video.previewUrl,
          thumbnailUrl: video.thumbnailUrl,
          duration: video.duration,
        },
      });
    }

    // If still generating, check Sora2 status
    if (video.sora2JobId && (video.status === 'GENERATING' || video.status === 'PENDING')) {
      const sora2Client = getSora2Client();
      const job = await sora2Client.getJobStatus(video.sora2JobId);

      if (job.status === 'completed' && job.videoUrl) {
        // Process video (create preview with watermark)
        await prisma.video.update({
          where: { id: video.id },
          data: { status: 'PROCESSING' },
        });

        try {
          const outputDir = `/tmp/videos/${video.userId}/${video.id}`;
          const { previewPath, thumbnailPath } = await videoProcessor.createPreviewVideo(
            job.videoUrl,
            outputDir,
            `${video.id}.mp4`
          );

          // Upload to storage
          const storage = getStorage();
          const { videoUrl: previewUrl, thumbnailUrl } = await storage.uploadVideo(
            previewPath,
            thumbnailPath,
            video.userId,
            video.id
          );

          // Get video metadata
          const metadata = await videoProcessor.getVideoMetadata(previewPath);

          // Update video record
          const updatedVideo = await prisma.video.update({
            where: { id: video.id },
            data: {
              status: 'COMPLETED',
              originalUrl: job.videoUrl,
              previewUrl,
              thumbnailUrl,
              duration: metadata.duration,
              width: metadata.width,
              height: metadata.height,
              fileSize: metadata.size,
              completedAt: new Date(),
            },
          });

          return NextResponse.json({
            success: true,
            video: {
              id: updatedVideo.id,
              status: updatedVideo.status,
              previewUrl: updatedVideo.previewUrl,
              thumbnailUrl: updatedVideo.thumbnailUrl,
              duration: updatedVideo.duration,
            },
          });
        } catch (processingError) {
          await prisma.video.update({
            where: { id: video.id },
            data: {
              status: 'FAILED',
              errorMessage: processingError instanceof Error ? processingError.message : 'Processing failed',
            },
          });

          throw processingError;
        }
      } else if (job.status === 'failed') {
        await prisma.video.update({
          where: { id: video.id },
          data: {
            status: 'FAILED',
            errorMessage: job.error || 'Video generation failed',
          },
        });
      }

      return NextResponse.json({
        success: true,
        video: {
          id: video.id,
          status: job.status,
        },
      });
    }

    return NextResponse.json({
      success: true,
      video: {
        id: video.id,
        status: video.status,
        errorMessage: video.errorMessage,
      },
    });
  } catch (error) {
    console.error('Video status check error:', error);

    return NextResponse.json(
      { error: error instanceof Error ? error.message : 'Failed to check video status' },
      { status: 500 }
    );
  }
}
