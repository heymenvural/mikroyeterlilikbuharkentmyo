const EN_BUYUK = 3 * 1024 * 1024;
const EN_COK_UYE = 10;
const $ = (id) => document.getElementById(id);
const form = $('form');
let dosya = null;
let sayac = 0;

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
    <div><label for="ad${n}">Ad soyad</label><input type="text" id="ad${n}" name="adSoyad" maxlength="80"></div>
    <div><label for="no${n}">Öğrenci no <small>(varsa)</small></label><input type="text" id="no${n}" name="no" maxlength="20" inputmode="numeric" autocomplete="off"></div>
    <button type="button" class="cikar">Çıkar</button>`;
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
    satir.querySelectorAll('input').forEach((g) => { g.disabled = gizli; });
    satir.querySelector('label').textContent = grup ? `${i + 1}. üyenin adı soyadı` : 'Ad soyad';
    satir.querySelector('input').autocomplete = grup ? 'off' : 'name';
    satir.querySelector('.cikar').hidden = !grup || satirlar.length <= 2;
  });
  $('grup-alani').hidden = !grup;
  $('grupAdi').disabled = !grup;
  $('ekle').hidden = !grup || satirlar.length >= EN_COK_UYE;
}
form.querySelectorAll('[name=tur]').forEach((r) => r.addEventListener('change', () => {
  kisileriDuzenle();
  if (grupMu()) [$('grup-alani'), ...[...$('kisiler').children].slice(1)].forEach((oge) => acilma(oge));
}));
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
  $('hata').textContent = '';
  if (!/\.html?$/i.test(yeni.name)) { $('hata').textContent = 'Yalnızca .html dosyası yükleyebilirsin. PowerPoint veya PDF kabul edilmiyor.'; return; }
  if (yeni.size > EN_BUYUK) { $('hata').textContent = `Dosyan ${boyutYaz(yeni.size)}. Sınır 3 MB; içindeki resimleri küçültüp yeniden dene.`; return; }
  if (!yeni.size) { $('hata').textContent = 'Bu dosya boş. Başka bir dosya seç.'; return; }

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
    if (olay === 'drop') dosyaSec(e.dataTransfer.files[0]);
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

function eksikAlan() {
  for (const g of form.querySelectorAll('input[type=text]:not(:disabled)')) {
    const deger = g.value.trim();
    if (g.name === 'adSoyad' && !/\S\s+\S/.test(deger)) return [g, 'Adı ve soyadı birlikte yaz.'];
    if (g.name === 'grupAdi' && !deger) return [g, 'Grup adını yaz.'];
    if (g.name === 'baslik' && !deger) return [g, 'Sunum başlığını yaz.'];
  }
  if (!dosya) return [$('dosya'), 'HTML dosyanı seç.'];
  return null;
}

form.onsubmit = async (e) => {
  e.preventDefault();
  $('hata').textContent = '';
  form.querySelectorAll('[aria-invalid]').forEach((g) => g.removeAttribute('aria-invalid'));
  const eksik = eksikAlan();
  if (eksik) {
    eksik[0].setAttribute('aria-invalid', 'true');
    eksik[0].focus();
    $('hata').textContent = eksik[1];
    const sars = eksik[0] === $('dosya') ? $('slayt') : eksik[0];
    oynat(sars, [0, -6, 5, -3, 0].map((x) => ({ transform: `translateX(${x}px)` })), { duration: 320 });
    return;
  }
  const veri = new FormData(form);
  veri.set('dosya', dosya, dosya.name);
  $('gonder').disabled = true;
  $('gonder-yazi').textContent = 'Gönderiliyor…';
  try {
    const sonuc = await yolla(veri);
    await oynat($('slayt'), [
      { transform: 'none', opacity: 1 },
      { transform: 'translateY(14px) scale(.97)', opacity: 1, offset: 0.3 },
      { transform: 'translateY(-70vh) scale(.6) rotate(-4deg)', opacity: 0 },
    ], { duration: 650, easing: 'cubic-bezier(.5, 0, .3, 1)' });
    const kim = grupMu() ? `Grup: ${veri.get('grupAdi').trim()}` : veri.get('adSoyad').trim();
    $('ozet').textContent = `${kim}, “${veri.get('baslik').trim()}”, ${new Date(sonuc.tarih).toLocaleString('tr', { dateStyle: 'long', timeStyle: 'short' })}`;
    $('numara').textContent = sonuc.id;
    $('form-bolumu').hidden = true;
    $('tamam').hidden = false;
    $('tamam').focus();
    scrollTo(0, 0);
  } catch (err) {
    $('hata').textContent = err.message;
  } finally {
    $('gonder').disabled = false;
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
  $('form-bolumu').hidden = false;
  scrollTo(0, 0);
};
kisileriDuzenle();
