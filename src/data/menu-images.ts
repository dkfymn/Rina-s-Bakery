/**
 * Pemetaan aset foto produk lokal untuk katalog dan dialog detail Rina's Bakery.
 *
 * File ini dipisah dari `src/data/menu.ts` agar data menu tetap TypeScript murni
 * (aman diimpor test unit Bun maupun form pemesanan Issue #8).
 *
 * Catatan nama file yang berbeda dari label PRD (sudah diverifikasi visual):
 * - `kroket-goreng.png` menampilkan risol goreng berlapis panir -> `risol` (RB-02)
 * - `lumpia-goreng.png` menampilkan gulungan goreng krispi -> `sosis-solo` (RB-03)
 * - `bolu-pandan.png` menampilkan putu ayu pandan kelapa parut -> `putu-ayu` (RB-05)
 */

import type { ImageMetadata } from 'astro';

import pastelImg from '../assets/images/pastel-goreng.png';
import risolImg from '../assets/images/kroket-goreng.png';
import sosisSoloImg from '../assets/images/lumpia-goreng.png';
import donatImg from '../assets/images/donat-cokelat.png';
import putuAyuImg from '../assets/images/bolu-pandan.png';
import kueLapisImg from '../assets/images/kue-lapis-pink.png';
import kueLumpurImg from '../assets/images/pancake-mini-kuning.png';
import lemperImg from '../assets/images/kue-bungkus-daun-pisang.png';
import apemImg from '../assets/images/kue-putih-pandan.png';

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
