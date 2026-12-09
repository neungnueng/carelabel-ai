// POST /api/ai — sends the garment photos and the app's prompt to Claude and returns its JSON answer.
// The API key lives only in Cloudflare (Settings → Variables and Secrets → ANTHROPIC_API_KEY, type Secret).
// Optional variable MODEL: default claude-sonnet-5-5; set claude-haiku-5-5 to cut cost.
const DEFAULT_MODEL = 'claude-sonnet-5-5';
const PER_IP_PER_HOUR = 40;            // best-effort limit per visitor (per server instance)
const MAX_IMAGES = 4, MAX_IMG_B64 = 3_000_000, MAX_PROMPT = 8000;
const TYPES = ['image/jpeg', 'image/png', 'image/webp', 'image/gif'];
const SYSTEM = 'You are the vision engine of CareLabel, a laundry helper app. Follow the user message exactly and reply with one JSON value only: no prose, no code fences. Never suggest a setting more permissive than the evidence supports.';
const hits = new Map();

const json = (o, status = 200) => new Response(JSON.stringify(o), {
  status, headers: { 'content-type': 'application/json; charset=utf-8', 'cache-control': 'no-store' }
});
function limited(ip) {
  const now = Date.now(), list = (hits.get(ip) || []).filter(t => now - t < 3600_000);
  if (list.length >= PER_IP_PER_HOUR) { hits.set(ip, list); return true; }
  list.push(now); hits.set(ip, list); return false;
}
function parseJSON(text) {
  const t = text.replace(/```(?:json)?/gi, '').trim();
  try { return JSON.parse(t); } catch {}
  const s = Math.min(...['{', '['].map(c => { const i = t.indexOf(c); return i < 0 ? Infinity : i; }));
  const e = Math.max(t.lastIndexOf('}'), t.lastIndexOf(']'));
  if (s < Infinity && e > s) return JSON.parse(t.slice(s, e + 1));
  throw new Error('no json');
}

export async function onRequestPost({ request, env }) {
  const url = new URL(request.url);
  const origin = request.headers.get('origin');
  if (origin && origin !== url.origin) return json({ error: 'forbidden', code: 'origin' }, 403);
  if (!env.ANTHROPIC_API_KEY) return json({ error: 'AI is not configured', code: 'not_granted' }, 503);
  const ip = request.headers.get('cf-connecting-ip') || 'x';
  if (limited(ip)) return json({ error: 'Too many photos this hour. Try again later.', code: 'rate_limited' }, 429);

  let body; try { body = await request.json(); } catch { return json({ error: 'bad json', code: 'bad' }, 400); }
  const prompt = String(body.prompt || '').slice(0, MAX_PROMPT);
  const images = Array.isArray(body.images) ? body.images.slice(0, MAX_IMAGES) : [];
  if (!prompt) return json({ error: 'empty prompt', code: 'bad' }, 400);
  for (const i of images) {
    if (!TYPES.includes(i.type) || typeof i.data !== 'string' || i.data.length > MAX_IMG_B64) return json({ error: 'bad image', code: 'bad' }, 400);
  }
  const content = [
    ...images.map(i => ({ type: 'image', source: { type: 'base64', media_type: i.type, data: i.data } })),
    { type: 'text', text: prompt }
  ];
  const r = await fetch('https://api.anthropic.com/v1/messages', {
    method: 'POST',
    headers: { 'x-api-key': env.ANTHROPIC_API_KEY, 'anthropic-version': '2023-06-01', 'content-type': 'application/json' },
    body: JSON.stringify({ model: env.MODEL || DEFAULT_MODEL, max_tokens: 1200, system: SYSTEM, messages: [{ role: 'user', content }] })
  });
  const data = await r.json().catch(() => ({}));
  if (!r.ok) return json({ error: (data.error && data.error.message) || 'upstream error', code: r.status === 429 ? 'rate_limited' : 'upstream' }, 502);
  const text = (data.content || []).filter(c => c.type === 'text').map(c => c.text).join('');
  try { return json({ result: parseJSON(text) }); } catch { return json({ error: 'could not read the answer', code: 'parse' }, 502); }
}

export async function onRequest() { return json({ error: 'POST only', code: 'method' }, 405); }
