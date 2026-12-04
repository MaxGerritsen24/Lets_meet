// Vercel serverless function: minimale opslag voor Let's Meet (Upstash Redis via REST).
const URL_ = process.env.KV_REST_API_URL || process.env.UPSTASH_REDIS_REST_URL;
const TOKEN = process.env.KV_REST_API_TOKEN || process.env.UPSTASH_REDIS_REST_TOKEN;
const COL = /^events(\/[A-Za-z0-9_-]{1,40}\/items)?$/;
const ID = /^[A-Za-z0-9_-]{1,40}$/;

async function redis(cmd) {
  const r = await fetch(URL_, {
    method: 'POST',
    headers: { Authorization: 'Bearer ' + TOKEN, 'Content-Type': 'application/json' },
    body: JSON.stringify(cmd),
  });
  const j = await r.json();
  if (!r.ok || j.error) throw new Error(j.error || 'redis ' + r.status);
  return j.result;
}

function clean(d) {
  if (!d || typeof d !== 'object' || Array.isArray(d)) return null;
  const keys = Object.keys(d);
  if (keys.length > 20) return null;
  const out = {};
  for (const k of keys) {
    const v = d[k];
    if (!/^[A-Za-z0-9_]{1,30}$/.test(k)) return null;
    if (typeof v === 'string') out[k] = v.slice(0, 200);
    else if (typeof v === 'number' && isFinite(v)) out[k] = v;
    else if (typeof v === 'boolean') out[k] = v;
    else return null;
  }
  return out;
}

module.exports = async (req, res) => {
  res.setHeader('Cache-Control', 'no-store');
  if (!URL_ || !TOKEN) return res.status(500).json({ error: 'storage not configured' });
  try {
    if (req.method === 'GET') {
      const col = req.query.col || '';
      if (!COL.test(col)) return res.status(400).json({ error: 'bad col' });
      const flat = (await redis(['HGETALL', 'lm:' + col])) || [];
      const docs = [];
      for (let i = 0; i < flat.length; i += 2) {
        try { docs.push({ id: flat[i], data: JSON.parse(flat[i + 1]) }); } catch (e) {}
      }
      return res.status(200).json({ docs });
    }
    if (req.method === 'POST') {
      const b = req.body || {};
      if (!COL.test(b.col || '') || !ID.test(b.id || '')) return res.status(400).json({ error: 'bad input' });
      if (b.op === 'set') {
        const data = clean(b.data);
        if (!data) return res.status(400).json({ error: 'bad data' });
        await redis(['HSET', 'lm:' + b.col, b.id, JSON.stringify(data)]);
        return res.status(200).json({ ok: true });
      }
      if (b.op === 'delete') {
        await redis(['HDEL', 'lm:' + b.col, b.id]);
        return res.status(200).json({ ok: true });
      }
      return res.status(400).json({ error: 'bad op' });
    }
    return res.status(405).json({ error: 'method not allowed' });
  } catch (e) {
    return res.status(500).json({ error: 'server error' });
  }
};
