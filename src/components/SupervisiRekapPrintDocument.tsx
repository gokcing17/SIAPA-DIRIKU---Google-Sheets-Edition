import React from 'react';
import {
  formatIndonesianDateSlash,
  getTodayIsoLocal,
  type SchoolSettings,
  type SemesterType,
} from '../types';
import { BundleOfficialKopSurat } from './GuruWaliBundleDocument';

export type SupervisionStatusLabel =
  | 'Belum Ada Log'
  | 'Proses Bimbingan'
  | 'Menunggu Pengesahan'
  | 'Disahkan Kepala Sekolah';

export interface GuruSupervisionRow {
  guruId: string;
  nama: string;
  nip: string;
  rombels: string[];
  studentCount: number;
  analyzedCount: number;
  totalLogs: number;
  individuLogs: number;
  kelompokLogs: number;
  hadirCount: number;
  lastActivityDate: string; // YYYY-MM-DD or ''
  status: SupervisionStatusLabel;
  approvedAt: string;
  supervisionNote: string;
}

interface SupervisiRekapPrintDocumentProps {
  settings: SchoolSettings;
  cleanedLogoUrl: string;
  tahunPelajaranLabel: string;
  semester: SemesterType;
  headmasterName: string;
  headmasterNip: string;
  summary: {
    totalGuruWali: number;
    plottedRombelsCount: number;
    totalYearRombels: number;
    totalStudentsFilled: number;
    rombelCoveragePct: number;
    totalSessions: number;
    totalIndividu: number;
    totalKelompok: number;
    submittedReportsCount: number;
    approvedReportsCount: number;
  };
  rows: GuruSupervisionRow[];
}

const TH_STYLE: React.CSSProperties = {
  backgroundColor: '#14532D',
  color: '#FFFFFF',
  fontWeight: 700,
  fontSize: '8.8pt',
  padding: '6px 7px',
  border: '1px solid #14532D',
  textAlign: 'left',
  verticalAlign: 'middle',
};

const TD_STYLE: React.CSSProperties = {
  padding: '5.5px 7px',
  border: '1px solid #CBD5E1',
  fontSize: '8.5pt',
  color: '#1E293B',
  verticalAlign: 'top',
  lineHeight: 1.38,
};

export const SupervisiRekapPrintDocument = React.forwardRef<
  HTMLDivElement,
  SupervisiRekapPrintDocumentProps
