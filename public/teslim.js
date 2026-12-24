import { sahneKur } from './sahne.js';

const SON_TESLIM = new Date('2026-12-31T10:00:00+03:00');
const EN_BUYUK = 3 * 1024 * 1024;
const EN_COK_UYE = 10;
const $ = (id) => document.getElementById(id);
const form = $('form');
let dosya = null;
let sayac = 0;
let adim = 0;
const sahne = sahneKur($('sahne'));
const adimlar = [...form.querySelectorAll('.adim')];
const hataYaz = (metin) => { const p = adimlar[adim].querySelector('.hata'); if (p) p.textContent = metin; };

const grupMu = () => form.elements.tur.value === 'grup';
const boyutYaz = (b) =>
  b < 1024 * 1024 ? `${Math.max(1, Math.round(b / 1024))} KB` : `${(b / 1024 / 1024).toLocaleString('tr', { maximumFractionDigits: 2 })} MB`;

/* Hareket: sistemde "hareketi azalt" açıksa hiçbiri oynamaz. */
const hareketli = matchMedia('(prefers-reduced-motion: no-preference)');
const YUMUSAK = 'cubic-bezier(.2, .8, .2, 1)';
async function oynat(oge, kareler, ayar) {
  if (!hareketli.matches) return;
  await oge.animate(kareler, { easing: YUMUSAK, ...ayar }).finished.catch(() => {});
}
function acilma(oge, ters = false) {
  const bosluk = parseFloat(getComputedStyle(oge.parentElement).rowGap) || 0;
  const kareler = [
    { height: '0px', marginBottom: `-${bosluk}px`, opacity: 0, overflow: 'hidden' },
    { height: `${oge.offsetHeight}px`, marginBottom: '0px', opacity: 1, overflow: 'hidden' },
  ];
  return oynat(oge, ters ? kareler.reverse() : kareler, { duration: ters ? 200 : 320 });
}

/* Kişiler */
function kisiEkle() {
  const n = ++sayac;
  const satir = document.createElement('div');
  satir.className = 'kisi';
  satir.innerHTML = `
    <div class="kisi-ust"><span></span><button type="button" class="cikar">Çıkar</button></div>
    <div><label for="no${n}">Öğrenci no</label><input type="text" id="no${n}" name="no" maxlength="20" inputmode="numeric" autocomplete="off"></div>
    <div><label for="ad${n}">İsim soyisim</label><input type="text" id="ad${n}" name="adSoyad" maxlength="80"></div>
    <div><label for="bolum${n}">Bölüm</label><input type="text" id="bolum${n}" name="bolum" maxlength="80"></div>
    <div><label for="sinif${n}">Sınıf</label><select id="sinif${n}" name="sinif"><option value="">Seç</option><option>1. sınıf</option><option>2. sınıf</option><option>Diğer</option></select></div>`;
  satir.querySelector('.cikar').onclick = async () => {
    satir.inert = true;
    await acilma(satir, true);
    satir.remove();
    kisileriDuzenle();
  };
  $('kisiler').append(satir);
  return satir;
}

function kisileriDuzenle() {
  const grup = grupMu();
  while ($('kisiler').children.length < (grup ? 2 : 1)) kisiEkle();
  const satirlar = [...$('kisiler').children];
  satirlar.forEach((satir, i) => {
    const gizli = !grup && i > 0; // bireysele dönünce yazılanlar kaybolmasın
    satir.hidden = gizli;
    satir.querySelectorAll('input, select').forEach((g) => { g.disabled = gizli; });
    satir.querySelector('.kisi-ust').hidden = !grup;
    satir.querySelector('.kisi-ust span').textContent = `${i + 1}. üye`;
    satir.querySelector('[name=adSoyad]').autocomplete = grup ? 'off' : 'name';
    satir.querySelector('.cikar').hidden = satirlar.length <= 2;
  });
  $('kisiler').classList.toggle('grupta', grup);
  $('bilgi-baslik').textContent = grup ? 'Grubunu tanıyalım' : 'Seni tanıyalım';
  $('grup-alani').hidden = !grup;
  $('grupAdi').disabled = !grup;
  $('ekle').hidden = !grup || satirlar.length >= EN_COK_UYE;
}
form.querySelectorAll('[name=tur]').forEach((r) => r.addEventListener('change', () => { kisileriDuzenle(); sahne.puf(0.5); }));
$('ekle').onclick = () => { const satir = kisiEkle(); kisileriDuzenle(); acilma(satir); satir.querySelector('input').focus(); };

