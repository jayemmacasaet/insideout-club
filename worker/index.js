// Tiny Worker in front of the static files. Its only job: serve /media/* (the home video) with byte ranges,
// because iPhone Safari won't play a video unless the server answers Range requests with 206 Partial Content.
export default {
  async fetch(req, env) {
    const url = new URL(req.url);
    if (!url.pathname.startsWith('/media/')) return env.ASSETS.fetch(req);
    const res = await env.ASSETS.fetch(new Request(url.toString(), { method: 'GET' }));
    if (!res.ok) return res;
    const buf = await res.arrayBuffer(), size = buf.byteLength;
    const h = new Headers(res.headers);
    h.set('Accept-Ranges', 'bytes'); h.set('Cache-Control', 'public, max-age=604800');
    const range = req.headers.get('Range'), m = range && /bytes=(\d*)-(\d*)/.exec(range);
    if (m && (m[1] !== '' || m[2] !== '')) {
      let start, end;
      if (m[1] === '') { start = Math.max(0, size - Number(m[2])); end = size - 1; }
      else { start = Number(m[1]); end = m[2] === '' ? size - 1 : Math.min(Number(m[2]), size - 1); }
      if (start >= size || start > end) return new Response(null, { status: 416, headers: { 'Content-Range': `bytes */${size}` } });
      h.set('Content-Range', `bytes ${start}-${end}/${size}`); h.set('Content-Length', String(end - start + 1));
      return new Response(req.method === 'HEAD' ? null : buf.slice(start, end + 1), { status: 206, headers: h });
    }
    h.set('Content-Length', String(size));
    return new Response(req.method === 'HEAD' ? null : buf, { status: 200, headers: h });
  }
};
