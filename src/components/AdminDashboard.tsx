import React, { useEffect, useMemo, useRef, useState } from 'react';
import * as XLSX from 'xlsx';
import {
  AlertCircle,
  BookMarked,
  Building2,
  Calendar,
  Check,
  CheckCircle2,
  ChevronDown,
  ClipboardCheck,
  Copy,
  Database,
  Download,
  Edit3,
  Eye,
  EyeOff,
  FileSpreadsheet,
  GraduationCap,
  Image as ImageIcon,
  KeyRound,
  LayoutTemplate,
  Link2,
  LogOut,
  MessageCircle,
  Plus,
  RefreshCw,
  Save,
  Search,
  Share2,
  ShieldCheck,
  Sparkles,
  Trash2,
  Unplug,
  Upload,
  User,
  Users,
  X,
} from 'lucide-react';
import {
  GAS_TEMPLATE_CODE,
  buildShareableAppUrl,
  isValidGasUrl,
  prepareImageForSheets,
  type GasPingResult,
} from '../services/googleSheetsClient';
import {
  ADMIN_EMAIL,
  assignRombelGuruWali,
  assignStudentsGuruWaliBulk,
  connectToGoogleSheets,
  createAcademicYear,
  createRombelAntiDuplicate,
  deleteAppUser,
  deleteKonsentrasiKeahlian,
  deleteRombel,
  deleteStudentProfile,
  disconnectGoogleSheets,
  getCurrentGasUrl,
  importStudentsBatchToSheets,
  refreshFromGoogleSheets,
  saveAppUser,
  saveKonsentrasiKeahlian,
  saveSchoolSettings,
  seedInitialDataIfEmpty,
  setActiveAcademicYear,
  subscribeGasUrl,
  subscribeStudents,
  subscribeUsers,
  toggleRombelActive,
  updateAcademicYearDoc,
  updateMasterRombelWithSync,
  updateStudentByAdmin,
} from '../services/googleSheetsService';
import {
  DEFAULT_ACADEMIC_YEAR,
  DEFAULT_ASPEK_KARAKTER,
  KATEGORI_PENDAMPINGAN_OPTIONS,
  REPORT_LAYOUT_OPTIONS,
  buildAcademicYearLabel,
  compressImageFile,
  getActiveHambatanList,
  getReportLayoutMeta,
  getShortBmwLabel,
  normalizeWhatsappNumber,
  removeWhiteBackgroundFromImageUrl,
  type AcademicYear,
  type AppUser,
  type AspekKarakter,
  type KategoriPendampingan,
  type KonsentrasiKeahlian,
  type KopBorderStyle,
  type LevelKarakter,
  type ReportLayoutType,
  type RombelItem,
  type SchoolSettings,
  type SemesterType,
  type StatusAnalisis,
  type StudentProfile,
  type UserRole,
} from '../types';
import { exportElementToA4Pdf, exportStudentsToExcel } from '../utils/exportPdfPrint';
import { ReportDocument } from './ReportDocument';
import { MonitoringKepalaSekolahPanel } from './MonitoringKepalaSekolahPanel';
import { useToast } from './ToastProvider';
import welcomeIllustrationUrl from '../assets/images/welcome_self_reflection_1796096944486.jpg';
import defaultHeaderBannerUrl from '../assets/images/student_header_banner_1796119035632.jpg';

interface AdminDashboardProps {
  settings: SchoolSettings;
  academicYears: AcademicYear[];
  activeAcademicYear: AcademicYear;
  konsentrasiList: KonsentrasiKeahlian[];
  rombels: RombelItem[];
  activeAdmin: AppUser | null;
  onAdminLogin: (user: AppUser) => void;
  onAdminUpdate: (user: AppUser) => void;
  onAdminLogout: () => void;
}

type AdminTab =
  | 'tahunAjaran'
  | 'konsentrasi'
  | 'students'
  | 'supervisi'
  | 'kop'
  | 'layout'
  | 'users'
  | 'database';

const INPUT_CLASS =
  'w-full min-h-[42px] rounded-xl border border-[#D5E3EC] bg-[#F0F6FA]/60 px-3.5 text-sm text-slate-900 placeholder:text-slate-400 focus:border-[#14532D] focus:bg-white focus:outline-none focus:ring-4 focus:ring-[#14532D]/10 transition-all';

const SAMPLE_PREVIEW_STUDENT: StudentProfile = {
  id: 'preview_sample',
  tahunAjaranId: DEFAULT_ACADEMIC_YEAR.id,
  tahunAjaranLabel: DEFAULT_ACADEMIC_YEAR.label,
  rombelId: 'rmb_preview',
  namaLengkap: 'Nadia Putri Lestari',
  nis: '029370110',
  jenisKelamin: 'Perempuan',
  kelas: 'X KC 1',
  konsentrasiKeahlian: 'Tata Kecantikan Kulit dan Rambut',
  tempatLahir: 'Kota Contoh',
  tanggalLahir: '2010-04-08',
  noHpSiswa: '081234567890',
  alamat: 'Jl. Pendidikan No. 14, Kota/Kabupaten',
  namaAyah: 'Ahmad Santoso',
  namaIbu: 'Dewi Kurnia',
  pekerjaanOrtu: 'Wiraswasta',
  noHpWali: '081234567891',
  tinggalBersama: 'Orang Tua Kandung',
  transportasi: 'Diantar Orang Tua',
  gayaBelajar: 'Visual',
  mapelDiminati: 'Informatika & Desain',
  alasanMapelDiminati: 'Suka membuat karya visual kreatif',
  mapelSulit: 'Bahasa Inggris',
  kendalaMapelSulit: 'Masih perlu latihan kosakata & berbicara',
  fasilitasBelajar: ['Smartphone pribadi', 'Laptop / PC', 'Akses Internet / Wi-Fi'],
  waktuBelajar: 'Rutin setiap malam (1–2 jam)',
  kondisiKesehatan: 'Normal dan sehat',
  hobiKeterampilan: 'Menggambar & Desain Poster',
  ekstrakurikuler: 'Pramuka',
  prestasi: 'Juara 2 Desain Poster Pelajar',
  rencanaBmw: 'Melanjutkan Kuliah (Perguruan Tinggi / Vokasi)',
  citaCita: 'Menjadi desainer grafis profesional dan pengusaha studio kreatif digital',
  hambatanCitaCita: {
    akademik: { status: 'Ada', keterangan: 'Perlu penguatan Bahasa Inggris' },
    keluarga: { status: 'Tidak', keterangan: '' },
    finansial: { status: 'Ada', keterangan: 'Berencana mencari jalur beasiswa KIP-K' },
    lainnya: { status: 'Tidak', keterangan: '' },
  },
  karakterSosialEmosional: {
    disiplinTanggungJawab: 'Sangat Sesuai / Sering',
    kerjasamaEmpati: 'Sangat Sesuai / Sering',
    pengelolaanEmosi: 'Cukup Sesuai / Kadang-kadang',
    refleksiDiri:
      'Akhir-akhir ini saya bangga bisa menyelesaikan tugas praktik tepat waktu. Ke depannya saya ingin lebih rutin berlatih Bahasa Inggris dan lebih berani bertanya di kelas.',
  },
  targetHarapan: 'Semakin mahir praktik kejuruan dan lancar berbahasa Inggris',
  photoUrl: '',
  kategoriPendampingan: 'Pendampingan Reguler',
  catatanTindakLanjut:
    'Siswa siap mengikuti pendampingan akademik, penguatan karakter, dan pemetaan karier bersama Guru Wali.',
  aspekKarakter: DEFAULT_ASPEK_KARAKTER,
  statusAnalisis: 'Sudah Dianalisis',
  guruWaliId: 'preview_guru',
  guruWaliName: 'Guru Wali Contoh, S.Pd.',
  guruWaliNip: '198501012010011001',
};

