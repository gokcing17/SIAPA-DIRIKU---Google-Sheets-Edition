import React, { useEffect, useMemo, useRef, useState } from 'react';
import {
  BookOpenCheck,
  CalendarDays,
  ClipboardList,
  Download,
  FileCheck2,
  FileText,
  Pencil,
  Plus,
  Printer,
  Save,
  Sparkles,
  Trash2,
  Users,
} from 'lucide-react';
import {
  FORMAT_PERTEMUAN_OPTIONS,
  STATUS_KEHADIRAN_OPTIONS,
  formatIndonesianDateSlash,
  formatSentenceCaseLive,
  getActiveHambatanList,
  getShortBmwLabel,
  getSosialEmosionalAttentionList,
  getTodayIsoLocal,
  makeSemesterReportDocId,
  toSentenceCase,
  type AppUser,
  type FormatPertemuan,
  type MentoringLog,
  type RombelItem,
  type SchoolSettings,
  type SemesterReport,
  type SemesterType,
  type StatusKehadiranPertemuan,
  type StudentProfile,
} from '../types';
import {
  createMentoringLog,
  deleteMentoringLog,
  saveSemesterReport,
  updateMentoringLog,
} from '../services/googleSheetsService';
import { exportGuruWaliBundleToWord, printGuruWaliBundleA4 } from '../utils/exportBundleDoc';
import {
  GuruWaliBundleDocument,
  computeMonthlyMeetingRecap,
} from './GuruWaliBundleDocument';
import { IndonesianDateInput } from './IndonesianDateInput';
import { useToast } from './ToastProvider';

interface GuruWaliLaporanPanelProps {
  settings: SchoolSettings;
  activeStaff: AppUser;
  selectedYearId: string;
  selectedYearLabel: string;
  activeYearId: string;
  activeYearLabel: string;
  visibleStudents: StudentProfile[];
  uniqueKelasList: string[];
  yearRombels: RombelItem[];
  mentoringLogs: MentoringLog[];
  semesterReports: SemesterReport[];
}

type SubPanelTab = 'log' | 'semester' | 'bundel';

const INPUT_CLASS =
  'w-full min-h-[42px] rounded-xl border border-[#D5E3EC] bg-[#F0F6FA]/60 px-3.5 py-2 text-sm text-slate-900 placeholder:text-slate-400 focus:border-[#14532D] focus:bg-white focus:outline-none focus:ring-4 focus:ring-[#14532D]/10';

