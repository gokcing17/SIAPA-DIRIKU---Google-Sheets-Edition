import React, { useEffect, useMemo, useRef, useState } from 'react';
import {
  BarChart,
  Bar,
  XAxis,
  YAxis,
  Tooltip,
  ResponsiveContainer,
  PieChart,
  Pie,
  Cell,
  CartesianGrid,
} from 'recharts';
import {
  AlertCircle,
  Archive,
  BarChart3,
  BookMarked,
  BookOpen,
  Calendar,
  CheckCircle2,
  ClipboardCheck,
  Download,
  FileSpreadsheet,
  FileText,
  KeyRound,
  LogOut,
  MessageCircle,
  Phone,
  Plus,
  Printer,
  Save,
  Search,
  Trash2,
  User,
  Users,
  X,
} from 'lucide-react';
import {
  addRombelsToGuruBinaan,
  deleteStudentProfile,
  fetchAccessibleUsers,
  releaseRombelFromGuruBinaan,
  seedInitialDataIfEmpty,
  subscribeMentoringLogs,
  subscribeSemesterReports,
  subscribeStudents,
  updateGuruWhatsapp,
  updateRombelWhatsapp,
  updateStudentFollowUp,
} from '../services/googleSheetsService';
import {
  DEFAULT_ASPEK_KARAKTER,
  KARAKTER_SOSIAL_EMOSIONAL_LIST,
  KATEGORI_PENDAMPINGAN_OPTIONS,
  REPORT_LAYOUT_OPTIONS,
  formatIndonesianDate,
  getActiveHambatanList,
  getReportLayoutMeta,
  getShortBmwLabel,
  getShortSkalaRefleksi,
  getSosialEmosionalAttentionList,
  normalizeWhatsappNumber,
  type AcademicYear,
  type AppUser,
  type AspekKarakter,
  type KategoriPendampingan,
  type KonsentrasiKeahlian,
  type LevelKarakter,
  type MentoringLog,
  type ReportLayoutType,
  type RombelItem,
  type SchoolSettings,
  type SemesterReport,
  type StudentProfile,
} from '../types';
import {
  exportElementToA4Pdf,
  exportStudentsToExcel,
  printElementIsolated,
} from '../utils/exportPdfPrint';
import { GuruWaliLaporanPanel } from './GuruWaliLaporanPanel';
import { ReportDocument } from './ReportDocument';
import { useToast } from './ToastProvider';

interface GuruDashboardProps {
  settings: SchoolSettings;
  academicYears: AcademicYear[];
  activeAcademicYear: AcademicYear;
  konsentrasiList: KonsentrasiKeahlian[];
  rombels: RombelItem[];
  activeStaff: AppUser | null;
  onStaffLogin: (user: AppUser) => void;
  onStaffUpdate: (user: AppUser) => void;
  onStaffLogout: () => void;
}

type GuruTab = 'ringkasan' | 'kelas' | 'rekap' | 'laporan' | 'laporanGuruWali';

const CHART_COLORS = ['#14532D', '#2D7A50', '#C85A32', '#4D8B9D', '#A94825'];

const REKOMENDASI_TEMPLATES = [
  'Siswa siap mengikuti pendampingan akademik, penguatan karakter, dan pemetaan karier bersama Guru Wali.',
  'Perlu pendampingan tambahan pada mata pelajaran sulit serta pemantauan jadwal belajar mandiri di rumah.',
  'Direkomendasikan koordinasi berkala bersama Orang Tua/Wali dan Guru BK untuk dukungan motivasi serta kesiapan belajar.',
];

