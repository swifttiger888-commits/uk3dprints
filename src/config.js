import { productPath } from '../product-images.js';
const SITE_URL = import.meta.env.VITE_SITE_URL || 'https://uk3dprints.com';

export function getImageUrl(productId, context = 'card', absolute = false) {
  const path = productPath(productId, context);
  return absolute ? new URL(path, SITE_URL).href : path;
}

export function getProductImageUrl(product, context = 'card', absolute = false) {
  return getImageUrl(product.id, context, absolute);
}
