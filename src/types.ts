export type UserRole = 'admin' | 'guru';
export type ReportLayoutType =
  | 'resmi'
  | 'colourfull'
  | 'jurnal_krem'
  | 'loker_biru'
  | 'kolase_terracota';
export type KopBorderStyle = 'double' | 'solid' | 'none';
export type SemesterType = 'Ganjil' | 'Genap';
export type JenisKelamin = 'Laki-laki' | 'Perempuan';
export type FormatPertemuan = 'Individu' | 'Kelompok';
export type StatusKehadiranPertemuan = 'Hadir' | 'Izin' | 'Sakit' | 'Alpha';
export type GayaBelajar = 'Visual' | 'Auditori' | 'Kinestetik';
export type TinggalBersama =
  | 'Orang Tua Kandung'
  | 'Wali / Kerabat'
  | 'Kos / Asrama'
  | 'Panti Asuhan / Pondok Pesantren';
export type Transportasi =
  | 'Diantar Orang Tua'
  | 'Sepeda Motor Pribadi / Nebeng'
  | 'Angkutan Umum / Bus Sekolah'
  | 'Sepeda Kayuh / Jalan Kaki'
  | 'Sepeda Motor'
  | 'Angkutan Umum / Jalan Kaki'
  | 'Sepeda';
export type RencanaBmw =
  | 'Bekerja di Industri / Perusahaan / Klinik'
  | 'Melanjutkan Kuliah (Perguruan Tinggi / Vokasi)'
  | 'Wirausaha / Membuka Usaha Mandiri';
export type KategoriPendampingan =
  | 'Pendampingan Reguler'
  | 'Perlu Penguatan Akademik'
  | 'Perlu Koordinasi Wali Murid / BK';
export type StatusAnalisis = 'Belum Dianalisis' | 'Sudah Dianalisis';
export type LevelKarakter = 'Baik' | 'Cukup' | 'Bimbingan';
export type AdaTidak = 'Ada' | 'Tidak';
export type SkalaRefleksi =
  | 'Sangat Sesuai / Sering'
  | 'Cukup Sesuai / Kadang-kadang'
  | 'Perlu Pendampingan / Jarang';

export interface AcademicYear {
  id: string;
  tahun: string; // e.g., '2026/2027'
  semester: SemesterType; // 'Ganjil' | 'Genap'
  label: string; // e.g., '2026/2027 Semester Ganjil'
  isActive: boolean;
  createdAt?: unknown;
  updatedAt?: unknown;
}

export interface KonsentrasiKeahlian {
  id: string;
  nama: string; // e.g., 'Tata Kecantikan Kulit dan Rambut'
  kode: string; // e.g., 'KC'
  createdAt?: unknown;
  updatedAt?: unknown;
}

export interface RombelItem {
  id: string;
  namaKelas: string; // e.g., 'X KC 1'
  normalizedKey: string; // anti-duplicate composite key
  konsentrasiId: string;
  konsentrasiKeahlian: string;
  tahunAjaranId: string;
  tahunAjaranLabel: string;
  createdByUserId: string;
  createdByName: string;
  guruWaliId?: string;
  guruWaliName?: string;
  nomorWa?: string;
  isActive: boolean;
  createdAt?: unknown;
  updatedAt?: unknown;
}

export interface HambatanItem {
  status: AdaTidak;
  keterangan: string;
}

export interface HambatanCitaCita {
  akademik: HambatanItem;
  keluarga: HambatanItem;
  finansial: HambatanItem;
  lainnya: HambatanItem;
}

export type KarakterSosialEmosionalScaleKey =
  | 'disiplinTanggungJawab'
  | 'kerjasamaEmpati'
  | 'pengelolaanEmosi';

export interface KarakterSosialEmosional {
  disiplinTanggungJawab: SkalaRefleksi;
  kerjasamaEmpati: SkalaRefleksi;
  pengelolaanEmosi: SkalaRefleksi;
  refleksiDiri: string;
}

export interface AspekKarakter {
  disiplin: LevelKarakter;
  tanggungJawab: LevelKarakter;
  kerjaSama: LevelKarakter;
  sikapSantun: LevelKarakter;
}

export interface ClassItem {
  id: string;
  kelas: string;
  konsentrasiKeahlian: string;
}

export interface SchoolSettings {
  headerLine1: string;
  headerLine2: string;
  schoolName: string;
  schoolAddress: string;
  schoolContactLine?: string;
  kopBorderStyle: KopBorderStyle;
  reportLayout: ReportLayoutType;
  logoUrl: string;
  welcomeImageUrl: string;
  headerBannerUrl: string;
  academicYear: string;
  activeAcademicYearId: string;
  activeAcademicYearLabel: string;
  signatureCity: string;
  whatsappGuruWali: string;
  adminPin?: string;
  adminWa?: string;
  supervisiPin?: string;
  headmasterName?: string;
  headmasterNip?: string;
  classes: ClassItem[];
  updatedAt?: unknown;
}

export interface AppUser {
  id: string;
  nama: string;
  nip: string;
  role: UserRole;
  pin: string;
  rombels: string[];
  nomorWa: string;
  whatsapp: string;
  email: string;
  createdAt?: unknown;
  updatedAt?: unknown;
}

export interface StudentProfile {
  id: string;
  tahunAjaranId: string;
  tahunAjaranLabel: string;
  rombelId?: string;
  namaLengkap: string;
  nis: string;
  jenisKelamin?: JenisKelamin;
  kelas: string;
  konsentrasiKeahlian: string;
  tempatLahir: string;
  tanggalLahir: string;
  noHpSiswa: string;
  alamat: string;
  namaAyah: string;
  namaIbu: string;
  pekerjaanOrtu: string;
  noHpWali: string;
  tinggalBersama: TinggalBersama;
  transportasi: Transportasi;
  gayaBelajar: GayaBelajar;
  mapelDiminati: string;
  alasanMapelDiminati: string;
  mapelSulit: string;
  kendalaMapelSulit: string;
  fasilitasBelajar: string[];
  waktuBelajar: string;
  kondisiKesehatan: string;
  hobiKeterampilan: string;
  ekstrakurikuler: string;
  prestasi: string;
  rencanaBmw: RencanaBmw;
  citaCita?: string;
  hambatanCitaCita?: HambatanCitaCita;
  karakterSosialEmosional?: KarakterSosialEmosional;
  targetHarapan: string;
  photoUrl: string;
  kategoriPendampingan: KategoriPendampingan;
  catatanTindakLanjut: string;
  aspekKarakter: AspekKarakter;
  statusAnalisis: StatusAnalisis;
  guruWaliId: string;
  guruWaliName: string;
  guruWaliNip: string;
  createdAt?: unknown;
  updatedAt?: unknown;
}

