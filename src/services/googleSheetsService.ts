import {
  DEFAULT_ACADEMIC_YEAR,
  DEFAULT_ASPEK_KARAKTER,
  DEFAULT_HAMBATAN_CITA_CITA,
  DEFAULT_KARAKTER_SOSIAL_EMOSIONAL,
  DEFAULT_KONSENTRASI_LIST,
  DEFAULT_ROMBELS_SEED,
  DEFAULT_SCHOOL_SETTINGS,
  buildAcademicYearLabel,
  makeAcademicYearDocId,
  makeRombelDocId,
  makeRombelNormalizedKey,
  makeSemesterReportDocId,
  normalizeWhatsappNumber,
  slugifyKey,
  toSentenceCase,
  toTitleCase,
  type AcademicYear,
  type AppUser,
  type AspekKarakter,
  type ClassItem,
  type FormatPertemuan,
  type HambatanCitaCita,
  type KarakterSosialEmosional,
  type KategoriPendampingan,
  type KonsentrasiKeahlian,
  type MentoringLog,
  type RombelItem,
  type SchoolSettings,
  type SemesterReport,
  type SemesterType,
  type StatusAnalisis,
  type StatusKehadiranPertemuan,
  type StudentProfile,
} from '../types';
import {
  clearGasUrlFromStorage,
  fetchAllDataFromGas,
  pingGasEndpoint,
  postGasAction,
  resolveGasUrlFromQueryOrStorage,
  safeJsonParse,
  saveGasUrlToStorage,
  type GasPingResult,
} from './googleSheetsClient';
import {
  ensureLocalDemoSeeded,
  getLocalAcademicYears,
  getLocalKonsentrasi,
  getLocalMentoringLogs,
  getLocalReceipts,
  getLocalRombels,
  getLocalSchoolSettings,
  getLocalSemesterReports,
  getLocalStudents,
  getLocalUsers,
  subscribeLocalCollection,
  writeLocalCollection,
  type LocalReceiptRecord,
} from './localDemoStore';

export const ADMIN_EMAIL = 'admin@sekolah.sch.id';
export const BOOTSTRAPPED_ADMIN_EMAIL = ADMIN_EMAIL;

export type SyncState = 'idle' | 'loading' | 'saving' | 'synced' | 'error';

export interface SyncStatusInfo {
  state: SyncState;
  message: string;
  lastSyncedAt?: string;
  errorDetail?: string;
}

type StoreKey =
  | 'settings'
  | 'academicYears'
  | 'konsentrasi'
  | 'rombels'
  | 'students'
  | 'users'
  | 'mentoringLogs'
  | 'semesterReports';

interface SheetsMemoryStore {
  loaded: boolean;
  settings: SchoolSettings;
  academicYears: AcademicYear[];
  konsentrasi: KonsentrasiKeahlian[];
  rombels: RombelItem[];
  students: StudentProfile[];
  users: AppUser[];
  mentoringLogs: MentoringLog[];
  semesterReports: SemesterReport[];
}

const DEFAULT_FIRST_GURU_USER: AppUser = {
  id: 'usr_guru_demo',
  nama: 'Guru Wali Demo, S.Pd.',
  nip: '198501012010011001',
  role: 'guru',
  pin: '123456',
  rombels: ['X KC 1', 'X KC 2', 'X KL 1', 'X DPB 1', 'XI RPL 1'],
  nomorWa: '',
  whatsapp: '',
  email: 'guru.demo@sekolah.sch.id',
};

const initialUrlInfo = resolveGasUrlFromQueryOrStorage();
let activeGasUrl = initialUrlInfo.gasUrl;
export const wasAutoConnectedFromQuery = initialUrlInfo.autoConnectedFromQuery;

let syncStatus: SyncStatusInfo = activeGasUrl
  ? { state: 'loading', message: 'Menghubungkan Google Sheets...' }
  : { state: 'idle', message: 'Belum terhubung' };

const store: SheetsMemoryStore = {
  loaded: false,
  settings: { ...DEFAULT_SCHOOL_SETTINGS },
  academicYears: [DEFAULT_ACADEMIC_YEAR],
  konsentrasi: [...DEFAULT_KONSENTRASI_LIST],
  rombels: DEFAULT_ROMBELS_SEED.map((r) => ({ ...r })),
  students: [],
  users: [],
  mentoringLogs: [],
  semesterReports: [],
};

const storeListeners = new Map<StoreKey, Set<() => void>>();
const syncListeners = new Set<(info: SyncStatusInfo) => void>();
const urlListeners = new Set<(url: string) => void>();
let activeLoadPromise: Promise<void> | null = null;
let pendingSaveCount = 0;

function emitSyncStatus(next: SyncStatusInfo): void {
  syncStatus = next;
  syncListeners.forEach((cb) => {
    try {
      cb(syncStatus);
    } catch {
      // ignore listener error
    }
  });
}

function emitGasUrl(): void {
  urlListeners.forEach((cb) => {
    try {
      cb(activeGasUrl);
    } catch {
      // ignore listener error
    }
  });
}

function notifyStore(keys: StoreKey[]): void {
  keys.forEach((k) => {
    const subs = storeListeners.get(k);
    if (!subs) return;
    subs.forEach((cb) => {
      try {
        cb();
      } catch {
        // ignore listener error
      }
    });
  });
}

function subscribeStoreKey(key: StoreKey, cb: () => void): () => void {
  let set = storeListeners.get(key);
  if (!set) {
    set = new Set();
    storeListeners.set(key, set);
  }
  set.add(cb);
  return () => {
    set?.delete(cb);
  };
}

export function getCurrentGasUrl(): string {
  return activeGasUrl;
}

export function isGasConnected(): boolean {
  return Boolean(activeGasUrl);
}

export function getSyncStatus(): SyncStatusInfo {
  return syncStatus;
}

export function subscribeSyncStatus(cb: (info: SyncStatusInfo) => void): () => void {
  syncListeners.add(cb);
  cb(syncStatus);
  return () => {
    syncListeners.delete(cb);
  };
}

export function subscribeGasUrl(cb: (url: string) => void): () => void {
  urlListeners.add(cb);
  cb(activeGasUrl);
  return () => {
    urlListeners.delete(cb);
  };
}

function sanitizeString(value: string | undefined | null, maxLen: number): string {
  return String(value ?? '').trim().slice(0, maxLen);
}

function makeDocId(prefix: string): string {
  const rand = Math.random().toString(36).slice(2, 8);
  return `${prefix}_${Date.now()}_${rand}`;
}

export function makeNisReceiptKey(nis: string, tahunAjaranId?: string): string {
  const cleanNis = slugifyKey(nis, 36);
  if (!cleanNis) return '';
  if (tahunAjaranId) {
    const cleanYear = slugifyKey(tahunAjaranId, 28);
    if (cleanYear) return `nis_${cleanYear}__${cleanNis}`;
  }
  return `nis_${cleanNis}`;
}

export function makeClassNameReceiptKey(
  kelas: string,
  namaLengkap: string,
  tahunAjaranId?: string
): string {
  const k = slugifyKey(kelas, 26);
  const n = slugifyKey(namaLengkap, 46);
  if (!k || !n) return '';
  if (tahunAjaranId) {
    const y = slugifyKey(tahunAjaranId, 24);
    if (y) return `cls_${y}__${k}__${n}`.slice(0, 120);
  }
  return `cls_${k}__${n}`.slice(0, 120);
}

function parseBooleanValue(val: unknown, fallback = false): boolean {
  if (typeof val === 'boolean') return val;
  if (typeof val === 'string') {
    const low = val.trim().toLowerCase();
    if (low === 'true' || low === '1' || low === 'ya') return true;
    if (low === 'false' || low === '0' || low === 'tidak') return false;
  }
  if (typeof val === 'number') return val !== 0;
  return fallback;
}

function sanitizeHambatanCitaCita(raw?: HambatanCitaCita | unknown): HambatanCitaCita {
  const parsed = safeJsonParse<Partial<HambatanCitaCita>>(raw, DEFAULT_HAMBATAN_CITA_CITA);
  const src = parsed && typeof parsed === 'object' ? parsed : DEFAULT_HAMBATAN_CITA_CITA;
  const cleanItem = (item?: { status?: string; keterangan?: string }) => {
    const status = item?.status === 'Ada' ? ('Ada' as const) : ('Tidak' as const);
    return {
      status,
      keterangan: status === 'Ada' ? sanitizeString(toSentenceCase(item?.keterangan || ''), 200) : '',
    };
  };
  return {
    akademik: cleanItem(src.akademik),
    keluarga: cleanItem(src.keluarga),
    finansial: cleanItem(src.finansial),
    lainnya: cleanItem(src.lainnya),
  };
}

function sanitizeKarakterSosialEmosional(
  raw?: KarakterSosialEmosional | unknown
): KarakterSosialEmosional {
  const parsed = safeJsonParse<Partial<KarakterSosialEmosional>>(
    raw,
    DEFAULT_KARAKTER_SOSIAL_EMOSIONAL
  );
  const allowed = [
    'Sangat Sesuai / Sering',
    'Cukup Sesuai / Kadang-kadang',
    'Perlu Pendampingan / Jarang',
  ] as const;
  const pick = (val: unknown) =>
    allowed.includes(val as (typeof allowed)[number])
      ? (val as (typeof allowed)[number])
      : ('Cukup Sesuai / Kadang-kadang' as const);
  const src = parsed && typeof parsed === 'object' ? parsed : DEFAULT_KARAKTER_SOSIAL_EMOSIONAL;
  return {
    disiplinTanggungJawab: pick(src.disiplinTanggungJawab),
    kerjasamaEmpati: pick(src.kerjasamaEmpati),
    pengelolaanEmosi: pick(src.pengelolaanEmosi),
    refleksiDiri: sanitizeString(toSentenceCase(src.refleksiDiri || ''), 600),
  };
}

function sanitizeAspekKarakter(raw?: unknown): AspekKarakter {
  const parsed = safeJsonParse<Partial<AspekKarakter>>(raw, DEFAULT_ASPEK_KARAKTER);
  const allowed = ['Baik', 'Cukup', 'Bimbingan'] as const;
  const pick = (v: unknown) =>
    allowed.includes(v as (typeof allowed)[number]) ? (v as (typeof allowed)[number]) : 'Baik';
  return {
    disiplin: pick(parsed?.disiplin),
    tanggungJawab: pick(parsed?.tanggungJawab),
    kerjaSama: pick(parsed?.kerjaSama),
    sikapSantun: pick(parsed?.sikapSantun),
  };
}

function normalizeSchoolSettingsFromRaw(data: Record<string, unknown>): SchoolSettings {
  const classesRaw = safeJsonParse<ClassItem[]>(data.classes, DEFAULT_SCHOOL_SETTINGS.classes);
  return {
    ...DEFAULT_SCHOOL_SETTINGS,
    ...(data as Partial<SchoolSettings>),
    headerLine1:
      typeof data.headerLine1 === 'string' && data.headerLine1
        ? data.headerLine1
        : DEFAULT_SCHOOL_SETTINGS.headerLine1,
    headerLine2:
      typeof data.headerLine2 === 'string' && data.headerLine2
        ? data.headerLine2
        : DEFAULT_SCHOOL_SETTINGS.headerLine2,
    schoolName:
      typeof data.schoolName === 'string' && data.schoolName
        ? data.schoolName
        : DEFAULT_SCHOOL_SETTINGS.schoolName,
    schoolAddress:
      typeof data.schoolAddress === 'string' && data.schoolAddress
        ? data.schoolAddress
        : DEFAULT_SCHOOL_SETTINGS.schoolAddress,
    schoolContactLine:
      typeof data.schoolContactLine === 'string'
        ? data.schoolContactLine
        : DEFAULT_SCHOOL_SETTINGS.schoolContactLine || '',
    headerBannerUrl: typeof data.headerBannerUrl === 'string' ? data.headerBannerUrl : '',
    welcomeImageUrl: typeof data.welcomeImageUrl === 'string' ? data.welcomeImageUrl : '',
    logoUrl: typeof data.logoUrl === 'string' ? data.logoUrl : '',
    adminPin:
      typeof data.adminPin === 'string' && data.adminPin.trim().length >= 4
        ? data.adminPin.trim()
        : DEFAULT_SCHOOL_SETTINGS.adminPin || '123456',
    adminWa:
      typeof data.adminWa === 'string'
        ? normalizeWhatsappNumber(data.adminWa)
        : DEFAULT_SCHOOL_SETTINGS.adminWa || '',
    supervisiPin:
      typeof data.supervisiPin === 'string'
        ? data.supervisiPin.trim()
        : DEFAULT_SCHOOL_SETTINGS.supervisiPin || '123456',
    headmasterName:
      typeof data.headmasterName === 'string'
        ? data.headmasterName
        : DEFAULT_SCHOOL_SETTINGS.headmasterName || '',
    headmasterNip: typeof data.headmasterNip === 'string' ? data.headmasterNip : '',
    activeAcademicYearId:
      typeof data.activeAcademicYearId === 'string' && data.activeAcademicYearId
        ? data.activeAcademicYearId
        : DEFAULT_SCHOOL_SETTINGS.activeAcademicYearId,
    activeAcademicYearLabel:
      typeof data.activeAcademicYearLabel === 'string' && data.activeAcademicYearLabel
        ? data.activeAcademicYearLabel
        : typeof data.academicYear === 'string' && data.academicYear
          ? data.academicYear
          : DEFAULT_SCHOOL_SETTINGS.activeAcademicYearLabel,
    academicYear:
      typeof data.academicYear === 'string' && data.academicYear
        ? data.academicYear
        : typeof data.activeAcademicYearLabel === 'string' && data.activeAcademicYearLabel
          ? data.activeAcademicYearLabel
          : DEFAULT_SCHOOL_SETTINGS.academicYear,
    classes: Array.isArray(classesRaw) ? classesRaw : DEFAULT_SCHOOL_SETTINGS.classes,
  };
}

