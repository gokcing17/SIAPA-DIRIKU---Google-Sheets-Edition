import {
  DEFAULT_ACADEMIC_YEAR,
  DEFAULT_KONSENTRASI_LIST,
  DEFAULT_ROMBELS_SEED,
  DEFAULT_SCHOOL_SETTINGS,
  type AcademicYear,
  type AppUser,
  type KonsentrasiKeahlian,
  type MentoringLog,
  type RombelItem,
  type SchoolSettings,
  type SemesterReport,
  type StudentProfile,
} from '../types';

export type LocalDemoKey =
  | 'settings'
  | 'academicYears'
  | 'konsentrasi'
  | 'rombels'
  | 'students'
  | 'receipts'
  | 'users'
  | 'mentoringLogs'
  | 'semesterReports';

const STORAGE_KEYS: Record<LocalDemoKey, string> = {
  settings: 'siapa_diriku_demo_settings',
  academicYears: 'siapa_diriku_demo_academic_years',
  konsentrasi: 'siapa_diriku_demo_konsentrasi',
  rombels: 'siapa_diriku_demo_rombels',
  students: 'siapa_diriku_demo_students',
  receipts: 'siapa_diriku_demo_receipts',
  users: 'siapa_diriku_demo_users',
  mentoringLogs: 'siapa_diriku_demo_mentoring_logs',
  semesterReports: 'siapa_diriku_demo_semester_reports',
};

const SEEDED_FLAG_KEY = 'siapa_diriku_demo_seeded_v1';

export type LocalReceiptRecord = StudentProfile & { studentId: string };

