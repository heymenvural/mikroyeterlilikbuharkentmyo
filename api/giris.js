import { oturumAc, oturumKapat, panelHazir, sifreDogru } from '../lib/oturum.js';
import { hata, json } from '../lib/yanit.js';

export async function POST(request) {
  if (!panelHazir()) return hata('Panel şifresi ayarlanmamış. Vercel’de en az 8 karakterlik PANEL_SIFRESI tanımlayın.', 503);
  const { sifre = '' } = await request.json().catch(() => ({})) ?? {};
  if (!sifreDogru(sifre)) {
    await new Promise((r) => setTimeout(r, 1000)); // deneme yanılmayı yavaşlatır
    return hata('Şifre yanlış.', 401);
  }
  return json({ tamam: true }, 200, { 'Set-Cookie': oturumAc() });
}

export function DELETE() {
  return json({ tamam: true }, 200, { 'Set-Cookie': oturumKapat() });
}
