import OpenAI from 'openai';
import type { ParsedProduct } from '../parsers';

const openai = new OpenAI({
  apiKey: process.env.OPENAI_API_KEY,
});

export interface VideoScript {
  title: string;
  prompt: string;
  description: string;
  style: string;
  duration: number;
}

export async function generateVideoScripts(
  product: ParsedProduct,
  count: number = 3
): Promise<VideoScript[]> {
  try {
    const systemPrompt = `You are a professional marketing video script writer specializing in product videos for social media and e-commerce.
Your task is to create engaging video prompts for AI video generation (Sora2) based on product information.

Guidelines:
- Each prompt should be 1-3 sentences, vivid and descriptive
- Focus on visual elements, camera movements, lighting, and atmosphere
- Highlight product features and benefits
- Create variety: different angles, styles, and scenarios
- Keep duration between 3-10 seconds
- Use cinematic language that works well with AI video generation

Styles to vary between:
- Product showcase (clean, professional)
- Lifestyle (in-use scenarios)
- Cinematic (dramatic, artistic)
- Close-up details
- Unboxing/reveal`;

    const userPrompt = `Create ${count} different video generation prompts for this product:

Title: ${product.title}
Description: ${product.description}
Price: ${product.price || 'N/A'}
Category: ${product.category || 'N/A'}

Generate ${count} unique video scripts with different styles and approaches.
Return JSON array with format:
[{
  "title": "Short catchy title",
  "prompt": "Detailed visual prompt for AI video generation",
  "description": "What this video showcases",
  "style": "product-showcase|lifestyle|cinematic|closeup|unboxing",
  "duration": 5
}]`;

    const completion = await openai.chat.completions.create({
      model: 'gpt-4-turbo-preview',
      messages: [
        { role: 'system', content: systemPrompt },
        { role: 'user', content: userPrompt },
      ],
      response_format: { type: 'json_object' },
      temperature: 0.8,
    });

    const response = completion.choices[0].message.content;
    if (!response) {
      throw new Error('No response from OpenAI');
    }

    const parsed = JSON.parse(response);
    const scripts = parsed.scripts || parsed;

    if (!Array.isArray(scripts)) {
      throw new Error('Invalid response format from OpenAI');
    }

    return scripts.slice(0, count);
  } catch (error) {
    console.error('Script generation error:', error);

    // Fallback to template-based generation
    return generateFallbackScripts(product, count);
  }
}

function generateFallbackScripts(product: ParsedProduct, count: number): VideoScript[] {
  const templates = [
    {
      title: '产品展示',
      prompt: `Professional studio shot of ${product.title}, rotating 360 degrees on a clean white surface with soft lighting, high-end product photography style`,
      description: '专业产品旋转展示',
      style: 'product-showcase',
      duration: 5,
    },
    {
      title: '生活场景',
      prompt: `${product.title} being used in a modern, bright lifestyle setting, natural movements, warm ambient lighting, casual and inviting atmosphere`,
      description: '真实使用场景展示',
      style: 'lifestyle',
      duration: 7,
    },
    {
      title: '细节特写',
      prompt: `Extreme close-up of ${product.title}, slowly panning across key features, dramatic lighting highlighting textures and quality, cinematic depth of field`,
      description: '产品细节和质感展示',
      style: 'closeup',
      duration: 6,
    },
    {
      title: '开箱体验',
      prompt: `Unboxing ${product.title} in slow motion, hands carefully revealing the product, excitement and anticipation, clean modern background`,
      description: '开箱过程展示',
      style: 'unboxing',
      duration: 8,
    },
    {
      title: '电影级展示',
      prompt: `Cinematic reveal of ${product.title}, dramatic camera movement from shadow to light, high contrast lighting, premium and luxurious feel`,
      description: '电影级产品展示',
      style: 'cinematic',
      duration: 6,
    },
  ];

  return templates.slice(0, count);
}
