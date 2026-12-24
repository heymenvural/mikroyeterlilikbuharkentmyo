const $ = (id) => document.getElementById(id);
let teslimler = [];

const el = (ad, ozellik = {}, ...cocuk) => {
  const e = Object.assign(document.createElement(ad), ozellik);
  e.append(...cocuk);
  return e;
};
const kucuk = (m) => m.toLocaleLowerCase('tr');

async function istek(yol, ayar) {
  let yanit;
  try { yanit = await fetch(yol, ayar); } catch { throw new Error('Bağlantı kurulamadı. İnternetinizi kontrol edin.'); }
  const veri = await yanit.json().catch(() => ({}));
  if (!yanit.ok) throw Object.assign(new Error(veri.hata || 'İşlem tamamlanamadı.'), { kod: yanit.status });
  return veri;
}
function goster(girisli) {
  $('kapi').hidden = girisli;
  $('panel').hidden = !girisli;
  if (!girisli) $('sifre').focus();
}
function hataGoster(e) {
  if (e.kod === 401) return goster(false);
  goster(true);
  $('hata').textContent = e.message;
}

async function yukle() {
  $('liste').classList.add('gelis'); // aramada her harfte yeniden oynamasın
  $('hata').textContent = '';
  $('yenile').disabled = true;
  try {
    ({ teslimler } = await istek('/api/teslimler'));
    goster(true);
    ciz();
  } catch (e) { hataGoster(e); } finally { $('yenile').disabled = false; }
}

function satir(t) {
  const adres = `/api/teslim?id=${encodeURIComponent(t.id)}`;
  const kisiler = el('table', {}, el('tbody', {}, ...t.kisiler.map((k) =>
    el('tr', {}, ...[k.adSoyad, k.no, k.bolum, k.sinif].map((m) => el('td', { textContent: m }))))));
  const kim = t.tur === 'grup' ? t.grupAdi : t.kisiler[0].adSoyad;
  const tarih = new Date(t.tarih).toLocaleString('tr', { dateStyle: 'medium', timeStyle: 'short' });
  const silDugme = el('button', { type: 'button', className: 'sil', textContent: 'Sil' });
  silDugme.setAttribute('aria-label', `${kim} teslimini sil`);
  silDugme.onclick = async () => {
    if (!confirm(`${kim}, “${t.baslik}” kalıcı olarak silinsin mi?`)) return;
    silDugme.disabled = true;
    try {
      await istek(adres, { method: 'DELETE' });
      teslimler = teslimler.filter((x) => x !== t);
      ciz();
    } catch (e) { silDugme.disabled = false; hataGoster(e); }
  };
  return el('li', {},
    el('div', {},
      el('h2', { textContent: t.baslik }),
      el('p', { className: 'kunye', textContent: `${t.tur === 'grup' ? `Grup: ${kim}` : 'Bireysel'}, ${tarih}, ${Math.max(1, Math.round(t.boyut / 1024)).toLocaleString('tr')} KB` }),
      kisiler),
    el('div', { className: 'islem' },
      el('a', { className: 'dugme ana', href: adres, target: '_blank', rel: 'noopener', textContent: 'Aç' }),
      el('a', { className: 'dugme', href: `${adres}&indir=1`, textContent: 'İndir' }),
      silDugme));
}

function ciz() {
  const aranan = kucuk($('ara').value.trim());
  const uygun = teslimler.filter((t) => kucuk([t.baslik, t.grupAdi, ...t.kisiler.flatMap((k) => [k.adSoyad, k.no, k.bolum, k.sinif])].join(' ')).includes(aranan));
  $('sayi').textContent = `${teslimler.length} teslim`;
  $('liste').replaceChildren(...(uygun.length ? uygun.map((t, i) => { const li = satir(t); li.style.setProperty('--sira', Math.min(i, 12)); return li; }) : [el('p', {
    className: 'bos', textContent: teslimler.length ? 'Aramanıza uyan teslim yok.' : 'Henüz teslim yok. Teslim sayfasının bağlantısını öğrencilerinizle paylaşın.',
  })]));
}

$('kapi').onsubmit = async (e) => {
  e.preventDefault();
  $('giris-hata').textContent = '';
  const dugme = $('kapi').querySelector('button');
  dugme.disabled = true;
  try {
    await istek('/api/giris', { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify({ sifre: $('sifre').value }) });
    $('sifre').value = '';
    await yukle();
  } catch (err) { $('giris-hata').textContent = err.message; } finally { dugme.disabled = false; }
};
$('goster').onchange = (e) => { $('sifre').type = e.target.checked ? 'text' : 'password'; };
$('cikis').onclick = async () => {
  try { await istek('/api/giris', { method: 'DELETE' }); teslimler = []; $('liste').replaceChildren(); goster(false); } catch (e) { hataGoster(e); }
};
$('ara').oninput = () => { $('liste').classList.remove('gelis'); ciz(); };
$('yenile').onclick = yukle;
yukle();