export function GuruWaliLaporanPanel({
  settings,
  activeStaff,
  selectedYearId,
  selectedYearLabel,
  activeYearId,
  activeYearLabel,
  visibleStudents,
  uniqueKelasList,
  mentoringLogs,
  semesterReports,
}: GuruWaliLaporanPanelProps) {
  const { showToast, confirm } = useToast();

  const [subTab, setSubTab] = useState<SubPanelTab>('log');
  const [kelasScope, setKelasScope] = useState<string>('ALL');

  const effectiveYearId = selectedYearId === 'ALL' ? activeYearId : selectedYearId;
  const effectiveYearLabel = selectedYearId === 'ALL' ? activeYearLabel : selectedYearLabel;

  const inferredSemester: SemesterType = useMemo(() => {
    return effectiveYearLabel.toLowerCase().includes('genap') ? 'Genap' : 'Ganjil';
  }, [effectiveYearLabel]);

  // Reset class filter if selected class is no longer in list
  useEffect(() => {
    if (kelasScope !== 'ALL' && !uniqueKelasList.includes(kelasScope)) {
      setKelasScope('ALL');
    }
  }, [kelasScope, uniqueKelasList]);

  // Scoped students for this Guru Wali tab
  const scopedStudents = useMemo(() => {
    return visibleStudents.filter((s) => kelasScope === 'ALL' || s.kelas === kelasScope);
  }, [visibleStudents, kelasScope]);

  // Scoped mentoring logs (filtered automatically by Year, logged-in Guru Wali ID, and Class Scope)
  const scopedLogs = useMemo(() => {
    return mentoringLogs.filter((log) => {
      const matchYear = selectedYearId === 'ALL' || log.tahunAjaranId === selectedYearId;
      const matchGuru = log.guruWaliId === activeStaff.id;
      const matchKelas = kelasScope === 'ALL' || log.kelas === kelasScope;
      return matchYear && matchGuru && matchKelas;
    });
  }, [mentoringLogs, selectedYearId, activeStaff.id, kelasScope]);

  const monthlyRecap = useMemo(() => computeMonthlyMeetingRecap(scopedLogs), [scopedLogs]);

  const attendancePct = useMemo(() => {
    if (scopedLogs.length === 0) return 0;
    const hadir = scopedLogs.filter((l) => l.statusKehadiran === 'Hadir').length;
    return Math.round((hadir / scopedLogs.length) * 100);
  }, [scopedLogs]);

  // =========================================================================
  // SUB-PANEL A: LOG PERTEMUAN BIMBINGAN (LAMPIRAN C)
  // =========================================================================
  const [editingLogId, setEditingLogId] = useState<string | null>(null);
  const [logTanggal, setLogTanggal] = useState(() => getTodayIsoLocal());
  const [logFormat, setLogFormat] = useState<FormatPertemuan>('Individu');
  const [logKelas, setLogKelas] = useState<string>('');
  const [logStudentId, setLogStudentId] = useState<string>('');
  const [logStudentName, setLogStudentName] = useState<string>('');
  const [logTopik, setLogTopik] = useState<string>('');
  const [logTindakLanjut, setLogTindakLanjut] = useState<string>('');
  const [logKehadiran, setLogKehadiran] = useState<StatusKehadiranPertemuan>('Hadir');
  const [logKeterangan, setLogKeterangan] = useState<string>('');
  const [savingLog, setSavingLog] = useState(false);

  const defaultClassForLog = useMemo(() => {
    if (kelasScope !== 'ALL') return kelasScope;
    return uniqueKelasList[0] || activeStaff.rombels[0] || '';
  }, [kelasScope, uniqueKelasList, activeStaff.rombels]);

  useEffect(() => {
    if (!editingLogId) {
      setLogKelas(defaultClassForLog);
    }
  }, [defaultClassForLog, editingLogId]);

  const studentsInLogClass = useMemo(() => {
    if (!logKelas) return scopedStudents;
    return visibleStudents.filter((s) => s.kelas === logKelas);
  }, [visibleStudents, scopedStudents, logKelas]);

  // Auto-sync student selection when switching format or class
  useEffect(() => {
    if (editingLogId) return;
    if (logFormat === 'Kelompok') {
      setLogStudentId('');
      setLogStudentName(logKelas ? `Kelompok Rombel ${logKelas}` : 'Kelompok Bimbingan');
    } else if (studentsInLogClass.length > 0) {
      const currentValid = studentsInLogClass.some((s) => s.id === logStudentId);
      if (!currentValid) {
        setLogStudentId(studentsInLogClass[0].id);
        setLogStudentName(studentsInLogClass[0].namaLengkap);
      }
    } else {
      setLogStudentId('');
    }
  }, [logFormat, logKelas, studentsInLogClass, editingLogId, logStudentId]);

  const resetLogForm = () => {
    setEditingLogId(null);
    setLogTanggal(getTodayIsoLocal());
    setLogFormat('Individu');
    setLogKelas(defaultClassForLog);
    setLogStudentId('');
    setLogStudentName('');
    setLogTopik('');
    setLogTindakLanjut('');
    setLogKehadiran('Hadir');
    setLogKeterangan('');
  };

  const handleEditLog = (log: MentoringLog) => {
    setEditingLogId(log.id);
    setLogTanggal(log.tanggalPertemuan || getTodayIsoLocal());
    setLogFormat(log.formatPertemuan);
    setLogKelas(log.kelas);
    setLogStudentId(log.studentId || '');
    setLogStudentName(log.studentName || '');
    setLogTopik(log.topikMasalah || '');
    setLogTindakLanjut(log.tindakLanjut || '');
    setLogKehadiran(log.statusKehadiran || 'Hadir');
    setLogKeterangan(log.keterangan || '');
  };

  const handleSaveLog = async (e: React.FormEvent) => {
    e.preventDefault();
    const cleanKelas = logKelas.trim() || defaultClassForLog || 'Umum';
    const cleanTargetName = logStudentName.trim();
    const cleanTopik = toSentenceCase(logTopik);

    if (!logTanggal) {
      showToast('warning', 'Tanggal pertemuan wajib diisi');
      return;
    }
    if (!cleanTargetName) {
      showToast('warning', 'Nama Murid / Rombel wajib diisi');
      return;
    }
    if (cleanTopik.length < 2) {
      showToast('warning', 'Topik atau masalah yang dibahas wajib diisi');
      return;
    }

    setSavingLog(true);
    try {
      if (editingLogId) {
        await updateMentoringLog(editingLogId, {
          tahunAjaranLabel: effectiveYearLabel,
          guruWaliName: activeStaff.nama,
          kelas: cleanKelas,
          studentId: logFormat === 'Individu' ? logStudentId : '',
          studentName: cleanTargetName,
          tanggalPertemuan: logTanggal,
          formatPertemuan: logFormat,
          topikMasalah: cleanTopik,
          tindakLanjut: toSentenceCase(logTindakLanjut),
          statusKehadiran: logKehadiran,
          keterangan: toSentenceCase(logKeterangan),
        });
        showToast(
          'success',
          'Log pertemuan diperbarui',
          `${cleanTargetName} (${formatIndonesianDateSlash(logTanggal)})`
        );
      } else {
        await createMentoringLog({
          tahunAjaranId: effectiveYearId,
          tahunAjaranLabel: effectiveYearLabel,
          guruWaliId: activeStaff.id,
          guruWaliName: activeStaff.nama,
          kelas: cleanKelas,
          studentId: logFormat === 'Individu' ? logStudentId : '',
          studentName: cleanTargetName,
          tanggalPertemuan: logTanggal,
          formatPertemuan: logFormat,
          topikMasalah: cleanTopik,
          tindakLanjut: toSentenceCase(logTindakLanjut),
          statusKehadiran: logKehadiran,
          keterangan: toSentenceCase(logKeterangan),
        });
        showToast('success', 'Pertemuan bimbingan dicatat', 'Data tersimpan ke Lampiran C.');
      }
      resetLogForm();
    } catch (err) {
      showToast(
        'error',
        'Gagal menyimpan log pertemuan',
        err instanceof Error ? err.message : ''
      );
    } finally {
      setSavingLog(false);
    }
  };

  const handleDeleteLog = async (log: MentoringLog) => {
    const ok = await confirm({
      title: 'Hapus Catatan Pertemuan?',
      message: `Catatan pertemuan dengan "${log.studentName}" pada ${formatIndonesianDateSlash(log.tanggalPertemuan)} akan dihapus dari jurnal Lampiran C.`,
      confirmLabel: 'Hapus Catatan',
      danger: true,
    });
    if (!ok) return;

    try {
      await deleteMentoringLog(log.id);
      if (editingLogId === log.id) resetLogForm();
      showToast('success', 'Catatan pertemuan dihapus');
    } catch (err) {
      showToast('error', 'Gagal menghapus catatan', err instanceof Error ? err.message : '');
    }
  };

  // =========================================================================
  // SUB-PANEL B: RINGKASAN TEMUAN & REKOMENDASI SEMESTER (LAMPIRAN D)
  // =========================================================================
  const [semester, setSemester] = useState<SemesterType>(inferredSemester);
  const [ringkasanTemuan, setRingkasanTemuan] = useState('');
  const [rekomendasiTindakLanjut, setRekomendasiTindakLanjut] = useState('');
  const [tanggalLaporan, setTanggalLaporan] = useState(() => getTodayIsoLocal());
  const [savingSemesterReport, setSavingSemesterReport] = useState(false);

  useEffect(() => {
    setSemester(inferredSemester);
  }, [inferredSemester]);

  const savedSemesterDoc = useMemo(() => {
    const expectedId = makeSemesterReportDocId(effectiveYearId, activeStaff.id, semester);
    return (
      semesterReports.find((r) => r.id === expectedId) ||
      semesterReports.find(
        (r) =>
          r.tahunAjaranId === effectiveYearId &&
          r.guruWaliId === activeStaff.id &&
          r.semester === semester
      ) ||
      null
    );
  }, [semesterReports, effectiveYearId, activeStaff.id, semester]);

  useEffect(() => {
    if (savedSemesterDoc) {
      setRingkasanTemuan(savedSemesterDoc.ringkasanTemuanUmum || '');
      setRekomendasiTindakLanjut(savedSemesterDoc.rekomendasiTindakLanjut || '');
      if (savedSemesterDoc.tanggalLaporan) {
        setTanggalLaporan(savedSemesterDoc.tanggalLaporan);
      }
    } else {
      setRingkasanTemuan('');
      setRekomendasiTindakLanjut('');
    }
  }, [savedSemesterDoc]);

  const handleGenerateAutoSummary = () => {
    if (scopedStudents.length === 0) {
      showToast(
        'warning',
        'Belum ada data murid untuk dirangkum',
        'Pastikan Tahun Ajaran dan Rombel yang dipilih sudah memiliki data isian murid.'
      );
      return;
    }

    const total = scopedStudents.length;
    const lakiCount = scopedStudents.filter((s) => s.jenisKelamin === 'Laki-laki').length;
    const perempuanCount = scopedStudents.filter((s) => s.jenisKelamin === 'Perempuan').length;

    const gayaCounts: Record<string, number> = { Visual: 0, Auditori: 0, Kinestetik: 0 };
    const bmwCounts: Record<string, number> = {
      Bekerja: 0,
      'Melanjutkan Kuliah': 0,
      Wirausaha: 0,
    };
    const mapelSulitFreq = new Map<string, number>();
    const hambatanFreq: Record<string, number> = {
      Akademik: 0,
      Keluarga: 0,
      Finansial: 0,
      'Hambatan Lain': 0,
    };
    let studentsWithHambatan = 0;
    let studentsSeAttention = 0;

    scopedStudents.forEach((s) => {
      gayaCounts[s.gayaBelajar] = (gayaCounts[s.gayaBelajar] || 0) + 1;
      const bmw = getShortBmwLabel(s.rencanaBmw);
      bmwCounts[bmw] = (bmwCounts[bmw] || 0) + 1;

      const rawSulit = (s.mapelSulit || '').trim();
      if (rawSulit && rawSulit !== '-') {
        const uniqueMapels = new Set(
          rawSulit
            .split(/[,;/]+/)
            .map((m) =>
              m
                .trim()
                .replace(/\s+/g, ' ')
                .split(' ')
                .filter(Boolean)
                .map((word) => word.charAt(0).toUpperCase() + word.slice(1).toLowerCase())
                .join(' ')
            )
            .filter((k) => k && k !== '-')
        );
        uniqueMapels.forEach((key) => {
          mapelSulitFreq.set(key, (mapelSulitFreq.get(key) || 0) + 1);
        });
      }

      const activeHambatan = getActiveHambatanList(s.hambatanCitaCita);
      if (activeHambatan.length > 0) {
        studentsWithHambatan += 1;
        activeHambatan.forEach((h) => {
          hambatanFreq[h.shortLabel] = (hambatanFreq[h.shortLabel] || 0) + 1;
        });
      }

      if (getSosialEmosionalAttentionList(s.karakterSosialEmosional).length > 0) {
        studentsSeAttention += 1;
      }
    });

    const sortedGaya = Object.entries(gayaCounts).sort((a, b) => b[1] - a[1]);
    const dominantGaya = sortedGaya[0];
    const sortedSulit = Array.from(mapelSulitFreq.entries())
      .sort((a, b) => b[1] - a[1])
      .slice(0, 4);
    const sortedBmw = Object.entries(bmwCounts).sort((a, b) => b[1] - a[1]);
    const activeHambatanEntries = Object.entries(hambatanFreq)
      .filter(([, count]) => count > 0)
      .sort((a, b) => b[1] - a[1]);

    const genderClause =
      lakiCount + perempuanCount > 0
        ? ` (${lakiCount} Laki-laki, ${perempuanCount} Perempuan)`
        : '';

    const cleanYearLabel = effectiveYearLabel.trim();
    const periodeLabel = /semester/i.test(cleanYearLabel)
      ? `Tahun Pelajaran ${cleanYearLabel}`
      : `Semester ${semester} Tahun Pelajaran ${cleanYearLabel}`;

    const summaryLines = [
      `1. Profil Peserta Didik Bimbingan: Pada ${periodeLabel}, terdapat ${total} peserta didik bimbingan${genderClause} pada ruang lingkup ${kelasScope === 'ALL' ? 'seluruh rombel bimbingan' : `kelas ${kelasScope}`}.`,
      `2. Pemetaan Gaya Belajar: Mayoritas peserta didik cenderung memiliki gaya belajar ${dominantGaya[0]} (${dominantGaya[1]} murid atau ${Math.round((dominantGaya[1] / total) * 100)}%), diikuti ${sortedGaya[1][0]} (${sortedGaya[1][1]} murid) dan ${sortedGaya[2][0]} (${sortedGaya[2][1]} murid).`,
      sortedSulit.length > 0
        ? `3. Tantangan Mata Pelajaran Sulit: Mata pelajaran yang paling sering dirasakan sulit oleh murid meliputi ${sortedSulit.map(([name, c]) => `${name} (${c} murid)`).join(', ')}.`
        : `3. Tantangan Mata Pelajaran Sulit: Tidak ditemukan pemusatan keluhan signifikan pada satu mata pelajaran tertentu.`,
      `4. Orientasi Pasca-SMK (BMW) & Hambatan Cita-Cita: Minat karier terbanyak adalah ${sortedBmw[0][0]} (${sortedBmw[0][1]} murid), diikuti ${sortedBmw[1][0]} (${sortedBmw[1][1]} murid) dan ${sortedBmw[2][0]} (${sortedBmw[2][1]} murid). Sebanyak ${studentsWithHambatan} murid melaporkan hambatan cita-cita${
        activeHambatanEntries.length > 0
          ? ` terutama pada aspek ${activeHambatanEntries.map(([k, c]) => `${k} (${c} murid)`).join(', ')}`
          : ''
      }, serta ${studentsSeAttention} murid memerlukan pendampingan tambahan pada aspek karakter sosial-emosional.`,
    ];

    setRingkasanTemuan(summaryLines.join('\n'));

    if (!rekomendasiTindakLanjut.trim()) {
      const autoRekomendasi = [
        `1. Mendorong guru mata pelajaran untuk mengoptimalkan metode pembelajaran ${dominantGaya[0].toLowerCase()} (media visual, diskusi interaktif, serta praktik langsung di bengkel/lab) khususnya pada mata pelajaran ${sortedSulit.length > 0 ? sortedSulit.slice(0, 2).map(([m]) => m).join(' dan ') : 'yang dirasa menantang'}.`,
        `2. Menjadwalkan bimbingan individu/kelompok lanjutan bersama Guru BK dan orang tua bagi ${studentsWithHambatan} murid yang memiliki hambatan cita-cita (termasuk informasi beasiswa/KIP-K, kesiapan magang industri, atau penguatan motivasi belajar).`,
        `3. Melanjutkan pemantauan kedisiplinan, penguatan karakter positif, dan sesi refleksi berkala di kelas bimbingan pada semester berikutnya.`,
      ].join('\n');
      setRekomendasiTindakLanjut(autoRekomendasi);
    }

    showToast(
      'success',
      'Ringkasan otomatis dibuat',
      `Menganalisis ${total} profil murid bimbingan. Anda dapat menyunting lalu menyimpannya.`
    );
  };

  const handleSaveSemesterReport = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!ringkasanTemuan.trim()) {
      showToast('warning', 'Ringkasan temuan umum belum diisi');
      return;
    }

    setSavingSemesterReport(true);
    try {
      await saveSemesterReport({
        tahunAjaranId: effectiveYearId,
        tahunAjaranLabel: effectiveYearLabel,
        guruWaliId: activeStaff.id,
        guruWaliName: activeStaff.nama,
        guruWaliNip: activeStaff.nip || '-',
        kelasScope,
        semester,
        ringkasanTemuanUmum: ringkasanTemuan,
        rekomendasiTindakLanjut: rekomendasiTindakLanjut,
        tanggalLaporan,
      });
      showToast(
        'success',
        'Laporan Semester tersimpan',
        `Ringkasan Temuan & Rekomendasi Semester ${semester} berhasil disimpan ke Google Sheets.`
      );
    } catch (err) {
      showToast(
        'error',
        'Gagal menyimpan laporan semester',
        err instanceof Error ? err.message : ''
      );
    } finally {
      setSavingSemesterReport(false);
    }
  };

  // =========================================================================
  // SUB-PANEL C: PRATINJAU, CETAK PDF & EKSPOR WORD (.DOC)
  // =========================================================================
  const bundleExportRef = useRef<HTMLDivElement | null>(null);
  const bundlePreviewWrapperRef = useRef<HTMLDivElement | null>(null);
  const [isPrintingBundle, setIsPrintingBundle] = useState(false);
  const [isExportingWord, setIsExportingWord] = useState(false);

  const handlePrintPdfBundle = async () => {
    if (!bundleExportRef.current) return;
    setIsPrintingBundle(true);
    try {
      const safeGuru = activeStaff.nama.replace(/[^a-zA-Z0-9]+/g, '_');
      await printGuruWaliBundleA4(
        bundleExportRef.current,
        `Laporan_Lengkap_Guru_Wali_${safeGuru}_${semester}`
      );
    } catch (err) {
      showToast(
        'error',
        'Gagal menyiapkan cetak PDF lengkap',
        err instanceof Error ? err.message : ''
      );
    } finally {
      setIsPrintingBundle(false);
    }
  };

  const handleExportWordBundle = async () => {
    if (!bundleExportRef.current) return;
    setIsExportingWord(true);
    try {
      const safeGuru = activeStaff.nama.replace(/[^a-zA-Z0-9]+/g, '_');
      const safeYear = effectiveYearLabel.replace(/[^a-zA-Z0-9]+/g, '_');
      await exportGuruWaliBundleToWord(
        bundleExportRef.current,
        `Laporan_Lengkap_Guru_Wali_${safeGuru}_${safeYear}`
      );
      showToast(
        'success',
        'File Word (.doc) berhasil diunduh',
        'Siap diarsipkan atau diserahkan ke Waka Kesiswaan / Kurikulum.'
      );
    } catch (err) {
      showToast(
        'error',
        'Gagal mengekspor dokumen Word',
        err instanceof Error ? err.message : ''
      );
    } finally {
      setIsExportingWord(false);
    }
  };

  const jumpToBundleSection = (sectionId: string) => {
    const container = bundlePreviewWrapperRef.current;
    if (!container) return;
    const target = container.querySelector(`#${sectionId}`);
    if (target) {
      target.scrollIntoView({ behavior: 'smooth', block: 'start' });
    }
  };

  const kelasScopeLabel =
    kelasScope === 'ALL'
      ? activeStaff.rombels.length > 0 && activeStaff.role === 'guru'
        ? activeStaff.rombels.join(', ')
        : uniqueKelasList.join(', ') || 'Semua Rombel Bimbingan'
      : kelasScope;

  const currentBundleReportData = {
    ringkasanTemuanUmum: ringkasanTemuan,
    rekomendasiTindakLanjut: rekomendasiTindakLanjut,
    tanggalLaporan,
    approved: Boolean(savedSemesterDoc?.approved),
    approvedAt: savedSemesterDoc?.approvedAt || '',
    approvedBy: savedSemesterDoc?.approvedBy || '',
    approvedByNip: savedSemesterDoc?.approvedByNip || '',
    supervisionNote: savedSemesterDoc?.supervisionNote || '',
  };

  return (
    <div className="mt-6 space-y-6">
      {/* Header Konteks & Filter Rombel Bimbingan */}
      <div className="rounded-2xl border border-[#D5E3EC] bg-white p-5 shadow-2xs">
        <div className="flex flex-col lg:flex-row lg:items-center lg:justify-between gap-4">
          <div>
            <p className="text-xs font-semibold text-[#C85A32]">
              Permendikdasmen No. 11 Tahun 2025 · Dokumentasi Administrasi Guru Wali
            </p>
            <h2 className="mt-1 text-lg sm:text-xl font-bold text-[#14532D]">
              Laporan Lengkap Guru Wali
            </h2>
            <p className="mt-0.5 text-xs text-slate-600">
              Terintegrasi otomatis dengan data murid pada{' '}
              <strong className="text-[#14532D]">{selectedYearLabel}</strong>
            </p>
          </div>

          <div className="flex flex-wrap items-center gap-3">
            <div>
              <label className="block text-[11px] font-semibold text-slate-500 mb-1">
                Filter Rombel / Kelas Bimbingan
              </label>
              <select
                value={kelasScope}
                onChange={(e) => setKelasScope(e.target.value)}
                className="min-h-[40px] rounded-xl border border-[#D5E3EC] bg-[#F0F6FA]/70 px-3 text-xs font-semibold text-[#14532D] focus:border-[#14532D] focus:outline-none"
              >
                <option value="ALL">Semua Rombel Bimbingan ({visibleStudents.length} murid)</option>
                {uniqueKelasList.map((k) => (
                  <option key={k} value={k}>
                    Kelas {k}
                  </option>
                ))}
              </select>
            </div>
          </div>
        </div>

        {/* Ringkasan Cepat 4 Metrik */}
        <div className="mt-4 pt-4 border-t border-[#E6F0F6] grid grid-cols-2 lg:grid-cols-4 gap-3">
          <div className="rounded-xl border border-[#D5E3EC] bg-[#F0F6FA]/60 px-3.5 py-2.5">
            <p className="text-[11px] font-semibold text-slate-500">Murid Bimbingan</p>
            <p className="mt-0.5 font-mono text-xl font-bold text-[#14532D] tabular-nums">
              {scopedStudents.length}
            </p>
          </div>
          <div className="rounded-xl border border-[#D5E3EC] bg-[#F0F6FA]/60 px-3.5 py-2.5">
            <p className="text-[11px] font-semibold text-slate-500">Pertemuan Bimbingan</p>
            <p className="mt-0.5 font-mono text-xl font-bold text-[#C85A32] tabular-nums">
              {scopedLogs.length}
            </p>
          </div>
          <div className="rounded-xl border border-[#D5E3EC] bg-[#F0F6FA]/60 px-3.5 py-2.5">
            <p className="text-[11px] font-semibold text-slate-500">Kehadiran Pertemuan</p>
            <p className="mt-0.5 font-mono text-xl font-bold text-[#14532D] tabular-nums">
              {attendancePct}%
            </p>
          </div>
          <div className="rounded-xl border border-[#D5E3EC] bg-[#F0F6FA]/60 px-3.5 py-2.5">
            <p className="text-[11px] font-semibold text-slate-500">Laporan Semester</p>
            <p className="mt-0.5 text-sm font-bold text-[#14532D] truncate">
              {savedSemesterDoc?.approved
                ? `Disahkan Kepsek (Sem. ${semester})`
                : savedSemesterDoc
                  ? `Menunggu Pengesahan (Sem. ${semester})`
                  : `Draft (Sem. ${semester})`}
            </p>
          </div>
        </div>

        {/* Navigasi 3 Sub-Panel */}
        <div className="mt-4 flex flex-wrap items-center gap-1.5 rounded-xl bg-[#F0F6FA] border border-[#D5E3EC] p-1">
          {[
            {
              id: 'log' as SubPanelTab,
              label: 'a) Log Pertemuan (Lampiran C)',
              icon: ClipboardList,
            },
            {
              id: 'semester' as SubPanelTab,
              label: 'b) Temuan & Rekomendasi (Lampiran D)',
              icon: BookOpenCheck,
            },
            {
              id: 'bundel' as SubPanelTab,
              label: 'c) Pratinjau, PDF & Word (.doc) Lengkap',
              icon: FileCheck2,
            },
          ].map((item) => {
            const Icon = item.icon;
            const active = subTab === item.id;
            return (
              <button
                key={item.id}
                type="button"
                onClick={() => setSubTab(item.id)}
                className={`inline-flex min-h-[40px] flex-1 sm:flex-none items-center justify-center gap-2 rounded-lg px-3.5 py-2 text-xs font-semibold transition-colors whitespace-nowrap ${
                  active
                    ? 'bg-[#14532D] text-white shadow-xs'
                    : 'text-slate-700 hover:bg-white hover:text-[#14532D]'
                }`}
              >
                <Icon className="h-4 w-4 shrink-0" />
                {item.label}
              </button>
            );
          })}
        </div>
      </div>

      {/* =================================================================== */}
      {/* SUB-PANEL A: LOG PERTEMUAN BIMBINGAN (LAMPIRAN C)                   */}
      {/* =================================================================== */}
      {subTab === 'log' && (
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-start">
          {/* Form Input / Edit Log */}
          <div className="lg:col-span-5 rounded-2xl border border-[#D5E3EC] bg-white p-6">
            <div className="flex items-center justify-between gap-2 pb-3 border-b border-[#E6F0F6]">
              <div>
                <h3 className="text-base font-bold text-[#14532D]">
                  {editingLogId ? 'Edit Pertemuan Bimbingan' : 'Catat Pertemuan Bimbingan'}
                </h3>
                <p className="text-xs text-slate-500 mt-0.5">
                  Otomatis masuk ke Lampiran C &amp; rekap bulanan Lampiran D.
                </p>
              </div>
              {editingLogId && (
                <button
                  type="button"
                  onClick={resetLogForm}
                  className="rounded-lg border border-[#D5E3EC] px-2.5 py-1 text-xs font-semibold text-slate-600 hover:bg-[#F0F6FA]"
                >
                  Batal Edit
                </button>
              )}
            </div>

            <form onSubmit={handleSaveLog} className="mt-4 space-y-4">
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                <div>
                  <label
                    htmlFor="log-tanggal-pertemuan"
                    className="block text-xs font-semibold text-slate-700 mb-1"
                  >
                    Tanggal Pertemuan <span className="text-rose-600">*</span>
                  </label>
                  <IndonesianDateInput
                    id="log-tanggal-pertemuan"
                    required
                    value={logTanggal}
                    onChange={setLogTanggal}
                    ariaLabel="Tanggal Pertemuan format dd/mm/yyyy"
                  />
                  <p className="mt-1 text-[11px] text-slate-500">
                    Format Indonesia:{' '}
                    <span className="font-mono font-semibold text-[#14532D] tabular-nums">
                      {formatIndonesianDateSlash(logTanggal)}
                    </span>
                  </p>
                </div>

                <div>
                  <label className="block text-xs font-semibold text-slate-700 mb-1">
                    Format Pertemuan <span className="text-rose-600">*</span>
                  </label>
                  <div className="grid grid-cols-2 gap-1.5 rounded-xl border border-[#D5E3EC] bg-[#F0F6FA]/70 p-1">
                    {FORMAT_PERTEMUAN_OPTIONS.map((fmt) => (
                      <button
                        key={fmt}
                        type="button"
                        onClick={() => setLogFormat(fmt)}
                        className={`min-h-[34px] rounded-lg text-xs font-semibold transition-colors ${
                          logFormat === fmt
                            ? 'bg-[#14532D] text-white shadow-2xs'
                            : 'text-slate-700 hover:bg-white'
                        }`}
                      >
                        {fmt}
                      </button>
                    ))}
                  </div>
                </div>
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                <div>
                  <label className="block text-xs font-semibold text-slate-700 mb-1">
                    Kelas / Rombel <span className="text-rose-600">*</span>
                  </label>
                  <select
                    value={logKelas}
                    onChange={(e) => setLogKelas(e.target.value)}
                    className={INPUT_CLASS}
                  >
                    {uniqueKelasList.length === 0 ? (
                      <option value={logKelas || 'Umum'}>{logKelas || 'Umum'}</option>
                    ) : (
                      uniqueKelasList.map((k) => (
                        <option key={k} value={k}>
                          {k}
                        </option>
                      ))
                    )}
                  </select>
                </div>

                <div>
                  <label className="block text-xs font-semibold text-slate-700 mb-1">
                    Status Kehadiran <span className="text-rose-600">*</span>
                  </label>
                  <select
                    value={logKehadiran}
                    onChange={(e) => setLogKehadiran(e.target.value as StatusKehadiranPertemuan)}
                    className={INPUT_CLASS}
                  >
                    {STATUS_KEHADIRAN_OPTIONS.map((st) => (
                      <option key={st} value={st}>
                        {st}
                      </option>
                    ))}
                  </select>
                </div>
              </div>

              <div>
                <label className="block text-xs font-semibold text-slate-700 mb-1">
                  Nama Murid / Rombel <span className="text-rose-600">*</span>
                </label>
                {logFormat === 'Individu' && studentsInLogClass.length > 0 && (
                  <select
                    value={logStudentId}
                    onChange={(e) => {
                      const chosen = studentsInLogClass.find((s) => s.id === e.target.value);
                      setLogStudentId(e.target.value);
                      if (chosen) {
                        setLogStudentName(chosen.namaLengkap);
                        setLogKelas(chosen.kelas);
                      }
                    }}
                    className={`${INPUT_CLASS} mb-2`}
                  >
                    {studentsInLogClass.map((s) => (
                      <option key={s.id} value={s.id}>
                        {s.namaLengkap} ({s.nis})
                      </option>
                    ))}
                    <option value="">Ketik nama manual...</option>
                  </select>
                )}
                <input
                  type="text"
                  required
                  value={logStudentName}
                  onChange={(e) => setLogStudentName(e.target.value)}
                  placeholder={
                    logFormat === 'Kelompok'
                      ? 'Contoh: Kelompok Rombel X KC 1'
                      : 'Nama peserta didik yang dibimbing'
                  }
                  className={INPUT_CLASS}
                />
              </div>

              <div>
                <label className="block text-xs font-semibold text-slate-700 mb-1">
                  Topik atau Masalah yang Dibahas <span className="text-rose-600">*</span>
                </label>
                <textarea
                  rows={3}
                  required
                  value={logTopik}
                  onChange={(e) => setLogTopik(formatSentenceCaseLive(e.target.value))}
                  onBlur={(e) => setLogTopik(toSentenceCase(e.target.value))}
                  placeholder="Contoh: Kesulitan memahami materi praktik dan pengaturan jadwal belajar di rumah."
                  className="w-full rounded-xl border border-[#D5E3EC] bg-[#F0F6FA]/60 px-3.5 py-2.5 text-sm text-slate-900 placeholder:text-slate-400 focus:border-[#14532D] focus:bg-white focus:outline-none focus:ring-4 focus:ring-[#14532D]/10"
                />
              </div>

              <div>
                <label className="block text-xs font-semibold text-slate-700 mb-1">
                  Rencana / Tindak Lanjut
                </label>
                <textarea
                  rows={2}
                  value={logTindakLanjut}
                  onChange={(e) => setLogTindakLanjut(formatSentenceCaseLive(e.target.value))}
                  onBlur={(e) => setLogTindakLanjut(toSentenceCase(e.target.value))}
                  placeholder="Contoh: Diberikan lembar latihan terstruktur dan jadwal pendampingan sebaya."
                  className="w-full rounded-xl border border-[#D5E3EC] bg-[#F0F6FA]/60 px-3.5 py-2.5 text-sm text-slate-900 placeholder:text-slate-400 focus:border-[#14532D] focus:bg-white focus:outline-none focus:ring-4 focus:ring-[#14532D]/10"
                />
              </div>

              <div>
                <label className="block text-xs font-semibold text-slate-700 mb-1">
                  Keterangan Tambahan
                </label>
                <input
                  type="text"
                  value={logKeterangan}
                  onChange={(e) => setLogKeterangan(formatSentenceCaseLive(e.target.value))}
                  onBlur={(e) => setLogKeterangan(toSentenceCase(e.target.value))}
                  placeholder="Opsional: Misal berlangsung di ruang Guru Wali / koordinasi wali murid"
                  className={INPUT_CLASS}
                />
              </div>

              <button
                type="submit"
                disabled={savingLog}
                className="inline-flex w-full min-h-[44px] items-center justify-center gap-2 rounded-xl bg-[#C85A32] px-4 py-2.5 text-sm font-semibold text-white hover:bg-[#A94825] disabled:opacity-60 transition-colors"
              >
                {editingLogId ? <Save className="h-4 w-4" /> : <Plus className="h-4 w-4" />}
                {savingLog
                  ? 'Menyimpan...'
                  : editingLogId
                    ? 'Simpan Perubahan Pertemuan'
                    : 'Tambah ke Log Pertemuan'}
              </button>
            </form>
          </div>

          {/* Tabel Log Pertemuan */}
          <div className="lg:col-span-7 rounded-2xl border border-[#D5E3EC] bg-white overflow-hidden shadow-2xs">
            <div className="px-5 py-4 border-b border-[#E6F0F6] flex flex-wrap items-center justify-between gap-2">
              <div>
                <h3 className="text-base font-bold text-[#14532D]">
                  Daftar Log Pertemuan Bimbingan (Lampiran C)
                </h3>
                <p className="text-xs text-slate-500 mt-0.5">
                  {scopedLogs.length} catatan pertemuan · Kehadiran {attendancePct}%
                </p>
              </div>
              <span className="inline-flex items-center gap-1.5 rounded-lg border border-[#BBF7D0] bg-[#DCFCE7] px-2.5 py-1 text-[11px] font-semibold text-[#14532D]">
                <CalendarDays className="h-3.5 w-3.5" />
                {effectiveYearLabel}
              </span>
            </div>

            <div className="overflow-x-auto">
              <table className="w-full text-left border-collapse">
                <thead>
                  <tr className="bg-[#F0F6FA] border-b border-[#D5E3EC] text-xs font-semibold text-[#14532D]">
                    <th className="px-4 py-3">Tanggal &amp; Format</th>
                    <th className="px-4 py-3">Murid / Rombel</th>
                    <th className="px-4 py-3">Topik &amp; Tindak Lanjut</th>
                    <th className="px-4 py-3">Kehadiran</th>
                    <th className="px-4 py-3 text-right">Aksi</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-[#E6F0F6] text-xs">
                  {scopedLogs.length === 0 ? (
                    <tr>
                      <td colSpan={5} className="px-4 py-12 text-center text-slate-500">
                        <Users className="mx-auto h-8 w-8 text-[#14532D]/35 mb-2" />
                        Belum ada pertemuan bimbingan yang dicatat untuk filter ini. Tambahkan
                        pertemuan pertama melalui formulir di samping.
                      </td>
                    </tr>
                  ) : (
                    scopedLogs.map((log) => {
                      const isHadir = log.statusKehadiran === 'Hadir';
                      return (
                        <tr key={log.id} className="hover:bg-[#F0F6FA]/70 transition-colors">
                          <td className="px-4 py-3 whitespace-nowrap">
                            <p className="font-mono font-semibold text-[#14532D] tabular-nums">
                              {formatIndonesianDateSlash(log.tanggalPertemuan)}
                            </p>
                            <span className="mt-1 inline-flex rounded-md border border-[#D5E3EC] bg-[#F0F6FA] px-2 py-0.5 text-[10px] font-semibold text-slate-700">
                              {log.formatPertemuan}
                            </span>
                          </td>
                          <td className="px-4 py-3">
                            <p className="font-bold text-slate-900">{log.studentName}</p>
                            <p className="text-[11px] text-slate-500">{log.kelas}</p>
                          </td>
                          <td className="px-4 py-3 max-w-[260px]">
                            <p className="font-medium text-slate-800 leading-relaxed">
                              {log.topikMasalah}
                            </p>
                            {log.tindakLanjut && (
                              <p className="mt-1 text-[11px] text-[#14532D] leading-relaxed">
                                Tindak lanjut: {log.tindakLanjut}
                              </p>
                            )}
                            {log.keterangan && (
                              <p className="mt-0.5 text-[11px] text-slate-500">
                                Ket: {log.keterangan}
                              </p>
                            )}
                          </td>
                          <td className="px-4 py-3 whitespace-nowrap">
                            <span
                              className={`inline-flex rounded-md border px-2 py-0.5 text-[11px] font-semibold ${
                                isHadir
                                  ? 'border-[#BBF7D0] bg-[#DCFCE7] text-[#14532D]'
                                  : 'border-[#F6C8B6] bg-[#FDECE6] text-[#9A3412]'
                              }`}
                            >
                              {log.statusKehadiran}
                            </span>
                          </td>
                          <td className="px-4 py-3 text-right whitespace-nowrap">
                            <div className="inline-flex items-center gap-1.5">
                              <button
                                type="button"
                                onClick={() => handleEditLog(log)}
                                aria-label={`Edit log ${log.studentName}`}
                                className="rounded-lg border border-[#D5E3EC] bg-white p-1.5 text-[#14532D] hover:bg-[#DCFCE7]/50"
                              >
                                <Pencil className="h-3.5 w-3.5" />
                              </button>
                              <button
                                type="button"
                                onClick={() => handleDeleteLog(log)}
                                aria-label={`Hapus log ${log.studentName}`}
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
        </div>
      )}

      {/* =================================================================== */}
      {/* SUB-PANEL B: RINGKASAN TEMUAN & REKOMENDASI SEMESTER (LAMPIRAN D)   */}
      {/* =================================================================== */}
      {subTab === 'semester' && (
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-start">
          <div className="lg:col-span-7 rounded-2xl border border-[#D5E3EC] bg-white p-6">
            <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-3 pb-4 border-b border-[#E6F0F6]">
              <div>
                <h3 className="text-base font-bold text-[#14532D]">
                  Ringkasan Temuan &amp; Rekomendasi Semester (Lampiran D)
                </h3>
                <p className="text-xs text-slate-500 mt-0.5">
                  Tersimpan per Tahun Ajaran dan Semester untuk dicetak pada Lampiran D.
                </p>
              </div>
              <button
                type="button"
                onClick={handleGenerateAutoSummary}
                className="inline-flex min-h-[40px] items-center justify-center gap-2 rounded-xl border border-[#14532D]/30 bg-[#DCFCE7]/70 px-3.5 py-2 text-xs font-bold text-[#14532D] hover:bg-[#DCFCE7] transition-colors whitespace-nowrap"
              >
                <Sparkles className="h-4 w-4 text-[#C85A32]" />
                Generate Otomatis dari Data Murid
              </button>
            </div>

            {savedSemesterDoc?.approved && (
              <div className="mt-4 rounded-xl border border-[#14532D]/30 bg-[#DCFCE7]/50 px-4 py-3 text-xs text-[#14532D]">
                <p className="font-bold">
                  Telah diperiksa dan disahkan oleh Kepala Sekolah pada tanggal{' '}
                  {formatIndonesianDateSlash(savedSemesterDoc.approvedAt || '')}
                  {savedSemesterDoc.approvedBy ? ` (${savedSemesterDoc.approvedBy})` : ''}.
                </p>
                {savedSemesterDoc.supervisionNote?.trim() && (
                  <p className="mt-1 text-slate-700 leading-relaxed">
                    <strong>Catatan Supervisi Kepala Sekolah:</strong>{' '}
                    {savedSemesterDoc.supervisionNote.trim()}
                  </p>
                )}
              </div>
            )}

            <form onSubmit={handleSaveSemesterReport} className="mt-5 space-y-5">
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                <div>
                  <label className="block text-xs font-semibold text-slate-700 mb-1.5">
                    Semester Pelaporan
                  </label>
                  <div className="grid grid-cols-2 gap-1.5 rounded-xl border border-[#D5E3EC] bg-[#F0F6FA]/70 p-1">
                    {(['Ganjil', 'Genap'] as SemesterType[]).map((sem) => (
                      <button
                        key={sem}
                        type="button"
                        onClick={() => setSemester(sem)}
                        className={`min-h-[36px] rounded-lg text-xs font-semibold transition-colors ${
                          semester === sem
                            ? 'bg-[#14532D] text-white shadow-2xs'
                            : 'text-slate-700 hover:bg-white'
                        }`}
                      >
                        Semester {sem}
                      </button>
                    ))}
                  </div>
                </div>

                <div>
                  <label
                    htmlFor="semester-tanggal-laporan"
                    className="block text-xs font-semibold text-slate-700 mb-1.5"
                  >
                    Tanggal Tanda Tangan Laporan (Lampiran D)
                  </label>
                  <IndonesianDateInput
                    id="semester-tanggal-laporan"
                    required
                    value={tanggalLaporan}
                    onChange={setTanggalLaporan}
                    ariaLabel="Tanggal Tanda Tangan Laporan format dd/mm/yyyy"
                  />
                  <p className="mt-1 text-[11px] text-slate-500">
                    Pratinjau tanggal laporan:{' '}
                    <strong className="font-mono text-[#14532D] tabular-nums">
                      {settings.signatureCity || 'Kota/Kabupaten'}, {formatIndonesianDateSlash(tanggalLaporan)}
                    </strong>
                  </p>
                </div>
              </div>

              <div>
                <label className="block text-sm font-semibold text-slate-800 mb-1.5">
                  Ringkasan Temuan Umum <span className="text-rose-600">*</span>
                </label>
                <textarea
                  rows={7}
                  required
                  value={ringkasanTemuan}
                  onChange={(e) => setRingkasanTemuan(formatSentenceCaseLive(e.target.value))}
                  onBlur={(e) => setRingkasanTemuan(toSentenceCase(e.target.value))}
                  placeholder="Klik tombol 'Generate Otomatis dari Data Murid' di atas untuk merangkum gaya belajar, mapel sulit, dan hambatan cita-cita murid bimbingan Anda, atau ketik langsung..."
                  className="w-full rounded-xl border border-[#D5E3EC] bg-[#F0F6FA]/60 px-3.5 py-3 text-sm text-slate-900 leading-relaxed focus:border-[#14532D] focus:bg-white focus:outline-none focus:ring-4 focus:ring-[#14532D]/10"
                />
              </div>

              <div>
                <label className="block text-sm font-semibold text-slate-800 mb-1.5">
                  Rekomendasi Tindak Lanjut
                </label>
                <textarea
                  rows={5}
                  value={rekomendasiTindakLanjut}
                  onChange={(e) =>
                    setRekomendasiTindakLanjut(formatSentenceCaseLive(e.target.value))
                  }
                  onBlur={(e) => setRekomendasiTindakLanjut(toSentenceCase(e.target.value))}
                  placeholder="Tuliskan rekomendasi tindak lanjut untuk guru mapel, Guru BK, orang tua/wali, maupun program kelas semester berikutnya..."
                  className="w-full rounded-xl border border-[#D5E3EC] bg-[#F0F6FA]/60 px-3.5 py-3 text-sm text-slate-900 leading-relaxed focus:border-[#14532D] focus:bg-white focus:outline-none focus:ring-4 focus:ring-[#14532D]/10"
                />
              </div>

              <div className="flex flex-wrap items-center justify-end gap-3 pt-2 border-t border-[#E6F0F6]">
                <button
                  type="button"
                  onClick={() => setSubTab('bundel')}
                  className="inline-flex min-h-[42px] items-center gap-2 rounded-xl border border-[#D5E3EC] bg-white px-4 py-2 text-xs sm:text-sm font-semibold text-[#14532D] hover:bg-[#F0F6FA]"
                >
                  <FileText className="h-4 w-4" />
                  Buka Pratinjau Bundel Lengkap
                </button>
                <button
                  type="submit"
                  disabled={savingSemesterReport}
                  className="inline-flex min-h-[42px] items-center gap-2 rounded-xl bg-[#C85A32] px-5 py-2 text-xs sm:text-sm font-semibold text-white hover:bg-[#A94825] disabled:opacity-60 transition-colors"
                >
                  <Save className="h-4 w-4" />
                  {savingSemesterReport ? 'Menyimpan...' : 'Simpan Laporan Semester'}
                </button>
              </div>
            </form>
          </div>

          {/* Preview Rekap Bulanan Langsung */}
          <div className="lg:col-span-5 rounded-2xl border border-[#D5E3EC] bg-white p-6">
            <h3 className="text-base font-bold text-[#14532D]">
              Pratinjau Rekap Pertemuan Bulanan
            </h3>
            <p className="text-xs text-slate-500 mt-0.5">
              Dihitung otomatis dari Log Pertemuan Bimbingan (Lampiran C).
            </p>

            <div className="mt-4 overflow-x-auto rounded-xl border border-[#D5E3EC]">
              <table className="w-full text-left border-collapse text-xs">
                <thead>
                  <tr className="bg-[#F0F6FA] border-b border-[#D5E3EC] font-semibold text-[#14532D]">
                    <th className="px-3 py-2.5">Bulan</th>
                    <th className="px-3 py-2.5 text-center">Jml</th>
                    <th className="px-3 py-2.5">Format</th>
                    <th className="px-3 py-2.5 text-right">Hadir</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-[#E6F0F6]">
                  {monthlyRecap.length === 0 ? (
                    <tr>
                      <td colSpan={4} className="px-3 py-8 text-center text-slate-500">
                        Belum ada pertemuan bimbingan yang dicatat pada Lampiran C.
                      </td>
                    </tr>
                  ) : (
                    monthlyRecap.map((row) => (
                      <tr key={row.monthKey}>
                        <td className="px-3 py-2.5 font-semibold text-slate-800">
                          {row.monthLabel}
                        </td>
                        <td className="px-3 py-2.5 text-center font-mono font-bold text-[#14532D] tabular-nums">
                          {row.totalPertemuan}
                        </td>
                        <td className="px-3 py-2.5 text-slate-600">
                          {row.individuCount} Ind · {row.kelompokCount} Klp
                        </td>
                        <td className="px-3 py-2.5 text-right font-mono font-bold text-[#C85A32] tabular-nums">
                          {row.persenKehadiran}%
                        </td>
                      </tr>
                    ))
                  )}
                </tbody>
              </table>
            </div>
          </div>
        </div>
      )}

      {/* =================================================================== */}
      {/* SUB-PANEL C: PRATINJAU, CETAK PDF & EKSPOR WORD (.DOC)              */}
      {/* =================================================================== */}
      {subTab === 'bundel' && (
        <div className="space-y-5">
          {/* Toolbar Ekspor & Lompat Bagian */}
          <div className="rounded-2xl border border-[#D5E3EC] bg-white p-5">
            <div className="flex flex-col xl:flex-row xl:items-center xl:justify-between gap-4">
              <div>
                <h3 className="text-base sm:text-lg font-bold text-[#14532D]">
                  Bundel Laporan Lengkap Guru Wali (Cover, SOP &amp; Lampiran A–D)
                </h3>
                <p className="text-xs text-slate-600 mt-0.5">
                  Siap dicetak/disimpan sebagai PDF multi-halaman A4 atau diunduh dalam format Word
                  (.doc) untuk diserahkan kepada Waka Kesiswaan / Kurikulum.
                </p>
              </div>

              <div className="flex flex-wrap items-center gap-2.5">
                <button
                  type="button"
                  disabled={isPrintingBundle}
                  onClick={handlePrintPdfBundle}
                  className="inline-flex min-h-[44px] items-center justify-center gap-2 rounded-xl bg-[#C85A32] px-4.5 py-2 text-xs sm:text-sm font-semibold text-white hover:bg-[#A94825] disabled:opacity-60 transition-colors whitespace-nowrap"
                >
                  <Printer className="h-4 w-4 shrink-0" />
                  {isPrintingBundle ? 'Menyiapkan Cetak/PDF...' : 'Cetak / Simpan PDF Lengkap'}
                </button>
                <button
                  type="button"
                  disabled={isExportingWord}
                  onClick={handleExportWordBundle}
                  className="inline-flex min-h-[44px] items-center justify-center gap-2 rounded-xl bg-[#14532D] px-4.5 py-2 text-xs sm:text-sm font-semibold text-white hover:bg-[#166534] disabled:opacity-60 transition-colors whitespace-nowrap"
                >
                  <Download className="h-4 w-4 shrink-0" />
                  {isExportingWord ? 'Menyusun Word...' : 'Unduh Word (.doc)'}
                </button>
              </div>
            </div>

            {/* Quick Section Jump Bar */}
            <div className="mt-4 pt-3.5 border-t border-[#E6F0F6] flex flex-wrap items-center gap-1.5">
              <span className="text-[11px] font-semibold text-slate-500 mr-1">
                Lompat ke Bagian:
              </span>
              {[
                { id: 'bundle-section-cover', label: 'Cover' },
                { id: 'bundle-section-sop', label: 'SOP (I–VIII)' },
                { id: 'bundle-section-lampiran-a', label: 'Lampiran A' },
                { id: 'bundle-section-lampiran-b', label: 'Lampiran B' },
                { id: 'bundle-section-lampiran-c', label: 'Lampiran C' },
                { id: 'bundle-section-lampiran-d', label: 'Lampiran D' },
              ].map((sec) => (
                <button
                  key={sec.id}
                  type="button"
                  onClick={() => jumpToBundleSection(sec.id)}
                  className="rounded-lg border border-[#D5E3EC] bg-[#F0F6FA] px-2.5 py-1 text-xs font-semibold text-[#14532D] hover:bg-[#DCFCE7] transition-colors"
                >
                  {sec.label}
                </button>
              ))}
            </div>
          </div>

          {/* Live Document Preview */}
          <div
            ref={bundlePreviewWrapperRef}
            className="rounded-2xl border border-[#D5E3EC] bg-[#E3EDF5] p-3 sm:p-6 overflow-x-auto"
          >
            <div className="mx-auto max-w-[794px] shadow-xl rounded-sm overflow-hidden bg-white">
              <GuruWaliBundleDocument
                settings={settings}
                guruName={activeStaff.nama}
                guruNip={activeStaff.nip || '-'}
                tahunPelajaranLabel={effectiveYearLabel}
                semester={semester}
                kelasScopeLabel={kelasScopeLabel}
                students={scopedStudents}
                mentoringLogs={scopedLogs}
                semesterReport={currentBundleReportData}
              />
            </div>
          </div>

          {/* Dedicated Hidden Export Node */}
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
            <GuruWaliBundleDocument
              ref={bundleExportRef}
              settings={settings}
              guruName={activeStaff.nama}
              guruNip={activeStaff.nip || '-'}
              tahunPelajaranLabel={effectiveYearLabel}
              semester={semester}
              kelasScopeLabel={kelasScopeLabel}
              students={scopedStudents}
              mentoringLogs={scopedLogs}
              semesterReport={currentBundleReportData}
            />
          </div>
        </div>
      )}
    </div>
  );
}
