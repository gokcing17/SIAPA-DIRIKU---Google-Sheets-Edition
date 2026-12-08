import React, { useEffect, useMemo, useRef, useState } from 'react';
import {
  Award,
  CheckCircle2,
  ClipboardCheck,
  Clock,
  Download,
  Eye,
  FileCheck2,
  FileText,
  Printer,
  Search,
  ShieldAlert,
  ShieldCheck,
  Users,
  X,
} from 'lucide-react';
import {
  formatIndonesianDateSlash,
  formatSentenceCaseLive,
  getShortBmwLabel,
  getTodayIsoLocal,
  makeSemesterReportDocId,
  removeWhiteBackgroundFromImageUrl,
  toSentenceCase,
  type AcademicYear,
  type AppUser,
  type MentoringLog,
  type RombelItem,
  type SchoolSettings,
  type SemesterReport,
  type SemesterType,
  type StudentProfile,
} from '../types';
import {
  approveSemesterReport,
  subscribeMentoringLogs,
  subscribeSemesterReports,
  subscribeStudents,
  subscribeUsers,
} from '../services/googleSheetsService';
import { exportGuruWaliBundleToWord, printGuruWaliBundleA4 } from '../utils/exportBundleDoc';
import { GuruWaliBundleDocument } from './GuruWaliBundleDocument';
import {
  SupervisiRekapPrintDocument,
  type GuruSupervisionRow,
  type SupervisionStatusLabel,
} from './SupervisiRekapPrintDocument';
import { IndonesianDateInput } from './IndonesianDateInput';
import { useToast } from './ToastProvider';

interface MonitoringKepalaSekolahPanelProps {
  settings: SchoolSettings;
  academicYears: AcademicYear[];
  activeAcademicYear: AcademicYear;
  rombels: RombelItem[];
  supervisorLabel?: string;
  isStandaloneMode?: boolean;
}

interface GuruBundleComputed {
  row: GuruSupervisionRow;
  guruUser: AppUser;
  students: StudentProfile[];
  logs: MentoringLog[];
  semesterReport: SemesterReport | null;
}

const INPUT_CLASS =
  'w-full min-h-[42px] rounded-xl border border-[#D5E3EC] bg-[#F0F6FA]/60 px-3.5 py-2 text-sm text-slate-900 placeholder:text-slate-400 focus:border-[#14532D] focus:bg-white focus:outline-none focus:ring-4 focus:ring-[#14532D]/10 transition-all';

function getStatusBadgeStyle(status: SupervisionStatusLabel): string {
  switch (status) {
    case 'Disahkan Kepala Sekolah':
      return 'border-[#BBF7D0] bg-[#DCFCE7] text-[#14532D]';
    case 'Menunggu Pengesahan':
      return 'border-[#F6C8B6] bg-[#FDECE6] text-[#9A3412]';
    case 'Proses Bimbingan':
      return 'border-[#BFDBFE] bg-[#EFF6FF] text-[#1E40AF]';
    default:
      return 'border-slate-200 bg-slate-100 text-slate-600';
  }
}

