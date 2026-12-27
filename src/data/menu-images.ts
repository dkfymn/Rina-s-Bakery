/**
 * Pemetaan aset foto produk lokal untuk katalog dan dialog detail Rina's Bakery.
 *
 * File ini dipisah dari `src/data/menu.ts` agar data menu tetap TypeScript murni
 * (aman diimpor test unit Bun maupun form pemesanan Issue #8).
 *
 * Catatan nama file yang berbeda dari label PRD (sudah diverifikasi visual):
 * - `kroket-goreng.webp` menampilkan risol goreng berlapis panir -> `risol` (RB-02)
 * - `lumpia-goreng.webp` menampilkan gulungan goreng krispi -> `sosis-solo` (RB-03)
 * - `bolu-pandan.webp` menampilkan putu ayu pandan kelapa parut -> `putu-ayu` (RB-05)
 */

import type { ImageMetadata } from 'astro';

import pastelImg from '../assets/images/pastel-goreng.webp';
import risolImg from '../assets/images/kroket-goreng.webp';
import sosisSoloImg from '../assets/images/lumpia-goreng.webp';
import donatImg from '../assets/images/donat-cokelat.webp';
import putuAyuImg from '../assets/images/bolu-pandan.webp';
import kueLapisImg from '../assets/images/kue-lapis-pink.webp';
import kueLumpurImg from '../assets/images/pancake-mini-kuning.webp';
import lemperImg from '../assets/images/kue-bungkus-daun-pisang.webp';
import apemImg from '../assets/images/kue-putih-pandan.webp';

export type MenuPhotoAsset = {
  image: ImageMetadata;
  alt: string;
};

export const MENU_PHOTOS: Record<string, MenuPhotoAsset> = {
  pastel: {
    image: pastelImg,
    alt: "Foto Pastel goreng keemasan Rina's Bakery dengan cabai rawit dan saus",
  },
  risol: {
    image: risolImg,
    alt: "Foto Risol goreng berlapis tepung panir keemasan Rina's Bakery",
  },
  'sosis-solo': {
    image: sosisSoloImg,
    alt: "Foto Sosis Solo goreng keemasan Rina's Bakery",
  },
  donat: {
    image: donatImg,
    alt: "Foto Donat kampung aneka topping cokelat dan meses Rina's Bakery",
  },
  'putu-ayu': {
    image: putuAyuImg,
    alt: "Foto Putu Ayu kukus pandan bertabur kelapa parut Rina's Bakery",
  },
  'kue-lapis': {
    image: kueLapisImg,
    alt: "Foto potongan Kue Lapis kukus merah muda berlapis Rina's Bakery",
  },
  'kue-lumpur': {
    image: kueLumpurImg,
    alt: "Foto Kue Lumpur kuning keemasan bertopping kismis Rina's Bakery",
  },
  lemper: {
    image: lemperImg,
    alt: "Foto Lemper ayam berbalut daun pisang Rina's Bakery",
  },
  apem: {
    image: apemImg,
    alt: "Foto Apem putih empuk dengan aksen daun pandan Rina's Bakery",
  },
};
