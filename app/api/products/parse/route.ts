import { NextRequest, NextResponse } from 'next/server';
import { getServerSession } from 'next-auth';
import { authOptions } from '../../auth/[...nextauth]/route';
import { parseProductUrl } from '@/lib/parsers';
import prisma from '@/lib/db';
import { z } from 'zod';

const parseSchema = z.object({
  url: z.string().url('Invalid URL format'),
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
    const { url } = parseSchema.parse(body);

    // Parse product URL
    const parsedProduct = await parseProductUrl(url);

    // Save to database
    const product = await prisma.product.create({
      data: {
        userId: session.user.id,
        url,
        platform: parsedProduct.platform,
        title: parsedProduct.title,
        description: parsedProduct.description,
        price: parsedProduct.price,
        currency: parsedProduct.currency,
        images: parsedProduct.images,
        category: parsedProduct.category,
        rawData: parsedProduct as any,
      },
    });

    return NextResponse.json({
      success: true,
      product,
    });
  } catch (error) {
    console.error('Product parsing error:', error);

    if (error instanceof z.ZodError) {
      return NextResponse.json(
        { error: error.errors[0].message },
        { status: 400 }
      );
    }

    return NextResponse.json(
      { error: error instanceof Error ? error.message : 'Failed to parse product' },
      { status: 500 }
    );
  }
}
