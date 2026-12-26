/**
 * Pemetaan model 3D lokal (GLB) untuk dialog detail produk Rina's Bakery.
 *
 * File ini dipisah dari `src/data/menu.ts` agar data menu tetap TypeScript murni
 * (aman diimpor unit test Bun dan form pemesanan Issue #8).
 *
 * Catatan verifikasi aset:
 * - `lumpiaV2-v4.glb` sudah dikonfirmasi user sebagai model `sosis-solo`.
 * - Model V2 di bawah memakai kompresi `KHR_draco_mesh_compression` + `EXT_texture_webp`,
 *   kecuali `pastel-whole.glb` (`EXT_texture_webp` saja).
 * - Seluruh model dimuat secara lazy satu per satu hanya saat dialog dibuka.
 */

import pastelModel from '../assets/models/pastel-whole.glb?url';
import risolModel from '../assets/models/RisolesV2-v5.glb?url';
import sosisSoloModel from '../assets/models/lumpiaV2-v4.glb?url';
import donatModel from '../assets/models/donat_cokelatV2-v1.glb?url';
import putuAyuModel from '../assets/models/kue_putuV2-v2.glb?url';
import kueLapisModel from '../assets/models/kue_lapisV2-v3.glb?url';
import kueLumpurModel from '../assets/models/kue_lumpurV2-v2.glb?url';
import lemperModel from '../assets/models/lemperV2-v1.glb?url';
import apemModel from '../assets/models/kue_apemV2-v3.glb?url';

export const MENU_MODELS: Record<string, string | null> = {
  pastel: pastelModel,
  risol: risolModel,
  'sosis-solo': sosisSoloModel,
  donat: donatModel,
  'putu-ayu': putuAyuModel,
  'kue-lapis': kueLapisModel,
  'kue-lumpur': kueLumpurModel,
  lemper: lemperModel,
  apem: apemModel,
};
