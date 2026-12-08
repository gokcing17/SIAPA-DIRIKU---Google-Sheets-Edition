import React, { useEffect, useMemo, useRef, useState } from 'react';
import {
  AlertCircle,
  CheckCircle2,
  Download,
  FileSearch,
  MessageCircle,
  Search,
  User,
  X,
} from 'lucide-react';
import {
  REPORT_LAYOUT_OPTIONS,
  formatFirestoreDateId,
  getReportLayoutMeta,
  resolveGuruWaliWhatsapp,
  type AcademicYear,
  type ReportLayoutType,
  type RombelItem,
  type SchoolSettings,
  type StudentProfile,
} from '../types';
import { lookupStudentSubmission } from '../services/googleSheetsService';
import { exportElementToA4Pdf } from '../utils/exportPdfPrint';
import { ReportDocument } from './ReportDocument';
import { useToast } from './ToastProvider';

interface StudentStatusModalProps {
  isOpen: boolean;
  onClose: () => void;
  settings: SchoolSettings;
  activeAcademicYear?: AcademicYear;
  activeRombels?: RombelItem[];
  allRombels?: RombelItem[];
  onFillFormNow: (prefill: {
    nis?: string;
    kelas?: string;
    namaLengkap?: string;
    existingStudent?: StudentProfile;
  }) => void;
}

type LookupMode = 'nis' | 'kelas_nama';

