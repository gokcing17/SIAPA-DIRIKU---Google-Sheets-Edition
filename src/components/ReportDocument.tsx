import React, { useEffect, useState } from 'react';
import {
  DEFAULT_ASPEK_KARAKTER,
  DEFAULT_KARAKTER_SOSIAL_EMOSIONAL,
  KARAKTER_SOSIAL_EMOSIONAL_LIST,
  formatBirthDateId,
  formatIndonesianDate,
  getActiveHambatanList,
  getShortSkalaRefleksi,
  removeWhiteBackgroundFromImageUrl,
  toTitleCase,
  type ReportLayoutType,
  type SchoolSettings,
  type StudentProfile,
} from '../types';
import { CanvasTransparentLogo } from './CanvasTransparentLogo';

const transparentLogoCache = new Map<string, string>();

export function useTransparentLogoUrl(logoUrl?: string): string {
  const [cleanedUrl, setCleanedUrl] = useState<string>(
    logoUrl ? transparentLogoCache.get(logoUrl) || logoUrl : ''
  );

  useEffect(() => {
    if (!logoUrl) {
      setCleanedUrl('');
      return;
    }
    const cached = transparentLogoCache.get(logoUrl);
    if (cached) {
      setCleanedUrl(cached);
      return;
    }
    setCleanedUrl(logoUrl);
    let cancelled = false;
    removeWhiteBackgroundFromImageUrl(logoUrl, 280)
      .then(({ dataUrl }) => {
        transparentLogoCache.set(logoUrl, dataUrl);
        if (!cancelled) setCleanedUrl(dataUrl);
      })
      .catch(() => {
        // Fallback to original logoUrl if cross-origin prevents canvas read
      });
    return () => {
      cancelled = true;
    };
  }, [logoUrl]);

  return cleanedUrl;
}

export interface ReportDocumentProps {
  student: StudentProfile;
  settings: SchoolSettings;
  layout: ReportLayoutType;
  signatureDate?: string;
  guruNameOverride?: string;
  guruNipOverride?: string;
}

function SchoolLogoMark({ logoUrl, size = 56 }: { logoUrl?: string; size?: number }) {
  const cleanedLogoUrl = useTransparentLogoUrl(logoUrl);
  if (cleanedLogoUrl) {
    return (
      <img
        src={cleanedLogoUrl}
        alt="Logo Sekolah"
        referrerPolicy="no-referrer"
        style={{
          width: `${size}px`,
          height: `${size}px`,
          objectFit: 'contain',
          display: 'block',
        }}
      />
    );
  }
  return (
    <svg
      width={size}
      height={size}
      viewBox="0 0 64 64"
      fill="none"
      xmlns="http://www.w3.org/2000/svg"
      aria-label="Lambang Sekolah"
    >
      <circle cx="32" cy="32" r="30" fill="#1E40AF" stroke="#F59E0B" strokeWidth="3" />
      <path
        d="M32 14L48 22V34C48 43.2 41.2 50.6 32 53C22.8 50.6 16 43.2 16 34V22L32 14Z"
        fill="#FFFFFF"
        fillOpacity="0.16"
        stroke="#FCD34D"
        strokeWidth="2"
      />
      <path
        d="M23 30L32 25L41 30L32 35L23 30Z"
        fill="#FBBF24"
      />
      <path
        d="M26 33.5V40C26 40 28.5 42.5 32 42.5C35.5 42.5 38 40 38 40V33.5"
        stroke="#FFFFFF"
        strokeWidth="2.2"
        strokeLinecap="round"
      />
    </svg>
  );
}

function CheckMark({ checked }: { checked: boolean }) {
  return (
    <span
      style={{
        display: 'inline-flex',
        alignItems: 'center',
        justifyContent: 'center',
        width: '12px',
        height: '12px',
        border: '1px solid #1E293B',
        borderRadius: '2px',
        fontSize: '9px',
        lineHeight: 1,
        fontWeight: 700,
        marginRight: '4px',
        verticalAlign: 'middle',
        backgroundColor: checked ? '#1D4ED8' : '#FFFFFF',
        color: checked ? '#FFFFFF' : 'transparent',
      }}
    >
      ✓
    </span>
  );
}

function ResmiCheckMark({ checked }: { checked: boolean }) {
  return (
    <span
      style={{
        display: 'inline-flex',
        alignItems: 'center',
        justifyContent: 'center',
        width: '11px',
        height: '11px',
        border: '1px solid #111827',
        fontSize: '9px',
        lineHeight: 1,
        fontWeight: 700,
        marginRight: '4px',
        verticalAlign: 'middle',
        color: checked ? '#111827' : 'transparent',
      }}
    >
      ✓
    </span>
  );
}

