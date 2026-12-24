export const json = (veri, status = 200, headers = {}) =>
  Response.json(veri, { status, headers: { 'Cache-Control': 'no-store', ...headers } });
export const hata = (mesaj, status) => json({ hata: mesaj }, status);