export function AdminDashboard({
  settings,
  academicYears,
  activeAcademicYear,
  konsentrasiList,
  rombels,
  activeAdmin,
  onAdminLogin,
  onAdminUpdate,
  onAdminLogout,
}: AdminDashboardProps) {
  const { showToast, confirm } = useToast();

  // Login state (Murni PIN Admin 6 digit terhadap settings.adminPin)
  const [pinInput, setPinInput] = useState('');
  const [showLoginPin, setShowLoginPin] = useState(false);
  const [isLoggingIn, setIsLoggingIn] = useState(false);

  // Active tab
  const [activeTab, setActiveTab] = useState<AdminTab>('tahunAjaran');

  // Academic Year CRUD state
  const [editingYearId, setEditingYearId] = useState<string | null>(null);
  const [yearTahunInput, setYearTahunInput] = useState('2027/2028');
  const [yearSemesterInput, setYearSemesterInput] = useState<SemesterType>('Ganjil');
  const [yearLabelInput, setYearLabelInput] = useState('');
  const [yearActivateNow, setYearActivateNow] = useState(false);
  const [savingYear, setSavingYear] = useState(false);
  const [activatingYearId, setActivatingYearId] = useState<string | null>(null);

  // Konsentrasi Keahlian CRUD state
  const [editingKkId, setEditingKkId] = useState<string | null>(null);
  const [kkKodeInput, setKkKodeInput] = useState('');
  const [kkNamaInput, setKkNamaInput] = useState('');
  const [savingKk, setSavingKk] = useState(false);

  // Super Admin Students Management state
  const [allStudents, setAllStudents] = useState<StudentProfile[]>([]);
  const [loadingStudents, setLoadingStudents] = useState(false);
  const [studentYearFilter, setStudentYearFilter] = useState<string>('ALL');
  const [studentKkFilter, setStudentKkFilter] = useState<string>('ALL');
  const [studentKelasFilter, setStudentKelasFilter] = useState<string>('ALL');
  const [studentGuruFilter, setStudentGuruFilter] = useState<string>('ALL');
  const [studentStatusFilter, setStudentStatusFilter] = useState<string>('ALL');
  const [studentSearch, setStudentSearch] = useState('');
  const [selectedStudentIds, setSelectedStudentIds] = useState<string[]>([]);
  const [bulkTargetGuruId, setBulkTargetGuruId] = useState<string>('');
  const [assigningGuruLoading, setAssigningGuruLoading] = useState(false);
  const [rombelYearFilter, setRombelYearFilter] = useState<string>('ALL');
  const [plottingRombelId, setPlottingRombelId] = useState<string | null>(null);
  const [newMasterRombelName, setNewMasterRombelName] = useState('');
  const [newMasterRombelKkId, setNewMasterRombelKkId] = useState('');
  const [newMasterRombelGuruId, setNewMasterRombelGuruId] = useState('');
  const [savingMasterRombel, setSavingMasterRombel] = useState(false);
  const [editingMasterRombel, setEditingMasterRombel] = useState<RombelItem | null>(null);
  const [editRombelForm, setEditRombelForm] = useState<{
    namaKelas: string;
    konsentrasiId: string;
    tahunAjaranId: string;
    guruWaliId: string;
  } | null>(null);
  const [savingRombelEdit, setSavingRombelEdit] = useState(false);
  const [editingStudent, setEditingStudent] = useState<StudentProfile | null>(null);
  const [editStudentForm, setEditStudentForm] = useState<{
    namaLengkap: string;
    nis: string;
    kelas: string;
    konsentrasiKeahlian: string;
    tahunAjaranId: string;
    tahunAjaranLabel: string;
    noHpSiswa: string;
    noHpWali: string;
    kategoriPendampingan: KategoriPendampingan;
    statusAnalisis: StatusAnalisis;
    catatanTindakLanjut: string;
    aspekKarakter: AspekKarakter;
    guruWaliId: string;
    guruWaliName: string;
    guruWaliNip: string;
  } | null>(null);
  const [savingStudentEdit, setSavingStudentEdit] = useState(false);
  const [pdfExportStudent, setPdfExportStudent] = useState<StudentProfile | null>(null);
  const [exportingStudentPdfId, setExportingStudentPdfId] = useState<string | null>(null);
  const adminPdfRef = useRef<HTMLDivElement | null>(null);

  // Settings Draft (Layout, Kop, Banner & Welcome Image)
  const [draftSettings, setDraftSettings] = useState<SchoolSettings>(settings);
  const [savingSettings, setSavingSettings] = useState(false);
  const [uploadingLogo, setUploadingLogo] = useState(false);
  const logoInputRef = useRef<HTMLInputElement | null>(null);
  const [uploadingWelcomeImg, setUploadingWelcomeImg] = useState(false);
  const welcomeImgInputRef = useRef<HTMLInputElement | null>(null);
  const [uploadingHeaderBanner, setUploadingHeaderBanner] = useState(false);
  const [headerBannerUrlInput, setHeaderBannerUrlInput] = useState(settings.headerBannerUrl || '');
  const [bannerPreviewFailed, setBannerPreviewFailed] = useState(false);
  const headerBannerInputRef = useRef<HTMLInputElement | null>(null);

  // Pengaturan Keamanan: Ubah PIN Admin (`settings.adminPin`) & Nomor WhatsApp Terdaftar Admin (`settings.adminWa`)
  const [currentPinInput, setCurrentPinInput] = useState('');
  const [newPinInput, setNewPinInput] = useState('');
  const [confirmPinInput, setConfirmPinInput] = useState('');
  const [savingAdminPin, setSavingAdminPin] = useState(false);
  const [adminWaInput, setAdminWaInput] = useState(settings.adminWa || '');
  const [savingAdminWa, setSavingAdminWa] = useState(false);
  const [supervisiPinInput, setSupervisiPinInput] = useState(settings.supervisiPin || '');
  const [headmasterNameInput, setHeadmasterNameInput] = useState(settings.headmasterName || '');
  const [headmasterNipInput, setHeadmasterNipInput] = useState(settings.headmasterNip || '');
  const [savingSupervisiConfig, setSavingSupervisiConfig] = useState(false);

  // Users CRUD state
  const [users, setUsers] = useState<AppUser[]>([]);
  const [visiblePins, setVisiblePins] = useState<Record<string, boolean>>({});
  const [editingUserId, setEditingUserId] = useState<string | null>(null);
  const [userForm, setUserForm] = useState<{
    nama: string;
    nip: string;
    role: UserRole;
    pin: string;
    nomorWa: string;
    whatsapp: string;
    email: string;
    rombels: string[];
  }>({
    nama: '',
    nip: '',
    role: 'guru',
    pin: '',
    nomorWa: '',
    whatsapp: '',
    email: '',
    rombels: [],
  });
  const [savingUser, setSavingUser] = useState(false);

  // Google Sheets BYOD Connection state
  const [connectedGasUrl, setConnectedGasUrl] = useState<string>(() => getCurrentGasUrl());
  const [gasUrlInput, setGasUrlInput] = useState<string>(() => getCurrentGasUrl());
  const [testingConn, setTestingConn] = useState(false);
  const [refreshingConn, setRefreshingConn] = useState(false);
  const [connResult, setConnResult] = useState<GasPingResult | null>(null);
  const [copiedShareLink, setCopiedShareLink] = useState(false);
  const [copiedGasScript, setCopiedGasScript] = useState(false);
  const [showGasScript, setShowGasScript] = useState(false);
  const [importingStudents, setImportingStudents] = useState(false);
  const importExcelInputRef = useRef<HTMLInputElement | null>(null);

  useEffect(() => {
    return subscribeGasUrl((nextUrl) => {
      setConnectedGasUrl(nextUrl);
      setGasUrlInput((prev) => (nextUrl && prev !== nextUrl ? nextUrl : nextUrl || prev));
    });
  }, []);

  useEffect(() => {
    setDraftSettings(settings);
    setHeaderBannerUrlInput(settings.headerBannerUrl || '');
    setAdminWaInput(settings.adminWa || '');
    setSupervisiPinInput(settings.supervisiPin || '');
    setHeadmasterNameInput(settings.headmasterName || '');
    setHeadmasterNipInput(settings.headmasterNip || '');
    setBannerPreviewFailed(false);
  }, [settings]);

  // Subscribe to users & ALL students when Admin is signed in via PIN (Super Admin access)
  useEffect(() => {
    if (!activeAdmin) {
      setUsers([]);
      setAllStudents([]);
      return;
    }
    setLoadingStudents(true);
    const unsubUsers = subscribeUsers(
      (list) => setUsers(list),
      (err) => showToast('error', 'Gagal memuat daftar pengguna', err.message)
    );
    const unsubStudents = subscribeStudents(
      (list) => {
        setAllStudents(list);
        setLoadingStudents(false);
      },
      (err) => {
        setLoadingStudents(false);
        showToast('error', 'Gagal memuat data siswa', err.message);
      }
    );
    return () => {
      unsubUsers();
      unsubStudents();
    };
  }, [activeAdmin, showToast]);

  // Trigger PDF download once hidden adminPdfRef mounts with pdfExportStudent
  useEffect(() => {
    if (!pdfExportStudent) return;
    const timer = window.setTimeout(async () => {
      if (!adminPdfRef.current) {
        setPdfExportStudent(null);
        setExportingStudentPdfId(null);
        return;
      }
      try {
        const safeName = pdfExportStudent.namaLengkap.replace(/[^a-zA-Z0-9]+/g, '_');
        await exportElementToA4Pdf(adminPdfRef.current, `SIAPA_DIRIKU_${safeName}.pdf`);
        showToast('success', 'PDF A4 berhasil diunduh', `${pdfExportStudent.namaLengkap}`);
      } catch (err) {
        showToast('error', 'Gagal membuat PDF', err instanceof Error ? err.message : '');
      } finally {
        setPdfExportStudent(null);
        setExportingStudentPdfId(null);
      }
    }, 120);
    return () => window.clearTimeout(timer);
  }, [pdfExportStudent, showToast]);

  // Derived lists for filters & user rombel assignment
  const allRombelNames = useMemo(() => {
    const names = new Set<string>();
    rombels
      .filter((r) => r.tahunAjaranId === activeAcademicYear.id && r.isActive)
      .forEach((r) => names.add(r.namaKelas));
    if (names.size === 0) {
      settings.classes.forEach((c) => names.add(c.kelas));
    }
    return Array.from(names).sort();
  }, [rombels, activeAcademicYear.id, settings.classes]);

  const studentFilterKelasOptions = useMemo(() => {
    const set = new Set<string>();
    allStudents.forEach((s) => {
      if (s.kelas) set.add(s.kelas);
    });
    return Array.from(set).sort();
  }, [allStudents]);

  const guruWaliUsers = useMemo(() => {
    const gurus = users.filter((u) => u.role === 'guru');
    return gurus.length > 0 ? gurus : users;
  }, [users]);

  const filteredAdminStudents = useMemo(() => {
    const q = studentSearch.trim().toLowerCase();
    return allStudents.filter((s) => {
      const matchYear =
        studentYearFilter === 'ALL' || (s.tahunAjaranId || activeAcademicYear.id) === studentYearFilter;
      const matchKk = studentKkFilter === 'ALL' || s.konsentrasiKeahlian === studentKkFilter;
      const matchKelas = studentKelasFilter === 'ALL' || s.kelas === studentKelasFilter;
      const matchGuru =
        studentGuruFilter === 'ALL' ||
        (studentGuruFilter === 'UNASSIGNED'
          ? !s.guruWaliId || !guruWaliUsers.some((g) => g.id === s.guruWaliId)
          : s.guruWaliId === studentGuruFilter);
      const matchStatus =
        studentStatusFilter === 'ALL' || s.statusAnalisis === studentStatusFilter;
      const matchSearch =
        !q ||
        s.namaLengkap.toLowerCase().includes(q) ||
        s.nis.toLowerCase().includes(q) ||
        s.kelas.toLowerCase().includes(q) ||
        s.guruWaliName.toLowerCase().includes(q);
      return matchYear && matchKk && matchKelas && matchGuru && matchStatus && matchSearch;
    });
  }, [
    allStudents,
    studentYearFilter,
    studentKkFilter,
    studentKelasFilter,
    studentGuruFilter,
    studentStatusFilter,
    studentSearch,
    activeAcademicYear.id,
    guruWaliUsers,
  ]);

  // =========================================================================
  // ADMIN LOGIN (Murni PIN 6 Digit terhadap `settings.adminPin`, default '123456')
  // =========================================================================
  const handleAdminPinLogin = async (e: React.FormEvent) => {
    e.preventDefault();
    const cleanPin = pinInput.trim();
    if (!/^\d{6}$/.test(cleanPin)) {
      showToast(
        'warning',
        'PIN Admin harus 6 digit angka',
        'Masukkan 6 digit angka PIN Admin Anda.'
      );
      return;
    }

    setIsLoggingIn(true);
    try {
      const expectedPin = (settings.adminPin || '').trim() || '123456';
      if (cleanPin !== expectedPin) {
        showToast(
          'error',
          'PIN Admin tidak cocok',
          'PIN yang dimasukkan tidak sesuai dengan PIN Admin yang terdaftar.'
        );
        return;
      }

      void seedInitialDataIfEmpty();

      const verifiedAdmin: AppUser = {
        id: 'usr_admin_default',
        nama: 'Administrator Sekolah',
        nip: '',
        role: 'admin',
        pin: expectedPin,
        rombels: [],
        nomorWa: settings.adminWa || '',
        whatsapp: settings.adminWa || '',
        email: ADMIN_EMAIL,
      };

      onAdminLogin(verifiedAdmin);
      setPinInput('');
      showToast('success', 'Selamat datang, Administrator', 'Mode Super Admin aktif.');
    } finally {
      setIsLoggingIn(false);
    }
  };

  // =========================================================================
  // TAB 1: MANAJEMEN TAHUN AJARAN (MULTI-YEAR PERMANENT HISTORY)
  // =========================================================================
  const resetYearForm = () => {
    setEditingYearId(null);
    setYearTahunInput('2027/2028');
    setYearSemesterInput('Ganjil');
    setYearLabelInput('');
    setYearActivateNow(false);
  };

  const handleSaveAcademicYear = async (e: React.FormEvent) => {
    e.preventDefault();
    const cleanTahun = yearTahunInput.trim();
    if (cleanTahun.length < 4) {
      showToast('warning', 'Format tahun belum valid', 'Contoh format tahun: 2026/2027 atau 2027/2028.');
      return;
    }

    setSavingYear(true);
    try {
      if (editingYearId) {
        await updateAcademicYearDoc(editingYearId, {
          tahun: cleanTahun,
          semester: yearSemesterInput,
          label: yearLabelInput.trim() || buildAcademicYearLabel(cleanTahun, yearSemesterInput),
        });
        showToast('success', 'Tahun Ajaran diperbarui', 'Perubahan langsung tersimpan di Google Sheets.');
      } else {
        const created = await createAcademicYear({
          tahun: cleanTahun,
          semester: yearSemesterInput,
          label: yearLabelInput.trim() || buildAcademicYearLabel(cleanTahun, yearSemesterInput),
          activateImmediately: yearActivateNow,
        });
        showToast(
          'success',
          'Tahun Ajaran ditambahkan',
          yearActivateNow
            ? `${created.label} kini menjadi Tahun Ajaran Aktif. Seluruh data tahun sebelumnya tetap aman sebagai arsip.`
            : `${created.label} berhasil ditambahkan ke daftar Tahun Ajaran.`
        );
      }
      resetYearForm();
    } catch (err) {
      showToast('error', 'Gagal menyimpan Tahun Ajaran', err instanceof Error ? err.message : '');
    } finally {
      setSavingYear(false);
    }
  };

  const handleActivateAcademicYear = async (yr: AcademicYear) => {
    if (yr.isActive) return;
    const ok = await confirm({
      title: `Aktifkan Tahun Ajaran ${yr.label}?`,
      message: `Seluruh pengisian baru pada Form Murid akan otomatis tercatat di "${yr.label}". Data siswa dan rombel dari tahun ajaran sebelumnya TIDAK akan terhapus dan tetap dapat dibuka kembali sebagai arsip.`,
      confirmLabel: 'Aktifkan Sekarang',
    });
    if (!ok) return;

    setActivatingYearId(yr.id);
    try {
      await setActiveAcademicYear(yr.id);
      showToast(
        'success',
        'Tahun Ajaran Aktif diperbarui',
        `${yr.label} kini aktif. Arsip tahun sebelumnya tetap terjaga utuh.`
      );
    } catch (err) {
      showToast('error', 'Gagal mengaktifkan Tahun Ajaran', err instanceof Error ? err.message : '');
    } finally {
      setActivatingYearId(null);
    }
  };

  // =========================================================================
  // TAB 2: KONSENTRASI KEAHLIAN (CRUD ADMIN)
  // =========================================================================
  const resetKkForm = () => {
    setEditingKkId(null);
    setKkKodeInput('');
    setKkNamaInput('');
  };

  const handleSaveKonsentrasi = async (e: React.FormEvent) => {
    e.preventDefault();
    if (kkNamaInput.trim().length < 2) {
      showToast('warning', 'Nama Konsentrasi Keahlian wajib diisi');
      return;
    }
    setSavingKk(true);
    try {
      await saveKonsentrasiKeahlian(
        { nama: kkNamaInput.trim(), kode: kkKodeInput.trim() },
        editingKkId || undefined
      );
      showToast(
        'success',
        editingKkId ? 'Konsentrasi Keahlian diperbarui' : 'Konsentrasi Keahlian ditambahkan',
        'Daftar langsung tampil pada pilihan pembuatan Rombel Guru Wali.'
      );
      resetKkForm();
    } catch (err) {
      showToast(
        'error',
        'Gagal menyimpan Konsentrasi Keahlian',
        err instanceof Error ? err.message : ''
      );
    } finally {
      setSavingKk(false);
    }
  };

  const handleDeleteKonsentrasi = async (kk: KonsentrasiKeahlian) => {
    const ok = await confirm({
      title: 'Hapus Konsentrasi Keahlian?',
      message: `"${kk.nama}" akan dihapus dari pilihan dropdown pembuatan Rombel baru. Data siswa & rombel yang sudah ada tetap aman.`,
      confirmLabel: 'Hapus',
      danger: true,
    });
    if (!ok) return;

    try {
      await deleteKonsentrasiKeahlian(kk.id);
      showToast('success', 'Konsentrasi Keahlian dihapus', kk.nama);
    } catch (err) {
      showToast('error', 'Gagal menghapus', err instanceof Error ? err.message : '');
    }
  };

  // =========================================================================
  // TAB 3: SUPER ADMIN — EDIT / DELETE / EXPORT / PLOTTING GURU WALI SISWA
  // =========================================================================
  const handleAssignSingleStudentGuru = async (student: StudentProfile, guruId: string) => {
    const targetGuru = guruWaliUsers.find((g) => g.id === guruId);
    if (!targetGuru) return;
    setAssigningGuruLoading(true);
    try {
      await assignStudentsGuruWaliBulk([student.id], {
        id: targetGuru.id,
        nama: targetGuru.nama,
        nip: targetGuru.nip,
      });
      showToast(
        'success',
        'Guru Wali Pembimbing diperbarui',
        `${student.namaLengkap} kini dibimbing oleh ${targetGuru.nama}.`
      );
    } catch (err) {
      showToast('error', 'Gagal menetapkan Guru Wali', err instanceof Error ? err.message : '');
    } finally {
      setAssigningGuruLoading(false);
    }
  };

  const handleBulkAssignGuruWali = async (targetIds: string[], labelScope: string) => {
    if (targetIds.length === 0) {
      showToast('warning', 'Pilih minimal 1 siswa terlebih dahulu');
      return;
    }
    const targetGuru = guruWaliUsers.find((g) => g.id === bulkTargetGuruId);
    if (!targetGuru) {
      showToast('warning', 'Pilih Guru Wali Pembimbing tujuan terlebih dahulu');
      return;
    }
    const ok = await confirm({
      title: 'Tetapkan / Pindah Guru Wali Pembimbing?',
      message: `Sebanyak ${targetIds.length} siswa (${labelScope}) akan ditetapkan ke Guru Wali "${targetGuru.nama}". Data langsung terbaca otomatis saat Guru Wali tersebut login.`,
      confirmLabel: 'Tetapkan Guru Wali',
    });
    if (!ok) return;

    setAssigningGuruLoading(true);
    try {
      const count = await assignStudentsGuruWaliBulk(targetIds, {
        id: targetGuru.id,
        nama: targetGuru.nama,
        nip: targetGuru.nip,
      });
      setSelectedStudentIds([]);
      showToast(
        'success',
        'Plotting Guru Wali Massal Berhasil',
        `${count} siswa kini terhubung otomatis ke akun ${targetGuru.nama}.`
      );
    } catch (err) {
      showToast('error', 'Gagal memindahkan Guru Wali', err instanceof Error ? err.message : '');
    } finally {
      setAssigningGuruLoading(false);
    }
  };

  const handlePlotRombelGuruWali = async (rmb: RombelItem, guruId: string) => {
    const isUnplot = guruId === '__UNPLOT__';
    const targetGuru = isUnplot ? null : guruWaliUsers.find((g) => g.id === guruId) || null;
    if (!isUnplot && !targetGuru) return;

    setPlottingRombelId(rmb.id);
    try {
      const { updatedStudentsCount } = await updateMasterRombelWithSync({
        rombel: rmb,
        namaKelas: rmb.namaKelas,
        konsentrasiId: rmb.konsentrasiId,
        konsentrasiKeahlian: rmb.konsentrasiKeahlian,
        tahunAjaranId: rmb.tahunAjaranId,
        tahunAjaranLabel: rmb.tahunAjaranLabel,
        guruWali: targetGuru
          ? {
              id: targetGuru.id,
              nama: targetGuru.nama,
              nip: targetGuru.nip,
              nomorWa: targetGuru.nomorWa || targetGuru.whatsapp,
            }
          : null,
        affectedStudents: allStudents,
      });

      if (targetGuru) {
        showToast(
          'success',
          `Rombel ${rmb.namaKelas} ditetapkan ke ${targetGuru.nama}`,
          updatedStudentsCount > 0
            ? `Rombel, akun Guru Wali, dan ${updatedStudentsCount} siswa di kelas ${rmb.namaKelas} otomatis disinkronkan.`
            : `Pilihan default Guru Wali untuk kelas ${rmb.namaKelas} berhasil diperbarui.`
        );
      } else {
        showToast(
          'info',
          `Plotting Guru Wali ${rmb.namaKelas} dikosongkan`,
          `Rombel ${rmb.namaKelas} kini berstatus Belum Di-plotting.`
        );
      }
    } catch (err) {
      showToast('error', 'Gagal menetapkan Guru Wali Rombel', err instanceof Error ? err.message : '');
    } finally {
      setPlottingRombelId(null);
    }
  };

  const openEditMasterRombelModal = (rmb: RombelItem) => {
    const matchedKk =
      konsentrasiList.find((k) => k.id === rmb.konsentrasiId) ||
      konsentrasiList.find(
        (k) => k.nama.trim().toLowerCase() === (rmb.konsentrasiKeahlian || '').trim().toLowerCase()
      ) ||
      konsentrasiList[0];

    const matchedYear =
      academicYears.find((y) => y.id === rmb.tahunAjaranId) || activeAcademicYear;

    const matchedGuruId = guruWaliUsers.some((g) => g.id === rmb.guruWaliId)
      ? rmb.guruWaliId || ''
      : '';

    setEditingMasterRombel(rmb);
    setEditRombelForm({
      namaKelas: rmb.namaKelas,
      konsentrasiId: matchedKk ? matchedKk.id : rmb.konsentrasiId,
      tahunAjaranId: matchedYear.id,
      guruWaliId: matchedGuruId,
    });
  };

  const handleSaveMasterRombelEdit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!editingMasterRombel || !editRombelForm) return;

    const cleanNamaKelas = editRombelForm.namaKelas.trim().toUpperCase().replace(/\s+/g, ' ');
    if (!cleanNamaKelas) {
      showToast('warning', 'Nama Kelas tidak boleh kosong');
      return;
    }

    const selectedKk =
      konsentrasiList.find((k) => k.id === editRombelForm.konsentrasiId) || konsentrasiList[0];
    if (!selectedKk) {
      showToast('warning', 'Pilih Konsentrasi Keahlian terlebih dahulu');
      return;
    }

    const selectedYear =
      academicYears.find((y) => y.id === editRombelForm.tahunAjaranId) || activeAcademicYear;

    const selectedGuru = editRombelForm.guruWaliId
      ? guruWaliUsers.find((g) => g.id === editRombelForm.guruWaliId) || null
      : null;

    setSavingRombelEdit(true);
    try {
      const { updatedStudentsCount } = await updateMasterRombelWithSync({
        rombel: editingMasterRombel,
        namaKelas: cleanNamaKelas,
        konsentrasiId: selectedKk.id,
        konsentrasiKeahlian: selectedKk.nama,
        tahunAjaranId: selectedYear.id,
        tahunAjaranLabel: selectedYear.label,
        guruWali: selectedGuru
          ? {
              id: selectedGuru.id,
              nama: selectedGuru.nama,
              nip: selectedGuru.nip,
              nomorWa: selectedGuru.nomorWa || selectedGuru.whatsapp,
            }
          : null,
        affectedStudents: allStudents,
      });

      showToast(
        'success',
        `Master Rombel ${cleanNamaKelas} berhasil diperbarui`,
        updatedStudentsCount > 0
          ? `Perubahan kelas, konsentrasi, Guru Wali, dan ${updatedStudentsCount} dokumen siswa telah disinkronkan otomatis.`
          : `Master Rombel dan daftar binaan Guru Wali telah disinkronkan di Google Sheets.`
      );
      setEditingMasterRombel(null);
      setEditRombelForm(null);
    } catch (err) {
      showToast('error', 'Gagal menyimpan perubahan Master Rombel', err instanceof Error ? err.message : '');
    } finally {
      setSavingRombelEdit(false);
    }
  };

  const handleCreateMasterRombel = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!activeAdmin) return;
    const cleanName = newMasterRombelName.trim().toUpperCase().replace(/\s+/g, ' ');
    if (!cleanName) {
      showToast('warning', 'Masukkan Nama Kelas / Rombel terlebih dahulu (contoh: X KC 1)');
      return;
    }
    const targetKkId = newMasterRombelKkId || konsentrasiList[0]?.id || '';
    const selectedKk = konsentrasiList.find((k) => k.id === targetKkId);
    if (!selectedKk) {
      showToast('warning', 'Pilih Konsentrasi Keahlian terlebih dahulu');
      return;
    }
    const assignedGuru = guruWaliUsers.find((g) => g.id === newMasterRombelGuruId);

    setSavingMasterRombel(true);
    try {
      const res = await createRombelAntiDuplicate({
        namaKelas: cleanName,
        konsentrasiId: selectedKk.id,
        konsentrasiKeahlian: selectedKk.nama,
        tahunAjaranId: activeAcademicYear.id,
        tahunAjaranLabel: activeAcademicYear.label,
        createdByUserId: activeAdmin.id,
        createdByName: activeAdmin.nama,
        guruWaliId: assignedGuru ? assignedGuru.id : '',
        guruWaliName: assignedGuru ? assignedGuru.nama : '',
        nomorWa: assignedGuru ? assignedGuru.nomorWa || assignedGuru.whatsapp || '' : '',
      });

      if (assignedGuru && res.rombel.id) {
        await assignRombelGuruWali(
          res.rombel.id,
          {
            id: assignedGuru.id,
            nama: assignedGuru.nama,
            nip: assignedGuru.nip,
            nomorWa: assignedGuru.nomorWa || assignedGuru.whatsapp,
          },
          []
        );
      }

      setNewMasterRombelName('');
      showToast(
        'success',
        res.status === 'already_exists'
          ? `Rombel ${cleanName} sudah terdaftar & diaktifkan`
          : `Master Rombel ${cleanName} berhasil ditambahkan`,
        `Kelas ${cleanName} (${selectedKk.nama}) siap dipilih di Form Murid dan Mode Guru Wali.`
      );
    } catch (err) {
      showToast('error', 'Gagal menambah Master Rombel', err instanceof Error ? err.message : '');
    } finally {
      setSavingMasterRombel(false);
    }
  };

  const handleToggleMasterRombel = async (rmb: RombelItem) => {
    try {
      await toggleRombelActive(rmb.id, !rmb.isActive);
      showToast(
        'info',
        `Status Master Rombel ${rmb.namaKelas} diperbarui`,
        !rmb.isActive
          ? 'Rombel diaktifkan (muncul di Form Isian Murid & Mode Guru Wali).'
          : 'Rombel dinonaktifkan sementara.'
      );
    } catch (err) {
      showToast('error', 'Gagal mengubah status rombel', err instanceof Error ? err.message : '');
    }
  };

  const handleDeleteMasterRombel = async (rmb: RombelItem) => {
    const ok = await confirm({
      title: `Hapus Master Rombel ${rmb.namaKelas}?`,
      message: `Hanya Admin yang dapat menghapus Master Rombel Sekolah. Kelas "${rmb.namaKelas}" (${rmb.tahunAjaranLabel}) akan dihapus dari daftar Master Rombel, namun dokumen profil siswa yang sudah tersimpan tidak ikut terhapus.`,
      confirmLabel: 'Hapus Master Rombel',
      danger: true,
    });
    if (!ok) return;

    try {
      await deleteRombel(rmb.id);
      showToast('success', `Master Rombel ${rmb.namaKelas} dihapus`);
    } catch (err) {
      showToast('error', 'Gagal menghapus Master Rombel', err instanceof Error ? err.message : '');
    }
  };

  const openEditStudentModal = (s: StudentProfile) => {
    setEditingStudent(s);
    setEditStudentForm({
      namaLengkap: s.namaLengkap,
      nis: s.nis,
      kelas: s.kelas,
      konsentrasiKeahlian: s.konsentrasiKeahlian,
      tahunAjaranId: s.tahunAjaranId || activeAcademicYear.id,
      tahunAjaranLabel: s.tahunAjaranLabel || activeAcademicYear.label,
      noHpSiswa: s.noHpSiswa || '',
      noHpWali: s.noHpWali || '',
      kategoriPendampingan: s.kategoriPendampingan || 'Pendampingan Reguler',
      statusAnalisis: s.statusAnalisis || 'Belum Dianalisis',
      catatanTindakLanjut: s.catatanTindakLanjut || '',
      aspekKarakter: s.aspekKarakter || { ...DEFAULT_ASPEK_KARAKTER },
      guruWaliId: s.guruWaliId || '',
      guruWaliName: s.guruWaliName || '',
      guruWaliNip: s.guruWaliNip || '',
    });
  };

  const handleSaveAdminStudentEdit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!editingStudent || !editStudentForm || !activeAdmin) return;
    setSavingStudentEdit(true);
    try {
      await updateStudentByAdmin(editingStudent.id, {
        ...editStudentForm,
        guruWaliId: editStudentForm.guruWaliId || editingStudent.guruWaliId || activeAdmin.id,
        guruWaliName: editStudentForm.guruWaliName || editingStudent.guruWaliName || activeAdmin.nama,
        guruWaliNip: editStudentForm.guruWaliNip ?? editingStudent.guruWaliNip ?? activeAdmin.nip,
      });
      showToast(
        'success',
        'Data siswa berhasil diperbarui',
        `Perubahan profil ${editStudentForm.namaLengkap} tersimpan di Google Sheets.`
      );
      setEditingStudent(null);
      setEditStudentForm(null);
    } catch (err) {
      showToast('error', 'Gagal memperbarui data siswa', err instanceof Error ? err.message : '');
    } finally {
      setSavingStudentEdit(false);
    }
  };

  const handleAdminDeleteStudent = async (s: StudentProfile) => {
    const ok = await confirm({
      title: 'Hapus Data Siswa Permanen?',
      message: `Data profil "${s.namaLengkap}" (${s.kelas} · ${s.tahunAjaranLabel}) akan dihapus permanen dari Google Sheets.`,
      confirmLabel: 'Hapus Permanen',
      danger: true,
    });
    if (!ok) return;

    try {
      await deleteStudentProfile(s.id);
      showToast('success', 'Data siswa dihapus', s.namaLengkap);
    } catch (err) {
      showToast('error', 'Gagal menghapus data siswa', err instanceof Error ? err.message : '');
    }
  };

  // =========================================================================
  // PENGATURAN KEAMANAN: UBAH PIN ADMIN (`settings.adminPin`) & WA ADMIN (`settings.adminWa`)
  // =========================================================================
  const handleChangeAdminPin = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!activeAdmin) return;

    const oldPin = currentPinInput.trim();
    const nextPin = newPinInput.trim();
    const confirmPin = confirmPinInput.trim();
    const activeExpectedPin = (settings.adminPin || '').trim() || '123456';

    if (oldPin !== activeExpectedPin) {
      showToast('error', 'PIN Lama tidak cocok', 'Periksa kembali PIN Admin Anda saat ini.');
      return;
    }
    if (!/^\d{6}$/.test(nextPin)) {
      showToast(
        'warning',
        'Format PIN Baru tidak valid',
        'PIN Admin Baru wajib terdiri dari 6 digit angka.'
      );
      return;
    }
    if (nextPin !== confirmPin) {
      showToast(
        'warning',
        'Konfirmasi PIN tidak sama',
        'Pastikan Konfirmasi PIN Baru sama persis dengan PIN Baru.'
      );
      return;
    }

    setSavingAdminPin(true);
    try {
      const merged: SchoolSettings = {
        ...settings,
        ...draftSettings,
        adminPin: nextPin,
        activeAcademicYearId: activeAcademicYear.id,
        activeAcademicYearLabel: activeAcademicYear.label,
        academicYear: activeAcademicYear.label,
        classes: settings.classes,
      };
      await saveSchoolSettings(merged);
      setDraftSettings(merged);
      onAdminUpdate({ ...activeAdmin, pin: nextPin });
      setCurrentPinInput('');
      setNewPinInput('');
      setConfirmPinInput('');
      showToast(
        'success',
        'PIN Admin berhasil diperbarui',
        'PIN baru (6 digit) telah tersimpan di pengaturan Google Sheets.'
      );
    } catch (err) {
      showToast('error', 'Gagal mengubah PIN Admin', err instanceof Error ? err.message : '');
    } finally {
      setSavingAdminPin(false);
    }
  };

  const handleSaveAdminWa = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!activeAdmin) return;

    const normalizedWa = normalizeWhatsappNumber(adminWaInput.trim());
    if (!normalizedWa || !/^628\d{7,14}$/.test(normalizedWa)) {
      showToast(
        'warning',
        'Format Nomor WhatsApp belum sesuai',
        'Gunakan nomor WhatsApp aktif berawalan 628... atau 08... (contoh: 6281234567890).'
      );
      return;
    }

    setSavingAdminWa(true);
    try {
      const merged: SchoolSettings = {
        ...settings,
        ...draftSettings,
        adminWa: normalizedWa,
        activeAcademicYearId: activeAcademicYear.id,
        activeAcademicYearLabel: activeAcademicYear.label,
        academicYear: activeAcademicYear.label,
        classes: settings.classes,
      };
      await saveSchoolSettings(merged);
      setDraftSettings(merged);
      setAdminWaInput(normalizedWa);
      onAdminUpdate({ ...activeAdmin, nomorWa: normalizedWa, whatsapp: normalizedWa });
      showToast(
        'success',
        'Nomor WhatsApp Admin tersimpan',
        `Nomor pemulihan PIN (${normalizedWa}) telah diperbarui di Google Sheets.`
      );
    } catch (err) {
      showToast(
        'error',
        'Gagal menyimpan Nomor WhatsApp Admin',
        err instanceof Error ? err.message : ''
      );
    } finally {
      setSavingAdminWa(false);
    }
  };

  const handleSaveSupervisiConfig = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!activeAdmin) return;

    const cleanPin = supervisiPinInput.trim();
    if (cleanPin && !/^\d{6}$/.test(cleanPin)) {
      showToast(
        'warning',
        'Format PIN Supervisi belum sesuai',
        'PIN Supervisi khusus harus 6 digit angka (atau kosongkan jika ingin memakai PIN Admin).'
      );
      return;
    }

    setSavingSupervisiConfig(true);
    try {
      const merged: SchoolSettings = {
        ...settings,
        ...draftSettings,
        supervisiPin: cleanPin,
        headmasterName: headmasterNameInput.trim(),
        headmasterNip: headmasterNipInput.trim(),
        activeAcademicYearId: activeAcademicYear.id,
        activeAcademicYearLabel: activeAcademicYear.label,
        academicYear: activeAcademicYear.label,
        classes: settings.classes,
      };
      await saveSchoolSettings(merged);
      setDraftSettings(merged);
      showToast(
        'success',
        'Pengaturan Supervisi Kepala Sekolah disimpan',
        cleanPin
          ? 'PIN Supervisi khusus (6 digit) dan identitas Kepala Sekolah telah aktif.'
          : 'Identitas Kepala Sekolah tersimpan. Mode Supervisi dapat diakses dengan PIN Admin.'
      );
    } catch (err) {
      showToast(
        'error',
        'Gagal menyimpan pengaturan supervisi',
        err instanceof Error ? err.message : ''
      );
    } finally {
      setSavingSupervisiConfig(false);
    }
  };

  // =========================================================================
  // SAVE SETTINGS (LAYOUT, KOP SURAT, HEADER BANNER & WELCOME IMAGE)
  // =========================================================================
  const handleSaveSettings = async (override?: Partial<SchoolSettings>, label?: string) => {
    setSavingSettings(true);
    try {
      const merged: SchoolSettings = {
        ...draftSettings,
        ...override,
        activeAcademicYearId: activeAcademicYear.id,
        activeAcademicYearLabel: activeAcademicYear.label,
        academicYear: activeAcademicYear.label,
        classes: settings.classes,
      };
      await saveSchoolSettings(merged);
      setDraftSettings(merged);
      showToast(
        'success',
        label || 'Pengaturan sekolah tersimpan',
        'Perubahan langsung tersimpan dan aktif di Google Sheets.'
      );
    } catch (err) {
      showToast('error', 'Gagal menyimpan pengaturan', err instanceof Error ? err.message : '');
    } finally {
      setSavingSettings(false);
    }
  };

  const [cleaningLogoBg, setCleaningLogoBg] = useState(false);

  const handleLogoUpload = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    if (!file.type.startsWith('image/')) {
      showToast('error', 'Format file tidak didukung', 'Unggah file PNG, JPG, atau WebP.');
      return;
    }

    setUploadingLogo(true);
    try {
      const { dataUrl, blob } = await compressImageFile(file, {
        maxWidth: 280,
        maxHeight: 280,
        quality: 0.92,
        squareCrop: true,
        removeWhiteBackground: true,
      });
      const res = await prepareImageForSheets(blob, dataUrl);
      setDraftSettings((prev) => ({ ...prev, logoUrl: res.url }));
      showToast(
        'success',
        'Logo siap disimpan (Latar putih otomatis dihapus)',
        'Klik "Simpan Identitas & Kop Surat" untuk menerapkan ke seluruh dokumen.'
      );
    } catch (err) {
      showToast('error', 'Gagal mengunggah logo', err instanceof Error ? err.message : '');
    } finally {
      setUploadingLogo(false);
      if (logoInputRef.current) logoInputRef.current.value = '';
    }
  };

  const handleCleanExistingLogoWhiteBg = async () => {
    if (!draftSettings.logoUrl) return;
    setCleaningLogoBg(true);
    try {
      const { dataUrl, blob } = await removeWhiteBackgroundFromImageUrl(draftSettings.logoUrl, 280);
      const res = await prepareImageForSheets(blob, dataUrl);
      const nextSettings: SchoolSettings = {
        ...draftSettings,
        logoUrl: res.url,
      };
      setDraftSettings(nextSettings);
      await saveSchoolSettings(nextSettings);
      showToast(
        'success',
        'Latar putih logo berhasil dihapus & disimpan',
        'Logo sekolah kini tampil transparan (PNG) tanpa kotak putih di seluruh laporan.'
      );
    } catch (err) {
      showToast(
        'error',
        'Gagal membersihkan latar putih logo',
        err instanceof Error ? err.message : 'Silakan unggah ulang file logo.'
      );
    } finally {
      setCleaningLogoBg(false);
    }
  };

  const handleHeaderBannerUpload = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    if (!file.type.startsWith('image/')) {
      showToast('error', 'Format file tidak didukung', 'Unggah file gambar (JPG, PNG, atau WebP).');
      return;
    }

    setUploadingHeaderBanner(true);
    try {
      const { dataUrl, blob } = await compressImageFile(file, {
        maxWidth: 1200,
        maxHeight: 480,
        quality: 0.82,
        landscapeCrop: true,
      });
      const res = await prepareImageForSheets(blob, dataUrl);
      const updated: SchoolSettings = {
        ...draftSettings,
        headerBannerUrl: res.url,
        activeAcademicYearId: activeAcademicYear.id,
        activeAcademicYearLabel: activeAcademicYear.label,
        academicYear: activeAcademicYear.label,
        classes: settings.classes,
      };
      await saveSchoolSettings(updated);
      setDraftSettings(updated);
      setHeaderBannerUrlInput(res.url);
      setBannerPreviewFailed(false);
      showToast(
        'success',
        'Banner halaman awal diperbarui',
        'Gambar banner baru langsung tampil di bagian atas Form Murid.'
      );
    } catch (err) {
      showToast('error', 'Gagal mengunggah banner', err instanceof Error ? err.message : '');
    } finally {
      setUploadingHeaderBanner(false);
      if (headerBannerInputRef.current) headerBannerInputRef.current.value = '';
    }
  };

  const handleApplyHeaderBannerUrl = async (e: React.FormEvent) => {
    e.preventDefault();
    const url = headerBannerUrlInput.trim();
    if (!url) {
      showToast('warning', 'Masukkan URL gambar terlebih dahulu');
      return;
    }
    if (!url.startsWith('https://') && !url.startsWith('http://') && !url.startsWith('data:image/')) {
      showToast('warning', 'URL tidak valid', 'Gunakan URL gambar yang diawali https://.');
      return;
    }
    setUploadingHeaderBanner(true);
    try {
      const updated: SchoolSettings = {
        ...draftSettings,
        headerBannerUrl: url,
        activeAcademicYearId: activeAcademicYear.id,
        activeAcademicYearLabel: activeAcademicYear.label,
        academicYear: activeAcademicYear.label,
        classes: settings.classes,
      };
      await saveSchoolSettings(updated);
      setDraftSettings(updated);
      setBannerPreviewFailed(false);
      showToast(
        'success',
        'URL Banner diterapkan',
        'Gambar banner baru langsung aktif di halaman awal Form Murid.'
      );
    } catch (err) {
      showToast('error', 'Gagal menyimpan URL banner', err instanceof Error ? err.message : '');
    } finally {
      setUploadingHeaderBanner(false);
    }
  };

  const handleResetHeaderBanner = async () => {
    setUploadingHeaderBanner(true);
    try {
      const updated: SchoolSettings = {
        ...draftSettings,
        headerBannerUrl: '',
        activeAcademicYearId: activeAcademicYear.id,
        activeAcademicYearLabel: activeAcademicYear.label,
        academicYear: activeAcademicYear.label,
        classes: settings.classes,
      };
      await saveSchoolSettings(updated);
      setDraftSettings(updated);
      setHeaderBannerUrlInput('');
      setBannerPreviewFailed(false);
      showToast(
        'success',
        'Banner dikembalikan ke gambar bawaan',
        'Ilustrasi banner default kembali digunakan di Form Murid.'
      );
    } catch (err) {
      showToast('error', 'Gagal mereset banner', err instanceof Error ? err.message : '');
    } finally {
      setUploadingHeaderBanner(false);
    }
  };

  const handleWelcomeImageUpload = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    if (!file.type.startsWith('image/')) {
      showToast('error', 'Format file tidak didukung', 'Unggah file gambar (JPG, PNG, atau WebP).');
      return;
    }

    setUploadingWelcomeImg(true);
    try {
      const { dataUrl, blob } = await compressImageFile(file, {
        maxWidth: 800,
        maxHeight: 450,
        quality: 0.82,
        landscapeCrop: true,
      });
      const res = await prepareImageForSheets(blob, dataUrl);
      const updated: SchoolSettings = {
        ...draftSettings,
        welcomeImageUrl: res.url,
        activeAcademicYearId: activeAcademicYear.id,
        activeAcademicYearLabel: activeAcademicYear.label,
        academicYear: activeAcademicYear.label,
        classes: settings.classes,
      };
      await saveSchoolSettings(updated);
      setDraftSettings(updated);
      showToast(
        'success',
        'Gambar pop-up berhasil diperbarui',
        'Gambar banner sambutan baru langsung aktif di halaman siswa.'
      );
    } catch (err) {
      showToast('error', 'Gagal mengunggah gambar pop-up', err instanceof Error ? err.message : '');
    } finally {
      setUploadingWelcomeImg(false);
      if (welcomeImgInputRef.current) welcomeImgInputRef.current.value = '';
    }
  };

  const handleResetWelcomeImage = async () => {
    setUploadingWelcomeImg(true);
    try {
      const updated: SchoolSettings = {
        ...draftSettings,
        welcomeImageUrl: '',
        activeAcademicYearId: activeAcademicYear.id,
        activeAcademicYearLabel: activeAcademicYear.label,
        academicYear: activeAcademicYear.label,
        classes: settings.classes,
      };
      await saveSchoolSettings(updated);
      setDraftSettings(updated);
      showToast(
        'success',
        'Gambar pop-up dikembalikan ke bawaan',
        'Ilustrasi sambutan default kembali digunakan.'
      );
    } catch (err) {
      showToast('error', 'Gagal mereset gambar pop-up', err instanceof Error ? err.message : '');
    } finally {
      setUploadingWelcomeImg(false);
    }
  };

  // =========================================================================
  // USERS CRUD
  // =========================================================================
  const toggleRombelForUser = (kelas: string) => {
    setUserForm((prev) => {
      const exists = prev.rombels.includes(kelas);
      return {
        ...prev,
        rombels: exists ? prev.rombels.filter((r) => r !== kelas) : [...prev.rombels, kelas],
      };
    });
  };

  const resetUserForm = () => {
    setEditingUserId(null);
    setUserForm({
      nama: '',
      nip: '',
      role: 'guru',
      pin: '',
      nomorWa: '',
      whatsapp: '',
      email: '',
      rombels: [],
    });
  };

  const handleSaveUser = async (e: React.FormEvent) => {
    e.preventDefault();
    const cleanEmail = userForm.email.trim().toLowerCase();
    if (userForm.nama.trim().length < 2) {
      showToast('warning', 'Nama lengkap minimal 2 huruf');
      return;
    }
    if (userForm.pin.trim().length < 4) {
      showToast('warning', 'PIN minimal 4 karakter');
      return;
    }

    const normalizedWa = normalizeWhatsappNumber(userForm.nomorWa || userForm.whatsapp);
    if ((userForm.nomorWa || userForm.whatsapp).trim() && normalizedWa.length < 10) {
      showToast(
        'warning',
        'Nomor WhatsApp kurang lengkap',
        'Masukkan nomor HP/WhatsApp aktif minimal 10 digit (contoh: 081234567890).'
      );
      return;
    }

    const effectiveRole: UserRole = userForm.role === 'admin' ? 'admin' : 'guru';

    setSavingUser(true);
    try {
      await saveAppUser(
        {
          ...userForm,
          role: effectiveRole,
          email: cleanEmail,
          nomorWa: normalizedWa,
          whatsapp: normalizedWa,
        },
        editingUserId || undefined
      );
      if (editingUserId && activeAdmin && editingUserId === activeAdmin.id) {
        onAdminUpdate({
          ...activeAdmin,
          nama: userForm.nama.trim(),
          nip: userForm.nip.trim(),
          pin: userForm.pin.trim(),
          nomorWa: normalizedWa,
          whatsapp: normalizedWa,
          email: cleanEmail,
        });
      }
      showToast(
        'success',
        editingUserId ? 'Pengguna diperbarui' : 'Pengguna baru ditambahkan',
        effectiveRole === 'guru' && normalizedWa
          ? `${userForm.nama} tersimpan & WA +${normalizedWa} otomatis disinkronkan ke rombel bimbingannya.`
          : `${userForm.nama} (${effectiveRole === 'admin' ? 'Admin' : 'Guru Wali'}) tersimpan di Google Sheets.`
      );
      resetUserForm();
    } catch (err) {
      showToast('error', 'Gagal menyimpan pengguna', err instanceof Error ? err.message : '');
    } finally {
      setSavingUser(false);
    }
  };

  const handleDeleteUser = async (user: AppUser) => {
    if (user.id === activeAdmin?.id) {
      showToast('warning', 'Tidak dapat menghapus akun yang sedang aktif');
      return;
    }
    const ok = await confirm({
      title: 'Hapus Pengguna Aplikasi?',
      message: `Akun "${user.nama}" (${user.role === 'admin' ? 'Admin' : 'Guru Wali'}) akan dihapus permanen.`,
      confirmLabel: 'Hapus Pengguna',
      danger: true,
    });
    if (!ok) return;

    try {
      await deleteAppUser(user);
      showToast('success', 'Pengguna dihapus', `${user.nama} telah dihapus.`);
    } catch (err) {
      showToast('error', 'Gagal menghapus pengguna', err instanceof Error ? err.message : '');
    }
  };

  // =========================================================================
  // GOOGLE SHEETS CONNECTION & EXCEL/CSV BATCH IMPORT HANDLERS
  // =========================================================================
  const handleConnectGasUrl = async (e?: React.FormEvent) => {
    if (e) e.preventDefault();
    const clean = gasUrlInput.trim();
    if (!clean) {
      showToast('warning', 'URL Web App Kosong', 'Masukkan URL Web App Google Apps Script terlebih dahulu.');
      return;
    }
    if (!isValidGasUrl(clean)) {
      showToast('error', 'Format URL Tidak Valid', 'Pastikan URL diawali https://script.google.com/macros/s/...');
      return;
    }
    setTestingConn(true);
    setConnResult(null);
    try {
      const result = await connectToGoogleSheets(clean);
      setConnResult(result);
      showToast(
        result.connected ? 'success' : 'error',
        result.connected ? 'Google Sheets Terhubung' : 'Koneksi Gagal',
        result.connected
          ? `${result.message} (${result.latencyMs} ms)`
          : result.message
      );
    } catch (err) {
      const msg = err instanceof Error ? err.message : 'Gagal terhubung ke Google Sheets.';
      setConnResult({ connected: false, message: msg, latencyMs: 0 });
      showToast('error', 'Koneksi Gagal', msg);
    } finally {
      setTestingConn(false);
    }
  };

  const handleRefreshGasData = async () => {
    if (!connectedGasUrl) return;
    setRefreshingConn(true);
    try {
      await refreshFromGoogleSheets();
      showToast('success', 'Data Disinkronkan', 'Seluruh data terbaru berhasil dimuat dari Google Sheets.');
    } catch (err) {
      showToast('error', 'Gagal Memuat Ulang', err instanceof Error ? err.message : '');
    } finally {
      setRefreshingConn(false);
    }
  };

  const handleDisconnectGas = async () => {
    const ok = await confirm({
      title: 'Putuskan / Ganti Database Google Sheets?',
      message:
        'Tautan Web App yang tersimpan di browser ini akan dihapus agar Anda dapat menghubungkan Google Sheet sekolah lain.',
      confirmLabel: 'Putuskan Koneksi',
      danger: true,
    });
    if (!ok) return;
    disconnectGoogleSheets();
    setGasUrlInput('');
    setConnResult(null);
    showToast('info', 'Database Diputus', 'Silakan masukkan URL Web App Google Sheets sekolah yang baru.');
  };

  const handleCopyShareLink = async () => {
    const target = gasUrlInput.trim() || connectedGasUrl;
    if (!isValidGasUrl(target)) {
      showToast('warning', 'URL Belum Valid', 'Simpan URL Web App yang valid terlebih dahulu.');
      return;
    }
    const shareUrl = buildShareableAppUrl(target);
    try {
      await navigator.clipboard.writeText(shareUrl);
      setCopiedShareLink(true);
      showToast(
        'success',
        'Tautan Aplikasi Disalin',
        'Kirimkan link ini ke Guru Wali dan murid via WhatsApp agar langsung terhubung.'
      );
      setTimeout(() => setCopiedShareLink(false), 3000);
    } catch {
      showToast('info', 'Salin Manual', shareUrl);
    }
  };

  const handleCopyGasScript = async () => {
    try {
      await navigator.clipboard.writeText(GAS_TEMPLATE_CODE);
      setCopiedGasScript(true);
      showToast('success', 'Kode Apps Script Disalin', 'Tempelkan ke Code.gs di Google Sheets sekolah.');
      setTimeout(() => setCopiedGasScript(false), 3000);
    } catch {
      showToast('error', 'Gagal Menyalin', 'Silakan blok dan salin teks kode secara manual.');
    }
  };

  const handleImportStudentsFile = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    setImportingStudents(true);
    try {
      const buffer = await file.arrayBuffer();
      const workbook = XLSX.read(buffer, { type: 'array' });
      const firstSheetName = workbook.SheetNames[0];
      if (!firstSheetName) {
        throw new Error('File Excel/CSV tidak memiliki sheet yang dapat dibaca.');
      }
      const rows = XLSX.utils.sheet_to_json<Record<string, unknown>>(workbook.Sheets[firstSheetName], {
        defval: '',
      });
      if (rows.length === 0) {
        throw new Error('Tidak ada baris data siswa di file tersebut.');
      }

      const normalizeHeader = (k: string) =>
        k.toLowerCase().replace(/[^a-z0-9]/g, '');

      const pickField = (row: Record<string, unknown>, candidates: string[]): string => {
        const mapped = new Map<string, string>();
        for (const [key, val] of Object.entries(row)) {
          mapped.set(normalizeHeader(key), String(val ?? '').trim());
        }
        for (const cand of candidates) {
          const hit = mapped.get(normalizeHeader(cand));
          if (hit) return hit;
        }
        return '';
      };

      const nowIso = new Date().toISOString();
      const preparedRecords: StudentProfile[] = [];

      rows.forEach((row, index) => {
        const namaLengkap = pickField(row, [
          'Nama Lengkap',
          'Nama Siswa',
          'Nama',
          'namaLengkap',
        ]);
        const nis = pickField(row, ['NIS / NISN', 'NIS', 'NISN', 'nis']);
        const kelas = pickField(row, ['Kelas', 'Rombel', 'kelas']);
        if (!namaLengkap || (!nis && !kelas)) return;

        const cleanNis = nis || `IMP${Date.now().toString().slice(-4)}${index + 1}`;
        const existingStudent = allStudents.find(
          (s) =>
            s.nis === cleanNis &&
            (s.tahunAjaranId || activeAcademicYear.id) === activeAcademicYear.id
        );
        const matchedRombel = rombels.find(
          (r) =>
            r.namaKelas.trim().toLowerCase() === kelas.toLowerCase() &&
            r.tahunAjaranId === activeAcademicYear.id
        );
        const guruNameCell = pickField(row, ['Guru Wali', 'guruWaliName', 'Nama Guru Wali']);
        const matchedGuru = guruWaliUsers.find(
          (g) =>
            (matchedRombel?.guruWaliId && g.id === matchedRombel.guruWaliId) ||
            (guruNameCell && g.nama.toLowerCase() === guruNameCell.toLowerCase())
        );

        const jkRaw = pickField(row, ['Jenis Kelamin', 'JK', 'Gender', 'jenisKelamin']).toLowerCase();
        const jenisKelamin =
          jkRaw.startsWith('l') ? 'Laki-laki' : jkRaw.startsWith('p') ? 'Perempuan' : undefined;

        const gayaRaw = pickField(row, ['Gaya Belajar', 'gayaBelajar']);
        const gayaBelajar: StudentProfile['gayaBelajar'] =
          gayaRaw === 'Auditori' || gayaRaw === 'Kinestetik' || gayaRaw === 'Visual'
            ? gayaRaw
            : existingStudent?.gayaBelajar || 'Visual';

        preparedRecords.push({
          ...(existingStudent || {}),
          id:
            existingStudent?.id ||
            `std_imp_${Date.now()}_${index}_${Math.random().toString(36).slice(2, 6)}`,
          tahunAjaranId: existingStudent?.tahunAjaranId || activeAcademicYear.id,
          tahunAjaranLabel: existingStudent?.tahunAjaranLabel || activeAcademicYear.label,
          rombelId: matchedRombel?.id || existingStudent?.rombelId || '',
          namaLengkap,
          nis: cleanNis,
          ...(jenisKelamin ? { jenisKelamin } : existingStudent?.jenisKelamin ? { jenisKelamin: existingStudent.jenisKelamin } : {}),
          kelas: kelas || existingStudent?.kelas || matchedRombel?.namaKelas || '-',
          konsentrasiKeahlian:
            pickField(row, ['Konsentrasi Keahlian', 'Jurusan', 'Kompetensi Keahlian', 'konsentrasiKeahlian']) ||
            matchedRombel?.konsentrasiKeahlian ||
            existingStudent?.konsentrasiKeahlian ||
            konsentrasiList[0]?.nama ||
            '-',
          tempatLahir:
            pickField(row, ['Tempat Lahir', 'tempatLahir']) || existingStudent?.tempatLahir || '-',
          tanggalLahir:
            pickField(row, ['Tanggal Lahir', 'Tgl Lahir', 'tanggalLahir']) ||
            existingStudent?.tanggalLahir ||
            '',
          noHpSiswa:
            pickField(row, ['No. HP/WA Siswa', 'No HP Siswa', 'HP Siswa', 'noHpSiswa']) ||
            existingStudent?.noHpSiswa ||
            '',
          alamat: pickField(row, ['Alamat', 'alamat']) || existingStudent?.alamat || '-',
          namaAyah: pickField(row, ['Nama Ayah', 'namaAyah']) || existingStudent?.namaAyah || '-',
          namaIbu: pickField(row, ['Nama Ibu', 'namaIbu']) || existingStudent?.namaIbu || '-',
          pekerjaanOrtu:
            pickField(row, ['Pekerjaan Ortu/Wali', 'Pekerjaan Ortu', 'pekerjaanOrtu']) ||
            existingStudent?.pekerjaanOrtu ||
            '-',
          noHpWali:
            pickField(row, ['No. HP/WA Wali', 'No HP Wali', 'HP Wali', 'noHpWali']) ||
            existingStudent?.noHpWali ||
            '',
          tinggalBersama: existingStudent?.tinggalBersama || 'Orang Tua Kandung',
          transportasi: existingStudent?.transportasi || 'Diantar Orang Tua',
          gayaBelajar,
          mapelDiminati:
            pickField(row, ['Mapel Diminati', 'mapelDiminati']) || existingStudent?.mapelDiminati || '-',
          alasanMapelDiminati:
            pickField(row, ['Alasan Minat', 'alasanMapelDiminati']) ||
            existingStudent?.alasanMapelDiminati ||
            '-',
          mapelSulit:
            pickField(row, ['Mapel Sulit', 'mapelSulit']) || existingStudent?.mapelSulit || '-',
          kendalaMapelSulit:
            pickField(row, ['Kendala Belajar', 'kendalaMapelSulit']) ||
            existingStudent?.kendalaMapelSulit ||
            '-',
          fasilitasBelajar: existingStudent?.fasilitasBelajar || [],
          waktuBelajar:
            pickField(row, ['Waktu Belajar Mandiri', 'waktuBelajar']) ||
            existingStudent?.waktuBelajar ||
            'Rutin setiap malam (1–2 jam)',
          kondisiKesehatan:
            pickField(row, ['Kondisi Kesehatan', 'kondisiKesehatan']) ||
            existingStudent?.kondisiKesehatan ||
            'Normal dan sehat',
          hobiKeterampilan:
            pickField(row, ['Hobi & Keterampilan', 'Hobi', 'hobiKeterampilan']) ||
            existingStudent?.hobiKeterampilan ||
            '-',
          ekstrakurikuler:
            pickField(row, ['Ekstrakurikuler', 'ekstrakurikuler']) ||
            existingStudent?.ekstrakurikuler ||
            'Belum ada',
          prestasi: pickField(row, ['Prestasi', 'prestasi']) || existingStudent?.prestasi || 'Belum ada',
          rencanaBmw: existingStudent?.rencanaBmw || 'Bekerja di Industri / Perusahaan / Klinik',
          citaCita:
            pickField(row, ['Cita-cita', 'Cita-Cita', 'citaCita']) || existingStudent?.citaCita || '',
          hambatanCitaCita: existingStudent?.hambatanCitaCita || {
            akademik: { status: 'Tidak', keterangan: '' },
            keluarga: { status: 'Tidak', keterangan: '' },
            finansial: { status: 'Tidak', keterangan: '' },
            lainnya: { status: 'Tidak', keterangan: '' },
          },
          karakterSosialEmosional: existingStudent?.karakterSosialEmosional || {
            disiplinTanggungJawab: 'Cukup Sesuai / Kadang-kadang',
            kerjasamaEmpati: 'Cukup Sesuai / Kadang-kadang',
            pengelolaanEmosi: 'Cukup Sesuai / Kadang-kadang',
            refleksiDiri: '',
          },
          targetHarapan:
            pickField(row, ['Target & Harapan', 'targetHarapan']) ||
            existingStudent?.targetHarapan ||
            '-',
          photoUrl: existingStudent?.photoUrl || '',
          kategoriPendampingan: existingStudent?.kategoriPendampingan || 'Pendampingan Reguler',
          catatanTindakLanjut:
            pickField(row, ['Catatan Tindak Lanjut Guru Wali', 'catatanTindakLanjut']) ||
            existingStudent?.catatanTindakLanjut ||
            '',
          aspekKarakter: existingStudent?.aspekKarakter || { ...DEFAULT_ASPEK_KARAKTER },
          statusAnalisis: existingStudent?.statusAnalisis || 'Belum Dianalisis',
          guruWaliId: matchedGuru?.id || matchedRombel?.guruWaliId || existingStudent?.guruWaliId || '',
          guruWaliName:
            matchedGuru?.nama || matchedRombel?.guruWaliName || guruNameCell || existingStudent?.guruWaliName || '',
          guruWaliNip: matchedGuru?.nip || existingStudent?.guruWaliNip || '',
          createdAt: existingStudent?.createdAt || nowIso,
          updatedAt: nowIso,
        });
      });

      if (preparedRecords.length === 0) {
        throw new Error(
          'Tidak ditemukan baris valid. Pastikan file memiliki kolom "Nama Lengkap" serta "NIS" atau "Kelas".'
        );
      }

      const res = await importStudentsBatchToSheets(preparedRecords);
      showToast(
        'success',
        `${res.count} Data Siswa Berhasil Diimpor`,
        'Seluruh baris disimpan sekaligus ke Google Sheets menggunakan batchUpsert.'
      );
    } catch (err) {
      showToast(
        'error',
        'Gagal Impor Excel / CSV',
        err instanceof Error ? err.message : 'Pastikan format kolom sesuai.'
      );
    } finally {
      setImportingStudents(false);
      if (importExcelInputRef.current) importExcelInputRef.current.value = '';
    }
  };

  // =========================================================================
  // ADMIN PIN LOGIN DIALOG (Murni 6-Digit PIN)
  // =========================================================================
  if (!activeAdmin) {
    const recoveryWa = normalizeWhatsappNumber(settings.adminWa || '');
    return (
      <div className="mx-auto max-w-md px-4 py-12 sm:py-16">
        <div className="rounded-3xl border border-[#D5E3EC] bg-white p-7 sm:p-8 shadow-sm">
          <div className="flex h-12 w-12 items-center justify-center rounded-2xl bg-[#14532D] text-white">
            <ShieldCheck className="h-6 w-6" />
          </div>
          <h1 className="mt-4 font-display text-2xl font-bold text-[#14532D]">
            Login Mode Admin
          </h1>
          <p className="mt-1.5 text-sm text-slate-600 leading-relaxed">
            Masukkan 6 digit <strong>PIN Admin</strong> untuk mengelola Tahun Ajaran, Konsentrasi
            Keahlian, Data Siswa, Banner, Kop Surat, Layout PDF, dan Koneksi Google Sheets.
          </p>

          <form onSubmit={handleAdminPinLogin} className="mt-6 space-y-4">
            <div>
              <label className="block text-xs font-semibold text-slate-700 mb-1.5">
                PIN Admin (6 Digit Angka) <span className="text-rose-600">*</span>
              </label>
              <div className="relative">
                <input
                  type={showLoginPin ? 'text' : 'password'}
                  inputMode="numeric"
                  pattern="[0-9]{6}"
                  maxLength={6}
                  required
                  autoFocus
                  value={pinInput}
                  onChange={(e) => setPinInput(e.target.value.replace(/\D/g, '').slice(0, 6))}
                  placeholder="Masukkan 6 digit PIN Admin"
                  className={`${INPUT_CLASS} pr-11 font-mono text-base tracking-[0.3em] placeholder:font-sans placeholder:text-sm placeholder:tracking-normal`}
                />
                <button
                  type="button"
                  onClick={() => setShowLoginPin((prev) => !prev)}
                  aria-label={showLoginPin ? 'Sembunyikan PIN' : 'Tampilkan PIN'}
                  className="absolute inset-y-0 right-0 flex items-center px-3.5 text-slate-400 hover:text-[#14532D] transition-colors"
                >
                  {showLoginPin ? <EyeOff className="h-4 w-4" /> : <Eye className="h-4 w-4" />}
                </button>
              </div>
            </div>

            <button
              type="submit"
              disabled={isLoggingIn || pinInput.trim().length !== 6}
              className="w-full min-h-[48px] inline-flex items-center justify-center gap-2 rounded-2xl bg-[#14532D] px-5 py-2.5 text-sm font-semibold text-white hover:bg-[#166534] disabled:opacity-60 transition-colors shadow-xs"
            >
              <KeyRound className="h-4 w-4" />
              {isLoggingIn ? 'Memverifikasi PIN Admin...' : 'Masuk Mode Admin'}
            </button>
          </form>

          {recoveryWa && (
            <div className="mt-5 rounded-2xl border border-[#D5E3EC] bg-[#F0F6FA]/80 p-3.5 text-xs text-slate-600 leading-relaxed">
              <div className="flex items-center justify-between gap-2">
                <span>
                  WA Terdaftar Admin:{' '}
                  <strong className="font-mono text-[#14532D]">{recoveryWa}</strong>
                </span>
                <a
                  href={`https://wa.me/${recoveryWa}?text=${encodeURIComponent(
                    `Halo Admin ${settings.schoolName}, mohon bantuan pemulihan PIN Mode Admin aplikasi SIAPA DIRIKU.`
                  )}`}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="inline-flex items-center gap-1 font-semibold text-[#C85A32] hover:underline shrink-0"
                >
                  <MessageCircle className="h-3.5 w-3.5" />
                  Pemulihan PIN
                </a>
              </div>
            </div>
          )}
        </div>
      </div>
    );
  }

  return (
    <div className="mx-auto max-w-[1360px] px-4 py-6 sm:px-6 lg:px-8">
      {/* Header */}
      <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4 pb-6 border-b border-[#D5E3EC]">
        <div>
          <div className="flex flex-wrap items-center gap-2 text-xs font-medium text-slate-600">
            <span>Mode Super Admin · {settings.schoolName}</span>
            <span className="inline-flex items-center gap-1 rounded-lg border border-[#BBF7D0] bg-[#DCFCE7]/70 px-2.5 py-0.5 font-semibold text-[#14532D]">
              TA Aktif: {activeAcademicYear.label}
            </span>
          </div>
          <h1 className="mt-1 font-display text-2xl sm:text-3xl font-bold text-[#14532D]">
            Panel Super Admin Aplikasi
          </h1>
          <p className="mt-0.5 text-xs text-slate-600">
            Login aktif: <strong className="text-[#14532D]">{activeAdmin.nama}</strong> · Total
            arsip tersimpan:{' '}
            <strong className="font-mono text-[#14532D] tabular-nums">{allStudents.length}</strong>{' '}
            siswa lintas <strong className="font-mono text-[#14532D]">{academicYears.length}</strong>{' '}
            tahun ajaran
          </p>
        </div>

        <button
          type="button"
          onClick={onAdminLogout}
          className="inline-flex self-start sm:self-auto items-center gap-2 rounded-xl border border-[#D5E3EC] bg-white px-4 py-2 text-xs font-semibold text-slate-700 hover:bg-rose-50 hover:text-rose-700 hover:border-rose-200 transition-colors whitespace-nowrap"
        >
          <LogOut className="h-3.5 w-3.5" />
          Keluar Admin
        </button>
      </div>

      {/* Admin Tabs */}
      <div className="mt-5 flex items-center gap-1.5 overflow-x-auto pb-2">
        {[
          { id: 'tahunAjaran' as AdminTab, label: 'Tahun Ajaran', icon: Calendar },
          { id: 'konsentrasi' as AdminTab, label: 'Konsentrasi Keahlian', icon: BookMarked },
          { id: 'students' as AdminTab, label: 'Semua Data Siswa', icon: GraduationCap },
          { id: 'supervisi' as AdminTab, label: 'Monitoring Kepala Sekolah', icon: ClipboardCheck },
          { id: 'kop' as AdminTab, label: 'Banner, Kop & PIN', icon: Building2 },
          { id: 'layout' as AdminTab, label: 'Layout PDF', icon: LayoutTemplate },
          { id: 'users' as AdminTab, label: 'Pengguna', icon: Users },
          { id: 'database' as AdminTab, label: 'Koneksi Database', icon: Database },
        ].map((tab) => {
          const Icon = tab.icon;
          const active = activeTab === tab.id;
          return (
            <button
              key={tab.id}
              type="button"
              onClick={() => setActiveTab(tab.id)}
              className={`inline-flex min-h-[42px] items-center gap-2 rounded-xl px-3.5 py-2 text-xs sm:text-sm font-semibold transition-colors whitespace-nowrap shrink-0 ${
                active
                  ? 'bg-[#14532D] text-white shadow-xs'
                  : 'bg-white text-slate-700 border border-[#D5E3EC] hover:bg-[#DCFCE7]/50 hover:text-[#14532D]'
              }`}
            >
              <Icon className="h-4 w-4 shrink-0" />
              {tab.label}
            </button>
          );
        })}
      </div>

      {/* =================================================================== */}
      {/* TAB 1: MANAJEMEN TAHUN AJARAN (MULTI-TAHUN AJARAN PERMANEN)         */}
      {/* =================================================================== */}
      {activeTab === 'tahunAjaran' && (
        <div className="mt-6 grid grid-cols-1 lg:grid-cols-12 gap-6 items-start">
          {/* Form Tambah / Edit Tahun Ajaran */}
          <div className="lg:col-span-5 rounded-2xl border border-[#D5E3EC] bg-white p-6">
            <h2 className="text-lg font-bold text-[#14532D]">
              {editingYearId ? 'Edit Tahun Ajaran' : 'Tambah Tahun Ajaran Baru'}
            </h2>
            <p className="mt-1 text-xs text-slate-600 leading-relaxed">
              Setiap pengisian siswa dan rombel terikat pada Tahun Ajaran Aktif. Mengaktifkan tahun
              ajaran baru <strong>tidak pernah menghapus atau menimpa</strong> data tahun ajaran
              sebelumnya.
            </p>

            <form onSubmit={handleSaveAcademicYear} className="mt-5 space-y-4">
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                <div>
                  <label className="block text-xs font-semibold text-slate-700 mb-1">
                    Tahun Pelajaran <span className="text-rose-600">*</span>
                  </label>
                  <input
                    type="text"
                    required
                    value={yearTahunInput}
                    onChange={(e) => setYearTahunInput(e.target.value)}
                    placeholder="2027/2028"
                    className={`${INPUT_CLASS} font-mono tabular-nums`}
                  />
                </div>

                <div>
                  <label className="block text-xs font-semibold text-slate-700 mb-1">
                    Semester <span className="text-rose-600">*</span>
                  </label>
                  <select
                    value={yearSemesterInput}
                    onChange={(e) => setYearSemesterInput(e.target.value as SemesterType)}
                    className={INPUT_CLASS}
                  >
                    <option value="Ganjil">Ganjil</option>
                    <option value="Genap">Genap</option>
                  </select>
                </div>
              </div>

              <div>
                <label className="block text-xs font-semibold text-slate-700 mb-1">
                  Label Tampilan (Opsional)
                </label>
                <input
                  type="text"
                  value={yearLabelInput}
                  onChange={(e) => setYearLabelInput(e.target.value)}
                  placeholder={buildAcademicYearLabel(yearTahunInput || '2027/2028', yearSemesterInput)}
                  className={INPUT_CLASS}
                />
                <p className="mt-1 text-[11px] text-slate-500">
                  Jika dikosongkan otomatis menjadi:{' '}
                  <strong className="text-[#14532D]">
                    {buildAcademicYearLabel(yearTahunInput || '2027/2028', yearSemesterInput)}
                  </strong>
                </p>
              </div>

              {!editingYearId && (
                <label className="flex items-center gap-2.5 rounded-xl border border-[#D5E3EC] bg-[#F0F6FA]/70 px-3.5 py-2.5 cursor-pointer">
                  <input
                    type="checkbox"
                    checked={yearActivateNow}
                    onChange={(e) => setYearActivateNow(e.target.checked)}
                    className="h-4 w-4 rounded accent-[#14532D]"
                  />
                  <span className="text-xs font-medium text-slate-700">
                    Langsung jadikan Tahun Ajaran Aktif setelah dibuat
                  </span>
                </label>
              )}

              <div className="flex items-center gap-2.5 pt-1">
                <button
                  type="submit"
                  disabled={savingYear}
                  className="inline-flex flex-1 min-h-[44px] items-center justify-center gap-2 rounded-xl bg-[#C85A32] px-4 py-2 text-sm font-semibold text-white hover:bg-[#A94825] disabled:opacity-60 transition-colors"
                >
                  <Plus className="h-4 w-4" />
                  {savingYear
                    ? 'Menyimpan...'
                    : editingYearId
                      ? 'Simpan Perubahan'
                      : 'Tambahkan Tahun Ajaran'}
                </button>
                {editingYearId && (
                  <button
                    type="button"
                    onClick={resetYearForm}
                    className="min-h-[44px] rounded-xl border border-[#D5E3EC] px-4 text-sm font-semibold text-slate-600 hover:bg-[#F0F6FA]"
                  >
                    Batal
                  </button>
                )}
              </div>
            </form>
          </div>

          {/* Daftar Tahun Ajaran & Status Aktif */}
          <div className="lg:col-span-7 rounded-2xl border border-[#D5E3EC] bg-white p-6">
            <div className="pb-4 border-b border-[#E6F0F6]">
              <h2 className="text-lg font-bold text-[#14532D]">Daftar Tahun Ajaran &amp; Arsip</h2>
              <p className="text-xs text-slate-500 mt-0.5">
                Hanya satu Tahun Ajaran yang berstatus Aktif sebagai tujuan penyimpanan Form Murid
                saat ini.
              </p>
            </div>

            <div className="mt-4 divide-y divide-[#E6F0F6]">
              {academicYears.map((yr) => {
                const countStudents = allStudents.filter(
                  (s) => (s.tahunAjaranId || activeAcademicYear.id) === yr.id
                ).length;
                const countRombels = rombels.filter((r) => r.tahunAjaranId === yr.id).length;

                return (
                  <div
                    key={yr.id}
                    className={`flex flex-col sm:flex-row sm:items-center justify-between gap-3 py-4 px-3 rounded-xl ${
                      yr.isActive ? 'bg-[#DCFCE7]/35' : ''
                    }`}
                  >
                    <div className="min-w-0">
                      <div className="flex flex-wrap items-center gap-2">
                        <p className="text-sm font-bold text-[#14532D]">{yr.label}</p>
                        {yr.isActive ? (
                          <span className="inline-flex items-center gap-1 rounded-md border border-[#BBF7D0] bg-[#DCFCE7] px-2 py-0.5 text-[11px] font-bold text-[#14532D]">
                            <CheckCircle2 className="h-3 w-3" />
                            Aktif
                          </span>
                        ) : (
                          <span className="inline-flex rounded-md border border-[#D5E3EC] bg-[#F0F6FA] px-2 py-0.5 text-[11px] font-semibold text-slate-600">
                            Arsip Permanen
                          </span>
                        )}
                      </div>
                      <p className="text-xs text-slate-500 mt-1 font-mono tabular-nums">
                        {countStudents} siswa tercatat · {countRombels} rombel terdaftar
                      </p>
                    </div>

                    <div className="flex flex-wrap items-center gap-2 shrink-0">
                      {!yr.isActive && (
                        <button
                          type="button"
                          disabled={activatingYearId === yr.id}
                          onClick={() => handleActivateAcademicYear(yr)}
                          className="inline-flex items-center gap-1.5 rounded-lg bg-[#C85A32] px-3 py-1.5 text-xs font-semibold text-white hover:bg-[#A94825] disabled:opacity-60 transition-colors"
                        >
                          <Check className="h-3.5 w-3.5" />
                          {activatingYearId === yr.id ? 'Mengaktifkan...' : 'Aktifkan'}
                        </button>
                      )}
                      <button
                        type="button"
                        onClick={() => {
                          setEditingYearId(yr.id);
                          setYearTahunInput(yr.tahun);
                          setYearSemesterInput(yr.semester);
                          setYearLabelInput(yr.label);
                        }}
                        className="inline-flex items-center gap-1 rounded-lg border border-[#D5E3EC] bg-white px-3 py-1.5 text-xs font-semibold text-[#14532D] hover:bg-[#F0F6FA]"
                      >
                        <Edit3 className="h-3.5 w-3.5" />
                        Edit
                      </button>
                    </div>
                  </div>
                );
              })}
            </div>
          </div>
        </div>
      )}

      {/* =================================================================== */}
      {/* TAB 2: MANAJEMEN KONSENTRASI KEAHLIAN (OLEH ADMIN)                  */}
      {/* =================================================================== */}
      {activeTab === 'konsentrasi' && (
        <div className="mt-6 grid grid-cols-1 lg:grid-cols-12 gap-6 items-start">
          <div className="lg:col-span-5 rounded-2xl border border-[#D5E3EC] bg-white p-6">
            <h2 className="text-lg font-bold text-[#14532D]">
              {editingKkId ? 'Edit Konsentrasi Keahlian' : 'Tambah Konsentrasi Keahlian'}
            </h2>
            <p className="mt-1 text-xs text-slate-600 leading-relaxed">
              Daftar Konsentrasi Keahlian ini menjadi pilihan baku saat Guru Wali membuat Rombel
              baru agar penamaan jurusan konsisten di seluruh sekolah.
            </p>

            <form onSubmit={handleSaveKonsentrasi} className="mt-5 space-y-4">
              <div>
                <label className="block text-xs font-semibold text-slate-700 mb-1">
                  Kode Singkat (Opsional)
                </label>
                <input
                  type="text"
                  value={kkKodeInput}
                  onChange={(e) => setKkKodeInput(e.target.value)}
                  placeholder="Contoh: KC, RPL, DKV, TJKT, AKL"
                  className={`${INPUT_CLASS} font-mono uppercase`}
                />
              </div>

              <div>
                <label className="block text-xs font-semibold text-slate-700 mb-1">
                  Nama Konsentrasi Keahlian <span className="text-rose-600">*</span>
                </label>
                <input
                  type="text"
                  required
                  value={kkNamaInput}
                  onChange={(e) => setKkNamaInput(e.target.value)}
                  placeholder="Contoh: Tata Kecantikan Kulit dan Rambut"
                  className={INPUT_CLASS}
                />
              </div>

              <div className="flex items-center gap-2.5 pt-1">
                <button
                  type="submit"
                  disabled={savingKk}
                  className="inline-flex flex-1 min-h-[44px] items-center justify-center gap-2 rounded-xl bg-[#C85A32] px-4 py-2 text-sm font-semibold text-white hover:bg-[#A94825] disabled:opacity-60 transition-colors"
                >
                  <Plus className="h-4 w-4" />
                  {savingKk
                    ? 'Menyimpan...'
                    : editingKkId
                      ? 'Simpan Perubahan'
                      : 'Tambahkan Konsentrasi'}
                </button>
                {editingKkId && (
                  <button
                    type="button"
                    onClick={resetKkForm}
                    className="min-h-[44px] rounded-xl border border-[#D5E3EC] px-4 text-sm font-semibold text-slate-600 hover:bg-[#F0F6FA]"
                  >
                    Batal
                  </button>
                )}
              </div>
            </form>
          </div>

          <div className="lg:col-span-7 rounded-2xl border border-[#D5E3EC] bg-white p-6">
            <div className="pb-4 border-b border-[#E6F0F6]">
              <h2 className="text-lg font-bold text-[#14532D]">Daftar Konsentrasi Keahlian</h2>
              <p className="text-xs text-slate-500 mt-0.5 tabular-nums">
                {konsentrasiList.length} konsentrasi keahlian tersedia untuk Guru Wali
              </p>
            </div>

            <div className="mt-4 divide-y divide-[#E6F0F6]">
              {konsentrasiList.length === 0 ? (
                <p className="py-8 text-center text-sm text-slate-500">
                  Belum ada Konsentrasi Keahlian terdaftar.
                </p>
              ) : (
                konsentrasiList.map((kk) => {
                  const usedRombelCount = rombels.filter((r) => r.konsentrasiId === kk.id).length;
                  return (
                    <div
                      key={kk.id}
                      className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 py-3.5"
                    >
                      <div className="min-w-0">
                        <div className="flex flex-wrap items-center gap-2">
                          {kk.kode && (
                            <span className="inline-flex rounded-md border border-[#BBF7D0] bg-[#DCFCE7] px-2 py-0.5 font-mono text-[11px] font-bold text-[#14532D]">
                              {kk.kode}
                            </span>
                          )}
                          <p className="text-sm font-bold text-[#14532D] truncate">{kk.nama}</p>
                        </div>
                        <p className="text-xs text-slate-500 mt-0.5 font-mono tabular-nums">
                          Dipakai oleh {usedRombelCount} rombel lintas tahun ajaran
                        </p>
                      </div>

                      <div className="flex items-center gap-2 shrink-0">
                        <button
                          type="button"
                          onClick={() => {
                            setEditingKkId(kk.id);
                            setKkKodeInput(kk.kode || '');
                            setKkNamaInput(kk.nama);
                          }}
                          className="inline-flex items-center gap-1 rounded-lg border border-[#D5E3EC] px-3 py-1.5 text-xs font-semibold text-[#14532D] hover:bg-[#F0F6FA]"
                        >
                          <Edit3 className="h-3.5 w-3.5" />
                          Edit
                        </button>
                        <button
                          type="button"
                          onClick={() => handleDeleteKonsentrasi(kk)}
                          className="inline-flex items-center gap-1 rounded-lg border border-rose-200 px-3 py-1.5 text-xs font-semibold text-rose-700 hover:bg-rose-50"
                        >
                          <Trash2 className="h-3.5 w-3.5" />
                          Hapus
                        </button>
                      </div>
                    </div>
                  );
                })
              )}
            </div>
          </div>

          {/* MASTER ROMBEL SEKOLAH (`rombels`) & PLOTTING GURU WALI PEMBIMBING */}
          <div className="lg:col-span-12 rounded-2xl border border-[#D5E3EC] bg-white overflow-hidden">
            <div className="p-5 border-b border-[#E6F0F6] flex flex-col sm:flex-row sm:items-center justify-between gap-3">
              <div>
                <h2 className="text-lg font-bold text-[#14532D]">
                  Master Rombel Sekolah & Plotting Guru Wali Pembimbing
                </h2>
                <p className="text-xs text-slate-600 mt-0.5">
                  Seluruh kelas resmi sekolah dikelola Admin di koleksi master{' '}
                  <span className="font-mono font-semibold text-[#14532D]">rombels</span>. Dropdown
                  pilihan kelas di Form Isian Murid serta daftar pilih kelas binaan di Mode Guru Wali
                  membaca langsung dari Master Rombel aktif di bawah ini.
                </p>
              </div>
              <select
                value={rombelYearFilter}
                onChange={(e) => setRombelYearFilter(e.target.value)}
                className="min-h-[38px] rounded-xl border border-[#D5E3EC] bg-[#F0F6FA] px-3 text-xs font-semibold text-[#14532D]"
              >
                <option value="ALL">Semua Tahun Ajaran</option>
                {academicYears.map((yr) => (
                  <option key={yr.id} value={yr.id}>
                    {yr.label}
                    {yr.isActive ? ' (Aktif)' : ''}
                  </option>
                ))}
              </select>
            </div>

            {/* Form Tambah Master Rombel Sekolah (Oleh Admin) */}
            <form
              onSubmit={handleCreateMasterRombel}
              className="p-4 bg-[#F0F6FA]/70 border-b border-[#D5E3EC] grid grid-cols-1 sm:grid-cols-12 gap-3 items-end"
            >
              <div className="sm:col-span-4">
                <label className="block text-[11px] font-bold uppercase tracking-wider text-[#14532D] mb-1">
                  Konsentrasi Keahlian ({activeAcademicYear.label})
                </label>
                <select
                  value={newMasterRombelKkId || konsentrasiList[0]?.id || ''}
                  onChange={(e) => setNewMasterRombelKkId(e.target.value)}
                  className="w-full min-h-[40px] rounded-xl border border-[#D5E3EC] bg-white px-3 text-xs font-semibold text-slate-800 focus:border-[#14532D] focus:outline-none"
                >
                  {konsentrasiList.map((k) => (
                    <option key={k.id} value={k.id}>
                      {k.kode ? `[${k.kode}] ` : ''}
                      {k.nama}
                    </option>
                  ))}
                </select>
              </div>
              <div className="sm:col-span-3">
                <label className="block text-[11px] font-bold uppercase tracking-wider text-[#14532D] mb-1">
                  Nama Kelas / Rombel Baru
                </label>
                <input
                  type="text"
                  value={newMasterRombelName}
                  onChange={(e) => setNewMasterRombelName(e.target.value.toUpperCase())}
                  placeholder="Contoh: X KC 1 atau XI Kuliner 2"
                  className="w-full min-h-[40px] rounded-xl border border-[#D5E3EC] bg-white px-3 text-xs font-semibold uppercase text-slate-900 placeholder:normal-case placeholder:font-normal focus:border-[#14532D] focus:outline-none"
                />
              </div>
              <div className="sm:col-span-3">
                <label className="block text-[11px] font-bold uppercase tracking-wider text-[#14532D] mb-1">
                  Plotting Guru Wali (Opsional)
                </label>
                <select
                  value={newMasterRombelGuruId}
                  onChange={(e) => setNewMasterRombelGuruId(e.target.value)}
                  className="w-full min-h-[40px] rounded-xl border border-[#D5E3EC] bg-white px-3 text-xs font-semibold text-slate-800 focus:border-[#14532D] focus:outline-none"
                >
                  <option value="">-- Belum Ditetapkan (Dipilih Guru Wali) --</option>
                  {guruWaliUsers.map((g) => (
                    <option key={g.id} value={g.id}>
                      {g.nama}
                    </option>
                  ))}
                </select>
              </div>
              <div className="sm:col-span-2">
                <button
                  type="submit"
                  disabled={savingMasterRombel}
                  className="w-full min-h-[40px] inline-flex items-center justify-center gap-1.5 rounded-xl bg-[#14532D] px-3 py-2 text-xs font-bold text-white hover:bg-[#0F3F22] disabled:opacity-50 cursor-pointer"
                >
                  <Plus className="h-4 w-4" />
                  {savingMasterRombel ? 'Menyimpan...' : 'Tambah Rombel'}
                </button>
              </div>
            </form>

            <div className="overflow-x-auto">
              <table className="w-full text-left border-collapse text-xs">
                <thead>
                  <tr className="bg-[#F0F6FA] border-b border-[#D5E3EC] font-semibold text-[#14532D]">
                    <th className="px-4 py-3">Kelas / Rombel</th>
                    <th className="px-4 py-3">Konsentrasi Keahlian</th>
                    <th className="px-4 py-3">Tahun Ajaran</th>
                    <th className="px-4 py-3">Status Form Murid</th>
                    <th className="px-4 py-3">Siswa Tercatat</th>
                    <th className="px-4 py-3">Guru Wali Pembimbing (Plotting SK)</th>
                    <th className="px-4 py-3 text-right">Aksi Master</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-[#E6F0F6]">
                  {rombels.filter(
                    (r) => rombelYearFilter === 'ALL' || r.tahunAjaranId === rombelYearFilter
                  ).length === 0 ? (
                    <tr>
                      <td colSpan={7} className="px-4 py-8 text-center text-slate-500">
                        Belum ada rombel terdaftar untuk filter tahun ajaran ini.
                      </td>
                    </tr>
                  ) : (
                    rombels
                      .filter(
                        (r) => rombelYearFilter === 'ALL' || r.tahunAjaranId === rombelYearFilter
                      )
                      .map((rmb) => {
                        const studentCount = allStudents.filter(
                          (s) =>
                            (s.rombelId === rmb.id ||
                              s.kelas.trim().toLowerCase() ===
                                rmb.namaKelas.trim().toLowerCase()) &&
                            (s.tahunAjaranId || activeAcademicYear.id) === rmb.tahunAjaranId
                        ).length;
                        return (
                          <tr key={rmb.id} className="hover:bg-[#F0F6FA]/60 transition-colors">
                            <td className="px-4 py-3 font-bold text-[#14532D]">{rmb.namaKelas}</td>
                            <td className="px-4 py-3 text-slate-700">{rmb.konsentrasiKeahlian}</td>
                            <td className="px-4 py-3 font-mono text-slate-600">
                              {rmb.tahunAjaranLabel}
                            </td>
                            <td className="px-4 py-3">
                              {rmb.isActive ? (
                                <span className="inline-flex items-center gap-1 rounded-md bg-emerald-100 px-2 py-0.5 text-[11px] font-bold text-emerald-800">
                                  Aktif di Form Murid
                                </span>
                              ) : (
                                <span className="inline-flex items-center gap-1 rounded-md bg-slate-200 px-2 py-0.5 text-[11px] font-semibold text-slate-700">
                                  Nonaktif
                                </span>
                              )}
                            </td>
                            <td className="px-4 py-3 font-mono font-semibold text-[#14532D]">
                              {studentCount} siswa
                            </td>
                            <td className="px-4 py-3">
                              <div className="flex items-center gap-2 max-w-sm">
                                <select
                                  disabled={plottingRombelId === rmb.id}
                                  value={
                                    guruWaliUsers.some((g) => g.id === rmb.guruWaliId)
                                      ? rmb.guruWaliId
                                      : ''
                                  }
                                  onChange={(e) => {
                                    const val = e.target.value;
                                    if (val) {
                                      void handlePlotRombelGuruWali(rmb, val);
                                    } else if (rmb.guruWaliId) {
                                      void handlePlotRombelGuruWali(rmb, '__UNPLOT__');
                                    }
                                  }}
                                  className="min-h-[36px] flex-1 rounded-xl border border-[#D5E3EC] bg-white px-3 text-xs font-semibold text-[#14532D] focus:border-[#14532D] focus:outline-none disabled:opacity-50"
                                >
                                  <option value="">
                                    {rmb.guruWaliName &&
                                    !guruWaliUsers.some((g) => g.id === rmb.guruWaliId)
                                      ? `-- ${rmb.guruWaliName} (Belum Di-plotting) --`
                                      : '-- Belum Di-plotting --'}
                                  </option>
                                  {guruWaliUsers.map((g) => (
                                    <option key={g.id} value={g.id}>
                                      {g.nama}
                                      {g.nip ? ` (NIP. ${g.nip})` : ''}
                                    </option>
                                  ))}
                                </select>
                              </div>
                            </td>
                            <td className="px-4 py-3 text-right">
                              <div className="inline-flex items-center gap-1.5">
                                <button
                                  type="button"
                                  onClick={() => openEditMasterRombelModal(rmb)}
                                  className="inline-flex items-center gap-1 rounded-lg border border-[#D5E3EC] bg-white px-2.5 py-1 text-[11px] font-semibold text-[#14532D] hover:bg-[#DCFCE7]/50 cursor-pointer"
                                >
                                  <Edit3 className="h-3.5 w-3.5" />
                                  Edit
                                </button>
                                <button
                                  type="button"
                                  onClick={() => handleToggleMasterRombel(rmb)}
                                  className="rounded-lg border border-[#D5E3EC] bg-white px-2.5 py-1 text-[11px] font-semibold text-slate-700 hover:bg-[#F0F6FA] cursor-pointer"
                                >
                                  {rmb.isActive ? 'Nonaktifkan' : 'Aktifkan'}
                                </button>
                                <button
                                  type="button"
                                  onClick={() => handleDeleteMasterRombel(rmb)}
                                  className="inline-flex items-center gap-1 rounded-lg border border-rose-200 bg-white px-2.5 py-1 text-[11px] font-semibold text-rose-700 hover:bg-rose-50 cursor-pointer"
                                >
                                  <Trash2 className="h-3.5 w-3.5" />
                                  Hapus
                                </button>
                              </div>
                            </td>
                          </tr>
                        );
                      })
                  )}
                </tbody>
              </table>
            </div>
          </div>
        </div>
      )}

      {/* =================================================================== */}
      {/* TAB 3: SUPER ADMIN — SEMUA DATA SISWA LINTAS TAHUN & GURU WALI      */}
      {/* =================================================================== */}
      {activeTab === 'students' && (
        <div className="mt-6 rounded-2xl border border-[#D5E3EC] bg-white overflow-hidden shadow-2xs">
          <div className="p-5 border-b border-[#E6F0F6] space-y-3">
            <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
              <div>
                <h2 className="text-lg font-bold text-[#14532D]">
                  Seluruh Data Siswa (Akses Penuh Super Admin)
                </h2>
                <p className="text-xs text-slate-600 mt-0.5">
                  Menampilkan <strong className="text-[#14532D]">{filteredAdminStudents.length}</strong>{' '}
                  dari <strong className="text-[#14532D]">{allStudents.length}</strong> total data
                  siswa lintas semua tahun ajaran dan semua Guru Wali.
                </p>
              </div>
              <div className="flex flex-wrap items-center gap-2 self-start sm:self-auto">
                <input
                  ref={importExcelInputRef}
                  type="file"
                  accept=".xlsx,.xls,.csv"
                  onChange={handleImportStudentsFile}
                  className="hidden"
                />
                <button
                  type="button"
                  disabled={importingStudents}
                  onClick={() => importExcelInputRef.current?.click()}
                  className="inline-flex min-h-[40px] items-center justify-center gap-2 rounded-xl border border-[#D5E3EC] bg-white px-4 py-2 text-xs font-semibold text-[#14532D] hover:border-[#14532D]/40 hover:bg-[#F0F6FA] disabled:opacity-60 transition-colors whitespace-nowrap cursor-pointer"
                >
                  <Upload className="h-4 w-4 text-[#C85A32]" />
                  {importingStudents ? 'Mengimpor Data...' : 'Impor Excel / CSV'}
                </button>
                <button
                  type="button"
                  onClick={() => {
                    if (filteredAdminStudents.length === 0) {
                      showToast('warning', 'Tidak ada data untuk diekspor');
                      return;
                    }
                    exportStudentsToExcel(filteredAdminStudents, settings.schoolName);
                    showToast('success', 'Excel (.xlsx) semua siswa berhasil diunduh');
                  }}
                  className="inline-flex min-h-[40px] items-center justify-center gap-2 rounded-xl bg-[#14532D] px-4 py-2 text-xs font-semibold text-white hover:bg-[#166534] transition-colors whitespace-nowrap cursor-pointer"
                >
                  <FileSpreadsheet className="h-4 w-4" />
                  Ekspor Excel ({filteredAdminStudents.length})
                </button>
              </div>
            </div>

            <div className="flex flex-wrap items-center gap-2">
              <div className="relative">
                <Search className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-slate-400" />
                <input
                  type="text"
                  value={studentSearch}
                  onChange={(e) => setStudentSearch(e.target.value)}
                  placeholder="Cari nama, NIS, kelas, guru..."
                  className="min-h-[40px] w-52 sm:w-60 rounded-xl border border-[#D5E3EC] bg-[#F0F6FA]/60 pl-9 pr-3 text-xs text-slate-900 focus:border-[#14532D] focus:bg-white focus:outline-none"
                />
              </div>

              <select
                value={studentYearFilter}
                onChange={(e) => setStudentYearFilter(e.target.value)}
                className="min-h-[40px] rounded-xl border border-[#D5E3EC] bg-white px-3 text-xs font-semibold text-[#14532D]"
              >
                <option value="ALL">Semua Tahun Ajaran</option>
                {academicYears.map((yr) => (
                  <option key={yr.id} value={yr.id}>
                    {yr.label}
                    {yr.isActive ? ' (Aktif)' : ''}
                  </option>
                ))}
              </select>

              <select
                value={studentKkFilter}
                onChange={(e) => setStudentKkFilter(e.target.value)}
                className="min-h-[40px] rounded-xl border border-[#D5E3EC] bg-white px-3 text-xs font-medium text-slate-700 max-w-[220px]"
              >
                <option value="ALL">Semua Konsentrasi</option>
                {konsentrasiList.map((kk) => (
                  <option key={kk.id} value={kk.nama}>
                    {kk.nama}
                  </option>
                ))}
              </select>

              <select
                value={studentKelasFilter}
                onChange={(e) => setStudentKelasFilter(e.target.value)}
                className="min-h-[40px] rounded-xl border border-[#D5E3EC] bg-white px-3 text-xs font-medium text-slate-700"
              >
                <option value="ALL">Semua Rombel</option>
                {studentFilterKelasOptions.map((k) => (
                  <option key={k} value={k}>
                    {k}
                  </option>
                ))}
              </select>

              <select
                value={studentGuruFilter}
                onChange={(e) => setStudentGuruFilter(e.target.value)}
                className="min-h-[40px] rounded-xl border border-[#D5E3EC] bg-white px-3 text-xs font-semibold text-[#14532D]"
              >
                <option value="ALL">Semua Guru Wali</option>
                <option value="UNASSIGNED">Belum Ditetapkan Guru Wali</option>
                {guruWaliUsers.map((g) => (
                  <option key={g.id} value={g.id}>
                    {g.nama}
                  </option>
                ))}
              </select>

              <select
                value={studentStatusFilter}
                onChange={(e) => setStudentStatusFilter(e.target.value)}
                className="min-h-[40px] rounded-xl border border-[#D5E3EC] bg-white px-3 text-xs font-medium text-slate-700"
              >
                <option value="ALL">Semua Status</option>
                <option value="Belum Dianalisis">Belum Dianalisis</option>
                <option value="Sudah Dianalisis">Sudah Dianalisis</option>
              </select>
            </div>

            {/* BAR PLOTTING & PINDAH GURU WALI PEMBIMBING MASSAL (PERUBAHAN SK) */}
            <div className="rounded-2xl border border-[#BBF7D0] bg-[#DCFCE7]/40 p-3.5 flex flex-col lg:flex-row lg:items-center justify-between gap-3">
              <div className="min-w-0">
                <p className="text-xs font-bold text-[#14532D]">
                  Plotting &amp; Pindah Guru Wali Pembimbing (Perubahan SK)
                </p>
                <p className="text-[11px] text-slate-600 mt-0.5">
                  Pilih siswa lewat kotak centang atau gunakan filter rombel, lalu tetapkan Guru
                  Wali Pembimbing agar data siswa otomatis terbaca di akun Guru Wali tersebut.
                </p>
              </div>
              <div className="flex flex-wrap items-center gap-2 shrink-0">
                <select
                  value={bulkTargetGuruId}
                  onChange={(e) => setBulkTargetGuruId(e.target.value)}
                  className="min-h-[38px] rounded-xl border border-[#14532D]/30 bg-white px-3 text-xs font-semibold text-[#14532D]"
                >
                  <option value="">-- Pilih Guru Wali Tujuan --</option>
                  {guruWaliUsers.map((g) => (
                    <option key={g.id} value={g.id}>
                      {g.nama}
                      {g.nip ? ` (${g.nip})` : ''}
                    </option>
                  ))}
                </select>
                <button
                  type="button"
                  disabled={
                    assigningGuruLoading || !bulkTargetGuruId || selectedStudentIds.length === 0
                  }
                  onClick={() =>
                    handleBulkAssignGuruWali(
                      selectedStudentIds,
                      `${selectedStudentIds.length} siswa terpilih`
                    )
                  }
                  className="inline-flex min-h-[38px] items-center gap-1.5 rounded-xl bg-[#C85A32] px-3.5 py-1.5 text-xs font-semibold text-white hover:bg-[#A94825] disabled:opacity-50 transition-colors"
                >
                  <Check className="h-3.5 w-3.5" />
                  Pindahkan Terpilih ({selectedStudentIds.length})
                </button>
                <button
                  type="button"
                  disabled={
                    assigningGuruLoading || !bulkTargetGuruId || filteredAdminStudents.length === 0
                  }
                  onClick={() =>
                    handleBulkAssignGuruWali(
                      filteredAdminStudents.map((s) => s.id),
                      `seluruh hasil filter (${filteredAdminStudents.length} siswa)`
                    )
                  }
                  className="inline-flex min-h-[38px] items-center gap-1.5 rounded-xl bg-[#14532D] px-3.5 py-1.5 text-xs font-semibold text-white hover:bg-[#166534] disabled:opacity-50 transition-colors"
                >
                  <Users className="h-3.5 w-3.5" />
                  Tetapkan ke Hasil Filter ({filteredAdminStudents.length})
                </button>
              </div>
            </div>
          </div>

          <div className="overflow-x-auto">
            <table className="w-full text-left border-collapse">
              <thead>
                <tr className="bg-[#F0F6FA] border-b border-[#D5E3EC] text-xs font-semibold text-[#14532D]">
                  <th className="px-3 py-3 w-10 text-center">
                    <input
                      type="checkbox"
                      aria-label="Pilih semua siswa pada hasil filter"
                      checked={
                        filteredAdminStudents.length > 0 &&
                        filteredAdminStudents.every((s) => selectedStudentIds.includes(s.id))
                      }
                      onChange={(e) => {
                        if (e.target.checked) {
                          setSelectedStudentIds(filteredAdminStudents.map((s) => s.id));
                        } else {
                          setSelectedStudentIds([]);
                        }
                      }}
                      className="h-4 w-4 rounded accent-[#14532D] cursor-pointer"
                    />
                  </th>
                  <th className="px-4 py-3">Peserta Didik</th>
                  <th className="px-4 py-3">Tahun Ajaran</th>
                  <th className="px-4 py-3">Rombel &amp; Konsentrasi</th>
                  <th className="px-4 py-3">Guru Wali Pembimbing</th>
                  <th className="px-4 py-3">Gaya, BMW &amp; Status</th>
                  <th className="px-4 py-3 text-right">Aksi Admin</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-[#E6F0F6] text-xs">
                {loadingStudents ? (
                  <tr>
                    <td colSpan={7} className="px-4 py-10 text-center text-slate-500">
                      Memuat seluruh data siswa dari Google Sheets...
                    </td>
                  </tr>
                ) : filteredAdminStudents.length === 0 ? (
                  <tr>
                    <td colSpan={7} className="px-4 py-10 text-center text-slate-500">
                      Tidak ada data siswa yang cocok dengan filter.
                    </td>
                  </tr>
                ) : (
                  filteredAdminStudents.map((s) => {
                    const isChecked = selectedStudentIds.includes(s.id);
                    const matchedGuru = guruWaliUsers.find((g) => g.id === s.guruWaliId);
                    return (
                      <tr
                        key={s.id}
                        className={`hover:bg-[#F0F6FA]/70 transition-colors ${
                          isChecked ? 'bg-[#DCFCE7]/30' : ''
                        }`}
                      >
                        <td className="px-3 py-3 text-center">
                          <input
                            type="checkbox"
                            aria-label={`Pilih ${s.namaLengkap}`}
                            checked={isChecked}
                            onChange={(e) => {
                              if (e.target.checked) {
                                setSelectedStudentIds((prev) =>
                                  prev.includes(s.id) ? prev : [...prev, s.id]
                                );
                              } else {
                                setSelectedStudentIds((prev) => prev.filter((id) => id !== s.id));
                              }
                            }}
                            className="h-4 w-4 rounded accent-[#14532D] cursor-pointer"
                          />
                        </td>
                        <td className="px-4 py-3">
                          <div className="flex items-center gap-3">
                            <div className="h-10 w-8 shrink-0 overflow-hidden rounded border border-[#D5E3EC] bg-[#F0F6FA] flex items-center justify-center">
                              {s.photoUrl ? (
                                <img
                                  src={s.photoUrl}
                                  alt={s.namaLengkap}
                                  referrerPolicy="no-referrer"
                                  className="h-full w-full object-cover"
                                />
                              ) : (
                                <User className="h-4 w-4 text-slate-400" />
                              )}
                            </div>
                            <div>
                              <p className="font-bold text-[#14532D]">{s.namaLengkap}</p>
                              <p className="font-mono text-[11px] text-slate-500 tabular-nums">
                                NIS {s.nis}
                              </p>
                            </div>
                          </div>
                        </td>
                        <td className="px-4 py-3 font-mono text-[11px] text-slate-700 whitespace-nowrap">
                          {s.tahunAjaranLabel}
                        </td>
                        <td className="px-4 py-3">
                          <p className="font-semibold text-slate-800">{s.kelas}</p>
                          <p className="text-[11px] text-slate-500 max-w-[170px] truncate">
                            {s.konsentrasiKeahlian}
                          </p>
                        </td>
                        <td className="px-4 py-3">
                          <select
                            disabled={assigningGuruLoading}
                            value={matchedGuru ? matchedGuru.id : ''}
                            onChange={(e) => {
                              if (e.target.value) {
                                void handleAssignSingleStudentGuru(s, e.target.value);
                              }
                            }}
                            className="min-h-[34px] w-full min-w-[175px] max-w-[220px] rounded-lg border border-[#D5E3EC] bg-white px-2.5 py-1 text-xs font-semibold text-[#14532D] focus:border-[#14532D] focus:outline-none disabled:opacity-50"
                          >
                            <option value="">
                              {s.guruWaliName
                                ? `${s.guruWaliName} (Pindah...)`
                                : '-- Pilih Guru Wali --'}
                            </option>
                            {guruWaliUsers.map((g) => (
                              <option key={g.id} value={g.id}>
                                {g.nama}
                              </option>
                            ))}
                          </select>
                        </td>
                        <td className="px-4 py-3">
                          <div className="flex flex-wrap gap-1">
                            <span className="inline-flex rounded-md border border-[#BBF7D0] bg-[#DCFCE7]/70 px-2 py-0.5 font-semibold text-[#14532D]">
                              {s.gayaBelajar}
                            </span>
                            <span className="inline-flex rounded-md border border-[#F6C8B6] bg-[#FDECE6] px-2 py-0.5 font-semibold text-[#9A3412]">
                              {getShortBmwLabel(s.rencanaBmw)}
                            </span>
                            <span
                              className={`inline-flex rounded-md border px-2 py-0.5 font-semibold ${
                                s.statusAnalisis === 'Sudah Dianalisis'
                                  ? 'border-[#BBF7D0] bg-[#DCFCE7]/70 text-[#14532D]'
                                  : 'border-[#F6C8B6] bg-[#FDECE6] text-[#9A3412]'
                              }`}
                            >
                              {s.statusAnalisis}
                            </span>
                          </div>
                        </td>
                        <td className="px-4 py-3 text-right">
                          <div className="inline-flex items-center gap-1.5">
                            <button
                              type="button"
                              onClick={() => openEditStudentModal(s)}
                              className="inline-flex items-center gap-1 rounded-lg bg-[#C85A32] px-2.5 py-1.5 text-xs font-semibold text-white hover:bg-[#A94825] transition-colors"
                            >
                              <Edit3 className="h-3.5 w-3.5" />
                              Edit
                            </button>
                            <button
                              type="button"
                              disabled={exportingStudentPdfId === s.id}
                              onClick={() => {
                                setExportingStudentPdfId(s.id);
                                setPdfExportStudent(s);
                              }}
                              className="inline-flex items-center gap-1 rounded-lg border border-[#D5E3EC] bg-white px-2.5 py-1.5 text-xs font-semibold text-[#14532D] hover:bg-[#F0F6FA] disabled:opacity-50"
                            >
                              <Download className="h-3.5 w-3.5" />
                              {exportingStudentPdfId === s.id ? '...' : 'PDF'}
                            </button>
                            <button
                              type="button"
                              onClick={() => handleAdminDeleteStudent(s)}
                              aria-label={`Hapus ${s.namaLengkap}`}
                              className="rounded-lg border border-rose-200 bg-white p-1.5 text-rose-600 hover:bg-rose-50"
                            >
                              <Trash2 className="h-3.5 w-3.5" />
                            </button>
                          </div>
                        </td>
                      </tr>
                    );
                  })
                )}
              </tbody>
            </table>
          </div>
        </div>
      )}

      {/* =================================================================== */}
      {/* TAB 4: TAMPILAN, BANNER HEADER, KOP SURAT & UBAH PIN ADMIN          */}
      {/* =================================================================== */}
      {activeTab === 'kop' && (
        <div className="mt-6 grid grid-cols-1 lg:grid-cols-12 gap-6 items-start">
          {/* Kolom Kiri: Identitas Sekolah & Kop Surat + Banner Header Form Murid */}
          <div className="lg:col-span-6 space-y-6">
            {/* PENGATURAN GAMBAR BANNER HEADER HALAMAN AWAL FORM MURID */}
            <div className="rounded-2xl border border-[#D5E3EC] bg-white p-6">
              <div className="flex items-start gap-3">
                <div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl bg-[#DCFCE7] text-[#14532D] border border-[#BBF7D0]">
                  <ImageIcon className="h-5 w-5" />
                </div>
                <div>
                  <h2 className="text-base font-bold text-[#14532D]">
                    Gambar Banner Header Halaman Awal Form Murid
                  </h2>
                  <p className="text-xs text-slate-600 mt-0.5 leading-relaxed">
                    Ditampilkan di bagian atas halaman awal Form Murid tepat di atas judul{' '}
                    <strong>SIAPA DIRIKU?</strong>. Anda dapat mengunggah gambar baru (kompresi
                    otomatis) atau menempelkan URL gambar langsung.
                  </p>
                </div>
              </div>

              {/* Live Banner Preview */}
              <div className="mt-4 overflow-hidden rounded-2xl border border-[#D5E3EC] bg-[#F0F6FA] aspect-[21/9]">
                <img
                  src={
                    bannerPreviewFailed
                      ? defaultHeaderBannerUrl
                      : draftSettings.headerBannerUrl?.trim() || defaultHeaderBannerUrl
                  }
                  alt="Pratinjau Banner Header Form Murid"
                  referrerPolicy="no-referrer"
                  onError={() => setBannerPreviewFailed(true)}
                  className="h-full w-full object-cover"
                />
              </div>

              <input
                ref={headerBannerInputRef}
                type="file"
                accept="image/*"
                onChange={handleHeaderBannerUpload}
                className="hidden"
              />

              {/* Unggah File + Reset Bawaan */}
              <div className="mt-4 flex flex-wrap items-center gap-2.5">
                <button
                  type="button"
                  disabled={uploadingHeaderBanner}
                  onClick={() => headerBannerInputRef.current?.click()}
                  className="inline-flex min-h-[40px] items-center gap-2 rounded-xl bg-[#C85A32] px-4 py-2 text-xs font-semibold text-white hover:bg-[#A94825] disabled:opacity-60 transition-colors"
                >
                  <Upload className="h-3.5 w-3.5" />
                  {uploadingHeaderBanner ? 'Mengunggah...' : 'Unggah Gambar Banner Baru'}
                </button>
                {draftSettings.headerBannerUrl && (
                  <button
                    type="button"
                    disabled={uploadingHeaderBanner}
                    onClick={handleResetHeaderBanner}
                    className="inline-flex min-h-[40px] items-center gap-1.5 rounded-xl border border-[#D5E3EC] bg-white px-3.5 py-2 text-xs font-semibold text-slate-700 hover:bg-[#F0F6FA] hover:text-[#14532D] disabled:opacity-60 transition-colors"
                  >
                    <RefreshCw className="h-3.5 w-3.5" />
                    Reset ke Gambar Bawaan
                  </button>
                )}
              </div>

              {/* Alternatif Input URL Gambar Langsung */}
              <form onSubmit={handleApplyHeaderBannerUrl} className="mt-4 pt-4 border-t border-[#E6F0F6]">
                <label className="block text-xs font-semibold text-slate-700 mb-1.5">
                  Atau Masukkan URL Gambar Banner (https://...)
                </label>
                <div className="flex flex-col sm:flex-row gap-2">
                  <div className="relative flex-1">
                    <Link2 className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-slate-400" />
                    <input
                      type="url"
                      value={headerBannerUrlInput}
                      onChange={(e) => setHeaderBannerUrlInput(e.target.value)}
                      placeholder="https://contoh.com/banner-sekolah.jpg"
                      className="w-full min-h-[40px] rounded-xl border border-[#D5E3EC] bg-[#F0F6FA]/60 pl-9 pr-3 text-xs text-slate-900 placeholder:text-slate-400 focus:border-[#14532D] focus:bg-white focus:outline-none"
                    />
                  </div>
                  <button
                    type="submit"
                    disabled={uploadingHeaderBanner}
                    className="inline-flex min-h-[40px] items-center justify-center gap-1.5 rounded-xl bg-[#14532D] px-4 text-xs font-semibold text-white hover:bg-[#166534] disabled:opacity-60 whitespace-nowrap transition-colors"
                  >
                    Terapkan URL
                  </button>
                </div>
              </form>
            </div>

            {/* Identitas Sekolah & Kop Surat */}
            <div className="rounded-2xl border border-[#D5E3EC] bg-white p-6 space-y-4">
              <h2 className="text-lg font-bold text-[#14532D]">
                Identitas Sekolah &amp; Kop Surat Resmi
              </h2>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                <div className="sm:col-span-2">
                  <label className="block text-xs font-semibold text-slate-700 mb-1">
                    Baris Instansi Atas 1
                  </label>
                  <input
                    type="text"
                    value={draftSettings.headerLine1}
                    onChange={(e) =>
                      setDraftSettings((p) => ({ ...p, headerLine1: e.target.value }))
                    }
                    placeholder="PEMERINTAH PROVINSI ..."
                    className={INPUT_CLASS}
                  />
                </div>

                <div className="sm:col-span-2">
                  <label className="block text-xs font-semibold text-slate-700 mb-1">
                    Baris Instansi Atas 2
                  </label>
                  <input
                    type="text"
                    value={draftSettings.headerLine2}
                    onChange={(e) =>
                      setDraftSettings((p) => ({ ...p, headerLine2: e.target.value }))
                    }
                    placeholder="DINAS PENDIDIKAN"
                    className={INPUT_CLASS}
                  />
                </div>

                <div className="sm:col-span-2">
                  <label className="block text-xs font-semibold text-slate-700 mb-1">
                    Nama Sekolah / Instansi
                  </label>
                  <input
                    type="text"
                    value={draftSettings.schoolName}
                    onChange={(e) => setDraftSettings((p) => ({ ...p, schoolName: e.target.value }))}
                    placeholder="SMK NEGERI CONTOH"
                    className={`${INPUT_CLASS} font-semibold`}
                  />
                </div>

                <div className="sm:col-span-2">
                  <label className="block text-xs font-semibold text-slate-700 mb-1">
                    Alamat Sekolah (Baris 4 Kop Surat)
                  </label>
                  <input
                    type="text"
                    value={draftSettings.schoolAddress}
                    onChange={(e) =>
                      setDraftSettings((p) => ({ ...p, schoolAddress: e.target.value }))
                    }
                    placeholder="Jl. Pendidikan No. 1 — Kota/Kabupaten"
                    className={INPUT_CLASS}
                  />
                </div>

                <div className="sm:col-span-2">
                  <label className="block text-xs font-semibold text-slate-700 mb-1">
                    Baris Kontak / Laman &amp; Pos-el (Opsional — Baris 5 Kop Surat)
                  </label>
                  <input
                    type="text"
                    value={draftSettings.schoolContactLine ?? ''}
                    onChange={(e) =>
                      setDraftSettings((p) => ({ ...p, schoolContactLine: e.target.value }))
                    }
                    placeholder="Laman sekolah.sch.id, Pos-el info@sekolah.sch.id"
                    className={INPUT_CLASS}
                  />
                </div>

                <div>
                  <label className="block text-xs font-semibold text-slate-700 mb-1">
                    Kota Tanda Tangan
                  </label>
                  <input
                    type="text"
                    value={draftSettings.signatureCity}
                    onChange={(e) =>
                      setDraftSettings((p) => ({ ...p, signatureCity: e.target.value }))
                    }
                    placeholder="Kota/Kabupaten"
                    className={INPUT_CLASS}
                  />
                </div>

                <div>
                  <label className="block text-xs font-semibold text-slate-700 mb-1">
                    No. WhatsApp Default Sekolah (Cadangan)
                  </label>
                  <input
                    type="tel"
                    value={draftSettings.whatsappGuruWali}
                    onChange={(e) =>
                      setDraftSettings((p) => ({ ...p, whatsappGuruWali: e.target.value }))
                    }
                    placeholder="081234567890 atau 6281234567890"
                    className={`${INPUT_CLASS} font-mono tabular-nums`}
                  />
                  <p className="mt-1 text-[11px] text-slate-500">
                    Digunakan otomatis jika rombel siswa belum terikat ke nomor WA Guru Wali.
                    {draftSettings.whatsappGuruWali.trim() && (
                      <>
                        {' '}
                        Format:{' '}
                        <strong className="font-mono text-[#14532D]">
                          {normalizeWhatsappNumber(draftSettings.whatsappGuruWali)}
                        </strong>
                      </>
                    )}
                  </p>
                </div>

                <div className="sm:col-span-2">
                  <label className="block text-xs font-semibold text-slate-700 mb-1">
                    Gaya Garis Pembatas Kop
                  </label>
                  <select
                    value={draftSettings.kopBorderStyle}
                    onChange={(e) =>
                      setDraftSettings((p) => ({
                        ...p,
                        kopBorderStyle: e.target.value as KopBorderStyle,
                      }))
                    }
                    className={INPUT_CLASS}
                  >
                    <option value="double">Ganda (Double Klasik Surat Dinas)</option>
                    <option value="solid">Tunggal (Solid)</option>
                    <option value="none">Tanpa Garis (None)</option>
                  </select>
                </div>
              </div>

              {/* Logo Upload */}
              <div className="pt-2">
                <label className="block text-xs font-semibold text-slate-700 mb-2">
                  Logo Sekolah (Otomatis Hapus Latar Putih &amp; Simpan Format PNG Transparan)
                </label>
                <div className="flex items-center gap-4">
                  <div className="h-16 w-16 rounded-xl border border-[#D5E3EC] bg-[#F0F6FA] flex items-center justify-center overflow-hidden shrink-0">
                    {draftSettings.logoUrl ? (
                      <img
                        src={draftSettings.logoUrl}
                        alt="Logo Sekolah"
                        referrerPolicy="no-referrer"
                        className="h-full w-full object-contain p-1"
                      />
                    ) : (
                      <Building2 className="h-6 w-6 text-[#14532D]/40" />
                    )}
                  </div>

                  <input
                    ref={logoInputRef}
                    type="file"
                    accept="image/*"
                    onChange={handleLogoUpload}
                    className="hidden"
                  />

                  <div className="flex flex-col gap-2">
                    <div className="flex flex-wrap gap-2">
                      <button
                        type="button"
                        disabled={uploadingLogo || cleaningLogoBg}
                        onClick={() => logoInputRef.current?.click()}
                        className="inline-flex min-h-[38px] items-center gap-1.5 rounded-xl border border-[#D5E3EC] bg-white px-3.5 text-xs font-semibold text-[#14532D] hover:bg-[#DCFCE7]/50 transition-colors cursor-pointer"
                      >
                        <Upload className="h-3.5 w-3.5" />
                        {uploadingLogo ? 'Memproses & Mengunggah...' : 'Unggah Logo Sekolah'}
                      </button>
                      {draftSettings.logoUrl && (
                        <button
                          type="button"
                          onClick={() => setDraftSettings((p) => ({ ...p, logoUrl: '' }))}
                          className="inline-flex min-h-[38px] items-center gap-1 rounded-xl border border-rose-200 px-3 text-xs font-semibold text-rose-700 hover:bg-rose-50 cursor-pointer"
                        >
                          Hapus Logo
                        </button>
                      )}
                    </div>
                    {draftSettings.logoUrl && (
                      <div>
                        <button
                          type="button"
                          disabled={cleaningLogoBg || uploadingLogo}
                          onClick={handleCleanExistingLogoWhiteBg}
                          className="inline-flex min-h-[32px] items-center gap-1.5 rounded-lg border border-[#14532D]/30 bg-[#DCFCE7]/70 px-3 py-1 text-[11px] font-bold text-[#14532D] hover:bg-[#DCFCE7] disabled:opacity-60 transition-colors cursor-pointer"
                        >
                          <Sparkles className="h-3.5 w-3.5 shrink-0" />
                          <span>
                            {cleaningLogoBg
                              ? 'Membersihkan Latar Putih...'
                              : 'Hapus Latar Putih Logo Sekarang'}
                          </span>
                        </button>
                      </div>
                    )}
                  </div>
                </div>
              </div>

              <div className="pt-3 border-t border-[#E6F0F6]">
                <button
                  type="button"
                  disabled={savingSettings}
                  onClick={() => handleSaveSettings(undefined, 'Identitas & Kop Surat tersimpan')}
                  className="inline-flex min-h-[44px] w-full items-center justify-center gap-2 rounded-xl bg-[#C85A32] px-5 py-2.5 text-sm font-semibold text-white hover:bg-[#A94825] disabled:opacity-60 transition-colors"
                >
                  <Save className="h-4 w-4" />
                  {savingSettings ? 'Menyimpan ke Google Sheets...' : 'Simpan Identitas & Kop Surat'}
                </button>
              </div>
            </div>
          </div>

          {/* Kolom Kanan: Pratinjau Kop Surat, Gambar Pop-up & Ubah PIN Admin */}
          <div className="lg:col-span-6 space-y-6">
            {/* Pratinjau Langsung Kop Surat */}
            <div className="rounded-2xl border border-[#D5E3EC] bg-white p-6">
              <h2 className="text-sm font-bold text-[#14532D]">
                Pratinjau Langsung Kop Surat Resmi
              </h2>
              <p className="text-xs text-slate-500 mt-0.5">
                Tampilan ini langsung mencerminkan header pada dokumen PDF Format Resmi
              </p>

              <div className="mt-5 rounded-xl border border-[#D5E3EC] bg-white p-6 shadow-xs overflow-x-auto">
                <div
                  style={{
                    fontFamily: "Georgia, 'Times New Roman', serif",
                    borderBottom:
                      draftSettings.kopBorderStyle === 'double'
                        ? '3px solid #111827'
                        : draftSettings.kopBorderStyle === 'solid'
                          ? '1.5px solid #111827'
                          : 'none',
                    paddingBottom: draftSettings.kopBorderStyle === 'double' ? '2px' : '10px',
                  }}
                >
                  <div
                    style={{
                      display: 'flex',
                      alignItems: 'center',
                      gap: '14px',
                      paddingBottom: draftSettings.kopBorderStyle === 'double' ? '8px' : '0px',
                      borderBottom:
                        draftSettings.kopBorderStyle === 'double' ? '1px solid #111827' : 'none',
                    }}
                  >
                    <div className="w-20 h-20 shrink-0 flex items-center justify-center">
                      {draftSettings.logoUrl ? (
                        <img
                          src={draftSettings.logoUrl}
                          alt="Pratinjau Logo"
                          referrerPolicy="no-referrer"
                          className="w-20 h-20 object-contain"
                        />
                      ) : (
                        <div className="w-16 h-16 rounded-full bg-[#14532D] border-2 border-[#C85A32] flex items-center justify-center text-white text-xs font-sans font-bold">
                          LOGO
                        </div>
                      )}
                    </div>
                    <div className="flex-1 text-center pr-6 text-slate-900">
                      {draftSettings.headerLine1 && (
                        <div className="text-xs sm:text-sm font-bold leading-snug">
                          {draftSettings.headerLine1}
                        </div>
                      )}
                      {draftSettings.headerLine2 && (
                        <div className="text-xs sm:text-sm font-bold leading-snug">
                          {draftSettings.headerLine2}
                        </div>
                      )}
                      <div className="text-base sm:text-lg font-bold leading-snug mt-0.5">
                        {draftSettings.schoolName || 'NAMA SEKOLAH'}
                      </div>
                      {draftSettings.schoolAddress && (
                        <div className="text-[11px] leading-snug mt-0.5 text-slate-800">
                          {draftSettings.schoolAddress}
                        </div>
                      )}
                      {draftSettings.schoolContactLine?.trim() && (
                        <div className="text-[11px] leading-snug mt-0.5 text-slate-800">
                          {draftSettings.schoolContactLine.trim()}
                        </div>
                      )}
                    </div>
                  </div>
                </div>

                <div className="mt-4 text-center text-xs text-slate-500">
                  Tahun Ajaran Aktif: {activeAcademicYear.label} · Tanda Tangan:{' '}
                  {draftSettings.signatureCity || 'Kota'}
                </div>
              </div>
            </div>

            {/* Pengaturan Gambar Banner Pop-up Sambutan Siswa */}
            <div className="rounded-2xl border border-[#D5E3EC] bg-white p-6">
              <div className="flex items-start gap-3">
                <div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl bg-[#DCFCE7] text-[#14532D] border border-[#BBF7D0]">
                  <ImageIcon className="h-5 w-5" />
                </div>
                <div>
                  <h2 className="text-base font-bold text-[#14532D]">
                    Gambar Pop-up Sambutan Siswa
                  </h2>
                  <p className="text-xs text-slate-600 mt-0.5 leading-relaxed">
                    Ubah ilustrasi pada pop-up pembuka halaman siswa (otomatis disesuaikan ke rasio
                    16:9 dan tersimpan rapi di Google Sheets).
                  </p>
                </div>
              </div>

              <div className="mt-4 overflow-hidden rounded-2xl border border-[#D5E3EC] bg-[#F0F6FA] aspect-[16/9]">
                <img
                  src={draftSettings.welcomeImageUrl || welcomeIllustrationUrl}
                  alt="Pratinjau Gambar Pop-up Sambutan"
                  referrerPolicy="no-referrer"
                  className="h-full w-full object-cover"
                />
              </div>

              <input
                ref={welcomeImgInputRef}
                type="file"
                accept="image/*"
                onChange={handleWelcomeImageUpload}
                className="hidden"
              />

              <div className="mt-4 flex flex-wrap items-center gap-2.5">
                <button
                  type="button"
                  disabled={uploadingWelcomeImg}
                  onClick={() => welcomeImgInputRef.current?.click()}
                  className="inline-flex min-h-[40px] items-center gap-2 rounded-xl bg-[#C85A32] px-4 py-2 text-xs font-semibold text-white hover:bg-[#A94825] disabled:opacity-60 transition-colors"
                >
                  <Upload className="h-3.5 w-3.5" />
                  {uploadingWelcomeImg ? 'Mengunggah & Menyimpan...' : 'Unggah Gambar Pop-up Baru'}
                </button>
                {draftSettings.welcomeImageUrl && (
                  <button
                    type="button"
                    disabled={uploadingWelcomeImg}
                    onClick={handleResetWelcomeImage}
                    className="inline-flex min-h-[40px] items-center gap-1.5 rounded-xl border border-[#D5E3EC] bg-white px-3.5 py-2 text-xs font-semibold text-slate-700 hover:bg-[#F0F6FA] hover:text-[#14532D] disabled:opacity-60 transition-colors"
                  >
                    <RefreshCw className="h-3.5 w-3.5" />
                    Kembalikan Gambar Bawaan
                  </button>
                )}
              </div>
            </div>

            {/* Pengaturan Keamanan: Ubah PIN Admin (`settings.adminPin`) & Nomor WhatsApp Terdaftar Admin (`settings.adminWa`) */}
            <div className="rounded-2xl border border-[#D5E3EC] bg-white p-6 space-y-6">
              <div className="flex items-start gap-3">
                <div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl bg-[#FDECE6] text-[#9A3412] border border-[#F6C8B6]">
                  <KeyRound className="h-5 w-5" />
                </div>
                <div>
                  <h2 className="text-base font-bold text-[#14532D]">
                    Pengaturan Keamanan Mode Admin
                  </h2>
                  <p className="text-xs text-slate-600 mt-0.5 leading-relaxed">
                    Kelola PIN Admin (6 digit angka) pada tab konfigurasi <code>Config</code>{' '}
                    Google Sheets serta Nomor WhatsApp Terdaftar Admin untuk pemulihan PIN.
                  </p>
                </div>
              </div>

              {/* a) Form Ubah PIN Admin */}
              <form onSubmit={handleChangeAdminPin} className="space-y-3.5">
                <h3 className="text-xs font-bold uppercase tracking-wider text-[#14532D]">
                  a) Ubah PIN Admin (6 Digit Angka)
                </h3>
                <div>
                  <label className="block text-xs font-semibold text-slate-700 mb-1">
                    PIN Lama <span className="text-rose-600">*</span>
                  </label>
                  <input
                    type="password"
                    inputMode="numeric"
                    maxLength={6}
                    required
                    value={currentPinInput}
                    onChange={(e) => setCurrentPinInput(e.target.value.replace(/\D/g, '').slice(0, 6))}
                    placeholder="Masukkan 6 digit PIN Admin saat ini"
                    className={`${INPUT_CLASS} font-mono tracking-widest placeholder:font-sans placeholder:tracking-normal`}
                  />
                </div>

                <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                  <div>
                    <label className="block text-xs font-semibold text-slate-700 mb-1">
                      PIN Baru (6 Digit) <span className="text-rose-600">*</span>
                    </label>
                    <input
                      type="password"
                      inputMode="numeric"
                      pattern="[0-9]{6}"
                      maxLength={6}
                      required
                      value={newPinInput}
                      onChange={(e) => setNewPinInput(e.target.value.replace(/\D/g, '').slice(0, 6))}
                      placeholder="6 digit angka baru"
                      className={`${INPUT_CLASS} font-mono tracking-widest placeholder:font-sans placeholder:tracking-normal`}
                    />
                  </div>
                  <div>
                    <label className="block text-xs font-semibold text-slate-700 mb-1">
                      Konfirmasi PIN Baru <span className="text-rose-600">*</span>
                    </label>
                    <input
                      type="password"
                      inputMode="numeric"
                      pattern="[0-9]{6}"
                      maxLength={6}
                      required
                      value={confirmPinInput}
                      onChange={(e) =>
                        setConfirmPinInput(e.target.value.replace(/\D/g, '').slice(0, 6))
                      }
                      placeholder="Ulangi 6 digit PIN baru"
                      className={`${INPUT_CLASS} font-mono tracking-widest placeholder:font-sans placeholder:tracking-normal`}
                    />
                  </div>
                </div>

                <button
                  type="submit"
                  disabled={savingAdminPin}
                  className="inline-flex min-h-[42px] w-full items-center justify-center gap-2 rounded-xl bg-[#14532D] px-4 py-2 text-xs sm:text-sm font-semibold text-white hover:bg-[#166534] disabled:opacity-60 transition-colors"
                >
                  <Save className="h-4 w-4" />
                  {savingAdminPin ? 'Menyimpan PIN Admin Baru...' : 'Simpan PIN Admin Baru'}
                </button>
              </form>

              {/* b) Form Nomor WhatsApp Terdaftar Admin */}
              <form
                onSubmit={handleSaveAdminWa}
                className="pt-5 border-t border-[#D5E3EC] space-y-3.5"
              >
                <h3 className="text-xs font-bold uppercase tracking-wider text-[#14532D]">
                  b) Nomor WhatsApp Terdaftar Admin (Pemulihan PIN)
                </h3>
                <div>
                  <label className="block text-xs font-semibold text-slate-700 mb-1">
                    Nomor WhatsApp Admin (Format <code>628...</code>){' '}
                    <span className="text-rose-600">*</span>
                  </label>
                  <input
                    type="tel"
                    inputMode="numeric"
                    required
                    value={adminWaInput}
                    onChange={(e) => setAdminWaInput(e.target.value)}
                    onBlur={() => {
                      if (adminWaInput.trim()) {
                        setAdminWaInput(normalizeWhatsappNumber(adminWaInput.trim()));
                      }
                    }}
                    placeholder="Contoh: 6281234567890"
                    className={`${INPUT_CLASS} font-mono`}
                  />
                  <p className="mt-1 text-[11px] text-slate-500">
                    Disimpan ke <code>Config</code> di Google Sheets (awalan <code>08...</code>{' '}
                    otomatis dinormalisasi menjadi <code>628...</code>) untuk keperluan pemulihan
                    PIN Admin.
                  </p>
                </div>

                <button
                  type="submit"
                  disabled={savingAdminWa}
                  className="inline-flex min-h-[42px] w-full items-center justify-center gap-2 rounded-xl bg-[#C85A32] px-4 py-2 text-xs sm:text-sm font-semibold text-white hover:bg-[#A94825] disabled:opacity-60 transition-colors"
                >
                  <MessageCircle className="h-4 w-4" />
                  {savingAdminWa
                    ? 'Menyimpan Nomor WhatsApp Admin...'
                    : 'Simpan Nomor WhatsApp Terdaftar Admin'}
                </button>
              </form>

              {/* c) Form PIN Supervisi & Identitas Kepala Sekolah */}
              <form
                onSubmit={handleSaveSupervisiConfig}
                className="pt-5 border-t border-[#D5E3EC] space-y-3.5"
              >
                <h3 className="text-xs font-bold uppercase tracking-wider text-[#14532D]">
                  c) PIN Supervisi &amp; Identitas Kepala Sekolah
                </h3>
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                  <div>
                    <label className="block text-xs font-semibold text-slate-700 mb-1">
                      Nama Kepala Sekolah
                    </label>
                    <input
                      type="text"
                      value={headmasterNameInput}
                      onChange={(e) => setHeadmasterNameInput(e.target.value)}
                      placeholder="Contoh: Drs. H. Ahmad Fauzi, M.Pd."
                      className={INPUT_CLASS}
                    />
                  </div>
                  <div>
                    <label className="block text-xs font-semibold text-slate-700 mb-1">
                      NIP Kepala Sekolah
                    </label>
                    <input
                      type="text"
                      value={headmasterNipInput}
                      onChange={(e) => setHeadmasterNipInput(e.target.value)}
                      placeholder="NIP (opsional)"
                      className={`${INPUT_CLASS} font-mono`}
                    />
                  </div>
                </div>
                <div>
                  <label className="block text-xs font-semibold text-slate-700 mb-1">
                    PIN Khusus Supervisi Kepala Sekolah (6 Digit Angka, Opsional)
                  </label>
                  <input
                    type="text"
                    inputMode="numeric"
                    maxLength={6}
                    value={supervisiPinInput}
                    onChange={(e) =>
                      setSupervisiPinInput(e.target.value.replace(/\D/g, '').slice(0, 6))
                    }
                    placeholder="Kosongkan jika memakai PIN Admin, atau isi 6 digit"
                    className={`${INPUT_CLASS} font-mono tracking-widest placeholder:font-sans placeholder:tracking-normal`}
                  />
                  <p className="mt-1 text-[11px] text-slate-500">
                    Digunakan saat masuk melalui tombol <strong>Mode Supervisi Kepala Sekolah</strong>{' '}
                    di halaman awal (PIN Admin juga tetap dapat membuka mode supervisi).
                  </p>
                </div>

                <button
                  type="submit"
                  disabled={savingSupervisiConfig}
                  className="inline-flex min-h-[42px] w-full items-center justify-center gap-2 rounded-xl bg-[#14532D] px-4 py-2 text-xs sm:text-sm font-semibold text-white hover:bg-[#166534] disabled:opacity-60 transition-colors"
                >
                  <ClipboardCheck className="h-4 w-4" />
                  {savingSupervisiConfig
                    ? 'Menyimpan Pengaturan Supervisi...'
                    : 'Simpan Identitas & PIN Supervisi'}
                </button>
              </form>
            </div>
          </div>
        </div>
      )}

      {/* =================================================================== */}
      {/* TAB 5: PILIHAN 5 TEMA DESAIN HASIL ISIAN & PROFIL INDIVIDU MURID    */}
      {/* =================================================================== */}
      {activeTab === 'layout' && (
        <div className="mt-6 space-y-6">
          {/* Bar Cepat Pemilih 5 Tema Desain */}
          <div className="rounded-2xl border border-[#D5E3EC] bg-white p-4">
            <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2 mb-3">
              <p className="text-xs sm:text-sm font-bold text-[#14532D]">
                Pilih dari 5 Tema Desain Laporan (Bukti Pengisian Murid &amp; Profil Individu Lampiran B):
              </p>
              <span className="text-xs font-semibold text-[#C85A32]">
                Tema Aktif: {getReportLayoutMeta(draftSettings.reportLayout).label}
              </span>
            </div>
            <div className="grid grid-cols-2 sm:grid-cols-5 gap-2">
              {REPORT_LAYOUT_OPTIONS.map((opt, idx) => {
                const selected = draftSettings.reportLayout === opt.id;
                return (
                  <button
                    key={opt.id}
                    type="button"
                    onClick={() => setDraftSettings((p) => ({ ...p, reportLayout: opt.id }))}
                    className={`flex items-center justify-center gap-2 rounded-xl px-3 py-2.5 text-xs font-semibold transition-all cursor-pointer ${
                      selected
                        ? 'bg-[#14532D] text-white shadow-xs ring-2 ring-[#14532D]/20'
                        : 'bg-[#F0F6FA] text-slate-700 border border-[#D5E3EC] hover:border-[#14532D]/40'
                    }`}
                  >
                    <span
                      className="h-2.5 w-2.5 rounded-full shrink-0 border border-white/70"
                      style={{ backgroundColor: opt.badgeColor }}
                    />
                    <span className="truncate">
                      {idx + 1}. {opt.label}
                    </span>
                  </button>
                );
              })}
            </div>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-2 xl:grid-cols-3 gap-4">
            {REPORT_LAYOUT_OPTIONS.map((opt, idx) => {
              const selected = draftSettings.reportLayout === opt.id;
              return (
                <button
                  key={opt.id}
                  type="button"
                  onClick={() => setDraftSettings((p) => ({ ...p, reportLayout: opt.id }))}
                  className={`flex flex-col text-left rounded-2xl border p-5 transition-all cursor-pointer ${
                    selected
                      ? 'border-[#14532D] bg-[#DCFCE7]/55 ring-2 ring-[#14532D]/15'
                      : 'border-[#D5E3EC] bg-white hover:border-[#14532D]/40'
                  }`}
                >
                  <div className="flex w-full items-center justify-between gap-3">
                    <div className="flex items-center gap-2">
                      <span
                        className="h-3.5 w-3.5 rounded-full shrink-0 border border-slate-300"
                        style={{ backgroundColor: opt.badgeColor }}
                      />
                      <h2 className="text-sm sm:text-base font-bold text-[#14532D]">
                        {idx + 1}. {opt.label}
                      </h2>
                    </div>
                    <span
                      className={`flex h-6 w-6 shrink-0 items-center justify-center rounded-full ${
                        selected ? 'bg-[#14532D] text-white' : 'border border-[#D5E3EC] bg-white'
                      }`}
                    >
                      {selected && <Check className="h-3.5 w-3.5" />}
                    </span>
                  </div>
                  <p className="mt-2 text-xs text-slate-600 leading-relaxed">{opt.desc}</p>
                  <ul className="mt-3 space-y-1 text-xs text-slate-700">
                    {opt.highlights.map((h) => (
                      <li key={h} className="flex items-start gap-2">
                        <Check className="h-3.5 w-3.5 text-[#14532D] shrink-0 mt-0.5" />
                        <span>{h}</span>
                      </li>
                    ))}
                  </ul>
                </button>
              );
            })}
          </div>

          <div className="flex items-center justify-between flex-wrap gap-3 rounded-2xl border border-[#D5E3EC] bg-white p-4">
            <p className="text-xs sm:text-sm text-slate-600">
              Tema default terpilih:{' '}
              <strong className="text-[#14532D]">
                {getReportLayoutMeta(draftSettings.reportLayout).label}
              </strong>{' '}
              — Murid dan Guru Wali tetap dapat memilih salah satu dari ke-5 tema saat pratinjau
              atau mengunduh PDF.
            </p>
            <button
              type="button"
              disabled={savingSettings}
              onClick={() =>
                handleSaveSettings(
                  { reportLayout: draftSettings.reportLayout },
                  'Template layout default tersimpan'
                )
              }
              className="inline-flex min-h-[42px] items-center gap-2 rounded-xl bg-[#C85A32] px-5 py-2 text-sm font-semibold text-white hover:bg-[#A94825] disabled:opacity-60 whitespace-nowrap transition-colors"
            >
              <Save className="h-4 w-4" />
              {savingSettings ? 'Menyimpan...' : 'Simpan Tema Default ke Google Sheets'}
            </button>
          </div>

          {/* Live Preview of Selected Template */}
          <div className="rounded-2xl border border-[#D5E3EC] bg-[#E3EDF5] p-4 sm:p-6 overflow-x-auto flex justify-center">
            <div className="shadow-xl rounded-sm overflow-hidden bg-white shrink-0">
              <ReportDocument
                student={{
                  ...SAMPLE_PREVIEW_STUDENT,
                  tahunAjaranId: activeAcademicYear.id,
                  tahunAjaranLabel: activeAcademicYear.label,
                }}
                settings={draftSettings}
                layout={draftSettings.reportLayout}
              />
            </div>
          </div>
        </div>
      )}

      {/* =================================================================== */}
      {/* TAB 6: MANAJEMEN PENGGUNA / USER APLIKASI (GURU WALI & ADMIN)       */}
      {/* =================================================================== */}
      {activeTab === 'users' && (
        <div className="mt-6 grid grid-cols-1 lg:grid-cols-12 gap-6 items-start">
          {/* Form Tambah / Edit User */}
          <div className="lg:col-span-5 rounded-2xl border border-[#D5E3EC] bg-white p-6">
            <h2 className="text-lg font-bold text-[#14532D]">
              {editingUserId ? 'Edit Pengguna Aplikasi' : 'Tambah Akun Guru Wali'}
            </h2>
            <p className="text-xs text-slate-600 mt-0.5 leading-relaxed">
              Tambahkan akun Guru Wali beserta PIN unik dan rombel bimbingannya ke sheet{' '}
              <code>GuruWali</code>. Hak akses Admin terkunci eksklusif untuk akun Administrator
              Utama ({ADMIN_EMAIL}).
            </p>

            <form onSubmit={handleSaveUser} className="mt-5 space-y-4">
              <div>
                <label className="block text-xs font-semibold text-slate-700 mb-1">
                  Peran (Role)
                </label>
                {editingUserId &&
                userForm.role === 'admin' &&
                userForm.email.trim().toLowerCase() === ADMIN_EMAIL ? (
                  <div className="rounded-xl border border-[#F6C8B6] bg-[#FDECE6] px-3.5 py-2.5 text-xs font-semibold text-[#9A3412]">
                    Administrator Utama (Terkunci Eksklusif)
                  </div>
                ) : (
                  <div className="rounded-xl border border-[#14532D]/30 bg-[#DCFCE7]/50 px-3.5 py-2.5 text-xs font-semibold text-[#14532D]">
                    Guru Wali (Role Admin baru dinonaktifkan demi keamanan)
                  </div>
                )}
              </div>

              <div>
                <label className="block text-xs font-semibold text-slate-700 mb-1">
                  Nama Lengkap &amp; Gelar <span className="text-rose-600">*</span>
                </label>
                <input
                  type="text"
                  required
                  value={userForm.nama}
                  onChange={(e) => setUserForm((p) => ({ ...p, nama: e.target.value }))}
                  placeholder="Contoh: Budi Santoso, S.Pd."
                  className={INPUT_CLASS}
                />
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                <div>
                  <label className="block text-xs font-semibold text-slate-700 mb-1">
                    NIP / NUPTK
                  </label>
                  <input
                    type="text"
                    value={userForm.nip}
                    onChange={(e) => setUserForm((p) => ({ ...p, nip: e.target.value }))}
                    placeholder="19840401..."
                    className={`${INPUT_CLASS} font-mono tabular-nums`}
                  />
                </div>
                <div>
                  <label className="block text-xs font-semibold text-slate-700 mb-1">
                    PIN Login <span className="text-rose-600">*</span>
                  </label>
                  <input
                    type="text"
                    required
                    value={userForm.pin}
                    onChange={(e) => setUserForm((p) => ({ ...p, pin: e.target.value }))}
                    placeholder="Minimal 4 digit"
                    className={`${INPUT_CLASS} font-mono tabular-nums`}
                  />
                </div>
              </div>

              <div className="space-y-3">
                <div>
                  <label className="block text-xs font-semibold text-slate-700 mb-1">
                    Email Google (Akses Cloud)
                  </label>
                  <input
                    type="email"
                    disabled={
                      Boolean(editingUserId) &&
                      userForm.role === 'admin' &&
                      userForm.email.trim().toLowerCase() === ADMIN_EMAIL
                    }
                    value={userForm.email}
                    onChange={(e) => setUserForm((p) => ({ ...p, email: e.target.value }))}
                    placeholder="guru@gmail.com"
                    className={`${INPUT_CLASS} text-xs disabled:opacity-75`}
                  />
                </div>
                <div>
                  <label className="block text-xs font-semibold text-slate-700 mb-1">
                    {userForm.role === 'guru'
                      ? 'Nomor HP / WhatsApp Aktif Guru Wali'
                      : 'Nomor HP / WhatsApp Aktif'}
                  </label>
                  <input
                    type="tel"
                    value={userForm.nomorWa}
                    onChange={(e) =>
                      setUserForm((p) => ({
                        ...p,
                        nomorWa: e.target.value,
                        whatsapp: e.target.value,
                      }))
                    }
                    placeholder="Contoh: 081234567890 atau 6281234567890"
                    className={`${INPUT_CLASS} text-xs font-mono tabular-nums`}
                  />
                  <p className="mt-1 text-[11px] text-slate-500 leading-relaxed">
                    {userForm.nomorWa.trim() ? (
                      <>
                        Akan dinormalisasi otomatis ke{' '}
                        <strong className="font-mono text-[#14532D]">
                          +{normalizeWhatsappNumber(userForm.nomorWa)}
                        </strong>
                        .{' '}
                      </>
                    ) : null}
                    {userForm.role === 'guru'
                      ? 'Konfirmasi WhatsApp murid di rombel bimbingan otomatis diarahkan ke nomor ini.'
                      : 'Awalan 08 otomatis diubah ke format internasional 62.'}
                  </p>
                </div>
              </div>

              {userForm.role === 'guru' && (
                <div>
                  <label className="block text-xs font-semibold text-slate-700 mb-1.5">
                    Kelas / Rombel Bimbingan ({activeAcademicYear.label})
                  </label>
                  <div className="flex flex-wrap gap-1.5 rounded-xl border border-[#D5E3EC] p-3 bg-[#F0F6FA]">
                    {allRombelNames.length === 0 ? (
                      <p className="text-xs text-slate-500">Belum ada rombel aktif terdaftar.</p>
                    ) : (
                      allRombelNames.map((kelas) => {
                        const active = userForm.rombels.includes(kelas);
                        return (
                          <button
                            key={kelas}
                            type="button"
                            onClick={() => toggleRombelForUser(kelas)}
                            className={`rounded-lg border px-2.5 py-1.5 text-xs font-semibold transition-colors ${
                              active
                                ? 'border-[#14532D] bg-[#14532D] text-white'
                                : 'border-[#D5E3EC] bg-white text-slate-700 hover:bg-[#DCFCE7]/50'
                            }`}
                          >
                            {kelas}
                          </button>
                        );
                      })
                    )}
                  </div>
                </div>
              )}

              <div className="flex items-center gap-2.5 pt-2">
                <button
                  type="submit"
                  disabled={savingUser}
                  className="inline-flex flex-1 min-h-[44px] items-center justify-center gap-2 rounded-xl bg-[#C85A32] px-4 py-2 text-sm font-semibold text-white hover:bg-[#A94825] disabled:opacity-60 transition-colors"
                >
                  <Plus className="h-4 w-4" />
                  {savingUser
                    ? 'Menyimpan...'
                    : editingUserId
                      ? 'Simpan Perubahan'
                      : 'Tambahkan Pengguna'}
                </button>
                {editingUserId && (
                  <button
                    type="button"
                    onClick={resetUserForm}
                    className="min-h-[44px] rounded-xl border border-[#D5E3EC] px-4 text-sm font-semibold text-slate-600 hover:bg-[#F0F6FA]"
                  >
                    Batal
                  </button>
                )}
              </div>
            </form>
          </div>

          <div className="lg:col-span-7 rounded-2xl border border-[#D5E3EC] bg-white p-6">
            <div className="pb-4 border-b border-[#E6F0F6]">
              <h2 className="text-lg font-bold text-[#14532D]">Daftar Akun Pengguna</h2>
              <p className="text-xs text-slate-500 mt-0.5 tabular-nums">
                {users.length} pengguna tersimpan pada sheet <code>GuruWali</code> Google Sheets
              </p>
            </div>

            <div className="mt-4 divide-y divide-[#E6F0F6]">
              {users.length === 0 ? (
                <p className="py-8 text-center text-sm text-slate-500">
                  Belum ada pengguna terdaftar.
                </p>
              ) : (
                users.map((u) => {
                  const showPin = Boolean(visiblePins[u.id]);
                  return (
                    <div
                      key={u.id}
                      className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 py-4"
                    >
                      <div className="min-w-0">
                        <div className="flex flex-wrap items-center gap-2">
                          <p className="text-sm font-bold text-[#14532D] truncate">{u.nama}</p>
                          <span
                            className={`inline-flex rounded-md border px-2 py-0.5 text-[11px] font-semibold ${
                              u.role === 'admin'
                                ? 'border-[#F6C8B6] bg-[#FDECE6] text-[#9A3412]'
                                : 'border-[#BBF7D0] bg-[#DCFCE7]/70 text-[#14532D]'
                            }`}
                          >
                            {u.role === 'admin' ? 'Admin' : 'Guru Wali'}
                          </span>
                        </div>
                        <p className="text-xs text-slate-500 mt-0.5">
                          NIP <span className="font-mono tabular-nums">{u.nip || '-'}</span>
                          {u.email ? ` · ${u.email}` : ''}
                        </p>
                        <div className="mt-1.5 flex flex-wrap items-center gap-3 text-xs text-slate-600">
                          <span className="inline-flex items-center gap-1.5 font-mono">
                            PIN: {showPin ? u.pin : '••••••'}
                            <button
                              type="button"
                              onClick={() =>
                                setVisiblePins((p) => ({ ...p, [u.id]: !p[u.id] }))
                              }
                              aria-label="Tampilkan atau sembunyikan PIN"
                              className="text-slate-400 hover:text-[#14532D]"
                            >
                              {showPin ? (
                                <EyeOff className="h-3.5 w-3.5" />
                              ) : (
                                <Eye className="h-3.5 w-3.5" />
                              )}
                            </button>
                          </span>
                          <span className="inline-flex items-center gap-1 font-mono">
                            <MessageCircle className="h-3.5 w-3.5 text-[#14532D]" />
                            {u.nomorWa || u.whatsapp ? (
                              <span className="text-[#14532D] font-semibold">
                                +{normalizeWhatsappNumber(u.nomorWa || u.whatsapp)}
                              </span>
                            ) : (
                              <span className="text-slate-400 font-sans">WA belum diisi</span>
                            )}
                          </span>
                          {u.role === 'guru' && u.rombels.length > 0 && (
                            <span>Rombel: {u.rombels.join(', ')}</span>
                          )}
                        </div>
                      </div>

                      <div className="flex items-center gap-2 shrink-0">
                        <button
                          type="button"
                          onClick={() => {
                            const existingWa = u.nomorWa || u.whatsapp || '';
                            setEditingUserId(u.id);
                            setUserForm({
                              nama: u.nama,
                              nip: u.nip || '',
                              role: u.role,
                              pin: u.pin,
                              nomorWa: existingWa,
                              whatsapp: existingWa,
                              email: u.email || '',
                              rombels: u.rombels || [],
                            });
                          }}
                          className="inline-flex items-center gap-1 rounded-lg border border-[#D5E3EC] px-3 py-1.5 text-xs font-semibold text-[#14532D] hover:bg-[#F0F6FA]"
                        >
                          <Edit3 className="h-3.5 w-3.5" />
                          Edit
                        </button>
                        <button
                          type="button"
                          onClick={() => handleDeleteUser(u)}
                          className="inline-flex items-center gap-1 rounded-lg border border-rose-200 px-3 py-1.5 text-xs font-semibold text-rose-700 hover:bg-rose-50"
                        >
                          <Trash2 className="h-3.5 w-3.5" />
                          Hapus
                        </button>
                      </div>
                    </div>
                  );
                })
              )}
            </div>
          </div>
        </div>
      )}

      {/* =================================================================== */}
      {/* TAB 7: KONEKSI DATABASE GOOGLE SHEETS MANDIRI (BYOD)                */}
      {/* =================================================================== */}
      {activeTab === 'database' && (
        <div className="mt-6 grid grid-cols-1 lg:grid-cols-12 gap-6 items-start">
          {/* Kolom Kiri: Status & Tautan Siap Pakai */}
          <div className="lg:col-span-5 space-y-6">
            <div className="rounded-2xl border border-[#D5E3EC] bg-white p-6 space-y-4">
              <div className="flex items-start justify-between gap-3">
                <div>
                  <h2 className="text-lg font-bold text-[#14532D]">Status Koneksi Database</h2>
                  <p className="text-xs text-slate-600 mt-0.5 leading-relaxed">
                    Penyimpanan mandiri pada sheet <code>Config</code>, <code>GuruWali</code>,{' '}
                    <code>Siswa</code>, <code>LogPertemuan</code>, dan{' '}
                    <code>LaporanSemester</code>.
                  </p>
                </div>
                <span
                  className={`inline-flex items-center gap-1.5 rounded-lg px-2.5 py-1 text-[11px] font-bold shrink-0 ${
                    connectedGasUrl
                      ? 'bg-[#DCFCE7] text-[#14532D] border border-[#BBF7D0]'
                      : 'bg-amber-50 text-amber-900 border border-amber-200'
                  }`}
                >
                  {connectedGasUrl ? (
                    <CheckCircle2 className="h-3.5 w-3.5" />
                  ) : (
                    <AlertCircle className="h-3.5 w-3.5" />
                  )}
                  <span>{connectedGasUrl ? 'Terhubung' : 'Mode Lokal'}</span>
                </span>
              </div>

              <dl className="space-y-2.5 text-xs border-t border-b border-[#E6F0F6] py-4">
                <div className="flex justify-between gap-3">
                  <dt className="text-slate-500">Mode Penyimpanan</dt>
                  <dd className="font-semibold text-[#14532D]">
                    {connectedGasUrl ? 'Google Sheets BYOD' : 'Demo Lokal (Browser)'}
                  </dd>
                </div>
                <div className="flex flex-col gap-1">
                  <dt className="text-slate-500">URL Web App Aktif</dt>
                  <dd className="font-mono text-[11px] text-slate-800 break-all bg-[#F0F6FA] rounded-lg px-2.5 py-2 border border-[#D5E3EC]">
                    {connectedGasUrl || '- Belum dihubungkan'}
                  </dd>
                </div>
              </dl>

              <div className="flex flex-wrap items-center gap-2.5">
                {connectedGasUrl && (
                  <>
                    <button
                      type="button"
                      disabled={refreshingConn}
                      onClick={handleRefreshGasData}
                      className="inline-flex flex-1 min-h-[42px] items-center justify-center gap-2 rounded-xl bg-[#14532D] px-4 text-xs font-semibold text-white hover:bg-[#166534] disabled:opacity-60 transition-colors whitespace-nowrap cursor-pointer"
                    >
                      <RefreshCw
                        className={`h-3.5 w-3.5 ${refreshingConn ? 'animate-spin' : ''}`}
                      />
                      <span>{refreshingConn ? 'Menyinkronkan...' : 'Sinkronkan Ulang'}</span>
                    </button>
                    <button
                      type="button"
                      onClick={handleDisconnectGas}
                      className="inline-flex min-h-[42px] items-center justify-center gap-1.5 rounded-xl border border-rose-200 bg-white px-3.5 text-xs font-semibold text-rose-700 hover:bg-rose-50 transition-colors whitespace-nowrap cursor-pointer"
                    >
                      <Unplug className="h-3.5 w-3.5" />
                      <span>Putuskan / Ganti Database</span>
                    </button>
                  </>
                )}
              </div>
            </div>

            {/* Kartu Salin Tautan Aplikasi Siap Pakai */}
            <div className="rounded-2xl border border-[#BBF7D0] bg-[#DCFCE7]/35 p-6 space-y-3.5">
              <div className="flex items-start gap-3">
                <div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl bg-[#14532D] text-white">
                  <Share2 className="h-4 w-4" />
                </div>
                <div>
                  <h3 className="text-sm font-bold text-[#14532D]">
                    Bagikan ke Murid &amp; Guru Wali
                  </h3>
                  <p className="text-xs text-slate-600 mt-0.5 leading-relaxed">
                    Murid dan Guru Wali cukup klik link berikut (misalnya lewat grup WhatsApp) untuk
                    langsung terhubung ke Google Sheet sekolah tanpa pengaturan manual.
                  </p>
                </div>
              </div>

              {isValidGasUrl(gasUrlInput.trim() || connectedGasUrl) && (
                <div className="rounded-xl border border-[#BBF7D0] bg-white p-3 text-[11px] font-mono text-slate-700 break-all max-h-24 overflow-y-auto">
                  {buildShareableAppUrl(gasUrlInput.trim() || connectedGasUrl)}
                </div>
              )}

              <button
                type="button"
                disabled={!isValidGasUrl(gasUrlInput.trim() || connectedGasUrl)}
                onClick={handleCopyShareLink}
                className="inline-flex min-h-[42px] w-full items-center justify-center gap-2 rounded-xl bg-[#C85A32] px-4 text-xs sm:text-sm font-semibold text-white hover:bg-[#A94825] disabled:opacity-50 transition-colors whitespace-nowrap cursor-pointer"
              >
                {copiedShareLink ? (
                  <Check className="h-4 w-4" />
                ) : (
                  <Copy className="h-4 w-4" />
                )}
                <span>
                  {copiedShareLink
                    ? 'Tautan Siap Pakai Disalin!'
                    : 'Salin Tautan Aplikasi Siap Pakai (Untuk Murid & Guru)'}
                </span>
              </button>
            </div>
          </div>

          {/* Kolom Kanan: Input URL Web App & Template Script Code.gs */}
          <div className="lg:col-span-7 space-y-6">
            <div className="rounded-2xl border border-[#D5E3EC] bg-white p-6">
              <h2 className="text-lg font-bold text-[#14532D]">
                Hubungkan / Ganti URL Web App Google Apps Script
              </h2>
              <p className="text-xs text-slate-600 mt-1 leading-relaxed">
                Tempelkan URL Web App hasil deploy Google Apps Script (<code>/exec</code>) dari
                Google Spreadsheet sekolah Anda. Aplikasi otomatis memanggil{' '}
                <code>?action=ping</code> lalu memuat seluruh data sekolah.
              </p>

              <form onSubmit={handleConnectGasUrl} className="mt-5 space-y-4">
                <div>
                  <label className="block text-xs font-semibold text-slate-700 mb-1.5">
                    URL Web App Google Apps Script
                  </label>
                  <div className="relative">
                    <Link2 className="pointer-events-none absolute left-3.5 top-1/2 -translate-y-1/2 h-4 w-4 text-slate-400" />
                    <input
                      type="url"
                      value={gasUrlInput}
                      onChange={(e) => setGasUrlInput(e.target.value)}
                      placeholder="https://script.google.com/macros/s/.../exec"
                      className={`${INPUT_CLASS} pl-10 text-xs font-mono`}
                    />
                  </div>
                </div>

                <div className="flex flex-wrap items-center gap-3">
                  <button
                    type="submit"
                    disabled={testingConn}
                    className="inline-flex min-h-[42px] items-center gap-2 rounded-xl bg-[#14532D] px-5 text-xs sm:text-sm font-semibold text-white hover:bg-[#166534] disabled:opacity-60 transition-colors whitespace-nowrap cursor-pointer"
                  >
                    <Save className="h-4 w-4" />
                    <span>{testingConn ? 'Menguji & Memuat Data...' : 'Uji & Simpan Koneksi'}</span>
                  </button>
                </div>
              </form>

              {connResult && (
                <div
                  className={`mt-4 rounded-xl border p-3.5 text-xs ${
                    connResult.connected
                      ? 'border-[#BBF7D0] bg-[#DCFCE7]/60 text-[#14532D]'
                      : 'border-[#F6C8B6] bg-[#FDECE6] text-[#9A3412]'
                  }`}
                >
                  <p className="font-semibold">{connResult.message}</p>
                  {connResult.latencyMs > 0 && (
                    <p className="mt-1 font-mono tabular-nums opacity-80">
                      Waktu respons: {connResult.latencyMs} ms
                    </p>
                  )}
                </div>
              )}
            </div>

            {/* Template Script Code.gs */}
            <div className="rounded-2xl border border-[#D5E3EC] bg-white p-6 space-y-3.5">
              <div className="flex flex-wrap items-center justify-between gap-2">
                <div>
                  <h3 className="text-base font-bold text-[#14532D]">
                    Kode Konektor Google Apps Script (Code.gs)
                  </h3>
                  <p className="text-xs text-slate-600 mt-0.5">
                    Salin ke <strong>Extensions &rarr; Apps Script</strong> lalu{' '}
                    <strong>Deploy &rarr; Web app</strong> (Who has access: <strong>Anyone</strong>).
                  </p>
                </div>
                <button
                  type="button"
                  onClick={handleCopyGasScript}
                  className="inline-flex items-center gap-1.5 rounded-xl bg-[#C85A32] px-3.5 py-2 text-xs font-semibold text-white hover:bg-[#A94825] transition-colors whitespace-nowrap shrink-0 cursor-pointer"
                >
                  {copiedGasScript ? <Check className="h-3.5 w-3.5" /> : <Copy className="h-3.5 w-3.5" />}
                  <span>{copiedGasScript ? 'Kode Disalin' : 'Salin Kode Code.gs'}</span>
                </button>
              </div>

              <button
                type="button"
                onClick={() => setShowGasScript((prev) => !prev)}
                className="inline-flex items-center gap-1.5 rounded-lg border border-[#D5E3EC] bg-[#F0F6FA] px-3 py-1.5 text-xs font-semibold text-[#14532D] hover:bg-[#DCFCE7]/50 transition-colors cursor-pointer"
              >
                <ChevronDown
                  className={`h-3.5 w-3.5 transition-transform ${showGasScript ? 'rotate-180' : ''}`}
                />
                <span>{showGasScript ? 'Sembunyikan Kode' : 'Tampilkan Kode Lengkap Code.gs'}</span>
              </button>

              {showGasScript && (
                <pre className="max-h-72 overflow-auto rounded-xl border border-[#D5E3EC] bg-[#0F2417] p-4 text-[11px] font-mono text-emerald-100 leading-relaxed">
                  {GAS_TEMPLATE_CODE}
                </pre>
              )}
            </div>
          </div>
        </div>
      )}

      {/* =================================================================== */}
      {/* TAB 8: MONITORING & SUPERVISI KEPALA SEKOLAH (READ-ONLY + SAHKAN)   */}
      {/* =================================================================== */}
      {activeTab === 'supervisi' && (
        <MonitoringKepalaSekolahPanel
          settings={settings}
          academicYears={academicYears}
          activeAcademicYear={activeAcademicYear}
          rombels={rombels}
          supervisorLabel={settings.headmasterName?.trim() || activeAdmin.nama || 'Kepala Sekolah'}
        />
      )}

      {/* =================================================================== */}
      {/* SUPER ADMIN MODAL: EDIT DATA SISWA & TINDAK LANJUT                  */}
      {/* =================================================================== */}
      {editingStudent && editStudentForm && (
        <div
          className="fixed inset-0 z-50 flex items-center justify-center bg-[#0F2417]/50 backdrop-blur-[2px] p-4 overflow-y-auto"
          role="dialog"
          aria-modal="true"
        >
          <div className="my-auto w-full max-w-2xl rounded-3xl border border-[#D5E3EC] bg-white shadow-2xl overflow-hidden">
            <div className="flex items-center justify-between px-6 py-4 border-b border-[#E6F0F6] bg-[#F0F6FA]/75">
              <div>
                <h3 className="text-lg font-bold text-[#14532D]">Edit Data Siswa (Super Admin)</h3>
                <p className="text-xs text-slate-600 mt-0.5">
                  {editingStudent.namaLengkap} · NIS {editingStudent.nis}
                </p>
              </div>
              <button
                type="button"
                onClick={() => {
                  setEditingStudent(null);
                  setEditStudentForm(null);
                }}
                aria-label="Tutup modal edit siswa"
                className="rounded-lg p-1.5 text-slate-400 hover:bg-white hover:text-[#14532D]"
              >
                <X className="h-5 w-5" />
              </button>
            </div>

            <form
              onSubmit={handleSaveAdminStudentEdit}
              className="p-6 space-y-4 max-h-[80vh] overflow-y-auto"
            >
              {/* Ringkasan Cita-Cita & Hambatan Cita-Cita Murid */}
              <div className="space-y-2.5 rounded-2xl border border-[#D5E3EC] bg-[#F0F6FA] p-4 text-xs">
                <div>
                  <p className="font-semibold text-[#14532D] mb-0.5">
                    Cita-Cita yang Ingin Diraih:
                  </p>
                  <p className="text-slate-700 leading-relaxed whitespace-pre-wrap">
                    {editingStudent.citaCita?.trim() || '-'}
                  </p>
                </div>
                <div className="pt-2 border-t border-[#D5E3EC]/80">
                  <p className="font-semibold text-[#14532D] mb-1">
                    Hambatan Mencapai Cita-Cita ({getShortBmwLabel(editingStudent.rencanaBmw)}):
                  </p>
                  {(() => {
                    const activeHambatan = getActiveHambatanList(editingStudent.hambatanCitaCita);
                    if (activeHambatan.length === 0) {
                      return (
                        <p className="text-slate-600">Tidak ada hambatan yang dilaporkan siswa.</p>
                      );
                    }
                    return (
                      <ul className="space-y-1 text-slate-700">
                        {activeHambatan.map((h) => (
                          <li key={h.key} className="flex items-start gap-1.5">
                            <span className="inline-flex shrink-0 rounded bg-[#FDECE6] border border-[#F6C8B6] px-1.5 py-0.5 text-[10px] font-bold text-[#9A3412]">
                              {h.shortLabel}
                            </span>
                            <span className="leading-snug">
                              {h.keterangan || 'Ada hambatan (tanpa keterangan tambahan)'}
                            </span>
                          </li>
                        ))}
                      </ul>
                    );
                  })()}
                </div>
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3.5">
                <div>
                  <label className="block text-xs font-semibold text-slate-700 mb-1">
                    Nama Lengkap
                  </label>
                  <input
                    type="text"
                    required
                    value={editStudentForm.namaLengkap}
                    onChange={(e) =>
                      setEditStudentForm((p) => (p ? { ...p, namaLengkap: e.target.value } : p))
                    }
                    className={INPUT_CLASS}
                  />
                </div>
                <div>
                  <label className="block text-xs font-semibold text-slate-700 mb-1">
                    NIS / NISN
                  </label>
                  <input
                    type="text"
                    required
                    value={editStudentForm.nis}
                    onChange={(e) =>
                      setEditStudentForm((p) => (p ? { ...p, nis: e.target.value } : p))
                    }
                    className={`${INPUT_CLASS} font-mono tabular-nums`}
                  />
                </div>
                <div>
                  <label className="block text-xs font-semibold text-slate-700 mb-1">
                    Kelas / Rombel
                  </label>
                  <input
                    type="text"
                    required
                    value={editStudentForm.kelas}
                    onChange={(e) =>
                      setEditStudentForm((p) => (p ? { ...p, kelas: e.target.value } : p))
                    }
                    className={INPUT_CLASS}
                  />
                </div>
                <div>
                  <label className="block text-xs font-semibold text-slate-700 mb-1">
                    Konsentrasi Keahlian
                  </label>
                  <input
                    type="text"
                    required
                    value={editStudentForm.konsentrasiKeahlian}
                    onChange={(e) =>
                      setEditStudentForm((p) =>
                        p ? { ...p, konsentrasiKeahlian: e.target.value } : p
                      )
                    }
                    className={INPUT_CLASS}
                  />
                </div>
                <div>
                  <label className="block text-xs font-semibold text-slate-700 mb-1">
                    Tahun Ajaran
                  </label>
                  <select
                    value={editStudentForm.tahunAjaranId}
                    onChange={(e) => {
                      const yr = academicYears.find((y) => y.id === e.target.value);
                      setEditStudentForm((p) =>
                        p
                          ? {
                              ...p,
                              tahunAjaranId: e.target.value,
                              tahunAjaranLabel: yr?.label || p.tahunAjaranLabel,
                            }
                          : p
                      );
                    }}
                    className={INPUT_CLASS}
                  >
                    {academicYears.map((yr) => (
                      <option key={yr.id} value={yr.id}>
                        {yr.label}
                      </option>
                    ))}
                  </select>
                </div>
                <div>
                  <label className="block text-xs font-semibold text-slate-700 mb-1">
                    Status Analisis
                  </label>
                  <select
                    value={editStudentForm.statusAnalisis}
                    onChange={(e) =>
                      setEditStudentForm((p) =>
                        p ? { ...p, statusAnalisis: e.target.value as StatusAnalisis } : p
                      )
                    }
                    className={INPUT_CLASS}
                  >
                    <option value="Belum Dianalisis">Belum Dianalisis</option>
                    <option value="Sudah Dianalisis">Sudah Dianalisis</option>
                  </select>
                </div>
                <div className="sm:col-span-2">
                  <label className="block text-xs font-semibold text-slate-700 mb-1">
                    Guru Wali Pembimbing
                  </label>
                  <select
                    value={editStudentForm.guruWaliId}
                    onChange={(e) => {
                      const g = guruWaliUsers.find((u) => u.id === e.target.value);
                      setEditStudentForm((p) =>
                        p
                          ? {
                              ...p,
                              guruWaliId: g ? g.id : '',
                              guruWaliName: g ? g.nama : '',
                              guruWaliNip: g ? g.nip : '',
                            }
                          : p
                      );
                    }}
                    className={INPUT_CLASS}
                  >
                    <option value="">-- Pilih Guru Wali Pembimbing --</option>
                    {guruWaliUsers.map((g) => (
                      <option key={g.id} value={g.id}>
                        {g.nama}
                        {g.nip ? ` (NIP. ${g.nip})` : ''}
                      </option>
                    ))}
                  </select>
                </div>
              </div>

              <div>
                <label className="block text-xs font-semibold text-slate-700 mb-1">
                  Kategori Pendampingan
                </label>
                <select
                  value={editStudentForm.kategoriPendampingan}
                  onChange={(e) =>
                    setEditStudentForm((p) =>
                      p ? { ...p, kategoriPendampingan: e.target.value as KategoriPendampingan } : p
                    )
                  }
                  className={INPUT_CLASS}
                >
                  {KATEGORI_PENDAMPINGAN_OPTIONS.map((k) => (
                    <option key={k} value={k}>
                      {k}
                    </option>
                  ))}
                </select>
              </div>

              <div>
                <label className="block text-xs font-semibold text-slate-700 mb-1.5">
                  Penilaian Aspek Karakter &amp; Sikap
                </label>
                <div className="space-y-2 rounded-xl border border-[#D5E3EC] p-3">
                  {(
                    [
                      ['disiplin', 'Disiplin & Kehadiran'],
                      ['tanggungJawab', 'Tanggung Jawab Tugas'],
                      ['kerjaSama', 'Kerja Sama & Komunikasi'],
                      ['sikapSantun', 'Sikap Santun & Kepedulian'],
                    ] as [keyof AspekKarakter, string][]
                  ).map(([field, label]) => (
                    <div
                      key={field}
                      className="flex flex-col sm:flex-row sm:items-center justify-between gap-2"
                    >
                      <span className="text-xs font-medium text-slate-700">{label}</span>
                      <div className="inline-flex rounded-lg bg-[#F0F6FA] border border-[#D5E3EC] p-0.5 self-start sm:self-auto">
                        {(['Baik', 'Cukup', 'Bimbingan'] as LevelKarakter[]).map((lvl) => (
                          <button
                            key={lvl}
                            type="button"
                            onClick={() =>
                              setEditStudentForm((p) =>
                                p
                                  ? {
                                      ...p,
                                      aspekKarakter: { ...p.aspekKarakter, [field]: lvl },
                                    }
                                  : p
                              )
                            }
                            className={`rounded-md px-3 py-1 text-xs font-semibold transition-colors ${
                              editStudentForm.aspekKarakter[field] === lvl
                                ? 'bg-white text-[#14532D] shadow-xs'
                                : 'text-slate-600'
                            }`}
                          >
                            {lvl}
                          </button>
                        ))}
                      </div>
                    </div>
                  ))}
                </div>
              </div>

              <div>
                <label className="block text-xs font-semibold text-slate-700 mb-1">
                  Catatan Rencana Tindak Lanjut
                </label>
                <textarea
                  rows={3}
                  value={editStudentForm.catatanTindakLanjut}
                  onChange={(e) =>
                    setEditStudentForm((p) =>
                      p ? { ...p, catatanTindakLanjut: e.target.value } : p
                    )
                  }
                  className="w-full rounded-xl border border-[#D5E3EC] bg-[#F0F6FA]/60 px-3.5 py-2 text-sm text-slate-900 focus:border-[#14532D] focus:bg-white focus:outline-none"
                />
              </div>

              <div className="flex items-center justify-end gap-3 pt-2 border-t border-[#E6F0F6]">
                <button
                  type="button"
                  onClick={() => {
                    setEditingStudent(null);
                    setEditStudentForm(null);
                  }}
                  className="rounded-xl border border-[#D5E3EC] px-4 py-2 text-sm font-semibold text-slate-700 hover:bg-[#F0F6FA]"
                >
                  Batal
                </button>
                <button
                  type="submit"
                  disabled={savingStudentEdit}
                  className="inline-flex items-center gap-2 rounded-xl bg-[#C85A32] px-5 py-2 text-sm font-semibold text-white hover:bg-[#A94825] disabled:opacity-60 transition-colors"
                >
                  <Save className="h-4 w-4" />
                  {savingStudentEdit ? 'Menyimpan...' : 'Simpan Perubahan'}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* =================================================================== */}
      {/* MODAL EDIT MASTER ROMBEL SEKOLAH & PLOTTING GURU WALI               */}
      {/* =================================================================== */}
      {editingMasterRombel && editRombelForm && (
        <div
          className="fixed inset-0 z-50 flex items-center justify-center bg-slate-900/50 backdrop-blur-xs p-4 overflow-y-auto"
          role="dialog"
          aria-modal="true"
        >
          <div className="w-full max-w-lg rounded-3xl border border-[#D5E3EC] bg-white p-6 sm:p-7 shadow-xl my-8">
            <div className="flex items-start justify-between gap-4 pb-4 border-b border-[#E6F0F6]">
              <div>
                <p className="text-xs font-semibold uppercase tracking-wider text-[#C85A32]">
                  Edit Master Rombel Sekolah &amp; Plotting Guru Wali
                </p>
                <h2 className="mt-1 font-display text-xl font-bold text-[#14532D]">
                  {editingMasterRombel.namaKelas}
                </h2>
                <p className="text-xs text-slate-500 mt-0.5 font-mono">
                  ID Dokumen: {editingMasterRombel.id}
                </p>
              </div>
              <button
                type="button"
                onClick={() => {
                  setEditingMasterRombel(null);
                  setEditRombelForm(null);
                }}
                className="rounded-xl p-1.5 text-slate-400 hover:bg-[#F0F6FA] hover:text-slate-700"
              >
                <X className="h-5 w-5" />
              </button>
            </div>

            <form onSubmit={handleSaveMasterRombelEdit} className="mt-5 space-y-4">
              <div>
                <label className="block text-xs font-bold uppercase tracking-wider text-[#14532D] mb-1.5">
                  1. Nama Kelas / Rombel <span className="text-rose-600">*</span>
                </label>
                <input
                  type="text"
                  required
                  value={editRombelForm.namaKelas}
                  onChange={(e) =>
                    setEditRombelForm((prev) =>
                      prev ? { ...prev, namaKelas: e.target.value.toUpperCase() } : prev
                    )
                  }
                  placeholder="Contoh: X KC 1 atau XI Kuliner 2"
                  className={INPUT_CLASS}
                />
                <p className="mt-1 text-[11px] text-slate-500">
                  Mengubah nama kelas otomatis memperbarui <code className="font-mono">normalizedKey</code>,
                  data kelas siswa terkait, serta daftar binaan Guru Wali.
                </p>
              </div>

              <div>
                <label className="block text-xs font-bold uppercase tracking-wider text-[#14532D] mb-1.5">
                  2. Konsentrasi Keahlian <span className="text-rose-600">*</span>
                </label>
                <select
                  required
                  value={editRombelForm.konsentrasiId}
                  onChange={(e) =>
                    setEditRombelForm((prev) =>
                      prev ? { ...prev, konsentrasiId: e.target.value } : prev
                    )
                  }
                  className={INPUT_CLASS}
                >
                  {konsentrasiList.map((kk) => (
                    <option key={kk.id} value={kk.id}>
                      {kk.kode ? `[${kk.kode}] ` : ''}
                      {kk.nama}
                    </option>
                  ))}
                </select>
              </div>

              <div>
                <label className="block text-xs font-bold uppercase tracking-wider text-[#14532D] mb-1.5">
                  3. Tahun Ajaran <span className="text-rose-600">*</span>
                </label>
                <select
                  required
                  value={editRombelForm.tahunAjaranId}
                  onChange={(e) =>
                    setEditRombelForm((prev) =>
                      prev ? { ...prev, tahunAjaranId: e.target.value } : prev
                    )
                  }
                  className={INPUT_CLASS}
                >
                  {academicYears.map((yr) => (
                    <option key={yr.id} value={yr.id}>
                      {yr.label}
                      {yr.isActive ? ' (Aktif)' : ''}
                    </option>
                  ))}
                </select>
              </div>

              <div>
                <label className="block text-xs font-bold uppercase tracking-wider text-[#14532D] mb-1.5">
                  4. Guru Wali Pembimbing (Plotting SK)
                </label>
                <select
                  value={editRombelForm.guruWaliId}
                  onChange={(e) =>
                    setEditRombelForm((prev) =>
                      prev ? { ...prev, guruWaliId: e.target.value } : prev
                    )
                  }
                  className={INPUT_CLASS}
                >
                  <option value="">-- Belum Di-plotting --</option>
                  {guruWaliUsers.map((g) => (
                    <option key={g.id} value={g.id}>
                      {g.nama}
                      {g.nip ? ` (NIP. ${g.nip})` : ''}
                    </option>
                  ))}
                </select>
                <p className="mt-1 text-[11px] text-slate-500">
                  Mengganti Guru Wali akan otomatis memindahkan rombel dari daftar binaan Guru Wali
                  lama ke Guru Wali baru serta memperbarui Guru Wali pembimbing pada seluruh siswa di
                  kelas ini.
                </p>
              </div>

              <div className="rounded-2xl border border-[#BBF7D0] bg-[#DCFCE7]/50 p-3.5 text-xs text-[#14532D]">
                <p className="font-bold">Sinkronisasi Otomatis:</p>
                <p className="mt-0.5 leading-relaxed">
                  Terdapat{' '}
                  <strong>
                    {
                      allStudents.filter(
                        (s) =>
                          s.rombelId === editingMasterRombel.id ||
                          (s.kelas.trim().toLowerCase() ===
                            editingMasterRombel.namaKelas.trim().toLowerCase() &&
                            (s.tahunAjaranId || activeAcademicYear.id) ===
                              editingMasterRombel.tahunAjaranId)
                      ).length
                    }{' '}
                    siswa
                  </strong>{' '}
                  pada rombel ini yang akan ikut disinkronkan secara otomatis di koleksi{' '}
                  <code className="font-mono">students</code> dan{' '}
                  <code className="font-mono">student_receipts</code>.
                </p>
              </div>

              <div className="flex items-center justify-end gap-3 pt-3 border-t border-[#E6F0F6]">
                <button
                  type="button"
                  onClick={() => {
                    setEditingMasterRombel(null);
                    setEditRombelForm(null);
                  }}
                  className="rounded-xl border border-[#D5E3EC] px-4 py-2 text-sm font-semibold text-slate-700 hover:bg-[#F0F6FA] cursor-pointer"
                >
                  Batal
                </button>
                <button
                  type="submit"
                  disabled={savingRombelEdit}
                  className="inline-flex items-center gap-2 rounded-xl bg-[#14532D] px-5 py-2 text-sm font-semibold text-white hover:bg-[#0F3F22] disabled:opacity-60 transition-colors cursor-pointer"
                >
                  <Save className="h-4 w-4" />
                  {savingRombelEdit ? 'Menyimpan & Menyinkronkan...' : 'Simpan Perubahan Rombel'}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* Hidden A4 Report node for instant Admin PDF Download */}
      {pdfExportStudent && (
        <div
          aria-hidden="true"
          style={{
            position: 'fixed',
            left: '-9999px',
            top: 0,
            pointerEvents: 'none',
            zIndex: -1,
          }}
        >
          <ReportDocument
            ref={adminPdfRef}
            student={pdfExportStudent}
            settings={settings}
            layout={settings.reportLayout}
          />
        </div>
      )}
    </div>
  );
}
