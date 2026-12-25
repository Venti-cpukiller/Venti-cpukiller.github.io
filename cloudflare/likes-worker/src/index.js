// 匿名点赞计数 API（Cloudflare Workers + KV，免费额度 10 万请求/天）
// GET  /api/like/<id>    → { count: n }
// POST /api/like/<id>   → 计数 +1，返回 { count: n }
// POST /api/unlike/<id> → 计数 -1（不低于 0），返回 { count: n }
//
// 防刷：每个 IP 对同一张照片一分钟内最多一次写操作（KV + TTL 的简易限流）。
// KV 最终一致，并发写理论上可能丢一次计数；对「点赞数」这种非精确指标可以接受，
// 需要强一致时应换 Durable Object。

const CORS = {
  'Access-Control-Allow-Origin': '*',
  'Access-Control-Allow-Methods': 'GET, POST, OPTIONS',
  'Access-Control-Allow-Headers': 'Content-Type',
};

/** 注意：状态码必须真的传进 Response，否则 404/500 都会变成 200 */
function json(obj, status = 200) {
  return new Response(JSON.stringify(obj), {
    status,
    headers: { 'Content-Type': 'application/json; charset=utf-8', ...CORS },
  });
}

/** 客户端 IP，用于限流 */
const clientIp = (request) => request.headers.get('CF-Connecting-IP') || 'unknown';

export default {
  async fetch(request, env) {
    if (request.method === 'OPTIONS') {
      return new Response(null, { status: 204, headers: CORS });
    }

    const m = new URL(request.url).pathname.match(/^\/api\/(un)?like\/([\w-]{1,64})$/);
    if (!m) {
      return json({ error: 'not found' }, 404);
    }
    if (request.method !== 'GET' && request.method !== 'POST') {
      return json({ error: 'method not allowed' }, 405);
    }

    const unlike = m[1] === 'un';
    const id = m[2];

    // 只有写操作才限流，读随意
    if (request.method === 'POST') {
      const bucketKey = `rl:${clientIp(request)}:${id}`;
      try {
        if (await env.LIKES.get(bucketKey)) {
          return json({ error: 'too many requests' }, 429);
        }
        // 60 秒后自动过期
        await env.LIKES.put(bucketKey, '1', { expirationTtl: 60 });
      } catch {
        // 限流失败不阻断主流程，宁可放行也不要让点赞直接挂掉
      }
    }

    try {
      // 计数键沿用裸 id（与线上已有数据保持一致）；限流键走 rl: 前缀，不会撞名
      const current = parseInt((await env.LIKES.get(id)) || '0', 10) || 0;

      if (request.method === 'GET') {
        return json({ count: current });
      }

      const next = Math.max(0, unlike ? current - 1 : current + 1);
      await env.LIKES.put(id, String(next));
      return json({ count: next });
    } catch (e) {
      return json({ error: 'storage failed' }, 500);
    }
  },
};
