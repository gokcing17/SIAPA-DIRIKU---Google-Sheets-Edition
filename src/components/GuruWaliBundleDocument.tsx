import React, { useState } from 'react';
import {
  DEFAULT_ASPEK_KARAKTER,
  DEFAULT_KARAKTER_SOSIAL_EMOSIONAL,
  formatBirthDateId,
  formatIndonesianDateSlash,
  getActiveHambatanList,
  getShortBmwLabel,
  getShortSkalaRefleksi,
  getTodayIsoLocal,
  type MentoringLog,
  type SchoolSettings,
  type SemesterType,
  type StudentProfile,
} from '../types';
import { useTransparentLogoUrl } from './ReportDocument';
import guruWaliCoverIllustration from '../assets/images/guru_wali_mentoring_cover_1796178972786.jpg';

export interface MonthlyMeetingRecapRow {
  monthKey: string;
  monthLabel: string;
  totalPertemuan: number;
  individuCount: number;
  kelompokCount: number;
  hadirCount: number;
  izinCount: number;
  sakitCount: number;
  alphaCount: number;
  persenKehadiran: number;
}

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

export function computeMonthlyMeetingRecap(logs: MentoringLog[]): MonthlyMeetingRecapRow[] {
  const map = new Map<string, MonthlyMeetingRecapRow>();

  logs.forEach((log) => {
    const rawDate = (log.tanggalPertemuan || '').trim();
    let monthKey = 'Lainnya';
    let monthLabel = 'Lainnya';

    if (/^\d{4}-\d{2}/.test(rawDate)) {
      const [yearStr, monthStr] = rawDate.split('-');
      const monthIdx = Number(monthStr) - 1;
      if (monthIdx >= 0 && monthIdx < 12) {
        monthKey = `${yearStr}-${monthStr}`;
        monthLabel = `${BULAN_ID[monthIdx]} ${yearStr}`;
      }
    }

    const existing = map.get(monthKey) || {
      monthKey,
      monthLabel,
      totalPertemuan: 0,
      individuCount: 0,
      kelompokCount: 0,
      hadirCount: 0,
      izinCount: 0,
      sakitCount: 0,
      alphaCount: 0,
      persenKehadiran: 0,
    };

    existing.totalPertemuan += 1;
    if (log.formatPertemuan === 'Individu') existing.individuCount += 1;
    else existing.kelompokCount += 1;

    if (log.statusKehadiran === 'Hadir') existing.hadirCount += 1;
    else if (log.statusKehadiran === 'Izin') existing.izinCount += 1;
    else if (log.statusKehadiran === 'Sakit') existing.sakitCount += 1;
    else existing.alphaCount += 1;

    existing.persenKehadiran =
      existing.totalPertemuan > 0
        ? Math.round((existing.hadirCount / existing.totalPertemuan) * 100)
        : 0;

    map.set(monthKey, existing);
  });

  return Array.from(map.values()).sort((a, b) => a.monthKey.localeCompare(b.monthKey));
}

function formatDateIdShort(rawDate: string): string {
  if (!rawDate) return '-';
  return formatIndonesianDateSlash(rawDate);
}

/**
 * Official 5-Line Centered School Letterhead (Kop Surat Resmi) for Guru Wali Bundle (Cover, SOP, Lampiran A–D)
 */
export function BundleOfficialKopSurat({
  settings,
  cleanedLogoUrl,
}: {
  settings: SchoolSettings;
  cleanedLogoUrl: string;
}) {
  const outerBorderStyle: React.CSSProperties =
    settings.kopBorderStyle === 'double'
      ? { borderBottom: '3px solid #111827', paddingBottom: '2px', marginBottom: '12px' }
      : settings.kopBorderStyle === 'solid'
        ? { borderBottom: '1.5px solid #111827', paddingBottom: '8px', marginBottom: '12px' }
        : { paddingBottom: '6px', marginBottom: '10px' };

  return (
    <div style={{ fontFamily: "Georgia, 'Times New Roman', Times, serif", ...outerBorderStyle }}>
      <table
        style={{
          width: '100%',
          borderCollapse: 'collapse',
          borderBottom: settings.kopBorderStyle === 'double' ? '1px solid #111827' : 'none',
        }}
      >
        <tbody>
          <tr>
            <td
              style={{
                width: '84px',
                verticalAlign: 'middle',
                textAlign: 'center',
                paddingBottom: settings.kopBorderStyle === 'double' ? '6px' : '0px',
              }}
            >
              {cleanedLogoUrl ? (
                <img
                  src={cleanedLogoUrl}
                  data-word-role="logo"
                  alt="Logo Sekolah"
                  referrerPolicy="no-referrer"
                  style={{
                    width: '74px',
                    height: '74px',
                    objectFit: 'contain',
                    display: 'block',
                    margin: '0 auto',
                  }}
                />
              ) : (
                <div
                  style={{
                    width: '64px',
                    height: '64px',
                    borderRadius: '50%',
                    backgroundColor: '#14532D',
                    color: '#FFFFFF',
                    fontWeight: 800,
                    fontSize: '12pt',
                    lineHeight: '64px',
                    textAlign: 'center',
                    margin: '0 auto',
                  }}
                >
                  LOGO
                </div>
              )}
            </td>
            <td
              style={{
                verticalAlign: 'middle',
                textAlign: 'center',
                paddingRight: '52px',
                paddingBottom: settings.kopBorderStyle === 'double' ? '6px' : '0px',
                color: '#111827',
              }}
            >
              {settings.headerLine1?.trim() && (
                <div style={{ fontSize: '10.5pt', fontWeight: 700, lineHeight: 1.22 }}>
                  {settings.headerLine1.trim()}
                </div>
              )}
              {settings.headerLine2?.trim() && (
                <div style={{ fontSize: '10.5pt', fontWeight: 700, lineHeight: 1.22 }}>
                  {settings.headerLine2.trim()}
                </div>
              )}
              <div style={{ fontSize: '14pt', fontWeight: 700, lineHeight: 1.25, marginTop: '1px' }}>
                {settings.schoolName?.trim() || 'SMK NEGERI 2 JOMBANG'}
              </div>
              {settings.schoolAddress?.trim() && (
                <div style={{ fontSize: '8.5pt', lineHeight: 1.28, marginTop: '2px' }}>
                  {settings.schoolAddress.trim()}
                </div>
              )}
              {settings.schoolContactLine?.trim() && (
                <div
                  style={{
                    fontSize: '8.4pt',
                    lineHeight: 1.26,
                    marginTop: '1.5px',
                    color: '#111827',
                  }}
                >
                  {settings.schoolContactLine.trim()}
                </div>
              )}
            </td>
          </tr>
        </tbody>
      </table>
    </div>
  );
}

