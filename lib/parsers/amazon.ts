import axios from 'axios';
import * as cheerio from 'cheerio';

export interface AmazonProduct {
  title: string;
  description: string;
  price?: string;
  currency?: string;
  images: string[];
  category?: string;
  features?: string[];
  asin?: string;
}

export async function parseAmazonUrl(url: string): Promise<AmazonProduct> {
  try {
    // Validate URL
    if (!url.includes('amazon.com') && !url.includes('amazon.')) {
      throw new Error('Invalid Amazon URL');
    }

    // Extract ASIN
    const asinMatch = url.match(/\/dp\/([A-Z0-9]{10})/i) || url.match(/\/gp\/product\/([A-Z0-9]{10})/i);
    const asin = asinMatch ? asinMatch[1] : undefined;

    // Fetch page
    const { data } = await axios.get(url, {
      headers: {
        'User-Agent': 'Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/91.0.4472.124 Safari/537.36',
        'Accept-Language': 'en-US,en;q=0.9',
      },
    });

    const $ = cheerio.load(data);

    // Parse product data
    const title = $('#productTitle').text().trim() ||
                  $('h1.a-size-large').text().trim() ||
                  $('span#productTitle').text().trim();

    const description = $('#feature-bullets ul li').map((_, el) => $(el).text().trim()).get().join(' ') ||
                       $('#productDescription p').text().trim() ||
                       '';

    const priceWhole = $('.a-price-whole').first().text().trim();
    const priceFraction = $('.a-price-fraction').first().text().trim();
    const price = priceWhole ? `${priceWhole}${priceFraction}` : undefined;

    const currency = $('.a-price-symbol').first().text().trim() || 'USD';

    // Extract images
    const images: string[] = [];

    // Main image
    const mainImage = $('#landingImage').attr('src') || $('#imgBlkFront').attr('src');
    if (mainImage) {
      images.push(mainImage.replace(/._.*_\./, '._AC_SL1500_.'));
    }

    // Thumbnail images
    $('#altImages img').each((_, el) => {
      const src = $(el).attr('src');
      if (src && !src.includes('sprite')) {
        const largeImg = src.replace(/._.*_\./, '._AC_SL1500_.');
        if (!images.includes(largeImg)) {
          images.push(largeImg);
        }
      }
    });

    // Image data in JSON
    const imageDataScript = $('script:contains("ImageBlockATF")').html();
    if (imageDataScript) {
      try {
        const imageMatch = imageDataScript.match(/'colorImages':\s*({.*?}),/);
        if (imageMatch) {
          const imageData = JSON.parse(imageMatch[1]);
          if (imageData.initial) {
            imageData.initial.forEach((img: any) => {
              if (img.large) {
                images.push(img.large);
              }
            });
          }
        }
      } catch (e) {
        console.error('Failed to parse image data:', e);
      }
    }

    const category = $('#wayfinding-breadcrumbs_feature_div li:last-child').text().trim() ||
                    $('.a-breadcrumb li:last-child').text().trim();

    const features = $('#feature-bullets ul li').map((_, el) => $(el).text().trim()).get();

    if (!title) {
      throw new Error('Failed to parse product title');
    }

    return {
      title,
      description,
      price,
      currency,
      images: [...new Set(images)].slice(0, 10), // Unique images, max 10
      category,
      features,
      asin,
    };
  } catch (error) {
    console.error('Amazon parsing error:', error);
    throw new Error(`Failed to parse Amazon product: ${error instanceof Error ? error.message : 'Unknown error'}`);
  }
}