export interface MentoringLog {
  id: string;
  tahunAjaranId: string;
  tahunAjaranLabel: string;
  guruWaliId: string;
  guruWaliName: string;
  kelas: string;
  studentId: string;
  studentName: string;
  tanggalPertemuan: string; // YYYY-MM-DD
  formatPertemuan: FormatPertemuan;
  topikMasalah: string;
  tindakLanjut: string;
  statusKehadiran: StatusKehadiranPertemuan;
  keterangan: string;
  createdAt?: unknown;
  updatedAt?: unknown;
}

export interface SemesterReport {
  id: string;
  tahunAjaranId: string;
  tahunAjaranLabel: string;
  guruWaliId: string;
  guruWaliName: string;
  guruWaliNip: string;
  kelasScope: string;
  semester: SemesterType;
  ringkasanTemuanUmum: string;
  rekomendasiTindakLanjut: string;
  tanggalLaporan: string; // YYYY-MM-DD
  approved?: boolean;
  approvedAt?: string; // YYYY-MM-DD
  approvedBy?: string;
  approvedByNip?: string;
  supervisionNote?: string;
  createdAt?: unknown;
  updatedAt?: unknown;
}

export function slugifyKey(raw: string, maxLen = 40): string {
  return (raw || '')
    .trim()
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, '_')
    .replace(/^_+|_+$/g, '')
    .slice(0, maxLen);
}

export function buildAcademicYearLabel(tahun: string, semester: SemesterType): string {
  return `${tahun.trim()} Semester ${semester}`;
}

export function makeAcademicYearDocId(tahun: string, semester: SemesterType): string {
  const yearSlug = slugifyKey(tahun, 20);
  const semSlug = semester.toLowerCase();
  return `ta_${yearSlug}_${semSlug}`;
}

export function makeRombelNormalizedKey(
  tahunAjaranId: string,
  konsentrasiId: string,
  namaKelas: string
): string {
  return `${slugifyKey(tahunAjaranId, 32)}__${slugifyKey(konsentrasiId, 32)}__${slugifyKey(namaKelas, 32)}`;
}

export function makeRombelDocId(
  tahunAjaranId: string,
  konsentrasiId: string,
  namaKelas: string
): string {
  const key = makeRombelNormalizedKey(tahunAjaranId, konsentrasiId, namaKelas);
  return `rmb_${key}`.slice(0, 120);
}

export function makeSemesterReportDocId(
  tahunAjaranId: string,
  guruWaliId: string,
  semester: SemesterType
): string {
  return `sr_${slugifyKey(tahunAjaranId, 40)}_${slugifyKey(guruWaliId, 40)}_${semester.toLowerCase()}`.slice(
    0,
    120
  );
}

export const DEFAULT_ACADEMIC_YEAR: AcademicYear = {
  id: 'ta_2026_2027_ganjil',
  tahun: '2026/2027',
  semester: 'Ganjil',
  label: '2026/2027 Semester Ganjil',
  isActive: true,
};

export const DEFAULT_KONSENTRASI_LIST: KonsentrasiKeahlian[] = [
  { id: 'kk_kc', nama: 'Tata Kecantikan Kulit dan Rambut', kode: 'KC' },
  { id: 'kk_kl', nama: 'Kuliner', kode: 'KL' },
  { id: 'kk_dpb', nama: 'Desain dan Produksi Busana', kode: 'DPB' },
  { id: 'kk_rpl', nama: 'Rekayasa Perangkat Lunak', kode: 'RPL' },
  { id: 'kk_dkv', nama: 'Desain Komunikasi Visual', kode: 'DKV' },
];

export const DEFAULT_ROMBELS_SEED: Omit<RombelItem, 'createdAt' | 'updatedAt'>[] = [
  {
    id: makeRombelDocId(DEFAULT_ACADEMIC_YEAR.id, 'kk_kc', 'X KC 1'),
    namaKelas: 'X KC 1',
    normalizedKey: makeRombelNormalizedKey(DEFAULT_ACADEMIC_YEAR.id, 'kk_kc', 'X KC 1'),
    konsentrasiId: 'kk_kc',
    konsentrasiKeahlian: 'Tata Kecantikan Kulit dan Rambut',
    tahunAjaranId: DEFAULT_ACADEMIC_YEAR.id,
    tahunAjaranLabel: DEFAULT_ACADEMIC_YEAR.label,
    createdByUserId: 'usr_admin_default',
    createdByName: 'Administrator Sekolah',
    guruWaliId: '',
    guruWaliName: '',
    nomorWa: '',
    isActive: true,
  },
  {
    id: makeRombelDocId(DEFAULT_ACADEMIC_YEAR.id, 'kk_kc', 'X KC 2'),
    namaKelas: 'X KC 2',
    normalizedKey: makeRombelNormalizedKey(DEFAULT_ACADEMIC_YEAR.id, 'kk_kc', 'X KC 2'),
    konsentrasiId: 'kk_kc',
    konsentrasiKeahlian: 'Tata Kecantikan Kulit dan Rambut',
    tahunAjaranId: DEFAULT_ACADEMIC_YEAR.id,
    tahunAjaranLabel: DEFAULT_ACADEMIC_YEAR.label,
    createdByUserId: 'usr_admin_default',
    createdByName: 'Administrator Sekolah',
    guruWaliId: '',
    guruWaliName: '',
    nomorWa: '',
    isActive: true,
  },
  {
    id: makeRombelDocId(DEFAULT_ACADEMIC_YEAR.id, 'kk_kl', 'X KL 1'),
    namaKelas: 'X KL 1',
    normalizedKey: makeRombelNormalizedKey(DEFAULT_ACADEMIC_YEAR.id, 'kk_kl', 'X KL 1'),
    konsentrasiId: 'kk_kl',
    konsentrasiKeahlian: 'Kuliner',
    tahunAjaranId: DEFAULT_ACADEMIC_YEAR.id,
    tahunAjaranLabel: DEFAULT_ACADEMIC_YEAR.label,
    createdByUserId: 'usr_admin_default',
    createdByName: 'Administrator Sekolah',
    guruWaliId: '',
    guruWaliName: '',
    nomorWa: '',
    isActive: true,
  },
  {
    id: makeRombelDocId(DEFAULT_ACADEMIC_YEAR.id, 'kk_dpb', 'X DPB 1'),
    namaKelas: 'X DPB 1',
    normalizedKey: makeRombelNormalizedKey(DEFAULT_ACADEMIC_YEAR.id, 'kk_dpb', 'X DPB 1'),
    konsentrasiId: 'kk_dpb',
    konsentrasiKeahlian: 'Desain dan Produksi Busana',
    tahunAjaranId: DEFAULT_ACADEMIC_YEAR.id,
    tahunAjaranLabel: DEFAULT_ACADEMIC_YEAR.label,
    createdByUserId: 'usr_admin_default',
    createdByName: 'Administrator Sekolah',
    guruWaliId: '',
    guruWaliName: '',
    nomorWa: '',
    isActive: true,
  },
  {
    id: makeRombelDocId(DEFAULT_ACADEMIC_YEAR.id, 'kk_rpl', 'XI RPL 1'),
    namaKelas: 'XI RPL 1',
    normalizedKey: makeRombelNormalizedKey(DEFAULT_ACADEMIC_YEAR.id, 'kk_rpl', 'XI RPL 1'),
    konsentrasiId: 'kk_rpl',
    konsentrasiKeahlian: 'Rekayasa Perangkat Lunak',
    tahunAjaranId: DEFAULT_ACADEMIC_YEAR.id,
    tahunAjaranLabel: DEFAULT_ACADEMIC_YEAR.label,
    createdByUserId: 'usr_admin_default',
    createdByName: 'Administrator Sekolah',
    guruWaliId: '',
    guruWaliName: '',
    nomorWa: '',
    isActive: true,
  },
];

