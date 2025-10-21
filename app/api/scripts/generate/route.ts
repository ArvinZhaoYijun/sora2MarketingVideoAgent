import { NextRequest, NextResponse } from 'next/server';
import { getServerSession } from 'next-auth';
import { authOptions } from '../../auth/[...nextauth]/route';
import { generateVideoScripts } from '@/lib/ai/script-generator';
import { vipManager } from '@/lib/vip/manager';
import prisma from '@/lib/db';
import { z } from 'zod';

const generateSchema = z.object({
  productId: z.string(),
  count: z.number().min(1).max(10).optional(),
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
    const { productId, count } = generateSchema.parse(body);

    // Get product
    const product = await prisma.product.findUnique({
      where: { id: productId },
      include: { scripts: true },
    });

    if (!product) {
      return NextResponse.json(
        { error: 'Product not found' },
        { status: 404 }
      );
    }

    if (product.userId !== session.user.id) {
      return NextResponse.json(
        { error: 'Forbidden' },
        { status: 403 }
      );
    }

    // Get user VIP info
    const user = await prisma.user.findUnique({
      where: { id: session.user.id },
    });

    if (!user) {
      return NextResponse.json(
        { error: 'User not found' },
        { status: 404 }
      );
    }

    // Check max scripts limit
    const maxScripts = vipManager.getMaxScripts(user.vipTier || 'FREE');
    const scriptCount = count || Math.min(3, maxScripts);

    if (product.scripts.length + scriptCount > maxScripts) {
      return NextResponse.json(
        {
          error: `Maximum ${maxScripts} scripts allowed for ${user.vipTier || 'FREE'} tier. Upgrade to generate more.`,
        },
        { status: 400 }
      );
    }

    // Generate scripts
    const generatedScripts = await generateVideoScripts(
      product.rawData as any,
      scriptCount
    );

    // Save scripts to database
    const scripts = await Promise.all(
      generatedScripts.map((script) =>
        prisma.script.create({
          data: {
            productId: product.id,
            title: script.title,
            prompt: script.prompt,
            description: script.description,
            duration: script.duration,
            style: script.style,
          },
        })
      )
    );

    return NextResponse.json({
      success: true,
      scripts,
    });
  } catch (error) {
    console.error('Script generation error:', error);

    if (error instanceof z.ZodError) {
      return NextResponse.json(
        { error: error.errors[0].message },
        { status: 400 }
      );
    }

    return NextResponse.json(
      { error: error instanceof Error ? error.message : 'Failed to generate scripts' },
      { status: 500 }
    );
  }
}