/* Dosya */
// Sunumun yanında duran ama yüklenmeyen dosyaları (resim.jpg, stil.css) bulur.
function eksikDosyalar(html) {
  const belge = new DOMParser().parseFromString(html, 'text/html');
  const yollar = [...belge.querySelectorAll('img[src],script[src],video[src],audio[src],source[src],iframe[src],link[rel~=stylesheet][href]')]
    .map((e) => e.getAttribute('src') || e.getAttribute('href'));
  for (const [, yol] of html.matchAll(/url\(\s*["']?([^"')]+)/g)) yollar.push(yol);
  return [...new Set(yollar.map((y) => (y || '').trim()))]
    .filter((y) => /\.\w{2,5}([?#].*)?$/.test(y) && !/^(https?:|data:|blob:|\/\/|#)/i.test(y));
}

function dosyaTemizle() {
  dosya = null;
  $('dosya').value = '';
  $('slayt').querySelector('iframe')?.remove();
  $('slayt').classList.remove('dolu');
  $('birak').hidden = false;
  $('dosya-satir').hidden = true;
  $('uyari').hidden = true;
}

async function dosyaSec(yeni) {
  if (!yeni) return;
  dosyaTemizle();
  hataYaz('');
  if (!/\.html?$/i.test(yeni.name)) { hataYaz('Yalnızca .html dosyası yükleyebilirsin. PowerPoint veya PDF kabul edilmiyor.'); return; }
  if (yeni.size > EN_BUYUK) { hataYaz(`Dosyan ${boyutYaz(yeni.size)}. Sınır 3 MB; içindeki resimleri küçültüp yeniden dene.`); return; }
  if (!yeni.size) { hataYaz('Bu dosya boş. Başka bir dosya seç.'); return; }

  const html = await yeni.text();
  dosya = yeni;
  const cerceve = document.createElement('iframe');
  cerceve.setAttribute('sandbox', 'allow-scripts');
  cerceve.title = 'Sunum önizlemesi';
  cerceve.srcdoc = html;
  $('slayt').append(cerceve);
  $('slayt').classList.add('dolu');
  $('birak').hidden = true;
  olcekle();
  oynat($('slayt'), [{ transform: 'perspective(900px) rotateX(-28deg) scale(.92)' }, { transform: 'perspective(900px) rotateX(0) scale(1)' }], { duration: 600 });
  $('dosya-adi').textContent = `${yeni.name}, ${boyutYaz(yeni.size)}`;
  $('dosya-satir').hidden = false;

  const eksik = eksikDosyalar(html);
  if (eksik.length) {
    $('uyari').textContent = `Sunumun şu ayrı dosyaları kullanıyor: ${eksik.slice(0, 5).join(', ')}${eksik.length > 5 ? ` ve ${eksik.length - 5} dosya daha` : ''}. Bunlar yüklenmez, hocanda görünmez. Önce HTML dosyasının içine gömmelisin.`;
    $('uyari').hidden = false;
  }
}
function olcekle() {
  const cerceve = $('slayt').querySelector('iframe');
  if (cerceve) cerceve.style.transform = `scale(${$('slayt').clientWidth / 1280})`;
}
new ResizeObserver(olcekle).observe($('slayt'));
$('dosya').onchange = (e) => dosyaSec(e.target.files[0]);
$('degistir').onclick = () => $('dosya').click();
for (const olay of ['dragover', 'drop', 'dragleave']) {
  document.addEventListener(olay, (e) => {
    e.preventDefault(); // dosya sayfanın yerine açılmasın
    form.parentElement.classList.toggle('suruklenen', olay === 'dragover');
    if (olay === 'drop' && adim === 2 && !form.hidden) dosyaSec(e.dataTransfer.files[0]);
  });
}

/* Gönderim */
// fetch yükleme ilerlemesini bildirmediği için XMLHttpRequest kullanılıyor.
function yolla(veri) {
  return new Promise((coz, reddet) => {
    const x = new XMLHttpRequest();
    x.open('POST', '/api/teslim');
    x.upload.onprogress = (e) => { if (e.lengthComputable) $('gonder').style.setProperty('--oran', e.loaded / e.total); };
    x.onerror = () => reddet(new Error('Bağlantı kurulamadı ya da dosya değişti. İnternetini kontrol et, dosyayı yeniden seçip dene.'));
    x.onload = () => {
      let sonuc = {};
      try { sonuc = JSON.parse(x.responseText); } catch { /* sunucu JSON dönmedi */ }
      if (x.status === 201) coz(sonuc);
      else reddet(new Error(sonuc.hata || 'Sunum gönderilemedi. Biraz sonra yeniden dene.'));
    };
    x.send(veri);
  });
}

const KURALLAR = {
  no: [/^\d{4,20}$/, 'Öğrenci numarasını yalnızca rakamla yaz.'],
  adSoyad: [/\S\s+\S/, 'İsim ve soyismi birlikte yaz.'],
  bolum: [/\S/, 'Bölümü yaz.'],
  sinif: [/\S/, 'Sınıfı seç.'],
  grupAdi: [/\S/, 'Grup adını yaz.'],
  baslik: [/\S/, 'Sunum başlığını yaz.'],
};
function adimGecerli() {
  hataYaz('');
  form.querySelectorAll('[aria-invalid]').forEach((g) => g.removeAttribute('aria-invalid'));
  let [alan, mesaj] = [null, ''];
  for (const g of adimlar[adim].querySelectorAll('input[type=text]:not(:disabled), select:not(:disabled)')) {
    const [kural, metin] = KURALLAR[g.name];
    if (!kural.test(g.value.trim())) { [alan, mesaj] = [g, metin]; break; }
  }
  if (!alan && adim === 2 && !dosya) [alan, mesaj] = [$('dosya'), 'HTML dosyanı seç.'];
  if (!alan) return true;
  alan.setAttribute('aria-invalid', 'true');
  alan.focus();
  hataYaz(mesaj);
  oynat(alan === $('dosya') ? $('slayt') : alan, [0, -8, 6, -4, 0].map((x) => ({ transform: `translateX(${x}px)` })), { duration: 340 });
  return false;
}

form.addEventListener('input', (e) => {
  if (!e.target.hasAttribute('aria-invalid')) return;
  e.target.removeAttribute('aria-invalid');
  hataYaz('');
});

/* Adımlar */
function ilerlemeCiz() {
  [...$('ilerleme').children].forEach((li, i) => {
    li.classList.toggle('dolu', i <= adim);
    if (i === adim) li.setAttribute('aria-current', 'step'); else li.removeAttribute('aria-current');
  });
}
// Kartın içini değiştirirken yüksekliği eski boydan yeniye akıtır.
function kartDegistir(degisim) {
  const once = $('kart').offsetHeight;
  degisim();
  const sonra = $('kart').offsetHeight;
  if (once !== sonra) oynat($('kart'), [{ height: `${once}px`, overflow: 'clip' }, { height: `${sonra}px`, overflow: 'clip' }], { duration: 480 });
}
function adimaGit(yeni) {
  const yon = Math.sign(yeni - adim) || 1;
  kartDegistir(() => {
    adimlar[adim].hidden = true;
    adim = yeni;
    adimlar[adim].hidden = false;
    ilerlemeCiz();
  });
  [...adimlar[adim].children].filter((o) => !o.hidden).forEach((o, i) =>
    oynat(o, [{ opacity: 0, transform: `translateX(${60 * yon}px)` }, { opacity: 1, transform: 'none' }], { duration: 520, delay: i * 55, fill: 'backwards' }));
  sahne.puf(0.6);
  olcekle();
  adimlar[adim].querySelector('h2').focus({ preventScroll: true });
  if ($('kart').getBoundingClientRect().top < 0) $('kart').scrollIntoView({ behavior: hareketli.matches ? 'smooth' : 'auto' });
}
form.querySelectorAll('.ileri').forEach((b) => { b.onclick = () => adimGecerli() && adimaGit(adim + 1); });
form.querySelectorAll('.geri').forEach((b) => { b.onclick = () => adimaGit(adim - 1); });

form.onsubmit = async (e) => {
  e.preventDefault();
  if ($('gonder').disabled || !adimGecerli()) return;
  if (adim < 2) return adimaGit(adim + 1); // Enter ile ilerleme
  const veri = new FormData(form);
  veri.set('dosya', dosya, dosya.name);
  $('gonder').disabled = true;
  adimlar[2].querySelector('.geri').disabled = true;
  sahne.guc(0.7);
  $('gonder-yazi').textContent = 'Gönderiliyor…';
  try {
    const sonuc = await yolla(veri);
    sahne.puf(2.2);
    await oynat($('slayt'), [
      { transform: 'none', opacity: 1 },
      { transform: 'translateY(14px) scale(.97)', opacity: 1, offset: 0.3 },
      { transform: 'translateY(-70vh) scale(.6) rotate(-4deg)', opacity: 0 },
    ], { duration: 650, easing: 'cubic-bezier(.5, 0, .3, 1)' });
    $('kim-etiket').textContent = grupMu() ? 'Grup' : 'Teslim eden';
    $('kim').textContent = veri.get(grupMu() ? 'grupAdi' : 'adSoyad').trim();
    $('ne').textContent = veri.get('baslik').trim();
    $('zaman').textContent = new Date(sonuc.tarih).toLocaleString('tr', { dateStyle: 'long', timeStyle: 'short' });
    $('numara').textContent = sonuc.id;
    kartDegistir(() => { form.hidden = true; $('tamam').hidden = false; });
    $('tamam').focus();
  } catch (err) {
    hataYaz(err.message);
  } finally {
    $('gonder').disabled = false;
    adimlar[2].querySelector('.geri').disabled = false;
    sahne.guc(0);
    $('gonder-yazi').textContent = 'Sunumu gönder';
    $('gonder').style.removeProperty('--oran');
  }
};

$('yeni').onclick = () => {
  form.reset();
  $('kisiler').replaceChildren();
  dosyaTemizle();
  kisileriDuzenle();
  $('tamam').hidden = true;
  form.hidden = false;
  adimaGit(0);
};
kisileriDuzenle();
ilerlemeCiz();

/* Slayt fareye doğru eğilir */
$('slayt').parentElement.addEventListener('pointermove', (e) => {
  if (e.pointerType !== 'mouse' || !hareketli.matches) return;
  const k = e.currentTarget.getBoundingClientRect();
  $('slayt').style.setProperty('--ry', `${((e.clientX - k.left) / k.width - 0.5) * 14}deg`);
  $('slayt').style.setProperty('--rx', `${(0.5 - (e.clientY - k.top) / k.height) * 12}deg`);
});
$('slayt').parentElement.addEventListener('pointerleave', () => { $('slayt').style.removeProperty('--rx'); $('slayt').style.removeProperty('--ry'); });

/* Geri sayım */
function rakamYaz(kutu, metin) {
  while (kutu.children.length > metin.length) kutu.firstChild.remove();
  while (kutu.children.length < metin.length) kutu.append(Object.assign(document.createElement('span'), { className: 'rakam' }));
  [...metin].forEach((r, i) => {
    const hane = kutu.children[i];
    const eski = hane.lastChild;
    if (eski?.textContent === r) return;
    const yeni = Object.assign(document.createElement('b'), { textContent: r });
    hane.replaceChildren(...(eski ? [eski] : []), yeni);
    if (!eski) return;
    if (!hareketli.matches || document.hidden) return eski.remove();
    oynat(yeni, [{ transform: 'translateY(100%)' }, { transform: 'none' }], { duration: 520 });
    oynat(eski, [{ transform: 'none' }, { transform: 'translateY(-100%)' }], { duration: 520, fill: 'forwards' }).then(() => eski.remove());
  });
}
function sayacCiz() {
  const kalan = Math.ceil((SON_TESLIM - Date.now()) / 1000);
  const tarih = SON_TESLIM.toLocaleString('tr', { timeZone: 'Europe/Istanbul', day: 'numeric', month: 'long', weekday: 'long' });
  if (kalan <= 0) {
    $('sayac').classList.add('gecti');
    $('sure-doldu').hidden = false;
    $('son').textContent = `Son teslim ${tarih}, saat 10.00 idi. Sunumunu yine de gönderebilirsin.`;
    return;
  }
  const degerler = { gun: String(Math.floor(kalan / 86400)) };
  degerler.saat = String(Math.floor(kalan / 3600) % 24).padStart(2, '0');
  degerler.dakika = String(Math.floor(kalan / 60) % 60).padStart(2, '0');
  degerler.saniye = String(kalan % 60).padStart(2, '0');
  for (const kutu of $('sayac').querySelectorAll('[data-birim]')) rakamYaz(kutu, degerler[kutu.dataset.birim]);
  if (!$('son').firstChild) $('son').append('Son teslim ', Object.assign(document.createElement('strong'), { textContent: `${tarih}, saat 10.00` }));
  setTimeout(sayacCiz, 1000 - (Date.now() % 1000) + 5);
}
sayacCiz();