export const FASILITAS_OPTIONS = [
  'Smartphone pribadi',
  'Laptop / PC',
  'Akses Internet / Wi-Fi',
  'Ruang belajar tenang',
] as const;

export const WAKTU_BELAJAR_OPTIONS = [
  'Rutin setiap malam (1–2 jam)',
  'Rutin lebih dari 2 jam per hari',
  'Hanya saat ada tugas / ulangan',
  'Jarang belajar mandiri di rumah',
] as const;

export const TINGGAL_OPTIONS: TinggalBersama[] = [
  'Orang Tua Kandung',
  'Wali / Kerabat',
  'Kos / Asrama',
  'Panti Asuhan / Pondok Pesantren',
];

export const TRANSPORTASI_OPTIONS: Transportasi[] = [
  'Diantar Orang Tua',
  'Sepeda Motor Pribadi / Nebeng',
  'Angkutan Umum / Bus Sekolah',
  'Sepeda Kayuh / Jalan Kaki',
];

export const BMW_OPTIONS: RencanaBmw[] = [
  'Bekerja di Industri / Perusahaan / Klinik',
  'Melanjutkan Kuliah (Perguruan Tinggi / Vokasi)',
  'Wirausaha / Membuka Usaha Mandiri',
];

export const KATEGORI_PENDAMPINGAN_OPTIONS: KategoriPendampingan[] = [
  'Pendampingan Reguler',
  'Perlu Penguatan Akademik',
  'Perlu Koordinasi Wali Murid / BK',
];

export const JENIS_KELAMIN_OPTIONS: JenisKelamin[] = ['Laki-laki', 'Perempuan'];
export const FORMAT_PERTEMUAN_OPTIONS: FormatPertemuan[] = ['Individu', 'Kelompok'];
export const STATUS_KEHADIRAN_OPTIONS: StatusKehadiranPertemuan[] = [
  'Hadir',
  'Izin',
  'Sakit',
  'Alpha',
];

export const DEFAULT_ASPEK_KARAKTER: AspekKarakter = {
  disiplin: 'Baik',
  tanggungJawab: 'Baik',
  kerjaSama: 'Baik',
  sikapSantun: 'Baik',
};

export const DEFAULT_HAMBATAN_CITA_CITA: HambatanCitaCita = {
  akademik: { status: 'Tidak', keterangan: '' },
  keluarga: { status: 'Tidak', keterangan: '' },
  finansial: { status: 'Tidak', keterangan: '' },
  lainnya: { status: 'Tidak', keterangan: '' },
};

export const SKALA_REFLEKSI_OPTIONS: SkalaRefleksi[] = [
  'Sangat Sesuai / Sering',
  'Cukup Sesuai / Kadang-kadang',
  'Perlu Pendampingan / Jarang',
];

export const DEFAULT_KARAKTER_SOSIAL_EMOSIONAL: KarakterSosialEmosional = {
  disiplinTanggungJawab: 'Cukup Sesuai / Kadang-kadang',
  kerjasamaEmpati: 'Cukup Sesuai / Kadang-kadang',
  pengelolaanEmosi: 'Cukup Sesuai / Kadang-kadang',
  refleksiDiri: '',
};

export const HAMBATAN_ASPEK_LIST: {
  key: keyof HambatanCitaCita;
  code: string;
  label: string;
  shortLabel: string;
  placeholder: string;
}[] = [
  {
    key: 'akademik',
    code: 'a',
    label: 'Kemampuan Akademik',
    shortLabel: 'Akademik',
    placeholder: 'Contoh: Masih kesulitan di pelajaran matematika / praktik kejuruan...',
  },
  {
    key: 'keluarga',
    code: 'b',
    label: 'Faktor Keluarga',
    shortLabel: 'Keluarga',
    placeholder: 'Contoh: Perbedaan harapan orang tua / perlu membantu pekerjaan rumah...',
  },
  {
    key: 'finansial',
    code: 'c',
    label: 'Faktor Finansial',
    shortLabel: 'Finansial',
    placeholder: 'Contoh: Keterbatasan biaya kuliah / modal usaha / perlengkapan praktik...',
  },
  {
    key: 'lainnya',
    code: 'd',
    label: 'Hambatan Lain',
    shortLabel: 'Hambatan Lain',
    placeholder: 'Contoh: Kurang percaya diri, jarak lokasi, atau kendala lainnya...',
  },
];

