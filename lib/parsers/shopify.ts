import axios from 'axios';
import * as cheerio from 'cheerio';

export interface ShopifyProduct {
  title: string;
  description: string;
  price?: string;
  currency?: string;
  images: string[];
  category?: string;
  vendor?: string;
  productType?: string;
}

export async function parseShopifyUrl(url: string): Promise<ShopifyProduct> {
  try {
    // Validate Shopify URL
    if (!url.includes('.myshopify.com') && !isLikelyShopifyStore(url)) {
      throw new Error('Invalid Shopify URL');
    }

    // Try to fetch product JSON (Shopify standard)
    const jsonUrl = url.includes('.json') ? url : `${url.split('?')[0]}.json`;

    let productData: any;

    try {
      const { data } = await axios.get(jsonUrl, {
        headers: {
          'User-Agent': 'Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36',
        },
      });
      productData = data.product || data;
    } catch (jsonError) {
      // Fallback to HTML parsing
      const { data: html } = await axios.get(url, {
        headers: {
          'User-Agent': 'Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36',
        },
      });

      const $ = cheerio.load(html);

      // Try to find JSON-LD data
      const jsonLd = $('script[type="application/ld+json"]').html();
      if (jsonLd) {
        try {
          const parsed = JSON.parse(jsonLd);
          if (parsed['@type'] === 'Product') {
            productData = parsed;
          }
        } catch (e) {
          console.error('Failed to parse JSON-LD:', e);
        }
      }

      if (!productData) {
        // Manual HTML parsing
        return parseShopifyHtml($, url);
      }
    }

    // Parse JSON data
    const title = productData.title || '';
    const description = productData.description || productData.body_html || '';

    const images: string[] = [];
    if (productData.images) {
      productData.images.forEach((img: any) => {
        const imgUrl = typeof img === 'string' ? img : img.src;
        if (imgUrl) {
          images.push(imgUrl.startsWith('http') ? imgUrl : `https:${imgUrl}`);
        }
      });
    } else if (productData.image) {
      const imgUrl = typeof productData.image === 'string' ? productData.image : productData.image.url || productData.image.src;
      if (imgUrl) {
        images.push(imgUrl.startsWith('http') ? imgUrl : `https:${imgUrl}`);
      }
    }

    let price: string | undefined;
    let currency = 'USD';

    if (productData.variants && productData.variants.length > 0) {
      price = (productData.variants[0].price / 100).toFixed(2);
    } else if (productData.price) {
      price = typeof productData.price === 'string' ? productData.price : (productData.price / 100).toFixed(2);
    } else if (productData.offers) {
      price = productData.offers.price;
      currency = productData.offers.priceCurrency || 'USD';
    }

    return {
      title,
      description: stripHtml(description),
      price,
      currency,
      images: [...new Set(images)],
      category: productData.product_type || productData.category,
      vendor: productData.vendor,
      productType: productData.product_type,
    };
  } catch (error) {
    console.error('Shopify parsing error:', error);
    throw new Error(`Failed to parse Shopify product: ${error instanceof Error ? error.message : 'Unknown error'}`);
  }
}

function parseShopifyHtml($: cheerio.CheerioAPI, url: string): ShopifyProduct {
  const title = $('h1.product-title, h1.product__title, [itemprop="name"]').first().text().trim() ||
                $('meta[property="og:title"]').attr('content') || '';

  const description = $('div.product-description, .product__description, [itemprop="description"]').first().text().trim() ||
                     $('meta[property="og:description"]').attr('content') || '';

  const images: string[] = [];
  $('img.product-image, .product__image img, [itemprop="image"]').each((_, el) => {
    const src = $(el).attr('src') || $(el).attr('data-src');
    if (src) {
      const fullUrl = src.startsWith('http') ? src : `https:${src}`;
      images.push(fullUrl);
    }
  });

  const ogImage = $('meta[property="og:image"]').attr('content');
  if (ogImage && !images.includes(ogImage)) {
    images.unshift(ogImage);
  }

  const priceText = $('span.price, .product__price, [itemprop="price"]').first().text().trim();
  const price = priceText.replace(/[^0-9.]/g, '');

  return {
    title,
    description,
    price: price || undefined,
    currency: 'USD',
    images: [...new Set(images)],
  };
}

function isLikelyShopifyStore(url: string): boolean {
  // Check for common Shopify patterns
  return url.includes('/products/') || url.includes('/collections/');
}

function stripHtml(html: string): string {
  return html.replace(/<[^>]*>/g, ' ').replace(/\s+/g, ' ').trim();
}
