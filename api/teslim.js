import { randomBytes } from 'node:crypto';
import { depoHazir, oku, sil, yaz } from '../lib/depo.js';
import { girisli } from '../lib/oturum.js';
import { hata, json } from '../lib/yanit.js';

const EN_BUYUK = 3 * 1024 * 1024;
const EN_COK_UYE = 10;
const SINIFLAR = ['1. sınıf', '2. sınıf', 'Diğer'];
const KIMLIK = /^\d{13}-[0-9a-f]{12}$/;

const temiz = (deger, uzunluk) =>
  (typeof deger === 'string' ? deger : '').replace(/[\p{Cc}\p{Cf}]/gu, ' ').replace(/\s+/g, ' ').trim().slice(0, uzunluk);

// Öğrenci: sunum gönderir (herkese açık).
export async function POST(request) {
  if (!depoHazir()) return hata('Teslim deposu henüz bağlanmamış. Hocanıza haber verin.', 503);

  let form;
  try {
    form = await request.formData();
  } catch {
    return hata('Form okunamadı. Yeniden deneyin.', 400);
  }

  const tur = form.get('tur');
  if (tur !== 'bireysel' && tur !== 'grup') return hata('Bireysel ya da grup seçin.', 400);

  const baslik = temiz(form.get('baslik'), 120);
  if (!baslik) return hata('Sunum başlığını yazın.', 400);

  const grupAdi = tur === 'grup' ? temiz(form.get('grupAdi'), 80) : '';
  if (tur === 'grup' && !grupAdi) return hata('Grup adını yazın.', 400);

  const [nolar, bolumler, siniflar] = ['no', 'bolum', 'sinif'].map((ad) => form.getAll(ad));
  const kisiler = form.getAll('adSoyad').map((ad, i) => ({
    adSoyad: temiz(ad, 80), no: temiz(nolar[i], 20), bolum: temiz(bolumler[i], 80), sinif: temiz(siniflar[i], 20),
  }));
  if (kisiler.some((k) => !/^\d{4,20}$/.test(k.no))) return hata('Öğrenci numaraları yalnızca rakamlardan oluşmalı.', 400);
  if (kisiler.some((k) => !k.adSoyad.includes(' '))) return hata('Herkesin adını ve soyadını yazın.', 400);
  if (kisiler.some((k) => !k.bolum)) return hata('Herkesin bölümünü yazın.', 400);
  if (kisiler.some((k) => !SINIFLAR.includes(k.sinif))) return hata('Herkesin sınıfını seçin.', 400);
  if (tur === 'bireysel' && kisiler.length !== 1) return hata('Bireysel teslimde tek kişi olmalı.', 400);
  if (tur === 'grup' && (kisiler.length < 2 || kisiler.length > EN_COK_UYE))
    return hata(`Grupta 2 ile ${EN_COK_UYE} arasında kişi olmalı.`, 400);

  const dosya = form.get('dosya');
  if (!dosya || typeof dosya === 'string' || !dosya.size) return hata('HTML dosyanızı seçin.', 400);
  if (!/\.html?$/i.test(dosya.name)) return hata('Yalnızca .html dosyası yüklenebilir.', 400);
  if (dosya.size > EN_BUYUK) return hata('Dosya 3 MB sınırını aşıyor.', 413);
  const icerik = Buffer.from(await dosya.arrayBuffer());
  if (!/<(!doctype|html|head|body|div|section|script|style)\b/i.test(icerik.toString('utf8')))
    return hata('Bu dosyanın içinde HTML bulunamadı.', 400);

  const id = `${Date.now()}-${randomBytes(6).toString('hex')}`;
  const kayit = {
    id, tur, grupAdi, baslik, kisiler,
    dosyaAdi: temiz(dosya.name, 120), boyut: dosya.size, tarih: new Date().toISOString(),
  };
  try {
    await yaz(`sunum/${id}.html`, icerik, 'text/html; charset=utf-8');
    await yaz(`bilgi/${id}.json`, JSON.stringify(kayit), 'application/json');
  } catch (e) {
    console.error(e);
    return hata('Sunum kaydedilemedi. Biraz sonra yeniden deneyin.', 500);
  }
  return json({ id, tarih: kayit.tarih }, 201);
}

// Hoca: sunumu açar ya da indirir (?indir=1).
export async function GET(request) {
  if (!girisli(request)) return hata('Giriş yapmanız gerekiyor.', 401);
  const { searchParams } = new URL(request.url);
  const id = searchParams.get('id') || '';
  if (!KIMLIK.test(id)) return hata('Teslim bulunamadı.', 404);
  const [bilgi, html] = await Promise.all([oku(`bilgi/${id}.json`), oku(`sunum/${id}.html`)]);
  if (!bilgi || html === null) return hata('Teslim bulunamadı.', 404);

  const { tur, grupAdi, kisiler, baslik } = JSON.parse(bilgi);
  const ad = `${tur === 'grup' ? grupAdi : kisiler[0].adSoyad} - ${baslik}.html`.replace(/[\\/:*?"<>|]/g, '_');
  const kacis = encodeURIComponent(ad).replace(/['()*]/g, (c) => `%${c.charCodeAt(0).toString(16).toUpperCase()}`);
  return new Response(html, {
    headers: {
      'Content-Type': 'text/html; charset=utf-8',
      'Content-Disposition': `${searchParams.has('indir') ? 'attachment' : 'inline'}; filename="sunum.html"; filename*=UTF-8''${kacis}`,
      // Öğrenci dosyası yalıtılmış çalışır: panel oturumuna ve diğer teslimlere erişemez.
      'Content-Security-Policy': 'sandbox allow-scripts allow-popups allow-modals',
      'X-Content-Type-Options': 'nosniff',
      'Cache-Control': 'private, no-store',
    },
  });
}

export async function DELETE(request) {
  if (!girisli(request)) return hata('Giriş yapmanız gerekiyor.', 401);
  const id = new URL(request.url).searchParams.get('id') || '';
  if (!KIMLIK.test(id)) return hata('Teslim bulunamadı.', 404);
  try {
    await sil(`bilgi/${id}.json`, `sunum/${id}.html`);
  } catch (e) {
    console.error(e);
    return hata('Teslim silinemedi. Yeniden deneyin.', 500);
  }
  return json({ tamam: true });
}