>(function SupervisiRekapPrintDocument(
  {
    settings,
    cleanedLogoUrl,
    tahunPelajaranLabel,
    semester,
    headmasterName,
    headmasterNip,
    summary,
    rows,
  },
  ref
) {
  const hasSemesterInLabel = /semester/i.test(tahunPelajaranLabel);
  const periodeDisplay = hasSemesterInLabel
    ? `Tahun Pelajaran ${tahunPelajaranLabel.trim()}`
    : `Tahun Pelajaran ${tahunPelajaranLabel.trim()} · Semester ${semester}`;

  const printDateFormatted = formatIndonesianDateSlash(getTodayIsoLocal());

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
        padding: '16px 24px',
        boxSizing: 'border-box',
      }}
    >
      <BundleOfficialKopSurat settings={settings} cleanedLogoUrl={cleanedLogoUrl} />

      <div
        style={{
          textAlign: 'center',
          borderBottom: '2px solid #14532D',
          paddingBottom: '8px',
          marginBottom: '12px',
        }}
      >
        <div style={{ fontSize: '8.5pt', fontWeight: 700, color: '#C85A32' }}>
          ARSIP SUPERVISI KEPALA SEKOLAH · PERMENDIKDASMEN NO. 11 TAHUN 2025
        </div>
        <h1
          style={{
            margin: '3px 0 0 0',
            fontSize: '13pt',
            fontWeight: 800,
            color: '#14532D',
            letterSpacing: '0.02em',
          }}
        >
          REKAPITULASI MONITORING &amp; SUPERVISI PELAKSANAAN TUGAS GURU WALI
        </h1>
        <div style={{ fontSize: '9pt', color: '#475569', marginTop: '3px' }}>
          {periodeDisplay} · Dicetak tanggal {printDateFormatted}
        </div>
      </div>

      {/* 4 Ringkasan Statistik Sekolah */}
      <table style={{ width: '100%', borderCollapse: 'collapse', marginBottom: '12px' }}>
        <tbody>
          <tr>
            <td
              style={{
                ...TD_STYLE,
                width: '25%',
                backgroundColor: '#F0F6FA',
                borderColor: '#CBD5E1',
              }}
            >
              <div style={{ fontSize: '7.8pt', color: '#475569', fontWeight: 600 }}>
                Guru Wali &amp; Rombel
              </div>
              <div style={{ fontSize: '10.5pt', fontWeight: 800, color: '#14532D', marginTop: '2px' }}>
                {summary.totalGuruWali} Guru · {summary.plottedRombelsCount} Rombel
              </div>
              <div style={{ fontSize: '7.5pt', color: '#64748B', marginTop: '1px' }}>
                Dari {summary.totalYearRombels} rombel aktif
              </div>
            </td>
            <td
              style={{
                ...TD_STYLE,
                width: '25%',
                backgroundColor: '#F0F6FA',
                borderColor: '#CBD5E1',
              }}
            >
              <div style={{ fontSize: '7.8pt', color: '#475569', fontWeight: 600 }}>
                Keterisian Asesmen
              </div>
              <div style={{ fontSize: '10.5pt', fontWeight: 800, color: '#14532D', marginTop: '2px' }}>
                {summary.totalStudentsFilled} Murid ({summary.rombelCoveragePct}% Rombel)
              </div>
              <div style={{ fontSize: '7.5pt', color: '#64748B', marginTop: '1px' }}>
                Profil SIAPA DIRIKU? masuk
              </div>
            </td>
            <td
              style={{
                ...TD_STYLE,
                width: '25%',
                backgroundColor: '#F0F6FA',
                borderColor: '#CBD5E1',
              }}
            >
              <div style={{ fontSize: '7.8pt', color: '#475569', fontWeight: 600 }}>
                Sesi Pendampingan
              </div>
              <div style={{ fontSize: '10.5pt', fontWeight: 800, color: '#C85A32', marginTop: '2px' }}>
                {summary.totalSessions} Pertemuan
              </div>
              <div style={{ fontSize: '7.5pt', color: '#64748B', marginTop: '1px' }}>
                {summary.totalIndividu} Individu · {summary.totalKelompok} Kelompok
              </div>
            </td>
            <td
              style={{
                ...TD_STYLE,
                width: '25%',
                backgroundColor: '#F0FDF4',
                borderColor: '#BBF7D0',
              }}
            >
              <div style={{ fontSize: '7.8pt', color: '#14532D', fontWeight: 600 }}>
                Status Pengesahan
              </div>
              <div style={{ fontSize: '10.5pt', fontWeight: 800, color: '#14532D', marginTop: '2px' }}>
                {summary.approvedReportsCount} Disahkan / {summary.submittedReportsCount} Masuk
              </div>
              <div style={{ fontSize: '7.5pt', color: '#166534', marginTop: '1px' }}>
                Dari {summary.totalGuruWali} Guru Wali
              </div>
            </td>
          </tr>
        </tbody>
      </table>

      {/* Tabel Progres Guru Wali */}
      <table style={{ width: '100%', borderCollapse: 'collapse', marginBottom: '18px' }}>
        <thead>
          <tr>
            <th style={{ ...TH_STYLE, width: '30px', textAlign: 'center' }}>No</th>
            <th style={{ ...TH_STYLE, width: '23%' }}>Nama Guru Wali &amp; NIP</th>
            <th style={{ ...TH_STYLE, width: '16%' }}>Rombel Bimbingan</th>
            <th style={{ ...TH_STYLE, width: '11%', textAlign: 'center' }}>Murid</th>
            <th style={{ ...TH_STYLE, width: '21%' }}>Pertemuan &amp; Aktivitas</th>
            <th style={{ ...TH_STYLE, width: '15%' }}>Status Laporan</th>
            <th style={{ ...TH_STYLE }}>Catatan Supervisi</th>
          </tr>
        </thead>
        <tbody>
          {rows.length === 0 ? (
            <tr>
              <td colSpan={7} style={{ ...TD_STYLE, textAlign: 'center', padding: '16px' }}>
                Belum ada Guru Wali yang terdaftar.
              </td>
            </tr>
          ) : (
            rows.map((row, idx) => (
              <tr
                key={row.guruId}
                style={{ backgroundColor: idx % 2 === 1 ? '#F8FAFC' : '#FFFFFF' }}
              >
                <td style={{ ...TD_STYLE, textAlign: 'center', fontWeight: 700 }}>{idx + 1}</td>
                <td style={TD_STYLE}>
                  <div style={{ fontWeight: 700, color: '#14532D' }}>{row.nama}</div>
                  <div style={{ fontSize: '7.8pt', color: '#475569' }}>NIP. {row.nip || '-'}</div>
                </td>
                <td style={TD_STYLE}>
                  {row.rombels.length > 0 ? row.rombels.join(', ') : '-'}
                </td>
                <td style={{ ...TD_STYLE, textAlign: 'center' }}>
                  <div style={{ fontWeight: 700, color: '#14532D' }}>{row.studentCount}</div>
                  <div style={{ fontSize: '7.3pt', color: '#64748B' }}>
                    {row.analyzedCount} dianalisis
                  </div>
                </td>
                <td style={TD_STYLE}>
                  <div style={{ fontWeight: 700 }}>
                    {row.totalLogs} sesi ({row.individuLogs} Ind · {row.kelompokLogs} Klp)
                  </div>
                  <div style={{ fontSize: '7.5pt', color: '#475569', marginTop: '1px' }}>
                    Terakhir:{' '}
                    {row.lastActivityDate
                      ? formatIndonesianDateSlash(row.lastActivityDate)
                      : '-'}
                  </div>
                </td>
                <td style={TD_STYLE}>
                  <div
                    style={{
                      fontWeight: 700,
                      color:
                        row.status === 'Disahkan Kepala Sekolah'
                          ? '#14532D'
                          : row.status === 'Menunggu Pengesahan'
                            ? '#9A3412'
                            : row.status === 'Proses Bimbingan'
                              ? '#1E40AF'
                              : '#64748B',
                    }}
                  >
                    {row.status}
                  </div>
                  {row.approvedAt && row.status === 'Disahkan Kepala Sekolah' && (
                    <div style={{ fontSize: '7.3pt', color: '#166534', marginTop: '1px' }}>
                      Tgl: {formatIndonesianDateSlash(row.approvedAt)}
                    </div>
                  )}
                </td>
                <td style={{ ...TD_STYLE, fontSize: '8pt', color: '#334155' }}>
                  {row.supervisionNote?.trim() || '-'}
                </td>
              </tr>
            ))
          )}
        </tbody>
      </table>

      {/* Blok Tanda Tangan Kepala Sekolah */}
      <div className="bundle-avoid-break" style={{ marginTop: '16px' }}>
        <table style={{ width: '100%', borderCollapse: 'collapse' }}>
          <tbody>
            <tr>
              <td style={{ width: '56%' }} />
              <td style={{ width: '44%', fontSize: '9.2pt', color: '#1E293B', textAlign: 'left' }}>
                <div>
                  {settings.signatureCity || 'Kota/Kabupaten'}, {printDateFormatted}
                </div>
                <div style={{ fontWeight: 700, marginTop: '2px' }}>Kepala Sekolah,</div>
                <div style={{ height: '56px' }} />
                <div
                  style={{
                    fontWeight: 800,
                    color: '#14532D',
                    textDecoration: 'underline',
                  }}
                >
                  {headmasterName.trim() || '........................................'}
                </div>
                <div style={{ fontSize: '8.5pt', color: '#475569' }}>
                  NIP. {headmasterNip.trim() || '-'}
                </div>
              </td>
            </tr>
          </tbody>
        </table>
      </div>
    </div>
  );
});