function mapAppUserRecord(raw: Record<string, unknown>): AppUser {
  const rombelsParsed = safeJsonParse<string[]>(raw.rombels, []);
  const normalizedWa = normalizeWhatsappNumber(String(raw.nomorWa || raw.whatsapp || ''));
  return {
    id: String(raw.id || makeDocId('usr')),
    nama: String(raw.nama || ''),
    nip: String(raw.nip || ''),
    role: raw.role === 'admin' ? 'admin' : 'guru',
    pin: String(raw.pin || ''),
    rombels: Array.isArray(rombelsParsed) ? rombelsParsed.map((r) => String(r)) : [],
    nomorWa: normalizedWa,
    whatsapp: normalizedWa,
    email: String(raw.email || ''),
    createdAt: raw.createdAt,
    updatedAt: raw.updatedAt,
  };
}

function mapStudentRecord(raw: Record<string, unknown>): StudentProfile {
  const fasilitasParsed = safeJsonParse<string[]>(raw.fasilitasBelajar, []);
  return {
    id: String(raw.id || makeDocId('std')),
    tahunAjaranId: String(raw.tahunAjaranId || DEFAULT_ACADEMIC_YEAR.id),
    tahunAjaranLabel: String(raw.tahunAjaranLabel || DEFAULT_ACADEMIC_YEAR.label),
    rombelId: String(raw.rombelId || ''),
    namaLengkap: String(raw.namaLengkap || ''),
    nis: String(raw.nis || ''),
    ...(raw.jenisKelamin === 'Laki-laki' || raw.jenisKelamin === 'Perempuan'
      ? { jenisKelamin: raw.jenisKelamin }
      : {}),
    kelas: String(raw.kelas || ''),
    konsentrasiKeahlian: String(raw.konsentrasiKeahlian || ''),
    tempatLahir: String(raw.tempatLahir || ''),
    tanggalLahir: String(raw.tanggalLahir || ''),
    noHpSiswa: String(raw.noHpSiswa || ''),
    alamat: String(raw.alamat || ''),
    namaAyah: String(raw.namaAyah || ''),
    namaIbu: String(raw.namaIbu || ''),
    pekerjaanOrtu: String(raw.pekerjaanOrtu || ''),
    noHpWali: String(raw.noHpWali || ''),
    tinggalBersama: (raw.tinggalBersama as StudentProfile['tinggalBersama']) || 'Orang Tua Kandung',
    transportasi: (raw.transportasi as StudentProfile['transportasi']) || 'Diantar Orang Tua',
    gayaBelajar: (raw.gayaBelajar as StudentProfile['gayaBelajar']) || 'Visual',
    mapelDiminati: String(raw.mapelDiminati || ''),
    alasanMapelDiminati: String(raw.alasanMapelDiminati || ''),
    mapelSulit: String(raw.mapelSulit || ''),
    kendalaMapelSulit: String(raw.kendalaMapelSulit || ''),
    fasilitasBelajar: Array.isArray(fasilitasParsed) ? fasilitasParsed.map((x) => String(x)) : [],
    waktuBelajar: String(raw.waktuBelajar || ''),
    kondisiKesehatan: String(raw.kondisiKesehatan || 'Normal dan sehat'),
    hobiKeterampilan: String(raw.hobiKeterampilan || ''),
    ekstrakurikuler: String(raw.ekstrakurikuler || ''),
    prestasi: String(raw.prestasi || ''),
    rencanaBmw:
      (raw.rencanaBmw as StudentProfile['rencanaBmw']) ||
      'Bekerja di Industri / Perusahaan / Klinik',
    citaCita: String(raw.citaCita || ''),
    hambatanCitaCita: sanitizeHambatanCitaCita(raw.hambatanCitaCita),
    karakterSosialEmosional: sanitizeKarakterSosialEmosional(raw.karakterSosialEmosional),
    targetHarapan: String(raw.targetHarapan || ''),
    photoUrl: String(raw.photoUrl || ''),
    kategoriPendampingan:
      (raw.kategoriPendampingan as KategoriPendampingan) || 'Pendampingan Reguler',
    catatanTindakLanjut: String(raw.catatanTindakLanjut || ''),
    aspekKarakter: sanitizeAspekKarakter(raw.aspekKarakter),
    statusAnalisis: (raw.statusAnalisis as StatusAnalisis) || 'Belum Dianalisis',
    guruWaliId: String(raw.guruWaliId || ''),
    guruWaliName: String(raw.guruWaliName || ''),
    guruWaliNip: String(raw.guruWaliNip || ''),
    createdAt: raw.createdAt,
    updatedAt: raw.updatedAt,
  };
}

function mapMentoringLogRecord(raw: Record<string, unknown>): MentoringLog {
  return {
    id: String(raw.id || makeDocId('mlog')),
    tahunAjaranId: String(raw.tahunAjaranId || DEFAULT_ACADEMIC_YEAR.id),
    tahunAjaranLabel: String(raw.tahunAjaranLabel || DEFAULT_ACADEMIC_YEAR.label),
    guruWaliId: String(raw.guruWaliId || ''),
    guruWaliName: String(raw.guruWaliName || ''),
    kelas: String(raw.kelas || ''),
    studentId: String(raw.studentId || ''),
    studentName: String(raw.studentName || ''),
    tanggalPertemuan: String(raw.tanggalPertemuan || ''),
    formatPertemuan: raw.formatPertemuan === 'Kelompok' ? 'Kelompok' : 'Individu',
    topikMasalah: String(raw.topikMasalah || ''),
    tindakLanjut: String(raw.tindakLanjut || ''),
    statusKehadiran: (raw.statusKehadiran as StatusKehadiranPertemuan) || 'Hadir',
    keterangan: String(raw.keterangan || ''),
    createdAt: raw.createdAt,
    updatedAt: raw.updatedAt,
  };
}

function mapSemesterReportRecord(raw: Record<string, unknown>): SemesterReport {
  return {
    id: String(raw.id || makeDocId('sr')),
    tahunAjaranId: String(raw.tahunAjaranId || DEFAULT_ACADEMIC_YEAR.id),
    tahunAjaranLabel: String(raw.tahunAjaranLabel || DEFAULT_ACADEMIC_YEAR.label),
    guruWaliId: String(raw.guruWaliId || ''),
    guruWaliName: String(raw.guruWaliName || ''),
    guruWaliNip: String(raw.guruWaliNip || ''),
    kelasScope: String(raw.kelasScope || 'ALL'),
    semester: raw.semester === 'Genap' ? 'Genap' : 'Ganjil',
    ringkasanTemuanUmum: String(raw.ringkasanTemuanUmum || ''),
    rekomendasiTindakLanjut: String(raw.rekomendasiTindakLanjut || ''),
    tanggalLaporan: String(raw.tanggalLaporan || ''),
    approved: parseBooleanValue(raw.approved, false),
    approvedAt: raw.approvedAt ? String(raw.approvedAt) : undefined,
    approvedBy: raw.approvedBy ? String(raw.approvedBy) : undefined,
    approvedByNip: raw.approvedByNip ? String(raw.approvedByNip) : undefined,
    supervisionNote: raw.supervisionNote ? String(raw.supervisionNote) : undefined,
    createdAt: raw.createdAt,
    updatedAt: raw.updatedAt,
  };
}

function buildConfigPayload(
  settings: SchoolSettings,
  academicYears: AcademicYear[],
  konsentrasi: KonsentrasiKeahlian[],
  rombels: RombelItem[]
): Record<string, unknown> {
  return {
    ...settings,
    academicYears,
    konsentrasiKeahlian: konsentrasi,
    rombels,
    updatedAt: new Date().toISOString(),
  };
}

async function runGasWrite<T>(label: string, fn: () => Promise<T>): Promise<T> {
  pendingSaveCount += 1;
  emitSyncStatus({
    state: 'saving',
    message: label || 'Menyimpan ke Google Sheets...',
    lastSyncedAt: syncStatus.lastSyncedAt,
  });
  try {
    const result = await fn();
    pendingSaveCount = Math.max(0, pendingSaveCount - 1);
    if (pendingSaveCount === 0) {
      emitSyncStatus({
        state: 'synced',
        message: 'Tersinkronisasi',
        lastSyncedAt: new Date().toISOString(),
      });
    }
    return result;
  } catch (err) {
    pendingSaveCount = Math.max(0, pendingSaveCount - 1);
    const msg = err instanceof Error ? err.message : 'Gagal menyimpan ke Google Sheets.';
    emitSyncStatus({
      state: 'error',
      message: 'Gagal sinkronisasi',
      lastSyncedAt: syncStatus.lastSyncedAt,
      errorDetail: msg,
    });
    throw err;
  }
}

async function persistFullConfigToGas(): Promise<void> {
  if (!activeGasUrl) return;
  const payload = buildConfigPayload(
    store.settings,
    store.academicYears,
    store.konsentrasi,
    store.rombels
  );
  await postGasAction(activeGasUrl, {
    action: 'saveConfig',
    data: payload,
  });
}

export async function loadAllDataFromGas(forceReload = false): Promise<void> {
  if (!activeGasUrl) {
    ensureLocalDemoSeeded();
    return;
  }
  if (store.loaded && !forceReload && !activeLoadPromise) {
    return;
  }
  if (activeLoadPromise && !forceReload) {
    return activeLoadPromise;
  }

  activeLoadPromise = (async () => {
    emitSyncStatus({
      state: 'loading',
      message: 'Memuat data Google Sheets...',
      lastSyncedAt: syncStatus.lastSyncedAt,
    });
    try {
      const data = await fetchAllDataFromGas(activeGasUrl);
      const rawConfig = data.config || {};
      const isBrandNewSheet =
        !rawConfig.schoolName &&
        data.guruWali.length === 0 &&
        data.siswa.length === 0 &&
        data.logPertemuan.length === 0;

      const parsedSettings = normalizeSchoolSettingsFromRaw(rawConfig);
      const rawYears = safeJsonParse<AcademicYear[]>(
        data.academicYears ?? rawConfig.academicYears,
        []
      );
      const rawKk = safeJsonParse<KonsentrasiKeahlian[]>(
        data.konsentrasiKeahlian ?? rawConfig.konsentrasiKeahlian,
        []
      );
      const rawRombels = safeJsonParse<RombelItem[]>(data.rombels ?? rawConfig.rombels, []);

      store.settings = parsedSettings;
      store.academicYears =
        Array.isArray(rawYears) && rawYears.length > 0
          ? rawYears.map((y) => ({
              ...y,
              isActive: parseBooleanValue(y.isActive, false),
            }))
          : [DEFAULT_ACADEMIC_YEAR];
      store.konsentrasi =
        Array.isArray(rawKk) && rawKk.length > 0 ? rawKk : [...DEFAULT_KONSENTRASI_LIST];
      store.rombels =
        Array.isArray(rawRombels) && rawRombels.length > 0
          ? rawRombels.map((r) => ({
              ...r,
              isActive: parseBooleanValue(r.isActive, true),
            }))
          : DEFAULT_ROMBELS_SEED.map((r) => ({
              ...r,
              guruWaliId: isBrandNewSheet ? DEFAULT_FIRST_GURU_USER.id : r.guruWaliId || '',
              guruWaliName: isBrandNewSheet ? DEFAULT_FIRST_GURU_USER.nama : r.guruWaliName || '',
            }));

      store.users = data.guruWali.map(mapAppUserRecord);
      store.students = data.siswa.map(mapStudentRecord);
      store.mentoringLogs = data.logPertemuan
        .map(mapMentoringLogRecord)
        .sort((a, b) => (b.tanggalPertemuan || '').localeCompare(a.tanggalPertemuan || ''));
      store.semesterReports = data.laporanSemester.map(mapSemesterReportRecord);
      store.loaded = true;

      if (isBrandNewSheet) {
        const nowIso = new Date().toISOString();
        const seededGuru: AppUser = {
          ...DEFAULT_FIRST_GURU_USER,
          createdAt: nowIso,
          updatedAt: nowIso,
        };
        store.users = [seededGuru];
        // Best-effort initial seed on fresh Google Sheet
        try {
          await persistFullConfigToGas();
          await postGasAction(activeGasUrl, {
            action: 'upsertRecord',
            sheetName: 'GuruWali',
            idField: 'id',
            record: seededGuru as unknown as Record<string, unknown>,
          });
        } catch {
          // Non-fatal if user sheet is read-only or delayed
        }
      }

      notifyStore([
        'settings',
        'academicYears',
        'konsentrasi',
        'rombels',
        'users',
        'students',
        'mentoringLogs',
        'semesterReports',
      ]);

      emitSyncStatus({
        state: 'synced',
        message: 'Tersinkronisasi',
        lastSyncedAt: new Date().toISOString(),
      });
    } catch (err) {
      const msg = err instanceof Error ? err.message : 'Gagal memuat data Google Sheets.';
      emitSyncStatus({
        state: 'error',
        message: 'Gagal memuat Google Sheets',
        errorDetail: msg,
      });
      throw err;
    } finally {
      activeLoadPromise = null;
    }
  })();

  return activeLoadPromise;
}