const DEFAULT_DEMO_GURU_USER: AppUser = {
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

const listeners = new Map<LocalDemoKey, Set<() => void>>();
const memoryFallback = new Map<string, string>();
let storageBridgeAttached = false;

function ensureStorageBridge(): void {
  if (storageBridgeAttached || typeof window === 'undefined') return;
  storageBridgeAttached = true;
  window.addEventListener('storage', (event) => {
    if (!event.key) return;
    (Object.keys(STORAGE_KEYS) as LocalDemoKey[]).forEach((k) => {
      if (STORAGE_KEYS[k] === event.key) {
        notifyKey(k);
      }
    });
  });
}

function readRaw(storageKey: string): string | null {
  try {
    if (typeof window !== 'undefined' && window.localStorage) {
      return window.localStorage.getItem(storageKey);
    }
  } catch {
    // ignore restricted storage
  }
  return memoryFallback.get(storageKey) ?? null;
}

function writeRaw(storageKey: string, value: string): void {
  memoryFallback.set(storageKey, value);
  try {
    if (typeof window !== 'undefined' && window.localStorage) {
      window.localStorage.setItem(storageKey, value);
    }
  } catch {
    // ignore quota / restricted iframe errors
  }
}

function notifyKey(key: LocalDemoKey): void {
  const subs = listeners.get(key);
  if (!subs) return;
  subs.forEach((cb) => {
    try {
      cb();
    } catch {
      // ignore subscriber callback error
    }
  });
}

export function ensureLocalDemoSeeded(): void {
  ensureStorageBridge();
  if (readRaw(SEEDED_FLAG_KEY) === '1') return;

  if (!readRaw(STORAGE_KEYS.settings)) {
    writeRaw(STORAGE_KEYS.settings, JSON.stringify(DEFAULT_SCHOOL_SETTINGS));
  }
  if (!readRaw(STORAGE_KEYS.academicYears)) {
    writeRaw(STORAGE_KEYS.academicYears, JSON.stringify([DEFAULT_ACADEMIC_YEAR]));
  }
  if (!readRaw(STORAGE_KEYS.konsentrasi)) {
    writeRaw(STORAGE_KEYS.konsentrasi, JSON.stringify(DEFAULT_KONSENTRASI_LIST));
  }
  if (!readRaw(STORAGE_KEYS.rombels)) {
    const nowIso = new Date().toISOString();
    const seededRombels: RombelItem[] = DEFAULT_ROMBELS_SEED.map((r) => ({
      ...r,
      guruWaliId: DEFAULT_DEMO_GURU_USER.id,
      guruWaliName: DEFAULT_DEMO_GURU_USER.nama,
      createdAt: nowIso,
      updatedAt: nowIso,
    }));
    writeRaw(STORAGE_KEYS.rombels, JSON.stringify(seededRombels));
  }
  if (!readRaw(STORAGE_KEYS.users)) {
    const nowIso = new Date().toISOString();
    writeRaw(
      STORAGE_KEYS.users,
      JSON.stringify([
        {
          ...DEFAULT_DEMO_GURU_USER,
          createdAt: nowIso,
          updatedAt: nowIso,
        },
      ])
    );
  }
  if (!readRaw(STORAGE_KEYS.students)) {
    writeRaw(STORAGE_KEYS.students, JSON.stringify([]));
  }
  if (!readRaw(STORAGE_KEYS.receipts)) {
    writeRaw(STORAGE_KEYS.receipts, JSON.stringify({}));
  }
  if (!readRaw(STORAGE_KEYS.mentoringLogs)) {
    writeRaw(STORAGE_KEYS.mentoringLogs, JSON.stringify([]));
  }
  if (!readRaw(STORAGE_KEYS.semesterReports)) {
    writeRaw(STORAGE_KEYS.semesterReports, JSON.stringify([]));
  }
  writeRaw(SEEDED_FLAG_KEY, '1');
}

export function readLocalCollection<T>(key: LocalDemoKey, fallback: T): T {
  ensureLocalDemoSeeded();
  const raw = readRaw(STORAGE_KEYS[key]);
  if (!raw) return fallback;
  try {
    return JSON.parse(raw) as T;
  } catch {
    return fallback;
  }
}

export function writeLocalCollection<T>(key: LocalDemoKey, value: T): void {
  ensureLocalDemoSeeded();
  writeRaw(STORAGE_KEYS[key], JSON.stringify(value));
  notifyKey(key);
}

export function subscribeLocalCollection<T>(
  key: LocalDemoKey,
  fallback: T,
  onChange: (value: T) => void
): () => void {
  ensureLocalDemoSeeded();
  let set = listeners.get(key);
  if (!set) {
    set = new Set();
    listeners.set(key, set);
  }
  const emit = () => {
    onChange(readLocalCollection<T>(key, fallback));
  };
  set.add(emit);
  emit();
  return () => {
    set?.delete(emit);
  };
}

export function getLocalSchoolSettings(): SchoolSettings {
  const data = readLocalCollection<Partial<SchoolSettings>>(
    'settings',
    DEFAULT_SCHOOL_SETTINGS
  );
  return {
    ...DEFAULT_SCHOOL_SETTINGS,
    ...data,
    adminPin:
      typeof data.adminPin === 'string' && data.adminPin.trim().length >= 4
        ? data.adminPin.trim()
        : DEFAULT_SCHOOL_SETTINGS.adminPin || '123456',
    supervisiPin:
      typeof data.supervisiPin === 'string'
        ? data.supervisiPin.trim()
        : DEFAULT_SCHOOL_SETTINGS.supervisiPin || '123456',
    headmasterName:
      typeof data.headmasterName === 'string'
        ? data.headmasterName
        : DEFAULT_SCHOOL_SETTINGS.headmasterName || '',
    classes: Array.isArray(data.classes) ? data.classes : DEFAULT_SCHOOL_SETTINGS.classes,
  };
}

export function getLocalAcademicYears(): AcademicYear[] {
  const list = readLocalCollection<AcademicYear[]>('academicYears', [DEFAULT_ACADEMIC_YEAR]);
  return [...list].sort((a, b) => (b.tahun || '').localeCompare(a.tahun || ''));
}

export function getLocalKonsentrasi(): KonsentrasiKeahlian[] {
  const list = readLocalCollection<KonsentrasiKeahlian[]>(
    'konsentrasi',
    DEFAULT_KONSENTRASI_LIST
  );
  return [...list].sort((a, b) => (a.nama || '').localeCompare(b.nama || ''));
}

export function getLocalRombels(): RombelItem[] {
  const list = readLocalCollection<RombelItem[]>('rombels', []);
  return [...list].sort((a, b) => (a.namaKelas || '').localeCompare(b.namaKelas || ''));
}

export function getLocalStudents(): StudentProfile[] {
  return readLocalCollection<StudentProfile[]>('students', []);
}

export function getLocalReceipts(): Record<string, LocalReceiptRecord> {
  return readLocalCollection<Record<string, LocalReceiptRecord>>('receipts', {});
}

export function getLocalUsers(): AppUser[] {
  return readLocalCollection<AppUser[]>('users', []);
}

export function getLocalMentoringLogs(): MentoringLog[] {
  const list = readLocalCollection<MentoringLog[]>('mentoringLogs', []);
  return [...list].sort((a, b) =>
    (b.tanggalPertemuan || '').localeCompare(a.tanggalPertemuan || '')
  );
}

export function getLocalSemesterReports(): SemesterReport[] {
  return readLocalCollection<SemesterReport[]>('semesterReports', []);
}