export const KARAKTER_SOSIAL_EMOSIONAL_LIST: {
  key: KarakterSosialEmosionalScaleKey;
  code: string;
  label: string;
  shortLabel: string;
  question: string;
}[] = [
  {
    key: 'disiplinTanggungJawab',
    code: 'a',
    label: 'Disiplin dan Tanggung Jawab',
    shortLabel: 'Disiplin & Tanggung Jawab',
    question:
      'Apakah kamu terbiasa hadir tepat waktu, mematuhi kesepakatan kelas/sekolah, serta menyelesaikan tugas tepat waktu tanpa harus selalu diingatkan?',
  },
  {
    key: 'kerjasamaEmpati',
    code: 'b',
    label: 'Kerjasama dan Empati',
    shortLabel: 'Kerjasama & Empati',
    question:
      'Apakah kamu mampu bekerja sama dalam kelompok dengan baik, menghargai perbedaan pendapat, dan peduli membantu teman yang mengalami kesulitan?',
  },
  {
    key: 'pengelolaanEmosi',
    code: 'c',
    label: 'Pengelolaan Emosi',
    shortLabel: 'Pengelolaan Emosi',
    question:
      'Saat menghadapi tekanan, kekecewaan, atau masalah di sekolah maupun di rumah, apakah kamu mampu menenangkan diri dan mengendalikan emosi secara positif?',
  },
];

export const REFLEKSI_DIRI_META = {
  key: 'refleksiDiri' as const,
  code: 'd',
  label: 'Refleksi Diri',
  shortLabel: 'Refleksi Diri',
  question:
    'Ceritakan secara singkat: hal apa yang paling kamu banggakan dari dirimu akhir-akhir ini, dan kebiasaan apa yang ingin kamu perbaiki ke depannya?',
  placeholder:
    'Contoh: Akhir-akhir ini saya bangga bisa lebih tepat waktu mengumpulkan tugas praktik. Ke depannya saya ingin mengurangi kebiasaan menunda pekerjaan dan lebih berani bertanya saat kesulitan di kelas...',
};

export function getActiveHambatanList(
  hambatan?: HambatanCitaCita
): { key: keyof HambatanCitaCita; label: string; shortLabel: string; keterangan: string }[] {
  if (!hambatan) return [];
  return HAMBATAN_ASPEK_LIST.filter((item) => hambatan[item.key]?.status === 'Ada').map((item) => ({
    key: item.key,
    label: item.label,
    shortLabel: item.shortLabel,
    keterangan: (hambatan[item.key]?.keterangan || '').trim(),
  }));
}

export function getSosialEmosionalAttentionList(
  se?: KarakterSosialEmosional
): {
  key: KarakterSosialEmosionalScaleKey;
  label: string;
  shortLabel: string;
  value: SkalaRefleksi;
}[] {
  if (!se) return [];
  return KARAKTER_SOSIAL_EMOSIONAL_LIST.filter(
    (item) => se[item.key] === 'Perlu Pendampingan / Jarang'
  ).map((item) => ({
    key: item.key,
    label: item.label,
    shortLabel: item.shortLabel,
    value: se[item.key],
  }));
}

export function getShortSkalaRefleksi(value?: SkalaRefleksi): string {
  if (value === 'Sangat Sesuai / Sering') return 'Sangat Sesuai';
  if (value === 'Cukup Sesuai / Kadang-kadang') return 'Cukup Sesuai';
  if (value === 'Perlu Pendampingan / Jarang') return 'Perlu Pendampingan';
  return '-';
}

export interface ReportLayoutOptionMeta {
  id: ReportLayoutType;
  label: string;
  fileSuffix: string;
  badgeColor: string;
  desc: string;
  highlights: string[];
}

export const REPORT_LAYOUT_OPTIONS: ReportLayoutOptionMeta[] = [
  {
    id: 'resmi',
    label: 'Formal',
    fileSuffix: 'Formal',
    badgeColor: '#1E293B',
    desc: 'Dokumen standar administrasi sekolah dengan Kop Surat resmi 5 baris, tabel terstruktur A–E, pas foto 3×4, hambatan cita-cita, refleksi karakter sosial-emosional, serta kolom tanda tangan.',
    highlights: [
      'Tipografi serif formal standar surat dinas sekolah',
      'Kop Surat otomatis sesuai pengaturan logo & garis pembatas',
      'Terkalibrasi presisi muat 1 halaman A4 portrait',
    ],
  },
  {
    id: 'colourfull',
    label: 'Colorful Biru',
    fileSuffix: 'Colorful_Biru',
    badgeColor: '#1D56A5',
    desc: 'Desain infografis modern bernuansa biru-emas dengan banner kop sekolah, kartu A–E, pas foto 3×4, matriks Karakter & Sosial-Emosional, dan aksen visual ramah baca.',
    highlights: [
      'Banner biru-emas modern lengkap dengan kop sekolah & logo aplikasi',
      'Kartu A–E terorganisir rapi beserta matriks Karakter & Sosial-Emosional',
      'Terkalibrasi presisi muat 1 halaman A4 portrait',
    ],
  },
  {
    id: 'jurnal_krem',
    label: 'Jurnal Grid Krem',
    fileSuffix: 'Jurnal_Grid_Krem',
    badgeColor: '#C87D32',
    desc: 'Latar pola kotak-kotak (grid) krem lembut (#F6EFE2), blok data A–D bergaris tepi cokelat tua (#2C3E50) membulat, ornamen bintang & lencana pita SVG, serta bingkai foto polaroid krem bergerigi.',
    highlights: [
      'Latar grid buku jurnal krem lembut dengan lencana pita & bintang SVG',
      'Bingkai pas foto polaroid krem dengan selotip bergerigi di kanan atas',
      'Penuh hingga tepi kertas A4 & presisi 1 halaman A4 portrait',
    ],
  },
  {
    id: 'loker_biru',
    label: 'Loker Sekolah Biru',
    fileSuffix: 'Loker_Sekolah_Biru',
    badgeColor: '#4A6B8A',
    desc: 'Latar pintu loker sekolah biru keabuan (#8FA3B8) dengan ventilasi loker, lembaran kertas catatan putih di tengah berhiaskan kertas spiral & klip kertas (paperclip) SVG, serta foto miring bertempel selotip.',
    highlights: [
      'Ilustrasi pintu loker sekolah SVG dengan catatan spiral & klip kertas',
      'Bingkai pas foto polaroid miring dengan tempelan selotip di kanan atas',
      'Penuh hingga tepi kertas A4 & presisi 1 halaman A4 portrait',
    ],
  },
  {
    id: 'kolase_terracota',
    label: 'Kolase Terracota',
    fileSuffix: 'Kolase_Terracota',
    badgeColor: '#A66249',
    desc: 'Latar warna terakota hangat (#A66249) dengan sketsa garis dedaunan halus di sudut halaman, blok A–D berupa lembaran kertas krem (#F5EFE6) miring bergantian dengan washi tape, serta kotak krem tanda tangan.',
    highlights: [
      'Nuansa kolase terakota hangat dengan sketsa botani dedaunan SVG',
      'Lembaran kertas krem A–D beraksen washi tape & kotak tanda tangan krem',
      'Penuh hingga tepi kertas A4 & presisi 1 halaman A4 portrait',
    ],
  },
];

