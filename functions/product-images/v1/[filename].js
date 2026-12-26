import ids from '../../../product-map.json';

const media = new Map();
for (const [slug,id] of Object.entries(ids)) {
  for (const suffix of ['card.webp','detail.webp','social.jpg']) {
    media.set(slug + '-' + suffix, id);
  }
}

const fallbackBase = 'https://imagedelivery.net/0mC63s07iTD25-GQ6n3_8A/';

export async function onRequest({request, env, params, waitUntil}) {
  const filename = params.filename;
  const id = media.get(filename);
  if (!id) return new Response(null, { status: 404 });
  if (!['GET','HEAD'].includes(request.method)) {
    return new Response(null, { status: 405, headers: { Allow: 'GET, HEAD' } });
  }

  const key = 'stage-b/v1/' + filename;
  const url = new URL(request.url);
  url.search = '';
  const cacheKey = new Request(url.href);
  const head = request.method === 'HEAD';
  const type = filename.endsWith('.jpg') ? 'image/jpeg' : 'image/webp';
  try {
    const cached = await caches.default.match(cacheKey);
    if (cached) return head ? new Response(null, {headers: cached.headers}) : cached;
  } catch { /* A cache miss must not block R2. */ }
  try {
    const bucket = env.UK3D_IMAGES;
    const object = head ? await bucket.head(key) : await bucket.get(key);
    if (object?.size && object.httpMetadata?.contentType === type) {
      const response = new Response(head ? null : object.body, {headers:{
        'Content-Type': type,
        'Content-Length': String(object.size),
        'Cache-Control': 'public, max-age=86400, s-maxage=604800',
        'ETag': object.httpEtag,
        'X-Content-Type-Options': 'nosniff'
      }});
      if (!head) waitUntil(caches.default.put(cacheKey, response.clone()).catch(() => {}));
      return response;
    }
  } catch { /* Try the existing named variant when R2 is unavailable. */ }

  // Avoid caching the failover. Remove this dependency before cancelling Images.
  return new Response(null, {status:302,headers:{
    Location: fallbackBase + id + '/public',
    'Cache-Control': 'no-store'
  }});
}
