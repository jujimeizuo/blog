// The last site-wide totals from Busuanzi. Only used to initialize an empty hash.
const baseline = { pv: 21124, uv: 18681 };
const visitorCookie = '__Host-blog-visited';

// Initialize and increment in one atomic operation, even on concurrent cold starts.
const recordVisit = `
  local key = KEYS[1]
  redis.call('HSETNX', key, 'pv', ARGV[1])
  redis.call('HSETNX', key, 'uv', ARGV[2])
  if ARGV[3] == '1' then redis.call('HINCRBY', key, 'pv', 1) end
  if ARGV[4] == '1' then redis.call('HINCRBY', key, 'uv', 1) end
  return redis.call('HMGET', key, 'pv', 'uv')
`;

module.exports = async function visits(req, res) {
  res.setHeader('Cache-Control', 'private, no-store');
  const visit = req.method === 'POST';
  if (!visit && req.method !== 'GET') {
    res.setHeader('Allow', 'GET, POST');
    return res.status(405).end();
  }
  if (visit && (req.headers.origin !== 'https://blog.jujimeizuo.cn' ||
                req.headers.host !== 'blog.jujimeizuo.cn')) {
    return res.status(403).end();
  }

  const { KV_REST_API_URL: url, KV_REST_API_TOKEN: token } = process.env;
  if (!url || !token) return res.status(503).end();
  const returning = (req.headers.cookie || '').split(';')
    .some(cookie => cookie.trim() === visitorCookie + '=1');
  try {
    const response = await fetch(url, {
      method: 'POST',
      headers: { Authorization: 'Bearer ' + token, 'Content-Type': 'application/json' },
      body: JSON.stringify(['EVAL', recordVisit, 1, 'blog:stats',
        baseline.pv, baseline.uv, visit ? 1 : 0, visit && !returning ? 1 : 0]),
      signal: AbortSignal.timeout(4000)
    });
    if (!response.ok) throw new Error('Redis unavailable');
    const { result } = await response.json();
    const [pv, uv] = result.map(Number);
    if (!Number.isSafeInteger(pv) || !Number.isSafeInteger(uv) ||
        pv < baseline.pv || uv < baseline.uv || uv > pv) {
      throw new Error('Invalid counters');
    }
    if (visit) {
      res.setHeader('Set-Cookie',
        visitorCookie + '=1; Path=/; Secure; HttpOnly; SameSite=Lax; Max-Age=31536000');
    }
    return res.status(200).json({ pv, uv });
  } catch {
    // Never echo Redis errors or credentials to clients.
    return res.status(503).end();
  }
};

module.exports.baseline = baseline;