export function MonitoringKepalaSekolahPanel({
  settings,
  academicYears,
  activeAcademicYear,
  rombels,
  supervisorLabel = 'Kepala Sekolah',
  isStandaloneMode = false,
}: MonitoringKepalaSekolahPanelProps) {
  const { showToast, confirm } = useToast();

  // Live Google Sheets read subscriptions (Read-Only for Student, User, and Log collections)
  const [users, setUsers] = useState<AppUser[]>([]);
  const [students, setStudents] = useState<StudentProfile[]>([]);
  const [mentoringLogs, setMentoringLogs] = useState<MentoringLog[]>([]);
  const [semesterReports, setSemesterReports] = useState<SemesterReport[]>([]);
  const [loadingData, setLoadingData] = useState(true);

  useEffect(() => {
    setLoadingData(true);
    let settled = 0;
    const markSettled = () => {
      settled += 1;
      if (settled >= 2) {
        setLoadingData(false);
      }
    };

    const unsubUsers = subscribeUsers(
      (list) => {
        setUsers(list);
        markSettled();
      },
      (err) => {
        markSettled();
        showToast('error', 'Gagal memuat daftar Guru Wali', err.message);
      }
    );
    const unsubStudents = subscribeStudents(
      (list) => {
        setStudents(list);
        markSettled();
      },
      (err) => {
        markSettled();
        showToast('error', 'Gagal memuat profil murid', err.message);
      }
    );
    const unsubLogs = subscribeMentoringLogs(
      (list) => setMentoringLogs(list),
      (err) => showToast('error', 'Gagal memuat log pertemuan', err.message)
    );
    const unsubReports = subscribeSemesterReports(
      (list) => setSemesterReports(list),
      (err) => showToast('error', 'Gagal memuat laporan semester', err.message)
    );

    return () => {
      unsubUsers();
      unsubStudents();
      unsubLogs();
      unsubReports();
    };
  }, [showToast]);

  // Academic Year & Semester Filter (defaults to Active Academic Year)
  const [selectedYearId, setSelectedYearId] = useState<string>(activeAcademicYear.id);
  const [searchQuery, setSearchQuery] = useState('');
  const [statusFilter, setStatusFilter] = useState<'ALL' | SupervisionStatusLabel>('ALL');

  useEffect(() => {
    const exists = academicYears.some((y) => y.id === selectedYearId);
    if (!exists && activeAcademicYear.id) {
      setSelectedYearId(activeAcademicYear.id);
    }
  }, [academicYears, selectedYearId, activeAcademicYear.id]);

  const selectedYearMeta = useMemo(() => {
    return (
      academicYears.find((y) => y.id === selectedYearId) ||
      activeAcademicYear
    );
  }, [academicYears, selectedYearId, activeAcademicYear]);

  const selectedSemester: SemesterType = useMemo(() => {
    return selectedYearMeta.semester === 'Genap' ||
      selectedYearMeta.label.toLowerCase().includes('genap')
      ? 'Genap'
      : 'Ganjil';
  }, [selectedYearMeta]);

  // Clean logo URL for printable PDF recap
  const [cleanedLogoUrl, setCleanedLogoUrl] = useState(settings.logoUrl || '');
  useEffect(() => {
    let active = true;
    const src = (settings.logoUrl || '').trim();
    if (!src) {
      setCleanedLogoUrl('');
      return;
    }
    setCleanedLogoUrl(src);
    removeWhiteBackgroundFromImageUrl(src, 250)
      .then((res) => {
        if (active && res.dataUrl) {
          setCleanedLogoUrl(res.dataUrl);
        }
      })
      .catch(() => {
        // fallback to original URL
      });
    return () => {
      active = false;
    };
  }, [settings.logoUrl]);

  // Filter data by selected Academic Year
  const yearRombels = useMemo(() => {
    return rombels.filter(
      (r) => (r.tahunAjaranId || activeAcademicYear.id) === selectedYearMeta.id && r.isActive
    );
  }, [rombels, selectedYearMeta.id, activeAcademicYear.id]);

  const yearStudents = useMemo(() => {
    return students.filter(
      (s) => (s.tahunAjaranId || activeAcademicYear.id) === selectedYearMeta.id
    );
  }, [students, selectedYearMeta.id, activeAcademicYear.id]);

  const yearLogs = useMemo(() => {
    return mentoringLogs.filter(
      (l) => (l.tahunAjaranId || activeAcademicYear.id) === selectedYearMeta.id
    );
  }, [mentoringLogs, selectedYearMeta.id, activeAcademicYear.id]);

  const yearReports = useMemo(() => {
    return semesterReports.filter(
      (r) =>
        (r.tahunAjaranId || activeAcademicYear.id) === selectedYearMeta.id &&
        r.semester === selectedSemester
    );
  }, [semesterReports, selectedYearMeta.id, selectedSemester, activeAcademicYear.id]);

  // List of registered Guru Wali
  const guruWaliUsers = useMemo(() => {
    return users
      .filter((u) => u.role === 'guru')
      .sort((a, b) => a.nama.localeCompare(b.nama));
  }, [users]);

  // Compute per-Guru Wali monitoring rows
  const guruComputedList = useMemo<GuruBundleComputed[]>(() => {
    return guruWaliUsers.map((guru) => {
      const plottedRombelsFromMaster = yearRombels
        .filter((r) => r.guruWaliId === guru.id)
        .map((r) => r.namaKelas);

      const mergedRombels = Array.from(
        new Set([
          ...plottedRombelsFromMaster,
          ...(selectedYearMeta.id === activeAcademicYear.id ? guru.rombels || [] : []),
        ])
      ).filter(Boolean);

      const mergedRombelSet = new Set(mergedRombels);
      const guruStudents = yearStudents.filter((s) => {
        if (s.guruWaliId === guru.id) return true;
        if (!s.guruWaliId && mergedRombelSet.has(s.kelas)) return true;
        return false;
      });

      const analyzedCount = guruStudents.filter(
        (s) => s.statusAnalisis === 'Sudah Dianalisis'
      ).length;

      const guruLogs = yearLogs.filter((l) => l.guruWaliId === guru.id);
      const individuLogs = guruLogs.filter((l) => l.formatPertemuan === 'Individu').length;
      const kelompokLogs = guruLogs.filter((l) => l.formatPertemuan === 'Kelompok').length;
      const hadirCount = guruLogs.filter((l) => l.statusKehadiran === 'Hadir').length;

      const lastActivityDate = guruLogs.reduce((latest, log) => {
        const d = log.tanggalPertemuan || '';
        return d > latest ? d : latest;
      }, '');

      const expectedReportId = makeSemesterReportDocId(
        selectedYearMeta.id,
        guru.id,
        selectedSemester
      );
      const semesterReport =
        yearReports.find((r) => r.id === expectedReportId) ||
        yearReports.find((r) => r.guruWaliId === guru.id) ||
        null;

      const hasSubmittedReport = Boolean(
        semesterReport &&
          (semesterReport.ringkasanTemuanUmum?.trim() ||
            semesterReport.rekomendasiTindakLanjut?.trim())
      );

      let status: SupervisionStatusLabel = 'Belum Ada Log';
      if (semesterReport?.approved) {
        status = 'Disahkan Kepala Sekolah';
      } else if (hasSubmittedReport) {
        status = 'Menunggu Pengesahan';
      } else if (guruLogs.length > 0 || guruStudents.length > 0) {
        status = 'Proses Bimbingan';
      }

      return {
        guruUser: guru,
        students: guruStudents,
        logs: guruLogs,
        semesterReport,
        row: {
          guruId: guru.id,
          nama: guru.nama,
          nip: guru.nip || '',
          rombels: mergedRombels,
          studentCount: guruStudents.length,
          analyzedCount,
          totalLogs: guruLogs.length,
          individuLogs,
          kelompokLogs,
          hadirCount,
          lastActivityDate,
          status,
          approvedAt: semesterReport?.approvedAt || '',
          supervisionNote: semesterReport?.supervisionNote || '',
        },
      };
    });
  }, [
    guruWaliUsers,
    yearRombels,
    yearStudents,
    yearLogs,
    yearReports,
    selectedYearMeta.id,
    activeAcademicYear.id,
    selectedSemester,
  ]);

  // School-wide 4 KPI Summary Cards
  const schoolSummary = useMemo(() => {
    const totalGuruWali = guruWaliUsers.length;
    const plottedRombelsCount = yearRombels.filter((r) => Boolean(r.guruWaliId)).length;
    const totalYearRombels = yearRombels.length;

    const studentKelasSet = new Set(yearStudents.map((s) => s.kelas).filter(Boolean));
    const coveredRombelsCount = yearRombels.filter((r) => studentKelasSet.has(r.namaKelas)).length;
    const rombelCoveragePct =
      totalYearRombels > 0 ? Math.round((coveredRombelsCount / totalYearRombels) * 100) : 0;
    const analyzedStudentsCount = yearStudents.filter(
      (s) => s.statusAnalisis === 'Sudah Dianalisis'
    ).length;
    const analyzedPct =
      yearStudents.length > 0
        ? Math.round((analyzedStudentsCount / yearStudents.length) * 100)
        : 0;

    const totalSessions = yearLogs.length;
    const totalIndividu = yearLogs.filter((l) => l.formatPertemuan === 'Individu').length;
    const totalKelompok = yearLogs.filter((l) => l.formatPertemuan === 'Kelompok').length;
    const totalHadir = yearLogs.filter((l) => l.statusKehadiran === 'Hadir').length;
    const attendancePct =
      totalSessions > 0 ? Math.round((totalHadir / totalSessions) * 100) : 0;

    const submittedReportsCount = guruComputedList.filter(
      (g) =>
        g.row.status === 'Menunggu Pengesahan' || g.row.status === 'Disahkan Kepala Sekolah'
    ).length;
    const approvedReportsCount = guruComputedList.filter(
      (g) => g.row.status === 'Disahkan Kepala Sekolah'
    ).length;
    const waitingReportsCount = guruComputedList.filter(
      (g) => g.row.status === 'Menunggu Pengesahan'
    ).length;

    return {
      totalGuruWali,
      plottedRombelsCount,
      totalYearRombels,
      totalStudentsFilled: yearStudents.length,
      coveredRombelsCount,
      rombelCoveragePct,
      analyzedStudentsCount,
      analyzedPct,
      totalSessions,
      totalIndividu,
      totalKelompok,
      attendancePct,
      submittedReportsCount,
      approvedReportsCount,
      waitingReportsCount,
    };
  }, [guruWaliUsers, yearRombels, yearStudents, yearLogs, guruComputedList]);

  // Filtered table rows
  const filteredComputedList = useMemo(() => {
    const q = searchQuery.trim().toLowerCase();
    return guruComputedList.filter(({ row }) => {
      const matchStatus = statusFilter === 'ALL' || row.status === statusFilter;
      if (!matchStatus) return false;
      if (!q) return true;
      return (
        row.nama.toLowerCase().includes(q) ||
        row.nip.toLowerCase().includes(q) ||
        row.rombels.some((r) => r.toLowerCase().includes(q))
      );
    });
  }, [guruComputedList, searchQuery, statusFilter]);

  // =========================================================================
  // MODAL 1: TINJAU & SAHKAN LAPORAN GURU WALI
  // =========================================================================
  const [reviewGuruId, setReviewGuruId] = useState<string | null>(null);
  const activeReviewTarget = useMemo(() => {
    if (!reviewGuruId) return null;
    return guruComputedList.find((g) => g.guruUser.id === reviewGuruId) || null;
  }, [guruComputedList, reviewGuruId]);

  const [supervisionNoteInput, setSupervisionNoteInput] = useState('');
  const [approvedAtInput, setApprovedAtInput] = useState(() => getTodayIsoLocal());
  const [approvedByInput, setApprovedByInput] = useState(
    settings.headmasterName?.trim() || supervisorLabel || 'Kepala Sekolah'
  );
  const [approvedByNipInput, setApprovedByNipInput] = useState(
    settings.headmasterNip?.trim() || ''
  );
  const [savingApproval, setSavingApproval] = useState(false);

  const openReviewModal = (target: GuruBundleComputed) => {
    setReviewGuruId(target.guruUser.id);
    setSupervisionNoteInput(target.semesterReport?.supervisionNote || '');
    setApprovedAtInput(target.semesterReport?.approvedAt || getTodayIsoLocal());
    setApprovedByInput(
      target.semesterReport?.approvedBy?.trim() ||
        settings.headmasterName?.trim() ||
        'Kepala Sekolah'
    );
    setApprovedByNipInput(
      target.semesterReport?.approvedByNip?.trim() || settings.headmasterNip?.trim() || ''
    );
  };

  const handleApproveReport = async (approveState: boolean) => {
    if (!activeReviewTarget?.semesterReport) {
      showToast(
        'warning',
        'Laporan Semester belum tersedia',
        'Guru Wali belum menyimpan Ringkasan Temuan & Rekomendasi Lampiran D untuk semester ini.'
      );
      return;
    }

    if (!approveState) {
      const ok = await confirm({
        title: 'Batalkan Pengesahan Laporan?',
        message: `Status pengesahan laporan ${activeReviewTarget.guruUser.nama} akan dikembalikan ke "Menunggu Pengesahan".`,
        confirmLabel: 'Batalkan Pengesahan',
        danger: true,
      });
      if (!ok) return;
    }

    setSavingApproval(true);
    try {
      await approveSemesterReport({
        reportId: activeReviewTarget.semesterReport.id,
        approved: approveState,
        approvedAt: approvedAtInput || getTodayIsoLocal(),
        approvedBy: approvedByInput.trim() || 'Kepala Sekolah',
        approvedByNip: approvedByNipInput.trim(),
        supervisionNote: toSentenceCase(supervisionNoteInput),
      });
      showToast(
        'success',
        approveState
          ? 'Laporan Semester berhasil disahkan'
          : 'Status pengesahan diperbarui',
        approveState
          ? `Laporan ${activeReviewTarget.guruUser.nama} kini berstatus Disahkan Kepala Sekolah dan stempel pengesahan otomatis muncul pada cetakan PDF/Word.`
          : `Pengesahan untuk ${activeReviewTarget.guruUser.nama} dibatalkan.`
      );
      setReviewGuruId(null);
    } catch (err) {
      showToast(
        'error',
        'Gagal menyimpan pengesahan',
        err instanceof Error ? err.message : ''
      );
    } finally {
      setSavingApproval(false);
    }
  };

  // =========================================================================
  // MODAL 2: PRATINJAU BUNDEL LENGKAP GURU WALI (READ-ONLY + CETAK/WORD)
  // =========================================================================
  const [previewGuruId, setPreviewGuruId] = useState<string | null>(null);
  const activePreviewTarget = useMemo(() => {
    if (!previewGuruId) return null;
    return guruComputedList.find((g) => g.guruUser.id === previewGuruId) || null;
  }, [guruComputedList, previewGuruId]);

  const previewBundleRef = useRef<HTMLDivElement | null>(null);
  const [printingGuruBundle, setPrintingGuruBundle] = useState(false);
  const [exportingGuruWord, setExportingGuruWord] = useState(false);

  const handlePrintPreviewBundle = async () => {
    if (!previewBundleRef.current || !activePreviewTarget) return;
    setPrintingGuruBundle(true);
    try {
      const safeName = activePreviewTarget.guruUser.nama.replace(/[^a-zA-Z0-9]+/g, '_');
      await printGuruWaliBundleA4(
        previewBundleRef.current,
        `Laporan_Guru_Wali_${safeName}_${selectedSemester}`
      );
    } catch (err) {
      showToast('error', 'Gagal menyiapkan PDF bundel', err instanceof Error ? err.message : '');
    } finally {
      setPrintingGuruBundle(false);
    }
  };

  const handleWordPreviewBundle = async () => {
    if (!previewBundleRef.current || !activePreviewTarget) return;
    setExportingGuruWord(true);
    try {
      const safeName = activePreviewTarget.guruUser.nama.replace(/[^a-zA-Z0-9]+/g, '_');
      await exportGuruWaliBundleToWord(
        previewBundleRef.current,
        `Laporan_Guru_Wali_${safeName}_${selectedSemester}`
      );
      showToast('success', 'Dokumen Word (.doc) berhasil diunduh');
    } catch (err) {
      showToast('error', 'Gagal mengunduh Word', err instanceof Error ? err.message : '');
    } finally {
      setExportingGuruWord(false);
    }
  };

  // =========================================================================
  // EKSPOR REKAPITULASI SUPERVISI SEKOLAH (PDF A4)
  // =========================================================================
  const rekapPrintRef = useRef<HTMLDivElement | null>(null);
  const [printingRekap, setPrintingRekap] = useState(false);

  const handlePrintSchoolSupervisionRecap = async () => {
    if (!rekapPrintRef.current) return;
    setPrintingRekap(true);
    try {
      const safeYear = selectedYearMeta.label.replace(/[^a-zA-Z0-9]+/g, '_');
      await printGuruWaliBundleA4(
        rekapPrintRef.current,
        `Rekap_Supervisi_Kepala_Sekolah_${safeYear}`
      );
    } catch (err) {
      showToast(
        'error',
        'Gagal mencetak Rekap Supervisi',
        err instanceof Error ? err.message : ''
      );
    } finally {
      setPrintingRekap(false);
    }
  };

  return (
    <div className={isStandaloneMode ? '' : 'mt-6'}>
      <div className="space-y-6">
        {/* Header Monitoring & Kontrol Tahun + Tombol Cetak Rekap A4 */}
        <div className="rounded-2xl border border-[#D5E3EC] bg-white p-5 sm:p-6">
          <div className="flex flex-col lg:flex-row lg:items-center lg:justify-between gap-4">
            <div>
              <p className="text-xs font-semibold text-[#C85A32]">
                Supervisi Permendikdasmen No. 11 Tahun 2025 · Tampilan Read-Only &amp; Pengesahan
              </p>
              <h2 className="mt-1 font-display text-xl sm:text-2xl font-bold text-[#14532D] [text-wrap:balance]">
                Monitoring &amp; Supervisi Kepala Sekolah
              </h2>
              <p className="mt-1 text-xs sm:text-sm text-slate-600">
                Pantau progres asesmen murid, intensitas pendampingan Guru Wali, dan berikan
                pengesahan resmi pada laporan semester tanpa mengubah catatan Guru Wali.
              </p>
            </div>

            <div className="flex flex-wrap items-center gap-2.5 shrink-0">
              <div>
                <label className="sr-only" htmlFor="supervisi-year-select">
                  Tahun Ajaran &amp; Semester
                </label>
                <select
                  id="supervisi-year-select"
                  value={selectedYearMeta.id}
                  onChange={(e) => setSelectedYearId(e.target.value)}
                  className="min-h-[42px] rounded-xl border border-[#D5E3EC] bg-[#F0F6FA]/70 px-3.5 text-xs sm:text-sm font-semibold text-[#14532D] focus:border-[#14532D] focus:outline-none"
                >
                  {academicYears.map((y) => (
                    <option key={y.id} value={y.id}>
                      {y.label} {y.isActive ? '(Aktif)' : '(Arsip)'}
                    </option>
                  ))}
                </select>
              </div>

              <button
                type="button"
                disabled={printingRekap || loadingData}
                onClick={handlePrintSchoolSupervisionRecap}
                className="inline-flex min-h-[42px] items-center justify-center gap-2 rounded-xl bg-[#C85A32] px-4 py-2 text-xs sm:text-sm font-semibold text-white hover:bg-[#A94825] disabled:opacity-60 transition-colors whitespace-nowrap shrink-0 cursor-pointer"
              >
                <Printer className="h-4 w-4 shrink-0" />
                {printingRekap
                  ? 'Menyiapkan PDF A4...'
                  : 'Cetak / Unduh Rekap Supervisi Sekolah (PDF A4)'}
              </button>
            </div>
          </div>

          {/* 4 Kartu Rekapitulasi Tingkat Sekolah */}
          <div className="mt-5 pt-5 border-t border-[#E6F0F6] grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-3.5">
            <div className="rounded-xl border border-[#D5E3EC] bg-[#F0F6FA]/60 p-4">
              <div className="flex items-center justify-between gap-2">
                <p className="text-xs font-semibold text-slate-600">
                  Guru Wali &amp; Rombel Terbimbing
                </p>
                <Users className="h-4 w-4 text-[#14532D] shrink-0" />
              </div>
              <p className="mt-2 font-mono text-2xl font-bold text-[#14532D] tabular-nums">
                {schoolSummary.totalGuruWali} Guru · {schoolSummary.plottedRombelsCount} Rombel
              </p>
              <p className="mt-1 text-xs text-slate-600 tabular-nums">
                Dari {schoolSummary.totalYearRombels} rombel aktif di {selectedYearMeta.label}
              </p>
            </div>

            <div className="rounded-xl border border-[#D5E3EC] bg-[#F0F6FA]/60 p-4">
              <div className="flex items-center justify-between gap-2">
                <p className="text-xs font-semibold text-slate-600">
                  Keterisian Asesmen Murid
                </p>
                <ClipboardCheck className="h-4 w-4 text-[#14532D] shrink-0" />
              </div>
              <p className="mt-2 font-mono text-2xl font-bold text-[#14532D] tabular-nums">
                {schoolSummary.totalStudentsFilled} Murid{' '}
                <span className="text-base font-semibold text-[#C85A32]">
                  ({schoolSummary.rombelCoveragePct}%)
                </span>
              </p>
              <p className="mt-1 text-xs text-slate-600 tabular-nums">
                {schoolSummary.coveredRombelsCount}/{schoolSummary.totalYearRombels} rombel terisi ·{' '}
                {schoolSummary.analyzedPct}% dianalisis
              </p>
            </div>

            <div className="rounded-xl border border-[#D5E3EC] bg-[#F0F6FA]/60 p-4">
              <div className="flex items-center justify-between gap-2">
                <p className="text-xs font-semibold text-slate-600">Total Sesi Pendampingan</p>
                <FileText className="h-4 w-4 text-[#C85A32] shrink-0" />
              </div>
              <p className="mt-2 font-mono text-2xl font-bold text-[#C85A32] tabular-nums">
                {schoolSummary.totalSessions} Sesi
              </p>
              <p className="mt-1 text-xs text-slate-600 tabular-nums">
                {schoolSummary.totalIndividu} Individu · {schoolSummary.totalKelompok} Kelompok ·{' '}
                {schoolSummary.attendancePct}% hadir
              </p>
            </div>

            <div className="rounded-xl border border-[#BBF7D0] bg-[#DCFCE7]/45 p-4">
              <div className="flex items-center justify-between gap-2">
                <p className="text-xs font-semibold text-[#14532D]">Status Laporan Semester</p>
                <Award className="h-4 w-4 text-[#14532D] shrink-0" />
              </div>
              <p className="mt-2 font-mono text-2xl font-bold text-[#14532D] tabular-nums">
                {schoolSummary.approvedReportsCount} Disahkan / {schoolSummary.submittedReportsCount}{' '}
                Masuk
              </p>
              <p className="mt-1 text-xs text-[#166534] tabular-nums">
                {schoolSummary.waitingReportsCount} menunggu pengesahan · dari{' '}
                {schoolSummary.totalGuruWali} Guru Wali
              </p>
            </div>
          </div>
        </div>

        {/* Filter Bar + Tabel Progres & Status Per Guru Wali */}
        <div className="rounded-2xl border border-[#D5E3EC] bg-white overflow-hidden">
          <div className="p-5 border-b border-[#E6F0F6] flex flex-col lg:flex-row lg:items-center lg:justify-between gap-3">
            <div>
              <h3 className="text-base font-bold text-[#14532D]">
                Progres &amp; Status Pelaporan Per Guru Wali ({filteredComputedList.length})
              </h3>
              <p className="text-xs text-slate-500 mt-0.5">
                Menampilkan kinerja bimbingan pada {selectedYearMeta.label}.
              </p>
            </div>

            <div className="flex flex-col sm:flex-row items-stretch sm:items-center gap-2.5">
              <div className="relative">
                <Search className="h-4 w-4 text-slate-400 absolute left-3 top-1/2 -translate-y-1/2 pointer-events-none" />
                <input
                  type="text"
                  value={searchQuery}
                  onChange={(e) => setSearchQuery(e.target.value)}
                  placeholder="Cari nama Guru, NIP, atau rombel..."
                  className="min-h-[40px] w-full sm:w-64 rounded-xl border border-[#D5E3EC] bg-[#F0F6FA]/60 pl-9 pr-3 text-xs text-slate-900 placeholder:text-slate-400 focus:border-[#14532D] focus:bg-white focus:outline-none"
                />
              </div>

              <select
                value={statusFilter}
                onChange={(e) =>
                  setStatusFilter(e.target.value as 'ALL' | SupervisionStatusLabel)
                }
                aria-label="Filter status laporan"
                className="min-h-[40px] rounded-xl border border-[#D5E3EC] bg-[#F0F6FA]/60 px-3 text-xs font-semibold text-[#14532D] focus:border-[#14532D] focus:outline-none"
              >
                <option value="ALL">Semua Status Laporan</option>
                <option value="Menunggu Pengesahan">Menunggu Pengesahan</option>
                <option value="Disahkan Kepala Sekolah">Disahkan Kepala Sekolah</option>
                <option value="Proses Bimbingan">Proses Bimbingan</option>
                <option value="Belum Ada Log">Belum Ada Log</option>
              </select>
            </div>
          </div>

          <div className="overflow-x-auto">
            <table className="w-full text-left border-collapse">
              <thead>
                <tr className="bg-[#F0F6FA] border-b border-[#D5E3EC] text-[11px] font-bold uppercase tracking-wider text-[#14532D]">
                  <th className="px-4 py-3">Guru Wali &amp; NIP</th>
                  <th className="px-4 py-3">Rombel Bimbingan</th>
                  <th className="px-4 py-3 text-right">Murid Bimbingan</th>
                  <th className="px-4 py-3">Pertemuan &amp; Aktivitas Terakhir</th>
                  <th className="px-4 py-3">Status Laporan Semester</th>
                  <th className="px-4 py-3 text-right">Aksi Supervisi</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-[#E6F0F6] text-xs sm:text-sm">
                {loadingData ? (
                  Array.from({ length: 4 }).map((_, i) => (
                    <tr key={i}>
                      <td colSpan={6} className="px-4 py-4">
                        <div className="h-5 w-full animate-pulse rounded bg-[#F0F6FA]" />
                      </td>
                    </tr>
                  ))
                ) : filteredComputedList.length === 0 ? (
                  <tr>
                    <td colSpan={6} className="px-4 py-12 text-center text-slate-500">
                      {guruWaliUsers.length === 0
                        ? 'Belum ada akun Guru Wali yang terdaftar di sistem.'
                        : 'Tidak ada Guru Wali yang sesuai dengan filter pencarian.'}
                    </td>
                  </tr>
                ) : (
                  filteredComputedList.map((item) => {
                    const { row } = item;
                    return (
                      <tr
                        key={row.guruId}
                        className="hover:bg-[#F0F6FA]/55 transition-colors align-top"
                      >
                        <td className="px-4 py-3.5">
                          <div className="font-bold text-[#14532D]">{row.nama}</div>
                          <div className="mt-0.5 font-mono text-xs text-slate-500 tabular-nums">
                            NIP {row.nip || '-'}
                          </div>
                        </td>
                        <td className="px-4 py-3.5 text-slate-700">
                          {row.rombels.length > 0 ? (
                            <span className="font-semibold text-[#14532D]">
                              {row.rombels.join(', ')}
                            </span>
                          ) : (
                            <span className="text-slate-400">Belum di-plotting</span>
                          )}
                        </td>
                        <td className="px-4 py-3.5 text-right">
                          <div className="font-mono font-bold text-[#14532D] tabular-nums">
                            {row.studentCount} murid
                          </div>
                          <div className="text-[11px] text-slate-500 tabular-nums">
                            {row.analyzedCount} sudah dianalisis
                          </div>
                        </td>
                        <td className="px-4 py-3.5">
                          <div className="font-semibold text-slate-800 tabular-nums">
                            {row.totalLogs} sesi{' '}
                            <span className="font-normal text-slate-500">
                              ({row.individuLogs} Individu · {row.kelompokLogs} Kelompok)
                            </span>
                          </div>
                          <div className="mt-0.5 text-[11px] text-slate-500 tabular-nums">
                            Aktivitas terakhir:{' '}
                            {row.lastActivityDate
                              ? formatIndonesianDateSlash(row.lastActivityDate)
                              : 'Belum ada'}
                          </div>
                        </td>
                        <td className="px-4 py-3.5">
                          <span
                            className={`inline-flex items-center gap-1.5 rounded-md border px-2.5 py-1 text-xs font-semibold whitespace-nowrap ${getStatusBadgeStyle(
                              row.status
                            )}`}
                          >
                            {row.status === 'Disahkan Kepala Sekolah' ? (
                              <CheckCircle2 className="h-3.5 w-3.5 shrink-0" />
                            ) : row.status === 'Menunggu Pengesahan' ? (
                              <Clock className="h-3.5 w-3.5 shrink-0" />
                            ) : (
                              <FileCheck2 className="h-3.5 w-3.5 shrink-0" />
                            )}
                            {row.status}
                          </span>
                          {row.status === 'Disahkan Kepala Sekolah' && row.approvedAt && (
                            <div className="mt-1 text-[11px] text-[#166534] font-mono tabular-nums">
                              Disahkan: {formatIndonesianDateSlash(row.approvedAt)}
                            </div>
                          )}
                        </td>
                        <td className="px-4 py-3.5">
                          <div className="flex items-center justify-end gap-1.5">
                            <button
                              type="button"
                              onClick={() => openReviewModal(item)}
                              className="inline-flex min-h-[36px] items-center gap-1.5 rounded-xl bg-[#14532D] px-3 py-1.5 text-xs font-semibold text-white hover:bg-[#166534] transition-colors whitespace-nowrap shrink-0 cursor-pointer"
                            >
                              <ShieldCheck className="h-3.5 w-3.5 shrink-0" />
                              Tinjau &amp; Sahkan
                            </button>
                            <button
                              type="button"
                              onClick={() => setPreviewGuruId(item.guruUser.id)}
                              className="inline-flex min-h-[36px] items-center gap-1.5 rounded-xl border border-[#D5E3EC] bg-white px-3 py-1.5 text-xs font-semibold text-[#14532D] hover:bg-[#F0F6FA] transition-colors whitespace-nowrap shrink-0 cursor-pointer"
                            >
                              <Eye className="h-3.5 w-3.5 shrink-0" />
                              Pratinjau Laporan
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

      {/* =================================================================== */}
      {/* MODAL 1: TINJAU & SAHKAN LAPORAN GURU WALI (READ-ONLY DATA)         */}
      {/* =================================================================== */}
      {activeReviewTarget && (
        <div
          className="fixed inset-0 z-50 flex items-center justify-center bg-[#0F2417]/55 backdrop-blur-[2px] p-4 overflow-y-auto"
          role="dialog"
          aria-modal="true"
        >
          <div className="my-auto w-full max-w-4xl rounded-3xl border border-[#D5E3EC] bg-white shadow-2xl overflow-hidden">
            <div className="flex items-start justify-between gap-4 px-6 py-4 border-b border-[#E6F0F6] bg-[#F0F6FA]/80">
              <div>
                <p className="text-xs font-semibold text-[#C85A32]">
                  Tinjauan Supervisi Kepala Sekolah (Read-Only) · {selectedYearMeta.label}
                </p>
                <h3 className="mt-0.5 text-lg font-bold text-[#14532D]">
                  {activeReviewTarget.guruUser.nama}
                </h3>
                <p className="text-xs text-slate-600 mt-0.5">
                  NIP {activeReviewTarget.guruUser.nip || '-'} · Rombel:{' '}
                  {activeReviewTarget.row.rombels.join(', ') || 'Belum di-plotting'}
                </p>
              </div>
              <button
                type="button"
                onClick={() => setReviewGuruId(null)}
                aria-label="Tutup modal tinjauan"
                className="rounded-xl p-2 text-slate-500 hover:bg-white hover:text-slate-800 cursor-pointer"
              >
                <X className="h-5 w-5" />
              </button>
            </div>

            <div className="p-6 max-h-[78vh] overflow-y-auto space-y-6">
              {/* Ringkasan Statistik Murid & Pertemuan */}
              <div className="grid grid-cols-2 sm:grid-cols-4 gap-3">
                <div className="rounded-xl border border-[#D5E3EC] bg-[#F0F6FA]/60 p-3">
                  <p className="text-[11px] font-semibold text-slate-500">Murid Bimbingan</p>
                  <p className="mt-0.5 font-mono text-xl font-bold text-[#14532D] tabular-nums">
                    {activeReviewTarget.row.studentCount}
                  </p>
                  <p className="text-[11px] text-slate-500 tabular-nums">
                    {activeReviewTarget.row.analyzedCount} dianalisis
                  </p>
                </div>
                <div className="rounded-xl border border-[#D5E3EC] bg-[#F0F6FA]/60 p-3">
                  <p className="text-[11px] font-semibold text-slate-500">Total Pertemuan</p>
                  <p className="mt-0.5 font-mono text-xl font-bold text-[#C85A32] tabular-nums">
                    {activeReviewTarget.row.totalLogs}
                  </p>
                  <p className="text-[11px] text-slate-500 tabular-nums">
                    {activeReviewTarget.row.individuLogs} Ind · {activeReviewTarget.row.kelompokLogs}{' '}
                    Klp
                  </p>
                </div>
                <div className="rounded-xl border border-[#D5E3EC] bg-[#F0F6FA]/60 p-3">
                  <p className="text-[11px] font-semibold text-slate-500">Kehadiran Log</p>
                  <p className="mt-0.5 font-mono text-xl font-bold text-[#14532D] tabular-nums">
                    {activeReviewTarget.row.totalLogs > 0
                      ? Math.round(
                          (activeReviewTarget.row.hadirCount / activeReviewTarget.row.totalLogs) *
                            100
                        )
                      : 0}
                    %
                  </p>
                  <p className="text-[11px] text-slate-500 tabular-nums">
                    {activeReviewTarget.row.hadirCount}/{activeReviewTarget.row.totalLogs} hadir
                  </p>
                </div>
                <div className="rounded-xl border border-[#D5E3EC] bg-[#F0F6FA]/60 p-3">
                  <p className="text-[11px] font-semibold text-slate-500">Sebaran BMW Murid</p>
                  <p className="mt-1 text-xs font-semibold text-[#14532D] leading-snug">
                    {(() => {
                      const b = activeReviewTarget.students.filter(
                        (s) => getShortBmwLabel(s.rencanaBmw) === 'Bekerja'
                      ).length;
                      const m = activeReviewTarget.students.filter(
                        (s) => getShortBmwLabel(s.rencanaBmw) === 'Melanjutkan Kuliah'
                      ).length;
                      const w = activeReviewTarget.students.filter(
                        (s) => getShortBmwLabel(s.rencanaBmw) === 'Wirausaha'
                      ).length;
                      return `B: ${b} · M: ${m} · W: ${w}`;
                    })()}
                  </p>
                </div>
              </div>

              {/* Lampiran C: Log Pertemuan Bimbingan (Read-Only) */}
              <div>
                <div className="flex items-center justify-between gap-2 mb-2">
                  <h4 className="text-sm font-bold text-[#14532D]">
                    Daftar Log Pertemuan Bimbingan (Lampiran C · Read-Only)
                  </h4>
                  <span className="text-xs font-mono text-slate-500 tabular-nums">
                    {activeReviewTarget.logs.length} entri
                  </span>
                </div>
                <div className="overflow-x-auto rounded-xl border border-[#D5E3EC] max-h-56 overflow-y-auto">
                  <table className="w-full text-left border-collapse text-xs">
                    <thead>
                      <tr className="bg-[#F0F6FA] border-b border-[#D5E3EC] font-bold text-[#14532D]">
                        <th className="px-3 py-2">Tanggal</th>
                        <th className="px-3 py-2">Format</th>
                        <th className="px-3 py-2">Murid / Rombel</th>
                        <th className="px-3 py-2">Topik &amp; Tindak Lanjut</th>
                        <th className="px-3 py-2">Status</th>
                      </tr>
                    </thead>
                    <tbody className="divide-y divide-[#E6F0F6]">
                      {activeReviewTarget.logs.length === 0 ? (
                        <tr>
                          <td colSpan={5} className="px-3 py-6 text-center text-slate-500">
                            Guru Wali belum mencatat log pertemuan bimbingan pada tahun ajaran ini.
                          </td>
                        </tr>
                      ) : (
                        activeReviewTarget.logs.map((log) => (
                          <tr key={log.id} className="align-top">
                            <td className="px-3 py-2 font-mono whitespace-nowrap tabular-nums">
                              {formatIndonesianDateSlash(log.tanggalPertemuan)}
                            </td>
                            <td className="px-3 py-2 whitespace-nowrap">{log.formatPertemuan}</td>
                            <td className="px-3 py-2 font-semibold text-[#14532D]">
                              {log.studentName}
                              <span className="block font-normal text-[11px] text-slate-500">
                                {log.kelas}
                              </span>
                            </td>
                            <td className="px-3 py-2 text-slate-700">
                              <div className="font-medium">{log.topikMasalah}</div>
                              {log.tindakLanjut && (
                                <div className="text-[11px] text-slate-500 mt-0.5">
                                  Tindak lanjut: {log.tindakLanjut}
                                </div>
                              )}
                            </td>
                            <td className="px-3 py-2 whitespace-nowrap font-semibold">
                              {log.statusKehadiran}
                            </td>
                          </tr>
                        ))
                      )}
                    </tbody>
                  </table>
                </div>
              </div>

              {/* Lampiran D: Temuan Umum & Rekomendasi Tindak Lanjut */}
              <div className="space-y-3">
                <h4 className="text-sm font-bold text-[#14532D]">
                  Isi Laporan Semester (Lampiran D · Semester {selectedSemester})
                </h4>
                {!activeReviewTarget.semesterReport ? (
                  <div className="rounded-xl border border-[#F6C8B6] bg-[#FDECE6]/60 p-4 text-xs text-[#9A3412] flex items-start gap-2.5">
                    <ShieldAlert className="h-4 w-4 shrink-0 mt-0.5" />
                    <div>
                      <p className="font-bold">
                        Guru Wali belum menyimpan Ringkasan Temuan &amp; Rekomendasi Lampiran D.
                      </p>
                      <p className="mt-1">
                        Pengesahan dapat dilakukan setelah Guru Wali melengkapi dan menyimpan
                        Laporan Semester melalui tab <em>Laporan Guru Wali → b) Temuan &amp;
                        Rekomendasi</em>.
                      </p>
                    </div>
                  </div>
                ) : (
                  <div className="grid grid-cols-1 md:grid-cols-2 gap-3.5">
                    <div className="rounded-xl border border-[#D5E3EC] bg-[#F8FAFC] p-3.5">
                      <p className="text-xs font-bold text-[#14532D] mb-1.5">
                        Ringkasan Temuan Umum
                      </p>
                      <p className="text-xs text-slate-700 whitespace-pre-wrap leading-relaxed">
                        {activeReviewTarget.semesterReport.ringkasanTemuanUmum || '-'}
                      </p>
                    </div>
                    <div className="rounded-xl border border-[#D5E3EC] bg-[#F8FAFC] p-3.5">
                      <p className="text-xs font-bold text-[#9A3412] mb-1.5">
                        Rekomendasi Tindak Lanjut
                      </p>
                      <p className="text-xs text-slate-700 whitespace-pre-wrap leading-relaxed">
                        {activeReviewTarget.semesterReport.rekomendasiTindakLanjut || '-'}
                      </p>
                    </div>
                  </div>
                )}
              </div>

              {/* Panel Pengesahan & Catatan Supervisi Kepala Sekolah */}
              <div className="pt-4 border-t border-[#E6F0F6] space-y-4">
                <h4 className="text-sm font-bold text-[#14532D]">
                  Pengesahan &amp; Catatan Supervisi Kepala Sekolah
                </h4>

                <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
                  <div>
                    <label className="block text-xs font-semibold text-slate-700 mb-1">
                      Nama Kepala Sekolah
                    </label>
                    <input
                      type="text"
                      value={approvedByInput}
                      onChange={(e) => setApprovedByInput(e.target.value)}
                      placeholder="Nama Kepala Sekolah"
                      className={INPUT_CLASS}
                    />
                  </div>
                  <div>
                    <label className="block text-xs font-semibold text-slate-700 mb-1">
                      NIP Kepala Sekolah
                    </label>
                    <input
                      type="text"
                      value={approvedByNipInput}
                      onChange={(e) => setApprovedByNipInput(e.target.value)}
                      placeholder="NIP (opsional)"
                      className={`${INPUT_CLASS} font-mono`}
                    />
                  </div>
                  <div>
                    <label className="block text-xs font-semibold text-slate-700 mb-1">
                      Tanggal Pengesahan
                    </label>
                    <IndonesianDateInput
                      value={approvedAtInput}
                      onChange={setApprovedAtInput}
                      ariaLabel="Tanggal Pengesahan Kepala Sekolah"
                    />
                  </div>
                </div>

                <div>
                  <label className="block text-xs font-semibold text-slate-700 mb-1">
                    Catatan Supervisi / Apresiasi Kepala Sekolah
                  </label>
                  <textarea
                    rows={3}
                    value={supervisionNoteInput}
                    onChange={(e) =>
                      setSupervisionNoteInput(formatSentenceCaseLive(e.target.value))
                    }
                    onBlur={(e) => setSupervisionNoteInput(toSentenceCase(e.target.value))}
                    placeholder="Tuliskan apresiasi, arahan, atau catatan supervisi untuk ditindaklanjuti oleh Guru Wali..."
                    className="w-full rounded-xl border border-[#D5E3EC] bg-[#F0F6FA]/60 px-3.5 py-2.5 text-sm text-slate-900 placeholder:text-slate-400 focus:border-[#14532D] focus:bg-white focus:outline-none focus:ring-4 focus:ring-[#14532D]/10"
                  />
                </div>

                <div className="flex flex-wrap items-center justify-between gap-3 pt-2">
                  <button
                    type="button"
                    onClick={() => {
                      const targetId = activeReviewTarget.guruUser.id;
                      setReviewGuruId(null);
                      setPreviewGuruId(targetId);
                    }}
                    className="inline-flex min-h-[42px] items-center gap-2 rounded-xl border border-[#D5E3EC] bg-white px-4 py-2 text-xs sm:text-sm font-semibold text-[#14532D] hover:bg-[#F0F6FA] cursor-pointer"
                  >
                    <Eye className="h-4 w-4" />
                    Buka Pratinjau Bundel Lengkap
                  </button>

                  <div className="flex flex-wrap items-center gap-2.5">
                    {activeReviewTarget.semesterReport?.approved && (
                      <button
                        type="button"
                        disabled={savingApproval}
                        onClick={() => handleApproveReport(false)}
                        className="inline-flex min-h-[42px] items-center gap-2 rounded-xl border border-rose-200 bg-rose-50 px-4 py-2 text-xs sm:text-sm font-semibold text-rose-700 hover:bg-rose-100 disabled:opacity-60 cursor-pointer"
                      >
                        Batalkan Pengesahan
                      </button>
                    )}

                    <button
                      type="button"
                      disabled={savingApproval || !activeReviewTarget.semesterReport}
                      onClick={() => handleApproveReport(true)}
                      className="inline-flex min-h-[42px] items-center gap-2 rounded-xl bg-[#14532D] px-5 py-2 text-xs sm:text-sm font-semibold text-white hover:bg-[#166534] disabled:opacity-50 transition-colors cursor-pointer"
                    >
                      <CheckCircle2 className="h-4 w-4" />
                      {savingApproval
                        ? 'Menyimpan Pengesahan...'
                        : activeReviewTarget.semesterReport?.approved
                          ? 'Perbarui Pengesahan & Catatan'
                          : 'Sahkan Laporan Semester Ini'}
                    </button>
                  </div>
                </div>
              </div>
            </div>
          </div>
        </div>
      )}

      {/* =================================================================== */}
      {/* MODAL 2: PRATINJAU BUNDEL LENGKAP GURU WALI (READ-ONLY)              */}
      {/* =================================================================== */}
      {activePreviewTarget && (
        <div
          className="fixed inset-0 z-50 flex items-center justify-center bg-[#0F2417]/55 backdrop-blur-[2px] p-4 overflow-y-auto"
          role="dialog"
          aria-modal="true"
        >
          <div className="my-auto w-full max-w-5xl rounded-3xl border border-[#D5E3EC] bg-white shadow-2xl overflow-hidden">
            <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-3 px-6 py-4 border-b border-[#E6F0F6] bg-[#F0F6FA]/85">
              <div>
                <p className="text-xs font-semibold text-[#C85A32]">
                  Pratinjau Dokumen Read-Only · Bundel Laporan Lengkap Guru Wali
                </p>
                <h3 className="text-base sm:text-lg font-bold text-[#14532D]">
                  {activePreviewTarget.guruUser.nama} ({selectedYearMeta.label})
                </h3>
              </div>

              <div className="flex flex-wrap items-center gap-2">
                <button
                  type="button"
                  disabled={printingGuruBundle}
                  onClick={handlePrintPreviewBundle}
                  className="inline-flex min-h-[38px] items-center gap-1.5 rounded-xl bg-[#C85A32] px-3.5 py-1.5 text-xs font-semibold text-white hover:bg-[#A94825] disabled:opacity-60 cursor-pointer"
                >
                  <Printer className="h-3.5 w-3.5" />
                  {printingGuruBundle ? 'Menyiapkan...' : 'Cetak / PDF'}
                </button>
                <button
                  type="button"
                  disabled={exportingGuruWord}
                  onClick={handleWordPreviewBundle}
                  className="inline-flex min-h-[38px] items-center gap-1.5 rounded-xl bg-[#14532D] px-3.5 py-1.5 text-xs font-semibold text-white hover:bg-[#166534] disabled:opacity-60 cursor-pointer"
                >
                  <Download className="h-3.5 w-3.5" />
                  {exportingGuruWord ? 'Menyusun...' : 'Word (.doc)'}
                </button>
                <button
                  type="button"
                  onClick={() => setPreviewGuruId(null)}
                  aria-label="Tutup pratinjau"
                  className="rounded-xl p-2 text-slate-500 hover:bg-white hover:text-slate-800 cursor-pointer"
                >
                  <X className="h-5 w-5" />
                </button>
              </div>
            </div>

            <div className="p-4 sm:p-6 bg-[#E3EDF5] max-h-[78vh] overflow-y-auto">
              <div className="mx-auto max-w-[794px] shadow-xl rounded-sm overflow-hidden bg-white">
                <GuruWaliBundleDocument
                  ref={previewBundleRef}
                  settings={settings}
                  guruName={activePreviewTarget.guruUser.nama}
                  guruNip={activePreviewTarget.guruUser.nip || '-'}
                  tahunPelajaranLabel={selectedYearMeta.label}
                  semester={selectedSemester}
                  kelasScopeLabel={
                    activePreviewTarget.row.rombels.join(', ') || 'Semua Rombel Bimbingan'
                  }
                  students={activePreviewTarget.students}
                  mentoringLogs={activePreviewTarget.logs}
                  semesterReport={{
                    ringkasanTemuanUmum:
                      activePreviewTarget.semesterReport?.ringkasanTemuanUmum || '',
                    rekomendasiTindakLanjut:
                      activePreviewTarget.semesterReport?.rekomendasiTindakLanjut || '',
                    tanggalLaporan:
                      activePreviewTarget.semesterReport?.tanggalLaporan || getTodayIsoLocal(),
                    approved: Boolean(activePreviewTarget.semesterReport?.approved),
                    approvedAt: activePreviewTarget.semesterReport?.approvedAt || '',
                    approvedBy: activePreviewTarget.semesterReport?.approvedBy || '',
                    approvedByNip: activePreviewTarget.semesterReport?.approvedByNip || '',
                    supervisionNote: activePreviewTarget.semesterReport?.supervisionNote || '',
                  }}
                />
              </div>
            </div>
          </div>
        </div>
      )}

      {/* =================================================================== */}
      {/* HIDDEN PRINT NODE: REKAP SUPERVISI SEKOLAH (PDF A4)                 */}
      {/* =================================================================== */}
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
        <SupervisiRekapPrintDocument
          ref={rekapPrintRef}
          settings={settings}
          cleanedLogoUrl={cleanedLogoUrl}
          tahunPelajaranLabel={selectedYearMeta.label}
          semester={selectedSemester}
          headmasterName={settings.headmasterName || supervisorLabel || ''}
          headmasterNip={settings.headmasterNip || ''}
          summary={schoolSummary}
          rows={filteredComputedList.map((g) => g.row)}
        />
      </div>
    </div>
  );
}
