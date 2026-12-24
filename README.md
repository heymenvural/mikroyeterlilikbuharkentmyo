# Mikro Yeterlilik Sunum Teslimi

Öğrencilerin HTML sunumlarını bireysel ya da grup olarak teslim ettiği site.

- `/` teslim formu: ad soyad, öğrenci no (isteğe bağlı), grup adı ve üyeler, sunum başlığı, tek `.html` dosyası (en fazla 3 MB)
- `/panel` hoca paneli: şifreyle girilir; sunumlar açılır, indirilir, aranır, silinir

Öğrenci bilgileri ve sunumlar bu repoda değil, özel (private) Vercel Blob deposunda tutulur.

## Yayına alma (Vercel)

GitHub Pages yeterli değildir, çünkü dosya yüklemek için sunucu gerekir.

1. Vercel’de **Add New > Project** ile bu repoyu içe aktarın.
2. Projede **Storage > Create > Blob** ile **Private** bir depo oluşturup projeye bağlayın.
3. **Settings > Environment Variables** altında `PANEL_SIFRESI` ekleyin (en az 8 karakter, tahmin edilmesi zor). Şifreyi repoya yazmayın.
4. **Deployments** bölümünden yeniden yayınlayın (Redeploy).

## Bilgisayarda deneme

Node.js 22 ile `npm install`, sonra `npm run dev`. Adres `http://localhost:3000`, deneme şifresi `deneme1234`.
Yerel teslimler `.yerel-depo` klasörüne yazılır ve repoya eklenmez.
