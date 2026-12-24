// Dosya deposu. Canlıda özel (private) Vercel Blob, yerelde .yerel-depo klasörü kullanılır.
import { put, get, list, del } from '@vercel/blob';
import { mkdir, writeFile, readFile, readdir, rm } from 'node:fs/promises';
import path from 'node:path';

const YEREL = process.env.DEPO === 'yerel' ? path.resolve('.yerel-depo') : null;

export const depoHazir = () =>
  Boolean(YEREL || process.env.BLOB_READ_WRITE_TOKEN || process.env.BLOB_STORE_ID);

export async function yaz(yol, icerik, contentType) {
  if (YEREL) {
    const hedef = path.join(YEREL, yol);
    await mkdir(path.dirname(hedef), { recursive: true });
    return writeFile(hedef, icerik);
  }
  await put(yol, icerik, { access: 'private', addRandomSuffix: false, contentType });
}

// Metin döndürür; dosya yoksa null.
export async function oku(yol) {
  if (YEREL) {
    return readFile(path.join(YEREL, yol), 'utf8').catch((e) => {
      if (e.code === 'ENOENT') return null;
      throw e;
    });
  }
  const sonuc = await get(yol, { access: 'private' });
  return sonuc?.stream ? new Response(sonuc.stream).text() : null;
}

export async function listele(klasor) {
  if (YEREL) {
    const adlar = await readdir(path.join(YEREL, klasor)).catch(() => []);
    return adlar.map((ad) => `${klasor}/${ad}`);
  }
  const yollar = [];
  let cursor;
  do {
    const sayfa = await list({ prefix: `${klasor}/`, limit: 1000, cursor });
    yollar.push(...sayfa.blobs.map((b) => b.pathname));
    cursor = sayfa.hasMore ? sayfa.cursor : undefined;
  } while (cursor);
  return yollar;
}

export async function sil(...yollar) {
  if (YEREL) return Promise.all(yollar.map((y) => rm(path.join(YEREL, y), { force: true })));
  await del(yollar);
}
