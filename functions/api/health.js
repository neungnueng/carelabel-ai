// GET /api/health — tells the app whether AI reading is switched on (the key itself is never sent).
export async function onRequestGet({ env }) {
  return new Response(JSON.stringify({ ok: !!env.ANTHROPIC_API_KEY }), {
    headers: { 'content-type': 'application/json; charset=utf-8', 'cache-control': 'no-store' }
  });
}