export async function connectToGoogleSheets(rawUrl: string): Promise<GasPingResult> {
  const cleanUrl = rawUrl.trim();
  emitSyncStatus({
    state: 'loading',
    message: 'Menguji koneksi Google Sheets...',
  });
  const ping = await pingGasEndpoint(cleanUrl);
  if (!ping.connected) {
    emitSyncStatus({
      state: 'error',
      message: 'Koneksi gagal',
      errorDetail: ping.message,
    });
    return ping;
  }

  saveGasUrlToStorage(cleanUrl);
  activeGasUrl = cleanUrl;
  store.loaded = false;
  emitGasUrl();

  await loadAllDataFromGas(true);
  return ping;
}

export function disconnectGoogleSheets(): void {
  clearGasUrlFromStorage();
  activeGasUrl = '';
  store.loaded = false;
  ensureLocalDemoSeeded();
  emitGasUrl();
  emitSyncStatus({
    state: 'idle',
    message: 'Koneksi diputus',
  });
  notifyStore([
    'settings',
    'academicYears',
    'konsentrasi',
    'rombels',
    'users',
    'students',
    'mentoringLogs',
    'semesterReports',
  ]);
}

export async function refreshFromGoogleSheets(): Promise<void> {
  if (!activeGasUrl) return;
  await loadAllDataFromGas(true);
}

// =========================================================================
// SCHOOL SETTINGS
// =========================================================================
export function subscribeSchoolSettings(
  onChange: (settings: SchoolSettings, existsInDb: boolean) => void
): () => void {
  if (!activeGasUrl) {
    return subscribeLocalCollection('settings', DEFAULT_SCHOOL_SETTINGS, () => {
      onChange(getLocalSchoolSettings(), true);
    });
  }
  const emit = () => onChange(store.settings, true);
  const unsub = subscribeStoreKey('settings', emit);
  emit();
  void loadAllDataFromGas().catch(() => undefined);
  return unsub;
}

export async function saveSchoolSettings(settings: SchoolSettings): Promise<void> {
  const activeLabel = sanitizeString(
    settings.activeAcademicYearLabel || settings.academicYear || DEFAULT_ACADEMIC_YEAR.label,
    60
  );
  const cleanAdminPin = sanitizeString(
    (settings.adminPin || DEFAULT_SCHOOL_SETTINGS.adminPin || '123456').trim() || '123456',
    20
  );
  const cleanAdminWa = sanitizeString(
    normalizeWhatsappNumber(settings.adminWa ?? DEFAULT_SCHOOL_SETTINGS.adminWa ?? ''),
    30
  );
  const cleanSupervisiPin = sanitizeString((settings.supervisiPin ?? '').trim(), 20);
  const basePayload: SchoolSettings = {
    headerLine1: sanitizeString(settings.headerLine1, 120),
    headerLine2: sanitizeString(settings.headerLine2, 120),
    schoolName: sanitizeString(settings.schoolName || DEFAULT_SCHOOL_SETTINGS.schoolName, 120),
    schoolAddress: sanitizeString(settings.schoolAddress, 240),
    schoolContactLine: sanitizeString(settings.schoolContactLine ?? '', 240),
    kopBorderStyle: settings.kopBorderStyle,
    reportLayout: settings.reportLayout,
    logoUrl: (settings.logoUrl || '').slice(0, 48000),
    welcomeImageUrl: (settings.welcomeImageUrl || '').slice(0, 48000),
    headerBannerUrl: (settings.headerBannerUrl || '').slice(0, 48000),
    academicYear: activeLabel,
    activeAcademicYearId: sanitizeString(
      settings.activeAcademicYearId || DEFAULT_ACADEMIC_YEAR.id,
      128
    ),
    activeAcademicYearLabel: activeLabel,
    signatureCity: sanitizeString(
      settings.signatureCity || DEFAULT_SCHOOL_SETTINGS.signatureCity || 'Kota/Kabupaten',
      80
    ),
    whatsappGuruWali: sanitizeString(normalizeWhatsappNumber(settings.whatsappGuruWali), 30),
    adminPin: cleanAdminPin.length >= 4 ? cleanAdminPin : '123456',
    adminWa: cleanAdminWa,
    supervisiPin: cleanSupervisiPin.length >= 4 ? cleanSupervisiPin : '',
    headmasterName: sanitizeString(settings.headmasterName ?? '', 120),
    headmasterNip: sanitizeString(settings.headmasterNip ?? '', 50),
    classes: (settings.classes || []).slice(0, 60).map((c) => ({
      id: sanitizeString(c.id || makeDocId('cls'), 60),
      kelas: sanitizeString(c.kelas, 40),
      konsentrasiKeahlian: sanitizeString(c.konsentrasiKeahlian, 120),
    })),
    updatedAt: new Date().toISOString(),
  };

  if (!activeGasUrl) {
    writeLocalCollection('settings', basePayload);
    return;
  }

  await runGasWrite('Menyimpan konfigurasi sekolah ke Google Sheets...', async () => {
    const nextConfig = buildConfigPayload(
      basePayload,
      store.academicYears,
      store.konsentrasi,
      store.rombels
    );
    await postGasAction(activeGasUrl, {
      action: 'saveConfig',
      data: nextConfig,
    });
    store.settings = basePayload;
    notifyStore(['settings']);
  });
}

export async function updateSchoolClasses(classes: ClassItem[]): Promise<void> {
  const cleanClasses = classes.slice(0, 60).map((c) => ({
    id: sanitizeString(c.id || makeDocId('cls'), 60),
    kelas: sanitizeString(c.kelas, 40),
    konsentrasiKeahlian: sanitizeString(c.konsentrasiKeahlian, 120),
  }));
  const current = activeGasUrl ? store.settings : getLocalSchoolSettings();
  await saveSchoolSettings({ ...current, classes: cleanClasses });
}

export async function updateAcademicYear(academicYear: string): Promise<void> {
  const cleanYear = sanitizeString(academicYear, 60);
  if (!cleanYear) {
    throw new Error('Tahun ajaran tidak boleh kosong.');
  }
  const current = activeGasUrl ? store.settings : getLocalSchoolSettings();
  await saveSchoolSettings({ ...current, academicYear: cleanYear });
}

// =========================================================================
// ACADEMIC YEARS (MULTI-TAHUN AJARAN PERMANEN)
// =========================================================================
export function subscribeAcademicYears(
  onChange: (years: AcademicYear[]) => void
): () => void {
  if (!activeGasUrl) {
    return subscribeLocalCollection('academicYears', [DEFAULT_ACADEMIC_YEAR], () => {
      onChange(getLocalAcademicYears());
    });
  }
  const emit = () =>
    onChange([...store.academicYears].sort((a, b) => (b.tahun || '').localeCompare(a.tahun || '')));
  const unsub = subscribeStoreKey('academicYears', emit);
  emit();
  return unsub;
}

export async function createAcademicYear(input: {
  tahun: string;
  semester: SemesterType;
  label?: string;
  activateImmediately?: boolean;
}): Promise<AcademicYear> {
  const tahun = sanitizeString(input.tahun, 20);
  const semester = input.semester;
  const label = sanitizeString(input.label || buildAcademicYearLabel(tahun, semester), 60);
  const yearId = makeAcademicYearDocId(tahun, semester);

  const existing = activeGasUrl ? store.academicYears : getLocalAcademicYears();
  if (existing.some((y) => y.id === yearId)) {
    throw new Error(`Tahun Ajaran "${label}" sudah terdaftar di database.`);
  }

  const shouldActivate = Boolean(input.activateImmediately);
  const nowIso = new Date().toISOString();
  const newYear: AcademicYear = {
    id: yearId,
    tahun,
    semester,
    label,
    isActive: shouldActivate,
    createdAt: nowIso,
    updatedAt: nowIso,
  };
  const nextYears = shouldActivate
    ? [...existing.map((y) => ({ ...y, isActive: false, updatedAt: nowIso })), newYear]
    : [...existing, newYear];

  if (!activeGasUrl) {
    writeLocalCollection('academicYears', nextYears);
    if (shouldActivate) {
      const currentSettings = getLocalSchoolSettings();
      await saveSchoolSettings({
        ...currentSettings,
        academicYear: label,
        activeAcademicYearId: yearId,
        activeAcademicYearLabel: label,
      });
    }
    return newYear;
  }

  return runGasWrite('Menyimpan Tahun Ajaran ke Google Sheets...', async () => {
    const nextSettings = shouldActivate
      ? {
          ...store.settings,
          academicYear: label,
          activeAcademicYearId: yearId,
          activeAcademicYearLabel: label,
          updatedAt: nowIso,
        }
      : store.settings;

    await postGasAction(activeGasUrl, {
      action: 'saveConfig',
      data: buildConfigPayload(nextSettings, nextYears, store.konsentrasi, store.rombels),
    });

    store.academicYears = nextYears;
    store.settings = nextSettings;
    notifyStore(shouldActivate ? ['academicYears', 'settings'] : ['academicYears']);
    return newYear;
  });
}

export async function updateAcademicYearDoc(
  yearId: string,
  input: { tahun: string; semester: SemesterType; label?: string }
): Promise<void> {
  const tahun = sanitizeString(input.tahun, 20);
  const semester = input.semester;
  const label = sanitizeString(input.label || buildAcademicYearLabel(tahun, semester), 60);

  const existing = activeGasUrl ? store.academicYears : getLocalAcademicYears();
  const target = existing.find((y) => y.id === yearId);
  if (!target) {
    throw new Error('Dokumen Tahun Ajaran tidak ditemukan.');
  }

  const nowIso = new Date().toISOString();
  const nextYears = existing.map((y) =>
    y.id === yearId ? { ...y, tahun, semester, label, updatedAt: nowIso } : y
  );

  if (!activeGasUrl) {
    writeLocalCollection('academicYears', nextYears);
    if (target.isActive) {
      const currentSettings = getLocalSchoolSettings();
      await saveSchoolSettings({
        ...currentSettings,
        academicYear: label,
        activeAcademicYearId: yearId,
        activeAcademicYearLabel: label,
      });
    }
    return;
  }

  await runGasWrite('Memperbarui Tahun Ajaran di Google Sheets...', async () => {
    const nextSettings = target.isActive
      ? {
          ...store.settings,
          academicYear: label,
          activeAcademicYearId: yearId,
          activeAcademicYearLabel: label,
          updatedAt: nowIso,
        }
      : store.settings;

    await postGasAction(activeGasUrl, {
      action: 'saveConfig',
      data: buildConfigPayload(nextSettings, nextYears, store.konsentrasi, store.rombels),
    });

    store.academicYears = nextYears;
    store.settings = nextSettings;
    notifyStore(target.isActive ? ['academicYears', 'settings'] : ['academicYears']);
  });
}

export async function setActiveAcademicYear(yearId: string): Promise<void> {
  const existing = activeGasUrl ? store.academicYears : getLocalAcademicYears();
  const target = existing.find((y) => y.id === yearId);
  if (!target) {
    throw new Error('Tahun Ajaran tujuan tidak ditemukan.');
  }
  const nowIso = new Date().toISOString();
  const nextYears = existing.map((y) => ({
    ...y,
    isActive: y.id === yearId,
    updatedAt: y.id === yearId || y.isActive ? nowIso : y.updatedAt,
  }));

  if (!activeGasUrl) {
    writeLocalCollection('academicYears', nextYears);
    const currentSettings = getLocalSchoolSettings();
    await saveSchoolSettings({
      ...currentSettings,
      academicYear: target.label,
      activeAcademicYearId: yearId,
      activeAcademicYearLabel: target.label,
    });
    return;
  }

  await runGasWrite('Mengaktifkan Tahun Ajaran di Google Sheets...', async () => {
    const nextSettings: SchoolSettings = {
      ...store.settings,
      academicYear: target.label,
      activeAcademicYearId: yearId,
      activeAcademicYearLabel: target.label,
      updatedAt: nowIso,
    };

    await postGasAction(activeGasUrl, {
      action: 'saveConfig',
      data: buildConfigPayload(nextSettings, nextYears, store.konsentrasi, store.rombels),
    });

    store.academicYears = nextYears;
    store.settings = nextSettings;
    notifyStore(['academicYears', 'settings']);
  });
}

// =========================================================================
// KONSENTRASI KEAHLIAN (DIKELOLA ADMIN)
// =========================================================================
export function subscribeKonsentrasiKeahlian(
  onChange: (items: KonsentrasiKeahlian[]) => void
): () => void {
  if (!activeGasUrl) {
    return subscribeLocalCollection('konsentrasi', DEFAULT_KONSENTRASI_LIST, () => {
      onChange(getLocalKonsentrasi());
    });
  }
  const emit = () =>
    onChange([...store.konsentrasi].sort((a, b) => (a.nama || '').localeCompare(b.nama || '')));
  const unsub = subscribeStoreKey('konsentrasi', emit);
  emit();
  return unsub;
}