export function isValidReportLayoutType(val: unknown): val is ReportLayoutType {
  return (
    val === 'resmi' ||
    val === 'colourfull' ||
    val === 'jurnal_krem' ||
    val === 'loker_biru' ||
    val === 'kolase_terracota'
  );
}

export function getReportLayoutMeta(layout?: ReportLayoutType): ReportLayoutOptionMeta {
  return (
    REPORT_LAYOUT_OPTIONS.find((opt) => opt.id === layout) || REPORT_LAYOUT_OPTIONS[0]
  );
}

export const DEFAULT_SCHOOL_SETTINGS: SchoolSettings = {
  headerLine1: 'PEMERINTAH PROVINSI ...',
  headerLine2: 'DINAS PENDIDIKAN',
  schoolName: 'SMK NEGERI CONTOH',
  schoolAddress: 'Jl. Pendidikan No. 1 — Kota/Kabupaten',
  schoolContactLine: 'Laman sekolah.sch.id, Pos-el info@sekolah.sch.id',
  kopBorderStyle: 'double',
  reportLayout: 'resmi',
  logoUrl: '',
  welcomeImageUrl: '',
  headerBannerUrl: '',
  academicYear: '2026/2027 Semester Ganjil',
  activeAcademicYearId: DEFAULT_ACADEMIC_YEAR.id,
  activeAcademicYearLabel: DEFAULT_ACADEMIC_YEAR.label,
  signatureCity: 'Kota/Kabupaten',
  whatsappGuruWali: '',
  adminPin: '123456',
  adminWa: '',
  supervisiPin: '123456',
  headmasterName: 'Nama Kepala Sekolah, M.Pd.',
  headmasterNip: '',
  classes: [
    { id: 'x-kc-1', kelas: 'X KC 1', konsentrasiKeahlian: 'Tata Kecantikan Kulit dan Rambut' },
    { id: 'x-kc-2', kelas: 'X KC 2', konsentrasiKeahlian: 'Tata Kecantikan Kulit dan Rambut' },
    { id: 'x-kl-1', kelas: 'X KL 1', konsentrasiKeahlian: 'Kuliner' },
    { id: 'x-dpb-1', kelas: 'X DPB 1', konsentrasiKeahlian: 'Desain dan Produksi Busana' },
    { id: 'xi-rpl-1', kelas: 'XI RPL 1', konsentrasiKeahlian: 'Rekayasa Perangkat Lunak' },
  ],
};

export const LEARNING_STYLE_INSIGHTS: Record<
  GayaBelajar,
  {
    headline: string;
    summary: string;
    strengths: string[];
    tips: string[];
    accentClass: string;
  }
> = {
  Visual: {
    headline: 'Pembelajar Visual — Tajam Menangkap Pola & Gambaran Besar',
    summary:
      'Kamu menyerap informasi paling kuat melalui pengamatan, warna, diagram, ilustrasi, dan susunan catatan yang rapi.',
    strengths: [
      'Cepat memahami materi jika disertai bagan, mind map, atau contoh visual.',
      'Peka terhadap detail tampilan, estetika, dan urutan langkah kerja.',
      'Mampu mengingat informasi lebih lama lewat penanda warna dan sketsa.',
    ],
    tips: [
      'Gunakan stabilo berbeda warna untuk memisahkan konsep utama dan contoh.',
      'Ubah rangkuman bab panjang menjadi peta konsep (mind map) atau diagram alur.',
      'Tonton video demonstrasi praktik sebelum mencoba sendiri di bengkel/lab.',
    ],
    accentClass: 'indigo',
  },
  Auditori: {
    headline: 'Pembelajar Auditori — Kuat Menangkap Ritme, Diskusi & Penjelasan Lisan',
    summary:
      'Kamu paling mudah memahami pelajaran ketika mendengar penjelasan, berdiskusi bersama teman, atau mengucapkan kembali inti materi.',
    strengths: [
      'Mudah mengingat arahan lisan dan alur cerita dari guru maupun narasumber.',
      'Cakap menjelaskan kembali ide secara runtut melalui diskusi kelompok.',
      'Peka terhadap penekanan suara dan intonasi saat penjelasan penting.',
    ],
    tips: [
      'Bacalah rangkuman penting dengan suara pelan agar terekam kuat di ingatan.',
      'Bentuk kelompok belajar kecil untuk saling tanya-jawab sebelum ujian.',
      'Rekam poin kunci pelajaran dalam catatan suara singkat untuk didengar ulang.',
    ],
    accentClass: 'emerald',
  },
  Kinestetik: {
    headline: 'Pembelajar Kinestetik — Belajar Paling Cepat Lewat Praktik Langsung',
    summary:
      'Kamu tumbuh pesat ketika terlibat langsung menyentuh alat, mencoba simulasi, bergerak aktif, dan mengalami sendiri proses kerjanya.',
    strengths: [
      'Cekatan saat praktik laboratorium, bengkel kejuruan, atau proyek nyata.',
      'Belajar efektif lewat eksperimen langsung dan pemecahan masalah konkret.',
      'Memiliki memori gerak yang kuat untuk prosedur kerja dan keterampilan vokasi.',
    ],
    tips: [
      'Terapkan teknik Pomodoro (25 menit fokus, 5 menit peregangan singkat).',
      'Catat poin penting dengan tulisan tangan sendiri sambil membuat contoh kasus.',
      'Perbanyak latihan praktik langsung atau simulasi proyek mini di rumah.',
    ],
    accentClass: 'amber',
  },
};

const BULAN_ID = [
  'Januari',
  'Februari',
  'Maret',
  'April',
  'Mei',
  'Juni',
  'Juli',
  'Agustus',
  'September',
  'Oktober',
  'November',
  'Desember',
];

export function formatIndonesianDate(dateInput?: Date | string): string {
  let d: Date;
  if (!dateInput) {
    d = new Date();
  } else if (typeof dateInput === 'string') {
    const parsed = new Date(dateInput + (dateInput.length === 10 ? 'T00:00:00' : ''));
    d = Number.isNaN(parsed.getTime()) ? new Date() : parsed;
  } else {
    d = dateInput;
  }
  const day = String(d.getDate()).padStart(2, '0');
  const month = BULAN_ID[d.getMonth()];
  const year = d.getFullYear();
  return `${day} ${month} ${year}`;
}

