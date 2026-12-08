import { useEffect, useMemo, useRef, useState } from 'react';
import { AnimatePresence, motion } from 'motion/react';
import {
  AlertCircle,
  Award,
  BookOpen,
  Check,
  CheckCircle2,
  ChevronDown,
  Database,
  GraduationCap,
  Loader2,
  Pencil,
  ShieldCheck,
} from 'lucide-react';
import {
  getCurrentGasUrl,
  getSyncStatus,
  loadAllDataFromGas,
  refreshFromGoogleSheets,
  seedInitialDataIfEmpty,
  subscribeAcademicYears,
  subscribeGasUrl,
  subscribeKonsentrasiKeahlian,
  subscribeRombels,
  subscribeSchoolSettings,
  subscribeSyncStatus,
  subscribeUsers,
  wasAutoConnectedFromQuery,
  type SyncStatusInfo,
} from './services/googleSheetsService';
import {
  DEFAULT_ACADEMIC_YEAR,
  DEFAULT_KONSENTRASI_LIST,
  DEFAULT_SCHOOL_SETTINGS,
  type AcademicYear,
  type AppUser,
  type KonsentrasiKeahlian,
  type RombelItem,
  type SchoolSettings,
} from './types';
import { ErrorBoundary } from './components/ErrorBoundary';
import { ToastProvider, useToast } from './components/ToastProvider';
import { StudentWizard } from './components/StudentWizard';
import { GuruDashboard } from './components/GuruDashboard';
import { AdminDashboard } from './components/AdminDashboard';
import { AppGuideModal, type GuideRoleTab } from './components/AppGuideModal';
import { CanvasTransparentLogo } from './components/CanvasTransparentLogo';
import { SupervisiKepalaSekolahView } from './components/SupervisiKepalaSekolahView';
import { DatabaseConnectionModal } from './components/DatabaseConnectionModal';

type AppMode = 'siswa' | 'guru' | 'supervisi' | 'admin';

const ROLE_OPTIONS: {
  id: AppMode;
  label: string;
  description: string;
  icon: typeof Pencil;
  activeCardClass: string;
  activeIconClass: string;
  activeCheckClass: string;
  triggerIconClass: string;
}[] = [
  {
    id: 'siswa',
    label: 'Form Murid',
    description: 'Halaman pengisian profil & refleksi siswa (akses langsung tanpa PIN).',
    icon: Pencil,
    activeCardClass: 'bg-[#DCFCE7]/65 text-[#14532D] ring-1 ring-[#14532D]/25',
    activeIconClass: 'bg-[#14532D] text-white shadow-xs',
    activeCheckClass: 'bg-[#14532D] text-white',
    triggerIconClass: 'bg-[#DCFCE7] text-[#14532D]',
  },
  {
    id: 'guru',
    label: 'Guru Wali',
    description:
      'Dasbor ringkasan profil, grafik rombel, arsip lintas tahun ajaran & cetak laporan (PIN Guru Wali).',
    icon: GraduationCap,
    activeCardClass: 'bg-[#DCFCE7]/65 text-[#14532D] ring-1 ring-[#14532D]/25',
    activeIconClass: 'bg-[#14532D] text-white shadow-xs',
    activeCheckClass: 'bg-[#14532D] text-white',
    triggerIconClass: 'bg-[#DCFCE7] text-[#14532D]',
  },
  {
    id: 'supervisi',
    label: 'Supervisi Kepsek',
    description:
      'Monitoring Kepala Sekolah (read-only): pantau progres Guru Wali, tinjau & sahkan laporan semester.',
    icon: Award,
    activeCardClass: 'bg-[#DCFCE7]/65 text-[#14532D] ring-1 ring-[#14532D]/25',
    activeIconClass: 'bg-[#14532D] text-white shadow-xs',
    activeCheckClass: 'bg-[#14532D] text-white',
    triggerIconClass: 'bg-[#DCFCE7] text-[#14532D]',
  },
  {
    id: 'admin',
    label: 'Mode Admin',
    description:
      'Super Admin: tahun ajaran, konsentrasi keahlian, banner, kop surat, data siswa & pengguna (PIN Admin).',
    icon: ShieldCheck,
    activeCardClass: 'bg-[#FDECE6] text-[#9A3412] ring-1 ring-[#F6C8B6]',
    activeIconClass: 'bg-[#C85A32] text-white shadow-xs',
    activeCheckClass: 'bg-[#C85A32] text-white',
    triggerIconClass: 'bg-[#FDECE6] text-[#9A3412]',
  },
];