export async function saveKonsentrasiKeahlian(
  input: { nama: string; kode: string },
  existingId?: string
): Promise<void> {
  const nama = sanitizeString(input.nama, 120);
  const kode = sanitizeString(input.kode, 20).toUpperCase();
  if (nama.length < 2) {
    throw new Error('Nama Konsentrasi Keahlian minimal 2 karakter.');
  }

  const kkId =
    existingId || `kk_${slugifyKey(kode || nama, 36)}_${Date.now().toString(36).slice(-4)}`;
  const existingAll = activeGasUrl ? store.konsentrasi : getLocalKonsentrasi();
  const duplicate = existingAll.find(
    (d) =>
      d.id !== existingId && String(d.nama || '').trim().toLowerCase() === nama.toLowerCase()
  );
  if (duplicate) {
    throw new Error(`Konsentrasi Keahlian "${nama}" sudah ada.`);
  }

  const nowIso = new Date().toISOString();
  const nextList = existingId
    ? existingAll.map((d) => (d.id === existingId ? { ...d, nama, kode, updatedAt: nowIso } : d))
    : [...existingAll, { id: kkId, nama, kode, createdAt: nowIso, updatedAt: nowIso }];

  if (!activeGasUrl) {
    writeLocalCollection('konsentrasi', nextList);
    return;
  }

  await runGasWrite('Menyimpan Konsentrasi Keahlian ke Google Sheets...', async () => {
    await postGasAction(activeGasUrl, {
      action: 'saveConfig',
      data: buildConfigPayload(store.settings, store.academicYears, nextList, store.rombels),
    });
    store.konsentrasi = nextList;
    notifyStore(['konsentrasi']);
  });
}

export async function deleteKonsentrasiKeahlian(kkId: string): Promise<void> {
  if (!activeGasUrl) {
    const nextList = getLocalKonsentrasi().filter((d) => d.id !== kkId);
    writeLocalCollection('konsentrasi', nextList);
    return;
  }

  const nextList = store.konsentrasi.filter((d) => d.id !== kkId);
  await runGasWrite('Menghapus Konsentrasi Keahlian dari Google Sheets...', async () => {
    await postGasAction(activeGasUrl, {
      action: 'saveConfig',
      data: buildConfigPayload(store.settings, store.academicYears, nextList, store.rombels),
    });
    store.konsentrasi = nextList;
    notifyStore(['konsentrasi']);
  });
}

// =========================================================================
// ROMBELS (BERSAMA LINTAS GURU WALI, ANTI-DUPLIKAT)
// =========================================================================
export function subscribeRombels(onChange: (rombels: RombelItem[]) => void): () => void {
  if (!activeGasUrl) {
    return subscribeLocalCollection('rombels', [], () => {
      onChange(getLocalRombels());
    });
  }
  const emit = () =>
    onChange(
      [...store.rombels].sort((a, b) => (a.namaKelas || '').localeCompare(b.namaKelas || ''))
    );
  const unsub = subscribeStoreKey('rombels', emit);
  emit();
  return unsub;
}

export async function createRombelAntiDuplicate(input: {
  namaKelas: string;
  konsentrasiId: string;
  konsentrasiKeahlian: string;
  tahunAjaranId: string;
  tahunAjaranLabel: string;
  createdByUserId: string;
  createdByName: string;
  guruWaliId?: string;
  guruWaliName?: string;
  nomorWa?: string;
}): Promise<{ status: 'created' | 'already_exists'; rombel: RombelItem }> {
  const namaKelas = sanitizeString(input.namaKelas, 40).replace(/\s+/g, ' ');
  const konsentrasiId = sanitizeString(input.konsentrasiId, 128);
  const konsentrasiKeahlian = sanitizeString(input.konsentrasiKeahlian, 120);
  const tahunAjaranId = sanitizeString(input.tahunAjaranId, 128);
  const tahunAjaranLabel = sanitizeString(input.tahunAjaranLabel, 60);
  const cleanGuruWaliId = sanitizeString(input.guruWaliId, 128);
  const cleanGuruWaliName = sanitizeString(input.guruWaliName, 120);
  const cleanNomorWa = sanitizeString(normalizeWhatsappNumber(input.nomorWa || ''), 30);

  if (!namaKelas || !konsentrasiId || !konsentrasiKeahlian || !tahunAjaranId) {
    throw new Error('Konsentrasi Keahlian, Nama Rombel, dan Tahun Ajaran wajib lengkap.');
  }

  const normalizedKey = makeRombelNormalizedKey(tahunAjaranId, konsentrasiId, namaKelas);
  const rombelId = makeRombelDocId(tahunAjaranId, konsentrasiId, namaKelas);

  const allRombels = activeGasUrl ? store.rombels : getLocalRombels();
  const matched = allRombels.find(
    (d) =>
      d.id === rombelId ||
      (d.tahunAjaranId === tahunAjaranId &&
        (d.normalizedKey === normalizedKey ||
          (d.konsentrasiId === konsentrasiId &&
            d.namaKelas.trim().toLowerCase() === namaKelas.toLowerCase())))
  );
  const nowIso = new Date().toISOString();

  if (matched) {
    const updatedRombel: RombelItem = {
      ...matched,
      isActive: true,
      nomorWa: !matched.nomorWa && cleanNomorWa ? cleanNomorWa : matched.nomorWa,
      guruWaliId:
        !matched.nomorWa && cleanNomorWa && cleanGuruWaliId ? cleanGuruWaliId : matched.guruWaliId,
      guruWaliName:
        !matched.nomorWa && cleanNomorWa && cleanGuruWaliName
          ? cleanGuruWaliName
          : matched.guruWaliName,
      updatedAt: nowIso,
    };
    const nextRombels = allRombels.map((r) => (r.id === matched.id ? updatedRombel : r));

    if (!activeGasUrl) {
      writeLocalCollection('rombels', nextRombels);
      return { status: 'already_exists', rombel: updatedRombel };
    }

    return runGasWrite('Menyinkronkan Rombel ke Google Sheets...', async () => {
      await postGasAction(activeGasUrl, {
        action: 'saveConfig',
        data: buildConfigPayload(store.settings, store.academicYears, store.konsentrasi, nextRombels),
      });
      store.rombels = nextRombels;
      notifyStore(['rombels']);
      return { status: 'already_exists', rombel: updatedRombel };
    });
  }

  const newRombel: RombelItem = {
    id: rombelId,
    namaKelas,
    normalizedKey,
    konsentrasiId,
    konsentrasiKeahlian,
    tahunAjaranId,
    tahunAjaranLabel,
    createdByUserId: sanitizeString(input.createdByUserId, 128),
    createdByName: sanitizeString(input.createdByName, 120),
    guruWaliId: cleanGuruWaliId,
    guruWaliName: cleanGuruWaliName,
    nomorWa: cleanNomorWa,
    isActive: true,
    createdAt: nowIso,
    updatedAt: nowIso,
  };
  const nextRombels = [...allRombels, newRombel];

  if (!activeGasUrl) {
    writeLocalCollection('rombels', nextRombels);
    return { status: 'created', rombel: newRombel };
  }

  return runGasWrite('Menyimpan Master Rombel ke Google Sheets...', async () => {
    await postGasAction(activeGasUrl, {
      action: 'saveConfig',
      data: buildConfigPayload(store.settings, store.academicYears, store.konsentrasi, nextRombels),
    });
    store.rombels = nextRombels;
    notifyStore(['rombels']);
    return { status: 'created', rombel: newRombel };
  });
}

export async function updateRombelWhatsapp(
  rombelId: string,
  input: {
    nomorWa: string;
    guruWaliId: string;
    guruWaliName: string;
  }
): Promise<string> {
  const cleanWa = sanitizeString(normalizeWhatsappNumber(input.nomorWa), 30);
  const nowIso = new Date().toISOString();
  const list = activeGasUrl ? store.rombels : getLocalRombels();
  const nextRombels = list.map((r) =>
    r.id === rombelId
      ? {
          ...r,
          nomorWa: cleanWa,
          guruWaliId: sanitizeString(input.guruWaliId, 128),
          guruWaliName: sanitizeString(input.guruWaliName, 120),
          updatedAt: nowIso,
        }
      : r
  );

  if (!activeGasUrl) {
    writeLocalCollection('rombels', nextRombels);
    return cleanWa;
  }

  return runGasWrite('Menyimpan WhatsApp Rombel ke Google Sheets...', async () => {
    await postGasAction(activeGasUrl, {
      action: 'saveConfig',
      data: buildConfigPayload(store.settings, store.academicYears, store.konsentrasi, nextRombels),
    });
    store.rombels = nextRombels;
    notifyStore(['rombels']);
    return cleanWa;
  });
}

export async function syncGuruWhatsappToRombels(
  userId: string,
  guruName: string,
  rawNomorWa: string,
  assignedRombels: string[]
): Promise<void> {
  const cleanWa = sanitizeString(normalizeWhatsappNumber(rawNomorWa), 30);
  const cleanName = sanitizeString(guruName, 120);
  const cleanUserId = sanitizeString(userId, 128);
  const assignedSet = new Set(
    (assignedRombels || []).map((r) => r.trim().toLowerCase()).filter(Boolean)
  );
  const nowIso = new Date().toISOString();

  const source = activeGasUrl ? store.rombels : getLocalRombels();
  let changed = false;
  const next = source.map((data) => {
    const kelasKey = String(data.namaKelas || '').trim().toLowerCase();
    const isOwnedByGuru = cleanUserId && data.guruWaliId === cleanUserId;
    const isAssignedKelas = kelasKey && assignedSet.has(kelasKey);
    if (isOwnedByGuru || isAssignedKelas) {
      changed = true;
      return {
        ...data,
        nomorWa: cleanWa,
        guruWaliId: cleanUserId,
        guruWaliName: cleanName,
        updatedAt: nowIso,
      };
    }
    return data;
  });

  if (!changed) return;

  if (!activeGasUrl) {
    writeLocalCollection('rombels', next);
    return;
  }

  await runGasWrite('Menyinkronkan WhatsApp ke Google Sheets...', async () => {
    await postGasAction(activeGasUrl, {
      action: 'saveConfig',
      data: buildConfigPayload(store.settings, store.academicYears, store.konsentrasi, next),
    });
    store.rombels = next;
    notifyStore(['rombels']);
  });
}

export async function updateGuruWhatsapp(
  userId: string,
  rawNomorWa: string,
  guruName: string,
  assignedRombels: string[]
): Promise<string> {
  const cleanWa = sanitizeString(normalizeWhatsappNumber(rawNomorWa), 30);
  if (cleanWa && cleanWa.length < 10) {
    throw new Error('Nomor WhatsApp tidak valid. Masukkan minimal 10 digit angka.');
  }

  const nowIso = new Date().toISOString();
  const sourceUsers = activeGasUrl ? store.users : getLocalUsers();
  const targetUser = sourceUsers.find((u) => u.id === userId);
  if (!targetUser) {
    throw new Error('Data Guru Wali tidak ditemukan.');
  }

  const updatedUser: AppUser = {
    ...targetUser,
    nomorWa: cleanWa,
    whatsapp: cleanWa,
    updatedAt: nowIso,
  };
  const nextUsers = sourceUsers.map((u) => (u.id === userId ? updatedUser : u));

  if (!activeGasUrl) {
    writeLocalCollection('users', nextUsers);
    await syncGuruWhatsappToRombels(userId, guruName, cleanWa, assignedRombels);
    return cleanWa;
  }

  await runGasWrite('Menyimpan WhatsApp Guru Wali ke Google Sheets...', async () => {
    await postGasAction(activeGasUrl, {
      action: 'upsertRecord',
      sheetName: 'GuruWali',
      idField: 'id',
      record: updatedUser as unknown as Record<string, unknown>,
    });
    store.users = nextUsers;
    notifyStore(['users']);
  });

  try {
    await syncGuruWhatsappToRombels(userId, guruName, cleanWa, assignedRombels);
  } catch {
    // Non-fatal
  }

  return cleanWa;
}

export async function toggleRombelActive(rombelId: string, isActive: boolean): Promise<void> {
  const nowIso = new Date().toISOString();
  const source = activeGasUrl ? store.rombels : getLocalRombels();
  const next = source.map((r) => (r.id === rombelId ? { ...r, isActive, updatedAt: nowIso } : r));

  if (!activeGasUrl) {
    writeLocalCollection('rombels', next);
    return;
  }

  await runGasWrite('Memperbarui status Rombel di Google Sheets...', async () => {
    await postGasAction(activeGasUrl, {
      action: 'saveConfig',
      data: buildConfigPayload(store.settings, store.academicYears, store.konsentrasi, next),
    });
    store.rombels = next;
    notifyStore(['rombels']);
  });
}

export async function deleteRombel(rombelId: string): Promise<void> {
  const source = activeGasUrl ? store.rombels : getLocalRombels();
  const next = source.filter((r) => r.id !== rombelId);

  if (!activeGasUrl) {
    writeLocalCollection('rombels', next);
    return;
  }

  await runGasWrite('Menghapus Rombel di Google Sheets...', async () => {
    await postGasAction(activeGasUrl, {
      action: 'saveConfig',
      data: buildConfigPayload(store.settings, store.academicYears, store.konsentrasi, next),
    });
    store.rombels = next;
    notifyStore(['rombels']);
  });
}

