// Hoca paneli oturumu.
// Repo herkese açık olduğu için şifre burada yok. Şifreden yavaş bir işlemle (scrypt) anahtar
// üretilir; burada yalnızca o anahtarın özeti durur. Çerez anahtarı taşır, özetten geri üretilemez.
import { createHash, scrypt, timingSafeEqual } from 'node:crypto';
import { promisify } from 'node:util';

const TUZ = 'c3dfb5391294daaf6ff25f843e8005bf';
const DOGRULAMA = '5ef0cf2b90d70c5ee7b24218e2b3aa09f43a247255f2c193f40e85c8916da7c4';

const SURE_SN = 12 * 60 * 60;
const MALIYET = { N: 2 ** 17, r: 8, p: 1, maxmem: 256 * 1024 * 1024 };

export const ozet = (metin) => createHash('sha256').update(metin).digest();
export const anahtarUret = async (sifre, tuz = TUZ) =>
  (await promisify(scrypt)(sifre, tuz, 32, MALIYET)).toString('hex');

const anahtarDogru = (anahtar) => timingSafeEqual(ozet(anahtar), Buffer.from(DOGRULAMA, 'hex'));

const cerez = (deger, sure) =>
  `panel=${deger}; Path=/; HttpOnly; SameSite=Strict; Max-Age=${sure}` +
  (process.env.DEPO === 'yerel' ? '' : '; Secure');

// Şifre doğruysa oturum çerezini, yanlışsa null döndürür.
export async function oturumAc(sifre) {
  if (typeof sifre !== 'string' || !sifre || sifre.length > 200) return null;
  const anahtar = await anahtarUret(sifre.replace(/\s/g, '')); // kopyalarken kaçan boşluklar sorun olmasın
  return anahtarDogru(anahtar) ? cerez(anahtar, SURE_SN) : null;
}
export const oturumKapat = () => cerez('', 0);

export function girisli(request) {
  const [, anahtar] = (request.headers.get('cookie') || '').match(/(?:^|;\s*)panel=([0-9a-f]{64})(?:;|$)/) || [];
  return Boolean(anahtar) && anahtarDogru(anahtar);
}
