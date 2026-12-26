import catalogue from '../../src/data/products.json';

const products = new Set(catalogue.products.map(p => p.name));
const insert = `INSERT INTO enquiries (product,name,email,message)
 SELECT ?1,?2,?3,?4
 WHERE NOT EXISTS (SELECT 1 FROM enquiries WHERE email=?3 AND created_at>=unixepoch()-600 AND product=?1 AND name=?2 AND message=?4)
 AND (SELECT count(*) FROM enquiries WHERE email=?3 AND created_at>=unixepoch()-3600)<5
 AND (SELECT count(*) FROM enquiries WHERE created_at>=unixepoch()-3600)<100`;
const confirm = `SELECT 1 AS saved FROM enquiries WHERE email=?3 AND created_at>=unixepoch()-600 AND product=?1 AND name=?2 AND message=?4 LIMIT 1`;
const reply = (status) => Response.json({ok: status === 200, stored: status === 200}, {
  status, headers: {'Cache-Control':'no-store', ...(status === 405 ? {Allow:'POST'} : {})}
});

export async function onRequest({request, env}) {
  if (request.method !== 'POST') return reply(405);
  const origin = request.headers.get('Origin');
  if (origin && origin !== new URL(request.url).origin) return reply(403);
  if (request.headers.get('Content-Type')?.split(';')[0].trim().toLowerCase() !== 'application/json') return reply(415);
  const size = Number(request.headers.get('Content-Length'));
  if (size > 12288) return reply(413);
  let data;
  try {
    const reader = request.body.getReader();
    const decoder = new TextDecoder('utf-8', {fatal:true});
    let body = '', total = 0;
    for (;;) {
      const {done,value} = await reader.read();
      if (done) break;
      total += value.length;
      if (total > 12288) { await reader.cancel(); return reply(413); }
      body += decoder.decode(value,{stream:true});
    }
    data = JSON.parse(body + decoder.decode());
  } catch { return reply(400); }
  if (!data || data.website || !products.has(data.product) ||
      typeof data.name !== 'string' || typeof data.email !== 'string' ||
      (data.message !== undefined && typeof data.message !== 'string')) return reply(400);
  const name = data.name.trim(), email = data.email.trim().toLowerCase();
  const message = (data.message ?? '').trim();
  if (!name || name.length > 100 || /[\r\n\0]/.test(name) || email.length > 254 ||
      !/^[^\s@<>\0]+@[^\s@<>\0]+\.[^\s@<>\0]+$/.test(email) ||
      message.length > 1500 || message.includes('\0')) return reply(400);

  try {
    // D1 batches run transactionally. A retry succeeds only if its exact data exists.
    const args = [data.product,name,email,message];
    const db = env.UK3D_DB;
    const [write,check] = await db.batch([insert,confirm].map(sql=>db.prepare(sql).bind(...args)));
    if (!write.success || !check.success) return reply(503);
    return reply(check.results[0]?.saved === 1 ? 200 : 429);
  } catch { return reply(503); }
}
