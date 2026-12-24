# Mikro Yeterlilik Sunum Teslimi

Öğrencilerin HTML sunumlarını bireysel ya da grup olarak teslim ettiği site.

- `/` teslim formu: öğrenci no, ad soyad, bölüm, sınıf, grup adı ve üyeler, sunum başlığı, tek `.html` dosyası (en fazla 3 MB)
- `/panel` hoca paneli: şifreyle girilir; sunumlar açılır, indirilir, aranır, silinir

Öğrenci bilgileri ve sunumlar bu repoda değil, özel (private) Vercel Blob deposunda tutulur.

## Yayına alma (Vercel)

GitHub Pages yeterli değildir, çünkü dosya yüklemek için sunucu gerekir.

1. Vercel’de **Add New > Project** ile bu repoyu içe aktarın.
2. Projede **Storage > Create > Blob** ile **Private** bir depo oluşturup projeye bağlayın.
3. **Deployments** bölümünden yeniden yayınlayın (Redeploy).

## Bilgisayarda deneme

Node.js 22 ile `npm install`, sonra `npm run dev`. Adres `http://localhost:3000`, panel şifresi canlıdakiyle aynıdır.
Yerel teslimler `.yerel-depo` klasörüne yazılır ve repoya eklenmez.

## Ayarlar

- **Geri sayım:** `public/teslim.js` içindeki `SON_TESLIM`. Süre dolunca teslim kapanmaz, yalnızca yazı değişir.
- **Panel şifresi:** `node sifre-ozeti.js "yeni şifre"` çıktısını `lib/oturum.js` içine yapıştırın. Repo herkese açık olduğundan şifrenin kendisi hiçbir dosyada yazmaz.
