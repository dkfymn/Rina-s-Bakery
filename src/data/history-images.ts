/**
 * Pemetaan aset foto lokal untuk lini masa sejarah.
 *
 * Dipisah dari `src/data/history.ts` agar data konten tetap TypeScript murni
 * dan bisa diimpor test unit Bun tanpa memuat aset gambar.
 */

import type { ImageMetadata } from 'astro';

import donatImg from '../assets/images/donat-cokelat.webp';
import kueLapisImg from '../assets/images/kue-lapis-pink.webp';
import kueLumpurImg from '../assets/images/pancake-mini-kuning.webp';
import pastelImg from '../assets/images/pastel-goreng.webp';

export type HistoryPhotoAsset = {
  image: ImageMetadata;
  alt: string;
};

export const HISTORY_PHOTOS: Record<string, HistoryPhotoAsset> = {
  'donat-cokelat.webp': {
    image: donatImg,
    alt: "Foto Donat kampung aneka topping cokelat dan meses Rina's Bakery",
  },
  'kue-lapis-pink.webp': {
    image: kueLapisImg,
    alt: "Foto potongan Kue Lapis kukus merah muda berlapis Rina's Bakery",
  },
  'pancake-mini-kuning.webp': {
    image: kueLumpurImg,
    alt: "Foto Kue Lumpur kuning keemasan bertopping kismis Rina's Bakery",
  },
  'pastel-goreng.webp': {
    image: pastelImg,
    alt: "Foto Pastel goreng keemasan Rina's Bakery dengan cabai rawit dan saus",
  },
};