export function GuruDashboard({
  settings,
  academicYears,
  activeAcademicYear,
  konsentrasiList,
  rombels,
  activeStaff,
  onStaffLogin,
  onStaffUpdate,
  onStaffLogout,
}: GuruDashboardProps) {
  const { showToast, confirm } = useToast();

  // Login state
  const [pinInput, setPinInput] = useState('');
  const [isLoggingIn, setIsLoggingIn] = useState(false);
  const [loginErrorMessage, setLoginErrorMessage] = useState<string | null>(null);

  // Dashboard state
  const [activeTab, setActiveTab] = useState<GuruTab>('ringkasan');
  const [students, setStudents] = useState<StudentProfile[]>([]);
  const [mentoringLogs, setMentoringLogs] = useState<MentoringLog[]>([]);
  const [semesterReports, setSemesterReports] = useState<SemesterReport[]>([]);
  const [loadingStudents, setLoadingStudents] = useState(false);

  // Academic Year Filter (default = Active Academic Year; supports viewing archived years)
  const [selectedYearId, setSelectedYearId] = useState<string>(activeAcademicYear.id);
  const hasManuallyChangedYear = useRef(false);

  useEffect(() => {
    if (!hasManuallyChangedYear.current && activeAcademicYear.id) {
      setSelectedYearId(activeAcademicYear.id);
    }
  }, [activeAcademicYear.id]);

  // Filters (Ringkasan & Rekap)
  const [searchQuery, setSearchQuery] = useState('');
  const [kelasFilter, setKelasFilter] = useState('ALL');
  const [statusFilter, setStatusFilter] = useState('ALL');

  // Master Rombel Binaan Selection state (Tab 2)
  const [selectedKonsentrasiId, setSelectedKonsentrasiId] = useState<string>('ALL');
  const [selectedMasterRombelIds, setSelectedMasterRombelIds] = useState<string[]>([]);
  const [savingRombel, setSavingRombel] = useState(false);
  const [releasingRombelId, setReleasingRombelId] = useState<string | null>(null);
  const [highlightedRombelId, setHighlightedRombelId] = useState<string | null>(null);

  // Guru Wali Active WhatsApp Profile state (Tab 2)
  const [guruWaInput, setGuruWaInput] = useState('');
  const [savingGuruWa, setSavingGuruWa] = useState(false);
  const [linkingRombelId, setLinkingRombelId] = useState<string | null>(null);

  useEffect(() => {
    setGuruWaInput(activeStaff?.nomorWa || activeStaff?.whatsapp || '');
  }, [activeStaff?.id, activeStaff?.nomorWa, activeStaff?.whatsapp]);

  // Follow-up Modal (Bagian D)
  const [editingStudent, setEditingStudent] = useState<StudentProfile | null>(null);
  const [modalKategori, setModalKategori] = useState<KategoriPendampingan>('Pendampingan Reguler');
  const [modalCatatan, setModalCatatan] = useState('');
  const [modalKarakter, setModalKarakter] = useState<AspekKarakter>(DEFAULT_ASPEK_KARAKTER);
  const [savingFollowUp, setSavingFollowUp] = useState(false);

  // Report & Print state (Default: Formal / 'resmi')
  const [reportKelas, setReportKelas] = useState('ALL');
  const [reportStudentId, setReportStudentId] = useState('');
  const [reportLayout, setReportLayout] = useState<ReportLayoutType>('resmi');
  const [signatureDate, setSignatureDate] = useState(() => new Date().toISOString().slice(0, 10));
  const [isExportingPdf, setIsExportingPdf] = useState(false);
  const [isPrinting, setIsPrinting] = useState(false);

  const exportReportRef = useRef<HTMLDivElement | null>(null);

  // Subscribe to students collection once Guru Wali is logged in
  useEffect(() => {
    if (!activeStaff) {
      setStudents([]);
      return;
    }
    setLoadingStudents(true);
    const unsub = subscribeStudents(
      (list) => {
        setStudents(list);
        setLoadingStudents(false);
      },
      (err) => {
        setLoadingStudents(false);
        showToast('error', 'Gagal memuat data siswa', err.message);
      }
    );
    return () => unsub();
  }, [activeStaff, showToast]);

  // Subscribe to mentoringLogs and semesterReports once Guru Wali is logged in
  useEffect(() => {
    if (!activeStaff) {
      setMentoringLogs([]);
      setSemesterReports([]);
      return;
    }
    const unsubLogs = subscribeMentoringLogs(
      (list) => setMentoringLogs(list),
      (err) => showToast('error', 'Gagal memuat log pertemuan', err.message)
    );
    const unsubReports = subscribeSemesterReports(
      (list) => setSemesterReports(list),
      (err) => showToast('error', 'Gagal memuat laporan semester', err.message)
    );
    return () => {
      unsubLogs();
      unsubReports();
    };
  }, [activeStaff, showToast]);

  // Build complete Academic Year filter list (from academicYears + any historical student records)
  const yearFilterOptions = useMemo(() => {
    const map = new Map<string, { id: string; label: string; isActive: boolean }>();
    academicYears.forEach((y) => {
      map.set(y.id, { id: y.id, label: y.label, isActive: y.isActive });
    });
    students.forEach((s) => {
      if (s.tahunAjaranId && !map.has(s.tahunAjaranId)) {
        map.set(s.tahunAjaranId, {
          id: s.tahunAjaranId,
          label: s.tahunAjaranLabel || s.tahunAjaranId,
          isActive: false,
        });
      }
    });
    return Array.from(map.values());
  }, [academicYears, students]);

  const selectedYearMeta = useMemo(() => {
    if (selectedYearId === 'ALL') {
      return { id: 'ALL', label: 'Semua Tahun Ajaran (Lintas Arsip)', isActive: false };
    }
    return (
      yearFilterOptions.find((y) => y.id === selectedYearId) || {
        id: activeAcademicYear.id,
        label: activeAcademicYear.label,
        isActive: true,
      }
    );
  }, [selectedYearId, yearFilterOptions, activeAcademicYear]);

  const isArchiveView = selectedYearId !== 'ALL' && selectedYearId !== activeAcademicYear.id;

  const handleSelectYear = (nextYearId: string) => {
    hasManuallyChangedYear.current = true;
    setSelectedYearId(nextYearId);
    setKelasFilter('ALL');
    setReportKelas('ALL');
  };

  // Filter students by selected Academic Year first
  const yearScopedStudents = useMemo(() => {
    if (selectedYearId === 'ALL') return students;
    return students.filter((s) => (s.tahunAjaranId || activeAcademicYear.id) === selectedYearId);
  }, [students, selectedYearId, activeAcademicYear.id]);

  // Filter otomatis berdasarkan guruWaliId === activeStaff.id dan Tahun Ajaran yang dipilih
  const scopedStudents = useMemo(() => {
    if (!activeStaff) return [];
    return yearScopedStudents.filter((s) => {
      if (s.guruWaliId && s.guruWaliId !== 'usr_admin_default') {
        return s.guruWaliId === activeStaff.id;
      }
      const matchedRombel = rombels.find(
        (r) =>
          r.id === s.rombelId ||
          (r.namaKelas.trim().toLowerCase() === s.kelas.trim().toLowerCase() &&
            r.tahunAjaranId === (s.tahunAjaranId || activeAcademicYear.id))
      );
      return matchedRombel?.guruWaliId === activeStaff.id;
    });
  }, [yearScopedStudents, activeStaff, rombels, activeAcademicYear.id]);

  const visibleStudents = scopedStudents;

  // Rombels scoped to selected academic year (for charts, dropdowns & Tab 2)
  const yearRombels = useMemo(() => {
    if (selectedYearId === 'ALL') return rombels;
    return rombels.filter((r) => r.tahunAjaranId === selectedYearId);
  }, [rombels, selectedYearId]);

  const activeYearRombels = useMemo(
    () => rombels.filter((r) => r.tahunAjaranId === activeAcademicYear.id),
    [rombels, activeAcademicYear.id]
  );

  const filteredStudents = useMemo(() => {
    return visibleStudents.filter((s) => {
      const q = searchQuery.trim().toLowerCase();
      const matchSearch =
        !q ||
        s.namaLengkap.toLowerCase().includes(q) ||
        s.nis.toLowerCase().includes(q) ||
        s.kelas.toLowerCase().includes(q) ||
        s.konsentrasiKeahlian.toLowerCase().includes(q) ||
        s.mapelDiminati.toLowerCase().includes(q);
      const matchKelas = kelasFilter === 'ALL' || s.kelas === kelasFilter;
      const matchStatus =
        statusFilter === 'ALL' ||
        s.statusAnalisis === statusFilter ||
        s.kategoriPendampingan === statusFilter;
      return matchSearch && matchKelas && matchStatus;
    });
  }, [visibleStudents, searchQuery, kelasFilter, statusFilter]);

  // Report dropdown lists
  const reportCandidates = useMemo(() => {
    return visibleStudents.filter((s) => reportKelas === 'ALL' || s.kelas === reportKelas);
  }, [visibleStudents, reportKelas]);

  useEffect(() => {
    if (reportCandidates.length === 0) {
      setReportStudentId('');
      return;
    }
    if (!reportCandidates.some((s) => s.id === reportStudentId)) {
      setReportStudentId(reportCandidates[0].id);
    }
  }, [reportCandidates, reportStudentId]);

  const selectedReportStudent = useMemo(
    () => reportCandidates.find((s) => s.id === reportStudentId) || null,
    [reportCandidates, reportStudentId]
  );

  // KPI & Chart Analytics
  const analytics = useMemo(() => {
    const total = visibleStudents.length;
    const analyzed = visibleStudents.filter((s) => s.statusAnalisis === 'Sudah Dianalisis').length;

    const gayaMap: Record<string, number> = { Visual: 0, Auditori: 0, Kinestetik: 0 };
    const bmwMap: Record<string, number> = {
      Bekerja: 0,
      'Melanjutkan Kuliah': 0,
      Wirausaha: 0,
    };
    const kelasMap: Record<string, number> = {};

    const staffRombelSet = new Set(
      (activeStaff?.rombels || []).map((k) => k.trim().toLowerCase()).filter(Boolean)
    );
    yearRombels
      .filter(
        (r) =>
          r.isActive &&
          (r.guruWaliId === activeStaff?.id ||
            staffRombelSet.has(r.namaKelas.trim().toLowerCase()))
      )
      .forEach((r) => {
        kelasMap[r.namaKelas] = 0;
      });

    visibleStudents.forEach((s) => {
      gayaMap[s.gayaBelajar] = (gayaMap[s.gayaBelajar] || 0) + 1;
      const shortBmw = getShortBmwLabel(s.rencanaBmw);
      bmwMap[shortBmw] = (bmwMap[shortBmw] || 0) + 1;
      kelasMap[s.kelas] = (kelasMap[s.kelas] || 0) + 1;
    });

    const gayaData = Object.entries(gayaMap).map(([name, value]) => ({ name, value }));
    const topGaya = [...gayaData].sort((a, b) => b.value - a.value)[0];

    const bmwData = Object.entries(bmwMap).map(([name, value]) => ({ name, value }));
    const topBmw = [...bmwData].sort((a, b) => b.value - a.value)[0];

    const kelasData = Object.entries(kelasMap).map(([kelas, jumlah]) => ({
      kelas,
      jumlah,
      persen: total > 0 ? Math.round((jumlah / total) * 100) : 0,
    }));

    return {
      total,
      analyzed,
      analyzedPct: total > 0 ? Math.round((analyzed / total) * 100) : 0,
      topGaya: total > 0 ? topGaya : { name: '-', value: 0 },
      topBmw: total > 0 ? topBmw : { name: '-', value: 0 },
      gayaData,
      bmwData,
      kelasData,
    };
  }, [visibleStudents, yearRombels]);

  // =========================================================================
  // LOGIN HANDLER (Verified Against Google Sheets `GuruWali`)
  // =========================================================================
  const handlePinLogin = async (e: React.FormEvent) => {
    e.preventDefault();
    const cleanPin = pinInput.trim();
    if (cleanPin.length < 4) {
      showToast('warning', 'PIN belum lengkap', 'Masukkan PIN akses Guru Wali Anda.');
      return;
    }

    setIsLoggingIn(true);
    setLoginErrorMessage(null);
    try {
      await seedInitialDataIfEmpty();
      const users = await fetchAccessibleUsers();
      const matched =
        users.find((u) => u.role === 'guru' && u.pin === cleanPin) ||
        users.find((u) => u.pin === cleanPin);

      if (!matched) {
        showToast(
          'error',
          'PIN tidak cocok',
          'Periksa kembali PIN Guru Wali Anda atau hubungi Admin Sekolah.'
        );
        return;
      }

      onStaffLogin(matched);
      setPinInput('');
      showToast(
        'success',
        `Selamat datang, ${matched.nama}`,
        'Data murid bimbingan Anda langsung dimuat otomatis.'
      );
    } catch (err) {
      const msg = err instanceof Error ? err.message : 'Gagal memverifikasi PIN ke Google Sheets.';
      setLoginErrorMessage(msg);
      showToast('error', 'Gagal Memuat Data Guru Wali', msg);
    } finally {
      setIsLoggingIn(false);
    }
  };

  // =========================================================================
  // PILIH & LEPAS ROMBEL BINAAN DARI MASTER ROMBEL SEKOLAH (TAB 2)
  // =========================================================================
  const myBinaanRombels = useMemo(() => {
    if (!activeStaff) return [];
    const staffRombelLower = new Set(
      (activeStaff.rombels || []).map((r) => r.trim().toLowerCase()).filter(Boolean)
    );
    return activeYearRombels.filter(
      (r) =>
        r.isActive &&
        (staffRombelLower.has(r.namaKelas.trim().toLowerCase()) ||
          r.guruWaliId === activeStaff.id)
    );
  }, [activeYearRombels, activeStaff]);

  const availableMasterRombels = useMemo(() => {
    const binaanIds = new Set(myBinaanRombels.map((r) => r.id));
    return activeYearRombels.filter((r) => {
      if (!r.isActive || binaanIds.has(r.id)) return false;
      if (selectedKonsentrasiId !== 'ALL' && r.konsentrasiId !== selectedKonsentrasiId) {
        return false;
      }
      return true;
    });
  }, [activeYearRombels, myBinaanRombels, selectedKonsentrasiId]);

  const handleToggleSelectMasterRombel = (rombelId: string) => {
    setSelectedMasterRombelIds((prev) =>
      prev.includes(rombelId) ? prev.filter((id) => id !== rombelId) : [...prev, rombelId]
    );
  };

  const handleAddMasterRombelsToBinaan = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!activeStaff) return;

    const chosenRombels = activeYearRombels.filter(
      (r) => r.isActive && selectedMasterRombelIds.includes(r.id)
    );
    if (chosenRombels.length === 0) {
      showToast(
        'warning',
        'Pilih minimal 1 kelas dari Master Rombel Sekolah',
        'Centang atau pilih kelas yang ingin ditambahkan ke daftar binaan Anda.'
      );
      return;
    }

    setSavingRombel(true);
    try {
      const currentGuruWa = normalizeWhatsappNumber(
        guruWaInput || activeStaff.nomorWa || activeStaff.whatsapp || ''
      );
      const updatedRombelNames = await addRombelsToGuruBinaan(
        activeStaff,
        chosenRombels,
        currentGuruWa
      );

      onStaffUpdate({
        ...activeStaff,
        rombels: updatedRombelNames,
      });
      setSelectedMasterRombelIds([]);

      const firstId = chosenRombels[0]?.id || null;
      setHighlightedRombelId(firstId);
      if (firstId) {
        window.setTimeout(() => {
          setHighlightedRombelId((cur) => (cur === firstId ? null : cur));
        }, 4500);
      }

      showToast(
        'success',
        'Ditambahkan ke Binaan Saya',
        `Kelas ${chosenRombels.map((r) => r.namaKelas).join(', ')} berhasil masuk ke daftar binaan Anda.`
      );
    } catch (err) {
      showToast(
        'error',
        'Gagal menambahkan kelas ke binaan',
        err instanceof Error ? err.message : ''
      );
    } finally {
      setSavingRombel(false);
    }
  };

  const handleSaveGuruWhatsapp = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!activeStaff) return;

    const normalizedWa = normalizeWhatsappNumber(guruWaInput);
    if (guruWaInput.trim() && normalizedWa.length < 10) {
      showToast(
        'warning',
        'Nomor WhatsApp kurang lengkap',
        'Masukkan nomor HP/WhatsApp aktif minimal 10 digit (contoh: 081234567890).'
      );
      return;
    }

    setSavingGuruWa(true);
    try {
      const savedWa = await updateGuruWhatsapp(
        activeStaff.id,
        normalizedWa,
        activeStaff.nama,
        activeStaff.rombels || []
      );
      setGuruWaInput(savedWa);
      onStaffUpdate({
        ...activeStaff,
        nomorWa: savedWa,
        whatsapp: savedWa,
      });
      showToast(
        'success',
        'Nomor WhatsApp Guru Wali tersimpan',
        savedWa
          ? `Nomor +${savedWa} aktif dan disinkronkan ke rombel bimbingan Anda.`
          : 'Nomor WhatsApp dikosongkan; konfirmasi murid akan menggunakan WA default sekolah.'
      );
    } catch (err) {
      showToast('error', 'Gagal menyimpan Nomor WhatsApp', err instanceof Error ? err.message : '');
    } finally {
      setSavingGuruWa(false);
    }
  };

  const handleLinkMyWaToRombel = async (rmb: RombelItem) => {
    if (!activeStaff) return;
    const myWa = normalizeWhatsappNumber(
      guruWaInput || activeStaff.nomorWa || activeStaff.whatsapp || ''
    );
    if (!myWa || myWa.length < 10) {
      showToast(
        'warning',
        'Nomor WhatsApp Guru Wali belum diisi',
        'Isi dan simpan Nomor HP / WhatsApp Aktif Anda terlebih dahulu di kartu sebelah kiri.'
      );
      return;
    }

    setLinkingRombelId(rmb.id);
    try {
      await updateRombelWhatsapp(rmb.id, {
        nomorWa: myWa,
        guruWaliId: activeStaff.id,
        guruWaliName: activeStaff.nama,
      });
      showToast(
        'success',
        `WA ditautkan ke ${rmb.namaKelas}`,
        `Konfirmasi WhatsApp siswa kelas ${rmb.namaKelas} sekarang diarahkan ke +${myWa} (${activeStaff.nama}).`
      );
    } catch (err) {
      showToast('error', 'Gagal menautkan WA ke rombel', err instanceof Error ? err.message : '');
    } finally {
      setLinkingRombelId(null);
    }
  };

  const handleReleaseRombelFromBinaan = async (rmb: RombelItem) => {
    if (!activeStaff) return;
    const ok = await confirm({
      title: `Lepas Kelas ${rmb.namaKelas} dari Binaan Saya?`,
      message: `Kelas "${rmb.namaKelas} — ${rmb.konsentrasiKeahlian}" akan dilepas dari daftar binaan Anda. Master Rombel Sekolah tetap aktif (muncul di Form Isian Murid dan dapat dipilih kembali oleh Guru Wali lain).`,
      confirmLabel: 'Lepas dari Binaan Saya',
      danger: false,
    });
    if (!ok) return;

    setReleasingRombelId(rmb.id);
    try {
      const nextRombels = await releaseRombelFromGuruBinaan(activeStaff, rmb);
      onStaffUpdate({
        ...activeStaff,
        rombels: nextRombels,
      });
      showToast(
        'info',
        `Kelas ${rmb.namaKelas} dilepas dari binaan Anda`,
        `Master Rombel ${rmb.namaKelas} tetap aktif di Form Isian Murid dan Master Sekolah.`
      );
    } catch (err) {
      showToast(
        'error',
        'Gagal melepas kelas dari binaan',
        err instanceof Error ? err.message : ''
      );
    } finally {
      setReleasingRombelId(null);
    }
  };

  // =========================================================================
  // FOLLOW-UP MODAL HANDLERS (BAGIAN D)
  // =========================================================================
  const openFollowUpModal = (student: StudentProfile) => {
    setEditingStudent(student);
    setModalKategori(student.kategoriPendampingan || 'Pendampingan Reguler');
    setModalCatatan(student.catatanTindakLanjut || '');
    setModalKarakter(student.aspekKarakter || { ...DEFAULT_ASPEK_KARAKTER });
  };

  const handleSaveFollowUp = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!editingStudent || !activeStaff) return;
    setSavingFollowUp(true);
    try {
      await updateStudentFollowUp(editingStudent.id, {
        kategoriPendampingan: modalKategori,
        catatanTindakLanjut: modalCatatan,
        aspekKarakter: modalKarakter,
        statusAnalisis: 'Sudah Dianalisis',
        guruWaliId: activeStaff.id,
        guruWaliName: activeStaff.nama,
        guruWaliNip: activeStaff.nip,
      });
      showToast(
        'success',
        'Tindak lanjut tersimpan',
        `Catatan Bagian D untuk ${editingStudent.namaLengkap} berhasil diperbarui.`
      );
      setEditingStudent(null);
    } catch (err) {
      showToast('error', 'Gagal menyimpan tindak lanjut', err instanceof Error ? err.message : '');
    } finally {
      setSavingFollowUp(false);
    }
  };

  const handleDeleteStudent = async (student: StudentProfile) => {
    const ok = await confirm({
      title: 'Hapus Data Peserta Didik?',
      message: `Profil milik "${student.namaLengkap}" (${student.kelas} · ${student.tahunAjaranLabel}) akan dihapus permanen dari Google Sheets.`,
      confirmLabel: 'Hapus Data',
      danger: true,
    });
    if (!ok) return;

    try {
      await deleteStudentProfile(student.id);
      showToast('success', 'Data siswa dihapus', `${student.namaLengkap} telah dihapus.`);
    } catch (err) {
      showToast('error', 'Gagal menghapus data', err instanceof Error ? err.message : '');
    }
  };

  // =========================================================================
  // REPORT PDF & PRINT HANDLERS (TAB 4)
  // =========================================================================
  const handleDownloadPdf = async () => {
    if (!selectedReportStudent || !exportReportRef.current) return;
    setIsExportingPdf(true);
    try {
      const safeName = selectedReportStudent.namaLengkap.replace(/[^a-zA-Z0-9]+/g, '_');
      const themeMeta = getReportLayoutMeta(reportLayout);
      await exportElementToA4Pdf(
        exportReportRef.current,
        `SIAPA_DIRIKU_${safeName}_${themeMeta.fileSuffix}.pdf`
      );
      showToast(
        'success',
        `PDF A4 (${themeMeta.label}) berhasil diunduh`,
        'Terkalibrasi otomatis 1 halaman A4 portrait.'
      );
    } catch (err) {
      showToast('error', 'Gagal membuat PDF', err instanceof Error ? err.message : '');
    } finally {
      setIsExportingPdf(false);
    }
  };

  const handlePrint = async () => {
    if (!selectedReportStudent || !exportReportRef.current) return;
    setIsPrinting(true);
    try {
      await printElementIsolated(
        exportReportRef.current,
        `SIAPA DIRIKU - ${selectedReportStudent.namaLengkap}`
      );
    } catch (err) {
      showToast('error', 'Gagal menyiapkan cetak printer', err instanceof Error ? err.message : '');
    } finally {
      setIsPrinting(false);
    }
  };

  // =========================================================================
  // LOGIN VIEW
  // =========================================================================
  if (!activeStaff) {
    return (
      <div className="mx-auto max-w-md px-4 py-12 sm:py-16">
        <div className="rounded-3xl border border-[#D5E3EC] bg-white p-7 sm:p-8 shadow-sm">
          <div className="flex h-12 w-12 items-center justify-center rounded-2xl bg-[#14532D] text-white">
            <KeyRound className="h-6 w-6" />
          </div>
          <h1 className="mt-4 font-display text-2xl font-bold text-[#14532D]">Mode Guru Wali</h1>
          <p className="mt-1.5 text-sm text-slate-600 leading-relaxed">
            Masuk menggunakan PIN Guru Wali yang dibuat oleh Admin untuk memantau profil peserta
            didik, mengakses arsip lintas tahun ajaran, mengelola rombel, dan mencetak laporan A4.
          </p>

          {loginErrorMessage && (
            <div className="mt-5 rounded-2xl border border-[#F6C8B6] bg-[#FDECE6] p-4 text-xs text-[#9A3412]">
              <div className="flex items-start gap-2.5">
                <AlertCircle className="h-4 w-4 shrink-0 mt-0.5 text-[#C85A32]" />
                <div className="min-w-0 flex-1">
                  <p className="font-bold">Kendala Koneksi Database</p>
                  <p className="mt-1 leading-relaxed">{loginErrorMessage}</p>
                </div>
              </div>
            </div>
          )}

          <form onSubmit={handlePinLogin} className="mt-5 space-y-4">
            <div>
              <label className="block text-sm font-semibold text-slate-800 mb-1.5">
                PIN Akses Guru Wali
              </label>
              <input
                type="password"
                inputMode="numeric"
                autoComplete="current-password"
                value={pinInput}
                onChange={(e) => setPinInput(e.target.value)}
                placeholder="Masukkan PIN Guru Wali Anda"
                className="w-full min-h-[46px] rounded-2xl border border-[#D5E3EC] bg-[#F0F6FA]/60 px-4 py-2.5 text-base tracking-widest text-slate-900 placeholder:tracking-normal placeholder:text-sm placeholder:text-slate-400 focus:border-[#14532D] focus:bg-white focus:outline-none focus:ring-4 focus:ring-[#14532D]/10"
              />
            </div>

            <button
              type="submit"
              disabled={isLoggingIn}
              className="w-full min-h-[46px] rounded-2xl bg-[#C85A32] px-5 py-2.5 text-sm font-semibold text-white hover:bg-[#A94825] disabled:opacity-60 transition-colors shadow-xs cursor-pointer"
            >
              {isLoggingIn ? 'Memverifikasi Akses...' : 'Masuk Mode Guru Wali'}
            </button>
          </form>

          <p className="mt-5 text-xs text-slate-500 leading-relaxed">
            PIN Guru Wali diverifikasi langsung melalui sheet <strong>GuruWali</strong> pada Google
            Sheets sekolah guna menjaga privasi data peserta didik.
          </p>
        </div>
      </div>
    );
  }

  const staffRombelLowerSet = new Set(
    (activeStaff.rombels || []).map((k) => k.trim().toLowerCase()).filter(Boolean)
  );
  const uniqueKelasList = Array.from(
    new Set([
      ...yearRombels
        .filter(
          (r) =>
            r.isActive &&
            (r.guruWaliId === activeStaff.id ||
              staffRombelLowerSet.has(r.namaKelas.trim().toLowerCase()))
        )
        .map((r) => r.namaKelas),
      ...visibleStudents.map((s) => s.kelas),
    ])
  ).filter(Boolean);

  // Reusable Year Filter Dropdown element for consistent placement
  const renderYearFilterSelect = (compact = false) => (
    <div className="inline-flex items-center gap-2">
      <Calendar className="h-4 w-4 shrink-0 text-[#14532D]" />
      <select
        aria-label="Filter Tahun Ajaran"
        value={selectedYearId}
        onChange={(e) => handleSelectYear(e.target.value)}
        className={`${
          compact ? 'min-h-[40px] text-xs' : 'min-h-[42px] text-xs sm:text-sm'
        } rounded-xl border border-[#D5E3EC] bg-white px-3 py-1.5 font-semibold text-[#14532D] focus:border-[#14532D] focus:outline-none focus:ring-2 focus:ring-[#14532D]/15`}
      >
        {yearFilterOptions.map((yr) => (
          <option key={yr.id} value={yr.id}>
            {yr.label}
            {yr.isActive ? ' (Aktif)' : ' (Arsip)'}
          </option>
        ))}
        <option value="ALL">Semua Tahun Ajaran (Lintas Arsip)</option>
      </select>
    </div>
  );

  return (
    <div className="mx-auto max-w-[1360px] px-4 py-6 sm:px-6 lg:px-8">
      {/* Workspace Identity Header + Global Academic Year Switcher */}
      <div className="flex flex-col lg:flex-row lg:items-center lg:justify-between gap-4 pb-6 border-b border-[#D5E3EC]">
        <div>
          <div className="flex flex-wrap items-center gap-2 text-xs font-medium text-slate-600">
            <span>Mode Guru Wali · {settings.schoolName}</span>
            <span className="inline-flex items-center gap-1 rounded-lg border border-[#BBF7D0] bg-[#DCFCE7]/70 px-2.5 py-0.5 font-semibold text-[#14532D]">
              TA Aktif: {activeAcademicYear.label}
            </span>
            <span className="inline-flex items-center gap-1 rounded-lg border border-[#D5E3EC] bg-[#F0F6FA] px-2.5 py-0.5 font-semibold text-[#14532D]">
              Murid Bimbingan: {visibleStudents.length} Siswa
            </span>
          </div>
          <h1 className="mt-1 font-display text-2xl sm:text-3xl font-bold text-[#14532D]">
            {activeStaff.nama}
          </h1>
          <p className="mt-0.5 text-xs sm:text-sm text-slate-600">
            NIP <span className="font-mono tabular-nums">{activeStaff.nip || '-'}</span>
            {uniqueKelasList.length > 0 && (
              <>
                {' '}
                · Kelas Bimbingan:{' '}
                <span className="font-semibold text-[#14532D]">
                  {uniqueKelasList.join(', ')}
                </span>
              </>
            )}
            {' · '}
            <button
              type="button"
              onClick={() => setActiveTab('kelas')}
              className="inline-flex items-center gap-1 font-medium text-[#14532D] hover:underline"
            >
              <MessageCircle className="h-3.5 w-3.5 shrink-0" />
              {activeStaff.nomorWa || activeStaff.whatsapp ? (
                <span className="font-mono tabular-nums">
                  WA +{normalizeWhatsappNumber(activeStaff.nomorWa || activeStaff.whatsapp)}
                </span>
              ) : (
                <span className="text-[#C85A32] font-semibold">Atur No. WA Guru Wali</span>
              )}
            </button>
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-2.5">
          {renderYearFilterSelect(false)}
          <button
            type="button"
            onClick={onStaffLogout}
            className="inline-flex items-center gap-2 rounded-xl border border-[#D5E3EC] bg-white px-4 py-2.5 text-xs font-semibold text-slate-700 hover:bg-rose-50 hover:text-rose-700 hover:border-rose-200 transition-colors whitespace-nowrap"
          >
            <LogOut className="h-3.5 w-3.5" />
            Keluar
          </button>
        </div>
      </div>

      {/* Archive Indicator Strip when inspecting historical year */}
      {isArchiveView && (
        <div className="mt-4 flex flex-wrap items-center justify-between gap-3 rounded-2xl border border-[#F6C8B6] bg-[#FDECE6] px-4 py-3 text-xs text-[#9A3412]">
          <div className="flex items-center gap-2">
            <Archive className="h-4 w-4 shrink-0 text-[#C85A32]" />
            <span>
              Anda sedang melihat <strong>Arsip Tahun Ajaran {selectedYearMeta.label}</strong>. Seluruh
              profil, pas foto, catatan tindak lanjut, dan cetak PDF A4 tetap tersedia utuh.
            </span>
          </div>
          <button
            type="button"
            onClick={() => handleSelectYear(activeAcademicYear.id)}
            className="rounded-lg bg-[#C85A32] px-3 py-1.5 text-xs font-semibold text-white hover:bg-[#A94825] transition-colors whitespace-nowrap"
          >
            Kembali ke Tahun Aktif
          </button>
        </div>
      )}

      {/* Navigation Tabs */}
      <div className="mt-5 flex items-center gap-1.5 overflow-x-auto pb-2">
        {[
          { id: 'ringkasan' as GuruTab, label: 'Ringkasan Profil & Grafik', icon: BarChart3 },
          { id: 'kelas' as GuruTab, label: 'Rombel & Kelas Bimbingan', icon: BookOpen },
          { id: 'rekap' as GuruTab, label: 'Rekapitulasi & Tindak Lanjut', icon: ClipboardCheck },
          { id: 'laporan' as GuruTab, label: 'Laporan & Cetak PDF', icon: FileText },
          { id: 'laporanGuruWali' as GuruTab, label: 'Laporan Guru Wali', icon: BookMarked },
        ].map((tab) => {
          const Icon = tab.icon;
          const active = activeTab === tab.id;
          return (
            <button
              key={tab.id}
              type="button"
              onClick={() => setActiveTab(tab.id)}
              className={`inline-flex min-h-[42px] items-center gap-2 rounded-xl px-4 py-2 text-sm font-semibold transition-colors whitespace-nowrap shrink-0 ${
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
      {/* TAB 1: RINGKASAN PROFIL & GRAFIK ROMBEL                             */}
      {/* =================================================================== */}
      {activeTab === 'ringkasan' && (
        <div className="mt-6 space-y-8">
          {/* 4-Column KPI Strip */}
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
            <div className="rounded-2xl border border-[#D5E3EC] bg-white p-5 shadow-2xs">
              <p className="text-xs font-semibold text-slate-500">Total Siswa Mengisi</p>
              <p className="mt-2 font-mono text-3xl font-bold text-[#14532D] tabular-nums">
                {analytics.total}
              </p>
              <p className="mt-1 text-xs text-slate-500 truncate">
                {selectedYearMeta.label} · {uniqueKelasList.length} rombel
              </p>
            </div>

            <div className="rounded-2xl border border-[#D5E3EC] bg-white p-5 shadow-2xs">
              <p className="text-xs font-semibold text-slate-500">Dominasi Gaya Belajar</p>
              <p className="mt-2 text-2xl font-bold text-[#14532D]">{analytics.topGaya.name}</p>
              <p className="mt-1 text-xs text-slate-500 tabular-nums">
                {analytics.topGaya.value} siswa (
                {analytics.total > 0
                  ? Math.round((analytics.topGaya.value / analytics.total) * 100)
                  : 0}
                %)
              </p>
            </div>

            <div className="rounded-2xl border border-[#D5E3EC] bg-white p-5 shadow-2xs">
              <p className="text-xs font-semibold text-slate-500">Rencana Utama Pasca-SMK</p>
              <p className="mt-2 text-2xl font-bold text-[#C85A32] truncate">
                {analytics.topBmw.name}
              </p>
              <p className="mt-1 text-xs text-slate-500 tabular-nums">
                {analytics.topBmw.value} peserta didik memilih jalur ini
              </p>
            </div>

            <div className="rounded-2xl border border-[#D5E3EC] bg-white p-5 shadow-2xs">
              <p className="text-xs font-semibold text-slate-500">Progres Analisis Guru Wali</p>
              <div className="mt-2 flex items-baseline gap-2">
                <p className="font-mono text-3xl font-bold text-[#14532D] tabular-nums">
                  {analytics.analyzedPct}%
                </p>
                <span className="text-xs font-mono text-slate-500 tabular-nums">
                  ({analytics.analyzed}/{analytics.total})
                </span>
              </div>
              <div className="mt-2.5 h-2 w-full rounded-full bg-[#DCE7F0] overflow-hidden">
                <div
                  className="h-full rounded-full bg-[#C85A32] transition-all"
                  style={{ width: `${analytics.analyzedPct}%` }}
                />
              </div>
            </div>
          </div>

          {/* 3 Interactive Recharts Visualizations */}
          <div className="grid grid-cols-1 lg:grid-cols-12 gap-5">
            {/* Chart 1: Pengisian per Rombel */}
            <div className="lg:col-span-5 rounded-2xl border border-[#D5E3EC] bg-white p-5 shadow-2xs">
              <h2 className="text-sm font-bold text-[#14532D]">Pengisian per Kelas / Rombel</h2>
              <p className="text-xs text-slate-500 mt-0.5">
                Jumlah dan proporsi siswa pada {selectedYearMeta.label}
              </p>
              <div className="mt-4 h-64 w-full">
                <ResponsiveContainer width="100%" height="100%">
                  <BarChart
                    data={analytics.kelasData}
                    margin={{ top: 8, right: 12, left: -16, bottom: 0 }}
                  >
                    <CartesianGrid strokeDasharray="3 3" stroke="#D5E3EC" vertical={false} />
                    <XAxis dataKey="kelas" tick={{ fontSize: 11, fill: '#475569' }} />
                    <YAxis allowDecimals={false} tick={{ fontSize: 11, fill: '#475569' }} />
                    <Tooltip
                      formatter={(
                        val: unknown,
                        _name: unknown,
                        item: { payload?: { persen?: number } }
                      ) => [`${val} siswa (${item?.payload?.persen ?? 0}%)`, 'Mengisi']}
                      contentStyle={{ borderRadius: 12, borderColor: '#D5E3EC', fontSize: 12 }}
                    />
                    <Bar dataKey="jumlah" fill="#14532D" radius={[6, 6, 0, 0]} maxBarSize={38} />
                  </BarChart>
                </ResponsiveContainer>
              </div>
            </div>

            {/* Chart 2: Distribusi Gaya Belajar */}
            <div className="lg:col-span-3 rounded-2xl border border-[#D5E3EC] bg-white p-5 shadow-2xs">
              <h2 className="text-sm font-bold text-[#14532D]">Distribusi Gaya Belajar</h2>
              <p className="text-xs text-slate-500 mt-0.5">Visual, Auditori &amp; Kinestetik</p>
              <div className="mt-2 h-48 w-full">
                <ResponsiveContainer width="100%" height="100%">
                  <PieChart>
                    <Pie
                      data={analytics.gayaData}
                      dataKey="value"
                      nameKey="name"
                      cx="50%"
                      cy="50%"
                      innerRadius={44}
                      outerRadius={72}
                      paddingAngle={3}
                    >
                      {analytics.gayaData.map((entry, idx) => (
                        <Cell key={entry.name} fill={CHART_COLORS[idx % CHART_COLORS.length]} />
                      ))}
                    </Pie>
                    <Tooltip
                      contentStyle={{ borderRadius: 12, borderColor: '#D5E3EC', fontSize: 12 }}
                    />
                  </PieChart>
                </ResponsiveContainer>
              </div>
              <div className="mt-2 flex items-center justify-center gap-4 text-xs text-slate-600">
                {analytics.gayaData.map((g, idx) => (
                  <div key={g.name} className="flex items-center gap-1.5">
                    <span
                      className="h-2.5 w-2.5 rounded-sm"
                      style={{ backgroundColor: CHART_COLORS[idx % CHART_COLORS.length] }}
                    />
                    <span>
                      {g.name}: <strong className="font-mono tabular-nums">{g.value}</strong>
                    </span>
                  </div>
                ))}
              </div>
            </div>

            {/* Chart 3: Rencana Pasca-SMK / BMW */}
            <div className="lg:col-span-4 rounded-2xl border border-[#D5E3EC] bg-white p-5 shadow-2xs">
              <h2 className="text-sm font-bold text-[#14532D]">Rencana Pasca-SMK (BMW)</h2>
              <p className="text-xs text-slate-500 mt-0.5">
                Pemetaan minat karier Bekerja, Kuliah &amp; Wirausaha
              </p>
              <div className="mt-4 h-64 w-full">
                <ResponsiveContainer width="100%" height="100%">
                  <BarChart
                    data={analytics.bmwData}
                    layout="vertical"
                    margin={{ top: 8, right: 16, left: 10, bottom: 0 }}
                  >
                    <CartesianGrid strokeDasharray="3 3" stroke="#D5E3EC" horizontal={false} />
                    <XAxis
                      type="number"
                      allowDecimals={false}
                      tick={{ fontSize: 11, fill: '#475569' }}
                    />
                    <YAxis
                      type="category"
                      dataKey="name"
                      width={110}
                      tick={{ fontSize: 11, fill: '#334155' }}
                    />
                    <Tooltip
                      contentStyle={{ borderRadius: 12, borderColor: '#D5E3EC', fontSize: 12 }}
                    />
                    <Bar dataKey="value" fill="#C85A32" radius={[0, 6, 6, 0]} maxBarSize={28} />
                  </BarChart>
                </ResponsiveContainer>
              </div>
            </div>
          </div>

          {/* Kartu Ringkasan Profil Siswa (Profile Summary Cards) */}
          <div className="space-y-4">
            <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-3">
              <div>
                <h2 className="text-lg font-bold text-[#14532D]">
                  Kartu Ringkasan Profil Siswa
                </h2>
                <p className="text-xs text-slate-600">
                  Gambaran cepat kekuatan, hambatan cita-cita, karakter sosial-emosional &amp;
                  status pendampingan ({selectedYearMeta.label})
                </p>
              </div>

              <div className="flex flex-wrap items-center gap-2.5">
                <div className="relative">
                  <Search className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-slate-400" />
                  <input
                    type="text"
                    value={searchQuery}
                    onChange={(e) => setSearchQuery(e.target.value)}
                    placeholder="Cari nama / NIS..."
                    className="min-h-[40px] w-48 sm:w-56 rounded-xl border border-[#D5E3EC] bg-white pl-9 pr-3 text-xs text-slate-900 focus:border-[#14532D] focus:outline-none"
                  />
                </div>
                <select
                  value={kelasFilter}
                  onChange={(e) => setKelasFilter(e.target.value)}
                  className="min-h-[40px] rounded-xl border border-[#D5E3EC] bg-white px-3 text-xs font-medium text-slate-700 focus:border-[#14532D] focus:outline-none"
                >
                  <option value="ALL">Semua Rombel</option>
                  {uniqueKelasList.map((k) => (
                    <option key={k} value={k}>
                      {k}
                    </option>
                  ))}
                </select>
              </div>
            </div>

            {loadingStudents ? (
              <div className="grid grid-cols-1 md:grid-cols-2 xl:grid-cols-3 gap-4">
                {[1, 2, 3].map((n) => (
                  <div
                    key={n}
                    className="h-56 animate-pulse rounded-2xl border border-[#D5E3EC] bg-white p-5"
                  />
                ))}
              </div>
            ) : filteredStudents.length === 0 ? (
              <div className="rounded-2xl border border-dashed border-[#D5E3EC] bg-white p-10 text-center">
                <Users className="mx-auto h-9 w-9 text-[#14532D]/40" />
                <p className="mt-3 text-sm font-semibold text-[#14532D]">
                  Belum ada data profil siswa pada filter ini
                </p>
                <p className="mt-1 text-xs text-slate-500">
                  Pilih Tahun Ajaran lain untuk membuka arsip, atau bagikan Form Murid untuk tahun
                  ajaran aktif.
                </p>
              </div>
            ) : (
              <div className="grid grid-cols-1 md:grid-cols-2 xl:grid-cols-3 gap-4">
                {filteredStudents.map((s) => {
                  const isAnalyzed = s.statusAnalisis === 'Sudah Dianalisis';
                  const activeHambatan = getActiveHambatanList(s.hambatanCitaCita);
                  const seAttention = getSosialEmosionalAttentionList(s.karakterSosialEmosional);
                  const needsAttention =
                    !isAnalyzed ||
                    s.kategoriPendampingan !== 'Pendampingan Reguler' ||
                    activeHambatan.length > 0 ||
                    seAttention.length > 0;
                  return (
                    <article
                      key={s.id}
                      className="flex flex-col rounded-2xl border border-[#D5E3EC] bg-white p-5 hover:border-[#14532D]/40 transition-colors shadow-2xs"
                    >
                      {/* Identitas & Pas Foto */}
                      <div className="flex items-start gap-3.5 pb-4 border-b border-[#E6F0F6]">
                        <div className="h-16 w-12 shrink-0 overflow-hidden rounded-lg border border-[#D5E3EC] bg-[#F0F6FA] flex items-center justify-center">
                          {s.photoUrl ? (
                            <img
                              src={s.photoUrl}
                              alt={s.namaLengkap}
                              referrerPolicy="no-referrer"
                              className="h-full w-full object-cover"
                            />
                          ) : (
                            <User className="h-5 w-5 text-slate-400" />
                          )}
                        </div>
                        <div className="min-w-0 flex-1">
                          <h3 className="text-base font-bold text-[#14532D] truncate">
                            {s.namaLengkap}
                          </h3>
                          <p className="text-xs text-slate-500 mt-0.5 truncate">
                            {s.kelas} · NIS <span className="font-mono tabular-nums">{s.nis}</span>
                          </p>
                          <p className="text-xs font-medium text-[#14532D]/85 mt-1 truncate">
                            {s.gayaBelajar} · {getShortBmwLabel(s.rencanaBmw)}
                          </p>
                          {selectedYearId === 'ALL' && (
                            <p className="text-[11px] font-mono text-slate-400 mt-0.5 truncate">
                              {s.tahunAjaranLabel}
                            </p>
                          )}
                        </div>
                      </div>

                      {/* Poin Kekuatan & Potensi Kendala */}
                      <div className="mt-3.5 space-y-3 text-xs flex-1">
                        <div>
                          <p className="font-semibold text-[#14532D]">Kekuatan &amp; Kesiapan</p>
                          <p className="mt-1 text-slate-600 leading-relaxed">
                            Minat <strong className="text-slate-800">{s.mapelDiminati || '-'}</strong>
                            {s.hobiKeterampilan ? ` · Bakat: ${s.hobiKeterampilan}` : ''}
                            {s.prestasi && s.prestasi.toLowerCase() !== 'belum ada'
                              ? ` · Prestasi: ${s.prestasi}`
                              : ''}
                          </p>
                        </div>

                        <div>
                          <p className="font-semibold text-[#9A3412]">
                            Potensi Kendala &amp; Perhatian
                          </p>
                          <p className="mt-1 text-slate-600 leading-relaxed">
                            Mapel sulit:{' '}
                            <strong className="text-slate-800">{s.mapelSulit || '-'}</strong>
                            {s.kendalaMapelSulit ? ` (${s.kendalaMapelSulit})` : ''} · Kesehatan:{' '}
                            {s.kondisiKesehatan || 'Normal'}
                            {s.fasilitasBelajar.length === 0 ? ' · Fasilitas rumah terbatas' : ''}
                          </p>
                        </div>

                        {s.karakterSosialEmosional?.refleksiDiri?.trim() && (
                          <div
                            title={s.karakterSosialEmosional.refleksiDiri}
                            className="rounded-xl border border-[#D5E3EC] bg-[#F0F6FA]/75 px-3 py-2"
                          >
                            <p className="font-semibold text-[#14532D]">Refleksi Diri Siswa</p>
                            <p className="mt-0.5 text-slate-600 leading-relaxed line-clamp-3">
                              &ldquo;{s.karakterSosialEmosional.refleksiDiri.trim()}&rdquo;
                            </p>
                          </div>
                        )}

                        {/* Lencana Otomatis Prioritas Bimbingan (Hambatan Cita-Cita & Sosial-Emosional) */}
                        {(activeHambatan.length > 0 || seAttention.length > 0) && (
                          <div className="pt-1 flex flex-wrap gap-1.5">
                            {activeHambatan.map((h) => (
                              <span
                                key={`h-${h.key}`}
                                title={h.keterangan || `Ada hambatan pada ${h.label}`}
                                className="inline-flex items-center rounded-lg border border-[#F6C8B6] bg-[#FDECE6] px-2 py-0.5 text-[11px] font-semibold text-[#9A3412]"
                              >
                                Hambatan: {h.shortLabel}
                              </span>
                            ))}
                            {seAttention.map((se) => (
                              <span
                                key={`se-${se.key}`}
                                title={`${se.label}: ${se.value}`}
                                className="inline-flex items-center rounded-lg border border-rose-200 bg-rose-50 px-2 py-0.5 text-[11px] font-semibold text-rose-800"
                              >
                                Perlu Pendampingan: {se.shortLabel}
                              </span>
                            ))}
                          </div>
                        )}
                      </div>

                      {/* Status & Quick Actions */}
                      <div className="mt-4 pt-3.5 border-t border-[#E6F0F6] flex items-center justify-between gap-2">
                        <span
                          className={`inline-flex rounded-lg border px-2 py-0.5 text-[11px] font-semibold ${
                            needsAttention
                              ? 'border-[#F6C8B6] bg-[#FDECE6] text-[#9A3412]'
                              : 'border-[#BBF7D0] bg-[#DCFCE7] text-[#14532D]'
                          }`}
                        >
                          {isAnalyzed ? s.kategoriPendampingan : 'Belum Dianalisis'}
                        </span>

                        <div className="flex items-center gap-1.5">
                          <button
                            type="button"
                            onClick={() => openFollowUpModal(s)}
                            className="rounded-lg border border-[#D5E3EC] bg-white px-2.5 py-1.5 text-xs font-semibold text-[#14532D] hover:bg-[#DCFCE7]/50 transition-colors"
                          >
                            Tindak Lanjut
                          </button>
                          <button
                            type="button"
                            onClick={() => {
                              setReportKelas(s.kelas);
                              setReportStudentId(s.id);
                              setActiveTab('laporan');
                            }}
                            className="rounded-lg bg-[#C85A32] px-2.5 py-1.5 text-xs font-semibold text-white hover:bg-[#A94825] transition-colors"
                          >
                            Laporan
                          </button>
                        </div>
                      </div>
                    </article>
                  );
                })}
              </div>
            )}
          </div>
        </div>
      )}

      {/* =================================================================== */}
      {/* TAB 2: ROMBEL & KELAS BIMBINGAN (ANTI-DUPLIKAT, SHARED LINTAS GURU) */}
      {/* =================================================================== */}
      {activeTab === 'kelas' && (
        <div className="mt-6 grid grid-cols-1 lg:grid-cols-12 gap-6 items-start">
          {/* Kolom Kiri: Profil WA Aktif Guru Wali + Form Tambah Rombel Bersama */}
          <div className="lg:col-span-5 space-y-6">
            {/* Pengaturan Nomor HP / WhatsApp Aktif Guru Wali */}
            <div className="rounded-2xl border border-[#D5E3EC] bg-white p-6">
              <div className="flex items-start gap-3">
                <div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl bg-[#DCFCE7] text-[#14532D] border border-[#BBF7D0]">
                  <Phone className="h-5 w-5" />
                </div>
                <div>
                  <h2 className="text-base font-bold text-[#14532D]">
                    Profil &amp; Nomor WhatsApp Guru Wali
                  </h2>
                  <p className="mt-0.5 text-xs text-slate-600 leading-relaxed">
                    Saat murid di rombel bimbingan Anda selesai mengisi formulir dan menekan tombol{' '}
                    <strong>Kirim Konfirmasi via WhatsApp</strong>, pesan otomatis diarahkan ke
                    nomor ini.
                  </p>
                </div>
              </div>

              <form onSubmit={handleSaveGuruWhatsapp} className="mt-4 space-y-3">
                <div>
                  <label className="block text-sm font-semibold text-slate-800 mb-1.5">
                    Nomor HP / WhatsApp Aktif Guru Wali
                  </label>
                  <input
                    type="tel"
                    value={guruWaInput}
                    onChange={(e) => setGuruWaInput(e.target.value)}
                    placeholder="Contoh: 081234567890 atau 6281234567890"
                    className="w-full min-h-[44px] rounded-xl border border-[#D5E3EC] bg-[#F0F6FA]/60 px-3.5 py-2 text-sm font-mono tabular-nums text-slate-900 placeholder:font-sans placeholder:text-slate-400 focus:border-[#14532D] focus:bg-white focus:outline-none focus:ring-4 focus:ring-[#14532D]/10"
                  />
                  <p className="mt-1.5 text-[11px] text-slate-500">
                    {guruWaInput.trim() ? (
                      <>
                        Format otomatis:{' '}
                        <strong className="font-mono text-[#14532D]">
                          +{normalizeWhatsappNumber(guruWaInput)}
                        </strong>{' '}
                        (awalan 08 otomatis diubah ke 62).
                      </>
                    ) : (
                      'Jika dikosongkan, konfirmasi siswa akan diarahkan ke nomor WhatsApp default sekolah.'
                    )}
                  </p>
                </div>

                <button
                  type="submit"
                  disabled={savingGuruWa}
                  className="inline-flex w-full min-h-[42px] items-center justify-center gap-2 rounded-xl bg-[#14532D] px-4 py-2 text-xs sm:text-sm font-semibold text-white hover:bg-[#166534] disabled:opacity-60 transition-colors"
                >
                  <Save className="h-4 w-4" />
                  {savingGuruWa
                    ? 'Menyimpan & Menyinkronkan...'
                    : 'Simpan Nomor WhatsApp Guru Wali'}
                </button>
              </form>
            </div>

            {/* Pilih Kelas Binaan dari Master Rombel Sekolah (Berbasis Master Admin) */}
            <div className="rounded-2xl border border-[#D5E3EC] bg-white p-6">
              <h2 className="text-lg font-bold text-[#14532D]">
                Pilih Kelas Binaan dari Master Rombel Sekolah ({activeAcademicYear.label})
              </h2>
              <p className="mt-1 text-xs text-slate-600 leading-relaxed">
                Seluruh daftar kelas resmi sekolah dibuat dan dikelola oleh <strong>Admin</strong>{' '}
                pada Master Rombel Sekolah. Pilih kelas dari daftar master di bawah ini lalu klik{' '}
                <strong>Tambahkan ke Binaan Saya</strong>.
              </p>

              <form onSubmit={handleAddMasterRombelsToBinaan} className="mt-5 space-y-4">
                <div>
                  <label className="block text-sm font-semibold text-slate-800 mb-1.5">
                    Tahun Ajaran Aktif
                  </label>
                  <div className="flex items-center gap-2 min-h-[44px] rounded-xl border border-[#BBF7D0] bg-[#DCFCE7]/45 px-3.5 text-sm font-semibold text-[#14532D]">
                    <Calendar className="h-4 w-4 shrink-0" />
                    <span>{activeAcademicYear.label}</span>
                  </div>
                </div>

                <div>
                  <label className="block text-sm font-semibold text-slate-800 mb-1.5">
                    1. Filter Konsentrasi Keahlian
                  </label>
                  <select
                    value={selectedKonsentrasiId}
                    onChange={(e) => setSelectedKonsentrasiId(e.target.value)}
                    className="w-full min-h-[44px] rounded-xl border border-[#D5E3EC] bg-[#F0F6FA]/60 px-3.5 py-2 text-sm text-slate-900 focus:border-[#14532D] focus:bg-white focus:outline-none focus:ring-4 focus:ring-[#14532D]/10"
                  >
                    <option value="ALL">Semua Konsentrasi Keahlian</option>
                    {konsentrasiList.map((kk) => (
                      <option key={kk.id} value={kk.id}>
                        {kk.kode ? `[${kk.kode}] ` : ''}
                        {kk.nama}
                      </option>
                    ))}
                  </select>
                </div>

                <div>
                  <div className="flex items-center justify-between gap-2 mb-1.5">
                    <label className="block text-sm font-semibold text-slate-800">
                      2. Pilih Rombel dari Master Rombel Sekolah{' '}
                      <span className="text-rose-600">*</span>
                    </label>
                    {availableMasterRombels.length > 0 && (
                      <span className="text-[11px] font-semibold text-[#14532D]">
                        {selectedMasterRombelIds.length} dipilih
                      </span>
                    )}
                  </div>

                  {availableMasterRombels.length > 0 && (
                    <select
                      value=""
                      onChange={(e) => {
                        const val = e.target.value;
                        if (val && !selectedMasterRombelIds.includes(val)) {
                          setSelectedMasterRombelIds((prev) => [...prev, val]);
                        }
                      }}
                      className="mb-2.5 w-full min-h-[42px] rounded-xl border border-[#D5E3EC] bg-[#F0F6FA]/70 px-3.5 py-2 text-xs sm:text-sm font-semibold text-[#14532D] focus:border-[#14532D] focus:bg-white focus:outline-none"
                    >
                      <option value="">
                        -- Pilih Cepat Rombel dari Master Sekolah ({availableMasterRombels.length}{' '}
                        tersedia) --
                      </option>
                      {availableMasterRombels.map((rmb) => (
                        <option key={rmb.id} value={rmb.id}>
                          {rmb.namaKelas} — {rmb.konsentrasiKeahlian}
                          {rmb.guruWaliName ? ` (Guru Wali: ${rmb.guruWaliName})` : ''}
                        </option>
                      ))}
                    </select>
                  )}

                  {availableMasterRombels.length === 0 ? (
                    <div className="rounded-xl border border-dashed border-[#D5E3EC] bg-[#F0F6FA]/50 p-4 text-xs text-slate-600 leading-relaxed">
                      Seluruh Master Rombel Sekolah pada filter ini sudah masuk di daftar binaan
                      Anda, atau belum ada rombel baru yang ditambahkan Admin untuk{' '}
                      <strong>{activeAcademicYear.label}</strong>.
                    </div>
                  ) : (
                    <div className="max-h-60 overflow-y-auto rounded-xl border border-[#D5E3EC] bg-[#F0F6FA]/40 divide-y divide-[#E6F0F6]">
                      {availableMasterRombels.map((rmb) => {
                        const checked = selectedMasterRombelIds.includes(rmb.id);
                        return (
                          <label
                            key={rmb.id}
                            className={`flex items-start gap-3 px-3.5 py-2.5 cursor-pointer transition-colors ${
                              checked ? 'bg-[#DCFCE7]/60' : 'hover:bg-white/80'
                            }`}
                          >
                            <input
                              type="checkbox"
                              checked={checked}
                              onChange={() => handleToggleSelectMasterRombel(rmb.id)}
                              className="mt-0.5 h-4 w-4 rounded border-[#D5E3EC] text-[#14532D] focus:ring-[#14532D]"
                            />
                            <div className="min-w-0 flex-1">
                              <div className="flex flex-wrap items-center gap-1.5">
                                <span className="text-xs sm:text-sm font-bold text-[#14532D]">
                                  {rmb.namaKelas}
                                </span>
                                <span className="rounded bg-white border border-[#D5E3EC] px-1.5 py-0.5 text-[10px] font-semibold text-slate-700">
                                  {rmb.konsentrasiKeahlian}
                                </span>
                              </div>
                              <p className="text-[11px] text-slate-500 mt-0.5">
                                {rmb.guruWaliName
                                  ? `Saat ini tercatat: ${rmb.guruWaliName}`
                                  : 'Belum ada Guru Wali tertaut'}
                              </p>
                            </div>
                          </label>
                        );
                      })}
                    </div>
                  )}
                </div>

                <button
                  type="submit"
                  disabled={savingRombel || selectedMasterRombelIds.length === 0}
                  className="inline-flex w-full min-h-[44px] items-center justify-center gap-2 rounded-xl bg-[#C85A32] px-4 py-2.5 text-sm font-semibold text-white hover:bg-[#A94825] disabled:opacity-60 transition-colors cursor-pointer"
                >
                  <Plus className="h-4 w-4" />
                  {savingRombel ? 'Menyimpan ke Binaan...' : 'Tambahkan ke Binaan Saya'}
                </button>
              </form>
            </div>
          </div>

          {/* Daftar Kelas / Rombel Binaan Saya */}
          <div className="lg:col-span-7 rounded-2xl border border-[#D5E3EC] bg-white p-6">
            <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 pb-4 border-b border-[#E6F0F6]">
              <div>
                <h2 className="text-lg font-bold text-[#14532D]">
                  Daftar Kelas / Rombel Binaan Saya ({activeAcademicYear.label})
                </h2>
                <p className="text-xs text-slate-500 mt-0.5 tabular-nums">
                  {myBinaanRombels.length} kelas dalam binaan Anda · Dari total{' '}
                  {activeYearRombels.filter((r) => r.isActive).length} Master Rombel Sekolah aktif
                </p>
              </div>
              <span className="inline-flex items-center rounded-lg border border-[#BBF7D0] bg-[#DCFCE7]/60 px-2.5 py-1 text-[11px] font-semibold text-[#14532D] self-start sm:self-auto">
                Sinkron Master Rombel Sekolah
              </span>
            </div>

            <div className="mt-4 divide-y divide-[#E6F0F6]">
              {myBinaanRombels.length === 0 ? (
                <p className="py-10 text-center text-sm text-slate-500">
                  Anda belum memilih kelas binaan untuk Tahun Ajaran {activeAcademicYear.label}.
                  Silakan pilih kelas dari daftar <strong>Master Rombel Sekolah</strong> di sebelah
                  kiri lalu tekan <strong>Tambahkan ke Binaan Saya</strong>.
                </p>
              ) : (
                myBinaanRombels.map((rmb, idx) => {
                  const isHighlighted = highlightedRombelId === rmb.id;
                  const studentCount = students.filter(
                    (s) =>
                      s.tahunAjaranId === rmb.tahunAjaranId &&
                      s.kelas.trim().toLowerCase() === rmb.namaKelas.trim().toLowerCase()
                  ).length;
                  const rombelWa = normalizeWhatsappNumber(rmb.nomorWa || '');
                  const myWa = normalizeWhatsappNumber(
                    guruWaInput || activeStaff.nomorWa || activeStaff.whatsapp || ''
                  );
                  const isLinkedToMe =
                    Boolean(rombelWa) &&
                    rmb.guruWaliId === activeStaff.id &&
                    rombelWa === myWa;

                  return (
                    <div
                      key={rmb.id}
                      className={`flex flex-col sm:flex-row sm:items-center justify-between gap-3 py-3.5 px-2.5 rounded-xl transition-colors ${
                        isHighlighted ? 'bg-[#DCFCE7]/60 ring-1 ring-[#14532D]/30' : ''
                      }`}
                    >
                      <div className="min-w-0">
                        <div className="flex flex-wrap items-center gap-2">
                          <p className="text-sm font-bold text-[#14532D]">
                            <span className="font-mono text-xs text-slate-400 mr-2 tabular-nums">
                              {String(idx + 1).padStart(2, '0')}.
                            </span>
                            {rmb.namaKelas}
                          </p>
                          <span className="inline-flex rounded-md border border-[#BBF7D0] bg-[#DCFCE7] px-2 py-0.5 text-[10px] font-semibold text-[#14532D]">
                            Aktif di Form Murid
                          </span>
                          <span className="inline-flex rounded-md border border-[#D5E3EC] bg-[#F0F6FA] px-2 py-0.5 text-[10px] font-mono font-semibold text-slate-700 tabular-nums">
                            {studentCount} siswa
                          </span>
                        </div>
                        <p className="text-xs text-slate-700 mt-1 truncate">
                          {rmb.konsentrasiKeahlian}
                        </p>
                        <p className="text-[11px] mt-1 flex flex-wrap items-center gap-1.5 text-slate-600">
                          <MessageCircle className="h-3.5 w-3.5 shrink-0 text-[#14532D]" />
                          {rombelWa ? (
                            <>
                              <span>WA Konfirmasi:</span>
                              <strong className="font-mono text-[#14532D] tabular-nums">
                                +{rombelWa}
                              </strong>
                              {rmb.guruWaliName && (
                                <span className="text-slate-500">({rmb.guruWaliName})</span>
                              )}
                            </>
                          ) : (
                            <span className="text-slate-500">
                              WA Konfirmasi: Default sekolah (belum tertaut ke Guru Wali)
                            </span>
                          )}
                        </p>
                      </div>

                      <div className="flex flex-wrap items-center gap-2 shrink-0">
                        <button
                          type="button"
                          disabled={linkingRombelId === rmb.id || isLinkedToMe}
                          onClick={() => handleLinkMyWaToRombel(rmb)}
                          className={`inline-flex items-center gap-1 rounded-lg border px-2.5 py-1.5 text-xs font-semibold transition-colors ${
                            isLinkedToMe
                              ? 'border-[#BBF7D0] bg-[#DCFCE7]/70 text-[#14532D] cursor-default'
                              : 'border-[#14532D]/30 bg-[#F0F6FA] text-[#14532D] hover:bg-[#DCFCE7]/60'
                          }`}
                        >
                          <MessageCircle className="h-3.5 w-3.5" />
                          {linkingRombelId === rmb.id
                            ? 'Menautkan...'
                            : isLinkedToMe
                              ? 'WA Saya Aktif'
                              : 'Tautkan WA Saya'}
                        </button>
                        <button
                          type="button"
                          disabled={releasingRombelId === rmb.id}
                          onClick={() => handleReleaseRombelFromBinaan(rmb)}
                          className="inline-flex items-center gap-1.5 rounded-lg border border-[#F6C8B6] bg-[#FDECE6]/70 px-3 py-1.5 text-xs font-semibold text-[#9A3412] hover:bg-[#FDECE6] disabled:opacity-50 cursor-pointer"
                        >
                          <X className="h-3.5 w-3.5" />
                          {releasingRombelId === rmb.id ? 'Melepas...' : 'Lepas dari Binaan Saya'}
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
      {/* TAB 3: REKAPITULASI TABEL & INPUT TINDAK LANJUT                     */}
      {/* =================================================================== */}
      {activeTab === 'rekap' && (
        <div className="mt-6 rounded-2xl border border-[#D5E3EC] bg-white overflow-hidden shadow-2xs">
          <div className="p-5 border-b border-[#E6F0F6] flex flex-col xl:flex-row xl:items-center xl:justify-between gap-3">
            <div className="flex flex-wrap items-center gap-2.5">
              {renderYearFilterSelect(true)}

              <div className="relative">
                <Search className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-slate-400" />
                <input
                  type="text"
                  value={searchQuery}
                  onChange={(e) => setSearchQuery(e.target.value)}
                  placeholder="Cari nama / NIS..."
                  className="min-h-[40px] w-48 sm:w-56 rounded-xl border border-[#D5E3EC] bg-[#F0F6FA]/60 pl-9 pr-3 text-xs text-slate-900 focus:border-[#14532D] focus:bg-white focus:outline-none"
                />
              </div>

              <select
                value={kelasFilter}
                onChange={(e) => setKelasFilter(e.target.value)}
                className="min-h-[40px] rounded-xl border border-[#D5E3EC] bg-white px-3 text-xs font-medium text-slate-700"
              >
                <option value="ALL">Semua Rombel</option>
                {uniqueKelasList.map((k) => (
                  <option key={k} value={k}>
                    {k}
                  </option>
                ))}
              </select>

              <select
                value={statusFilter}
                onChange={(e) => setStatusFilter(e.target.value)}
                className="min-h-[40px] rounded-xl border border-[#D5E3EC] bg-white px-3 text-xs font-medium text-slate-700"
              >
                <option value="ALL">Semua Status &amp; Kategori</option>
                <option value="Belum Dianalisis">Belum Dianalisis</option>
                <option value="Sudah Dianalisis">Sudah Dianalisis</option>
                {KATEGORI_PENDAMPINGAN_OPTIONS.map((k) => (
                  <option key={k} value={k}>
                    {k}
                  </option>
                ))}
              </select>
            </div>

            <button
              type="button"
              onClick={() => {
                if (filteredStudents.length === 0) {
                  showToast('warning', 'Tidak ada data untuk diekspor');
                  return;
                }
                exportStudentsToExcel(filteredStudents, settings.schoolName);
                showToast('success', 'File Excel (.xlsx) diunduh');
              }}
              className="inline-flex min-h-[40px] items-center justify-center gap-2 rounded-xl bg-[#14532D] px-4 py-2 text-xs font-semibold text-white hover:bg-[#166534] transition-colors whitespace-nowrap"
            >
              <FileSpreadsheet className="h-4 w-4" />
              Unduh Excel (.xlsx)
            </button>
          </div>

          <div className="overflow-x-auto">
            <table className="w-full text-left border-collapse">
              <thead>
                <tr className="bg-[#F0F6FA] border-b border-[#D5E3EC] text-xs font-semibold text-[#14532D]">
                  <th className="px-4 py-3">Peserta Didik</th>
                  <th className="px-4 py-3">Rombel &amp; Tahun Ajaran</th>
                  <th className="px-4 py-3">Gaya Belajar</th>
                  <th className="px-4 py-3">Rencana BMW</th>
                  <th className="px-4 py-3">Kategori Pendampingan</th>
                  <th className="px-4 py-3">Status Analisis</th>
                  <th className="px-4 py-3 text-right">Aksi</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-[#E6F0F6] text-xs">
                {filteredStudents.length === 0 ? (
                  <tr>
                    <td colSpan={7} className="px-4 py-10 text-center text-slate-500">
                      Belum ada data peserta didik yang cocok dengan filter Tahun Ajaran dan
                      pencarian Anda.
                    </td>
                  </tr>
                ) : (
                  filteredStudents.map((s) => {
                    const gayaBadge = 'bg-[#DCFCE7]/70 text-[#14532D] border-[#BBF7D0]';

                    const katBadge =
                      s.kategoriPendampingan === 'Pendampingan Reguler'
                        ? 'bg-[#DCFCE7]/70 text-[#14532D] border-[#BBF7D0]'
                        : 'bg-[#FDECE6] text-[#9A3412] border-[#F6C8B6]';

                    const statusBadge =
                      s.statusAnalisis === 'Sudah Dianalisis'
                        ? 'bg-[#DCFCE7]/70 text-[#14532D] border-[#BBF7D0]'
                        : 'bg-[#FDECE6] text-[#9A3412] border-[#F6C8B6]';

                    return (
                      <tr key={s.id} className="hover:bg-[#F0F6FA]/75 transition-colors">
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
                        <td className="px-4 py-3">
                          <p className="font-semibold text-slate-800">{s.kelas}</p>
                          <p className="text-[11px] text-slate-500 max-w-[180px] truncate">
                            {s.konsentrasiKeahlian}
                          </p>
                          <p className="text-[10px] font-mono text-slate-400 mt-0.5">
                            {s.tahunAjaranLabel}
                          </p>
                        </td>
                        <td className="px-4 py-3">
                          <span
                            className={`inline-flex rounded-md border px-2 py-0.5 font-semibold ${gayaBadge}`}
                          >
                            {s.gayaBelajar}
                          </span>
                        </td>
                        <td className="px-4 py-3">
                          <span className="inline-flex rounded-md border border-[#F6C8B6] bg-[#FDECE6] px-2 py-0.5 font-semibold text-[#9A3412]">
                            {getShortBmwLabel(s.rencanaBmw)}
                          </span>
                        </td>
                        <td className="px-4 py-3">
                          <span
                            className={`inline-flex rounded-md border px-2 py-0.5 font-semibold ${katBadge}`}
                          >
                            {s.kategoriPendampingan}
                          </span>
                        </td>
                        <td className="px-4 py-3">
                          <span
                            className={`inline-flex rounded-md border px-2 py-0.5 font-semibold ${statusBadge}`}
                          >
                            {s.statusAnalisis}
                          </span>
                        </td>
                        <td className="px-4 py-3 text-right">
                          <div className="inline-flex items-center gap-1.5">
                            <button
                              type="button"
                              onClick={() => openFollowUpModal(s)}
                              className="rounded-lg bg-[#C85A32] px-2.5 py-1.5 text-xs font-semibold text-white hover:bg-[#A94825] whitespace-nowrap transition-colors"
                            >
                              Bagian D
                            </button>
                            <button
                              type="button"
                              onClick={() => {
                                setReportKelas(s.kelas);
                                setReportStudentId(s.id);
                                setActiveTab('laporan');
                              }}
                              className="rounded-lg border border-[#D5E3EC] bg-white px-2.5 py-1.5 text-xs font-semibold text-[#14532D] hover:bg-[#DCFCE7]/50 whitespace-nowrap transition-colors"
                            >
                              PDF
                            </button>
                            <button
                              type="button"
                              onClick={() => handleDeleteStudent(s)}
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
      {/* TAB 4: LAPORAN ADMINISTRASI, PREVIEW & CETAK / UNDUH PDF (A4)       */}
      {/* =================================================================== */}
      {activeTab === 'laporan' && (
        <div className="mt-6 space-y-5">
          {/* Controls Panel */}
          <div className="rounded-2xl border border-[#D5E3EC] bg-white p-5">
            <div className="flex flex-col gap-3.5">
              <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2">
                <div>
                  <h2 className="text-base sm:text-lg font-bold text-[#14532D]">
                    SIAPA DIRIKU? — Laporan Profil Individu Murid (Lampiran B)
                  </h2>
                  <p className="text-xs text-slate-600 mt-0.5">
                    Pilih Tahun Ajaran, peserta didik, dan salah satu dari 5 tema desain laporan
                    (Formal, Colorful Biru, Jurnal Grid Krem, Loker Sekolah Biru, atau Kolase
                    Terracota), lalu unduh PDF 1 halaman A4 atau cetak langsung.
                  </p>
                </div>
                <span className="inline-flex items-center gap-1.5 self-start sm:self-auto rounded-xl bg-[#DCFCE7]/70 border border-[#BBF7D0] px-3 py-1 text-xs font-bold text-[#14532D]">
                  Tema Aktif: {getReportLayoutMeta(reportLayout).label}
                </span>
              </div>

              {/* Bar Pemilih 5 Tema Desain Laporan Profil Individu Murid */}
              <div className="flex flex-wrap items-center gap-1.5 rounded-2xl bg-[#F0F6FA] border border-[#D5E3EC] p-1.5">
                {REPORT_LAYOUT_OPTIONS.map((opt, idx) => {
                  const active = reportLayout === opt.id;
                  return (
                    <button
                      key={opt.id}
                      type="button"
                      onClick={() => setReportLayout(opt.id)}
                      className={`inline-flex flex-1 min-w-[138px] items-center justify-center gap-2 rounded-xl px-3 py-2 text-xs font-semibold transition-all whitespace-nowrap cursor-pointer ${
                        active
                          ? 'bg-[#14532D] text-white shadow-xs ring-2 ring-[#14532D]/15'
                          : 'bg-white/80 text-slate-700 hover:bg-white hover:text-[#14532D]'
                      }`}
                    >
                      <span
                        className="h-2.5 w-2.5 rounded-full shrink-0 border border-white/70"
                        style={{ backgroundColor: opt.badgeColor }}
                      />
                      <span>
                        {idx + 1}. {opt.label}
                      </span>
                    </button>
                  );
                })}
              </div>
            </div>

            <div className="mt-4 pt-4 border-t border-[#E6F0F6] grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-12 gap-3 items-end">
              <div className="lg:col-span-3">
                <label className="block text-xs font-semibold text-slate-700 mb-1">
                  Tahun Ajaran
                </label>
                <select
                  value={selectedYearId}
                  onChange={(e) => handleSelectYear(e.target.value)}
                  className="w-full min-h-[42px] rounded-xl border border-[#D5E3EC] bg-white px-3 text-xs font-semibold text-[#14532D]"
                >
                  {yearFilterOptions.map((yr) => (
                    <option key={yr.id} value={yr.id}>
                      {yr.label}
                      {yr.isActive ? ' (Aktif)' : ' (Arsip)'}
                    </option>
                  ))}
                  <option value="ALL">Semua Tahun Ajaran</option>
                </select>
              </div>

              <div className="lg:col-span-2">
                <label className="block text-xs font-semibold text-slate-700 mb-1">
                  Kelas / Rombel
                </label>
                <select
                  value={reportKelas}
                  onChange={(e) => setReportKelas(e.target.value)}
                  className="w-full min-h-[42px] rounded-xl border border-[#D5E3EC] bg-white px-3 text-sm text-slate-900"
                >
                  <option value="ALL">Semua Kelas</option>
                  {uniqueKelasList.map((k) => (
                    <option key={k} value={k}>
                      {k}
                    </option>
                  ))}
                </select>
              </div>

              <div className="lg:col-span-3">
                <label className="block text-xs font-semibold text-slate-700 mb-1">
                  Nama Peserta Didik
                </label>
                <select
                  value={reportStudentId}
                  onChange={(e) => setReportStudentId(e.target.value)}
                  className="w-full min-h-[42px] rounded-xl border border-[#D5E3EC] bg-white px-3 text-sm text-slate-900"
                >
                  {reportCandidates.length === 0 ? (
                    <option value="">Belum ada siswa pada filter ini</option>
                  ) : (
                    reportCandidates.map((s) => (
                      <option key={s.id} value={s.id}>
                        {s.namaLengkap} — {s.kelas} ({s.nis})
                      </option>
                    ))
                  )}
                </select>
              </div>

              <div className="lg:col-span-2">
                <label className="block text-xs font-semibold text-slate-700 mb-1">
                  Tanggal Tanda Tangan
                </label>
                <input
                  type="date"
                  value={signatureDate}
                  onChange={(e) => setSignatureDate(e.target.value)}
                  className="w-full min-h-[42px] rounded-xl border border-[#D5E3EC] bg-white px-3 text-xs text-slate-900"
                />
              </div>

              <div className="lg:col-span-2 flex items-center gap-1.5">
                <button
                  type="button"
                  disabled={!selectedReportStudent || isExportingPdf}
                  onClick={handleDownloadPdf}
                  className="inline-flex flex-1 min-h-[42px] items-center justify-center gap-1.5 rounded-xl bg-[#C85A32] px-3 py-2 text-xs font-semibold text-white hover:bg-[#A94825] disabled:opacity-50 transition-colors whitespace-nowrap"
                >
                  <Download className="h-4 w-4 shrink-0" />
                  {isExportingPdf ? '...' : 'PDF'}
                </button>
                <button
                  type="button"
                  disabled={!selectedReportStudent || isPrinting}
                  onClick={handlePrint}
                  className="inline-flex min-h-[42px] items-center justify-center gap-1.5 rounded-xl border border-[#D5E3EC] bg-white px-3 py-2 text-xs font-semibold text-[#14532D] hover:bg-[#DCFCE7]/50 disabled:opacity-50 transition-colors whitespace-nowrap"
                >
                  <Printer className="h-4 w-4 shrink-0" />
                  Cetak
                </button>
              </div>
            </div>

            {selectedReportStudent && (
              <p className="mt-2.5 text-xs text-slate-500">
                Tanggal cetak resmi:{' '}
                <strong className="text-[#14532D]">
                  {settings.signatureCity || 'Kota/Kabupaten'}, {formatIndonesianDate(signatureDate)}
                </strong>{' '}
                · Dokumen Tahun Ajaran:{' '}
                <strong className="text-[#14532D]">
                  {selectedReportStudent.tahunAjaranLabel}
                </strong>
              </p>
            )}
          </div>

          {/* Live Document Preview Area (Preserves Admin's A4 PDF Templates) */}
          {selectedReportStudent ? (
            <div className="rounded-2xl border border-[#D5E3EC] bg-[#E3EDF5] p-3 sm:p-6 overflow-x-auto flex justify-center">
              <div className="shadow-xl rounded-sm overflow-hidden bg-white shrink-0">
                <ReportDocument
                  student={selectedReportStudent}
                  settings={settings}
                  layout={reportLayout}
                  signatureDate={signatureDate}
                  guruNameOverride={activeStaff.nama}
                  guruNipOverride={activeStaff.nip}
                />
              </div>
            </div>
          ) : (
            <div className="rounded-2xl border border-dashed border-[#D5E3EC] bg-white p-12 text-center">
              <FileText className="mx-auto h-10 w-10 text-[#14532D]/40" />
              <p className="mt-3 text-sm font-semibold text-[#14532D]">
                Pilih peserta didik untuk menampilkan pratinjau laporan A4
              </p>
            </div>
          )}

          {/* Dedicated Hidden Unscaled Capture Node for 1-Page A4 PDF & Print */}
          {selectedReportStudent && (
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
                ref={exportReportRef}
                student={selectedReportStudent}
                settings={settings}
                layout={reportLayout}
                signatureDate={signatureDate}
                guruNameOverride={activeStaff.nama}
                guruNipOverride={activeStaff.nip}
              />
            </div>
          )}
        </div>
      )}

      {/* =================================================================== */}
      {/* TAB 5: LAPORAN LENGKAP GURU WALI (PERMENDIKDASMEN NO. 11 TH 2025)   */}
      {/* =================================================================== */}
      {activeTab === 'laporanGuruWali' && (
        <GuruWaliLaporanPanel
          settings={settings}
          activeStaff={activeStaff}
          selectedYearId={selectedYearId}
          selectedYearLabel={selectedYearMeta.label}
          activeYearId={activeAcademicYear.id}
          activeYearLabel={activeAcademicYear.label}
          visibleStudents={visibleStudents}
          uniqueKelasList={uniqueKelasList}
          yearRombels={yearRombels}
          mentoringLogs={mentoringLogs}
          semesterReports={semesterReports}
        />
      )}

      {/* =================================================================== */}
      {/* MODAL BAGIAN D: CATATAN ANALISIS & TINDAK LANJUT GURU WALI          */}
      {/* =================================================================== */}
      {editingStudent && (
        <div
          className="fixed inset-0 z-50 flex items-center justify-center bg-[#0F2417]/50 backdrop-blur-[2px] p-4 overflow-y-auto"
          role="dialog"
          aria-modal="true"
        >
          <div className="my-auto w-full max-w-2xl rounded-3xl border border-[#D5E3EC] bg-white shadow-2xl overflow-hidden">
            <div className="flex items-center justify-between px-6 py-4 border-b border-[#E6F0F6] bg-[#F0F6FA]/75">
              <div>
                <h3 className="text-lg font-bold text-[#14532D]">
                  Bagian D: Analisis &amp; Tindak Lanjut Guru Wali
                </h3>
                <p className="text-xs text-slate-600 mt-0.5">
                  {editingStudent.namaLengkap} · {editingStudent.kelas} ·{' '}
                  {editingStudent.tahunAjaranLabel}
                </p>
              </div>
              <button
                type="button"
                onClick={() => setEditingStudent(null)}
                aria-label="Tutup modal"
                className="rounded-lg p-1.5 text-slate-400 hover:bg-white hover:text-[#14532D]"
              >
                <X className="h-5 w-5" />
              </button>
            </div>

            <form
              onSubmit={handleSaveFollowUp}
              className="p-6 space-y-5 max-h-[80vh] overflow-y-auto"
            >
              {/* Mini Student Context Summary */}
              <div className="space-y-3 rounded-2xl border border-[#D5E3EC] bg-[#F0F6FA] p-4 text-xs">
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                  <div>
                    <span className="font-semibold text-[#14532D]">Kekuatan: </span>
                    <span className="text-slate-700">
                      {editingStudent.mapelDiminati || '-'} ({editingStudent.hobiKeterampilan || '-'})
                    </span>
                  </div>
                  <div>
                    <span className="font-semibold text-[#9A3412]">Kendala Belajar: </span>
                    <span className="text-slate-700">
                      {editingStudent.mapelSulit || '-'}{' '}
                      {editingStudent.kendalaMapelSulit
                        ? `(${editingStudent.kendalaMapelSulit})`
                        : ''}
                    </span>
                  </div>
                </div>

                {/* Detail Cita-Cita yang Ingin Diraih */}
                <div className="pt-2.5 border-t border-[#D5E3EC]/80">
                  <p className="font-semibold text-[#14532D] mb-0.5">
                    Cita-Cita yang Ingin Diraih:
                  </p>
                  <p className="text-slate-700 leading-relaxed whitespace-pre-wrap">
                    {editingStudent.citaCita?.trim() || '-'}
                  </p>
                </div>

                {/* Detail Hambatan Cita-Cita */}
                <div className="pt-2.5 border-t border-[#D5E3EC]/80">
                  <p className="font-semibold text-[#14532D] mb-1">
                    Hambatan Mencapai Cita-Cita ({getShortBmwLabel(editingStudent.rencanaBmw)}):
                  </p>
                  {(() => {
                    const activeHambatan = getActiveHambatanList(editingStudent.hambatanCitaCita);
                    if (activeHambatan.length === 0) {
                      return (
                        <p className="text-slate-600">
                          Tidak ada hambatan yang dilaporkan siswa.
                        </p>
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

                {/* Detail Refleksi Karakter & Sosial-Emosional Siswa */}
                <div className="pt-2.5 border-t border-[#D5E3EC]/80 space-y-2">
                  <p className="font-semibold text-[#14532D]">
                    Refleksi Karakter &amp; Sosial-Emosional Siswa:
                  </p>
                  <div className="grid grid-cols-1 sm:grid-cols-3 gap-1.5">
                    {KARAKTER_SOSIAL_EMOSIONAL_LIST.map((item) => {
                      const val = editingStudent.karakterSosialEmosional?.[item.key];
                      const isAttention = val === 'Perlu Pendampingan / Jarang';
                      return (
                        <div
                          key={item.key}
                          className="flex items-center justify-between gap-2 rounded-lg border border-[#D5E3EC] bg-white px-2.5 py-1.5"
                        >
                          <span className="font-medium text-slate-700">{item.shortLabel}</span>
                          <span
                            className={`rounded-md px-2 py-0.5 text-[10px] font-bold whitespace-nowrap ${
                              isAttention
                                ? 'bg-rose-50 text-rose-800 border border-rose-200'
                                : val === 'Sangat Sesuai / Sering'
                                  ? 'bg-[#DCFCE7] text-[#14532D] border border-[#BBF7D0]'
                                  : 'bg-[#FDECE6] text-[#9A3412] border border-[#F6C8B6]'
                            }`}
                          >
                            {val ? getShortSkalaRefleksi(val) : 'Belum diisi'}
                          </span>
                        </div>
                      );
                    })}
                  </div>
                  <div className="rounded-lg border border-[#D5E3EC] bg-white px-3 py-2">
                    <p className="text-[11px] font-semibold text-[#14532D]">
                      d. Refleksi Diri Siswa
                    </p>
                    <p className="mt-0.5 text-slate-700 leading-relaxed whitespace-pre-wrap">
                      {editingStudent.karakterSosialEmosional?.refleksiDiri?.trim() ||
                        'Belum diisi oleh siswa.'}
                    </p>
                  </div>
                </div>
              </div>

              {/* Kategori Pendampingan */}
              <div>
                <label className="block text-sm font-semibold text-slate-800 mb-2">
                  Kategori Pendampingan
                </label>
                <div className="grid grid-cols-1 sm:grid-cols-3 gap-2.5">
                  {KATEGORI_PENDAMPINGAN_OPTIONS.map((kat) => {
                    const active = modalKategori === kat;
                    return (
                      <button
                        key={kat}
                        type="button"
                        onClick={() => setModalKategori(kat)}
                        className={`rounded-xl border px-3 py-2.5 text-xs font-semibold text-left transition-colors ${
                          active
                            ? 'border-[#14532D] bg-[#DCFCE7]/65 text-[#14532D]'
                            : 'border-[#D5E3EC] bg-white text-slate-700 hover:bg-[#F0F6FA]'
                        }`}
                      >
                        {kat}
                      </button>
                    );
                  })}
                </div>
              </div>

              {/* Aspek Karakter & Sikap */}
              <div>
                <label className="block text-sm font-semibold text-slate-800 mb-2">
                  Penilaian Aspek Karakter &amp; Sikap
                </label>
                <div className="space-y-2 rounded-xl border border-[#D5E3EC] p-3.5">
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
                      className="flex flex-col sm:flex-row sm:items-center justify-between gap-2 py-1"
                    >
                      <span className="text-xs font-medium text-slate-700">{label}</span>
                      <div className="inline-flex rounded-lg bg-[#F0F6FA] border border-[#D5E3EC] p-0.5 self-start sm:self-auto">
                        {(['Baik', 'Cukup', 'Bimbingan'] as LevelKarakter[]).map((lvl) => (
                          <button
                            key={lvl}
                            type="button"
                            onClick={() =>
                              setModalKarakter((prev) => ({ ...prev, [field]: lvl }))
                            }
                            className={`rounded-md px-3 py-1 text-xs font-semibold transition-colors ${
                              modalKarakter[field] === lvl
                                ? 'bg-white text-[#14532D] shadow-xs'
                                : 'text-slate-600 hover:text-[#14532D]'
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

              {/* Catatan Tindak Lanjut */}
              <div>
                <div className="flex items-center justify-between mb-1.5">
                  <label className="text-sm font-semibold text-slate-800">
                    Catatan Rencana Tindak Lanjut Guru Wali
                  </label>
                </div>
                <div className="mb-2 flex flex-wrap gap-1.5">
                  {REKOMENDASI_TEMPLATES.map((tpl, i) => (
                    <button
                      key={i}
                      type="button"
                      onClick={() => setModalCatatan(tpl)}
                      className="rounded-lg border border-[#F6C8B6] bg-[#FDECE6] px-2.5 py-1 text-[11px] font-semibold text-[#9A3412] hover:bg-[#F6C8B6]/60 transition-colors"
                    >
                      Gunakan Template {i + 1}
                    </button>
                  ))}
                </div>
                <textarea
                  rows={4}
                  value={modalCatatan}
                  onChange={(e) => setModalCatatan(e.target.value)}
                  placeholder="Tuliskan rencana pendampingan akademik, penguatan karakter, atau tindak lanjut bersama orang tua..."
                  className="w-full rounded-xl border border-[#D5E3EC] bg-[#F0F6FA]/60 px-3.5 py-2.5 text-sm text-slate-900 focus:border-[#14532D] focus:bg-white focus:outline-none focus:ring-4 focus:ring-[#14532D]/10"
                />
              </div>

              <div className="flex items-center justify-end gap-3 pt-2 border-t border-[#E6F0F6]">
                <button
                  type="button"
                  onClick={() => setEditingStudent(null)}
                  className="rounded-xl border border-[#D5E3EC] px-4 py-2.5 text-sm font-semibold text-slate-700 hover:bg-[#F0F6FA]"
                >
                  Batal
                </button>
                <button
                  type="submit"
                  disabled={savingFollowUp}
                  className="inline-flex items-center gap-2 rounded-xl bg-[#C85A32] px-5 py-2.5 text-sm font-semibold text-white hover:bg-[#A94825] disabled:opacity-60 transition-colors"
                >
                  <CheckCircle2 className="h-4 w-4" />
                  {savingFollowUp ? 'Menyimpan...' : 'Simpan Analisis Bagian D'}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
}
