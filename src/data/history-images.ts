/**
 * Pemetaan aset foto lokal untuk lini masa sejarah.
 *
 * Dipisah dari `src/data/history.ts` agar data konten tetap TypeScript murni
 * dan bisa diimpor test unit Bun tanpa memuat aset gambar.
 */

import type { ImageMetadata } from 'astro';

import foto2011Toko from '../assets/images/history-2011-toko.webp';
import foto2011Donat from '../assets/images/history-2011-donat.webp';
import foto2011Produksi from '../assets/images/history-2011-produksi.webp';
import foto2019KuePutih from '../assets/images/history-2019-kue-putih.webp';
import foto2019KueHijau from '../assets/images/history-2019-kue-hijau.webp';
import foto2019Gorengan from '../assets/images/history-2019-gorengan.webp';
import foto2021Kemasan from '../assets/images/history-2021-kemasan.webp';
import foto2026Nampan from '../assets/images/history-2026-nampan.webp';
import foto2026Piring from '../assets/images/history-2026-piring.webp';

export type HistoryPhotoAsset = {
  image: ImageMetadata;
  alt: string;
};

export const HISTORY_PHOTOS: Record<string, HistoryPhotoAsset> = {
  'history-2011-toko.webp': {
    image: foto2011Toko,
    alt: 'Foto depan toko Bu Rina dengan etalase, bangku, dan papan nama',
  },
  'history-2011-donat.webp': {
    image: foto2011Donat,
    alt: 'Foto nampan berisi aneka donat dengan berbagai topping',
  },
  'history-2011-produksi.webp': {
    image: foto2011Produksi,
    alt: 'Foto tiga orang sedang menyiapkan jajanan di ruang produksi',
  },
  'history-2019-kue-putih.webp': {
    image: foto2019KuePutih,
    alt: 'Foto deretan kue putih bulat dengan hiasan daun hijau',
  },
  'history-2019-kue-hijau.webp': {
    image: foto2019KueHijau,
    alt: 'Foto kue hijau putih berbentuk bunga dalam wadah',
  },
  'history-2019-gorengan.webp': {
    image: foto2019Gorengan,
    alt: 'Foto gorengan gulung keemasan dengan cabai hijau',
  },
  'history-2021-kemasan.webp': {
    image: foto2021Kemasan,
    alt: 'Foto kudapan hijau putih dalam kemasan plastik bening',
  },
  'history-2026-nampan.webp': {
    image: foto2026Nampan,
    alt: 'Foto nampan besar berisi aneka kue dan jajanan',
  },
  'history-2026-piring.webp': {
    image: foto2026Piring,
    alt: 'Foto piring-piring berisi aneka kudapan kecil',
  },
};
