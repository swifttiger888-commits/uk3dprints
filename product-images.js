import ids from './product-map.json' with { type: 'json' };

export const media = new Map();
for (const [slug,id] of Object.entries(ids)) {
  for (const suffix of ['card.webp','detail.webp','social.jpg']) {
    media.set(slug + '-' + suffix, id);
  }
}

export function productPath(slug, context = 'card') {
  if (!Object.hasOwn(ids, slug)) return '/images/og-preview.svg';
  const suffix = context === 'og' ? 'social.jpg' : context === 'detail' ? 'detail.webp' : 'card.webp';
  return '/product-images/v1/' + slug + '-' + suffix;
}
