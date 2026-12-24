import { oturumAc, oturumKapat } from '../lib/oturum.js';
import { hata, json } from '../lib/yanit.js';

export async function POST(request) {
  const { sifre } = await request.json().catch(() => ({})) ?? {};
  const cerez = await oturumAc(sifre);
  if (!cerez) {
    await new Promise((r) => setTimeout(r, 1000)); // deneme yanılmayı yavaşlatır
    return hata('Şifre yanlış.', 401);
  }
  return json({ tamam: true }, 200, { 'Set-Cookie': cerez });
}

export function DELETE() {
  return json({ tamam: true }, 200, { 'Set-Cookie': oturumKapat() });
}