export function getTodayIsoLocal(): string {
  const now = new Date();
  const y = now.getFullYear();
  const m = String(now.getMonth() + 1).padStart(2, '0');
  const d = String(now.getDate()).padStart(2, '0');
  return `${y}-${m}-${d}`;
}

/**
 * Mengonversi tanggal ISO (yyyy-mm-dd), Date, atau string tanggal menjadi format Indonesia dd/mm/yyyy
 * dengan selalu 2 digit hari dan 2 digit bulan (contoh: 02/12/2026).
 */
export function formatIndonesianDateSlash(dateInput?: Date | string): string {
  if (!dateInput) {
    const now = new Date();
    return `${String(now.getDate()).padStart(2, '0')}/${String(now.getMonth() + 1).padStart(
      2,
      '0'
    )}/${now.getFullYear()}`;
  }

  if (typeof dateInput === 'string') {
    const trimmed = dateInput.trim();
    if (!trimmed) return '-';

    const isoMatch = /^(\d{4})-(\d{2})-(\d{2})(?:T.*)?$/.exec(trimmed);
    if (isoMatch) {
      const [, yStr, mStr, dStr] = isoMatch;
      const y = Number(yStr);
      const m = Number(mStr);
      const d = Number(dStr);
      if (y >= 1900 && m >= 1 && m <= 12 && d >= 1 && d <= 31) {
        return `${String(d).padStart(2, '0')}/${String(m).padStart(2, '0')}/${yStr}`;
      }
    }

    const slashMatch = /^(\d{1,2})[/-](\d{1,2})[/-](\d{4})$/.exec(trimmed);
    if (slashMatch) {
      const [, dStr, mStr, yStr] = slashMatch;
      const d = Number(dStr);
      const m = Number(mStr);
      const y = Number(yStr);
      if (y >= 1900 && m >= 1 && m <= 12 && d >= 1 && d <= 31) {
        return `${String(d).padStart(2, '0')}/${String(m).padStart(2, '0')}/${yStr}`;
      }
    }

    const parsed = new Date(trimmed);
    if (!Number.isNaN(parsed.getTime())) {
      return `${String(parsed.getDate()).padStart(2, '0')}/${String(
        parsed.getMonth() + 1
      ).padStart(2, '0')}/${parsed.getFullYear()}`;
    }
    return trimmed;
  }

  if (Number.isNaN(dateInput.getTime())) return '-';
  return `${String(dateInput.getDate()).padStart(2, '0')}/${String(
    dateInput.getMonth() + 1
  ).padStart(2, '0')}/${dateInput.getFullYear()}`;
}

/**
 * Mengurai string tanggal format dd/mm/yyyy (atau yyyy-mm-dd) yang valid menjadi ISO yyyy-mm-dd.
 */
export function parseIndonesianDateSlashToIso(raw: string): string | null {
  const trimmed = (raw || '').trim();
  if (!trimmed) return null;

  let day = 0;
  let month = 0;
  let year = 0;

  const slashMatch = /^(\d{1,2})[/-](\d{1,2})[/-](\d{4})$/.exec(trimmed);
  if (slashMatch) {
    day = Number(slashMatch[1]);
    month = Number(slashMatch[2]);
    year = Number(slashMatch[3]);
  } else {
    const isoMatch = /^(\d{4})-(\d{1,2})-(\d{1,2})$/.exec(trimmed);
    if (!isoMatch) return null;
    year = Number(isoMatch[1]);
    month = Number(isoMatch[2]);
    day = Number(isoMatch[3]);
  }

  if (year < 1900 || year > 2100 || month < 1 || month > 12 || day < 1 || day > 31) {
    return null;
  }

  const check = new Date(year, month - 1, day);
  if (
    check.getFullYear() !== year ||
    check.getMonth() !== month - 1 ||
    check.getDate() !== day
  ) {
    return null;
  }

  return `${year}-${String(month).padStart(2, '0')}-${String(day).padStart(2, '0')}`;
}

export function formatFirestoreDateId(raw: unknown): string {
  if (!raw) return formatIndonesianDate(new Date());
  if (raw instanceof Date) return formatIndonesianDate(raw);
  if (typeof raw === 'string') return formatIndonesianDate(raw);
  if (
    typeof raw === 'object' &&
    raw !== null &&
    'toDate' in raw &&
    typeof (raw as { toDate: () => Date }).toDate === 'function'
  ) {
    return formatIndonesianDate((raw as { toDate: () => Date }).toDate());
  }
  if (
    typeof raw === 'object' &&
    raw !== null &&
    'seconds' in raw &&
    typeof (raw as { seconds: number }).seconds === 'number'
  ) {
    return formatIndonesianDate(new Date((raw as { seconds: number }).seconds * 1000));
  }
  return formatIndonesianDate(new Date());
}

export function formatBirthDateId(rawDate: string): string {
  if (!rawDate) return '-';
  if (/^\d{4}-\d{2}-\d{2}$/.test(rawDate)) {
    const [y, m, d] = rawDate.split('-').map(Number);
    if (y && m >= 1 && m <= 12 && d >= 1 && d <= 31) {
      return `${d} ${BULAN_ID[m - 1]} ${y}`;
    }
  }
  return rawDate;
}

const TITLE_CASE_ACRONYMS = new Set([
  'RT',
  'RW',
  'ASN',
  'PNS',
  'TNI',
  'POLRI',
  'BUMN',
  'BUMD',
  'SMP',
  'SMK',
  'SMA',
  'SD',
  'TK',
  'MI',
  'MA',
  'DKI',
  'DIY',
  'D1',
  'D2',
  'D3',
  'D4',
  'S1',
  'S2',
  'S3',
  'PT',
  'CV',
  'UD',
]);

/**
 * Title Case (Capitalize Each Word) untuk identitas pribadi saat onBlur & simpan ke Firebase.
 * Mempertahankan akronim umum Indonesia (RT, RW, PNS, TNI, POLRI, dll.).
 */
export function toTitleCase(raw: string): string {
  const trimmed = (raw || '').trim().replace(/[ \t]+/g, ' ');
  if (!trimmed) return '';
  return trimmed.replace(/[A-Za-z\u00C0-\u024F0-9]+/g, (word) => {
    const upper = word.toUpperCase();
    if (TITLE_CASE_ACRONYMS.has(upper)) return upper;
    if (/^\d+[A-Za-z]?$/.test(word)) return upper;
    return word.charAt(0).toUpperCase() + word.slice(1).toLowerCase();
  });
}

