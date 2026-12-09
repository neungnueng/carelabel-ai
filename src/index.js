// Entry point on Cloudflare Workers: /api/* goes to the server functions, everything else is the app in public/.
import { onRequestPost as aiPost } from '../functions/api/ai.js';
import { onRequestGet as health } from '../functions/api/health.js';

export default {
  async fetch(request, env) {
    const { pathname } = new URL(request.url);
    if (pathname === '/api/health') return health({ request, env });
    if (pathname === '/api/ai') {
      if (request.method === 'POST') return aiPost({ request, env });
      return new Response(JSON.stringify({ error: 'POST only', code: 'method' }), { status: 405, headers: { 'content-type': 'application/json' } });
    }
    return env.ASSETS.fetch(request);
  }
};