export async function addRombelsToGuruBinaan(
  guru: AppUser,
  selectedRombels: RombelItem[],
  rawNomorWa?: string
): Promise<string[]> {
  const cleanGuruId = sanitizeString(guru.id, 128);
  const cleanGuruName = sanitizeString(guru.nama, 120);
  const cleanWa = sanitizeString(
    normalizeWhatsappNumber(rawNomorWa || guru.nomorWa || guru.whatsapp || ''),
    30
  );

  const existingNames = (guru.rombels || []).map((r) => sanitizeString(r, 40)).filter(Boolean);
  const seenLower = new Set(existingNames.map((n) => n.toLowerCase()));
  const nextRombels = [...existingNames];

  for (const rmb of selectedRombels) {
    const cleanKelas = sanitizeString(rmb.namaKelas, 40);
    if (cleanKelas && !seenLower.has(cleanKelas.toLowerCase())) {
      seenLower.add(cleanKelas.toLowerCase());
      nextRombels.push(cleanKelas);
    }
  }

  const nowIso = new Date().toISOString();
  const sliced = nextRombels.slice(0, 60);
  const sourceUsers = activeGasUrl ? store.users : getLocalUsers();
  const targetUser = sourceUsers.find((u) => u.id === cleanGuruId) || guru;
  const updatedUser: AppUser = { ...targetUser, rombels: sliced, updatedAt: nowIso };
  const nextUsers = sourceUsers.map((u) => (u.id === cleanGuruId ? updatedUser : u));

  const selectedMap = new Map(selectedRombels.map((r) => [r.id, r]));
  let rombelChanged = false;
  const sourceRombels = activeGasUrl ? store.rombels : getLocalRombels();
  const nextRombelList = sourceRombels.map((rmb) => {
    if (!selectedMap.has(rmb.id)) return rmb;
    const currentOwner = (rmb.guruWaliId || '').trim();
    if (!currentOwner || currentOwner === 'usr_admin_default' || currentOwner === cleanGuruId) {
      rombelChanged = true;
      return {
        ...rmb,
        guruWaliId: cleanGuruId,
        guruWaliName: cleanGuruName,
        isActive: true,
        ...(cleanWa && (!rmb.nomorWa || currentOwner === cleanGuruId)
          ? { nomorWa: cleanWa }
          : {}),
        updatedAt: nowIso,
      };
    }
    return rmb;
  });

  if (!activeGasUrl) {
    writeLocalCollection('users', nextUsers);
    if (rombelChanged) writeLocalCollection('rombels', nextRombelList);
    return sliced;
  }

  return runGasWrite('Menambahkan Rombel binaan ke Google Sheets...', async () => {
    await postGasAction(activeGasUrl, {
      action: 'upsertRecord',
      sheetName: 'GuruWali',
      idField: 'id',
      record: updatedUser as unknown as Record<string, unknown>,
    });
    if (rombelChanged) {
      await postGasAction(activeGasUrl, {
        action: 'saveConfig',
        data: buildConfigPayload(
          store.settings,
          store.academicYears,
          store.konsentrasi,
          nextRombelList
        ),
      });
      store.rombels = nextRombelList;
    }
    store.users = nextUsers;
    notifyStore(rombelChanged ? ['users', 'rombels'] : ['users']);
    return sliced;
  });
}

export async function releaseRombelFromGuruBinaan(
  guru: AppUser,
  rombel: RombelItem
): Promise<string[]> {
  const cleanGuruId = sanitizeString(guru.id, 128);
  const targetLower = rombel.namaKelas.trim().toLowerCase();

  const nextRombels = (guru.rombels || [])
    .map((r) => sanitizeString(r, 40))
    .filter((r) => r && r.toLowerCase() !== targetLower);

  const nowIso = new Date().toISOString();
  const sourceUsers = activeGasUrl ? store.users : getLocalUsers();
  const targetUser = sourceUsers.find((u) => u.id === cleanGuruId) || guru;
  const updatedUser: AppUser = { ...targetUser, rombels: nextRombels, updatedAt: nowIso };
  const nextUsers = sourceUsers.map((u) => (u.id === cleanGuruId ? updatedUser : u));

  const shouldReleaseOwner = (rombel.guruWaliId || '').trim() === cleanGuruId;
  const sourceRombels = activeGasUrl ? store.rombels : getLocalRombels();
  const nextRombelList = shouldReleaseOwner
    ? sourceRombels.map((r) =>
        r.id === rombel.id
          ? { ...r, guruWaliId: '', guruWaliName: '', isActive: true, updatedAt: nowIso }
          : r
      )
    : sourceRombels;

  if (!activeGasUrl) {
    writeLocalCollection('users', nextUsers);
    if (shouldReleaseOwner) writeLocalCollection('rombels', nextRombelList);
    return nextRombels;
  }

  return runGasWrite('Melepas Rombel binaan di Google Sheets...', async () => {
    await postGasAction(activeGasUrl, {
      action: 'upsertRecord',
      sheetName: 'GuruWali',
      idField: 'id',
      record: updatedUser as unknown as Record<string, unknown>,
    });
    if (shouldReleaseOwner) {
      await postGasAction(activeGasUrl, {
        action: 'saveConfig',
        data: buildConfigPayload(
          store.settings,
          store.academicYears,
          store.konsentrasi,
          nextRombelList
        ),
      });
      store.rombels = nextRombelList;
    }
    store.users = nextUsers;
    notifyStore(shouldReleaseOwner ? ['users', 'rombels'] : ['users']);
    return nextRombels;
  });
}

// =========================================================================
// STUDENTS (TERIKAT TAHUN AJARAN PERMANEN)
// =========================================================================
export type StudentSubmissionInput = Omit<
  StudentProfile,
  | 'id'
  | 'kategoriPendampingan'
  | 'catatanTindakLanjut'
  | 'aspekKarakter'
  | 'statusAnalisis'
  | 'guruWaliId'
  | 'guruWaliName'
  | 'guruWaliNip'
  | 'createdAt'
  | 'updatedAt'
> & {
  guruWaliId?: string;
  guruWaliName?: string;
  guruWaliNip?: string;
};

export async function createStudentProfile(
  input: StudentSubmissionInput
): Promise<StudentProfile> {
  if (activeGasUrl && !store.loaded) {
    await loadAllDataFromGas();
  }

  const tahunAjaranId = sanitizeString(input.tahunAjaranId || DEFAULT_ACADEMIC_YEAR.id, 128);
  const tahunAjaranLabel = sanitizeString(
    input.tahunAjaranLabel || DEFAULT_ACADEMIC_YEAR.label,
    60
  );
  const cleanNis = sanitizeString(input.nis, 30);
  const cleanGuruWaliId = sanitizeString(input.guruWaliId || '', 128);
  const cleanGuruWaliName = sanitizeString(input.guruWaliName || '', 120);
  const cleanGuruWaliNip = sanitizeString(input.guruWaliNip || '', 50);

  const sourceStudents = activeGasUrl ? store.students : getLocalStudents();
  const matched = sourceStudents.find(
    (s) =>
      s.nis === cleanNis &&
      (s.tahunAjaranId || DEFAULT_ACADEMIC_YEAR.id) === tahunAjaranId
  );

  const existingDocId = matched?.id || '';
  const studentId = existingDocId || makeDocId('std');
  const nowIso = new Date().toISOString();

  const savedStudent: StudentProfile = {
    id: studentId,
    tahunAjaranId,
    tahunAjaranLabel,
    rombelId: sanitizeString(input.rombelId || '', 128),
    namaLengkap: sanitizeString(toTitleCase(input.namaLengkap), 120),
    nis: cleanNis,
    ...(input.jenisKelamin ? { jenisKelamin: input.jenisKelamin } : {}),
    kelas: sanitizeString(input.kelas, 40),
    konsentrasiKeahlian: sanitizeString(input.konsentrasiKeahlian, 120),
    tempatLahir: sanitizeString(toTitleCase(input.tempatLahir), 80),
    tanggalLahir: sanitizeString(input.tanggalLahir, 40),
    noHpSiswa: sanitizeString(input.noHpSiswa, 30),
    alamat: sanitizeString(toTitleCase(input.alamat), 300),
    namaAyah: sanitizeString(toTitleCase(input.namaAyah), 100),
    namaIbu: sanitizeString(toTitleCase(input.namaIbu), 100),
    pekerjaanOrtu: sanitizeString(toTitleCase(input.pekerjaanOrtu), 100),
    noHpWali: sanitizeString(input.noHpWali, 30),
    tinggalBersama: input.tinggalBersama,
    transportasi: input.transportasi,
    gayaBelajar: input.gayaBelajar,
    mapelDiminati: sanitizeString(toSentenceCase(input.mapelDiminati), 120),
    alasanMapelDiminati: sanitizeString(toSentenceCase(input.alasanMapelDiminati), 250),
    mapelSulit: sanitizeString(toSentenceCase(input.mapelSulit), 120),
    kendalaMapelSulit: sanitizeString(toSentenceCase(input.kendalaMapelSulit), 250),
    fasilitasBelajar: (input.fasilitasBelajar || []).slice(0, 6).map((f) => sanitizeString(f, 80)),
    waktuBelajar: sanitizeString(input.waktuBelajar, 100),
    kondisiKesehatan: sanitizeString(
      toSentenceCase(input.kondisiKesehatan || 'Normal dan sehat'),
      250
    ),
    hobiKeterampilan: sanitizeString(toSentenceCase(input.hobiKeterampilan), 200),
    ekstrakurikuler: sanitizeString(toSentenceCase(input.ekstrakurikuler || 'Belum ada'), 150),
    prestasi: sanitizeString(toSentenceCase(input.prestasi || 'Belum ada'), 250),
    rencanaBmw: input.rencanaBmw,
    citaCita: sanitizeString(toSentenceCase(input.citaCita || ''), 400),
    hambatanCitaCita: sanitizeHambatanCitaCita(input.hambatanCitaCita),
    karakterSosialEmosional: sanitizeKarakterSosialEmosional(input.karakterSosialEmosional),
    targetHarapan: sanitizeString(toSentenceCase(input.targetHarapan), 400),
    photoUrl: (input.photoUrl || matched?.photoUrl || '').slice(0, 48000),
    guruWaliId: cleanGuruWaliId,
    guruWaliName: cleanGuruWaliName,
    guruWaliNip: cleanGuruWaliNip,
    kategoriPendampingan:
      (matched?.kategoriPendampingan as KategoriPendampingan) ||
      ('Pendampingan Reguler' as KategoriPendampingan),
    catatanTindakLanjut: sanitizeString(matched?.catatanTindakLanjut || '', 1000),
    aspekKarakter: matched?.aspekKarakter || { ...DEFAULT_ASPEK_KARAKTER },
    statusAnalisis:
      (matched?.statusAnalisis as StatusAnalisis) || ('Belum Dianalisis' as StatusAnalisis),
    createdAt: matched?.createdAt || nowIso,
    updatedAt: nowIso,
  };

  if (!activeGasUrl) {
    const nextStudents = existingDocId
      ? sourceStudents.map((s) => (s.id === studentId ? savedStudent : s))
      : [savedStudent, ...sourceStudents];
    writeLocalCollection('students', nextStudents);

    const receipts = { ...getLocalReceipts() };
    const nisYearKey = makeNisReceiptKey(savedStudent.nis, tahunAjaranId);
    const clsYearKey = makeClassNameReceiptKey(
      savedStudent.kelas,
      savedStudent.namaLengkap,
      tahunAjaranId
    );
    const nisLegacyKey = makeNisReceiptKey(savedStudent.nis);
    for (const rKey of Array.from(new Set([nisYearKey, clsYearKey, nisLegacyKey].filter(Boolean)))) {
      receipts[rKey] = { ...savedStudent, studentId };
    }
    writeLocalCollection('receipts', receipts);
    return savedStudent;
  }

  return runGasWrite('Menyimpan profil murid ke Google Sheets...', async () => {
    await postGasAction(activeGasUrl, {
      action: 'upsertRecord',
      sheetName: 'Siswa',
      idField: 'id',
      record: savedStudent as unknown as Record<string, unknown>,
    });
    store.students = existingDocId
      ? store.students.map((s) => (s.id === studentId ? savedStudent : s))
      : [savedStudent, ...store.students];
    notifyStore(['students']);
    return savedStudent;
  });
}

export async function importStudentsBatchToSheets(
  records: StudentProfile[]
): Promise<{ count: number }> {
  if (records.length === 0) return { count: 0 };

  if (!activeGasUrl) {
    const existing = getLocalStudents();
    const map = new Map(existing.map((s) => [s.id, s]));
    records.forEach((rec) => map.set(rec.id, rec));
    writeLocalCollection('students', Array.from(map.values()));
    return { count: records.length };
  }

  return runGasWrite(`Mengimpor ${records.length} data siswa ke Google Sheets...`, async () => {
    await postGasAction(activeGasUrl, {
      action: 'batchUpsert',
      sheetName: 'Siswa',
      idField: 'id',
      records: records as unknown as Record<string, unknown>[],
    });
    const map = new Map(store.students.map((s) => [s.id, s]));
    records.forEach((rec) => map.set(rec.id, rec));
    store.students = Array.from(map.values());
    notifyStore(['students']);
    return { count: records.length };
  });
}