const ADMIN_SESSION_STORAGE_KEY = 'siapa_diriku_admin_session';
const GURU_SESSION_STORAGE_KEY = 'siapa_diriku_guru_session';
const SUPERVISOR_SESSION_STORAGE_KEY = 'siapa_diriku_supervisor_session';
const ACTIVE_MODE_SESSION_KEY = 'siapa_diriku_active_mode';

function loadSavedAdminSession(): AppUser | null {
  try {
    const raw = window.sessionStorage.getItem(ADMIN_SESSION_STORAGE_KEY);
    if (!raw) return null;
    const parsed = JSON.parse(raw) as Partial<AppUser>;
    if (parsed && parsed.role === 'admin' && parsed.id) {
      return {
        id: parsed.id,
        nama: parsed.nama || 'Administrator Sekolah',
        nip: parsed.nip || '',
        role: 'admin',
        pin: parsed.pin || '123456',
        rombels: Array.isArray(parsed.rombels) ? parsed.rombels : [],
        nomorWa: parsed.nomorWa || '',
        whatsapp: parsed.whatsapp || '',
        email: parsed.email || '',
      };
    }
    return null;
  } catch {
    return null;
  }
}

function loadSavedGuruSession(): AppUser | null {
  try {
    const raw = window.sessionStorage.getItem(GURU_SESSION_STORAGE_KEY);
    if (!raw) return null;
    const parsed = JSON.parse(raw) as Partial<AppUser>;
    if (parsed && parsed.id && parsed.nama) {
      return {
        id: parsed.id,
        nama: parsed.nama,
        nip: parsed.nip || '',
        role: parsed.role === 'admin' ? 'admin' : 'guru',
        pin: parsed.pin || '',
        rombels: Array.isArray(parsed.rombels) ? parsed.rombels : [],
        nomorWa: parsed.nomorWa || '',
        whatsapp: parsed.whatsapp || '',
        email: parsed.email || '',
      };
    }
    return null;
  } catch {
    return null;
  }
}

function loadSavedSupervisorSession(): boolean {
  try {
    return window.sessionStorage.getItem(SUPERVISOR_SESSION_STORAGE_KEY) === 'true';
  } catch {
    return false;
  }
}

function loadSavedMode(): AppMode {
  try {
    const saved = window.sessionStorage.getItem(ACTIVE_MODE_SESSION_KEY);
    if (saved === 'siswa' || saved === 'guru' || saved === 'supervisi' || saved === 'admin') {
      return saved;
    }
    return 'siswa';
  } catch {
    return 'siswa';
  }
}

