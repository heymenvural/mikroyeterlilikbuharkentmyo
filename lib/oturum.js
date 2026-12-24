// Hoca paneli oturumu: PANEL_SIFRESI ile imzalanmış, süreli çerez.
import { createHmac, createHash, timingSafeEqual } from 'node:crypto';

const SURE_SN = 12 * 60 * 60;
const AD = 'panel';

const sifre = () => process.env.PANEL_SIFRESI || '';
const imza = (metin) => createHmac('sha256', sifre()).update(metin).digest('hex');
const ozet = (metin) => createHash('sha256').update(metin).digest();
const esit = (a, b) => timingSafeEqual(ozet(a), ozet(b));

export const panelHazir = () => sifre().length >= 8;
export const sifreDogru = (deneme) => panelHazir() && esit(String(deneme), sifre());

const cerez = (deger, sure) =>
  `${AD}=${deger}; Path=/; HttpOnly; SameSite=Strict; Max-Age=${sure}` +
  (process.env.DEPO === 'yerel' ? '' : '; Secure');

export function oturumAc() {
  const bitis = String(Math.floor(Date.now() / 1000) + SURE_SN);
  return cerez(`${bitis}.${imza(bitis)}`, SURE_SN);
}
export const oturumKapat = () => cerez('', 0);

export function girisli(request) {
  if (!panelHazir()) return false;
  const deger = (request.headers.get('cookie') || '').match(/(?:^|;\s*)panel=(\d+)\.([0-9a-f]{64})(?:;|$)/);
  return Boolean(deger) && esit(deger[2], imza(deger[1])) && Number(deger[1]) > Date.now() / 1000;
}