export interface GuruWaliBundleDocumentProps {
  settings: SchoolSettings;
  guruName: string;
  guruNip: string;
  tahunPelajaranLabel: string;
  semester: SemesterType;
  kelasScopeLabel: string;
  students: StudentProfile[];
  mentoringLogs: MentoringLog[];
  semesterReport: {
    ringkasanTemuanUmum: string;
    rekomendasiTindakLanjut: string;
    tanggalLaporan: string;
    approved?: boolean;
    approvedAt?: string;
    approvedBy?: string;
    approvedByNip?: string;
    supervisionNote?: string;
  };
}

const SOP_POINTS: { num: string; title: string; items: string[] }[] = [
  {
    num: 'I',
    title: 'Dasar Hukum & Tujuan Pelaksanaan',
    items: [
      'Permendikdasmen Nomor 11 Tahun 2025 tentang Pemenuhan Beban Kerja Guru yang menegaskan peran Guru Wali dalam pendampingan akademik, karakter, sosial-emosional, dan pengembangan karier peserta didik secara berkelanjutan.',
      'Menjamin setiap peserta didik SMK memperoleh pendampingan personal yang terstruktur sejak asesmen diagnostik awal hingga perencanaan pasca-kelulusan (Bekerja, Melanjutkan Kuliah, atau Wirausaha).',
    ],
  },
  {
    num: 'II',
    title: 'Sasaran & Ruang Lingkup Pendampingan',
    items: [
      'Seluruh peserta didik pada kelas/rombel bimbingan Guru Wali di satuan pendidikan jenjang SMK.',
      'Ruang lingkup meliputi aspek Akademik, Karakter, Sosial-Emosional, Kedisiplinan, serta Potensi & Minat.',
    ],
  },
  {
    num: 'III',
    title: 'Tahap 1 — Asesmen Diagnostik & Pemetaan Profil Awal (Lampiran A)',
    items: [
      'Peserta didik mengisi instrumen reflektif SIAPA DIRIKU? di awal tahun pelajaran/semester untuk memetakan identitas keluarga, gaya belajar, mata pelajaran diminati/sulit, kondisi kesehatan, dan hambatan cita-cita.',
      'Guru Wali memverifikasi kelengkapan data murid bimbingan serta menyusun Daftar Murid Bimbingan beserta kontak orang tua/wali dan catatan khusus.',
    ],
  },
  {
    num: 'IV',
    title: 'Tahap 2 — Pemantauan Perkembangan Individu 5 Aspek (Lampiran B)',
    items: [
      'Guru Wali menelaah profil diagnostik tiap murid ke dalam 5 aspek pemantauan (Akademik, Karakter, Sosial-Emosional, Kedisiplinan, Potensi & Minat).',
      'Guru Wali menetapkan kategori pendampingan (Reguler, Penguatan Akademik, atau Koordinasi Wali Murid / BK) dan menyusun rencana tindak lanjut individual.',
    ],
  },
  {
    num: 'V',
    title: 'Tahap 3 — Pelaksanaan Pertemuan Bimbingan & Jurnal Log (Lampiran C)',
    items: [
      'Guru Wali melaksanakan pertemuan bimbingan secara terencana dalam format Individu maupun Kelompok sesuai prioritas kebutuhan murid.',
      'Setiap pertemuan dicatat pada Log Pertemuan Bimbingan yang memuat tanggal, format, murid/rombel, topik/masalah, tindak lanjut, dan status kehadiran.',
    ],
  },
  {
    num: 'VI',
    title: 'Tahap 4 — Koordinasi & Kolaborasi Lintas Pihak',
    items: [
      'Apabila ditemukan hambatan akademik berat, kondisi kesehatan khusus, atau kendala sosial-emosional/finansial, Guru Wali berkoordinasi dengan Guru Mata Pelajaran, Guru BK, Wali Kelas, serta Orang Tua/Wali.',
    ],
  },
  {
    num: 'VII',
    title: 'Tahap 5 — Rekapitulasi Bulanan & Pelaporan Akhir Semester (Lampiran D)',
    items: [
      'Pada akhir semester (Ganjil/Genap), Guru Wali menyusun rekapitulasi frekuensi pertemuan bulanan, persentase kehadiran, ringkasan temuan umum, serta rekomendasi tindak lanjut.',
      'Bundel laporan lengkap diserahkan kepada Wakil Kepala Sekolah Bidang Kesiswaan/Kurikulum dan Kepala Sekolah sebagai bukti kinerja Guru Wali.',
    ],
  },
  {
    num: 'VIII',
    title: 'Etika Pendampingan & Kerahasiaan Data',
    items: [
      'Seluruh catatan diagnostik, refleksi diri, kondisi keluarga, dan riwayat kesehatan peserta didik bersifat rahasia dan hanya digunakan untuk kepentingan pembinaan pendidikan.',
      'Pendekatan komunikasi mengedepankan empati, dialog positif, dan penghargaan terhadap keunikan potensi setiap murid.',
    ],
  },
];

const TABLE_HEADER_CELL: React.CSSProperties = {
  backgroundColor: '#14532D',
  color: '#FFFFFF',
  fontWeight: 700,
  fontSize: '9.5pt',
  padding: '7px 8px',
  border: '1px solid #14532D',
  textAlign: 'left',
  verticalAlign: 'middle',
};

const TABLE_CELL: React.CSSProperties = {
  padding: '6px 8px',
  border: '1px solid #CBD5E1',
  fontSize: '9pt',
  color: '#1E293B',
  verticalAlign: 'top',
  lineHeight: 1.4,
};

export const GuruWaliBundleDocument = React.forwardRef<
  HTMLDivElement,
  GuruWaliBundleDocumentProps