function AppContent() {
  const { showToast } = useToast();
  const [mode, setMode] = useState<AppMode>(() => loadSavedMode());
  const [roleMenuOpen, setRoleMenuOpen] = useState(false);
  const [guideModalOpen, setGuideModalOpen] = useState(false);
  const [gasUrl, setGasUrl] = useState<string>(() => getCurrentGasUrl());
  const [syncInfo, setSyncInfo] = useState<SyncStatusInfo>(() => getSyncStatus());
  const [demoDismissed, setDemoDismissed] = useState(false);
  const [connectionModalOpen, setConnectionModalOpen] = useState<boolean>(() => !getCurrentGasUrl());
  const [settings, setSettings] = useState<SchoolSettings>(DEFAULT_SCHOOL_SETTINGS);
  const [academicYears, setAcademicYears] = useState<AcademicYear[]>([]);
  const [konsentrasiList, setKonsentrasiList] = useState<KonsentrasiKeahlian[]>([]);
  const [rombels, setRombels] = useState<RombelItem[]>([]);
  const [allUsers, setAllUsers] = useState<AppUser[]>([]);
  const [activeGuru, setActiveGuru] = useState<AppUser | null>(() => loadSavedGuruSession());
  const [activeAdmin, setActiveAdmin] = useState<AppUser | null>(() => loadSavedAdminSession());
  const [activeSupervisor, setActiveSupervisor] = useState<boolean>(() =>
    loadSavedSupervisorSession()
  );

  const roleMenuRef = useRef<HTMLDivElement | null>(null);
  const autoConnectNotifiedRef = useRef(false);

  useEffect(() => {
    const unsubGasUrl = subscribeGasUrl((nextUrl) => {
      setGasUrl(nextUrl);
      if (nextUrl) {
        setDemoDismissed(false);
      } else if (!demoDismissed) {
        setConnectionModalOpen(true);
      }
    });
    const unsubSync = subscribeSyncStatus((status) => {
      setSyncInfo(status);
    });
    return () => {
      unsubGasUrl();
      unsubSync();
    };
  }, [demoDismissed]);

  useEffect(() => {
    if (wasAutoConnectedFromQuery && !autoConnectNotifiedRef.current) {
      autoConnectNotifiedRef.current = true;
      showToast(
        'success',
        'Terhubung ke Google Sheets Sekolah',
        'Tautan aplikasi otomatis menyimpan database sekolah ke perangkat Anda.'
      );
    }
  }, [showToast]);

  useEffect(() => {
    void seedInitialDataIfEmpty().catch((err) => {
      const msg = err instanceof Error ? err.message : 'Gagal memuat data Google Sheets.';
      showToast('error', 'Gagal Memuat Database', msg);
    });
    const unsubSettings = subscribeSchoolSettings((data) => {
      setSettings(data);
    });
    const unsubYears = subscribeAcademicYears((list) => {
      setAcademicYears(list);
    });
    const unsubKonsentrasi = subscribeKonsentrasiKeahlian((list) => {
      setKonsentrasiList(list);
    });
    const unsubRombels = subscribeRombels((list) => {
      setRombels(list);
    });
    const unsubUsers = subscribeUsers((list) => {
      setAllUsers(list);
    });
    return () => {
      unsubSettings();
      unsubYears();
      unsubKonsentrasi();
      unsubRombels();
      unsubUsers();
    };
  }, [gasUrl, showToast]);

  // Derive Guru Wali list from `users` collection for Student Form Step 1
  const guruWaliList = useMemo<AppUser[]>(() => {
    const gurus = allUsers.filter((u) => u.role === 'guru');
    return gurus.length > 0 ? gurus : allUsers;
  }, [allUsers]);

  // Derive active academic year with clean fallback
  const effectiveAcademicYears = useMemo<AcademicYear[]>(() => {
    if (academicYears.length > 0) return academicYears;
    return [
      {
        id: settings.activeAcademicYearId || DEFAULT_ACADEMIC_YEAR.id,
        tahun: (settings.activeAcademicYearLabel || settings.academicYear || '2026/2027').split(' ')[0] || '2026/2027',
        semester: (settings.activeAcademicYearLabel || settings.academicYear || '').includes('Genap')
          ? 'Genap'
          : 'Ganjil',
        label: settings.activeAcademicYearLabel || settings.academicYear || DEFAULT_ACADEMIC_YEAR.label,
        isActive: true,
      },
    ];
  }, [academicYears, settings.activeAcademicYearId, settings.activeAcademicYearLabel, settings.academicYear]);

  const activeAcademicYear = useMemo<AcademicYear>(() => {
    return (
      effectiveAcademicYears.find((y) => y.isActive) ||
      effectiveAcademicYears.find((y) => y.id === settings.activeAcademicYearId) ||
      effectiveAcademicYears[0] ||
      DEFAULT_ACADEMIC_YEAR
    );
  }, [effectiveAcademicYears, settings.activeAcademicYearId]);

  const effectiveKonsentrasi = useMemo<KonsentrasiKeahlian[]>(() => {
    return konsentrasiList.length > 0 ? konsentrasiList : DEFAULT_KONSENTRASI_LIST;
  }, [konsentrasiList]);

  // Active rombels for the active academic year (fallback to settings.classes if rombels collection not yet populated)
  const activeRombels = useMemo<RombelItem[]>(() => {
    const filtered = rombels.filter(
      (r) => r.tahunAjaranId === activeAcademicYear.id && r.isActive
    );
    if (filtered.length > 0) return filtered;
    if (rombels.length > 0) {
      return [];
    }
    return settings.classes.map((cls) => ({
      id: cls.id,
      namaKelas: cls.kelas,
      normalizedKey: `${activeAcademicYear.id}__${cls.id}`,
      konsentrasiId: 'kk_default',
      konsentrasiKeahlian: cls.konsentrasiKeahlian,
      tahunAjaranId: activeAcademicYear.id,
      tahunAjaranLabel: activeAcademicYear.label,
      createdByUserId: '',
      createdByName: 'Sistem',
      isActive: true,
    }));
  }, [rombels, activeAcademicYear, settings.classes]);

  useEffect(() => {
    if (!roleMenuOpen) return;

    const handlePointerDown = (event: MouseEvent | TouchEvent) => {
      if (roleMenuRef.current && !roleMenuRef.current.contains(event.target as Node)) {
        setRoleMenuOpen(false);
      }
    };

    const handleKeyDown = (event: KeyboardEvent) => {
      if (event.key === 'Escape') {
        setRoleMenuOpen(false);
      }
    };

    document.addEventListener('mousedown', handlePointerDown);
    document.addEventListener('touchstart', handlePointerDown, { passive: true });
    document.addEventListener('keydown', handleKeyDown);
    return () => {
      document.removeEventListener('mousedown', handlePointerDown);
      document.removeEventListener('touchstart', handlePointerDown);
      document.removeEventListener('keydown', handleKeyDown);
    };
  }, [roleMenuOpen]);

  const handleGuruSessionSave = (user: AppUser) => {
    setActiveGuru(user);
    try {
      window.sessionStorage.setItem(GURU_SESSION_STORAGE_KEY, JSON.stringify(user));
    } catch {
      // ignore sessionStorage error
    }
  };

  const handleFullSignOut = async () => {
    setActiveGuru(null);
    try {
      window.sessionStorage.removeItem(GURU_SESSION_STORAGE_KEY);
    } catch {
      // ignore sessionStorage error
    }
  };

  const handleAdminSessionSave = (user: AppUser) => {
    setActiveAdmin(user);
    try {
      window.sessionStorage.setItem(ADMIN_SESSION_STORAGE_KEY, JSON.stringify(user));
    } catch {
      // ignore sessionStorage error
    }
  };

  const handleAdminLogout = () => {
    setActiveAdmin(null);
    try {
      window.sessionStorage.removeItem(ADMIN_SESSION_STORAGE_KEY);
    } catch {
      // ignore sessionStorage error
    }
  };

  const handleSupervisorLogin = () => {
    setActiveSupervisor(true);
    try {
      window.sessionStorage.setItem(SUPERVISOR_SESSION_STORAGE_KEY, 'true');
    } catch {
      // ignore sessionStorage error
    }
  };

  const handleSupervisorLogout = () => {
    setActiveSupervisor(false);
    try {
      window.sessionStorage.removeItem(SUPERVISOR_SESSION_STORAGE_KEY);
    } catch {
      // ignore sessionStorage error
    }
  };

  const activeRole = ROLE_OPTIONS.find((r) => r.id === mode) || ROLE_OPTIONS[0];
  const ActiveRoleIcon = activeRole.icon;

  const handleSelectRole = (nextMode: AppMode) => {
    setMode(nextMode);
    setRoleMenuOpen(false);
    try {
      window.sessionStorage.setItem(ACTIVE_MODE_SESSION_KEY, nextMode);
    } catch {
      // ignore sessionStorage error
    }
  };

  return (
    <div className="min-h-screen flex flex-col bg-[#F0F6FA] text-slate-900">
      {/* Clean Mobile-First Header with Role Switcher Dropdown */}
      <header className="relative z-40 bg-white/95 border-b border-[#D5E3EC]">
        <div className="mx-auto max-w-[1360px] px-4 sm:px-6 lg:px-8 h-16 flex items-center justify-between gap-4">
          {/* Brand Logo & Wordmark */}
          <button
            type="button"
            onClick={() => handleSelectRole('siswa')}
            className="inline-flex items-center gap-2.5 font-display text-lg sm:text-xl font-bold tracking-tight text-[#14532D] whitespace-nowrap shrink-0 hover:text-[#166534] transition-colors cursor-pointer"
          >
            <CanvasTransparentLogo
              src="/logo-siapa-diriku.png"
              alt="Logo SIAPA DIRIKU?"
              className="h-10 w-auto sm:h-11 object-contain p-0.5"
            />
            <span>SIAPA DIRIKU?</span>
          </button>

          {/* Sync Status + Guide Modal Trigger + Role Switcher Dropdown Selector */}
          <div className="flex items-center gap-2 sm:gap-2.5 shrink-0">
            <button
              type="button"
              onClick={() => {
                if (gasUrl && syncInfo.state === 'error') {
                  void refreshFromGoogleSheets().catch(() => {
                    setConnectionModalOpen(true);
                  });
                } else {
                  setConnectionModalOpen(true);
                }
              }}
              title={
                gasUrl
                  ? syncInfo.errorDetail || 'Kelola koneksi Google Sheets sekolah'
                  : 'Hubungkan database Google Sheets sekolah'
              }
              className={`hidden md:inline-flex min-h-[42px] items-center gap-1.5 rounded-2xl border px-3 py-1.5 text-xs font-semibold transition-all whitespace-nowrap shrink-0 cursor-pointer ${
                !gasUrl
                  ? 'border-amber-200 bg-amber-50/90 text-amber-900 hover:bg-amber-100/80'
                  : syncInfo.state === 'error'
                    ? 'border-rose-200 bg-rose-50 text-rose-700 hover:bg-rose-100'
                    : syncInfo.state === 'saving' || syncInfo.state === 'loading'
                      ? 'border-[#D5E3EC] bg-[#F0F6FA] text-[#14532D]'
                      : 'border-[#BBF7D0] bg-[#DCFCE7]/60 text-[#14532D] hover:bg-[#DCFCE7]'
              }`}
            >
              {!gasUrl ? (
                <>
                  <Database className="h-3.5 w-3.5 shrink-0 text-amber-700" />
                  <span>Hubungkan Sheets</span>
                </>
              ) : syncInfo.state === 'saving' || syncInfo.state === 'loading' ? (
                <>
                  <Loader2 className="h-3.5 w-3.5 shrink-0 animate-spin text-[#14532D]" />
                  <span>{syncInfo.state === 'saving' ? 'Menyimpan ke Google Sheets...' : 'Memuat Sheets...'}</span>
                </>
              ) : syncInfo.state === 'error' ? (
                <>
                  <AlertCircle className="h-3.5 w-3.5 shrink-0 text-rose-600" />
                  <span>Gagal sinkronisasi</span>
                </>
              ) : (
                <>
                  <CheckCircle2 className="h-3.5 w-3.5 shrink-0 text-[#14532D]" />
                  <span>Tersinkronisasi</span>
                </>
              )}
            </button>

            <button
              type="button"
              onClick={() => setGuideModalOpen(true)}
              aria-label="Buka panduan penggunaan dan konfigurasi aplikasi"
              className="inline-flex min-h-[42px] items-center gap-2 rounded-2xl border border-[#D5E3EC] bg-[#F0F6FA]/75 px-3 sm:px-3.5 py-1.5 text-xs sm:text-sm font-semibold text-[#14532D] hover:border-[#14532D]/40 hover:bg-[#DCFCE7]/50 transition-all whitespace-nowrap cursor-pointer"
            >
              <BookOpen className="h-4 w-4 shrink-0 text-[#14532D]" />
              <span>Panduan</span>
            </button>

            <div className="relative shrink-0" ref={roleMenuRef}>
              <button
                type="button"
                onClick={() => setRoleMenuOpen((prev) => !prev)}
                aria-haspopup="menu"
                aria-expanded={roleMenuOpen}
                aria-label="Pilih peran tampilan aplikasi"
                className={`inline-flex min-h-[42px] items-center gap-2.5 rounded-2xl border bg-white pl-2.5 pr-3.5 py-1.5 text-sm font-semibold text-[#14532D] transition-all whitespace-nowrap shrink-0 cursor-pointer ${
                  roleMenuOpen
                    ? 'border-[#14532D] ring-4 ring-[#14532D]/10 shadow-xs'
                    : 'border-[#D5E3EC] hover:border-[#14532D]/40 hover:bg-[#F0F6FA] shadow-2xs'
                }`}
              >
                <span
                  className={`flex h-7 w-7 shrink-0 items-center justify-center rounded-xl transition-colors ${activeRole.triggerIconClass}`}
                >
                  <ActiveRoleIcon className="h-3.5 w-3.5" />
                </span>
                <span>{activeRole.label}</span>
                <ChevronDown
                  className={`h-4 w-4 text-slate-400 transition-transform duration-200 ${
                    roleMenuOpen ? 'rotate-180 text-[#14532D]' : ''
                  }`}
                />
              </button>

              <AnimatePresence>
                {roleMenuOpen && (
                  <motion.div
                    key="role-switcher-menu"
                    role="menu"
                    aria-label="Pilihan Peran Pengguna"
                    initial={{ opacity: 0, y: 8, scale: 0.97 }}
                    animate={{ opacity: 1, y: 0, scale: 1 }}
                    exit={{ opacity: 0, y: 6, scale: 0.97 }}
                    transition={{ duration: 0.16, ease: [0.16, 1, 0.3, 1] }}
                    className="absolute right-0 mt-2.5 w-[min(calc(100vw-2rem),21.5rem)] origin-top-right rounded-2xl border border-[#D5E3EC] bg-white p-2 shadow-xl shadow-[#14532D]/10"
                  >
                    <div className="px-3 pt-1.5 pb-2 border-b border-[#E6F0F6]">
                      <p className="text-xs font-semibold text-[#14532D]/75">
                        Pilih Tampilan &amp; Peran
                      </p>
                    </div>

                    <div className="mt-1.5 space-y-1">
                      {ROLE_OPTIONS.map((option) => {
                        const Icon = option.icon;
                        const isActive = mode === option.id;
                        return (
                          <button
                            key={option.id}
                            type="button"
                            role="menuitemradio"
                            aria-checked={isActive}
                            onClick={() => handleSelectRole(option.id)}
                            className={`flex w-full items-start gap-3 rounded-xl p-3 text-left transition-colors ${
                              isActive
                                ? option.activeCardClass
                                : 'text-slate-700 hover:bg-[#F0F6FA]'
                            }`}
                          >
                            <span
                              className={`mt-0.5 flex h-9 w-9 shrink-0 items-center justify-center rounded-xl transition-colors ${
                                isActive
                                  ? option.activeIconClass
                                  : 'bg-[#F0F6FA] text-[#14532D]/75 border border-[#D5E3EC]'
                              }`}
                            >
                              <Icon className="h-4 w-4" />
                            </span>

                            <span className="min-w-0 flex-1">
                              <span className="flex items-center justify-between gap-2">
                                <span className="text-sm font-bold text-[#14532D]">
                                  {option.label}
                                </span>
                                {isActive && (
                                  <span
                                    className={`flex h-5 w-5 shrink-0 items-center justify-center rounded-full ${option.activeCheckClass}`}
                                  >
                                    <Check className="h-3 w-3" />
                                  </span>
                                )}
                              </span>
                              <span className="mt-0.5 block text-xs leading-relaxed text-slate-600">
                                {option.description}
                              </span>
                            </span>
                          </button>
                        );
                      })}
                    </div>

                    <div className="mt-2 pt-2 border-t border-[#E6F0F6]">
                      <button
                        type="button"
                        onClick={() => {
                          setRoleMenuOpen(false);
                          setGuideModalOpen(true);
                        }}
                        className="flex w-full items-center justify-between gap-2 rounded-xl bg-[#F0F6FA] px-3 py-2.5 text-xs font-bold text-[#14532D] hover:bg-[#DCFCE7]/60 transition-colors cursor-pointer"
                      >
                        <span className="inline-flex items-center gap-2">
                          <BookOpen className="h-4 w-4 text-[#C85A32]" />
                          <span>Buku Panduan Visual &amp; Unduh PDF A4</span>
                        </span>
                        <span className="rounded bg-white px-1.5 py-0.5 text-[10px] font-extrabold text-[#C85A32] border border-[#D5E3EC]">
                          PDF
                        </span>
                      </button>
                    </div>
                  </motion.div>
                )}
              </AnimatePresence>
            </div>
          </div>
        </div>
      </header>

      {/* Main Content Viewport */}
      <main className="flex-1">
        {!gasUrl ? (
          <div className="bg-amber-50/95 border-b border-amber-200/80 px-4 py-2 text-xs text-amber-950">
            <div className="mx-auto max-w-[1360px] flex flex-wrap items-center justify-between gap-2">
              <p className="flex items-center gap-2 font-medium leading-snug">
                <Database className="h-3.5 w-3.5 shrink-0 text-amber-700" aria-hidden="true" />
                <span>
                  Mode Demo Lokal aktif — Data disimpan sementara di browser. Hubungkan Google
                  Sheets sekolah agar data tersimpan permanen &amp; bersama.
                </span>
              </p>
              <div className="flex flex-wrap items-center gap-2 shrink-0">
                <button
                  type="button"
                  onClick={() => setConnectionModalOpen(true)}
                  className="inline-flex shrink-0 items-center gap-1.5 rounded-lg bg-[#14532D] px-2.5 py-1 text-[11px] font-semibold text-white hover:bg-[#166534] transition-colors whitespace-nowrap cursor-pointer"
                >
                  <Database className="h-3.5 w-3.5" />
                  <span>Hubungkan Google Sheets</span>
                </button>
                {mode !== 'admin' && (
                  <button
                    type="button"
                    onClick={() => handleSelectRole('admin')}
                    className="inline-flex shrink-0 items-center gap-1.5 rounded-lg border border-amber-300 bg-white px-2.5 py-1 text-[11px] font-semibold text-amber-950 hover:bg-amber-100/70 transition-colors whitespace-nowrap cursor-pointer"
                  >
                    <ShieldCheck className="h-3.5 w-3.5" />
                    <span>Mode Admin (PIN 123456)</span>
                  </button>
                )}
              </div>
            </div>
          </div>
        ) : (
          (syncInfo.state === 'saving' || syncInfo.state === 'loading' || syncInfo.state === 'error') && (
            <div
              className={`border-b px-4 py-1.5 text-xs ${
                syncInfo.state === 'error'
                  ? 'bg-rose-50 border-rose-200 text-rose-800'
                  : 'bg-[#DCFCE7]/50 border-[#BBF7D0] text-[#14532D]'
              }`}
            >
              <div className="mx-auto max-w-[1360px] flex flex-wrap items-center justify-between gap-2">
                <span className="inline-flex items-center gap-2 font-semibold">
                  {syncInfo.state === 'error' ? (
                    <AlertCircle className="h-3.5 w-3.5 shrink-0 text-rose-600" />
                  ) : (
                    <Loader2 className="h-3.5 w-3.5 shrink-0 animate-spin text-[#14532D]" />
                  )}
                  <span>{syncInfo.message}</span>
                  {syncInfo.errorDetail && (
                    <span className="font-normal opacity-85">— {syncInfo.errorDetail}</span>
                  )}
                </span>
                {syncInfo.state === 'error' && (
                  <div className="flex items-center gap-2">
                    <button
                      type="button"
                      onClick={() => void loadAllDataFromGas(true).catch(() => undefined)}
                      className="rounded-lg bg-rose-700 px-2.5 py-1 text-[11px] font-semibold text-white hover:bg-rose-800 whitespace-nowrap cursor-pointer"
                    >
                      Coba Muat Ulang
                    </button>
                    <button
                      type="button"
                      onClick={() => setConnectionModalOpen(true)}
                      className="rounded-lg border border-rose-300 bg-white px-2.5 py-1 text-[11px] font-semibold text-rose-800 hover:bg-rose-50 whitespace-nowrap cursor-pointer"
                    >
                      Atur Koneksi
                    </button>
                  </div>
                )}
              </div>
            </div>
          )
        )}

        {mode === 'siswa' && (
          <StudentWizard
            settings={settings}
            activeAcademicYear={activeAcademicYear}
            activeRombels={activeRombels}
            allRombels={rombels}
            guruWaliList={guruWaliList}
            onOpenSupervisi={() => handleSelectRole('supervisi')}
          />
        )}

        {mode === 'guru' && (
          <GuruDashboard
            settings={settings}
            academicYears={effectiveAcademicYears}
            activeAcademicYear={activeAcademicYear}
            konsentrasiList={effectiveKonsentrasi}
            rombels={rombels}
            activeStaff={activeGuru}
            onStaffLogin={handleGuruSessionSave}
            onStaffUpdate={handleGuruSessionSave}
            onStaffLogout={handleFullSignOut}
          />
        )}

        {mode === 'supervisi' && (
          <SupervisiKepalaSekolahView
            settings={settings}
            academicYears={effectiveAcademicYears}
            activeAcademicYear={activeAcademicYear}
            rombels={rombels}
            isAuthenticated={activeSupervisor}
            onLoginSuccess={handleSupervisorLogin}
            onLogout={handleSupervisorLogout}
          />
        )}

        {mode === 'admin' && (
          <AdminDashboard
            settings={settings}
            academicYears={effectiveAcademicYears}
            activeAcademicYear={activeAcademicYear}
            konsentrasiList={effectiveKonsentrasi}
            rombels={rombels}
            activeAdmin={activeAdmin}
            onAdminLogin={handleAdminSessionSave}
            onAdminUpdate={handleAdminSessionSave}
            onAdminLogout={handleAdminLogout}
          />
        )}
      </main>

      {/* Quiet Footer */}
      <footer className="mt-12 border-t border-[#D5E3EC] bg-white/90">
        <div className="mx-auto max-w-[1360px] px-4 sm:px-6 lg:px-8 py-5 flex flex-col sm:flex-row items-center justify-between gap-2 text-xs text-slate-600">
          <div className="flex items-center gap-2.5">
            <CanvasTransparentLogo
              src="/logo-siapa-diriku.png"
              alt="Logo SIAPA DIRIKU?"
              className="h-7 w-auto object-contain p-0.5"
            />
            <p>
              <strong className="font-semibold text-[#14532D]">SIAPA DIRIKU?</strong> · Kenali Diri,
              Raih Masa Depan · {settings.schoolName}
            </p>
          </div>
          <div className="flex flex-wrap items-center gap-3">
            <button
              type="button"
              onClick={() => setGuideModalOpen(true)}
              className="inline-flex items-center gap-1.5 font-semibold text-[#14532D] hover:text-[#C85A32] hover:underline cursor-pointer"
            >
              <BookOpen className="h-3.5 w-3.5" />
              <span>Panduan Penggunaan &amp; Unduh PDF A4</span>
            </button>
            <span className="text-slate-300">|</span>
            <p className="tabular-nums">Tahun Ajaran Aktif: {activeAcademicYear.label}</p>
          </div>
        </div>
      </footer>

      {/* Modal Panduan Penggunaan & Konfigurasi Aplikasi (dengan Ilustrasi SVG & Unduh PDF A4) */}
      <AppGuideModal
        isOpen={guideModalOpen}
        onClose={() => setGuideModalOpen(false)}
        initialTab={(mode === 'siswa' ? 'murid' : mode) as GuideRoleTab}
        settings={settings}
        activeAcademicYear={activeAcademicYear}
      />

      {/* Modal Setup Awal / Kelola Koneksi Database Google Sheets */}
      <DatabaseConnectionModal
        isOpen={connectionModalOpen}
        currentGasUrl={gasUrl}
        onClose={() => setConnectionModalOpen(false)}
        onEnterDemoMode={() => {
          setDemoDismissed(true);
          setConnectionModalOpen(false);
        }}
        onOpenGuide={() => {
          setConnectionModalOpen(false);
          setMode('admin');
          setGuideModalOpen(true);
        }}
      />
    </div>
  );
}

export default function App() {
  return (
    <ErrorBoundary>
      <ToastProvider>
        <AppContent />
      </ToastProvider>
    </ErrorBoundary>
  );
}