/**
 * Title Case aman untuk live onChange (tidak menghapus spasi akhir agar pengetikan tetap mulus).
 */
export function formatTitleCaseLive(raw: string): string {
  if (!raw) return '';
  return raw.replace(/[A-Za-z\u00C0-\u024F]+/g, (word) => {
    const upper = word.toUpperCase();
    if (TITLE_CASE_ACRONYMS.has(upper) && word === upper) return upper;
    return word.charAt(0).toUpperCase() + word.slice(1).toLowerCase();
  });
}

/**
 * Sentence Case (Huruf besar di awal kalimat saja) untuk isian terbuka/esai saat onBlur & simpan.
 */
export function toSentenceCase(raw: string): string {
  const cleaned = (raw || '')
    .replace(/\r\n/g, '\n')
    .split('\n')
    .map((line) => line.replace(/[ \t]+/g, ' ').trim())
    .join('\n')
    .trim();
  if (!cleaned) return '';

  const lettersOnly = cleaned.replace(/[^A-Za-z\u00C0-\u024F]/g, '');
  const base =
    lettersOnly.length >= 4 && lettersOnly === lettersOnly.toUpperCase()
      ? cleaned.toLowerCase()
      : cleaned;

  return base.replace(
    /(^|[.!?]\s+|\n+\s*)([a-z\u00e0-\u024f])/g,
    (_match, prefix: string, ch: string) => `${prefix}${ch.toUpperCase()}`
  );
}

/**
 * Sentence Case aman untuk live onChange (mengkapitalkan huruf awal teks & awal kalimat baru tanpa memotong spasi).
 */
export function formatSentenceCaseLive(raw: string): string {
  if (!raw) return '';
  return raw.replace(
    /(^|[.!?]\s+|\n+\s*)([a-z\u00e0-\u024f])/g,
    (_match, prefix: string, ch: string) => `${prefix}${ch.toUpperCase()}`
  );
}

export function getShortBmwLabel(bmw: string): string {
  if (bmw.startsWith('Bekerja')) return 'Bekerja';
  if (bmw.startsWith('Melanjutkan')) return 'Melanjutkan Kuliah';
  if (bmw.startsWith('Wirausaha')) return 'Wirausaha';
  return bmw || '-';
}

export function normalizeWhatsappNumber(raw: string): string {
  const digits = (raw || '').replace(/\D/g, '');
  if (!digits) return '';
  if (digits.startsWith('0062')) return '62' + digits.slice(4);
  if (digits.startsWith('620')) return '62' + digits.slice(3);
  if (digits.startsWith('62')) return digits;
  if (digits.startsWith('0')) {
    const trimmed = digits.replace(/^0+/, '');
    return trimmed ? '62' + trimmed : '';
  }
  return '62' + digits;
}

export function resolveGuruWaliWhatsapp(
  student: Pick<StudentProfile, 'rombelId' | 'kelas' | 'tahunAjaranId' | 'guruWaliName'>,
  rombels: RombelItem[],
  fallbackWhatsapp: string
): { nomorWa: string; guruWaliName: string; source: 'rombel' | 'settings' } {
  const cleanKelas = (student.kelas || '').trim().toLowerCase();
  const matchedRombel =
    (student.rombelId ? rombels.find((r) => r.id === student.rombelId) : undefined) ||
    rombels.find(
      (r) =>
        r.tahunAjaranId === student.tahunAjaranId &&
        r.namaKelas.trim().toLowerCase() === cleanKelas &&
        Boolean(normalizeWhatsappNumber(r.nomorWa || ''))
    ) ||
    rombels.find(
      (r) =>
        r.tahunAjaranId === student.tahunAjaranId &&
        r.namaKelas.trim().toLowerCase() === cleanKelas
    ) ||
    rombels.find(
      (r) =>
        r.namaKelas.trim().toLowerCase() === cleanKelas &&
        Boolean(normalizeWhatsappNumber(r.nomorWa || ''))
    );

  const rombelWa = normalizeWhatsappNumber(matchedRombel?.nomorWa || '');
  if (rombelWa) {
    return {
      nomorWa: rombelWa,
      guruWaliName: matchedRombel?.guruWaliName || student.guruWaliName || '',
      source: 'rombel',
    };
  }

  return {
    nomorWa: normalizeWhatsappNumber(fallbackWhatsapp || ''),
    guruWaliName: matchedRombel?.guruWaliName || student.guruWaliName || '',
    source: 'settings',
  };
}

/**
 * Flood-fill outer white background from the 4 borders/corners of a canvas
 * so pixels with R >= 240 && G >= 240 && B >= 240 connected to the outside become transparent (alpha = 0),
 * while white colors inside the emblem remain intact.
 */
export function removeOuterWhiteBackgroundOnCanvas(
  ctx: CanvasRenderingContext2D,
  width: number,
  height: number
): void {
  if (width <= 0 || height <= 0) return;
  const imgData = ctx.getImageData(0, 0, width, height);
  const data = imgData.data;
  const totalPixels = width * height;
  const visited = new Uint8Array(totalPixels);
  const isOuterBg = new Uint8Array(totalPixels);
  const queue = new Int32Array(totalPixels);
  let head = 0;
  let tail = 0;

  const isOuterWhite = (pIdx: number): boolean => {
    const i = pIdx * 4;
    const r = data[i];
    const g = data[i + 1];
    const b = data[i + 2];
    const a = data[i + 3];
    if (a < 25) return true;
    return r >= 240 && g >= 240 && b >= 240;
  };

  // Seed flood-fill from all 4 outer edges (including all 4 corners)
  for (let x = 0; x < width; x++) {
    const topIdx = x;
    if (!visited[topIdx]) {
      visited[topIdx] = 1;
      queue[tail++] = topIdx;
    }
    const botIdx = (height - 1) * width + x;
    if (!visited[botIdx]) {
      visited[botIdx] = 1;
      queue[tail++] = botIdx;
    }
  }
  for (let y = 1; y < height - 1; y++) {
    const leftIdx = y * width;
    if (!visited[leftIdx]) {
      visited[leftIdx] = 1;
      queue[tail++] = leftIdx;
    }
    const rightIdx = y * width + (width - 1);
    if (!visited[rightIdx]) {
      visited[rightIdx] = 1;
      queue[tail++] = rightIdx;
    }
  }

  while (head < tail) {
    const curr = queue[head++];
    if (!isOuterWhite(curr)) continue;
    isOuterBg[curr] = 1;
    data[curr * 4 + 3] = 0; // Set alpha = 0 (transparent)

    const x = curr % width;
    const y = (curr / width) | 0;

    if (x > 0 && !visited[curr - 1]) {
      visited[curr - 1] = 1;
      queue[tail++] = curr - 1;
    }
    if (x < width - 1 && !visited[curr + 1]) {
      visited[curr + 1] = 1;
      queue[tail++] = curr + 1;
    }
    if (y > 0 && !visited[curr - width]) {
      visited[curr - width] = 1;
      queue[tail++] = curr - width;
    }
    if (y < height - 1 && !visited[curr + width]) {
      visited[curr + width] = 1;
      queue[tail++] = curr + width;
    }
  }

  // Smooth anti-aliased transition for 1px boundary pixels next to removed outer background
  for (let y = 0; y < height; y++) {
    for (let x = 0; x < width; x++) {
      const pIdx = y * width + x;
      if (isOuterBg[pIdx]) continue;
      const hasBgNeighbor =
        (x > 0 && isOuterBg[pIdx - 1]) ||
        (x < width - 1 && isOuterBg[pIdx + 1]) ||
        (y > 0 && isOuterBg[pIdx - width]) ||
        (y < height - 1 && isOuterBg[pIdx + width]);
      if (hasBgNeighbor) {
        const i = pIdx * 4;
        const r = data[i];
        const g = data[i + 1];
        const b = data[i + 2];
        if (r >= 225 && g >= 225 && b >= 225) {
          const lum = (r + g + b) / 3;
          data[i + 3] = Math.max(0, Math.min(data[i + 3], Math.round((255 - lum) * 7)));
        }
      }
    }
  }

  ctx.putImageData(imgData, 0, 0);
}

