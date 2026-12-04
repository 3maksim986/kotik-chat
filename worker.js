/* Kotik Chat - Cloudflare Worker
 * Licensed under GPL-3.0 
 */

export default {
  async fetch(request, env) {
    const url = new URL(request.url);
    const room = url.searchParams.get('room');

    // Разрешаем CORS для работы с мобильного WebView
    const corsHeaders = {
      'Access-Control-Allow-Origin': '*',
      'Access-Control-Allow-Methods': 'GET, POST, OPTIONS',
      'Access-Control-Allow-Headers': 'Content-Type',
    };

    if (request.method === 'OPTIONS') {
      return new Response(null, { headers: corsHeaders });
    }

    // GET: Получение истории
    if (request.method === 'GET' && room) {
      const history = await env.CHAT_KV.get(room);
      return new Response(history || '[]', {
        headers: { ...corsHeaders, 'Content-Type': 'application/json' }
      });
    }

    // POST: Отправка сообщения
    if (request.method === 'POST') {
      const data = await request.json();
      const { user, text, badges } = data;
      
      if (!room || !text) return new Response('Missing data', { status: 400 });

      let history = [];
      try {
        const stored = await env.CHAT_KV.get(room);
        if (stored) history = JSON.parse(stored);
      } catch (e) {}

      const newMsg = {
        id: Date.now(),
        user,
        text,
        time: new Date().toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' }),
        badges: badges || []
      };

      history.push(newMsg);
      // Лимит истории для экономии KV
      if (history.length > 100) history = history.slice(-100);

      await env.CHAT_KV.put(room, JSON.stringify(history));

      return new Response(JSON.stringify({ success: true }), {
        headers: { ...corsHeaders, 'Content-Type': 'application/json' }
      });
    }

    return new Response('Kotik Chat Worker (GPL-3.0) is running 🐾', {
      headers: { 'Content-Type': 'text/plain' }
    });
  }
};