export function StudentStatusModal({
  isOpen,
  onClose,
  settings,
  activeAcademicYear,
  activeRombels,
  allRombels,
  onFillFormNow,
}: StudentStatusModalProps) {
  const { showToast } = useToast();

  const classOptions = useMemo(() => {
    if (activeRombels && activeRombels.length > 0) {
      return activeRombels.map((r) => ({
        id: r.id,
        kelas: r.namaKelas,
        konsentrasiKeahlian: r.konsentrasiKeahlian,
      }));
    }
    return settings.classes;
  }, [activeRombels, settings.classes]);

  const [lookupMode, setLookupMode] = useState<LookupMode>('nis');
  const [nisInput, setNisInput] = useState('');
  const [kelasInput, setKelasInput] = useState(classOptions[0]?.kelas || '');
  const [namaInput, setNamaInput] = useState('');
  const [isSearching, setIsSearching] = useState(false);
  const [hasSearched, setHasSearched] = useState(false);
  const [foundStudent, setFoundStudent] = useState<StudentProfile | null>(null);
  const [isExportingPdf, setIsExportingPdf] = useState(false);
  const [selectedProofLayout, setSelectedProofLayout] = useState<ReportLayoutType>('resmi');

  const pdfRef = useRef<HTMLDivElement | null>(null);

  useEffect(() => {
    if (!kelasInput && classOptions.length > 0) {
      setKelasInput(classOptions[0].kelas);
    }
  }, [classOptions, kelasInput]);

  useEffect(() => {
    if (!isOpen) return;
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') onClose();
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [isOpen, onClose]);

  const submissionDateFormatted = useMemo(() => {
    if (!foundStudent) return '';
    return formatFirestoreDateId(foundStudent.createdAt);
  }, [foundStudent]);

  const whatsappTarget = useMemo(() => {
    if (!foundStudent) {
      return { nomorWa: '', guruWaliName: '', source: 'settings' as const };
    }
    const rombelSource =
      allRombels && allRombels.length > 0 ? allRombels : activeRombels || [];
    return resolveGuruWaliWhatsapp(foundStudent, rombelSource, settings.whatsappGuruWali);
  }, [foundStudent, allRombels, activeRombels, settings.whatsappGuruWali]);

  const whatsappHref = useMemo(() => {
    if (!foundStudent) return '#';
    const waNumber = whatsappTarget.nomorWa;
    const greetingTarget = whatsappTarget.guruWaliName
      ? `Bapak/Ibu ${whatsappTarget.guruWaliName} (Guru Wali)`
      : `Bapak/Ibu Guru Wali`;
    const text = [
      `Assalamu'alaikum / Selamat pagi ${greetingTarget},`,
      `Berikut konfirmasi bukti pengisian *SIAPA DIRIKU? (Pemetaan Profil & Asesmen Diagnostik)* saya:`,
      ``,
      `• Tahun Ajaran: ${foundStudent.tahunAjaranLabel || activeAcademicYear?.label || settings.academicYear}`,
      `• Nama: ${foundStudent.namaLengkap}`,
      `• NIS/NISN: ${foundStudent.nis}`,
      `• Kelas: ${foundStudent.kelas} (${foundStudent.konsentrasiKeahlian})`,
      `• Gaya Belajar Dominan: ${foundStudent.gayaBelajar}`,
      `• Tanggal Pengisian: ${submissionDateFormatted}`,
      ``,
      `Terima kasih atas bimbingannya.`,
    ].join('\n');
    const encoded = encodeURIComponent(text);
    return waNumber ? `https://wa.me/${waNumber}?text=${encoded}` : `https://wa.me/?text=${encoded}`;
  }, [
    foundStudent,
    whatsappTarget,
    settings.academicYear,
    activeAcademicYear?.label,
    submissionDateFormatted,
  ]);

  if (!isOpen) return null;

  const handleSearch = async (e: React.FormEvent) => {
    e.preventDefault();
    if (lookupMode === 'nis' && !nisInput.trim()) {
      showToast('warning', 'Masukkan NIS / NISN terlebih dahulu');
      return;
    }
    if (lookupMode === 'kelas_nama' && (!kelasInput.trim() || !namaInput.trim())) {
      showToast('warning', 'Pilih kelas dan ketik nama lengkap terlebih dahulu');
      return;
    }

    setIsSearching(true);
    setHasSearched(false);
    setFoundStudent(null);

    try {
      const result =
        lookupMode === 'nis'
          ? await lookupStudentSubmission({
              mode: 'nis',
              nis: nisInput.trim(),
              tahunAjaranId: activeAcademicYear?.id,
            })
          : await lookupStudentSubmission({
              mode: 'kelas_nama',
              kelas: kelasInput.trim(),
              namaLengkap: namaInput.trim(),
              tahunAjaranId: activeAcademicYear?.id,
            });

      setFoundStudent(result);
      setHasSearched(true);
    } catch (err) {
      showToast(
        'error',
        'Gagal mengecek database',
        err instanceof Error ? err.message : 'Periksa koneksi internet Anda lalu coba lagi.'
      );
    } finally {
      setIsSearching(false);
    }
  };

  const handleDownloadPdf = async () => {
    if (!foundStudent || !pdfRef.current) return;
    setIsExportingPdf(true);
    try {
      const safeName = foundStudent.namaLengkap.replace(/[^a-zA-Z0-9]+/g, '_');
      const themeMeta = getReportLayoutMeta(selectedProofLayout);
      await exportElementToA4Pdf(
        pdfRef.current,
        `Bukti_SIAPA_DIRIKU_${safeName}_${themeMeta.fileSuffix}.pdf`
      );
      showToast(
        'success',
        `Bukti PDF (${themeMeta.label}) berhasil diunduh`,
        'Dokumen 1 halaman A4 siap disimpan.'
      );
    } catch (err) {
      showToast(
        'error',
        'Gagal membuat PDF',
        err instanceof Error ? err.message : 'Silakan coba kembali.'
      );
    } finally {
      setIsExportingPdf(false);
    }
  };

  const handleGoFillForm = () => {
    onFillFormNow({
      nis: lookupMode === 'nis' ? nisInput.trim() : undefined,
      kelas: lookupMode === 'kelas_nama' ? kelasInput.trim() : undefined,
      namaLengkap: lookupMode === 'kelas_nama' ? namaInput.trim() : undefined,
    });
    onClose();
  };

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center bg-[#0F2417]/50 backdrop-blur-[2px] p-4 overflow-y-auto"
      role="dialog"
      aria-modal="true"
      aria-labelledby="cek-status-title"
    >
      <div className="my-auto w-full max-w-xl rounded-3xl border border-[#D5E3EC] bg-white shadow-2xl overflow-hidden">
        {/* Header */}
        <div className="flex items-start justify-between gap-4 px-6 py-5 border-b border-[#E6F0F6] bg-[#F0F6FA]/75">
          <div className="flex items-start gap-3">
            <div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl bg-[#14532D] text-white">
              <FileSearch className="h-5 w-5" />
            </div>
            <div>
              <h2 id="cek-status-title" className="text-lg font-bold text-[#14532D]">
                Cek Apakah Saya Sudah Mengisi
              </h2>
              <p className="mt-0.5 text-xs text-slate-600">
                Periksa status datamu pada{' '}
                <strong className="text-[#14532D]">
                  {activeAcademicYear?.label || settings.academicYear}
                </strong>{' '}
                dan unduh ulang bukti pengisian PDF 1 halaman A4.
              </p>
            </div>
          </div>
          <button
            type="button"
            onClick={onClose}
            aria-label="Tutup jendela cek status"
            className="rounded-lg p-1.5 text-slate-400 hover:bg-white hover:text-[#14532D] transition-colors"
          >
            <X className="h-5 w-5" />
          </button>
        </div>

        {/* Body */}
        <div className="p-6 space-y-5 max-h-[80vh] overflow-y-auto">
          {/* Mode Toggle */}
          <div className="grid grid-cols-2 gap-1.5 rounded-2xl bg-[#F0F6FA] border border-[#D5E3EC] p-1">
            <button
              type="button"
              onClick={() => {
                setLookupMode('nis');
                setHasSearched(false);
                setFoundStudent(null);
              }}
              className={`min-h-[38px] rounded-xl px-3 py-1.5 text-xs font-semibold transition-colors whitespace-nowrap ${
                lookupMode === 'nis'
                  ? 'bg-white text-[#14532D] shadow-xs'
                  : 'text-slate-600 hover:text-[#14532D]'
              }`}
            >
              Cek dengan NIS / NISN
            </button>
            <button
              type="button"
              onClick={() => {
                setLookupMode('kelas_nama');
                setHasSearched(false);
                setFoundStudent(null);
              }}
              className={`min-h-[38px] rounded-xl px-3 py-1.5 text-xs font-semibold transition-colors whitespace-nowrap ${
                lookupMode === 'kelas_nama'
                  ? 'bg-white text-[#14532D] shadow-xs'
                  : 'text-slate-600 hover:text-[#14532D]'
              }`}
            >
              Cek dengan Kelas &amp; Nama
            </button>
          </div>

          {/* Search Form */}
          <form onSubmit={handleSearch} className="space-y-3.5">
            {lookupMode === 'nis' ? (
              <div>
                <label className="block text-sm font-semibold text-slate-800 mb-1.5">
                  Nomor Induk Siswa (NIS / NISN)
                </label>
                <input
                  type="text"
                  required
                  value={nisInput}
                  onChange={(e) => setNisInput(e.target.value)}
                  placeholder="Masukkan NIS atau NISN yang pernah kamu isi"
                  className="w-full min-h-[44px] rounded-2xl border border-[#D5E3EC] bg-[#F0F6FA]/60 px-3.5 py-2.5 text-sm font-mono tabular-nums text-slate-900 placeholder:font-sans placeholder:text-slate-400 focus:border-[#14532D] focus:bg-white focus:outline-none focus:ring-4 focus:ring-[#14532D]/10"
                />
              </div>
            ) : (
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                <div>
                  <label className="block text-sm font-semibold text-slate-800 mb-1.5">
                    Pilih Kelas / Rombel
                  </label>
                  <select
                    value={kelasInput}
                    onChange={(e) => setKelasInput(e.target.value)}
                    className="w-full min-h-[44px] rounded-2xl border border-[#D5E3EC] bg-[#F0F6FA]/60 px-3 py-2 text-sm text-slate-900 focus:border-[#14532D] focus:bg-white focus:outline-none focus:ring-4 focus:ring-[#14532D]/10"
                  >
                    {classOptions.map((cls) => (
                      <option key={cls.id} value={cls.kelas}>
                        {cls.kelas} — {cls.konsentrasiKeahlian}
                      </option>
                    ))}
                  </select>
                </div>
                <div>
                  <label className="block text-sm font-semibold text-slate-800 mb-1.5">
                    Nama Lengkap
                  </label>
                  <input
                    type="text"
                    required
                    value={namaInput}
                    onChange={(e) => setNamaInput(e.target.value)}
                    placeholder="Ketik nama lengkap sesuai isian"
                    className="w-full min-h-[44px] rounded-2xl border border-[#D5E3EC] bg-[#F0F6FA]/60 px-3.5 py-2.5 text-sm text-slate-900 placeholder:text-slate-400 focus:border-[#14532D] focus:bg-white focus:outline-none focus:ring-4 focus:ring-[#14532D]/10"
                  />
                </div>
              </div>
            )}

            <button
              type="submit"
              disabled={isSearching}
              className="inline-flex w-full min-h-[46px] items-center justify-center gap-2 rounded-2xl bg-[#C85A32] px-5 py-2.5 text-sm font-semibold text-white hover:bg-[#A94825] disabled:opacity-60 transition-colors"
            >
              <Search className="h-4 w-4" />
              {isSearching ? 'Mengecek ke Google Sheets...' : 'Cek Status Pengisian'}
            </button>
          </form>

          {/* Result: FOUND */}
          {hasSearched && foundStudent && (
            <div className="rounded-2xl border border-[#BBF7D0] bg-[#DCFCE7]/55 p-5 space-y-4">
              <div className="flex items-start gap-3">
                <CheckCircle2 className="h-6 w-6 shrink-0 text-[#14532D] mt-0.5" />
                <div>
                  <h3 className="text-base font-bold text-[#14532D]">
                    Data Kamu Sudah Tercatat!
                  </h3>
                  <p className="text-xs text-[#14532D]/85 mt-0.5">
                    Profil refleksi SIAPA DIRIKU? milikmu sudah tersimpan rapi di database sekolah.
                  </p>
                </div>
              </div>

              <div className="rounded-xl border border-[#D5E3EC] bg-white p-4 flex items-start gap-4">
                <div className="h-20 w-16 shrink-0 overflow-hidden rounded-lg border border-[#D5E3EC] bg-[#F0F6FA] flex items-center justify-center">
                  {foundStudent.photoUrl ? (
                    <img
                      src={foundStudent.photoUrl}
                      alt={foundStudent.namaLengkap}
                      referrerPolicy="no-referrer"
                      className="h-full w-full object-cover"
                    />
                  ) : (
                    <User className="h-6 w-6 text-slate-400" />
                  )}
                </div>

                <dl className="flex-1 min-w-0 space-y-1.5 text-xs">
                  <div className="flex justify-between gap-2">
                    <dt className="text-slate-500">Tahun Ajaran</dt>
                    <dd className="font-semibold text-[#14532D] text-right">
                      {foundStudent.tahunAjaranLabel || activeAcademicYear?.label || settings.academicYear}
                    </dd>
                  </div>
                  <div className="flex justify-between gap-2">
                    <dt className="text-slate-500">Nama Lengkap</dt>
                    <dd className="font-bold text-[#14532D] text-right truncate">
                      {foundStudent.namaLengkap}
                    </dd>
                  </div>
                  <div className="flex justify-between gap-2">
                    <dt className="text-slate-500">NIS / NISN</dt>
                    <dd className="font-mono font-semibold text-slate-900 tabular-nums text-right">
                      {foundStudent.nis}
                    </dd>
                  </div>
                  <div className="flex justify-between gap-2">
                    <dt className="text-slate-500">Kelas</dt>
                    <dd className="font-semibold text-slate-800 text-right">
                      {foundStudent.kelas}
                    </dd>
                  </div>
                  <div className="flex justify-between gap-2">
                    <dt className="text-slate-500">Gaya Belajar</dt>
                    <dd className="text-right">
                      <span className="inline-flex rounded-md border border-[#F6C8B6] bg-[#FDECE6] px-2 py-0.5 font-semibold text-[#9A3412]">
                        {foundStudent.gayaBelajar}
                      </span>
                    </dd>
                  </div>
                  <div className="flex justify-between gap-2">
                    <dt className="text-slate-500">Tanggal Pengisian</dt>
                    <dd className="font-semibold text-[#14532D] text-right">
                      {submissionDateFormatted}
                    </dd>
                  </div>
                </dl>
              </div>

              {/* Bar Pemilih 5 Tema Desain Bukti Pengisian Murid */}
              <div className="rounded-xl border border-[#BBF7D0] bg-white/90 p-3">
                <div className="flex items-center justify-between gap-2 mb-2">
                  <span className="text-[11px] font-bold text-[#14532D]">
                    Pilih Tema Desain Bukti PDF (A4):
                  </span>
                  <span className="text-[11px] font-semibold text-[#C85A32]">
                    {getReportLayoutMeta(selectedProofLayout).label}
                  </span>
                </div>
                <div className="grid grid-cols-2 sm:grid-cols-5 gap-1.5">
                  {REPORT_LAYOUT_OPTIONS.map((opt, idx) => {
                    const active = selectedProofLayout === opt.id;
                    return (
                      <button
                        key={opt.id}
                        type="button"
                        onClick={() => setSelectedProofLayout(opt.id)}
                        className={`flex items-center justify-center gap-1.5 rounded-lg px-2 py-1.5 text-[11px] font-semibold transition-all cursor-pointer ${
                          active
                            ? 'bg-[#14532D] text-white shadow-2xs'
                            : 'bg-[#F0F6FA] text-slate-700 border border-[#D5E3EC] hover:border-[#14532D]/40'
                        }`}
                      >
                        <span
                          className="h-2 w-2 rounded-full shrink-0 border border-white/60"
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

              <div className="flex flex-col sm:flex-row gap-2.5 pt-1">
                <button
                  type="button"
                  disabled={isExportingPdf}
                  onClick={handleDownloadPdf}
                  className="inline-flex flex-1 min-h-[42px] items-center justify-center gap-2 rounded-xl bg-[#C85A32] px-4 py-2 text-xs font-semibold text-white hover:bg-[#A94825] disabled:opacity-60 transition-colors whitespace-nowrap"
                >
                  <Download className="h-4 w-4 shrink-0" />
                  {isExportingPdf
                    ? 'Menyiapkan PDF...'
                    : `Unduh Bukti PDF (${getReportLayoutMeta(selectedProofLayout).label})`}
                </button>
                <a
                  href={whatsappHref}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="inline-flex flex-1 min-h-[42px] items-center justify-center gap-2 rounded-xl bg-[#14532D] px-4 py-2 text-xs font-semibold text-white hover:bg-[#166534] transition-colors whitespace-nowrap"
                >
                  <MessageCircle className="h-4 w-4 shrink-0" />
                  Kirim Konfirmasi via WhatsApp
                </a>
              </div>

              <button
                type="button"
                onClick={() => {
                  onFillFormNow({
                    nis: foundStudent.nis,
                    kelas: foundStudent.kelas,
                    namaLengkap: foundStudent.namaLengkap,
                    existingStudent: foundStudent,
                  });
                  onClose();
                }}
                className="inline-flex w-full min-h-[40px] items-center justify-center gap-2 rounded-xl border border-[#14532D]/30 bg-white px-4 py-2 text-xs font-semibold text-[#14532D] hover:bg-[#DCFCE7]/60 transition-colors"
              >
                Perbarui Refleksi Semester Ini
              </button>

              {whatsappTarget.nomorWa && (
                <p className="text-center text-[11px] text-[#14532D]/85">
                  Tujuan WhatsApp:{' '}
                  <strong className="text-[#14532D]">
                    {whatsappTarget.guruWaliName || 'Guru Wali'}
                  </strong>{' '}
                  (<span className="font-mono tabular-nums">+{whatsappTarget.nomorWa}</span>)
                </p>
              )}
            </div>
          )}

          {/* Result: NOT FOUND */}
          {hasSearched && !foundStudent && (
            <div className="rounded-2xl border border-[#F6C8B6] bg-[#FDECE6] p-5 space-y-3.5">
              <div className="flex items-start gap-3">
                <AlertCircle className="h-5 w-5 shrink-0 text-[#C85A32] mt-0.5" />
                <div>
                  <h3 className="text-sm font-bold text-[#9A3412]">
                    Data Belum Tercatat di Database
                  </h3>
                  <p className="mt-1 text-xs text-[#9A3412]/90 leading-relaxed">
                    {lookupMode === 'nis'
                      ? `NIS / NISN "${nisInput.trim()}" belum ditemukan dalam catatan pengisian SIAPA DIRIKU?. Pastikan penulisan angka benar atau segera isi formulirmu sekarang.`
                      : `Data atas nama "${namaInput.trim()}" di kelas ${kelasInput} belum ditemukan. Pastikan ejaan nama sesuai atau segera isi formulirmu sekarang.`}
                  </p>
                </div>
              </div>

              <button
                type="button"
                onClick={handleGoFillForm}
                className="inline-flex w-full min-h-[42px] items-center justify-center gap-2 rounded-xl bg-[#14532D] px-4 py-2 text-xs font-semibold text-white hover:bg-[#166534] transition-colors"
              >
                Isi Formulir Sekarang
              </button>
            </div>
          )}
        </div>
      </div>

      {/* Off-screen A4 node for instant Proof PDF download */}
      {foundStudent && (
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
            ref={pdfRef}
            student={foundStudent}
            settings={settings}
            layout={selectedProofLayout}
          />
        </div>
      )}
    </div>
  );
}