/**
 * Processes an existing logo URL or dataURL to remove its outer white background via flood-fill
 * and exports it as a transparent image/png.
 */
export async function removeWhiteBackgroundFromImageUrl(
  imageSrc: string,
  maxSize = 280
): Promise<{ dataUrl: string; blob: Blob }> {
  return new Promise((resolve, reject) => {
    const img = new Image();
    img.crossOrigin = 'anonymous';
    img.onerror = () =>
      reject(new Error('Gagal memuat gambar logo untuk penghapusan latar putih.'));
    img.onload = () => {
      const canvas = document.createElement('canvas');
      const ctx = canvas.getContext('2d');
      if (!ctx) {
        reject(new Error('Browser tidak mendukung pemrosesan Canvas.'));
        return;
      }

      const ratio = Math.min(maxSize / img.width, maxSize / img.height, 1);
      const targetW = Math.max(1, Math.round(img.width * ratio));
      const targetH = Math.max(1, Math.round(img.height * ratio));

      canvas.width = targetW;
      canvas.height = targetH;
      ctx.clearRect(0, 0, targetW, targetH);
      ctx.drawImage(img, 0, 0, targetW, targetH);

      removeOuterWhiteBackgroundOnCanvas(ctx, targetW, targetH);

      const dataUrl = canvas.toDataURL('image/png');
      canvas.toBlob((blob) => {
        if (!blob) {
          reject(new Error('Gagal mengekspor logo PNG transparan.'));
          return;
        }
        resolve({ dataUrl, blob });
      }, 'image/png');
    };
    img.src = imageSrc;
  });
}

export async function compressImageFile(
  file: File,
  options: {
    maxWidth?: number;
    maxHeight?: number;
    quality?: number;
    squareCrop?: boolean;
    landscapeCrop?: boolean;
    removeWhiteBackground?: boolean;
  } = {}
): Promise<{ dataUrl: string; blob: Blob }> {
  const maxWidth = options.maxWidth ?? 360;
  const maxHeight = options.maxHeight ?? 480;
  const quality = options.quality ?? 0.78;

  return new Promise((resolve, reject) => {
    const reader = new FileReader();
    reader.onerror = () => reject(new Error('Gagal membaca file gambar.'));
    reader.onload = () => {
      const img = new Image();
      img.onerror = () => reject(new Error('Format gambar tidak valid.'));
      img.onload = () => {
        const canvas = document.createElement('canvas');
        const ctx = canvas.getContext('2d');
        if (!ctx) {
          reject(new Error('Browser tidak mendukung kompresi gambar.'));
          return;
        }

        let targetW = maxWidth;
        let targetH = maxHeight;
        let sx = 0;
        let sy = 0;
        let sWidth = img.width;
        let sHeight = img.height;

        if (options.squareCrop) {
          const ratio = Math.min(maxWidth / img.width, maxHeight / img.height, 1);
          targetW = Math.max(1, Math.round(img.width * ratio));
          targetH = Math.max(1, Math.round(img.height * ratio));
        } else if (options.landscapeCrop) {
          const desiredRatio = maxWidth / maxHeight;
          const imgRatio = img.width / img.height;
          if (imgRatio > desiredRatio) {
            sWidth = img.height * desiredRatio;
            sx = (img.width - sWidth) / 2;
          } else {
            sHeight = img.width / desiredRatio;
            sy = (img.height - sHeight) / 2;
          }
        } else {
          const desiredRatio = maxWidth / maxHeight;
          const imgRatio = img.width / img.height;
          if (imgRatio > desiredRatio) {
            sWidth = img.height * desiredRatio;
            sx = (img.width - sWidth) / 2;
          } else {
            sHeight = img.width / desiredRatio;
            sy = (img.height - sHeight) / 3;
          }
        }

        canvas.width = targetW;
        canvas.height = targetH;

        const usePng = Boolean(options.squareCrop || options.removeWhiteBackground);
        if (usePng) {
          ctx.clearRect(0, 0, targetW, targetH);
        } else {
          ctx.fillStyle = '#FFFFFF';
          ctx.fillRect(0, 0, targetW, targetH);
        }

        ctx.drawImage(img, sx, sy, sWidth, sHeight, 0, 0, targetW, targetH);

        if (options.removeWhiteBackground) {
          removeOuterWhiteBackgroundOnCanvas(ctx, targetW, targetH);
        }

        const mime = usePng ? 'image/png' : 'image/jpeg';
        const dataUrl = usePng ? canvas.toDataURL('image/png') : canvas.toDataURL(mime, quality);
        canvas.toBlob(
          (blob) => {
            if (!blob) {
              reject(new Error('Gagal mengompresi gambar.'));
              return;
            }
            resolve({ dataUrl, blob });
          },
          mime,
          usePng ? undefined : quality
        );
      };
      img.src = String(reader.result);
    };
    reader.readAsDataURL(file);
  });
}