>(function GuruWaliBundleDocument(
  {
    settings,
    guruName,
    guruNip,
    tahunPelajaranLabel,
    semester,
    kelasScopeLabel,
    students,
    mentoringLogs,
    semesterReport,
  },
  ref
) {
  const [coverFailed, setCoverFailed] = useState(false);
  const cleanedLogoUrl = useTransparentLogoUrl(settings.logoUrl);

  const monthlyRecap = computeMonthlyMeetingRecap(mentoringLogs);
  const totalPertemuan = mentoringLogs.length;
  const totalIndividu = mentoringLogs.filter((l) => l.formatPertemuan === 'Individu').length;
  const totalKelompok = mentoringLogs.filter((l) => l.formatPertemuan === 'Kelompok').length;
  const totalHadir = mentoringLogs.filter((l) => l.statusKehadiran === 'Hadir').length;
  const overallKehadiranPct =
    totalPertemuan > 0 ? Math.round((totalHadir / totalPertemuan) * 100) : 0;

  const sortedStudents = [...students].sort((a, b) => {
    const clsCmp = (a.kelas || '').localeCompare(b.kelas || '');
    if (clsCmp !== 0) return clsCmp;
    return (a.namaLengkap || '').localeCompare(b.namaLengkap || '');
  });

  const sortedLogsAsc = [...mentoringLogs].sort((a, b) =>
    (a.tanggalPertemuan || '').localeCompare(b.tanggalPertemuan || '')
  );

  const formattedSigDate = formatIndonesianDateSlash(
    semesterReport.tanggalLaporan || getTodayIsoLocal()
  );

  return (
    <div
      ref={ref}
      className="bundle-doc-root"
      style={{
        width: '100%',
        maxWidth: '794px',
        margin: '0 auto',
        backgroundColor: '#FFFFFF',
        color: '#1E293B',
        fontFamily: "'Plus Jakarta Sans', 'Segoe UI', Arial, sans-serif",
        padding: '28px 34px',
        boxSizing: 'border-box',
      }}
    >
      {/* ================================================================= */}
      {/* BAGIAN 1: COVER LAPORAN GURU WALI                                 */}
      {/* ================================================================= */}
      <section
        id="bundle-section-cover"
        style={{
          backgroundColor: '#F0F6FA',
          border: '2px solid #14532D',
          borderRadius: '14px',
          padding: '26px 28px',
          minHeight: '960px',
          display: 'flex',
          flexDirection: 'column',
          justifyContent: 'space-between',
        }}
      >
        {/* Top Accent & School Kop */}
        <div>
          <div
            style={{
              height: '7px',
              backgroundColor: '#C85A32',
              borderRadius: '6px',
              marginBottom: '18px',
            }}
          />

          <BundleOfficialKopSurat settings={settings} cleanedLogoUrl={cleanedLogoUrl} />

          {/* Badge Tahun Pelajaran */}
          <div style={{ textAlign: 'center', marginTop: '14px', marginBottom: '12px' }}>
            <span
              style={{
                display: 'inline-block',
                backgroundColor: '#DCFCE7',
                border: '1.5px solid #14532D',
                color: '#14532D',
                fontWeight: 700,
                fontSize: '10pt',
                padding: '6px 16px',
                borderRadius: '8px',
              }}
            >
              {/semester/i.test(tahunPelajaranLabel)
                ? `Tahun Pelajaran ${tahunPelajaranLabel.trim()}`
                : `Tahun Pelajaran ${tahunPelajaranLabel.trim()} · Semester ${semester}`}
            </span>
          </div>

          {/* Main Cover Title */}
          <div style={{ textAlign: 'center', marginBottom: '16px' }}>
            <h1
              style={{
                margin: 0,
                fontSize: '26pt',
                fontWeight: 800,
                color: '#14532D',
                letterSpacing: '0.5px',
                lineHeight: 1.15,
              }}
            >
              LAPORAN GURU WALI
            </h1>
            <p
              style={{
                margin: '8px auto 0 auto',
                maxWidth: '540px',
                fontSize: '10.5pt',
                fontWeight: 600,
                color: '#9A3412',
                lineHeight: 1.45,
              }}
            >
              Pendampingan Akademik, Karakter, Sosial-Emosional &amp; Pengembangan Potensi Peserta
              Didik (Sesuai Permendikdasmen No. 11 Tahun 2025)
            </p>
          </div>

          {/* Warm Mentoring Illustration */}
          <div
            style={{
              textAlign: 'center',
              margin: '16px auto',
              backgroundColor: '#FFFFFF',
              border: '1.5px solid #D5E3EC',
              borderRadius: '14px',
              padding: '12px',
              maxWidth: '480px',
            }}
          >
            {!coverFailed ? (
              <img
                src={guruWaliCoverIllustration}
                data-word-role="cover"
                alt="Ilustrasi Pendampingan Guru Wali bersama Peserta Didik SMK"
                referrerPolicy="no-referrer"
                onError={() => setCoverFailed(true)}
                style={{
                  width: '100%',
                  maxWidth: '450px',
                  height: 'auto',
                  borderRadius: '10px',
                  display: 'block',
                  margin: '0 auto',
                }}
              />
            ) : (
              <div
                style={{
                  padding: '44px 20px',
                  backgroundColor: '#DCFCE7',
                  borderRadius: '10px',
                  color: '#14532D',
                  fontWeight: 700,
                }}
              >
                Pendampingan Holistik Guru Wali · SIAPA DIRIKU?
              </div>
            )}
          </div>
        </div>

        {/* Cover Author & Summary Strip */}
        <div>
          <table
            style={{
              width: '100%',
              borderCollapse: 'collapse',
              backgroundColor: '#FFFFFF',
              border: '1.5px solid #14532D',
              borderRadius: '10px',
            }}
          >
            <tbody>
              <tr>
                <td
                  colSpan={2}
                  style={{
                    backgroundColor: '#14532D',
                    color: '#FFFFFF',
                    padding: '9px 14px',
                    fontSize: '10.5pt',
                    fontWeight: 700,
                  }}
                >
                  Oleh: {guruName}
                </td>
              </tr>
              <tr>
                <td
                  style={{
                    padding: '9px 14px',
                    width: '50%',
                    borderRight: '1px solid #D5E3EC',
                    fontSize: '9.5pt',
                  }}
                >
                  <div style={{ color: '#64748B', fontSize: '8.5pt' }}>NIP Guru Wali</div>
                  <div style={{ fontWeight: 700, color: '#14532D', marginTop: '2px' }}>
                    {guruNip || '-'}
                  </div>
                </td>
                <td style={{ padding: '9px 14px', width: '50%', fontSize: '9.5pt' }}>
                  <div style={{ color: '#64748B', fontSize: '8.5pt' }}>Kelas / Rombel Bimbingan</div>
                  <div style={{ fontWeight: 700, color: '#14532D', marginTop: '2px' }}>
                    {kelasScopeLabel}
                  </div>
                </td>
              </tr>
              <tr>
                <td
                  style={{
                    padding: '9px 14px',
                    borderTop: '1px solid #E2E8F0',
                    borderRight: '1px solid #D5E3EC',
                    fontSize: '9.5pt',
                  }}
                >
                  <div style={{ color: '#64748B', fontSize: '8.5pt' }}>Jumlah Murid Bimbingan</div>
                  <div style={{ fontWeight: 700, color: '#C85A32', marginTop: '2px' }}>
                    {sortedStudents.length} Peserta Didik
                  </div>
                </td>
                <td
                  style={{
                    padding: '9px 14px',
                    borderTop: '1px solid #E2E8F0',
                    fontSize: '9.5pt',
                  }}
                >
                  <div style={{ color: '#64748B', fontSize: '8.5pt' }}>Dokumentasi Terintegrasi</div>
                  <div style={{ fontWeight: 700, color: '#14532D', marginTop: '2px' }}>
                    SOP &amp; Lampiran A, B, C, D ({totalPertemuan} Pertemuan)
                  </div>
                </td>
              </tr>
            </tbody>
          </table>

          <div
            style={{
              textAlign: 'center',
              marginTop: '14px',
              fontSize: '9pt',
              fontWeight: 600,
              color: '#475569',
            }}
          >
            {settings.signatureCity || 'Kota/Kabupaten'} · Tahun Pelajaran {tahunPelajaranLabel}
          </div>
        </div>
      </section>

      {/* ================================================================= */}
      {/* BAGIAN 2: SOP GURU WALI (POIN I - VIII)                           */}
      {/* ================================================================= */}
      <section
        id="bundle-section-sop"
        className="bundle-page-break"
        style={{ marginTop: '34px', paddingTop: '22px', borderTop: '2px dashed #CBD5E1' }}
      >
        <BundleOfficialKopSurat settings={settings} cleanedLogoUrl={cleanedLogoUrl} />
        <div
          style={{
            borderBottom: '2.5px solid #14532D',
            paddingBottom: '8px',
            marginBottom: '14px',
          }}
        >
          <div style={{ fontSize: '9pt', fontWeight: 700, color: '#C85A32' }}>
            DOKUMEN STANDAR OPERASIONAL PROSEDUR
          </div>
          <h2 style={{ margin: '3px 0 0 0', fontSize: '14pt', fontWeight: 800, color: '#14532D' }}>
            SOP PELAKSANAAN TUGAS GURU WALI
          </h2>
          <div style={{ fontSize: '9.5pt', color: '#475569', marginTop: '2px' }}>
            Sesuai Permendikdasmen No. 11 Tahun 2025 tentang Pemenuhan Beban Kerja Guru
          </div>
        </div>

        {/* Identitas SOP */}
        <table
          style={{
            width: '100%',
            borderCollapse: 'collapse',
            marginBottom: '14px',
            backgroundColor: '#F0F6FA',
          }}
        >
          <tbody>
            <tr>
              <td style={{ ...TABLE_CELL, width: '24%', fontWeight: 700 }}>Satuan Pendidikan</td>
              <td style={{ ...TABLE_CELL, width: '28%' }}>{settings.schoolName}</td>
              <td style={{ ...TABLE_CELL, width: '20%', fontWeight: 700 }}>Jenjang</td>
              <td style={{ ...TABLE_CELL, width: '28%' }}>SMK (Sekolah Menengah Kejuruan)</td>
            </tr>
            <tr>
              <td style={{ ...TABLE_CELL, fontWeight: 700 }}>Tahun Pelajaran</td>
              <td style={{ ...TABLE_CELL }}>{tahunPelajaranLabel}</td>
              <td style={{ ...TABLE_CELL, fontWeight: 700 }}>Semester</td>
              <td style={{ ...TABLE_CELL }}>{semester}</td>
            </tr>
            <tr>
              <td style={{ ...TABLE_CELL, fontWeight: 700 }}>Nama Guru Wali</td>
              <td style={{ ...TABLE_CELL }}>
                {guruName} (NIP. {guruNip || '-'})
              </td>
              <td style={{ ...TABLE_CELL, fontWeight: 700 }}>Kelas Bimbingan</td>
              <td style={{ ...TABLE_CELL }}>{kelasScopeLabel}</td>
            </tr>
          </tbody>
        </table>

        {/* Poin I - VIII */}
        <div style={{ display: 'flex', flexDirection: 'column', gap: '10px' }}>
          {SOP_POINTS.map((point) => (
            <div
              key={point.num}
              className="bundle-avoid-break"
              style={{
                border: '1px solid #D5E3EC',
                borderRadius: '8px',
                padding: '9px 12px',
                backgroundColor: '#FFFFFF',
              }}
            >
              <div style={{ fontSize: '10pt', fontWeight: 700, color: '#14532D', marginBottom: '4px' }}>
                {point.num}. {point.title}
              </div>
              <ul style={{ margin: 0, paddingLeft: '18px', fontSize: '9.2pt', color: '#334155' }}>
                {point.items.map((item, i) => (
                  <li key={i} style={{ marginBottom: i < point.items.length - 1 ? '3px' : 0 }}>
                    {item}
                  </li>
                ))}
              </ul>
            </div>
          ))}
        </div>
      </section>

      {/* ================================================================= */}
      {/* BAGIAN 3: LAMPIRAN A - DAFTAR MURID BIMBINGAN                     */}
      {/* ================================================================= */}
      <section
        id="bundle-section-lampiran-a"
        className="bundle-page-break"
        style={{ marginTop: '34px', paddingTop: '22px', borderTop: '2px dashed #CBD5E1' }}
      >
        <BundleOfficialKopSurat settings={settings} cleanedLogoUrl={cleanedLogoUrl} />
        <div
          style={{
            borderBottom: '2.5px solid #14532D',
            paddingBottom: '8px',
            marginBottom: '14px',
          }}
        >
          <div style={{ fontSize: '9pt', fontWeight: 700, color: '#C85A32' }}>LAMPIRAN A</div>
          <h2 style={{ margin: '2px 0 0 0', fontSize: '13.5pt', fontWeight: 800, color: '#14532D' }}>
            DAFTAR PESERTA DIDIK BIMBINGAN GURU WALI
          </h2>
          <div style={{ fontSize: '9pt', color: '#475569', marginTop: '3px' }}>
            Guru Wali: <strong>{guruName}</strong> · Rombel: <strong>{kelasScopeLabel}</strong> ·
            Tahun Pelajaran: <strong>{tahunPelajaranLabel}</strong>
          </div>
        </div>

        <table style={{ width: '100%', borderCollapse: 'collapse' }}>
          <thead>
            <tr>
              <th style={{ ...TABLE_HEADER_CELL, width: '34px', textAlign: 'center' }}>No</th>
              <th style={{ ...TABLE_HEADER_CELL, width: '18%' }}>Nama Murid</th>
              <th style={{ ...TABLE_HEADER_CELL, width: '13%' }}>NIS / NISN</th>
              <th style={{ ...TABLE_HEADER_CELL, width: '11%' }}>Kelas</th>
              <th style={{ ...TABLE_HEADER_CELL, width: '12%' }}>Jenis Kelamin</th>
              <th style={{ ...TABLE_HEADER_CELL, width: '16%' }}>Kontak Orang Tua</th>
              <th style={{ ...TABLE_HEADER_CELL }}>
                Catatan Khusus (Kesehatan / Hambatan Cita-Cita)
              </th>
            </tr>
          </thead>
          <tbody>
            {sortedStudents.length === 0 ? (
              <tr>
                <td colSpan={7} style={{ ...TABLE_CELL, textAlign: 'center', padding: '18px' }}>
                  Belum ada data peserta didik pada filter Tahun Pelajaran dan Kelas yang dipilih.
                </td>
              </tr>
            ) : (
              sortedStudents.map((s, idx) => {
                const activeHambatan = getActiveHambatanList(s.hambatanCitaCita);
                const hambatanNotes = activeHambatan.map((h) =>
                  h.keterangan ? `${h.shortLabel}: ${h.keterangan}` : `${h.shortLabel}`
                );
                const kesehatanText =
                  s.kondisiKesehatan &&
                  s.kondisiKesehatan.trim().toLowerCase() !== 'normal dan sehat'
                    ? `Kesehatan: ${s.kondisiKesehatan}`
                    : `Kesehatan: ${s.kondisiKesehatan || 'Normal dan sehat'}`;

                const catatanKhusus = [
                  kesehatanText,
                  hambatanNotes.length > 0
                    ? `Hambatan cita-cita: ${hambatanNotes.join('; ')}`
                    : 'Hambatan cita-cita: Tidak ada',
                ].join(' | ');

                return (
                  <tr
                    key={s.id}
                    style={{ backgroundColor: idx % 2 === 1 ? '#F8FAFC' : '#FFFFFF' }}
                  >
                    <td style={{ ...TABLE_CELL, textAlign: 'center', fontWeight: 700 }}>
                      {idx + 1}
                    </td>
                    <td style={{ ...TABLE_CELL, fontWeight: 700, color: '#14532D' }}>
                      {s.namaLengkap}
                    </td>
                    <td style={{ ...TABLE_CELL, fontFamily: 'monospace' }}>{s.nis || '-'}</td>
                    <td style={{ ...TABLE_CELL }}>{s.kelas || '-'}</td>
                    <td style={{ ...TABLE_CELL }}>{s.jenisKelamin || '-'}</td>
                    <td style={{ ...TABLE_CELL, fontFamily: 'monospace' }}>
                      {s.noHpWali || s.noHpSiswa || '-'}
                    </td>
                    <td style={{ ...TABLE_CELL }}>{catatanKhusus}</td>
                  </tr>
                );
              })
            )}
          </tbody>
        </table>
      </section>

      {/* ================================================================= */}
      {/* BAGIAN 4: LAMPIRAN B - LEMBAR PEMANTAUAN INDIVIDU (5 ASPEK)       */}
      {/* ================================================================= */}
      <section
        id="bundle-section-lampiran-b"
        className="bundle-page-break"
        style={{ marginTop: '34px', paddingTop: '22px', borderTop: '2px dashed #CBD5E1' }}
      >
        <BundleOfficialKopSurat settings={settings} cleanedLogoUrl={cleanedLogoUrl} />
        <div
          style={{
            borderBottom: '2.5px solid #14532D',
            paddingBottom: '8px',
            marginBottom: '14px',
          }}
        >
          <div style={{ fontSize: '9pt', fontWeight: 700, color: '#C85A32' }}>LAMPIRAN B</div>
          <h2 style={{ margin: '2px 0 0 0', fontSize: '13.5pt', fontWeight: 800, color: '#14532D' }}>
            LEMBAR PEMANTAUAN PERKEMBANGAN INDIVIDU MURID
          </h2>
          <div style={{ fontSize: '9pt', color: '#475569', marginTop: '3px' }}>
            Pemetaan otomatis hasil asesmen diagnostik ke dalam 5 aspek pemantauan &amp; tindak
            lanjut Guru Wali
          </div>
        </div>

        {sortedStudents.length === 0 ? (
          <div
            style={{
              ...TABLE_CELL,
              textAlign: 'center',
              padding: '18px',
              backgroundColor: '#F8FAFC',
            }}
          >
            Belum ada data peserta didik untuk ditampilkan pada Lampiran B.
          </div>
        ) : (
          <div style={{ display: 'flex', flexDirection: 'column', gap: '16px' }}>
            {sortedStudents.map((s, idx) => {
              const karakter = s.aspekKarakter || DEFAULT_ASPEK_KARAKTER;
              const se = s.karakterSosialEmosional || DEFAULT_KARAKTER_SOSIAL_EMOSIONAL;
              const activeHambatan = getActiveHambatanList(s.hambatanCitaCita);
              const ttl = `${s.tempatLahir || '-'}, ${formatBirthDateId(s.tanggalLahir)}`;

              return (
                <div
                  key={s.id}
                  className="bundle-avoid-break"
                  style={{
                    border: '1.5px solid #14532D',
                    borderRadius: '10px',
                    overflow: 'hidden',
                    backgroundColor: '#FFFFFF',
                  }}
                >
                  {/* Student Sheet Header */}
                  <div
                    style={{
                      backgroundColor: '#F0F6FA',
                      padding: '8px 12px',
                      borderBottom: '1px solid #CBD5E1',
                    }}
                  >
                    <table style={{ width: '100%', borderCollapse: 'collapse' }}>
                      <tbody>
                        <tr>
                          <td style={{ fontSize: '10pt', fontWeight: 800, color: '#14532D' }}>
                            {idx + 1}. {s.namaLengkap} ({s.kelas} · NIS {s.nis})
                          </td>
                          <td
                            style={{
                              fontSize: '8.5pt',
                              fontWeight: 700,
                              color: '#9A3412',
                              textAlign: 'right',
                            }}
                          >
                            {s.kategoriPendampingan} ({s.statusAnalisis})
                          </td>
                        </tr>
                        <tr>
                          <td colSpan={2} style={{ fontSize: '8.5pt', color: '#475569', paddingTop: '2px' }}>
                            JK: {s.jenisKelamin || '-'} · Jurusan: {s.konsentrasiKeahlian} · TTL:{' '}
                            {ttl}
                          </td>
                        </tr>
                      </tbody>
                    </table>
                  </div>

                  {/* 5 Aspects Table */}
                  <table style={{ width: '100%', borderCollapse: 'collapse' }}>
                    <thead>
                      <tr>
                        <th style={{ ...TABLE_HEADER_CELL, width: '24%', fontSize: '8.8pt' }}>
                          Aspek Pemantauan
                        </th>
                        <th style={{ ...TABLE_HEADER_CELL, fontSize: '8.8pt' }}>
                          Hasil Pemetaan Diagnostik &amp; Catatan Perkembangan
                        </th>
                      </tr>
                    </thead>
                    <tbody>
                      <tr>
                        <td style={{ ...TABLE_CELL, fontWeight: 700, backgroundColor: '#F8FAFC' }}>
                          1. Akademik
                        </td>
                        <td style={{ ...TABLE_CELL }}>
                          Gaya Belajar: <strong>{s.gayaBelajar}</strong> · Mapel Diminati:{' '}
                          <strong>{s.mapelDiminati || '-'}</strong>
                          {s.alasanMapelDiminati ? ` (${s.alasanMapelDiminati})` : ''}. Mapel Sulit:{' '}
                          <strong>{s.mapelSulit || '-'}</strong>
                          {s.kendalaMapelSulit ? ` — Kendala: ${s.kendalaMapelSulit}` : ''}. Fasilitas:{' '}
                          {(s.fasilitasBelajar || []).join(', ') || '-'}.
                        </td>
                      </tr>
                      <tr>
                        <td style={{ ...TABLE_CELL, fontWeight: 700, backgroundColor: '#F8FAFC' }}>
                          2. Karakter
                        </td>
                        <td style={{ ...TABLE_CELL }}>
                          Penilaian Guru Wali — Tanggung Jawab:{' '}
                          <strong>{karakter.tanggungJawab}</strong> · Kerja Sama:{' '}
                          <strong>{karakter.kerjaSama}</strong> · Sikap Santun:{' '}
                          <strong>{karakter.sikapSantun}</strong>. Kategori:{' '}
                          <strong>{s.kategoriPendampingan}</strong>.
                        </td>
                      </tr>
                      <tr>
                        <td style={{ ...TABLE_CELL, fontWeight: 700, backgroundColor: '#F8FAFC' }}>
                          3. Sosial-Emosional
                        </td>
                        <td style={{ ...TABLE_CELL }}>
                          Disiplin &amp; Tanggung Jawab:{' '}
                          <strong>{getShortSkalaRefleksi(se.disiplinTanggungJawab)}</strong> ·
                          Kerjasama &amp; Empati:{' '}
                          <strong>{getShortSkalaRefleksi(se.kerjasamaEmpati)}</strong> · Pengelolaan
                          Emosi: <strong>{getShortSkalaRefleksi(se.pengelolaanEmosi)}</strong>.
                          {se.refleksiDiri?.trim()
                            ? ` Refleksi Diri Murid: "${se.refleksiDiri.trim()}"`
                            : ''}
                        </td>
                      </tr>
                      <tr>
                        <td style={{ ...TABLE_CELL, fontWeight: 700, backgroundColor: '#F8FAFC' }}>
                          4. Kedisiplinan
                        </td>
                        <td style={{ ...TABLE_CELL }}>
                          Disiplin &amp; Kehadiran: <strong>{karakter.disiplin}</strong> · Kebiasaan
                          Belajar: {s.waktuBelajar || '-'} · Tinggal Bersama: {s.tinggalBersama} ·
                          Transportasi: {s.transportasi}.
                        </td>
                      </tr>
                      <tr>
                        <td style={{ ...TABLE_CELL, fontWeight: 700, backgroundColor: '#F8FAFC' }}>
                          5. Potensi &amp; Minat
                        </td>
                        <td style={{ ...TABLE_CELL }}>
                          <div>
                            Hobi/Bakat: <strong>{s.hobiKeterampilan || '-'}</strong> ·
                            Ekstrakurikuler: {s.ekstrakurikuler || '-'} · Prestasi:{' '}
                            {s.prestasi || '-'} · Rencana Pasca-SMK:{' '}
                            <strong>{getShortBmwLabel(s.rencanaBmw)}</strong> · Target Semester:{' '}
                            {s.targetHarapan || '-'}.
                          </div>
                          <div style={{ marginTop: '3px' }}>
                            <strong>Cita-Cita yang Ingin Diraih:</strong>{' '}
                            {s.citaCita?.trim() || '-'}
                          </div>
                          <div style={{ marginTop: '2px' }}>
                            <strong>Hambatan Cita-Cita:</strong>{' '}
                            {activeHambatan.length > 0
                              ? activeHambatan
                                  .map((h) =>
                                    h.keterangan ? `${h.shortLabel} (${h.keterangan})` : h.shortLabel
                                  )
                                  .join('; ')
                              : 'Tidak ada hambatan cita-cita yang dilaporkan.'}
                          </div>
                        </td>
                      </tr>
                      <tr>
                        <td
                          style={{
                            ...TABLE_CELL,
                            fontWeight: 700,
                            backgroundColor: '#DCFCE7',
                            color: '#14532D',
                          }}
                        >
                          Tindak Lanjut Guru Wali
                        </td>
                        <td style={{ ...TABLE_CELL, backgroundColor: '#F0FDF4' }}>
                          {s.catatanTindakLanjut?.trim() ||
                            'Dilaksanakan pendampingan reguler dan pemantauan perkembangan belajar serta karakter secara berkala.'}
                        </td>
                      </tr>
                    </tbody>
                  </table>
                </div>
              );
            })}
          </div>
        )}
      </section>

      {/* ================================================================= */}
      {/* BAGIAN 5: LAMPIRAN C - LOG PERTEMUAN BIMBINGAN                    */}
      {/* ================================================================= */}
      <section
        id="bundle-section-lampiran-c"
        className="bundle-page-break"
        style={{ marginTop: '34px', paddingTop: '22px', borderTop: '2px dashed #CBD5E1' }}
      >
        <BundleOfficialKopSurat settings={settings} cleanedLogoUrl={cleanedLogoUrl} />
        <div
          style={{
            borderBottom: '2.5px solid #14532D',
            paddingBottom: '8px',
            marginBottom: '14px',
          }}
        >
          <div style={{ fontSize: '9pt', fontWeight: 700, color: '#C85A32' }}>LAMPIRAN C</div>
          <h2 style={{ margin: '2px 0 0 0', fontSize: '13.5pt', fontWeight: 800, color: '#14532D' }}>
            JURNAL / LOG PERTEMUAN BIMBINGAN GURU WALI
          </h2>
          <div style={{ fontSize: '9pt', color: '#475569', marginTop: '3px' }}>
            Total tercatat: <strong>{totalPertemuan} Pertemuan</strong> ({totalIndividu} Individu ·{' '}
            {totalKelompok} Kelompok)
          </div>
        </div>

        <table style={{ width: '100%', borderCollapse: 'collapse' }}>
          <thead>
            <tr>
              <th style={{ ...TABLE_HEADER_CELL, width: '32px', textAlign: 'center' }}>No</th>
              <th style={{ ...TABLE_HEADER_CELL, width: '14%' }}>Tanggal</th>
              <th style={{ ...TABLE_HEADER_CELL, width: '10%' }}>Format</th>
              <th style={{ ...TABLE_HEADER_CELL, width: '18%' }}>Murid / Rombel</th>
              <th style={{ ...TABLE_HEADER_CELL, width: '24%' }}>Topik / Masalah</th>
              <th style={{ ...TABLE_HEADER_CELL, width: '20%' }}>Tindak Lanjut</th>
              <th style={{ ...TABLE_HEADER_CELL }}>Kehadiran &amp; Ket.</th>
            </tr>
          </thead>
          <tbody>
            {sortedLogsAsc.length === 0 ? (
              <tr>
                <td colSpan={7} style={{ ...TABLE_CELL, textAlign: 'center', padding: '18px' }}>
                  Belum ada catatan pertemuan bimbingan pada Tahun Pelajaran dan Kelas yang dipilih.
                </td>
              </tr>
            ) : (
              sortedLogsAsc.map((log, idx) => (
                <tr
                  key={log.id}
                  style={{ backgroundColor: idx % 2 === 1 ? '#F8FAFC' : '#FFFFFF' }}
                >
                  <td style={{ ...TABLE_CELL, textAlign: 'center', fontWeight: 700 }}>{idx + 1}</td>
                  <td style={{ ...TABLE_CELL, fontFamily: 'monospace', whiteSpace: 'nowrap' }}>
                    {formatDateIdShort(log.tanggalPertemuan)}
                  </td>
                  <td style={{ ...TABLE_CELL, fontWeight: 600 }}>{log.formatPertemuan}</td>
                  <td style={{ ...TABLE_CELL }}>
                    <div style={{ fontWeight: 700, color: '#14532D' }}>{log.studentName}</div>
                    <div style={{ fontSize: '8.2pt', color: '#64748B' }}>{log.kelas}</div>
                  </td>
                  <td style={{ ...TABLE_CELL }}>{log.topikMasalah}</td>
                  <td style={{ ...TABLE_CELL }}>{log.tindakLanjut || '-'}</td>
                  <td style={{ ...TABLE_CELL }}>
                    <strong>{log.statusKehadiran}</strong>
                    {log.keterangan ? ` — ${log.keterangan}` : ''}
                  </td>
                </tr>
              ))
            )}
          </tbody>
        </table>
      </section>

      {/* ================================================================= */}
      {/* BAGIAN 6: LAMPIRAN D - REKAP BULANAN, TEMUAN & REKOMENDASI        */}
      {/* ================================================================= */}
      <section
        id="bundle-section-lampiran-d"
        className="bundle-page-break"
        style={{ marginTop: '34px', paddingTop: '22px', borderTop: '2px dashed #CBD5E1' }}
      >
        <BundleOfficialKopSurat settings={settings} cleanedLogoUrl={cleanedLogoUrl} />
        <div
          style={{
            borderBottom: '2.5px solid #14532D',
            paddingBottom: '8px',
            marginBottom: '14px',
          }}
        >
          <div style={{ fontSize: '9pt', fontWeight: 700, color: '#C85A32' }}>LAMPIRAN D</div>
          <h2 style={{ margin: '2px 0 0 0', fontSize: '13.5pt', fontWeight: 800, color: '#14532D' }}>
            REKAPITULASI PERTEMUAN BULANAN, TEMUAN UMUM &amp; REKOMENDASI SEMESTER {semester.toUpperCase()}
          </h2>
          <div style={{ fontSize: '9pt', color: '#475569', marginTop: '3px' }}>
            Tahun Pelajaran {tahunPelajaranLabel} · Guru Wali: <strong>{guruName}</strong>
          </div>
        </div>

        {/* Sub-1: Tabel Rekap Bulanan */}
        <h3 style={{ margin: '0 0 8px 0', fontSize: '10.5pt', fontWeight: 700, color: '#14532D' }}>
          1. Rekapitulasi Pertemuan Bimbingan Bulanan
        </h3>
        <table style={{ width: '100%', borderCollapse: 'collapse', marginBottom: '16px' }}>
          <thead>
            <tr>
              <th style={{ ...TABLE_HEADER_CELL, width: '36px', textAlign: 'center' }}>No</th>
              <th style={{ ...TABLE_HEADER_CELL, width: '26%' }}>Bulan</th>
              <th style={{ ...TABLE_HEADER_CELL, width: '18%', textAlign: 'center' }}>
                Jumlah Pertemuan
              </th>
              <th style={{ ...TABLE_HEADER_CELL, width: '28%' }}>Format (Individu / Kelompok)</th>
              <th style={{ ...TABLE_HEADER_CELL, textAlign: 'center' }}>% Kehadiran</th>
            </tr>
          </thead>
          <tbody>
            {monthlyRecap.length === 0 ? (
              <tr>
                <td colSpan={5} style={{ ...TABLE_CELL, textAlign: 'center', padding: '14px' }}>
                  Belum ada data rekap pertemuan bulanan.
                </td>
              </tr>
            ) : (
              <>
                {monthlyRecap.map((row, idx) => (
                  <tr
                    key={row.monthKey}
                    style={{ backgroundColor: idx % 2 === 1 ? '#F8FAFC' : '#FFFFFF' }}
                  >
                    <td style={{ ...TABLE_CELL, textAlign: 'center', fontWeight: 700 }}>
                      {idx + 1}
                    </td>
                    <td style={{ ...TABLE_CELL, fontWeight: 700 }}>{row.monthLabel}</td>
                    <td style={{ ...TABLE_CELL, textAlign: 'center', fontWeight: 700 }}>
                      {row.totalPertemuan} kali
                    </td>
                    <td style={{ ...TABLE_CELL }}>
                      {row.individuCount} Individu / {row.kelompokCount} Kelompok
                    </td>
                    <td style={{ ...TABLE_CELL, textAlign: 'center', fontWeight: 700 }}>
                      {row.persenKehadiran}% ({row.hadirCount}/{row.totalPertemuan} hadir)
                    </td>
                  </tr>
                ))}
                <tr style={{ backgroundColor: '#DCFCE7' }}>
                  <td colSpan={2} style={{ ...TABLE_CELL, fontWeight: 800, color: '#14532D' }}>
                    TOTAL KESELURUHAN
                  </td>
                  <td
                    style={{
                      ...TABLE_CELL,
                      textAlign: 'center',
                      fontWeight: 800,
                      color: '#14532D',
                    }}
                  >
                    {totalPertemuan} kali
                  </td>
                  <td style={{ ...TABLE_CELL, fontWeight: 700, color: '#14532D' }}>
                    {totalIndividu} Individu / {totalKelompok} Kelompok
                  </td>
                  <td
                    style={{
                      ...TABLE_CELL,
                      textAlign: 'center',
                      fontWeight: 800,
                      color: '#14532D',
                    }}
                  >
                    {overallKehadiranPct}% ({totalHadir}/{totalPertemuan} hadir)
                  </td>
                </tr>
              </>
            )}
          </tbody>
        </table>

        {/* Sub-2: Ringkasan Temuan Umum */}
        <div
          className="bundle-avoid-break"
          style={{
            border: '1px solid #CBD5E1',
            borderRadius: '8px',
            padding: '11px 14px',
            marginBottom: '12px',
            backgroundColor: '#F8FAFC',
          }}
        >
          <h3 style={{ margin: '0 0 6px 0', fontSize: '10.5pt', fontWeight: 700, color: '#14532D' }}>
            2. Ringkasan Temuan Umum Semester {semester}
          </h3>
          <div style={{ fontSize: '9.5pt', color: '#1E293B', whiteSpace: 'pre-wrap', lineHeight: 1.55 }}>
            {semesterReport.ringkasanTemuanUmum?.trim() ||
              'Belum ada ringkasan temuan umum yang disimpan. Gunakan panel Ringkasan Temuan & Rekomendasi Semester untuk menyusun atau menghasilkan ringkasan otomatis dari data murid.'}
          </div>
        </div>

        {/* Sub-3: Rekomendasi Tindak Lanjut */}
        <div
          className="bundle-avoid-break"
          style={{
            border: '1px solid #CBD5E1',
            borderRadius: '8px',
            padding: '11px 14px',
            marginBottom: '20px',
            backgroundColor: '#FFFFFF',
          }}
        >
          <h3 style={{ margin: '0 0 6px 0', fontSize: '10.5pt', fontWeight: 700, color: '#9A3412' }}>
            3. Rekomendasi Tindak Lanjut
          </h3>
          <div style={{ fontSize: '9.5pt', color: '#1E293B', whiteSpace: 'pre-wrap', lineHeight: 1.55 }}>
            {semesterReport.rekomendasiTindakLanjut?.trim() ||
              'Belum ada rekomendasi tindak lanjut yang disimpan.'}
          </div>
        </div>

        {/* Kotak Pengesahan & Catatan Supervisi Kepala Sekolah (jika telah disahkan) */}
        {semesterReport.approved && (
          <div
            className="bundle-avoid-break"
            style={{
              border: '2px solid #14532D',
              borderRadius: '8px',
              padding: '10px 14px',
              marginBottom: '16px',
              backgroundColor: '#F0FDF4',
            }}
          >
            <table style={{ width: '100%', borderCollapse: 'collapse' }}>
              <tbody>
                <tr>
                  <td style={{ verticalAlign: 'middle', paddingRight: '10px' }}>
                    <div
                      style={{
                        fontSize: '9.5pt',
                        fontWeight: 800,
                        color: '#14532D',
                      }}
                    >
                      PENGESAHAN &amp; SUPERVISI KEPALA SEKOLAH
                    </div>
                    <div style={{ fontSize: '9pt', color: '#1E293B', marginTop: '3px', lineHeight: 1.45 }}>
                      Telah diperiksa dan disahkan oleh Kepala Sekolah pada tanggal{' '}
                      <strong>
                        {formatIndonesianDateSlash(semesterReport.approvedAt || formattedSigDate)}
                      </strong>
                      {semesterReport.approvedBy?.trim()
                        ? ` (${semesterReport.approvedBy.trim()})`
                        : ''}
                      .
                    </div>
                    {semesterReport.supervisionNote?.trim() && (
                      <div
                        style={{
                          marginTop: '6px',
                          paddingTop: '6px',
                          borderTop: '1px dashed #86EFAC',
                          fontSize: '9pt',
                          color: '#14532D',
                          lineHeight: 1.45,
                          whiteSpace: 'pre-wrap',
                        }}
                      >
                        <strong>Catatan Supervisi Kepala Sekolah:</strong>{' '}
                        {semesterReport.supervisionNote.trim()}
                      </div>
                    )}
                  </td>
                  <td style={{ width: '148px', textAlign: 'right', verticalAlign: 'middle' }}>
                    <div
                      style={{
                        display: 'inline-block',
                        border: '2px solid #14532D',
                        borderRadius: '6px',
                        padding: '5px 10px',
                        textAlign: 'center',
                        backgroundColor: '#DCFCE7',
                        color: '#14532D',
                      }}
                    >
                      <div style={{ fontSize: '8pt', fontWeight: 800, letterSpacing: '0.04em' }}>
                        DISAHKAN
                      </div>
                      <div style={{ fontSize: '7.5pt', fontWeight: 700, marginTop: '1px' }}>
                        KEPALA SEKOLAH
                      </div>
                    </div>
                  </td>
                </tr>
              </tbody>
            </table>
          </div>
        )}

        {/* Blok Tanda Tangan Mengetahui Kepala Sekolah & Guru Wali */}
        <div className="bundle-avoid-break" style={{ marginTop: '18px' }}>
          <table style={{ width: '100%', borderCollapse: 'collapse' }}>
            <tbody>
              <tr>
                <td style={{ width: '50%', fontSize: '9.5pt', color: '#1E293B', textAlign: 'left', verticalAlign: 'top' }}>
                  {semesterReport.approved ? (
                    <>
                      <div>Mengetahui,</div>
                      <div style={{ fontWeight: 700, marginTop: '2px' }}>Kepala Sekolah,</div>
                      <div
                        style={{
                          height: '58px',
                          display: 'flex',
                          alignItems: 'center',
                        }}
                      >
                        <span
                          style={{
                            display: 'inline-block',
                            border: '1.5px solid #14532D',
                            borderRadius: '4px',
                            padding: '2px 8px',
                            fontSize: '7.5pt',
                            fontWeight: 700,
                            color: '#14532D',
                            backgroundColor: '#F0FDF4',
                          }}
                        >
                          Disahkan · {formatIndonesianDateSlash(semesterReport.approvedAt || formattedSigDate)}
                        </span>
                      </div>
                      <div
                        style={{
                          fontWeight: 800,
                          color: '#14532D',
                          textDecoration: 'underline',
                        }}
                      >
                        {semesterReport.approvedBy?.trim() ||
                          settings.headmasterName?.trim() ||
                          'Kepala Sekolah'}
                      </div>
                      <div style={{ fontSize: '9pt', color: '#475569' }}>
                        NIP.{' '}
                        {semesterReport.approvedByNip?.trim() ||
                          settings.headmasterNip?.trim() ||
                          '-'}
                      </div>
                    </>
                  ) : (
                    settings.headmasterName?.trim() && (
                      <>
                        <div>Mengetahui,</div>
                        <div style={{ fontWeight: 700, marginTop: '2px' }}>Kepala Sekolah,</div>
                        <div style={{ height: '58px' }} />
                        <div
                          style={{
                            fontWeight: 800,
                            color: '#14532D',
                            textDecoration: 'underline',
                          }}
                        >
                          {settings.headmasterName.trim()}
                        </div>
                        <div style={{ fontSize: '9pt', color: '#475569' }}>
                          NIP. {settings.headmasterNip?.trim() || '-'}
                        </div>
                      </>
                    )
                  )}
                </td>
                <td style={{ width: '6%' }} />
                <td style={{ width: '44%', fontSize: '9.5pt', color: '#1E293B', textAlign: 'left', verticalAlign: 'top' }}>
                  <div>
                    {settings.signatureCity || 'Kota/Kabupaten'}, {formattedSigDate}
                  </div>
                  <div style={{ fontWeight: 700, marginTop: '2px' }}>Guru Wali,</div>
                  <div style={{ height: '58px' }} />
                  <div
                    style={{
                      fontWeight: 800,
                      color: '#14532D',
                      textDecoration: 'underline',
                    }}
                  >
                    {guruName}
                  </div>
                  <div style={{ fontSize: '9pt', color: '#475569' }}>NIP. {guruNip || '-'}</div>
                </td>
              </tr>
            </tbody>
          </table>
        </div>
      </section>
    </div>
  );
});
