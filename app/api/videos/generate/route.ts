import { NextRequest, NextResponse } from 'next/server';
import { getServerSession } from 'next-auth';
import { authOptions } from '../../auth/[...nextauth]/route';
import { getSora2Client } from '@/lib/video/sora2-client';
import { vipManager } from '@/lib/vip/manager';
import prisma from '@/lib/db';
import { z } from 'zod';

const generateSchema = z.object({
  scriptId: z.string(),
});

export async function POST(request: NextRequest) {
  try {
    const session = await getServerSession(authOptions);
    if (!session?.user?.id) {
      return NextResponse.json(
        { error: 'Unauthorized' },
        { status: 401 }
      );
    }

    const body = await request.json();
    const { scriptId } = generateSchema.parse(body);

    // Check user limits
    const limits = await vipManager.checkUserLimits(session.user.id);
    if (!limits.canGenerate) {
      return NextResponse.json(
        {
          error: limits.reason || 'Generation limit reached. Please upgrade to VIP or wait for next billing cycle.',
          limits,
        },
        { status: 429 }
      );
    }

    // Get script
    const script = await prisma.script.findUnique({
      where: { id: scriptId },
      include: {
        product: true,
      },
    });

    if (!script) {
      return NextResponse.json(
        { error: 'Script not found' },
        { status: 404 }
      );
    }

    if (script.product.userId !== session.user.id) {
      return NextResponse.json(
        { error: 'Forbidden' },
        { status: 403 }
      );
    }

    // Create video record
    const video = await prisma.video.create({
      data: {
        userId: session.user.id,
        scriptId: script.id,
        status: 'PENDING',
      },
    });

    // Generate video with Sora2
    try {
      const sora2Client = getSora2Client();
      const job = await sora2Client.generate({
        prompt: script.prompt,
        duration: script.duration,
        aspectRatio: '16:9',
      });

      // Update video with job info
      await prisma.video.update({
        where: { id: video.id },
        data: {
          sora2JobId: job.jobId,
          status: 'GENERATING',
          sora2Response: job as any,
        },
      });

      // Consume usage
      await vipManager.consumeUsage(session.user.id);

      return NextResponse.json({
        success: true,
        video: {
          id: video.id,
          jobId: job.jobId,
          status: 'GENERATING',
        },
      });
    } catch (error) {
      // Update video status to failed
      await prisma.video.update({
        where: { id: video.id },
        data: {
          status: 'FAILED',
          errorMessage: error instanceof Error ? error.message : 'Unknown error',
        },
      });

      throw error;
    }
  } catch (error) {
    console.error('Video generation error:', error);

    if (error instanceof z.ZodError) {
      return NextResponse.json(
        { error: error.errors[0].message },
        { status: 400 }
      );
    }

    return NextResponse.json(
      { error: error instanceof Error ? error.message : 'Failed to generate video' },
      { status: 500 }
    );
  }
}