export const ReportDocument = React.forwardRef<HTMLDivElement, ReportDocumentProps>(
  function ReportDocument(
    { student, settings, layout, signatureDate, guruNameOverride, guruNipOverride },
    ref
  ) {
    const guruName =
      student.guruWaliName || guruNameOverride || 'Guru Wali Bimbingan';
    const guruNip = student.guruWaliNip || guruNipOverride || '-';
    const formattedSigDate = formatIndonesianDate(signatureDate);
    const formattedBirthPlace = student.tempatLahir ? toTitleCase(student.tempatLahir) : '-';
    const ttlText = `${formattedBirthPlace}, ${formatBirthDateId(student.tanggalLahir)}`;
    const fasilitasText =
      student.fasilitasBelajar && student.fasilitasBelajar.length > 0
        ? student.fasilitasBelajar.join(', ')
        : '-';
    const karakter = student.aspekKarakter || DEFAULT_ASPEK_KARAKTER;
    const activeHambatan = getActiveHambatanList(student.hambatanCitaCita);
    const hambatanSummaryText =
      activeHambatan.length > 0
        ? activeHambatan
            .map((h) => (h.keterangan ? `${h.shortLabel} (${h.keterangan})` : h.shortLabel))
            .join('; ')
        : 'Tidak ada hambatan yang dilaporkan';
    const sosialEmosional = student.karakterSosialEmosional || DEFAULT_KARAKTER_SOSIAL_EMOSIONAL;
    const hasSosialEmosionalData = Boolean(student.karakterSosialEmosional);
    const rawRefleksiDiri = (sosialEmosional.refleksiDiri || '').trim();
    const refleksiDiriPdfText =
      rawRefleksiDiri.length > 260
        ? `${rawRefleksiDiri.slice(0, 257).trimEnd()}...`
        : rawRefleksiDiri || '-';
    const displayAcademicYear =
      student.tahunAjaranLabel || settings.activeAcademicYearLabel || settings.academicYear;

    if (layout === 'resmi') {
      const borderStyle =
        settings.kopBorderStyle === 'double'
          ? { borderBottom: '3px solid #111827', paddingBottom: '2px' }
          : settings.kopBorderStyle === 'solid'
            ? { borderBottom: '1.5px solid #111827', paddingBottom: '6px' }
            : { paddingBottom: '6px' };

      const cellStyle: React.CSSProperties = {
        border: '1px solid #111827',
        padding: '2.5px 6px',
        verticalAlign: 'top',
        fontSize: '9.8px',
        lineHeight: 1.28,
      };

      const labelCellStyle: React.CSSProperties = {
        ...cellStyle,
        width: '205px',
        backgroundColor: '#FFFFFF',
      };

      const sectionHeadStyle: React.CSSProperties = {
        border: '1px solid #111827',
        backgroundColor: '#E5E7EB',
        padding: '3px 7px',
        fontWeight: 700,
        fontSize: '9.8px',
        letterSpacing: '0.02em',
        textAlign: 'left',
      };

      return (
        <div
          ref={ref}
          style={{
            width: '794px',
            height: '1123px',
            backgroundColor: '#FFFFFF',
            color: '#111827',
            fontFamily: "Georgia, 'Times New Roman', Times, serif",
            padding: '22px 38px 16px 38px',
            boxSizing: 'border-box',
            position: 'relative',
            overflow: 'hidden',
            display: 'flex',
            flexDirection: 'column',
          }}
        >
          {/* KOP SURAT RESMI (5 BARIS RATA TENGAH) */}
          <div style={borderStyle}>
            <div
              style={{
                display: 'flex',
                alignItems: 'center',
                gap: '14px',
                paddingBottom: settings.kopBorderStyle === 'double' ? '5px' : '0px',
                borderBottom:
                  settings.kopBorderStyle === 'double' ? '1px solid #111827' : 'none',
              }}
            >
              <div style={{ width: '78px', flexShrink: 0, display: 'flex', justifyContent: 'center', alignItems: 'center' }}>
                <SchoolLogoMark logoUrl={settings.logoUrl} size={72} />
              </div>
              <div style={{ flex: 1, textAlign: 'center', paddingRight: '52px' }}>
                {settings.headerLine1 && (
                  <div style={{ fontSize: '12.2px', fontWeight: 700, lineHeight: 1.22 }}>
                    {settings.headerLine1}
                  </div>
                )}
                {settings.headerLine2 && (
                  <div style={{ fontSize: '12.2px', fontWeight: 700, lineHeight: 1.22 }}>
                    {settings.headerLine2}
                  </div>
                )}
                <div style={{ fontSize: '15.5px', fontWeight: 700, lineHeight: 1.25, marginTop: '1px' }}>
                  {settings.schoolName}
                </div>
                {settings.schoolAddress && (
                  <div style={{ fontSize: '9.5px', lineHeight: 1.26, marginTop: '1.5px' }}>
                    {settings.schoolAddress}
                  </div>
                )}
                {settings.schoolContactLine?.trim() && (
                  <div style={{ fontSize: '9.3px', lineHeight: 1.25, marginTop: '1px' }}>
                    {settings.schoolContactLine.trim()}
                  </div>
                )}
              </div>
            </div>
          </div>

          {/* JUDUL DOKUMEN */}
          <div style={{ textAlign: 'center', marginTop: '8px', marginBottom: '7px' }}>
            <div
              style={{
                fontSize: '12px',
                fontWeight: 700,
                textDecoration: 'underline',
                letterSpacing: '0.02em',
              }}
            >
              SIAPA DIRIKU? — LAPORAN PROFIL &amp; ASESMEN DIAGNOSTIK
            </div>
            <div style={{ fontSize: '9.8px', marginTop: '2px' }}>
              Tahun Ajaran {displayAcademicYear} • Guru Wali:{' '}
              <strong>{guruName}</strong>
            </div>
          </div>

          {/* BAGIAN A: IDENTITAS PESERTA DIDIK */}
          <table
            style={{
              width: '100%',
              borderCollapse: 'collapse',
              marginBottom: '6px',
            }}
          >
            <tbody>
              <tr>
                <th colSpan={3} style={sectionHeadStyle}>
                  A. IDENTITAS PESERTA DIDIK
                </th>
              </tr>
              <tr>
                <td style={labelCellStyle}>Nama Lengkap</td>
                <td style={{ ...cellStyle, fontWeight: 700 }}>{student.namaLengkap || '-'}</td>
                <td
                  rowSpan={5}
                  style={{
                    ...cellStyle,
                    width: '108px',
                    textAlign: 'center',
                    verticalAlign: 'middle',
                    padding: '5px',
                  }}
                >
                  {student.photoUrl ? (
                    <img
                      src={student.photoUrl}
                      alt={`Pas Foto ${student.namaLengkap}`}
                      referrerPolicy="no-referrer"
                      style={{
                        width: '90px',
                        height: '116px',
                        objectFit: 'cover',
                        display: 'block',
                        margin: '0 auto',
                        border: '1px solid #9CA3AF',
                      }}
                    />
                  ) : (
                    <div
                      style={{
                        width: '88px',
                        height: '112px',
                        margin: '0 auto',
                        border: '1px dashed #9CA3AF',
                        display: 'flex',
                        alignItems: 'center',
                        justifyContent: 'center',
                        fontSize: '9.5px',
                        color: '#6B7280',
                        lineHeight: 1.3,
                      }}
                    >
                      Pas Foto
                      <br />3 x 4
                    </div>
                  )}
                </td>
              </tr>
              <tr>
                <td style={labelCellStyle}>NIS / NISN</td>
                <td style={cellStyle}>{student.nis || '-'}</td>
              </tr>
              <tr>
                <td style={labelCellStyle}>Kelas / Konsentrasi Keahlian</td>
                <td style={cellStyle}>
                  {student.kelas} ({student.konsentrasiKeahlian})
                </td>
              </tr>
              <tr>
                <td style={labelCellStyle}>Tempat, Tanggal Lahir</td>
                <td style={cellStyle}>{ttlText}</td>
              </tr>
              <tr>
                <td style={labelCellStyle}>Nomor HP / WhatsApp Siswa</td>
                <td style={cellStyle}>{student.noHpSiswa || '-'}</td>
              </tr>
              <tr>
                <td style={labelCellStyle}>Alamat Tempat Tinggal</td>
                <td colSpan={2} style={cellStyle}>
                  {student.alamat || '-'}
                </td>
              </tr>
              <tr>
                <td style={labelCellStyle}>Nama Orang Tua / Wali</td>
                <td colSpan={2} style={cellStyle}>
                  Ayah: {student.namaAyah || '-'} &nbsp;|&nbsp; Ibu: {student.namaIbu || '-'}
                </td>
              </tr>
              <tr>
                <td style={labelCellStyle}>Pekerjaan &amp; No. WA Wali</td>
                <td colSpan={2} style={cellStyle}>
                  {student.pekerjaanOrtu || '-'} &nbsp;|&nbsp; WA: {student.noHpWali || '-'}
                </td>
              </tr>
              <tr>
                <td style={labelCellStyle}>Tinggal Bersama</td>
                <td colSpan={2} style={cellStyle}>
                  <span style={{ marginRight: '10px', display: 'inline-block' }}>
                    <ResmiCheckMark checked={student.tinggalBersama === 'Orang Tua Kandung'} />
                    Orang Tua Kandung
                  </span>
                  <span style={{ marginRight: '10px', display: 'inline-block' }}>
                    <ResmiCheckMark checked={student.tinggalBersama === 'Wali / Kerabat'} />
                    Wali / Kerabat
                  </span>
                  <span style={{ marginRight: '10px', display: 'inline-block' }}>
                    <ResmiCheckMark checked={student.tinggalBersama === 'Kos / Asrama'} />
                    Kos / Asrama
                  </span>
                  <span style={{ display: 'inline-block' }}>
                    <ResmiCheckMark
                      checked={student.tinggalBersama === 'Panti Asuhan / Pondok Pesantren'}
                    />
                    Panti Asuhan / Pondok Pesantren
                  </span>
                </td>
              </tr>
              <tr>
                <td style={labelCellStyle}>Transportasi ke Sekolah</td>
                <td colSpan={2} style={cellStyle}>
                  <span style={{ marginRight: '10px', display: 'inline-block' }}>
                    <ResmiCheckMark checked={student.transportasi === 'Diantar Orang Tua'} />
                    Diantar Orang Tua
                  </span>
                  <span style={{ marginRight: '10px', display: 'inline-block' }}>
                    <ResmiCheckMark
                      checked={
                        student.transportasi === 'Sepeda Motor Pribadi / Nebeng' ||
                        student.transportasi === 'Sepeda Motor'
                      }
                    />
                    Sepeda Motor Pribadi / Nebeng
                  </span>
                  <span style={{ marginRight: '10px', display: 'inline-block' }}>
                    <ResmiCheckMark
                      checked={
                        student.transportasi === 'Angkutan Umum / Bus Sekolah' ||
                        student.transportasi === 'Angkutan Umum / Jalan Kaki'
                      }
                    />
                    Angkutan Umum / Bus Sekolah
                  </span>
                  <span style={{ display: 'inline-block' }}>
                    <ResmiCheckMark
                      checked={
                        student.transportasi === 'Sepeda Kayuh / Jalan Kaki' ||
                        student.transportasi === 'Sepeda'
                      }
                    />
                    Sepeda Kayuh / Jalan Kaki
                  </span>
                </td>
              </tr>
            </tbody>
          </table>

          {/* BAGIAN B: PEMETAAN GAYA BELAJAR & LINGKUNGAN BELAJAR */}
          <table
            style={{
              width: '100%',
              borderCollapse: 'collapse',
              marginBottom: '8px',
            }}
          >
            <tbody>
              <tr>
                <th colSpan={2} style={sectionHeadStyle}>
                  B. PEMETAAN GAYA BELAJAR &amp; LINGKUNGAN BELAJAR DI RUMAH
                </th>
              </tr>
              <tr>
                <td style={labelCellStyle}>1. Gaya Belajar Dominan</td>
                <td style={cellStyle}>
                  <span style={{ marginRight: '18px' }}>
                    <ResmiCheckMark checked={student.gayaBelajar === 'Visual'} />
                    Visual
                  </span>
                  <span style={{ marginRight: '18px' }}>
                    <ResmiCheckMark checked={student.gayaBelajar === 'Auditori'} />
                    Auditori
                  </span>
                  <span>
                    <ResmiCheckMark checked={student.gayaBelajar === 'Kinestetik'} />
                    Kinestetik
                  </span>
                </td>
              </tr>
              <tr>
                <td style={labelCellStyle}>2. Mapel Paling Diminati</td>
                <td style={cellStyle}>
                  {student.mapelDiminati || '-'}{' '}
                  {student.alasanMapelDiminati ? (
                    <em>(Alasan: {student.alasanMapelDiminati})</em>
                  ) : null}
                </td>
              </tr>
              <tr>
                <td style={labelCellStyle}>3. Mapel Dianggap Sulit</td>
                <td style={cellStyle}>
                  {student.mapelSulit || '-'}{' '}
                  {student.kendalaMapelSulit ? (
                    <em>(Kendala: {student.kendalaMapelSulit})</em>
                  ) : null}
                </td>
              </tr>
              <tr>
                <td style={labelCellStyle}>4. Fasilitas Belajar di Rumah</td>
                <td style={cellStyle}>{fasilitasText}</td>
              </tr>
              <tr>
                <td style={labelCellStyle}>5. Waktu Belajar Mandiri</td>
                <td style={cellStyle}>{student.waktuBelajar || '-'}</td>
              </tr>
              <tr>
                <td style={labelCellStyle}>6. Kondisi Kesehatan / Khusus</td>
                <td style={cellStyle}>{student.kondisiKesehatan || 'Normal dan sehat'}</td>
              </tr>
            </tbody>
          </table>

          {/* BAGIAN C: PEMETAAN MINAT, BAKAT & RENCANA PASCA-SMK */}
          <table
            style={{
              width: '100%',
              borderCollapse: 'collapse',
              marginBottom: '6px',
            }}
          >
            <tbody>
              <tr>
                <th colSpan={2} style={sectionHeadStyle}>
                  C. PEMETAAN MINAT, BAKAT, RENCANA PASCA-SMK &amp; HAMBATAN CITA-CITA
                </th>
              </tr>
              <tr>
                <td style={labelCellStyle}>Hobi &amp; Keterampilan</td>
                <td style={cellStyle}>{student.hobiKeterampilan || '-'}</td>
              </tr>
              <tr>
                <td style={labelCellStyle}>Ekstrakurikuler &amp; Prestasi</td>
                <td style={cellStyle}>
                  Ekskul: {student.ekstrakurikuler || 'Belum ada'} &nbsp;|&nbsp; Prestasi:{' '}
                  {student.prestasi || 'Belum ada'}
                </td>
              </tr>
              <tr>
                <td style={labelCellStyle}>Rencana Pasca-SMK (BMW)</td>
                <td style={{ ...cellStyle, fontWeight: 700 }}>{student.rencanaBmw}</td>
              </tr>
              <tr>
                <td style={labelCellStyle}>Cita-Cita yang Ingin Diraih</td>
                <td style={cellStyle}>{student.citaCita?.trim() || '-'}</td>
              </tr>
              <tr>
                <td style={labelCellStyle}>Hambatan Cita-Cita</td>
                <td style={cellStyle}>
                  <span style={{ marginRight: '8px' }}>
                    <ResmiCheckMark checked={student.hambatanCitaCita?.akademik?.status === 'Ada'} />
                    Akademik
                  </span>
                  <span style={{ marginRight: '8px' }}>
                    <ResmiCheckMark checked={student.hambatanCitaCita?.keluarga?.status === 'Ada'} />
                    Keluarga
                  </span>
                  <span style={{ marginRight: '8px' }}>
                    <ResmiCheckMark checked={student.hambatanCitaCita?.finansial?.status === 'Ada'} />
                    Finansial
                  </span>
                  <span>
                    <ResmiCheckMark checked={student.hambatanCitaCita?.lainnya?.status === 'Ada'} />
                    Lainnya
                  </span>
                  {activeHambatan.length > 0 ? (
                    <div style={{ marginTop: '2px', fontStyle: 'italic', fontSize: '9.2px' }}>
                      Catatan: {hambatanSummaryText}
                    </div>
                  ) : null}
                </td>
              </tr>
              <tr>
                <td style={labelCellStyle}>Target &amp; Harapan Semester</td>
                <td style={cellStyle}>{student.targetHarapan || '-'}</td>
              </tr>
            </tbody>
          </table>

          {/* BAGIAN D: PROFIL KARAKTER & PERKEMBANGAN SOSIAL-EMOSIONAL */}
          <table
            style={{
              width: '100%',
              borderCollapse: 'collapse',
              marginBottom: '6px',
            }}
          >
            <tbody>
              <tr>
                <th colSpan={3} style={sectionHeadStyle}>
                  D. PROFIL KARAKTER &amp; PERKEMBANGAN SOSIAL-EMOSIONAL (REFLEKSI SISWA)
                </th>
              </tr>
              <tr>
                {KARAKTER_SOSIAL_EMOSIONAL_LIST.map((item) => (
                  <td
                    key={item.key}
                    style={{
                      ...cellStyle,
                      width: '33.33%',
                      backgroundColor: '#F9FAFB',
                      fontWeight: 700,
                      textAlign: 'center',
                      fontSize: '9.2px',
                    }}
                  >
                    {item.shortLabel}
                  </td>
                ))}
              </tr>
              <tr>
                {KARAKTER_SOSIAL_EMOSIONAL_LIST.map((item) => (
                  <td
                    key={item.key}
                    style={{
                      ...cellStyle,
                      textAlign: 'center',
                      fontSize: '9.3px',
                      fontWeight:
                        hasSosialEmosionalData &&
                        sosialEmosional[item.key] === 'Perlu Pendampingan / Jarang'
                          ? 700
                          : 400,
                    }}
                  >
                    {hasSosialEmosionalData
                      ? getShortSkalaRefleksi(sosialEmosional[item.key])
                      : '-'}
                  </td>
                ))}
              </tr>
              <tr>
                <td
                  colSpan={3}
                  style={{
                    ...cellStyle,
                    fontSize: '9.1px',
                    lineHeight: 1.25,
                    backgroundColor: '#FFFFFF',
                  }}
                >
                  <strong>d. Refleksi Diri Siswa:</strong> {refleksiDiriPdfText}
                </td>
              </tr>
            </tbody>
          </table>

          {/* BAGIAN E: CATATAN ANALISIS & TINDAK LANJUT GURU WALI */}
          <table
            style={{
              width: '100%',
              borderCollapse: 'collapse',
              marginBottom: '10px',
            }}
          >
            <tbody>
              <tr>
                <th style={sectionHeadStyle}>
                  E. CATATAN ANALISIS &amp; TINDAK LANJUT GURU WALI
                </th>
              </tr>
              <tr>
                <td style={{ ...cellStyle, padding: '5px 8px' }}>
                  <div style={{ marginBottom: '4px' }}>
                    <strong>Kategori Pendampingan:</strong>&nbsp;&nbsp;
                    <span style={{ marginRight: '10px' }}>
                      <ResmiCheckMark
                        checked={student.kategoriPendampingan === 'Pendampingan Reguler'}
                      />
                      Pendampingan Reguler
                    </span>
                    <span style={{ marginRight: '10px' }}>
                      <ResmiCheckMark
                        checked={student.kategoriPendampingan === 'Perlu Penguatan Akademik'}
                      />
                      Perlu Penguatan Akademik
                    </span>
                    <span>
                      <ResmiCheckMark
                        checked={
                          student.kategoriPendampingan === 'Perlu Koordinasi Wali Murid / BK'
                        }
                      />
                      Perlu Koordinasi Wali Murid / BK
                    </span>
                  </div>
                  <div style={{ fontWeight: 700, marginBottom: '2px' }}>
                    Catatan Rencana Tindak Lanjut:
                  </div>
                  <div
                    style={{
                      minHeight: '28px',
                      lineHeight: 1.38,
                      borderBottom: student.catatanTindakLanjut ? 'none' : '1px dotted #6B7280',
                      whiteSpace: 'pre-wrap',
                    }}
                  >
                    {student.catatanTindakLanjut ||
                      'Siswa siap mengikuti pendampingan akademik, penguatan karakter, dan pemetaan karier bersama Guru Wali.'}
                  </div>
                </td>
              </tr>
            </tbody>
          </table>

          {/* TANDA TANGAN */}
          <div
            style={{
              display: 'flex',
              justifyContent: 'space-between',
              paddingLeft: '44px',
              paddingRight: '44px',
              marginTop: '6px',
              fontSize: '10px',
              lineHeight: 1.32,
            }}
          >
            <div style={{ width: '240px', textAlign: 'center' }}>
              <div style={{ height: '12px' }} />
              <div>Peserta Didik Bimbingan,</div>
              <div style={{ height: '32px' }} />
              <div style={{ fontWeight: 700, textDecoration: 'underline' }}>
                {student.namaLengkap || '................................'}
              </div>
              <div style={{ fontSize: '9.2px', marginTop: '2px' }}>
                NIS. {student.nis || '-'}
              </div>
            </div>

            <div style={{ width: '260px', textAlign: 'center' }}>
              <div>
                {settings.signatureCity || 'Kota/Kabupaten'}, {formattedSigDate}
              </div>
              <div>Guru Wali,</div>
              <div style={{ height: '32px' }} />
              <div style={{ fontWeight: 700, textDecoration: 'underline' }}>{guruName}</div>
              <div style={{ fontSize: '9.2px', marginTop: '2px' }}>
                NIP. {guruNip || '-'}
              </div>
            </div>
          </div>

          {/* FOOTER LOGO APLIKASI SIAPA DIRIKU (1 HALAMAN A4) */}
          <div
            style={{
              marginTop: 'auto',
              paddingTop: '6px',
              borderTop: '1px solid #D1D5DB',
              display: 'flex',
              alignItems: 'center',
              justifyContent: 'space-between',
              gap: '12px',
              fontFamily: '"Plus Jakarta Sans", ui-sans-serif, system-ui, sans-serif',
            }}
          >
            <div style={{ display: 'flex', alignItems: 'center', gap: '8px' }}>
              <CanvasTransparentLogo
                src="/logo-siapa-diriku.png"
                alt="Logo SIAPA DIRIKU?"
                style={{
                  height: '25px',
                  width: 'auto',
                  objectFit: 'contain',
                  display: 'block',
                  padding: '1px',
                }}
              />
              <span style={{ fontSize: '8.5px', fontWeight: 600, color: '#374151' }}>
                Dicetak melalui Aplikasi <strong style={{ color: '#14532D' }}>SIAPA DIRIKU?</strong> — Kenali Diri, Raih Masa Depan
              </span>
            </div>
            <div style={{ fontSize: '8.2px', color: '#4B5563', fontWeight: 600 }}>
              Validasi Bukti Pengisian · {formattedSigDate}
            </div>
          </div>
        </div>
      );
    }

    // Shared formatted strings for the 3 creative themes (Jurnal Grid Krem, Loker Sekolah Biru, Kolase Terracota)
    const minatMapelCombined = student.mapelDiminati
      ? student.alasanMapelDiminati
        ? `${student.mapelDiminati} (${student.alasanMapelDiminati})`
        : student.mapelDiminati
      : '-';
    const bakatEkskulCombined =
      [student.hobiKeterampilan?.trim(), student.ekstrakurikuler?.trim()]
        .filter(Boolean)
        .join(', ') || '-';
    const prestasiCombined = student.prestasi?.trim() || 'Belum ada';
    const citaCitaText = student.citaCita?.trim() || '-';
    const refleksiCombined =
      rawRefleksiDiri.length > 0
        ? `"${refleksiDiriPdfText}"`
        : hasSosialEmosionalData
          ? `Disiplin: ${getShortSkalaRefleksi(sosialEmosional.disiplinTanggungJawab)}, Empati: ${getShortSkalaRefleksi(sosialEmosional.kerjasamaEmpati)}, Emosi: ${getShortSkalaRefleksi(sosialEmosional.pengelolaanEmosi)}`
          : '-';
    const catatanSikapGuruCombined = `Disiplin: ${karakter.disiplin}, Tanggung: ${karakter.tanggungJawab}, Kerja: ${karakter.kerjaSama}, Sikap: ${karakter.sikapSantun}`;
    const mapelSulitCombined = student.mapelSulit
      ? student.kendalaMapelSulit
        ? `${student.mapelSulit} (${student.kendalaMapelSulit})`
        : student.mapelSulit
      : '-';
    const tindakLanjutText =
      student.catatanTindakLanjut?.trim() ||
      'Siswa siap mengikuti pendampingan akademik, penguatan karakter, dan pemetaan karier bersama Guru Wali.';

    // =========================================================================
    // FORMAT 3: JURNAL GRID KREM (Latar Grid Krem #F6EFE2, Lencana Pita & Polaroid)
    // =========================================================================
    if (layout === 'jurnal_krem') {
      const jurnalRow = (label: string, value: React.ReactNode, labelWidth = '138px') => (
        <div
          style={{
            display: 'flex',
            alignItems: 'flex-start',
            fontSize: '10.6px',
            lineHeight: 1.32,
            marginBottom: '2.2px',
            color: '#0F172A',
            fontWeight: 600,
          }}
        >
          <div style={{ width: labelWidth, flexShrink: 0, fontWeight: 700, color: '#1E293B' }}>
            {label}
          </div>
          <div style={{ width: '10px', flexShrink: 0, fontWeight: 800 }}>:</div>
          <div style={{ flex: 1, wordBreak: 'break-word', fontWeight: 600 }}>{value || '-'}</div>
        </div>
      );

      const jurnalSquareCheck = (checked: boolean, text: string) => (
        <span
          style={{
            display: 'inline-flex',
            alignItems: 'center',
            marginRight: '14px',
            fontWeight: 700,
          }}
        >
          <span
            style={{
              display: 'inline-flex',
              alignItems: 'center',
              justifyContent: 'center',
              width: '12px',
              height: '12px',
              border: '1.8px solid #1E293B',
              borderRadius: '2px',
              marginRight: '5px',
              fontSize: '9px',
              fontWeight: 900,
              lineHeight: 1,
              backgroundColor: checked ? '#F2D399' : '#FFFDF9',
              color: '#0F172A',
            }}
          >
            {checked ? 'X' : ''}
          </span>
          {text}
        </span>
      );

      return (
        <div
          ref={ref}
          style={{
            width: '794px',
            height: '1123px',
            backgroundColor: '#F6EFE2',
            backgroundImage:
              'linear-gradient(to right, rgba(173, 146, 108, 0.23) 1px, transparent 1px), linear-gradient(to bottom, rgba(173, 146, 108, 0.23) 1px, transparent 1px)',
            backgroundSize: '20px 20px',
            color: '#0F172A',
            fontFamily: "'Plus Jakarta Sans', system-ui, -apple-system, sans-serif",
            padding: '26px 34px 16px 34px',
            boxSizing: 'border-box',
            position: 'relative',
            overflow: 'hidden',
            display: 'flex',
            flexDirection: 'column',
            WebkitPrintColorAdjust: 'exact',
            printColorAdjust: 'exact',
          }}
        >
          {/* Ornamen Bintang 4 Sudut Kiri Atas */}
          <svg
            width="38"
            height="38"
            viewBox="0 0 40 40"
            style={{ position: 'absolute', top: '96px', left: '14px' }}
            aria-hidden="true"
          >
            <path
              d="M20 2 L24.5 15.5 L38 20 L24.5 24.5 L20 38 L15.5 24.5 L2 20 L15.5 15.5 Z"
              fill="#264653"
              stroke="#0F172A"
              strokeWidth="1.8"
            />
          </svg>

          {/* Ornamen Bintang Kembar di Kanan Judul */}
          <svg
            width="54"
            height="72"
            viewBox="0 0 54 72"
            style={{ position: 'absolute', top: '18px', right: '220px' }}
            aria-hidden="true"
          >
            <path
              d="M22 2 L26.5 15.5 L40 20 L26.5 24.5 L22 38 L17.5 24.5 L4 20 L17.5 15.5 Z"
              fill="#F4C069"
              stroke="#1E293B"
              strokeWidth="1.8"
            />
            <path
              d="M37 36 L40 45 L49 48 L40 51 L37 60 L34 51 L25 48 L34 45 Z"
              fill="#E76F51"
              stroke="#1E293B"
              strokeWidth="1.6"
            />
          </svg>

          {/* Bingkai Pas Foto Polaroid Krem Bergerigi di Pojok Kanan Atas */}
          <div
            style={{
              position: 'absolute',
              top: '30px',
              right: '34px',
              width: '176px',
              backgroundColor: '#FBF7EE',
              border: '2.2px solid #2C3E50',
              borderRadius: '3px',
              padding: '11px 11px 28px 11px',
              boxSizing: 'border-box',
              transform: 'rotate(5.5deg)',
              boxShadow: '4px 6px 0px rgba(44, 62, 80, 0.16)',
              zIndex: 5,
            }}
          >
            {/* Selotip Bergerigi Atas */}
            <svg
              width="78"
              height="26"
              viewBox="0 0 78 26"
              style={{
                position: 'absolute',
                top: '-13px',
                left: '48px',
                transform: 'rotate(-2deg)',
              }}
              aria-hidden="true"
            >
              <path
                d="M4 2 L74 4 L71 8 L75 12 L71 16 L74 20 L70 24 L6 22 L9 18 L5 14 L9 10 L5 6 Z"
                fill="#E8C589"
                stroke="#2C3E50"
                strokeWidth="1.6"
              />
            </svg>

            <div
              style={{
                width: '150px',
                height: '166px',
                border: '1.8px solid #2C3E50',
                backgroundColor: '#EFE4D2',
                overflow: 'hidden',
                display: 'flex',
                alignItems: 'center',
                justifyContent: 'center',
              }}
            >
              {student.photoUrl ? (
                <img
                  src={student.photoUrl}
                  alt={student.namaLengkap}
                  referrerPolicy="no-referrer"
                  style={{ width: '100%', height: '100%', objectFit: 'cover' }}
                />
              ) : (
                <div style={{ textAlign: 'center', color: '#786852' }}>
                  <svg width="46" height="46" viewBox="0 0 48 48" fill="none">
                    <circle cx="24" cy="17" r="9" fill="#B8A386" />
                    <path d="M9 43C9 34 15.5 29 24 29C32.5 29 39 34 39 43" fill="#B8A386" />
                  </svg>
                  <div style={{ fontSize: '9px', fontWeight: 700, marginTop: '2px' }}>
                    PAS FOTO
                  </div>
                </div>
              )}
            </div>

            {/* Selotip Bergerigi Kanan Bawah Polaroid */}
            <svg
              width="78"
              height="28"
              viewBox="0 0 78 28"
              style={{
                position: 'absolute',
                bottom: '-12px',
                right: '-14px',
                transform: 'rotate(-36deg)',
              }}
              aria-hidden="true"
            >
              <path
                d="M4 3 L74 3 L70 8 L74 13 L70 18 L74 24 L6 24 L10 19 L6 14 L10 9 Z"
                fill="#E8C589"
                stroke="#2C3E50"
                strokeWidth="1.6"
              />
            </svg>
          </div>

          {/* Lencana Pita & Bintang SVG di Sisi Kanan Tengah (di bawah Polaroid) */}
          <svg
            width="162"
            height="100"
            viewBox="0 0 162 100"
            style={{ position: 'absolute', top: '312px', right: '26px', zIndex: 4 }}
            aria-hidden="true"
          >
            {/* Lencana Lingkaran Bergerigi Teal */}
            <circle
              cx="84"
              cy="48"
              r="34"
              fill="#4E8D9C"
              stroke="#1E293B"
              strokeWidth="2.2"
              strokeDasharray="6 3"
            />
            <circle cx="84" cy="48" r="27" fill="#63A4B3" stroke="#1E293B" strokeWidth="1.6" />
            {/* Pita Terracotta */}
            <path
              d="M12 50 L36 42 L34 66 L10 68 L18 58 Z"
              fill="#C85A32"
              stroke="#1E293B"
              strokeWidth="1.8"
            />
            <path
              d="M154 46 L130 40 L132 64 L156 64 L148 54 Z"
              fill="#C85A32"
              stroke="#1E293B"
              strokeWidth="1.8"
            />
            <path
              d="M28 36 Q84 30 138 35 L134 57 Q84 52 32 58 Z"
              fill="#E06D44"
              stroke="#1E293B"
              strokeWidth="2"
            />
            {/* Bintang Kecil di Lencana */}
            <circle cx="72" cy="27" r="2.5" fill="#FDE68A" />
            <circle cx="84" cy="25" r="3" fill="#FDE68A" />
            <circle cx="96" cy="27" r="2.5" fill="#FDE68A" />
            <circle cx="74" cy="65" r="2.5" fill="#FDE68A" />
            <circle cx="86" cy="67" r="3" fill="#FDE68A" />
            <circle cx="98" cy="65" r="2.5" fill="#FDE68A" />
          </svg>

          {/* Lencana Buku Bulat di Sisi Kanan Blok C */}
          <svg
            width="92"
            height="92"
            viewBox="0 0 96 96"
            style={{ position: 'absolute', top: '442px', right: '-10px', zIndex: 4 }}
            aria-hidden="true"
          >
            <circle cx="48" cy="48" r="42" fill="#263C54" stroke="#E76F51" strokeWidth="3.5" />
            <circle cx="48" cy="48" r="32" fill="#4E8D9C" stroke="#F4C069" strokeWidth="3" />
            <path
              d="M30 40 L48 46 L66 40 L66 60 L48 66 L30 60 Z"
              fill="#FFFDF9"
              stroke="#1E293B"
              strokeWidth="1.8"
            />
            <path d="M32 45 L48 51 L64 45" stroke="#E76F51" strokeWidth="3" fill="none" />
          </svg>

          {/* Lencana Bintang Bergerigi di Sisi Kiri Blok C */}
          <svg
            width="64"
            height="64"
            viewBox="0 0 72 72"
            style={{ position: 'absolute', top: '520px', left: '-12px', zIndex: 4 }}
            aria-hidden="true"
          >
            <circle cx="36" cy="36" r="28" fill="#E76F51" stroke="#1E293B" strokeWidth="2" />
            <circle cx="36" cy="36" r="22" fill="#4E8D9C" stroke="#1E293B" strokeWidth="1.6" />
            <path
              d="M36 19 L40.5 30 L52 31 L43 39 L45.5 50 L36 44 L26.5 50 L29 39 L20 31 L31.5 30 Z"
              fill="#F4C069"
              stroke="#1E293B"
              strokeWidth="1.6"
            />
          </svg>

          {/* HEADER UTAMA (KIRI ATAS) */}
          <div style={{ width: '515px', paddingLeft: '22px', marginBottom: '14px' }}>
            <div
              style={{
                fontSize: '25px',
                fontWeight: 900,
                color: '#1E3A5F',
                letterSpacing: '0.02em',
                lineHeight: 1.12,
                textTransform: 'uppercase',
              }}
            >
              {settings.schoolName}
            </div>
            <div
              style={{
                fontSize: '14px',
                fontWeight: 800,
                color: '#0F172A',
                marginTop: '2px',
              }}
            >
              Tahun Ajaran {displayAcademicYear}
            </div>
            <div
              style={{
                fontSize: '13px',
                fontWeight: 800,
                color: '#0F172A',
                marginTop: '4px',
                lineHeight: 1.25,
              }}
            >
              SIAPA DIRIKU? - Laporan Profil &amp;
              <br />
              Asesmen Diagnostik Guru Wali ({guruName})
            </div>
          </div>

          {/* BLOK A: IDENTITAS PESERTA DIDIK */}
          <div
            style={{
              width: '516px',
              border: '2px solid #2C3E50',
              borderRadius: '9px',
              backgroundColor: 'rgba(246, 239, 226, 0.85)',
              padding: '13px 14px 8px 14px',
              boxSizing: 'border-box',
              position: 'relative',
              marginBottom: '15px',
            }}
          >
            <div
              style={{
                position: 'absolute',
                top: '-11px',
                left: '10px',
                backgroundColor: '#F2D39B',
                padding: '1px 10px',
                borderRadius: '5px',
                fontSize: '12px',
                fontWeight: 900,
                color: '#0F172A',
                letterSpacing: '0.02em',
              }}
            >
              A. IDENTITAS PESERTA DIDIK:
            </div>
            {jurnalRow('Nama Lengkap', student.namaLengkap)}
            {jurnalRow(
              'NIS/NISN',
              `${student.nis || '-'}${student.jenisKelamin ? ` (${student.jenisKelamin})` : ''}`
            )}
            {jurnalRow('Kelas', student.kelas)}
            {jurnalRow('Konsentrasi', student.konsentrasiKeahlian)}
            {jurnalRow('Tempat, Tgl Lahir', ttlText)}
            {jurnalRow('No. HP/WA Siswa', student.noHpSiswa || '-')}
            {jurnalRow('Tinggal Bersama', student.tinggalBersama)}
            {jurnalRow('Alamat', student.alamat || '-')}
          </div>

          {/* BLOK B: KELUARGA & LINGKUNGAN */}
          <div
            style={{
              width: '526px',
              border: '2px solid #2C3E50',
              borderRadius: '9px',
              backgroundColor: 'rgba(246, 239, 226, 0.85)',
              padding: '13px 14px 8px 14px',
              boxSizing: 'border-box',
              position: 'relative',
              marginBottom: '15px',
            }}
          >
            <div
              style={{
                position: 'absolute',
                top: '-11px',
                left: '10px',
                backgroundColor: '#F2D39B',
                padding: '1px 10px',
                borderRadius: '5px',
                fontSize: '12px',
                fontWeight: 900,
                color: '#0F172A',
                letterSpacing: '0.02em',
              }}
            >
              B. KELUARGA &amp; LINGKUNGAN:
            </div>
            {/* Ornamen Bintang Kecil di Kanan Dalam Blok B */}
            <svg
              width="54"
              height="52"
              viewBox="0 0 54 52"
              style={{ position: 'absolute', top: '8px', right: '8px' }}
              aria-hidden="true"
            >
              <path
                d="M20 2 L24 14 L36 18 L24 22 L20 34 L16 22 L4 18 L16 14 Z"
                fill="#264653"
                stroke="#0F172A"
                strokeWidth="1.6"
              />
              <path
                d="M41 24 L43.5 32 L51 34.5 L43.5 37 L41 45 L38.5 37 L31 34.5 L38.5 32 Z"
                fill="#F4C069"
                stroke="#0F172A"
                strokeWidth="1.5"
              />
            </svg>
            {jurnalRow('Nama Ayah', student.namaAyah || '-')}
            {jurnalRow('Nama Ibu', student.namaIbu || '-')}
            {jurnalRow('Pekerjaan Ortu', student.pekerjaanOrtu || '-')}
            {jurnalRow('No. HP/WA Wali', student.noHpWali || '-')}
            {jurnalRow('Transportasi', student.transportasi)}
            {jurnalRow('Fasilitas Belajar', fasilitasText)}
            {jurnalRow('Belajar di Rumah', student.waktuBelajar || '-')}
            {jurnalRow('Kondisi Kesehatan', student.kondisiKesehatan || '-')}
          </div>

          {/* BLOK C: POTENSI, MINAT, BMW & HAMBATAN */}
          <div
            style={{
              width: '100%',
              border: '2px solid #2C3E50',
              borderRadius: '9px',
              backgroundColor: 'rgba(246, 239, 226, 0.88)',
              padding: '13px 16px 8px 16px',
              boxSizing: 'border-box',
              position: 'relative',
              marginBottom: '15px',
            }}
          >
            <div
              style={{
                position: 'absolute',
                top: '-11px',
                left: '10px',
                backgroundColor: '#F2D39B',
                padding: '1px 10px',
                borderRadius: '5px',
                fontSize: '12px',
                fontWeight: 900,
                color: '#0F172A',
                letterSpacing: '0.02em',
              }}
            >
              C. POTENSI, MINAT, BMW &amp; HAMBATAN:
            </div>
            {jurnalRow(
              'Gaya Belajar Dominan',
              <div>
                {jurnalSquareCheck(student.gayaBelajar === 'Visual', 'Visual')}
                {jurnalSquareCheck(student.gayaBelajar === 'Auditori', 'Auditori')}
                {jurnalSquareCheck(student.gayaBelajar === 'Kinestetik', 'Kinestetik')}
              </div>,
              '152px'
            )}
            {jurnalRow('Minat & Mapel', minatMapelCombined, '152px')}
            {jurnalRow('Bakat & Ekskul', bakatEkskulCombined, '152px')}
            {jurnalRow('Prestasi', prestasiCombined, '152px')}
            {jurnalRow('Rencana Pasca-SMK', student.rencanaBmw, '152px')}
            {jurnalRow('Cita-Cita', citaCitaText, '152px')}
            {jurnalRow('Hambatan Cita-Cita', hambatanSummaryText, '152px')}
            {jurnalRow('Refleksi Diri Siswa', refleksiCombined, '152px')}
            {jurnalRow('Catatan Sikap Guru', catatanSikapGuruCombined, '152px')}
            {jurnalRow('Mapel Sulit', mapelSulitCombined, '152px')}
            {jurnalRow('Target & Harapan', student.targetHarapan || '-', '152px')}
          </div>

          {/* BLOK D: ANALISIS & TINDAK LANJUT */}
          <div
            style={{
              width: '100%',
              border: '2px solid #2C3E50',
              borderRadius: '9px',
              backgroundColor: 'rgba(246, 239, 226, 0.88)',
              padding: '13px 16px 9px 16px',
              boxSizing: 'border-box',
              position: 'relative',
              marginBottom: '10px',
            }}
          >
            <div
              style={{
                position: 'absolute',
                top: '-11px',
                left: '10px',
                backgroundColor: '#F2D39B',
                padding: '1px 10px',
                borderRadius: '5px',
                fontSize: '12px',
                fontWeight: 900,
                color: '#0F172A',
                letterSpacing: '0.02em',
              }}
            >
              D. ANALISIS &amp; TINDAK LANJUT:
            </div>
            <div style={{ fontSize: '10.8px', lineHeight: 1.38, fontWeight: 700, color: '#0F172A' }}>
              Kategori: {student.kategoriPendampingan} —{' '}
              <span style={{ fontWeight: 600 }}>{tindakLanjutText}</span>
            </div>
          </div>

          {/* AREA TANDA TANGAN */}
          <div
            style={{
              display: 'flex',
              alignItems: 'center',
              justifyContent: 'space-between',
              padding: '4px 36px 0 36px',
              marginTop: '2px',
            }}
          >
            <div style={{ width: '240px', textAlign: 'center', fontSize: '11px', fontWeight: 700 }}>
              <div style={{ height: '14px' }} />
              <div>Peserta Didik Bimbingan,</div>
              <div style={{ height: '38px' }} />
              <div style={{ fontWeight: 800, textDecoration: 'underline' }}>
                {student.namaLengkap || '................................'}
              </div>
              <div style={{ fontSize: '10.2px', fontWeight: 700, marginTop: '1px' }}>
                NIS. {student.nis || '-'}
              </div>
            </div>

            <div
              style={{
                width: '2px',
                height: '78px',
                backgroundColor: '#2C3E50',
                borderRadius: '999px',
              }}
            />

            <div style={{ width: '250px', textAlign: 'center', fontSize: '11px', fontWeight: 700 }}>
              <div>
                {settings.signatureCity || 'Kota/Kabupaten'}, {formattedSigDate}
              </div>
              <div>Guru Wali,</div>
              <div style={{ height: '38px' }} />
              <div style={{ fontWeight: 800, textDecoration: 'underline' }}>{guruName}</div>
              <div style={{ fontSize: '10.2px', fontWeight: 700, marginTop: '1px' }}>
                NIP. {guruNip || '-'}
              </div>
            </div>
          </div>

          {/* FOOTER MINI LOGO SIAPA DIRIKU */}
          <div
            style={{
              marginTop: 'auto',
              paddingTop: '5px',
              borderTop: '1.5px dashed rgba(44, 62, 80, 0.35)',
              display: 'flex',
              alignItems: 'center',
              justifyContent: 'space-between',
            }}
          >
            <div style={{ display: 'flex', alignItems: 'center', gap: '8px' }}>
              <CanvasTransparentLogo
                src="/logo-siapa-diriku.png"
                alt="Logo SIAPA DIRIKU?"
                style={{
                  height: '24px',
                  width: 'auto',
                  objectFit: 'contain',
                  display: 'block',
                }}
              />
              <span style={{ fontSize: '8.5px', fontWeight: 700, color: '#1E293B' }}>
                Dicetak melalui Aplikasi <strong style={{ color: '#14532D' }}>SIAPA DIRIKU?</strong> — Kenali Diri, Raih Masa Depan
              </span>
            </div>
            <div style={{ fontSize: '8.2px', fontWeight: 700, color: '#334155' }}>
              Validasi Bukti Pengisian · {formattedSigDate}
            </div>
          </div>
        </div>
      );
    }

    // =========================================================================
    // FORMAT 4: LOKER SEKOLAH BIRU (Latar Pintu Loker #8FA3B8, Kertas Spiral & Paperclip)
    // =========================================================================
    if (layout === 'loker_biru') {
      const lokerRow = (label: string, value: React.ReactNode, labelWidth = '144px') => (
        <div
          style={{
            display: 'flex',
            alignItems: 'flex-start',
            fontSize: '10.5px',
            lineHeight: 1.31,
            marginBottom: '2px',
            color: '#0F172A',
            fontWeight: 600,
          }}
        >
          <div style={{ width: labelWidth, flexShrink: 0, fontWeight: 700, color: '#1E293B' }}>
            {label}
          </div>
          <div style={{ width: '10px', flexShrink: 0, fontWeight: 800 }}>:</div>
          <div style={{ flex: 1, wordBreak: 'break-word', fontWeight: 600 }}>{value || '-'}</div>
        </div>
      );

      const lokerSquareCheck = (checked: boolean, text: string) => (
        <span
          style={{
            display: 'inline-flex',
            alignItems: 'center',
            marginRight: '14px',
            fontWeight: 700,
          }}
        >
          <span
            style={{
              display: 'inline-flex',
              alignItems: 'center',
              justifyContent: 'center',
              width: '12px',
              height: '12px',
              border: '1.6px solid #1E293B',
              borderRadius: '2px',
              marginRight: '5px',
              fontSize: '9px',
              fontWeight: 900,
              lineHeight: 1,
              backgroundColor: checked ? '#DBEAFE' : '#FFFFFF',
              color: '#0F172A',
            }}
          >
            {checked ? 'X' : ''}
          </span>
          {text}
        </span>
      );

      return (
        <div
          ref={ref}
          style={{
            width: '794px',
            height: '1123px',
            backgroundColor: '#8FA3B8',
            color: '#0F172A',
            fontFamily: "'Plus Jakarta Sans', system-ui, -apple-system, sans-serif",
            padding: '34px 36px 20px 36px',
            boxSizing: 'border-box',
            position: 'relative',
            overflow: 'hidden',
            display: 'flex',
            flexDirection: 'column',
            WebkitPrintColorAdjust: 'exact',
            printColorAdjust: 'exact',
          }}
        >
          {/* SVG Latar Pintu Loker Sekolah (Garis Pintu, Ventilasi Kiri-Kanan, Pegangan Loker) */}
          <svg
            width="794"
            height="1123"
            viewBox="0 0 794 1123"
            style={{ position: 'absolute', top: 0, left: 0, pointerEvents: 'none' }}
            aria-hidden="true"
          >
            {/* Garis Vertikal Panel Pintu Loker */}
            <line x1="132" y1="0" x2="132" y2="1123" stroke="#6B829C" strokeWidth="2.5" />
            <line x1="265" y1="0" x2="265" y2="1123" stroke="#6B829C" strokeWidth="2.5" />
            <line x1="398" y1="0" x2="398" y2="1123" stroke="#6B829C" strokeWidth="2.5" />
            <line x1="531" y1="0" x2="531" y2="1123" stroke="#6B829C" strokeWidth="2.5" />
            <line x1="664" y1="0" x2="664" y2="1123" stroke="#6B829C" strokeWidth="2.5" />

            {/* Slot Label Loker Atas */}
            {[50, 182, 315, 448, 581, 712].map((x, idx) => (
              <rect
                key={`slot-${idx}`}
                x={x}
                y="14"
                width="32"
                height="11"
                rx="4"
                fill="#B3C3D4"
                stroke="#6B829C"
                strokeWidth="1.5"
              />
            ))}

            {/* Kisi-kisi Ventilasi Loker di Sisi Kiri & Kanan */}
            {[42, 48, 54, 60, 395, 401, 407, 413, 738, 744, 750, 756].map((y, idx) => (
              <g key={`vent-${idx}`}>
                <line x1="26" y1={y} x2="52" y2={y} stroke="#647B95" strokeWidth="2.2" strokeLinecap="round" />
                <line x1="742" y1={y} x2="768" y2={y} stroke="#647B95" strokeWidth="2.2" strokeLinecap="round" />
              </g>
            ))}

            {/* Pegangan Loker di Sisi Kiri */}
            {[160, 505, 850].map((y, idx) => (
              <rect
                key={`handle-${idx}`}
                x="18"
                y={y}
                width="10"
                height="48"
                rx="3"
                fill="#7A90A8"
                stroke="#5A7088"
                strokeWidth="1.5"
              />
            ))}

            {/* Bintang Dekoratif di Atas Kanan Loker */}
            <path
              d="M630 10 L634 19 L644 21 L636 27 L638 36 L630 31 L622 36 L624 27 L616 21 L626 19 Z"
              fill="#D8E2EC"
              stroke="#5A7088"
              strokeWidth="1.2"
            />
          </svg>

          {/* Sudut Buku Catatan Grid Miring di Pojok Kiri Bawah */}
          <div
            style={{
              position: 'absolute',
              bottom: '-28px',
              left: '-18px',
              width: '175px',
              height: '86px',
              backgroundColor: '#F3EFE4',
              backgroundImage:
                'linear-gradient(to right, rgba(148, 163, 184, 0.35) 1px, transparent 1px), linear-gradient(to bottom, rgba(148, 163, 184, 0.35) 1px, transparent 1px)',
              backgroundSize: '12px 12px',
              border: '1.5px solid #64748B',
              transform: 'rotate(28deg)',
              zIndex: 6,
            }}
          />
          <div
            style={{
              position: 'absolute',
              bottom: '18px',
              left: '26px',
              width: '88px',
              height: '22px',
              backgroundColor: 'rgba(100, 128, 158, 0.65)',
              transform: 'rotate(38deg)',
              zIndex: 7,
            }}
          />

          {/* LEMBARAN KERTAS CATATAN PUTIH UTAMA DI TENGAH */}
          <div
            style={{
              flex: 1,
              backgroundColor: '#F6F9FC',
              borderRadius: '10px',
              boxShadow: '0 8px 24px rgba(15, 23, 42, 0.22)',
              border: '1.5px solid #CBD5E1',
              padding: '16px 26px 10px 28px',
              boxSizing: 'border-box',
              position: 'relative',
              display: 'flex',
              flexDirection: 'column',
              zIndex: 2,
            }}
          >
            {/* ORNAMEN KIRI ATAS: Kertas Catatan Spiral Kecil + 2 Klip Kertas (Paperclip) SVG */}
            <div
              style={{
                position: 'absolute',
                top: '-18px',
                left: '-16px',
                width: '158px',
                height: '108px',
                backgroundColor: '#F5EFE2',
                border: '1px solid #C8BFA8',
                borderRadius: '4px',
                transform: 'rotate(-8deg)',
                boxShadow: '2px 4px 10px rgba(15, 23, 42, 0.16)',
                padding: '16px 12px 10px 22px',
                boxSizing: 'border-box',
                zIndex: 4,
              }}
            >
              {/* Lubang Spiral Kiri */}
              {[14, 30, 46, 62, 78, 94].map((cy, idx) => (
                <div
                  key={`hole-tl-${idx}`}
                  style={{
                    position: 'absolute',
                    left: '5px',
                    top: `${cy - 4}px`,
                    width: '8px',
                    height: '8px',
                    borderRadius: '50%',
                    backgroundColor: '#7A90A8',
                  }}
                />
              ))}
              {/* Garis-garis Buku Catatan */}
              {[24, 38, 52, 66, 80].map((y, idx) => (
                <div
                  key={`line-tl-${idx}`}
                  style={{
                    height: '1px',
                    backgroundColor: '#D6CEBC',
                    marginBottom: '12px',
                  }}
                />
              ))}
              {/* 2 Paperclip SVG di Atas Kertas Spiral */}
              <svg
                width="32"
                height="48"
                viewBox="0 0 32 48"
                style={{ position: 'absolute', top: '-12px', left: '22px', transform: 'rotate(-16deg)' }}
                aria-hidden="true"
              >
                <path
                  d="M10 34 V12 C10 6 22 6 22 12 V38 C22 44 8 44 8 38 V16 C8 12 16 12 16 16 V33"
                  fill="none"
                  stroke="#78716C"
                  strokeWidth="2.8"
                  strokeLinecap="round"
                />
              </svg>
              <svg
                width="32"
                height="48"
                viewBox="0 0 32 48"
                style={{ position: 'absolute', top: '-14px', right: '10px', transform: 'rotate(6deg)' }}
                aria-hidden="true"
              >
                <path
                  d="M10 34 V12 C10 6 22 6 22 12 V38 C22 44 8 44 8 38 V16 C8 12 16 12 16 16 V33"
                  fill="none"
                  stroke="#78716C"
                  strokeWidth="2.8"
                  strokeLinecap="round"
                />
              </svg>
            </div>

            {/* ORNAMEN KANAN TENGAH: Kertas Catatan Spiral + 2 Klip Kertas SVG */}
            <div
              style={{
                position: 'absolute',
                top: '266px',
                right: '-24px',
                width: '132px',
                height: '140px',
                backgroundColor: '#F5EFE2',
                border: '1px solid #C8BFA8',
                borderRadius: '4px',
                transform: 'rotate(7deg)',
                boxShadow: '2px 4px 10px rgba(15, 23, 42, 0.16)',
                padding: '18px 10px 10px 22px',
                boxSizing: 'border-box',
                zIndex: 4,
              }}
            >
              {[18, 36, 54, 72, 90, 108, 124].map((cy, idx) => (
                <div
                  key={`hole-mr-${idx}`}
                  style={{
                    position: 'absolute',
                    left: '5px',
                    top: `${cy - 4}px`,
                    width: '8px',
                    height: '8px',
                    borderRadius: '50%',
                    backgroundColor: '#7A90A8',
                  }}
                />
              ))}
              {[24, 40, 56, 72, 88, 104].map((y, idx) => (
                <div
                  key={`line-mr-${idx}`}
                  style={{
                    height: '1px',
                    backgroundColor: '#D6CEBC',
                    marginBottom: '13px',
                  }}
                />
              ))}
              <svg
                width="30"
                height="46"
                viewBox="0 0 32 48"
                style={{ position: 'absolute', top: '-14px', left: '42px', transform: 'rotate(-4deg)' }}
                aria-hidden="true"
              >
                <path
                  d="M10 34 V12 C10 6 22 6 22 12 V38 C22 44 8 44 8 38 V16 C8 12 16 12 16 16 V33"
                  fill="none"
                  stroke="#78716C"
                  strokeWidth="2.8"
                  strokeLinecap="round"
                />
              </svg>
              <svg
                width="30"
                height="46"
                viewBox="0 0 32 48"
                style={{ position: 'absolute', top: '-10px', right: '8px', transform: 'rotate(18deg)' }}
                aria-hidden="true"
              >
                <path
                  d="M10 34 V12 C10 6 22 6 22 12 V38 C22 44 8 44 8 38 V16 C8 12 16 12 16 16 V33"
                  fill="none"
                  stroke="#78716C"
                  strokeWidth="2.8"
                  strokeLinecap="round"
                />
              </svg>
            </div>

            {/* Doodle Panah & Bintang di Sekitar Bingkai Foto */}
            <svg
              width="76"
              height="96"
              viewBox="0 0 76 96"
              style={{ position: 'absolute', top: '125px', right: '154px', zIndex: 3 }}
              aria-hidden="true"
            >
              <path
                d="M44 10 L47 18 L55 18 L49 23 L51 31 L44 26 L37 31 L39 23 L33 18 L41 18 Z"
                fill="none"
                stroke="#475569"
                strokeWidth="1.6"
              />
              <path
                d="M58 2 L60 7 L65 7 L61 10 L62 15 L58 12 L54 15 L55 10 L51 7 L56 7 Z"
                fill="#475569"
              />
            </svg>
            <svg
              width="74"
              height="42"
              viewBox="0 0 74 42"
              style={{ position: 'absolute', top: '216px', right: '76px', zIndex: 3 }}
              aria-hidden="true"
            >
              <path
                d="M66 6 C68 24 44 32 40 20 C36 10 52 10 48 24 C44 36 22 32 10 24 M10 24 L20 21 M10 24 L16 32"
                fill="none"
                stroke="#475569"
                strokeWidth="1.8"
                strokeLinecap="round"
              />
            </svg>

            {/* BINGKAI PAS FOTO MIRING BERTEMPEL SELOTIP DI KANAN ATAS */}
            <div
              style={{
                position: 'absolute',
                top: '-10px',
                right: '-8px',
                width: '166px',
                backgroundColor: '#F5F2EA',
                border: '1.5px solid #475569',
                padding: '10px 10px 24px 10px',
                boxSizing: 'border-box',
                transform: 'rotate(7deg)',
                boxShadow: '0 6px 16px rgba(15, 23, 42, 0.22)',
                zIndex: 5,
              }}
            >
              <div
                style={{
                  width: '144px',
                  height: '158px',
                  backgroundColor: '#0F172A',
                  overflow: 'hidden',
                  display: 'flex',
                  alignItems: 'center',
                  justifyContent: 'center',
                }}
              >
                {student.photoUrl ? (
                  <img
                    src={student.photoUrl}
                    alt={student.namaLengkap}
                    referrerPolicy="no-referrer"
                    style={{ width: '100%', height: '100%', objectFit: 'cover' }}
                  />
                ) : (
                  <div style={{ textAlign: 'center', color: '#94A3B8' }}>
                    <svg width="46" height="46" viewBox="0 0 48 48" fill="none">
                      <circle cx="24" cy="17" r="9" fill="#64748B" />
                      <path d="M9 43C9 34 15.5 29 24 29C32.5 29 39 34 39 43" fill="#64748B" />
                    </svg>
                    <div style={{ fontSize: '9px', fontWeight: 700, marginTop: '2px' }}>
                      PAS FOTO
                    </div>
                  </div>
                )}
              </div>

              {/* Selotip Bening Miring di Sudut Kanan Bawah Foto */}
              <div
                style={{
                  position: 'absolute',
                  bottom: '-6px',
                  right: '-14px',
                  width: '74px',
                  height: '20px',
                  backgroundColor: 'rgba(214, 207, 194, 0.72)',
                  border: '1px solid rgba(148, 163, 184, 0.45)',
                  transform: 'rotate(-28deg)',
                }}
              />
            </div>

            {/* HEADER TENGAH ATAS */}
            <div
              style={{
                marginLeft: '126px',
                marginRight: '154px',
                textAlign: 'center',
                marginBottom: '12px',
              }}
            >
              <div
                style={{
                  fontSize: '21.5px',
                  fontWeight: 900,
                  color: '#0F172A',
                  letterSpacing: '0.02em',
                  lineHeight: 1.15,
                  textTransform: 'uppercase',
                }}
              >
                {settings.schoolName}
              </div>
              <div
                style={{
                  fontSize: '12.5px',
                  fontWeight: 800,
                  color: '#0F172A',
                  marginTop: '2px',
                }}
              >
                Tahun Ajaran {displayAcademicYear}
              </div>
              <div
                style={{
                  fontSize: '11.5px',
                  fontWeight: 800,
                  color: '#0F172A',
                  marginTop: '4px',
                  lineHeight: 1.26,
                }}
              >
                SIAPA DIRIKU? - Laporan Profil &amp; Asesmen
                <br />
                Diagnostik Guru Wali ({guruName})
              </div>
            </div>

            {/* BLOK A: IDENTITAS PESERTA DIDIK */}
            <div style={{ width: '500px', marginBottom: '10px' }}>
              <div
                style={{
                  fontSize: '12.5px',
                  fontWeight: 900,
                  color: '#0F172A',
                  letterSpacing: '0.02em',
                  marginBottom: '3px',
                }}
              >
                A. IDENTITAS PESERTA DIDIK
              </div>
              <div style={{ paddingLeft: '12px' }}>
                {lokerRow('Nama Lengkap', student.namaLengkap)}
                {lokerRow(
                  'NIS/NISN',
                  `${student.nis || '-'}${student.jenisKelamin ? ` (${student.jenisKelamin})` : ''}`
                )}
                {lokerRow('Kelas', student.kelas)}
                {lokerRow('Konsentrasi', student.konsentrasiKeahlian)}
                {lokerRow('Tempat, Tgl Lahir', ttlText)}
                {lokerRow('No. HP/WA Siswa', student.noHpSiswa || '-')}
                {lokerRow('Tinggal Bersama', student.tinggalBersama)}
                {lokerRow('Alamat', student.alamat || '-')}
              </div>
            </div>

            {/* BLOK B: KELUARGA & LINGKUNGAN */}
            <div style={{ width: '520px', marginBottom: '10px' }}>
              <div
                style={{
                  fontSize: '12.5px',
                  fontWeight: 900,
                  color: '#0F172A',
                  letterSpacing: '0.02em',
                  marginBottom: '3px',
                }}
              >
                B. KELUARGA &amp; LINGKUNGAN
              </div>
              <div style={{ paddingLeft: '12px' }}>
                {lokerRow('Nama Ayah', student.namaAyah || '-')}
                {lokerRow('Nama Ibu', student.namaIbu || '-')}
                {lokerRow('Pekerjaan Ortu', student.pekerjaanOrtu || '-')}
                {lokerRow('No. HP/WA Wali', student.noHpWali || '-')}
                {lokerRow('Transportasi', student.transportasi)}
                {lokerRow('Fasilitas Belajar', fasilitasText)}
                {lokerRow('Belajar di Rumah', student.waktuBelajar || '-')}
                {lokerRow('Kondisi Kesehatan', student.kondisiKesehatan || '-')}
              </div>
            </div>

            {/* BLOK C: POTENSI, MINAT, BMW & HAMBATAN */}
            <div style={{ width: '100%', marginBottom: '10px' }}>
              <div
                style={{
                  fontSize: '12.5px',
                  fontWeight: 900,
                  color: '#0F172A',
                  letterSpacing: '0.02em',
                  marginBottom: '3px',
                }}
              >
                C. POTENSI, MINAT, BMW &amp; HAMBATAN
              </div>
              <div style={{ paddingLeft: '12px' }}>
                {lokerRow(
                  'Gaya Belajar Dominan',
                  <div>
                    {lokerSquareCheck(student.gayaBelajar === 'Visual', 'Visual')}
                    {lokerSquareCheck(student.gayaBelajar === 'Auditori', 'Auditori')}
                    {lokerSquareCheck(student.gayaBelajar === 'Kinestetik', 'Kinestetik')}
                  </div>,
                  '152px'
                )}
                {lokerRow('Minat & Mapel', minatMapelCombined, '152px')}
                {lokerRow('Bakat & Ekskul', bakatEkskulCombined, '152px')}
                {lokerRow('Prestasi', prestasiCombined, '152px')}
                {lokerRow('Rencana Pasca-SMK', student.rencanaBmw, '152px')}
                {lokerRow('Cita-Cita', citaCitaText, '152px')}
                {lokerRow('Hambatan Cita-Cita', hambatanSummaryText, '152px')}
                {lokerRow('Refleksi Diri Siswa', refleksiCombined, '152px')}
                {lokerRow('Catatan Sikap Guru', catatanSikapGuruCombined, '152px')}
                {lokerRow('Mapel Sulit', mapelSulitCombined, '152px')}
                {lokerRow('Target & Harapan', student.targetHarapan || '-', '152px')}
              </div>
            </div>

            {/* BLOK D: ANALISIS & TINDAK LANJUT */}
            <div style={{ width: '100%', marginBottom: '8px' }}>
              <div
                style={{
                  fontSize: '12.5px',
                  fontWeight: 900,
                  color: '#0F172A',
                  letterSpacing: '0.02em',
                  marginBottom: '2px',
                }}
              >
                D. ANALISIS &amp; TINDAK LANJUT
              </div>
              <div
                style={{
                  paddingLeft: '12px',
                  fontSize: '10.6px',
                  lineHeight: 1.36,
                  fontWeight: 600,
                  color: '#0F172A',
                }}
              >
                <div style={{ fontWeight: 700 }}>Kategori: {student.kategoriPendampingan}</div>
                <div>{tindakLanjutText}</div>
              </div>
            </div>

            {/* GARIS PEMBATAS & TANDA TANGAN */}
            <div
              style={{
                borderTop: '1.5px solid #64748B',
                paddingTop: '8px',
                marginTop: 'auto',
                display: 'flex',
                justifyContent: 'space-between',
                paddingLeft: '36px',
                paddingRight: '36px',
              }}
            >
              <div style={{ width: '215px', textAlign: 'center', fontSize: '10.8px', fontWeight: 700 }}>
                <div style={{ height: '14px' }} />
                <div>Peserta Didik Bimbingan,</div>
                <div style={{ height: '38px' }} />
                <div
                  style={{
                    borderTop: '1.5px solid #0F172A',
                    paddingTop: '2px',
                    fontWeight: 800,
                  }}
                >
                  {student.namaLengkap || '................................'}
                </div>
                <div style={{ fontSize: '10px', fontWeight: 700 }}>NIS. {student.nis || '-'}</div>
              </div>

              <div style={{ width: '225px', textAlign: 'center', fontSize: '10.8px', fontWeight: 700 }}>
                <div>
                  {settings.signatureCity || 'Kota/Kabupaten'}, {formattedSigDate}
                </div>
                <div>Guru Wali,</div>
                <div style={{ height: '38px' }} />
                <div
                  style={{
                    borderTop: '1.5px solid #0F172A',
                    paddingTop: '2px',
                    fontWeight: 800,
                  }}
                >
                  {guruName}
                </div>
                <div style={{ fontSize: '10px', fontWeight: 700 }}>NIP. {guruNip || '-'}</div>
              </div>
            </div>

            {/* FOOTER MINI LOGO SIAPA DIRIKU */}
            <div
              style={{
                marginTop: '8px',
                paddingTop: '5px',
                borderTop: '1px dashed #CBD5E1',
                display: 'flex',
                alignItems: 'center',
                justifyContent: 'space-between',
                paddingLeft: '48px',
              }}
            >
              <div style={{ display: 'flex', alignItems: 'center', gap: '8px' }}>
                <CanvasTransparentLogo
                  src="/logo-siapa-diriku.png"
                  alt="Logo SIAPA DIRIKU?"
                  style={{
                    height: '22px',
                    width: 'auto',
                    objectFit: 'contain',
                    display: 'block',
                  }}
                />
                <span style={{ fontSize: '8.3px', fontWeight: 700, color: '#334155' }}>
                  Dicetak melalui Aplikasi <strong style={{ color: '#17468A' }}>SIAPA DIRIKU?</strong> — Kenali Diri, Raih Masa Depan
                </span>
              </div>
              <div style={{ fontSize: '8px', fontWeight: 700, color: '#475569' }}>
                Validasi Bukti Pengisian · {formattedSigDate}
              </div>
            </div>
          </div>
        </div>
      );
    }

    // =========================================================================
    // FORMAT 5: KOLASE TERRACOTA (Latar #A66249, Sketsa Dedaunan, Kertas Krem & Washi Tape)
    // =========================================================================
    if (layout === 'kolase_terracota') {
      const kolaseRow = (label: string, value: React.ReactNode, labelWidth = '144px') => (
        <div
          style={{
            display: 'flex',
            alignItems: 'flex-start',
            fontSize: '10.4px',
            lineHeight: 1.3,
            marginBottom: '1.8px',
            color: '#1C1917',
            fontWeight: 600,
          }}
        >
          <div style={{ width: labelWidth, flexShrink: 0, fontWeight: 800, color: '#1C1917' }}>
            {label}:
          </div>
          <div style={{ flex: 1, wordBreak: 'break-word', fontWeight: 600 }}>{value || '-'}</div>
        </div>
      );

      const kolaseBracketCheck = (checked: boolean, text: string) => (
        <span style={{ marginRight: '14px', fontWeight: 700 }}>
          [{checked ? 'x' : ' '}] {text}
        </span>
      );

      return (
        <div
          ref={ref}
          style={{
            width: '794px',
            height: '1123px',
            backgroundColor: '#A66249',
            backgroundImage:
              'radial-gradient(circle at 20% 15%, rgba(194, 118, 88, 0.45) 0%, transparent 55%), radial-gradient(circle at 80% 85%, rgba(124, 65, 43, 0.45) 0%, transparent 60%)',
            color: '#1C1917',
            fontFamily: "'Plus Jakarta Sans', system-ui, -apple-system, sans-serif",
            padding: '24px 40px 14px 40px',
            boxSizing: 'border-box',
            position: 'relative',
            overflow: 'hidden',
            display: 'flex',
            flexDirection: 'column',
            WebkitPrintColorAdjust: 'exact',
            printColorAdjust: 'exact',
          }}
        >
          {/* Sketsa Botani Garis Dedaunan Halus di Sudut-sudut Halaman (SVG) */}
          <svg
            width="180"
            height="220"
            viewBox="0 0 180 220"
            style={{ position: 'absolute', top: '6px', left: '0px', pointerEvents: 'none' }}
            aria-hidden="true"
          >
            <path
              d="M12 195 Q45 110 118 28 M46 135 C28 115 32 82 54 96 C46 116 46 135 46 135 Z M72 95 C98 85 116 102 92 114 C78 110 72 95 72 95 Z M86 68 C68 48 76 22 96 36 C92 54 86 68 86 68 Z"
              fill="none"
              stroke="#3B1F14"
              strokeWidth="1.3"
            />
          </svg>
          <svg
            width="130"
            height="190"
            viewBox="0 0 130 190"
            style={{ position: 'absolute', top: '405px', left: '-6px', pointerEvents: 'none' }}
            aria-hidden="true"
          >
            <path
              d="M6 175 Q36 110 68 38 M28 130 C8 112 14 84 36 96 C32 114 28 130 28 130 Z M48 92 C72 82 84 102 60 112 C50 106 48 92 48 92 Z"
              fill="none"
              stroke="#F5EFE6"
              strokeOpacity="0.65"
              strokeWidth="1.3"
            />
          </svg>
          <svg
            width="120"
            height="190"
            viewBox="0 0 120 190"
            style={{ position: 'absolute', top: '285px', right: '-4px', pointerEvents: 'none' }}
            aria-hidden="true"
          >
            <path
              d="M110 175 Q82 110 54 28 M88 126 C108 106 102 78 80 92 C84 110 88 126 88 126 Z M68 84 C44 74 36 96 58 106 C66 98 68 84 68 84 Z"
              fill="none"
              stroke="#F5EFE6"
              strokeOpacity="0.7"
              strokeWidth="1.3"
            />
          </svg>
          <svg
            width="140"
            height="160"
            viewBox="0 0 140 160"
            style={{ position: 'absolute', bottom: '0px', left: '0px', pointerEvents: 'none' }}
            aria-hidden="true"
          >
            <path
              d="M0 45 Q68 55 96 160 L0 160 Z"
              fill="#C8A98E"
              fillOpacity="0.45"
            />
            <path
              d="M52 156 Q44 92 22 36 M40 112 C20 96 22 72 42 84 M46 86 C68 72 74 94 52 104"
              fill="none"
              stroke="#2D160E"
              strokeWidth="1.3"
            />
          </svg>
          <svg
            width="120"
            height="160"
            viewBox="0 0 120 160"
            style={{ position: 'absolute', bottom: '0px', right: '0px', pointerEvents: 'none' }}
            aria-hidden="true"
          >
            <path
              d="M84 156 Q72 95 96 36 M78 112 C56 96 62 72 82 86 M84 82 C106 68 110 92 88 102"
              fill="none"
              stroke="#2D160E"
              strokeWidth="1.3"
            />
          </svg>

          {/* BINGKAI FOTO POLAROID DENGAN WASHI TAPE DI KANAN ATAS */}
          <div
            style={{
              position: 'absolute',
              top: '28px',
              right: '36px',
              width: '164px',
              backgroundColor: '#F8F4EC',
              border: '1px solid #5C3A21',
              padding: '10px 10px 26px 10px',
              boxSizing: 'border-box',
              transform: 'rotate(5.5deg)',
              boxShadow: '0 8px 18px rgba(45, 21, 11, 0.28)',
              zIndex: 6,
            }}
          >
            {/* Washi Tape Atas */}
            <div
              style={{
                position: 'absolute',
                top: '-10px',
                left: '48px',
                width: '66px',
                height: '18px',
                backgroundColor: 'rgba(214, 195, 165, 0.78)',
                border: '1px solid rgba(120, 90, 60, 0.25)',
                transform: 'rotate(-2deg)',
              }}
            />
            <div
              style={{
                width: '142px',
                height: '150px',
                backgroundColor: '#9E5439',
                overflow: 'hidden',
                display: 'flex',
                alignItems: 'center',
                justifyContent: 'center',
              }}
            >
              {student.photoUrl ? (
                <img
                  src={student.photoUrl}
                  alt={student.namaLengkap}
                  referrerPolicy="no-referrer"
                  style={{ width: '100%', height: '100%', objectFit: 'cover' }}
                />
              ) : (
                <div style={{ textAlign: 'center', color: '#F5EFE6' }}>
                  <svg width="44" height="44" viewBox="0 0 48 48" fill="none">
                    <circle cx="24" cy="17" r="9" fill="#E6CCB2" />
                    <path d="M9 43C9 34 15.5 29 24 29C32.5 29 39 34 39 43" fill="#E6CCB2" />
                  </svg>
                  <div style={{ fontSize: '9px', fontWeight: 700, marginTop: '2px' }}>
                    PAS FOTO
                  </div>
                </div>
              )}
            </div>
          </div>

          {/* HEADER ATAS (TEKS PUTIH KREM HANGAT) */}
          <div
            style={{
              textAlign: 'center',
              paddingRight: '140px',
              paddingLeft: '40px',
              marginBottom: '14px',
            }}
          >
            <div
              style={{
                fontSize: '23px',
                fontWeight: 800,
                color: '#FFFDF9',
                letterSpacing: '0.03em',
                lineHeight: 1.15,
                textTransform: 'uppercase',
              }}
            >
              {settings.schoolName}
            </div>
            <div
              style={{
                fontSize: '13px',
                fontWeight: 700,
                color: '#F5EFE6',
                marginTop: '2px',
              }}
            >
              Tahun Ajaran {displayAcademicYear}
            </div>
            <div
              style={{
                fontSize: '12.5px',
                fontWeight: 700,
                color: '#FFFDF9',
                marginTop: '5px',
                lineHeight: 1.26,
              }}
            >
              SIAPA DIRIKU? - Laporan Profil &amp; Asesmen
              <br />
              Diagnostik Guru Wali ({guruName})
            </div>
          </div>

          {/* BLOK A: IDENTITAS PESERTA DIDIK (KERTAS KREM + WASHI TAPE KIRI ATAS) */}
          <div style={{ position: 'relative', width: '536px', marginBottom: '13px', zIndex: 3 }}>
            {/* Kertas Sage Bayangan Belakang */}
            <div
              style={{
                position: 'absolute',
                left: '-22px',
                bottom: '-10px',
                width: '120px',
                height: '88px',
                backgroundColor: '#B5B8A3',
                zIndex: -1,
              }}
            />
            {/* Washi Tape Kiri Atas */}
            <div
              style={{
                position: 'absolute',
                top: '-8px',
                left: '-18px',
                width: '72px',
                height: '20px',
                backgroundColor: 'rgba(222, 206, 182, 0.76)',
                transform: 'rotate(-34deg)',
                zIndex: 4,
              }}
            />
            <div
              style={{
                backgroundColor: '#F5EFE6',
                padding: '10px 16px 9px 16px',
                boxShadow: '0 6px 14px rgba(45, 21, 11, 0.22)',
                transform: 'rotate(-0.35deg)',
              }}
            >
              <div
                style={{
                  fontSize: '13px',
                  fontWeight: 900,
                  color: '#1C1917',
                  letterSpacing: '0.02em',
                  marginBottom: '3px',
                }}
              >
                A. IDENTITAS PESERTA DIDIK
              </div>
              {kolaseRow('Nama Lengkap', student.namaLengkap)}
              {kolaseRow(
                'NIS/NISN',
                `${student.nis || '-'}${student.jenisKelamin ? ` (${student.jenisKelamin})` : ''}`
              )}
              {kolaseRow('Kelas', student.kelas)}
              {kolaseRow('Konsentrasi', student.konsentrasiKeahlian)}
              {kolaseRow('Tempat, Tgl Lahir', ttlText)}
              {kolaseRow('No. HP/WA Siswa', student.noHpSiswa || '-')}
              {kolaseRow('Tinggal Bersama', student.tinggalBersama)}
              {kolaseRow('Alamat', student.alamat || '-')}
            </div>
          </div>

          {/* BLOK B: KELUARGA & LINGKUNGAN (KERTAS KREM GESER KANAN + WASHI TAPE KANAN ATAS) */}
          <div
            style={{
              position: 'relative',
              width: '560px',
              marginLeft: '64px',
              marginBottom: '13px',
              zIndex: 3,
            }}
          >
            {/* Washi Tape Kanan Atas */}
            <div
              style={{
                position: 'absolute',
                top: '-6px',
                right: '-18px',
                width: '74px',
                height: '20px',
                backgroundColor: 'rgba(222, 206, 182, 0.76)',
                transform: 'rotate(32deg)',
                zIndex: 4,
              }}
            />
            <div
              style={{
                backgroundColor: '#F5EFE6',
                padding: '10px 16px 9px 16px',
                boxShadow: '0 6px 14px rgba(45, 21, 11, 0.22)',
                transform: 'rotate(0.35deg)',
              }}
            >
              <div
                style={{
                  fontSize: '13px',
                  fontWeight: 900,
                  color: '#1C1917',
                  letterSpacing: '0.02em',
                  marginBottom: '3px',
                }}
              >
                B. KELUARGA &amp; LINGKUNGAN
              </div>
              {kolaseRow('Nama Ayah', student.namaAyah || '-')}
              {kolaseRow('Nama Ibu', student.namaIbu || '-')}
              {kolaseRow('Pekerjaan Ortu', student.pekerjaanOrtu || '-')}
              {kolaseRow('No. HP/WA Wali', student.noHpWali || '-')}
              {kolaseRow('Transportasi', student.transportasi)}
              {kolaseRow('Fasilitas Belajar', fasilitasText)}
              {kolaseRow('Belajar di Rumah', student.waktuBelajar || '-')}
              {kolaseRow('Kondisi Kesehatan', student.kondisiKesehatan || '-')}
            </div>
          </div>

          {/* BLOK C: POTENSI, MINAT, BMW & HAMBATAN */}
          <div style={{ position: 'relative', width: '100%', marginBottom: '13px', zIndex: 3 }}>
            {/* Kertas Sage Bayangan Kiri & Kanan */}
            <div
              style={{
                position: 'absolute',
                left: '-18px',
                bottom: '12px',
                width: '44px',
                height: '150px',
                backgroundColor: '#B5B8A3',
                zIndex: -1,
              }}
            />
            <div
              style={{
                position: 'absolute',
                right: '-14px',
                top: '-14px',
                width: '44px',
                height: '185px',
                backgroundColor: '#B5B8A3',
                zIndex: -1,
              }}
            />
            <div
              style={{
                backgroundColor: '#F5EFE6',
                padding: '10px 16px 9px 16px',
                boxShadow: '0 6px 14px rgba(45, 21, 11, 0.22)',
                transform: 'rotate(-0.25deg)',
              }}
            >
              <div
                style={{
                  fontSize: '13px',
                  fontWeight: 900,
                  color: '#1C1917',
                  letterSpacing: '0.02em',
                  marginBottom: '3px',
                }}
              >
                C. POTENSI, MINAT, BMW &amp; HAMBATAN
              </div>
              {kolaseRow(
                'Gaya Belajar Dominan',
                <div>
                  {kolaseBracketCheck(student.gayaBelajar === 'Visual', 'Visual')}
                  {kolaseBracketCheck(student.gayaBelajar === 'Auditori', 'Auditori')}
                  {kolaseBracketCheck(student.gayaBelajar === 'Kinestetik', 'Kinestetik')}
                </div>,
                '160px'
              )}
              {kolaseRow('Minat & Mapel', minatMapelCombined, '160px')}
              {kolaseRow('Bakat & Ekskul', bakatEkskulCombined, '160px')}
              {kolaseRow('Prestasi', prestasiCombined, '160px')}
              {kolaseRow('Rencana Pasca-SMK', student.rencanaBmw, '160px')}
              {kolaseRow('Cita-Cita', citaCitaText, '160px')}
              {kolaseRow('Hambatan Cita-Cita', hambatanSummaryText, '160px')}
              {kolaseRow('Refleksi Diri Siswa', refleksiCombined, '160px')}
              {kolaseRow('Catatan Sikap Guru', catatanSikapGuruCombined, '160px')}
              {kolaseRow('Mapel Sulit', mapelSulitCombined, '160px')}
              {kolaseRow('Target & Harapan', student.targetHarapan || '-', '160px')}
            </div>
          </div>

          {/* BLOK D: ANALISIS & TINDAK LANJUT */}
          <div style={{ position: 'relative', width: '100%', marginBottom: '10px', zIndex: 3 }}>
            {/* Washi Tape Kiri Bawah & Kanan Atas Blok D */}
            <div
              style={{
                position: 'absolute',
                bottom: '-8px',
                left: '-14px',
                width: '72px',
                height: '18px',
                backgroundColor: 'rgba(222, 206, 182, 0.76)',
                transform: 'rotate(28deg)',
                zIndex: 4,
              }}
            />
            <div
              style={{
                position: 'absolute',
                top: '-8px',
                right: '-12px',
                width: '72px',
                height: '18px',
                backgroundColor: 'rgba(222, 206, 182, 0.76)',
                transform: 'rotate(28deg)',
                zIndex: 4,
              }}
            />
            <div
              style={{
                backgroundColor: '#F5EFE6',
                padding: '9px 16px 9px 16px',
                boxShadow: '0 6px 14px rgba(45, 21, 11, 0.22)',
                transform: 'rotate(0.25deg)',
              }}
            >
              <div
                style={{
                  fontSize: '13px',
                  fontWeight: 900,
                  color: '#1C1917',
                  letterSpacing: '0.02em',
                  marginBottom: '2px',
                }}
              >
                D. ANALISIS &amp; TINDAK LANJUT
              </div>
              <div style={{ fontSize: '10.5px', lineHeight: 1.35, fontWeight: 700, color: '#1C1917' }}>
                Kategori: {student.kategoriPendampingan} -{' '}
                <span style={{ fontWeight: 600 }}>{tindakLanjutText}</span>
              </div>
            </div>
          </div>

          {/* AREA TANDA TANGAN DENGAN KOTAK KREM */}
          <div
            style={{
              display: 'flex',
              justifyContent: 'space-between',
              alignItems: 'flex-end',
              paddingLeft: '44px',
              paddingRight: '44px',
              marginTop: '2px',
              zIndex: 3,
            }}
          >
            <div
              style={{
                width: '220px',
                textAlign: 'center',
                fontSize: '11px',
                fontWeight: 700,
                color: '#FFFDF9',
              }}
            >
              <div>Peserta Didik Bimbingan,</div>
              <div
                style={{
                  height: '36px',
                  backgroundColor: '#F5EFE6',
                  margin: '5px 0',
                  boxShadow: '0 4px 10px rgba(45, 21, 11, 0.22)',
                }}
              />
              <div style={{ fontWeight: 800 }}>
                {student.namaLengkap || '................................'}
              </div>
              <div style={{ fontSize: '10.2px', fontWeight: 700 }}>NIS. {student.nis || '-'}</div>
            </div>

            <div
              style={{
                width: '230px',
                textAlign: 'center',
                fontSize: '11px',
                fontWeight: 700,
                color: '#FFFDF9',
              }}
            >
              <div>
                {settings.signatureCity || 'Kota/Kabupaten'}, {formattedSigDate}
              </div>
              <div>Guru Wali,</div>
              <div
                style={{
                  height: '36px',
                  backgroundColor: '#F5EFE6',
                  margin: '5px 0',
                  boxShadow: '0 4px 10px rgba(45, 21, 11, 0.22)',
                }}
              />
              <div style={{ fontWeight: 800 }}>{guruName}</div>
              <div style={{ fontSize: '10.2px', fontWeight: 700 }}>NIP. {guruNip || '-'}</div>
            </div>
          </div>

          {/* FOOTER MINI LOGO SIAPA DIRIKU */}
          <div
            style={{
              marginTop: 'auto',
              paddingTop: '4px',
              borderTop: '1px solid rgba(245, 239, 230, 0.35)',
              display: 'flex',
              alignItems: 'center',
              justifyContent: 'space-between',
              zIndex: 3,
            }}
          >
            <div style={{ display: 'flex', alignItems: 'center', gap: '8px' }}>
              <CanvasTransparentLogo
                src="/logo-siapa-diriku.png"
                alt="Logo SIAPA DIRIKU?"
                style={{
                  height: '22px',
                  width: 'auto',
                  objectFit: 'contain',
                  display: 'block',
                }}
              />
              <span style={{ fontSize: '8.3px', fontWeight: 700, color: '#FFFDF9' }}>
                Dicetak melalui Aplikasi <strong style={{ color: '#FDE68A' }}>SIAPA DIRIKU?</strong> — Kenali Diri, Raih Masa Depan
              </span>
            </div>
            <div style={{ fontSize: '8px', fontWeight: 700, color: '#F5EFE6' }}>
              Validasi Bukti Pengisian · {formattedSigDate}
            </div>
          </div>
        </div>
      );
    }

    // =========================================================================
    // FORMAT 2: COLORFUL BIRU (Infografis Modern Biru-Emas sesuai PDF Lampiran 1)
    // =========================================================================
    const kvRow = (label: string, value: string, boldVal = false) => (
      <div
        style={{
          display: 'flex',
          fontSize: '10px',
          lineHeight: 1.38,
          marginBottom: '3.5px',
          color: '#1E293B',
        }}
      >
        <div style={{ width: '98px', flexShrink: 0, color: '#334155' }}>{label}</div>
        <div style={{ width: '10px', flexShrink: 0, color: '#64748B' }}>:</div>
        <div
          style={{
            flex: 1,
            fontWeight: boldVal ? 700 : 500,
            color: boldVal ? '#0F172A' : '#1E293B',
            borderBottom: '1px solid #E2E8F0',
            paddingBottom: '1.5px',
            wordBreak: 'break-word',
          }}
        >
          {value || '-'}
        </div>
      </div>
    );

    const pillHeaderStyle: React.CSSProperties = {
      display: 'inline-block',
      backgroundColor: '#1D56A5',
      color: '#FFFFFF',
      fontSize: '9.5px',
      fontWeight: 700,
      letterSpacing: '0.04em',
      padding: '4px 14px',
      borderRadius: '999px',
      marginBottom: '10px',
    };

    const cardBoxStyle: React.CSSProperties = {
      backgroundColor: '#FFFFFF',
      borderRadius: '14px',
      border: '1px solid #CBD5E1',
      padding: '12px 14px',
      boxSizing: 'border-box',
    };

    const karakterRows: { label: string; value: 'Baik' | 'Cukup' | 'Bimbingan' }[] = [
      { label: 'Disiplin & Kehadiran', value: karakter.disiplin },
      { label: 'Tanggung Jawab Tugas', value: karakter.tanggungJawab },
      { label: 'Kerja Sama & Komunikasi', value: karakter.kerjaSama },
      { label: 'Sikap Santun & Kepedulian', value: karakter.sikapSantun },
    ];

    return (
      <div
        ref={ref}
        style={{
          width: '794px',
          height: '1123px',
          backgroundColor: '#EDF4FB',
          color: '#0F172A',
          fontFamily: "'Plus Jakarta Sans', system-ui, -apple-system, sans-serif",
          boxSizing: 'border-box',
          position: 'relative',
          overflow: 'hidden',
          display: 'flex',
          flexDirection: 'column',
        }}
      >
        {/* HEADER BIRU-EMAS */}
        <div
          style={{
            background: 'linear-gradient(135deg, #17468A 0%, #1E56A5 62%, #194480 100%)',
            padding: '14px 24px 12px 24px',
            color: '#FFFFFF',
            borderBottom: '4px solid #F59E0B',
            display: 'flex',
            justifyContent: 'space-between',
            alignItems: 'center',
            gap: '14px',
          }}
        >
          {/* Kolom Kiri & Tengah: Kop Sekolah di Kiri Atas + Teks Profil Siswa Rata Kanan di Bawah */}
          <div
            style={{
              flex: 1,
              minWidth: 0,
              display: 'flex',
              flexDirection: 'column',
              justifyContent: 'space-between',
            }}
          >
            {/* Bagian Atas Kiri: Logo Sekolah + 5 Baris Kop Terpisah dari Pengaturan Admin */}
            <div style={{ display: 'flex', alignItems: 'center', gap: '12px' }}>
              <div
                style={{
                  width: '56px',
                  height: '56px',
                  display: 'flex',
                  alignItems: 'center',
                  justifyContent: 'center',
                  flexShrink: 0,
                }}
              >
                <SchoolLogoMark logoUrl={settings.logoUrl} size={54} />
              </div>
              <div
                style={{
                  minWidth: 0,
                  flex: 1,
                  display: 'flex',
                  flexDirection: 'column',
                  gap: '1.5px',
                }}
              >
                {/* Baris 1: {headerLine1} • {headerLine2} */}
                {([settings.headerLine1?.trim(), settings.headerLine2?.trim()].filter(Boolean)
                  .length > 0) && (
                  <p
                    style={{
                      margin: 0,
                      fontSize: '9.2px',
                      fontWeight: 700,
                      textTransform: 'uppercase',
                      letterSpacing: '0.03em',
                      color: 'rgba(255, 255, 255, 0.85)',
                      lineHeight: 1.2,
                    }}
                  >
                    {[settings.headerLine1?.trim(), settings.headerLine2?.trim()]
                      .filter(Boolean)
                      .join(' • ')}
                  </p>
                )}

                {/* Baris 2: {schoolName} */}
                <p
                  style={{
                    margin: 0,
                    fontSize: '15.5px',
                    fontWeight: 800,
                    color: '#FFFFFF',
                    letterSpacing: '0.02em',
                    lineHeight: 1.16,
                  }}
                >
                  {settings.schoolName}
                </p>

                {/* Baris 3: {schoolAddress} */}
                {settings.schoolAddress?.trim() && (
                  <p
                    style={{
                      margin: 0,
                      fontSize: '8.9px',
                      color: '#DBEAFE',
                      fontWeight: 500,
                      lineHeight: 1.22,
                    }}
                  >
                    {settings.schoolAddress.trim()}
                  </p>
                )}

                {/* Baris 4: {schoolContactLine} (tampilkan jika diisi) */}
                {settings.schoolContactLine?.trim() && (
                  <p
                    style={{
                      margin: 0,
                      fontSize: '8.8px',
                      color: '#DBEAFE',
                      fontWeight: 500,
                      lineHeight: 1.22,
                    }}
                  >
                    {settings.schoolContactLine.trim()}
                  </p>
                )}

                {/* Baris 5: Tahun Ajaran {activeAcademicYearLabel} */}
                <p
                  style={{
                    margin: 0,
                    fontSize: '9px',
                    color: '#FDE68A',
                    fontWeight: 700,
                    lineHeight: 1.22,
                  }}
                >
                  Tahun Ajaran {displayAcademicYear}
                </p>
              </div>
            </div>

            {/* Bagian Bawah Banner: Judul "Profil Siswa" Rata Kanan Menghadap Logo Aplikasi */}
            <div style={{ textAlign: 'right', marginTop: '4px', paddingRight: '2px' }}>
              <div style={{ fontSize: '22px', fontWeight: 800, lineHeight: 1.06 }}>
                <span style={{ color: '#FFFFFF' }}>Profil </span>
                <span style={{ color: '#FBBF24' }}>Siswa</span>
              </div>
              <div style={{ fontSize: '9.8px', color: '#E0ECFF', marginTop: '1.5px' }}>
                SIAPA DIRIKU? — Laporan Profil &amp; Asesmen Diagnostik • Guru Wali ({guruName})
              </div>
            </div>
          </div>

          {/* Sisi Kanan Banner: Logo Resmi Aplikasi SIAPA DIRIKU? (Transparan Otomatis) */}
          <div
            style={{
              flexShrink: 0,
              display: 'flex',
              alignItems: 'center',
              justifyContent: 'center',
            }}
          >
            <CanvasTransparentLogo
              src="/logo-siapa-diriku.png"
              alt="Logo Resmi SIAPA DIRIKU?"
              style={{
                height: '92px',
                width: 'auto',
                objectFit: 'contain',
                display: 'block',
                filter: 'drop-shadow(0 3px 8px rgba(15, 23, 42, 0.25))',
              }}
            />
          </div>
        </div>

        {/* BODY KONTEN 2x3 KARTU */}
        <div style={{ padding: '14px 20px 10px 20px', flex: 1, display: 'flex', flexDirection: 'column', gap: '11px' }}>
          {/* BARIS 1: A. IDENTITAS & B. KELUARGA */}
          <div style={{ display: 'grid', gridTemplateColumns: '1.16fr 1fr', gap: '12px' }}>
            {/* Card 1: Identitas + Pas Foto */}
            <div style={cardBoxStyle}>
              <div style={pillHeaderStyle}>A. IDENTITAS PESERTA DIDIK</div>
              <div style={{ display: 'flex', gap: '12px', alignItems: 'flex-start' }}>
                <div
                  style={{
                    width: '84px',
                    height: '112px',
                    borderRadius: '10px',
                    border: '2px solid #93C5FD',
                    overflow: 'hidden',
                    backgroundColor: '#F1F5F9',
                    flexShrink: 0,
                    display: 'flex',
                    alignItems: 'center',
                    justifyContent: 'center',
                  }}
                >
                  {student.photoUrl ? (
                    <img
                      src={student.photoUrl}
                      alt={`Pas Foto ${student.namaLengkap}`}
                      referrerPolicy="no-referrer"
                      style={{ width: '100%', height: '100%', objectFit: 'cover', display: 'block' }}
                    />
                  ) : (
                    <div style={{ textAlign: 'center', fontSize: '9px', color: '#64748B', padding: '4px' }}>
                      Pas Foto
                      <br />
                      3 x 4
                    </div>
                  )}
                </div>
                <div style={{ flex: 1, minWidth: 0 }}>
                  {kvRow('Nama Lengkap', student.namaLengkap, true)}
                  {kvRow('NIS / NISN', student.nis)}
                  {kvRow('Kelas', student.kelas, true)}
                  {kvRow('Konsentrasi', student.konsentrasiKeahlian)}
                  {kvRow('Tempat, Tgl Lahir', ttlText)}
                  {kvRow('No. HP / WA Siswa', student.noHpSiswa)}
                  {kvRow('Tinggal Bersama', student.tinggalBersama)}
                  {kvRow('Alamat', student.alamat)}
                </div>
              </div>
            </div>

            {/* Card 2: Keluarga & Lingkungan Belajar */}
            <div style={cardBoxStyle}>
              <div style={pillHeaderStyle}>B. KELUARGA &amp; LINGKUNGAN</div>
              <div>
                {kvRow('Nama Ayah', student.namaAyah, true)}
                {kvRow('Nama Ibu', student.namaIbu, true)}
                {kvRow('Pekerjaan Ortu', student.pekerjaanOrtu)}
                {kvRow('No. HP / WA Wali', student.noHpWali)}
                {kvRow('Transportasi', student.transportasi)}
                {kvRow('Fasilitas Belajar', fasilitasText)}
                {kvRow('Belajar di Rumah', student.waktuBelajar)}
              </div>
            </div>
          </div>

          {/* BARIS 2: C. POTENSI/MINAT/BMW/HAMBATAN & GAYA BELAJAR + KARAKTER SOSIAL-EMOSIONAL */}
          <div style={{ display: 'grid', gridTemplateColumns: '1.08fr 1fr', gap: '11px' }}>
            {/* Card 3: Potensi, Minat, Rencana BMW & Hambatan */}
            <div style={{ ...cardBoxStyle, padding: '10px 12px' }}>
              <div style={{ ...pillHeaderStyle, marginBottom: '7px' }}>
                C. POTENSI, MINAT, BMW &amp; HAMBATAN
              </div>
              <div style={{ display: 'flex', flexDirection: 'column', gap: '5px' }}>
                {[
                  {
                    iconBg: '#FEE2E2',
                    iconColor: '#DC2626',
                    symbol: '♥',
                    title: 'Kondisi Kesehatan',
                    sub: '(riwayat, alergi)',
                    val: student.kondisiKesehatan || 'Normal dan sehat',
                    tone: 'neutral' as const,
                  },
                  {
                    iconBg: '#FCE7F3',
                    iconColor: '#DB2777',
                    symbol: '★',
                    title: 'Minat & Mapel',
                    sub: '(bidang disukai)',
                    val: student.mapelDiminati
                      ? `${student.mapelDiminati}${student.alasanMapelDiminati ? ` (${student.alasanMapelDiminati})` : ''}`
                      : '-',
                    tone: 'neutral' as const,
                  },
                  {
                    iconBg: '#FFEDD5',
                    iconColor: '#EA580C',
                    symbol: '✦',
                    title: 'Bakat & Ekskul',
                    sub: '(hobi & ekskul)',
                    val: `${student.hobiKeterampilan || '-'} • ${student.ekstrakurikuler || 'Belum ada'}`,
                    tone: 'neutral' as const,
                  },
                  {
                    iconBg: '#DBEAFE',
                    iconColor: '#2563EB',
                    symbol: '▲',
                    title: 'Prestasi',
                    sub: '(akademik/non)',
                    val: student.prestasi || 'Belum ada',
                    tone: 'neutral' as const,
                  },
                  {
                    iconBg: '#FEF3C7',
                    iconColor: '#D97706',
                    symbol: '◆',
                    title: 'Rencana Pasca-SMK',
                    sub: '(tujuan BMW)',
                    val: student.rencanaBmw,
                    tone: 'blue' as const,
                  },
                  {
                    iconBg: '#E0E7FF',
                    iconColor: '#4338CA',
                    symbol: '❖',
                    title: 'Cita-Cita yang Ingin Diraih',
                    sub: '(profesi impian)',
                    val: student.citaCita?.trim() || '-',
                    tone: 'neutral' as const,
                  },
                  {
                    iconBg: activeHambatan.length > 0 ? '#FEF3C7' : '#DCFCE7',
                    iconColor: activeHambatan.length > 0 ? '#B45309' : '#15803D',
                    symbol: '!',
                    title: 'Hambatan Cita-Cita',
                    sub: '(kendala utama)',
                    val: hambatanSummaryText,
                    tone: activeHambatan.length > 0 ? ('amber' as const) : ('green' as const),
                  },
                ].map((item) => (
                  <div
                    key={item.title}
                    style={{ display: 'flex', alignItems: 'center', gap: '7px' }}
                  >
                    <div
                      style={{
                        width: '21px',
                        height: '21px',
                        borderRadius: '999px',
                        backgroundColor: item.iconBg,
                        color: item.iconColor,
                        display: 'flex',
                        alignItems: 'center',
                        justifyContent: 'center',
                        fontSize: '10px',
                        fontWeight: 700,
                        flexShrink: 0,
                      }}
                    >
                      {item.symbol}
                    </div>
                    <div style={{ width: '98px', flexShrink: 0 }}>
                      <div style={{ fontSize: '9px', fontWeight: 700, color: '#1E293B', lineHeight: 1.15 }}>
                        {item.title}
                      </div>
                      <div style={{ fontSize: '7.5px', color: '#64748B', lineHeight: 1.15 }}>
                        {item.sub}
                      </div>
                    </div>
                    <div
                      style={{
                        flex: 1,
                        fontSize: '9px',
                        lineHeight: 1.28,
                        padding: '4px 7px',
                        borderRadius: '6px',
                        backgroundColor:
                          item.tone === 'blue'
                            ? '#DBEAFE'
                            : item.tone === 'amber'
                              ? '#FEF3C7'
                              : item.tone === 'green'
                                ? '#ECFDF5'
                                : '#F1F5F9',
                        border:
                          item.tone === 'blue'
                            ? '1px solid #93C5FD'
                            : item.tone === 'amber'
                              ? '1px solid #FDE68A'
                              : item.tone === 'green'
                                ? '1px solid #BBF7D0'
                                : '1px solid #E2E8F0',
                        color:
                          item.tone === 'blue'
                            ? '#1E3A8A'
                            : item.tone === 'amber'
                              ? '#92400E'
                              : item.tone === 'green'
                                ? '#14532D'
                                : '#0F172A',
                        fontWeight: item.tone === 'neutral' ? 600 : 700,
                      }}
                    >
                      {item.val}
                    </div>
                  </div>
                ))}
              </div>
            </div>

            {/* Card 4: Gaya Belajar & Profil Karakter Sosial-Emosional */}
            <div style={{ ...cardBoxStyle, padding: '10px 12px' }}>
              <div style={{ ...pillHeaderStyle, marginBottom: '7px' }}>
                GAYA BELAJAR &amp; KARAKTER SOSIAL-EMOSIONAL
              </div>
              <div
                style={{
                  backgroundColor: '#EFF6FF',
                  border: '1px solid #BFDBFE',
                  borderRadius: '8px',
                  padding: '6px 9px',
                  marginBottom: '7px',
                }}
              >
                <div style={{ fontSize: '9px', fontWeight: 700, color: '#1E3A8A', marginBottom: '4px' }}>
                  Gaya Belajar Dominan:
                </div>
                <div
                  style={{
                    display: 'flex',
                    justifyContent: 'space-between',
                    fontSize: '9.5px',
                    fontWeight: 600,
                    color: '#0F172A',
                  }}
                >
                  <span>
                    <CheckMark checked={student.gayaBelajar === 'Visual'} />
                    Visual
                  </span>
                  <span>
                    <CheckMark checked={student.gayaBelajar === 'Auditori'} />
                    Auditori
                  </span>
                  <span>
                    <CheckMark checked={student.gayaBelajar === 'Kinestetik'} />
                    Kinestetik
                  </span>
                </div>
              </div>

              {/* Refleksi Karakter & Sosial-Emosional Siswa */}
              <table
                style={{
                  width: '100%',
                  borderCollapse: 'collapse',
                  fontSize: '8.7px',
                }}
              >
                <thead>
                  <tr>
                    <th
                      rowSpan={2}
                      style={{
                        border: '1px solid #CBD5E1',
                        backgroundColor: '#DBEAFE',
                        color: '#1E3A8A',
                        padding: '3.5px 5px',
                        textAlign: 'left',
                        fontWeight: 700,
                      }}
                    >
                      Karakter &amp; Sosial-Emosional
                    </th>
                    <th
                      colSpan={3}
                      style={{
                        border: '1px solid #CBD5E1',
                        backgroundColor: '#DBEAFE',
                        color: '#1E3A8A',
                        padding: '2.5px 4px',
                        textAlign: 'center',
                        fontWeight: 700,
                      }}
                    >
                      Refleksi Diri (✓)
                    </th>
                  </tr>
                  <tr>
                    {[
                      { label: 'Sangat', full: 'Sangat Sesuai / Sering' },
                      { label: 'Cukup', full: 'Cukup Sesuai / Kadang-kadang' },
                      { label: 'Bimbingan', full: 'Perlu Pendampingan / Jarang' },
                    ].map((col) => (
                      <th
                        key={col.label}
                        style={{
                          border: '1px solid #CBD5E1',
                          backgroundColor: '#EFF6FF',
                          color: '#1E3A8A',
                          padding: '2.5px 3px',
                          textAlign: 'center',
                          fontWeight: 700,
                          width: '46px',
                        }}
                      >
                        {col.label}
                      </th>
                    ))}
                  </tr>
                </thead>
                <tbody>
                  {KARAKTER_SOSIAL_EMOSIONAL_LIST.map((row) => (
                    <tr key={row.key}>
                      <td
                        style={{
                          border: '1px solid #CBD5E1',
                          padding: '4px 5px',
                          color: '#1E293B',
                          fontWeight: 500,
                        }}
                      >
                        {row.shortLabel}
                      </td>
                      {(
                        [
                          'Sangat Sesuai / Sering',
                          'Cukup Sesuai / Kadang-kadang',
                          'Perlu Pendampingan / Jarang',
                        ] as const
                      ).map((lvl) => (
                        <td
                          key={lvl}
                          style={{
                            border: '1px solid #CBD5E1',
                            padding: '3px',
                            textAlign: 'center',
                          }}
                        >
                          <CheckMark checked={hasSosialEmosionalData && sosialEmosional[row.key] === lvl} />
                        </td>
                      ))}
                    </tr>
                  ))}
                </tbody>
              </table>

              {/* Refleksi Diri Tertulis Siswa */}
              <div
                style={{
                  marginTop: '5px',
                  padding: '4.5px 7px',
                  borderRadius: '6px',
                  backgroundColor: '#F0F6FA',
                  border: '1px solid #BFDBFE',
                  fontSize: '8.2px',
                  color: '#1E293B',
                  lineHeight: 1.32,
                }}
              >
                <strong style={{ color: '#14532D' }}>d. Refleksi Diri Siswa: </strong>
                <span>{refleksiDiriPdfText}</span>
              </div>

              {/* Ringkasan Penilaian Sikap oleh Guru Wali */}
              <div
                style={{
                  marginTop: '5px',
                  padding: '4px 7px',
                  borderRadius: '6px',
                  backgroundColor: '#F8FAFC',
                  border: '1px solid #E2E8F0',
                  fontSize: '8.1px',
                  color: '#334155',
                  lineHeight: 1.32,
                }}
              >
                <strong style={{ color: '#1E3A8A' }}>Catatan Sikap Guru: </strong>
                {karakterRows.map((r, i) => (
                  <span key={r.label}>
                    {r.label.split(' ')[0]}: <strong>{r.value}</strong>
                    {i < karakterRows.length - 1 ? ' · ' : ''}
                  </span>
                ))}
              </div>
            </div>
          </div>

          {/* BARIS 3: PERHATIAN KHUSUS & D. TINDAK LANJUT GURU WALI */}
          <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: '12px' }}>
            {/* Card 5: Hal Perhatian & Target */}
            <div style={cardBoxStyle}>
              <div style={pillHeaderStyle}>PERHATIAN &amp; TARGET SEMESTER</div>
              <div style={{ fontSize: '9.5px', color: '#334155', marginBottom: '6px' }}>
                Hal-hal yang perlu menjadi perhatian / dukungan khusus dari Guru Wali atau sekolah:
              </div>
              <div
                style={{
                  backgroundColor: '#EFF6FF',
                  border: '1px solid #BFDBFE',
                  borderRadius: '9px',
                  padding: '8px 10px',
                  fontSize: '9.5px',
                  lineHeight: 1.45,
                  color: '#1E293B',
                  minHeight: '56px',
                }}
              >
                <div>
                  <strong>Mapel Sulit:</strong> {student.mapelSulit || '-'}{' '}
                  {student.kendalaMapelSulit ? <em>({student.kendalaMapelSulit})</em> : null}
                </div>
                <div style={{ marginTop: '3px' }}>
                  <strong>Target &amp; Harapan:</strong> {student.targetHarapan || '-'}
                </div>
              </div>
            </div>

            {/* Card 6: Kategori & Tindak Lanjut */}
            <div style={cardBoxStyle}>
              <div style={pillHeaderStyle}>D. ANALISIS &amp; TINDAK LANJUT</div>
              <div
                style={{
                  fontSize: '10px',
                  fontWeight: 700,
                  color: '#1E3A8A',
                  marginBottom: '6px',
                }}
              >
                Kategori: {student.kategoriPendampingan}
              </div>
              <div
                style={{
                  backgroundColor: '#EFF6FF',
                  border: '1px solid #BFDBFE',
                  borderRadius: '9px',
                  padding: '8px 10px',
                  fontSize: '9.5px',
                  lineHeight: 1.45,
                  color: '#1E293B',
                  minHeight: '56px',
                  whiteSpace: 'pre-wrap',
                }}
              >
                {student.catatanTindakLanjut ||
                  'Siswa siap mengikuti pendampingan akademik, penguatan karakter, dan pemetaan karier bersama Guru Wali.'}
              </div>
            </div>
          </div>

          {/* TANDA TANGAN + ILUSTRASI BUKU */}
          <div
            style={{
              marginTop: 'auto',
              paddingTop: '6px',
              paddingBottom: '4px',
              display: 'flex',
              alignItems: 'flex-end',
              justifyContent: 'space-between',
              paddingLeft: '10px',
              paddingRight: '24px',
            }}
          >
            {/* Ilustrasi Buku & Tanaman */}
            <div style={{ width: '132px', flexShrink: 0 }}>
              <svg width="128" height="54" viewBox="0 0 128 62" fill="none">
                <rect x="6" y="38" width="16" height="18" rx="3" fill="#CBD5E1" />
                <path d="M14 38V24" stroke="#15803D" strokeWidth="2.5" strokeLinecap="round" />
                <ellipse cx="9" cy="24" rx="6" ry="4" fill="#22C55E" />
                <ellipse cx="19" cy="21" rx="6" ry="4" fill="#16A34A" />
                <path d="M30 34L54 38V56L30 52V34Z" fill="#FFFFFF" stroke="#F59E0B" strokeWidth="2" />
                <path d="M78 34L54 38V56L78 52V34Z" fill="#FFFFFF" stroke="#F59E0B" strokeWidth="2" />
                <line x1="36" y1="42" x2="48" y2="44" stroke="#94A3B8" strokeWidth="1.5" />
                <line x1="36" y1="47" x2="48" y2="49" stroke="#94A3B8" strokeWidth="1.5" />
                <line x1="60" y1="44" x2="72" y2="42" stroke="#94A3B8" strokeWidth="1.5" />
                <line x1="60" y1="49" x2="72" y2="47" stroke="#94A3B8" strokeWidth="1.5" />
                <rect x="86" y="42" width="32" height="7" rx="2" fill="#2563EB" />
                <rect x="88" y="49" width="30" height="7" rx="2" fill="#F59E0B" />
              </svg>
            </div>

            {/* Tanda Tangan Peserta Didik */}
            <div style={{ textAlign: 'center', width: '215px', fontSize: '10.2px', color: '#1E293B' }}>
              <div style={{ height: '12px' }} />
              <div>Peserta Didik Bimbingan,</div>
              <div style={{ height: '34px' }} />
              <div style={{ fontWeight: 700, textDecoration: 'underline', color: '#0F172A' }}>
                {student.namaLengkap || '................................'}
              </div>
              <div style={{ fontSize: '9.2px', color: '#475569', marginTop: '2px' }}>
                NIS. {student.nis || '-'}
              </div>
            </div>

            {/* Tanda Tangan Guru Wali */}
            <div style={{ textAlign: 'center', width: '235px', fontSize: '10.2px', color: '#1E293B' }}>
              <div style={{ fontWeight: 600 }}>
                {settings.signatureCity || 'Kota/Kabupaten'}, {formattedSigDate}
              </div>
              <div>Guru Wali,</div>
              <div style={{ height: '34px' }} />
              <div style={{ fontWeight: 700, textDecoration: 'underline', color: '#0F172A' }}>
                {guruName}
              </div>
              <div style={{ fontSize: '9.2px', color: '#475569', marginTop: '2px' }}>
                NIP. {guruNip || '-'}
              </div>
            </div>
          </div>
        </div>

        {/* FOOTER LOGO APLIKASI + AKSEN BIRU-EMAS */}
        <div
          style={{
            backgroundColor: '#F8FAFC',
            borderTop: '1px solid #CBD5E1',
            padding: '4px 28px',
            display: 'flex',
            alignItems: 'center',
            justifyContent: 'space-between',
            flexShrink: 0,
          }}
        >
          <div style={{ display: 'flex', alignItems: 'center', gap: '8px' }}>
            <CanvasTransparentLogo
              src="/logo-siapa-diriku.png"
              alt="Logo SIAPA DIRIKU?"
              style={{
                height: '25px',
                width: 'auto',
                objectFit: 'contain',
                display: 'block',
                padding: '1px',
              }}
            />
            <span style={{ fontSize: '8.5px', fontWeight: 600, color: '#334155' }}>
              Dicetak melalui Aplikasi <strong style={{ color: '#17468A' }}>SIAPA DIRIKU?</strong> — Kenali Diri, Raih Masa Depan
            </span>
          </div>
          <div style={{ fontSize: '8.2px', fontWeight: 600, color: '#475569' }}>
            Validasi Bukti Pengisian · {formattedSigDate}
          </div>
        </div>
        <div
          style={{
            height: '6px',
            background: 'linear-gradient(90deg, #17468A 0%, #1E56A5 78%, #F59E0B 78%, #F59E0B 100%)',
            flexShrink: 0,
          }}
        />
      </div>
    );
  }
);