export async function assignStudentsGuruWaliBulk(
  studentIds: string[],
  guru: { id: string; nama: string; nip?: string }
): Promise<number> {
  const uniqueIds = Array.from(new Set(studentIds.filter(Boolean)));
  if (uniqueIds.length === 0) return 0;

  const cleanGuruId = sanitizeString(guru.id, 128);
  const cleanGuruNama = sanitizeString(guru.nama, 120);
  const cleanGuruNip = sanitizeString(guru.nip || '', 50);
  const idSet = new Set(uniqueIds);
  const nowIso = new Date().toISOString();

  const source = activeGasUrl ? store.students : getLocalStudents();
  const updatedRecords: StudentProfile[] = [];
  const nextStudents = source.map((s) => {
    if (!idSet.has(s.id)) return s;
    const nextRec: StudentProfile = {
      ...s,
      guruWaliId: cleanGuruId,
      guruWaliName: cleanGuruNama,
      guruWaliNip: cleanGuruNip,
      updatedAt: nowIso,
    };
    updatedRecords.push(nextRec);
    return nextRec;
  });

  if (updatedRecords.length === 0) return 0;

  if (!activeGasUrl) {
    writeLocalCollection('students', nextStudents);
    return updatedRecords.length;
  }

  return runGasWrite('Memperbarui Guru Wali siswa di Google Sheets...', async () => {
    await postGasAction(activeGasUrl, {
      action: 'batchUpsert',
      sheetName: 'Siswa',
      idField: 'id',
      records: updatedRecords as unknown as Record<string, unknown>[],
    });
    store.students = nextStudents;
    notifyStore(['students']);
    return updatedRecords.length;
  });
}

export async function assignRombelGuruWali(
  rombelId: string,
  guru: { id: string; nama: string; nip?: string; nomorWa?: string },
  studentIdsInRombel: string[] = []
): Promise<number> {
  const cleanGuruId = sanitizeString(guru.id, 128);
  const cleanGuruNama = sanitizeString(guru.nama, 120);
  const cleanWa = sanitizeString(normalizeWhatsappNumber(guru.nomorWa || ''), 30);
  const nowIso = new Date().toISOString();

  const allRombels = activeGasUrl ? store.rombels : getLocalRombels();
  const targetRmb = allRombels.find((r) => r.id === rombelId);
  const oldGuruId = (targetRmb?.guruWaliId || '').trim();
  const rombelNamaKelas = sanitizeString(targetRmb?.namaKelas || '', 40);

  const nextRombels = targetRmb
    ? allRombels.map((r) =>
        r.id === rombelId
          ? {
              ...r,
              guruWaliId: cleanGuruId,
              guruWaliName: cleanGuruNama,
              ...(cleanWa ? { nomorWa: cleanWa } : {}),
              updatedAt: nowIso,
            }
          : r
      )
    : allRombels;

  const sourceUsers = activeGasUrl ? store.users : getLocalUsers();
  const changedUsers: AppUser[] = [];
  const nextUsers = rombelNamaKelas
    ? sourceUsers.map((u) => {
        const targetLower = rombelNamaKelas.toLowerCase();
        if (oldGuruId && oldGuruId !== cleanGuruId && u.id === oldGuruId) {
          const updated: AppUser = {
            ...u,
            rombels: (u.rombels || []).filter((r) => r.trim().toLowerCase() !== targetLower),
            updatedAt: nowIso,
          };
          changedUsers.push(updated);
          return updated;
        }
        if (cleanGuruId && u.id === cleanGuruId) {
          const cur = u.rombels || [];
          if (!cur.some((r) => r.trim().toLowerCase() === targetLower)) {
            const updated: AppUser = {
              ...u,
              rombels: [...cur, rombelNamaKelas].slice(0, 60),
              updatedAt: nowIso,
            };
            changedUsers.push(updated);
            return updated;
          }
        }
        return u;
      })
    : sourceUsers;

  if (!activeGasUrl) {
    if (targetRmb) writeLocalCollection('rombels', nextRombels);
    if (changedUsers.length > 0) writeLocalCollection('users', nextUsers);
    if (studentIdsInRombel.length > 0) {
      return assignStudentsGuruWaliBulk(studentIdsInRombel, guru);
    }
    return 0;
  }

  await runGasWrite('Menyimpan plotting Rombel ke Google Sheets...', async () => {
    if (targetRmb) {
      await postGasAction(activeGasUrl, {
        action: 'saveConfig',
        data: buildConfigPayload(store.settings, store.academicYears, store.konsentrasi, nextRombels),
      });
      store.rombels = nextRombels;
    }
    if (changedUsers.length > 0) {
      await postGasAction(activeGasUrl, {
        action: 'batchUpsert',
        sheetName: 'GuruWali',
        idField: 'id',
        records: changedUsers as unknown as Record<string, unknown>[],
      });
      store.users = nextUsers;
    }
    notifyStore(['rombels', 'users']);
  });

  if (studentIdsInRombel.length > 0) {
    return assignStudentsGuruWaliBulk(studentIdsInRombel, guru);
  }
  return 0;
}

export interface UpdateMasterRombelInput {
  rombel: RombelItem;
  namaKelas: string;
  konsentrasiId: string;
  konsentrasiKeahlian: string;
  tahunAjaranId: string;
  tahunAjaranLabel: string;
  guruWali: {
    id: string;
    nama: string;
    nip?: string;
    nomorWa?: string;
  } | null;
  affectedStudents?: StudentProfile[];
}

export async function updateMasterRombelWithSync(
  input: UpdateMasterRombelInput
): Promise<{ updatedStudentsCount: number }> {
  const { rombel } = input;
  const nextNamaKelas = sanitizeString(input.namaKelas, 40).replace(/\s+/g, ' ');
  const nextKonsentrasiId = sanitizeString(input.konsentrasiId, 128);
  const nextKonsentrasiKeahlian = sanitizeString(input.konsentrasiKeahlian, 120);
  const nextTahunAjaranId = sanitizeString(input.tahunAjaranId, 128);
  const nextTahunAjaranLabel = sanitizeString(input.tahunAjaranLabel, 60);

  if (!nextNamaKelas || !nextKonsentrasiId || !nextKonsentrasiKeahlian || !nextTahunAjaranId) {
    throw new Error('Nama Kelas, Konsentrasi Keahlian, dan Tahun Ajaran wajib diisi lengkap.');
  }

  const nextNormalizedKey = makeRombelNormalizedKey(
    nextTahunAjaranId,
    nextKonsentrasiId,
    nextNamaKelas
  );
  const nextGuruId = input.guruWali ? sanitizeString(input.guruWali.id, 128) : '';
  const nextGuruNama = input.guruWali ? sanitizeString(input.guruWali.nama, 120) : '';
  const nextGuruNip = input.guruWali ? sanitizeString(input.guruWali.nip || '', 50) : '';
  const nextGuruWa = input.guruWali
    ? sanitizeString(normalizeWhatsappNumber(input.guruWali.nomorWa || ''), 30)
    : '';

  const oldNamaKelas = (rombel.namaKelas || '').trim();
  const oldKelasLower = oldNamaKelas.toLowerCase();
  const nextKelasLower = nextNamaKelas.toLowerCase();
  const oldTahunAjaranId = rombel.tahunAjaranId || DEFAULT_ACADEMIC_YEAR.id;
  const oldGuruId = (rombel.guruWaliId || '').trim();

  const kelasChanged = oldKelasLower !== nextKelasLower || oldNamaKelas !== nextNamaKelas;
  const kkChanged = (rombel.konsentrasiKeahlian || '').trim() !== nextKonsentrasiKeahlian;
  const yearChanged =
    oldTahunAjaranId !== nextTahunAjaranId ||
    (rombel.tahunAjaranLabel || '').trim() !== nextTahunAjaranLabel;
  const guruChanged =
    oldGuruId !== nextGuruId || (rombel.guruWaliName || '').trim() !== nextGuruNama;

  const nowIso = new Date().toISOString();
  const sourceRombels = activeGasUrl ? store.rombels : getLocalRombels();
  const nextRombels = sourceRombels.map((r) =>
    r.id === rombel.id
      ? {
          ...r,
          namaKelas: nextNamaKelas,
          normalizedKey: nextNormalizedKey,
          konsentrasiId: nextKonsentrasiId,
          konsentrasiKeahlian: nextKonsentrasiKeahlian,
          tahunAjaranId: nextTahunAjaranId,
          tahunAjaranLabel: nextTahunAjaranLabel,
          guruWaliId: nextGuruId,
          guruWaliName: nextGuruNama,
          nomorWa: input.guruWali ? nextGuruWa || r.nomorWa || '' : oldGuruId ? '' : r.nomorWa,
          updatedAt: nowIso,
        }
      : r
  );

  const sourceUsers = activeGasUrl ? store.users : getLocalUsers();
  const changedUsers: AppUser[] = [];
  const nextUsers =
    kelasChanged || guruChanged
      ? sourceUsers.map((u) => {
          const cur = (u.rombels || []).map((r) => sanitizeString(r, 40)).filter(Boolean);
          if (u.id === nextGuruId && nextGuruId) {
            const withoutOld = cur.filter(
              (r) => r.toLowerCase() !== oldKelasLower && r.toLowerCase() !== nextKelasLower
            );
            const nextU = {
              ...u,
              rombels: [...withoutOld, nextNamaKelas].slice(0, 60),
              updatedAt: nowIso,
            };
            changedUsers.push(nextU);
            return nextU;
          }
          if (u.id === oldGuruId && oldGuruId && oldGuruId !== nextGuruId) {
            const filtered = cur.filter(
              (r) => r.toLowerCase() !== oldKelasLower && r.toLowerCase() !== nextKelasLower
            );
            if (filtered.length !== cur.length) {
              const nextU = { ...u, rombels: filtered, updatedAt: nowIso };
              changedUsers.push(nextU);
              return nextU;
            }
          }
          if (cur.some((r) => r.toLowerCase() === oldKelasLower)) {
            const updatedList = nextGuruId
              ? cur.filter((r) => r.toLowerCase() !== oldKelasLower)
              : Array.from(
                  new Set(cur.map((r) => (r.toLowerCase() === oldKelasLower ? nextNamaKelas : r)))
                );
            const nextU = { ...u, rombels: updatedList, updatedAt: nowIso };
            changedUsers.push(nextU);
            return nextU;
          }
          return u;
        })
      : sourceUsers;

  let updatedStudentsCount = 0;
  const sourceStudents = activeGasUrl ? store.students : getLocalStudents();
  const changedStudents: StudentProfile[] = [];
  let nextStudents = sourceStudents;

  if (kelasChanged || kkChanged || yearChanged || guruChanged || nextGuruId) {
    const targetIdSet = new Set<string>();
    const targetList = (input.affectedStudents || sourceStudents).filter(
      (s) =>
        s.rombelId === rombel.id ||
        (s.kelas.trim().toLowerCase() === oldKelasLower &&
          (s.tahunAjaranId || DEFAULT_ACADEMIC_YEAR.id) === oldTahunAjaranId)
    );
    targetList.forEach((s) => targetIdSet.add(s.id));

    if (targetIdSet.size > 0) {
      nextStudents = sourceStudents.map((st) => {
        if (!targetIdSet.has(st.id)) return st;
        updatedStudentsCount += 1;
        const updatedSt: StudentProfile = {
          ...st,
          rombelId: rombel.id,
          kelas: nextNamaKelas,
          konsentrasiKeahlian: nextKonsentrasiKeahlian,
          tahunAjaranId: nextTahunAjaranId,
          tahunAjaranLabel: nextTahunAjaranLabel,
          ...(input.guruWali
            ? {
                guruWaliId: nextGuruId,
                guruWaliName: nextGuruNama,
                guruWaliNip: nextGuruNip,
              }
            : guruChanged
              ? { guruWaliId: '', guruWaliName: '', guruWaliNip: '' }
              : {}),
          updatedAt: nowIso,
        };
        changedStudents.push(updatedSt);
        return updatedSt;
      });
    }
  }

  if (!activeGasUrl) {
    writeLocalCollection('rombels', nextRombels);
    if (changedUsers.length > 0) writeLocalCollection('users', nextUsers);
    if (changedStudents.length > 0) {
      writeLocalCollection('students', nextStudents);
      const receipts = { ...getLocalReceipts() };
      changedStudents.forEach((st) => {
        const nisKey = makeNisReceiptKey(st.nis, nextTahunAjaranId);
        const clsKey = makeClassNameReceiptKey(nextNamaKelas, st.namaLengkap, nextTahunAjaranId);
        [nisKey, clsKey].filter(Boolean).forEach((k) => {
          receipts[k] = { ...st, studentId: st.id };
        });
      });
      writeLocalCollection('receipts', receipts);
    }
    return { updatedStudentsCount };
  }

  return runGasWrite('Menyinkronkan Master Rombel & siswa ke Google Sheets...', async () => {
    await postGasAction(activeGasUrl, {
      action: 'saveConfig',
      data: buildConfigPayload(store.settings, store.academicYears, store.konsentrasi, nextRombels),
    });
    store.rombels = nextRombels;

    if (changedUsers.length > 0) {
      await postGasAction(activeGasUrl, {
        action: 'batchUpsert',
        sheetName: 'GuruWali',
        idField: 'id',
        records: changedUsers as unknown as Record<string, unknown>[],
      });
      store.users = nextUsers;
    }

    if (changedStudents.length > 0) {
      await postGasAction(activeGasUrl, {
        action: 'batchUpsert',
        sheetName: 'Siswa',
        idField: 'id',
        records: changedStudents as unknown as Record<string, unknown>[],
      });
      store.students = nextStudents;
    }

    notifyStore(['rombels', 'users', 'students']);
    return { updatedStudentsCount };
  });
}

