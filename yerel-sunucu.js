// Yalnızca bilgisayarda denemek için: npm run dev  (Vercel bunu kullanmaz)
process.env.DEPO = 'yerel';
process.env.PANEL_SIFRESI ||= 'deneme1234';
const { createServer } = await import('node:http');
const { readFile } = await import('node:fs/promises');
const path = await import('node:path');

const api = {};
for (const ad of ['giris', 'teslim', 'teslimler']) api[`/api/${ad}`] = await import(`./api/${ad}.js`);
const TURLER = { '.html': 'text/html; charset=utf-8', '.css': 'text/css', '.js': 'text/javascript', '.woff2': 'font/woff2', '.svg': 'image/svg+xml' };
const PORT = process.env.PORT || 3000;

createServer(async (req, res) => {
  const url = new URL(req.url, `http://localhost:${PORT}`);
  try {
    if (api[url.pathname]) {
      const isle = api[url.pathname][req.method];
      if (!isle) return res.writeHead(405).end();
      const parcalar = [];
      for await (const p of req) parcalar.push(p);
      const yanit = await isle(new Request(url, {
        method: req.method, headers: req.headers,
        body: parcalar.length ? Buffer.concat(parcalar) : undefined,
      }));
      return res.writeHead(yanit.status, Object.fromEntries(yanit.headers)).end(Buffer.from(await yanit.arrayBuffer()));
    }
    let yol = url.pathname === '/' ? '/index.html' : url.pathname;
    if (!path.extname(yol)) yol += '.html';
    const dosya = await readFile(path.join('public', path.normalize(yol)));
    res.writeHead(200, { 'Content-Type': TURLER[path.extname(yol)] || 'application/octet-stream' }).end(dosya);
  } catch (e) {
    if (e.code !== 'ENOENT') console.error(e);
    res.writeHead(e.code === 'ENOENT' ? 404 : 500).end();
  }
}).listen(PORT, () => console.log(`http://localhost:${PORT}  (panel: /panel, şifre: ${process.env.PANEL_SIFRESI})`));
