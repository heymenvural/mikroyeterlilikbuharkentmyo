import { listele, oku } from '../lib/depo.js';
import { girisli } from '../lib/oturum.js';
import { hata, json } from '../lib/yanit.js';

export async function GET(request) {
  if (!girisli(request)) return hata('Giriş yapmanız gerekiyor.', 401);
  try {
    const kayitlar = await Promise.all((await listele('bilgi')).map(oku));
    const teslimler = kayitlar.filter(Boolean).map((k) => JSON.parse(k));
    teslimler.sort((a, b) => b.tarih.localeCompare(a.tarih));
    return json({ teslimler });
  } catch (e) {
    console.error(e);
    return hata('Teslimler okunamadı. Biraz sonra yeniden deneyin.', 500);
  }
}