export async function lookupStudentSubmission(
  params:
    | { mode: 'nis'; nis: string; tahunAjaranId?: string }
    | { mode: 'kelas_nama'; kelas: string; namaLengkap: string; tahunAjaranId?: string }
): Promise<StudentProfile | null> {
  if (activeGasUrl) {
    if (!store.loaded) {
      await loadAllDataFromGas();
    }
    const students = store.students;
    const matched =
      params.mode === 'nis'
        ? (params.tahunAjaranId
            ? students.find(
                (s) => s.nis === params.nis.trim() && s.tahunAjaranId === params.tahunAjaranId
              )
            : undefined) || students.find((s) => s.nis === params.nis.trim())
        : students.find(
            (s) =>
              s.kelas.trim().toLowerCase() === params.kelas.trim().toLowerCase() &&
              s.namaLengkap.trim().toLowerCase() === params.namaLengkap.trim().toLowerCase() &&
              (!params.tahunAjaranId || s.tahunAjaranId === params.tahunAjaranId)
          );
    return matched || null;
  }

  const receipts = getLocalReceipts();
  const candidateKeys: string[] = [];
  if (params.mode === 'nis') {
    if (params.tahunAjaranId) candidateKeys.push(makeNisReceiptKey(params.nis, params.tahunAjaranId));
    candidateKeys.push(makeNisReceiptKey(params.nis));
  } else {
    if (params.tahunAjaranId) {
      candidateKeys.push(
        makeClassNameReceiptKey(params.kelas, params.namaLengkap, params.tahunAjaranId)
      );
    }
    candidateKeys.push(makeClassNameReceiptKey(params.kelas, params.namaLengkap));
  }
  for (const k of Array.from(new Set(candidateKeys.filter(Boolean)))) {
    const rec = receipts[k];
    if (rec) {
      return {
        ...rec,
        id: rec.studentId || rec.id,
        tahunAjaranId: rec.tahunAjaranId || DEFAULT_ACADEMIC_YEAR.id,
        tahunAjaranLabel: rec.tahunAjaranLabel || DEFAULT_ACADEMIC_YEAR.label,
        citaCita: typeof rec.citaCita === 'string' ? rec.citaCita : '',
        aspekKarakter: rec.aspekKarakter ?? { ...DEFAULT_ASPEK_KARAKTER },
        fasilitasBelajar: Array.isArray(rec.fasilitasBelajar) ? rec.fasilitasBelajar : [],
      };
    }
  }
  const students = getLocalStudents();
  const matched =
    params.mode === 'nis'
      ? (params.tahunAjaranId
          ? students.find(
              (s) => s.nis === params.nis.trim() && s.tahunAjaranId === params.tahunAjaranId
            )
          : undefined) || students.find((s) => s.nis === params.nis.trim())
      : students.find(
          (s) =>
            s.kelas.trim() === params.kelas.trim() &&
            s.namaLengkap.trim().toLowerCase() === params.namaLengkap.trim().toLowerCase() &&
            (!params.tahunAjaranId || s.tahunAjaranId === params.tahunAjaranId)
        );
  return matched || null;
}

export function subscribeStudents(
  onChange: (students: StudentProfile[]) => void,
  onError?: (err: Error) => void
): () => void {
  if (!activeGasUrl) {
    return subscribeLocalCollection('students', [], () => {
      onChange(getLocalStudents());
    });
  }
  const emit = () => onChange([...store.students]);
  const unsub = subscribeStoreKey('students', emit);
  emit();
  void loadAllDataFromGas().catch((err) => {
    if (onError && err instanceof Error) onError(err);
  });
  return unsub;
}

export async function updateStudentFollowUp(
  studentId: string,
  payload: {
    kategoriPendampingan: KategoriPendampingan;
    catatanTindakLanjut: string;
    aspekKarakter: AspekKarakter;
    statusAnalisis: StatusAnalisis;
    guruWaliId: string;
    guruWaliName: string;
    guruWaliNip: string;
  }
): Promise<void> {
  const nowIso = new Date().toISOString();
  const patch = {
    kategoriPendampingan: payload.kategoriPendampingan,
    catatanTindakLanjut: sanitizeString(payload.catatanTindakLanjut, 1000),
    aspekKarakter: payload.aspekKarakter,
    statusAnalisis: payload.statusAnalisis,
    guruWaliId: sanitizeString(payload.guruWaliId, 128),
    guruWaliName: sanitizeString(payload.guruWaliName, 120),
    guruWaliNip: sanitizeString(payload.guruWaliNip, 50),
    updatedAt: nowIso,
  };

  if (!activeGasUrl) {
    const nextStudents = getLocalStudents().map((s) =>
      s.id === studentId ? { ...s, ...patch } : s
    );
    writeLocalCollection('students', nextStudents);
    const receipts = { ...getLocalReceipts() };
    let rChanged = false;
    Object.keys(receipts).forEach((k) => {
      if (receipts[k].studentId === studentId || receipts[k].id === studentId) {
        receipts[k] = { ...receipts[k], ...patch } as LocalReceiptRecord;
        rChanged = true;
      }
    });
    if (rChanged) writeLocalCollection('receipts', receipts);
    return;
  }

  const target = store.students.find((s) => s.id === studentId);
  if (!target) throw new Error('Data siswa tidak ditemukan.');
  const updatedStudent: StudentProfile = { ...target, ...patch };

  await runGasWrite('Menyimpan tindak lanjut ke Google Sheets...', async () => {
    await postGasAction(activeGasUrl, {
      action: 'upsertRecord',
      sheetName: 'Siswa',
      idField: 'id',
      record: updatedStudent as unknown as Record<string, unknown>,
    });
    store.students = store.students.map((s) => (s.id === studentId ? updatedStudent : s));
    notifyStore(['students']);
  });
}

export async function updateStudentByAdmin(
  studentId: string,
  updates: Partial<
    Pick<
      StudentProfile,
      | 'namaLengkap'
      | 'nis'
      | 'kelas'
      | 'konsentrasiKeahlian'
      | 'tahunAjaranId'
      | 'tahunAjaranLabel'
      | 'rombelId'
      | 'noHpSiswa'
      | 'noHpWali'
      | 'kategoriPendampingan'
      | 'catatanTindakLanjut'
      | 'aspekKarakter'
      | 'statusAnalisis'
      | 'guruWaliId'
      | 'guruWaliName'
      | 'guruWaliNip'
    >
  >
): Promise<void> {
  const nowIso = new Date().toISOString();
  const patch: Partial<StudentProfile> = { updatedAt: nowIso };
  if (updates.namaLengkap !== undefined)
    patch.namaLengkap = sanitizeString(toTitleCase(updates.namaLengkap), 120);
  if (updates.nis !== undefined) patch.nis = sanitizeString(updates.nis, 30);
  if (updates.kelas !== undefined) patch.kelas = sanitizeString(updates.kelas, 40);
  if (updates.konsentrasiKeahlian !== undefined)
    patch.konsentrasiKeahlian = sanitizeString(updates.konsentrasiKeahlian, 120);
  if (updates.tahunAjaranId !== undefined)
    patch.tahunAjaranId = sanitizeString(updates.tahunAjaranId, 128);
  if (updates.tahunAjaranLabel !== undefined)
    patch.tahunAjaranLabel = sanitizeString(updates.tahunAjaranLabel, 60);
  if (updates.rombelId !== undefined) patch.rombelId = sanitizeString(updates.rombelId, 128);
  if (updates.noHpSiswa !== undefined) patch.noHpSiswa = sanitizeString(updates.noHpSiswa, 30);
  if (updates.noHpWali !== undefined) patch.noHpWali = sanitizeString(updates.noHpWali, 30);
  if (updates.kategoriPendampingan !== undefined)
    patch.kategoriPendampingan = updates.kategoriPendampingan;
  if (updates.catatanTindakLanjut !== undefined)
    patch.catatanTindakLanjut = sanitizeString(updates.catatanTindakLanjut, 1000);
  if (updates.aspekKarakter !== undefined) patch.aspekKarakter = updates.aspekKarakter;
  if (updates.statusAnalisis !== undefined) patch.statusAnalisis = updates.statusAnalisis;
  if (updates.guruWaliId !== undefined) patch.guruWaliId = sanitizeString(updates.guruWaliId, 128);
  if (updates.guruWaliName !== undefined)
    patch.guruWaliName = sanitizeString(updates.guruWaliName, 120);
  if (updates.guruWaliNip !== undefined)
    patch.guruWaliNip = sanitizeString(updates.guruWaliNip, 50);

  if (!activeGasUrl) {
    writeLocalCollection(
      'students',
      getLocalStudents().map((s) => (s.id === studentId ? { ...s, ...patch } : s))
    );
    return;
  }

  const target = store.students.find((s) => s.id === studentId);
  if (!target) throw new Error('Data siswa tidak ditemukan.');
  const updatedStudent: StudentProfile = { ...target, ...patch };

  await runGasWrite('Memperbarui data siswa di Google Sheets...', async () => {
    await postGasAction(activeGasUrl, {
      action: 'upsertRecord',
      sheetName: 'Siswa',
      idField: 'id',
      record: updatedStudent as unknown as Record<string, unknown>,
    });
    store.students = store.students.map((s) => (s.id === studentId ? updatedStudent : s));
    notifyStore(['students']);
  });
}

export async function deleteStudentProfile(studentId: string): Promise<void> {
  if (!activeGasUrl) {
    writeLocalCollection(
      'students',
      getLocalStudents().filter((s) => s.id !== studentId)
    );
    const receipts = { ...getLocalReceipts() };
    let rChanged = false;
    Object.keys(receipts).forEach((k) => {
      if (receipts[k].studentId === studentId || receipts[k].id === studentId) {
        delete receipts[k];
        rChanged = true;
      }
    });
    if (rChanged) writeLocalCollection('receipts', receipts);
    return;
  }

  await runGasWrite('Menghapus data siswa dari Google Sheets...', async () => {
    await postGasAction(activeGasUrl, {
      action: 'deleteRecord',
      sheetName: 'Siswa',
      idField: 'id',
      idValue: studentId,
    });
    store.students = store.students.filter((s) => s.id !== studentId);
    notifyStore(['students']);
  });
}

// =========================================================================
// INITIAL NON-DESTRUCTIVE SEEDING
// =========================================================================
export async function seedInitialDataIfEmpty(): Promise<void> {
  if (!activeGasUrl) {
    ensureLocalDemoSeeded();
    return;
  }
  await loadAllDataFromGas();
}

// =========================================================================
// USERS (GURU WALI & ADMIN)
// =========================================================================
export async function fetchAccessibleUsers(): Promise<AppUser[]> {
  if (!activeGasUrl) {
    ensureLocalDemoSeeded();
    return getLocalUsers();
  }
  if (!store.loaded) {
    await loadAllDataFromGas();
  }
  return [...store.users];
}

export async function updateUserPin(userId: string, newPin: string): Promise<void> {
  const cleanPin = sanitizeString(newPin, 20);
  if (cleanPin.length < 4) {
    throw new Error('PIN minimal 4 karakter.');
  }
  const nowIso = new Date().toISOString();

  if (!activeGasUrl) {
    writeLocalCollection(
      'users',
      getLocalUsers().map((u) => (u.id === userId ? { ...u, pin: cleanPin, updatedAt: nowIso } : u))
    );
    return;
  }

  const target = store.users.find((u) => u.id === userId);
  if (!target) throw new Error('Akun pengguna tidak ditemukan.');
  const updated: AppUser = { ...target, pin: cleanPin, updatedAt: nowIso };

  await runGasWrite('Memperbarui PIN di Google Sheets...', async () => {
    await postGasAction(activeGasUrl, {
      action: 'upsertRecord',
      sheetName: 'GuruWali',
      idField: 'id',
      record: updated as unknown as Record<string, unknown>,
    });
    store.users = store.users.map((u) => (u.id === userId ? updated : u));
    notifyStore(['users']);
  });
}

export function subscribeUsers(
  onChange: (users: AppUser[]) => void,
  onError?: (err: Error) => void
): () => void {
  if (!activeGasUrl) {
    return subscribeLocalCollection('users', [], () => {
      onChange(getLocalUsers());
    });
  }
  const emit = () => onChange([...store.users]);
  const unsub = subscribeStoreKey('users', emit);
  emit();
  void loadAllDataFromGas().catch((err) => {
    if (onError && err instanceof Error) onError(err);
  });
  return unsub;
}

