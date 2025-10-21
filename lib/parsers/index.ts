import { parseAmazonUrl, type AmazonProduct } from './amazon';
import { parseShopifyUrl, type ShopifyProduct } from './shopify';

export type ParsedProduct = (AmazonProduct | ShopifyProduct) & {
  platform: 'AMAZON' | 'SHOPIFY';
  url: string;
};

export async function parseProductUrl(url: string): Promise<ParsedProduct> {
  // Determine platform
  if (url.includes('amazon.com') || url.includes('amazon.')) {
    const product = await parseAmazonUrl(url);
    return {
      ...product,
      platform: 'AMAZON',
      url,
    };
  } else if (url.includes('.myshopify.com') || url.includes('/products/')) {
    const product = await parseShopifyUrl(url);
    return {
      ...product,
      platform: 'SHOPIFY',
      url,
    };
  } else {
    throw new Error('Unsupported platform. Please provide an Amazon or Shopify product URL.');
  }
}

export { parseAmazonUrl, parseShopifyUrl };
export type { AmazonProduct, ShopifyProduct };
