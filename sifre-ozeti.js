// Panel şifresini değiştirmek için: node sifre-ozeti.js "yeni şifre"
// Çıkan iki satırı lib/oturum.js içindekilerle değiştirin. Şifrenin kendisini repoya yazmayın.
import { randomBytes } from 'node:crypto';
import { anahtarUret, ozet } from './lib/oturum.js';

const sifre = (process.argv[2] || '').replace(/\s/g, ''); // girişte de boşluklar yok sayılır
if (sifre.length < 8) {
  console.error('En az 8 karakterlik bir şifre verin.');
  process.exit(1);
}
const tuz = randomBytes(16).toString('hex');
console.log(`const TUZ = '${tuz}';`);
console.log(`const DOGRULAMA = '${ozet(await anahtarUret(sifre, tuz)).toString('hex')}';`);