export async function saveAppUser(
  user: Omit<AppUser, 'id' | 'createdAt' | 'updatedAt'>,
  existingId?: string
): Promise<void> {
  const userId = existingId || makeDocId('usr');
  const cleanEmail = sanitizeString(user.email, 150).toLowerCase();
  const cleanNama = sanitizeString(user.nama, 120);
  const cleanWa = sanitizeString(normalizeWhatsappNumber(user.nomorWa || user.whatsapp), 30);
  const cleanRombels = (user.rombels || []).slice(0, 40).map((r) => sanitizeString(r, 40));
  const nowIso = new Date().toISOString();

  const existingList = activeGasUrl ? store.users : getLocalUsers();
  const prevUser = existingId ? existingList.find((u) => u.id === userId) : undefined;

  const savedUser: AppUser = {
    id: userId,
    nama: cleanNama,
    nip: sanitizeString(user.nip, 50),
    role: user.role,
    pin: sanitizeString(user.pin, 20),
    rombels: cleanRombels,
    nomorWa: cleanWa,
    whatsapp: cleanWa,
    email: cleanEmail,
    createdAt: prevUser?.createdAt || nowIso,
    updatedAt: nowIso,
  };

  if (!activeGasUrl) {
    const nextUsers = existingId
      ? existingList.map((u) => (u.id === userId ? savedUser : u))
      : [savedUser, ...existingList];
    writeLocalCollection('users', nextUsers);
    if (user.role === 'guru') {
      await syncGuruWhatsappToRombels(userId, cleanNama, cleanWa, cleanRombels);
    }
    return;
  }

  await runGasWrite('Menyimpan data pengguna ke Google Sheets...', async () => {
    await postGasAction(activeGasUrl, {
      action: 'upsertRecord',
      sheetName: 'GuruWali',
      idField: 'id',
      record: savedUser as unknown as Record<string, unknown>,
    });
    store.users = existingId
      ? store.users.map((u) => (u.id === userId ? savedUser : u))
      : [savedUser, ...store.users];
    notifyStore(['users']);
  });

  if (user.role === 'guru') {
    try {
      await syncGuruWhatsappToRombels(userId, cleanNama, cleanWa, cleanRombels);
    } catch {
      // Non-fatal
    }
  }
}

export async function deleteAppUser(user: AppUser): Promise<void> {
  if (!activeGasUrl) {
    writeLocalCollection(
      'users',
      getLocalUsers().filter((u) => u.id !== user.id)
    );
    return;
  }

  await runGasWrite('Menghapus pengguna dari Google Sheets...', async () => {
    await postGasAction(activeGasUrl, {
      action: 'deleteRecord',
      sheetName: 'GuruWali',
      idField: 'id',
      idValue: user.id,
    });
    store.users = store.users.filter((u) => u.id !== user.id);
    notifyStore(['users']);
  });
}

// =========================================================================
// MENTORING LOGS (LAMPIRAN C - JURNAL PERTEMUAN GURU WALI)
// =========================================================================
export function subscribeMentoringLogs(
  onChange: (logs: MentoringLog[]) => void,
  onError?: (err: Error) => void
): () => void {
  if (!activeGasUrl) {
    return subscribeLocalCollection('mentoringLogs', [], () => {
      onChange(getLocalMentoringLogs());
    });
  }
  const emit = () =>
    onChange(
      [...store.mentoringLogs].sort((a, b) =>
        (b.tanggalPertemuan || '').localeCompare(a.tanggalPertemuan || '')
      )
    );
  const unsub = subscribeStoreKey('mentoringLogs', emit);
  emit();
  void loadAllDataFromGas().catch((err) => {
    if (onError && err instanceof Error) onError(err);
  });
  return unsub;
}

export interface MentoringLogInput {
  tahunAjaranId: string;
  tahunAjaranLabel: string;
  guruWaliId: string;
  guruWaliName: string;
  kelas: string;
  studentId: string;
  studentName: string;
  tanggalPertemuan: string;
  formatPertemuan: FormatPertemuan;
  topikMasalah: string;
  tindakLanjut: string;
  statusKehadiran: StatusKehadiranPertemuan;
  keterangan: string;
}

export async function createMentoringLog(input: MentoringLogInput): Promise<MentoringLog> {
  const logId = makeDocId('mlog');
  const nowIso = new Date().toISOString();
  const newLog: MentoringLog = {
    id: logId,
    tahunAjaranId: sanitizeString(input.tahunAjaranId || DEFAULT_ACADEMIC_YEAR.id, 128),
    tahunAjaranLabel: sanitizeString(input.tahunAjaranLabel || DEFAULT_ACADEMIC_YEAR.label, 60),
    guruWaliId: sanitizeString(input.guruWaliId, 128),
    guruWaliName: sanitizeString(input.guruWaliName, 120),
    kelas: sanitizeString(input.kelas, 40),
    studentId: sanitizeString(input.studentId, 128),
    studentName: sanitizeString(input.studentName, 120),
    tanggalPertemuan: sanitizeString(input.tanggalPertemuan, 20),
    formatPertemuan: input.formatPertemuan,
    topikMasalah: sanitizeString(toSentenceCase(input.topikMasalah), 500),
    tindakLanjut: sanitizeString(toSentenceCase(input.tindakLanjut), 600),
    statusKehadiran: input.statusKehadiran,
    keterangan: sanitizeString(toSentenceCase(input.keterangan), 300),
    createdAt: nowIso,
    updatedAt: nowIso,
  };

  if (!activeGasUrl) {
    writeLocalCollection('mentoringLogs', [newLog, ...getLocalMentoringLogs()]);
    return newLog;
  }

  return runGasWrite('Menyimpan log pertemuan ke Google Sheets...', async () => {
    await postGasAction(activeGasUrl, {
      action: 'upsertRecord',
      sheetName: 'LogPertemuan',
      idField: 'id',
      record: newLog as unknown as Record<string, unknown>,
    });
    store.mentoringLogs = [newLog, ...store.mentoringLogs];
    notifyStore(['mentoringLogs']);
    return newLog;
  });
}

export async function updateMentoringLog(
  logId: string,
  updates: Partial<Omit<MentoringLogInput, 'tahunAjaranId' | 'guruWaliId'>>
): Promise<void> {
  const nowIso = new Date().toISOString();
  const patch: Partial<MentoringLog> = { updatedAt: nowIso };
  if (updates.tahunAjaranLabel !== undefined)
    patch.tahunAjaranLabel = sanitizeString(updates.tahunAjaranLabel, 60);
  if (updates.guruWaliName !== undefined)
    patch.guruWaliName = sanitizeString(updates.guruWaliName, 120);
  if (updates.kelas !== undefined) patch.kelas = sanitizeString(updates.kelas, 40);
  if (updates.studentId !== undefined) patch.studentId = sanitizeString(updates.studentId, 128);
  if (updates.studentName !== undefined)
    patch.studentName = sanitizeString(updates.studentName, 120);
  if (updates.tanggalPertemuan !== undefined)
    patch.tanggalPertemuan = sanitizeString(updates.tanggalPertemuan, 20);
  if (updates.formatPertemuan !== undefined) patch.formatPertemuan = updates.formatPertemuan;
  if (updates.topikMasalah !== undefined)
    patch.topikMasalah = sanitizeString(toSentenceCase(updates.topikMasalah), 500);
  if (updates.tindakLanjut !== undefined)
    patch.tindakLanjut = sanitizeString(toSentenceCase(updates.tindakLanjut), 600);
  if (updates.statusKehadiran !== undefined) patch.statusKehadiran = updates.statusKehadiran;
  if (updates.keterangan !== undefined)
    patch.keterangan = sanitizeString(toSentenceCase(updates.keterangan), 300);

  if (!activeGasUrl) {
    writeLocalCollection(
      'mentoringLogs',
      getLocalMentoringLogs().map((l) => (l.id === logId ? { ...l, ...patch } : l))
    );
    return;
  }

  const target = store.mentoringLogs.find((l) => l.id === logId);
  if (!target) throw new Error('Log pertemuan tidak ditemukan.');
  const updatedLog: MentoringLog = { ...target, ...patch };

  await runGasWrite('Memperbarui log pertemuan di Google Sheets...', async () => {
    await postGasAction(activeGasUrl, {
      action: 'upsertRecord',
      sheetName: 'LogPertemuan',
      idField: 'id',
      record: updatedLog as unknown as Record<string, unknown>,
    });
    store.mentoringLogs = store.mentoringLogs.map((l) => (l.id === logId ? updatedLog : l));
    notifyStore(['mentoringLogs']);
  });
}

export async function deleteMentoringLog(logId: string): Promise<void> {
  if (!activeGasUrl) {
    writeLocalCollection(
      'mentoringLogs',
      getLocalMentoringLogs().filter((l) => l.id !== logId)
    );
    return;
  }

  await runGasWrite('Menghapus log pertemuan dari Google Sheets...', async () => {
    await postGasAction(activeGasUrl, {
      action: 'deleteRecord',
      sheetName: 'LogPertemuan',
      idField: 'id',
      idValue: logId,
    });
    store.mentoringLogs = store.mentoringLogs.filter((l) => l.id !== logId);
    notifyStore(['mentoringLogs']);
  });
}

// =========================================================================
// SEMESTER REPORTS (LAMPIRAN D - RINGKASAN TEMUAN & REKOMENDASI)
// =========================================================================
export function subscribeSemesterReports(
  onChange: (reports: SemesterReport[]) => void,
  onError?: (err: Error) => void
): () => void {
  if (!activeGasUrl) {
    return subscribeLocalCollection('semesterReports', [], () => {
      onChange(getLocalSemesterReports());
    });
  }
  const emit = () => onChange([...store.semesterReports]);
  const unsub = subscribeStoreKey('semesterReports', emit);
  emit();
  void loadAllDataFromGas().catch((err) => {
    if (onError && err instanceof Error) onError(err);
  });
  return unsub;
}

export interface SemesterReportInput {
  tahunAjaranId: string;
  tahunAjaranLabel: string;
  guruWaliId: string;
  guruWaliName: string;
  guruWaliNip: string;
  kelasScope: string;
  semester: SemesterType;
  ringkasanTemuanUmum: string;
  rekomendasiTindakLanjut: string;
  tanggalLaporan: string;
}

export async function saveSemesterReport(input: SemesterReportInput): Promise<SemesterReport> {
  const tahunAjaranId = sanitizeString(input.tahunAjaranId || DEFAULT_ACADEMIC_YEAR.id, 128);
  const guruWaliId = sanitizeString(input.guruWaliId, 128);
  const reportId = makeSemesterReportDocId(tahunAjaranId, guruWaliId, input.semester);
  const nowIso = new Date().toISOString();

  const existingList = activeGasUrl ? store.semesterReports : getLocalSemesterReports();
  const existingItem = existingList.find((r) => r.id === reportId);

  const saved: SemesterReport = {
    ...(existingItem || {}),
    id: reportId,
    tahunAjaranId,
    tahunAjaranLabel: sanitizeString(input.tahunAjaranLabel || DEFAULT_ACADEMIC_YEAR.label, 60),
    guruWaliId,
    guruWaliName: sanitizeString(input.guruWaliName, 120),
    guruWaliNip: sanitizeString(input.guruWaliNip, 50),
    kelasScope: sanitizeString(input.kelasScope || 'ALL', 40),
    semester: input.semester,
    ringkasanTemuanUmum: sanitizeString(toSentenceCase(input.ringkasanTemuanUmum), 3000),
    rekomendasiTindakLanjut: sanitizeString(toSentenceCase(input.rekomendasiTindakLanjut), 3000),
    tanggalLaporan: sanitizeString(
      input.tanggalLaporan || new Date().toISOString().slice(0, 10),
      20
    ),
    createdAt: existingItem?.createdAt || nowIso,
    updatedAt: nowIso,
  };

  if (!activeGasUrl) {
    const next = existingItem
      ? existingList.map((r) => (r.id === reportId ? saved : r))
      : [saved, ...existingList];
    writeLocalCollection('semesterReports', next);
    return saved;
  }

  return runGasWrite('Menyimpan laporan semester ke Google Sheets...', async () => {
    await postGasAction(activeGasUrl, {
      action: 'upsertRecord',
      sheetName: 'LaporanSemester',
      idField: 'id',
      record: saved as unknown as Record<string, unknown>,
    });
    store.semesterReports = existingItem
      ? store.semesterReports.map((r) => (r.id === reportId ? saved : r))
      : [saved, ...store.semesterReports];
    notifyStore(['semesterReports']);
    return saved;
  });
}

export interface ApproveSemesterReportInput {
  reportId: string;
  approved: boolean;
  approvedAt: string;
  approvedBy: string;
  approvedByNip: string;
  supervisionNote: string;
}

export async function approveSemesterReport(
  input: ApproveSemesterReportInput
): Promise<void> {
  const nowIso = new Date().toISOString();
  const patch = {
    approved: Boolean(input.approved),
    approvedAt: sanitizeString(input.approvedAt || nowIso.slice(0, 10), 20),
    approvedBy: sanitizeString(input.approvedBy || 'Kepala Sekolah', 120),
    approvedByNip: sanitizeString(input.approvedByNip || '', 50),
    supervisionNote: sanitizeString(toSentenceCase(input.supervisionNote), 1500),
    updatedAt: nowIso,
  };

  if (!activeGasUrl) {
    writeLocalCollection(
      'semesterReports',
      getLocalSemesterReports().map((r) => (r.id === input.reportId ? { ...r, ...patch } : r))
    );
    return;
  }

  const target = store.semesterReports.find((r) => r.id === input.reportId);
  if (!target) throw new Error('Laporan semester tidak ditemukan.');
  const updated: SemesterReport = { ...target, ...patch };

  await runGasWrite('Menyimpan pengesahan Kepala Sekolah ke Google Sheets...', async () => {
    await postGasAction(activeGasUrl, {
      action: 'upsertRecord',
      sheetName: 'LaporanSemester',
      idField: 'id',
      record: updated as unknown as Record<string, unknown>,
    });
    store.semesterReports = store.semesterReports.map((r) =>
      r.id === input.reportId ? updated : r
    );
    notifyStore(['semesterReports']);
  });
}
