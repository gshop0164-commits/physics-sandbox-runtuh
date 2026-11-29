// Runtuh Raya — konfigurasi dunia, material, alat, dan misi.
// Semua angka dunia dalam piksel; gravitasi dalam piksel per langkah^2.

export const VIEW_W = 1280;
export const VIEW_H = 800;
export const FLOOR_Y = 736;
export const WALL_L = 8;
export const WALL_R = VIEW_W - 8;
export const STEP = 1 / 60;
export const SUBSTEPS = 2;
export const ITERATIONS = 7;
export const AIR_DRAG = 0.995;
export const GRAVITY = 0.55;

// Material balok: massa per partikel sudut, seberapa jauh regangan
// sebelum sambungan putus, dan warna dasarnya.
export const MATERIALS = {
  wood: {
    label: 'Kayu',
    density: 1.0,
    breakStrain: 0.38,
    color: '#a9743a',
    edge: '#7d5222',
    grain: '#8a5c26',
  },
  steel: {
    label: 'Baja',
    density: 2.1,
    breakStrain: 0.55,
    color: '#8b98ad',
    edge: '#5d6a80',
    grain: '#6e7c92',
  },
  concrete: {
    label: 'Beton',
    density: 2.6,
    breakStrain: 0.30,
    color: '#a3a29b',
    edge: '#76756e',
    grain: '#8b8a82',
  },
  target: {
    label: 'Sasaran',
    density: 1.0,
    breakStrain: 0.38,
    color: '#d8443c',
    edge: '#96241f',
    grain: '#b03028',
  },
};

// Alat yang ada di toolbar kiri.
export const TOOLS = [
  { id: 'wood', kind: 'block', material: 'wood', label: 'Balok Kayu', hotkey: '1' },
  { id: 'steel', kind: 'block', material: 'steel', label: 'Balok Baja', hotkey: '2' },
  { id: 'concrete', kind: 'block', material: 'concrete', label: 'Balok Beton', hotkey: '3' },
  { id: 'target', kind: 'block', material: 'target', label: 'Balok Sasaran', hotkey: '4' },
  { id: 'beam', kind: 'beam', material: 'wood', label: 'Gelagar Panjang', hotkey: '5' },
  { id: 'ball', kind: 'ball', label: 'Bola', hotkey: '6' },
  { id: 'wrecker', kind: 'wrecker', label: 'Bola Penghancur', hotkey: '7' },
  { id: 'bomb', kind: 'bomb', label: 'Bom', hotkey: '8' },
  { id: 'grab', kind: 'grab', label: 'Pegang / Tarik', hotkey: '9' },
  { id: 'erase', kind: 'erase', label: 'Hapus', hotkey: '0' },
];

export const BLOCK_W = 72;
export const BLOCK_H = 34;
export const BEAM_W = 128;
export const BEAM_H = 20;
export const BALL_R = 17;
export const WRECKER_R = 36;
export const BOMB_R = 14;
export const BOMB_FUSE = 75; // langkah (1,25 detik)
export const BOMB_RADIUS = 190;
export const BOMB_POWER = 22;

// Misi: tujuan di luar main bebas.
export const MISSIONS = [
  {
    id: 'demolish',
    name: 'Runtuhkan Menara',
    brief: 'Runtuhkan menara sampai semua balok sasaran merah menyentuh tanah. Bom: 3.',
    bombs: 3,
    winText: 'Menara runtuh! Semua sasaran jatuh.',
  },
  {
    id: 'bridge',
    name: 'Jembatan Kilat',
    brief: 'Bangun jembatan di atas jurang, lalu tekan UJI: bola baja harus menggelinding sampai seberang.',
    bombs: 0,
    winText: 'Jembatan kuat! Bola sampai di seberang.',
  },
  {
    id: 'egg',
    name: 'Lindungi Telur',
    brief: 'Bangun pelindung di atas telur emas sebelum hujan puing jatuh. Telur harus utuh.',
    bombs: 0,
    winText: 'Telur selamat! Pelindungmu bekerja.',
  },
  {
    id: 'free',
    name: 'Main Bebas',
    brief: 'Pasir fisika tanpa aturan: bangun, hancurkan, ulangi. Bom tanpa batas.',
    bombs: 999,
    winText: '',
  },
];

export const CRANE_X = 880;
export const CRANE_Y = 64;
export const CHAIN_LINKS = 9;
