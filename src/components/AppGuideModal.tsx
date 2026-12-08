import React, { useEffect, useRef, useState } from 'react';
import {
  Award,
  BookOpen,
  CheckCircle2,
  Download,
  FileText,
  GraduationCap,
  Pencil,
  Printer,
  ShieldCheck,
  Sparkles,
  X,
} from 'lucide-react';
import { type AcademicYear, type SchoolSettings } from '../types';
import { exportMultiPageA4Pdf, printGuideBookA4 } from '../utils/exportPdfPrint';
import { CanvasTransparentLogo } from './CanvasTransparentLogo';
import { useToast } from './ToastProvider';

export type GuideRoleTab = 'admin' | 'guru' | 'murid' | 'supervisi';

interface AppGuideModalProps {
  isOpen: boolean;
  onClose: () => void;
  initialTab?: GuideRoleTab;
  settings: SchoolSettings;
  activeAcademicYear: AcademicYear;
}

type StepIllustrationId =
  | 'admin_pin_security'
  | 'admin_kop_year'
  | 'admin_master_rombel'
  | 'admin_users_students'
  | 'guru_pin_wa'
  | 'guru_master_binaan'
  | 'guru_analytics_followup'
  | 'guru_bundle_laporan'
  | 'murid_step1_identity'
  | 'murid_step23_bmw_citacita'
  | 'murid_step45_reflection_photo'
  | 'murid_receipt_pdf_wa'
  | 'supervisi_access'
  | 'supervisi_kpi_stats'
  | 'supervisi_review_approve'
  | 'supervisi_recap_pdf';

interface GuideStepItem {
  stepNumber: string;
  badge: string;
  title: string;
  description: string;
  bullets: string[];
  highlightTip: string;
  illustrationId: StepIllustrationId;
}

interface RoleGuideSection {
  id: GuideRoleTab;
  tabLabel: string;
  shortRoleName: string;
  documentTitle: string;
  subtitle: string;
  accentColor: 'forest' | 'terracotta';
  steps: GuideStepItem[];
}

const ROLE_GUIDE_SECTIONS: Record<GuideRoleTab, RoleGuideSection> = {
  admin: {
    id: 'admin',
    tabLabel: 'Tab Admin',
    shortRoleName: 'Administrator Sekolah',
    documentTitle: 'PANDUAN KONFIGURASI AWAL & MODE ADMIN',
    subtitle:
      'Menyiapkan Database Google Sheets Mandiri (BYOD), Deploy Apps Script Web App (Anyone), Membagikan Tautan ?api= ke Guru & Murid, Kop Surat Resmi, & Master Rombel.',
    accentColor: 'terracotta',
    steps: [
      {
        stepNumber: '01',
        badge: 'Setup Google Sheets & Link ?api=',
        title: 'Salin Template Sheet, Deploy Apps Script (Anyone), & Bagikan Tautan ?api=',
        description:
          'Setiap sekolah menggunakan Google Spreadsheet milik sendiri tanpa biaya server atau pengaturan .env.',
        bullets: [
          'Buat/salin Google Sheet sekolah, buka Extensions → Apps Script, tempelkan kode Code.gs dari modal koneksi atau tab Admin → Koneksi Database.',
          'Klik Deploy → New deployment → Web app (Execute as: Me, Who has access: Anyone), salin URL /exec lalu klik "Uji & Simpan Koneksi".',
          'Klik "Salin Tautan Aplikasi Siap Pakai (Untuk Murid & Guru)" lalu bagikan tautan ?api=... ke WhatsApp agar seluruh user otomatis terhubung.',
        ],
        highlightTip:
          'Tips: Saat murid atau Guru Wali membuka link ?api=..., URL Web App otomatis tersimpan di perangkat dan parameter ?api= dibersihkan otomatis.',
        illustrationId: 'admin_pin_security',
      },
      {
        stepNumber: '02',
        badge: 'PIN Keamanan, Kop 5 Baris & Tema',
        title: 'Atur PIN Admin/Supervisi, Logo Transparan, Kop 5 Baris, & 5 Tema Laporan',
        description:
          'Masuk Mode Admin (PIN default 123456), ubah PIN keamanan & WA pemulihan, lengkapi Kop Surat 5 baris, dan pilih tema cetak default.',
        bullets: [
          'Ubah PIN Admin 6 digit, Nomor WA pemulihan (628...), serta identitas Kepala Sekolah & PIN Supervisi pada tab Banner, Kop & PIN.',
          'Unggah Logo Sekolah (latar putih otomatis dihapus menjadi PNG transparan) dan lengkapi 5 baris Kop Resmi termasuk Laman & Pos-el.',
          'Pilih tema default dari 5 tema cetak (Formal Klasik, Colorful Biru, Jurnal Grid Krem, Loker Sekolah, Kolase) & atur Tahun Ajaran Aktif.',
        ],
        highlightTip:
          'Seluruh pengaturan konfigurasi, tahun ajaran, konsentrasi, dan rombel tersimpan rapi di tab Config Google Sheets sekolah.',
        illustrationId: 'admin_kop_year',
      },
      {
        stepNumber: '03',
        badge: 'Master Rombel & Plotting',
        title: 'Kelola Konsentrasi Keahlian & Master Rombel Sekolah (Edit & Plotting)',
        description:
          'Seluruh daftar kelas resmi sekolah dibuat dan dikelola oleh Admin pada Master Rombel Sekolah.',
        bullets: [
          'Tambahkan Konsentrasi Keahlian beserta kode singkatnya (misal: TKKR, KUL, TBS, TKR).',
          'Tambahkan kelas resmi pada tabel Master Rombel Sekolah dan tetapkan Plotting Guru Wali Pembimbing.',
          'Gunakan tombol Edit (ikon pensil) untuk mengoreksi Nama Kelas, Konsentrasi, Tahun Ajaran, atau mengganti Guru Wali dengan sinkronisasi otomatis.',
        ],
        highlightTip:
          'Mengedit Nama Kelas atau Guru Wali di Master Rombel otomatis memperbarui sheet Siswa & GuruWali lewat batchUpsert.',
        illustrationId: 'admin_master_rombel',
      },
      {
        stepNumber: '04',
        badge: 'Guru Wali, Impor Excel & Kepsek',
        title: 'Akun Guru Wali, Impor/Ekspor Excel Massal, & Tab Monitoring Kepsek',
        description:
          'Kelola akun PIN Guru Wali, impor/ekspor data murid massal ke Google Sheets, dan pantau progres bimbingan.',
        bullets: [
          'Pada tab Pengguna, buat akun Guru Wali lengkap dengan NIP, Nomor WhatsApp, dan PIN login di sheet GuruWali.',
          'Pada tab Semua Data Siswa, gunakan "Impor Excel / CSV" untuk mengunggah banyak data siswa sekaligus, atau Ekspor Excel & Plotting Massal.',
          'Buka tab Monitoring Kepala Sekolah untuk meninjau progres bimbingan Guru Wali & mengesahkan laporan semester.',
        ],
        highlightTip:
          'Setiap perubahan data otomatis disinkronkan ke Google Sheets dengan indikator status real-time di bilah atas aplikasi.',
        illustrationId: 'admin_users_students',
      },
    ],
  },
  guru: {
    id: 'guru',
    tabLabel: 'Tab Guru Wali',
    shortRoleName: 'Guru Wali Pembimbing',
    documentTitle: 'PANDUAN PENGGUNAAN & PENDAMPINGAN — MODE GURU WALI',
    subtitle:
      'Memilih Kelas Binaan Master Sekolah, Analisis Gaya Belajar & BMW, Cetak 5 Tema Profil Murid, Jurnal Lampiran C, dan Bundel A–D dengan Stempel Pengesahan.',
    accentColor: 'forest',
    steps: [
      {
        stepNumber: '01',
        badge: 'Login PIN & Sinkronisasi WA',
        title: 'Masuk dengan PIN Guru Wali & Simpan Nomor WhatsApp Aktif',
        description:
          'Guru Wali cukup masuk menggunakan PIN pribadi yang diberikan Admin. Seluruh data murid bimbingannya langsung terfilter otomatis.',
        bullets: [
          'Masukkan PIN Guru Wali untuk membuka dasbor analitik khusus murid bimbingan Anda.',
          'Buka tab Rombel & Kelas Bimbingan, lalu simpan Nomor HP/WhatsApp aktif Anda (otomatis diformat ke +628...).',
          'Nomor WhatsApp tersebut menjadi tujuan otomatis saat murid binaan menekan tombol Kirim Konfirmasi via WhatsApp.',
        ],
        highlightTip:
          'Guru Wali tidak perlu memilih ulang namanya; sistem otomatis menampilkan siswa dengan guruWaliId sesuai akun yang login.',
        illustrationId: 'guru_pin_wa',
      },
      {
        stepNumber: '02',
        badge: 'Pilih dari Master Rombel',
        title: 'Pilih Kelas Binaan dari Master Rombel Sekolah & Lepas Tanpa Menghapus Master',
        description:
          'Kelola daftar kelas binaan Anda secara aman berbasis Master Rombel Sekolah yang telah disiapkan Admin.',
        bullets: [
          'Pilih satu atau beberapa kelas dari checklist/dropdown Master Rombel Sekolah lalu klik "Tambahkan ke Binaan Saya".',
          'Klik "Tautkan WA Saya" agar konfirmasi WhatsApp siswa di kelas tersebut langsung mengarah ke nomor Anda.',
          'Jika terjadi pergantian tugas, klik "Lepas dari Binaan Saya" — kelas hanya dilepas dari akun Anda dan tetap aktif di Master Sekolah & Form Murid.',
        ],
        highlightTip:
          'Tombol "Lepas dari Binaan Saya" tidak menghapus kelas dari database sekolah sehingga aman bagi murid maupun Guru Wali lain.',
        illustrationId: 'guru_master_binaan',
      },
      {
        stepNumber: '03',
        badge: 'Analisis & Tindak Lanjut',
        title: 'Analisis Grafik V-A-K / BMW & Input Catatan Tindak Lanjut (Bagian D)',
        description:
          'Pantau pemetaan gaya belajar, cita-cita, rencana pasca-SMK (BMW), serta kondisi sosial-emosional setiap murid binaan.',
        bullets: [
          'Pada tab Ringkasan Profil & Grafik, amati distribusi Gaya Belajar (Visual, Auditori, Kinestetik) dan Rencana BMW.',
          'Pada tab Rekapitulasi & Tindak Lanjut, klik tombol "Analisis & Tindak Lanjut" pada baris murid.',
          'Tetapkan Kategori Pendampingan, penilaian Aspek Karakter, serta Catatan Rencana Tindak Lanjut Guru Wali (Bagian D).',
        ],
        highlightTip:
          'Siswa dengan hambatan cita-cita atau indikator sosial-emosional "Perlu Pendampingan" ditandai otomatis agar segera ditindaklanjuti.',
        illustrationId: 'guru_analytics_followup',
      },
      {
        stepNumber: '04',
        badge: '5 Tema & Bundel A–D Sah',
        title: '5 Tema Profil Murid, Jurnal Lampiran C, & Bundel A–D (Dengan Stempel Kepsek)',
        description:
          'Cetak profil individu murid dengan 5 tema desain berbingkai foto rapi serta susun Bundel Laporan A–D lengkap dengan pengesahan Kepala Sekolah.',
        bullets: [
          'Cetak Laporan Profil Individu (Lampiran B / Tab Cetak PDF) dalam 5 tema pilihan: Formal Klasik, Colorful Biru, Jurnal Grid Krem, Loker Sekolah Biru, atau Kolase Terracota (lengkap dengan pas foto bingkai rapi).',
          'Isi Log Pertemuan (Lampiran C) dan Ringkasan Temuan & Rekomendasi (Lampiran D) dengan normalisasi teks mata pelajaran otomatis.',
          'Setelah disahkan Kepala Sekolah, stempel pengesahan & catatan supervisi otomatis tercetak pada Bundel Lengkap A–D (PDF A4 & Word .doc).',
        ],
        highlightTip:
          'Gunakan generator otomatis di Lampiran D untuk merangkum temuan semester dari seluruh data murid bimbingan Anda.',
        illustrationId: 'guru_bundle_laporan',
      },
    ],
  },
  murid: {
    id: 'murid',
    tabLabel: 'Tab Murid',
    shortRoleName: 'Peserta Didik (Murid)',
    documentTitle: 'PANDUAN PENGISIAN FORMULIR & BUKTI PDF — MODE MURID',
    subtitle:
      'Mengisi 5 Langkah Refleksi Diagnostik "SIAPA DIRIKU?", Mengunggah Pas Foto Bingkai Rapi, Memilih 5 Tema Bukti PDF A4, dan Mengirim Konfirmasi WhatsApp.',
    accentColor: 'forest',
    steps: [
      {
        stepNumber: '01',
        badge: 'Langkah 1 · Identitas & Guru Wali',
        title: 'Buka Form Murid (Tanpa PIN), Pilih Kelas & Guru Wali Pembimbing',
        description:
          'Peserta didik dapat langsung mengisi formulir tanpa perlu login PIN, atau memuat data sebelumnya lewat tombol Cek Bukti Pengisian.',
        bullets: [
          'Isi Nama Lengkap, NIS/NISN, Jenis Kelamin, Tempat & Tanggal Lahir, Nomor HP/WA, serta Alamat.',
          'Pilih Kelas / Rombel (otomatis mengisi Konsentrasi Keahlian dan memilih otomatis Guru Wali Pembimbing sesuai plotting kelas).',
          'Pastikan nama Guru Wali Pembimbing sudah sesuai (dapat disesuaikan jika pembimbing Anda berbeda), lalu lengkapi data Orang Tua/Wali.',
        ],
        highlightTip:
          'Memilih Guru Wali Pembimbing dengan benar memastikan data Anda langsung masuk otomatis ke dasbor Guru Wali Anda.',
        illustrationId: 'murid_step1_identity',
      },
      {
        stepNumber: '02',
        badge: 'Langkah 2 & 3 · Gaya Belajar & BMW',
        title: 'Isi Profil Belajar (V-A-K), Rencana BMW, Cita-Cita, & Hambatan',
        description:
          'Kenali cara belajar yang paling nyaman bagi dirimu serta petakan rencana masa depan setelah lulus SMK.',
        bullets: [
          'Langkah 2 (Profil Belajar): Pilih Gaya Belajar (Visual, Auditori, atau Kinestetik), mata pelajaran yang diminati/sulit, fasilitas, dan kondisi kesehatan.',
          'Langkah 3 (Potensi & BMW): Isi hobi, ekstrakurikuler, prestasi, serta pilih Rencana Pasca-SMK (Bekerja, Melanjutkan Kuliah, atau Wirausaha).',
          'Tuliskan "Cita-Cita yang Ingin Diraih" beserta "Hambatan untuk Meraih Cita-Cita" (Akademik, Keluarga, Finansial, atau Lainnya) secara jujur.',
        ],
        highlightTip:
          'Tidak ada jawaban benar atau salah—kejujuranmu membantu Guru Wali memberikan bimbingan karier dan belajar yang paling tepat.',
        illustrationId: 'murid_step23_bmw_citacita',
      },
      {
        stepNumber: '03',
        badge: 'Langkah 4 & 5 · Refleksi & Pas Foto',
        title: 'Refleksi Sosial-Emosional, Unggah Pas Foto, & Simpan / Perbarui Semester',
        description:
          'Refleksikan kebiasaan disiplin, kerjasama, pengelolaan emosi, serta unggah pas foto profil sebelum menyimpan.',
        bullets: [
          'Langkah 4 (Sosial-Emosional): Pilih skala yang paling menggambarkan dirimu, tuliskan cerita refleksi diri, serta target & harapan di sekolah.',
          'Langkah 5 (Foto & Konfirmasi): Unggah pas foto (otomatis dikompresi agar ringan dan tampil proporsional dalam bingkai rapi di seluruh tema PDF A4).',
          'Klik "Simpan & Buat Bukti Pengisian". Untuk semester berikutnya, gunakan tombol "Perbarui Refleksi Semester Ini" agar tidak mengetik ulang.',
        ],
        highlightTip:
          'Formulir otomatis menyimpan draf sementara di perangkatmu sehingga isian tidak hilang jika halaman tidak sengaja tertutup.',
        illustrationId: 'murid_step45_reflection_photo',
      },
      {
        stepNumber: '04',
        badge: '5 Tema Bukti A4 & Kirim WA',
        title: 'Pilih 5 Tema Bukti Pengisian (PDF A4) & Kirim Konfirmasi WhatsApp',
        description:
          'Setelah tersimpan, murid dapat memilih 5 tema desain bukti pengisian 1 halaman A4 lengkap dengan pas foto berbingkai rapi dan mengirim konfirmasi WA.',
        bullets: [
          'Pilih 1 dari 5 tema cetak: Formal Klasik (kop surat 5 baris), Colorful Biru, Jurnal Grid Krem, Loker Sekolah Biru, atau Kolase Terracota.',
          'Seluruh tema otomatis memuat pas foto murid dalam bingkai rapi, Cita-Cita, Rencana BMW, dan refleksi sosial-emosional 1 halaman A4.',
          'Klik "Unduh Bukti Pengisian (PDF A4)" lalu klik "Kirim Konfirmasi via WhatsApp" langsung ke nomor Guru Wali pembimbingmu.',
        ],
        highlightTip:
          'Simpan file PDF Bukti Pengisian di HP/laptopmu sebagai arsip pribadi dan bukti bahwa kamu telah menuntaskan asesmen diagnostik.',
        illustrationId: 'murid_receipt_pdf_wa',
      },
    ],
  },
  supervisi: {
    id: 'supervisi',
    tabLabel: 'Tab Supervisi Kepsek',
    shortRoleName: 'Kepala Sekolah / Waka',
    documentTitle: 'PANDUAN MONITORING & SUPERVISI KEPALA SEKOLAH',
    subtitle:
      'Pengawasan Implementasi Permendikdasmen No. 11 Tahun 2025 Secara Read-Only, Pemberian Catatan Supervisi, Pengesahan Digital Lampiran D, dan Cetak Rekap A4.',
    accentColor: 'terracotta',
    steps: [
      {
        stepNumber: '01',
        badge: 'Akses & Mode Read-Only',
        title: 'Masuk Mode Supervisi Kepala Sekolah (Via Halaman Depan atau Tab Admin)',
        description:
          'Kepala Sekolah atau Waka dapat memantau pelaksanaan bimbingan Guru Wali dengan aman tanpa risiko mengubah data murid maupun log pertemuan.',
        bullets: [
          'Klik tombol "Mode Supervisi Kepala Sekolah" di halaman depan / dropdown Pilih Peran, atau buka tab Monitoring Kepala Sekolah di panel Admin.',
          'Masukkan PIN Supervisi Khusus (yang diatur Admin) atau gunakan PIN Admin 6 digit yang berlaku.',
          'Seluruh profil murid dan jurnal pertemuan Guru Wali ditampilkan dalam mode Read-Only agar integritas catatan pembimbingan tetap terjaga.',
        ],
        highlightTip:
          'Akses Supervisi dirancang khusus agar pimpinan sekolah fokus pada evaluasi, apresiasi, dan pengesahan administrasi semester.',
        illustrationId: 'supervisi_access',
      },
      {
        stepNumber: '02',
        badge: 'Dasbor 4 Statistik Sekolah',
        title: 'Pantau 4 Kartu Statistik Sekolah & Tabel Progres Per Guru Wali',
        description:
          'Amati capaian keterlaksanaan bimbingan tingkat sekolah dan rincian progres masing-masing Guru Wali secara real-time.',
        bullets: [
          'Periksa 4 kartu KPI: Total Guru Wali & Rombel Terbimbing, % Keterisian Asesmen Murid, Total Sesi Pendampingan (Individu/Kelompok), dan Status Laporan Semester.',
          'Gunakan filter Tahun Ajaran / Semester, kotak pencarian Nama/NIP/Rombel, serta filter status laporan pada tabel progres.',
          'Pantau tanggal aktivitas bimbingan terakhir dan status: Belum Ada Log, Proses Bimbingan, Menunggu Pengesahan, atau Disahkan Kepala Sekolah.',
        ],
        highlightTip:
          'Status "Menunggu Pengesahan" menandakan Guru Wali telah menyelesaikan dan menyimpan Ringkasan Temuan & Rekomendasi Lampiran D.',
        illustrationId: 'supervisi_kpi_stats',
      },
      {
        stepNumber: '03',
        badge: 'Tinjau & Sahkan Digital',
        title: 'Tinjau Log & Lampiran D, Tulis Catatan Supervisi, & Sahkan Secara Digital',
        description:
          'Berikan umpan balik pembinaan sekaligus pengesahan resmi agar langsung tercetak pada Bundel Laporan Lengkap Guru Wali.',
        bullets: [
          'Klik tombol "Tinjau & Sahkan" pada baris Guru Wali untuk membaca statistik murid, daftar log Lampiran C, dan temuan Lampiran D secara read-only.',
          'Verifikasi Nama Kepala Sekolah, NIP, Tanggal Pengesahan, lalu tuliskan Catatan Supervisi / Apresiasi Kepala Sekolah.',
          'Klik "Sahkan Laporan Semester Ini" — stempel kotak pengesahan resmi dan catatan supervisi otomatis tercetak pada Lampiran D Bundel PDF & Word Guru Wali.',
        ],
        highlightTip:
          'Jika diperlukan perbaikan oleh Guru Wali, Kepala Sekolah dapat memperbarui catatan atau membatalkan pengesahan kapan saja.',
        illustrationId: 'supervisi_review_approve',
      },
      {
        stepNumber: '04',
        badge: 'Pratinjau & Rekap PDF A4',
        title: 'Pratinjau Bundel Guru Wali & Cetak Rekap Supervisi Sekolah (PDF A4)',
        description:
          'Unduh dokumen lengkap milik masing-masing Guru Wali maupun dokumen rekapitulasi supervisi tingkat sekolah untuk arsip resmi.',
        bullets: [
          'Klik "Pratinjau Laporan" untuk melihat bundel utuh Cover hingga Lampiran D milik Guru Wali (lengkap dengan stempel sah) dan ekspor ke PDF atau Word.',
          'Klik tombol "Cetak / Unduh Rekap Supervisi Sekolah (PDF A4)" di kanan atas dasbor Monitoring untuk mencetak rekap seluruh Guru Wali.',
          'Dokumen Rekap Supervisi otomatis memuat Kop Surat Resmi 5 baris, 4 ringkasan sekolah, tabel progres + catatan supervisi, dan kolom tanda tangan Kepala Sekolah.',
        ],
        highlightTip:
          'Arsip PDF Rekap Supervisi Sekolah siap digunakan untuk pelaporan pelaksanaan Permendikdasmen No. 11 Tahun 2025.',
        illustrationId: 'supervisi_recap_pdf',
      },
    ],
  },
};

/**
 * Custom crisp SVG illustration for the overall 3-Role Ecosystem Flow (used in Complete Guidebook Header & Modal Banner)
 */
function GuideEcosystemFlowSvg() {
  return (
    <svg
      viewBox="0 0 720 142"
      fill="none"
      xmlns="http://www.w3.org/2000/svg"
      className="w-full h-auto block"
      aria-label="Diagram Alur Terpadu Aplikasi SIAPA DIRIKU"
    >
      <rect width="720" height="142" rx="14" fill="#F0F6FA" stroke="#D5E3EC" strokeWidth="1.5" />

      {/* Node 1: Mode Admin */}
      <g transform="translate(12, 14)">
        <rect width="160" height="114" rx="11" fill="#FFFFFF" stroke="#F6C8B6" strokeWidth="1.5" />
        <rect x="8" y="9" width="144" height="22" rx="6" fill="#FDECE6" />
        <circle cx="19" cy="20" r="4.5" fill="#C85A32" />
        <text x="28" y="23.5" fill="#9A3412" fontSize="8.8" fontWeight="800" fontFamily="sans-serif">
          1. ADMIN SEKOLAH
        </text>
        <text x="10" y="45" fill="#1E293B" fontSize="8" fontWeight="700" fontFamily="sans-serif">
          • Logo Transparan &amp; Kop 5 Baris
        </text>
        <text x="10" y="61" fill="#1E293B" fontSize="8" fontWeight="700" fontFamily="sans-serif">
          • Master Rombel &amp; Akun Guru
        </text>
        <text x="10" y="77" fill="#1E293B" fontSize="8" fontWeight="700" fontFamily="sans-serif">
          • Tema Default (5 Pilihan)
        </text>
        <text x="10" y="93" fill="#C85A32" fontSize="7.8" fontWeight="700" fontFamily="sans-serif">
          • Atur PIN Supervisi Kepsek
        </text>
      </g>

      {/* Arrow 1 -> 2 */}
      <g transform="translate(174, 60)">
        <line x1="1" y1="10" x2="14" y2="10" stroke="#14532D" strokeWidth="2" strokeDasharray="2.5 2.5" />
        <path d="M11 5.5L17 10L11 14.5" stroke="#14532D" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" />
      </g>

      {/* Node 2: Form Murid */}
      <g transform="translate(193, 14)">
        <rect width="160" height="114" rx="11" fill="#FFFFFF" stroke="#BAE6FD" strokeWidth="1.5" />
        <rect x="8" y="9" width="144" height="22" rx="6" fill="#E0F2FE" />
        <circle cx="19" cy="20" r="4.5" fill="#0369A1" />
        <text x="28" y="23.5" fill="#0369A1" fontSize="8.8" fontWeight="800" fontFamily="sans-serif">
          2. FORM MURID
        </text>
        <text x="10" y="45" fill="#1E293B" fontSize="8" fontWeight="700" fontFamily="sans-serif">
          • 5 Langkah Profil &amp; BMW
        </text>
        <text x="10" y="61" fill="#1E293B" fontSize="8" fontWeight="700" fontFamily="sans-serif">
          • Pas Foto Bingkai Rapi
        </text>
        <text x="10" y="77" fill="#1E293B" fontSize="8" fontWeight="700" fontFamily="sans-serif">
          • 5 Tema Bukti PDF A4
        </text>
        <text x="10" y="93" fill="#0369A1" fontSize="7.8" fontWeight="700" fontFamily="sans-serif">
          • Konfirmasi WA Guru Wali
        </text>
      </g>

      {/* Arrow 2 -> 3 */}
      <g transform="translate(355, 60)">
        <line x1="1" y1="10" x2="14" y2="10" stroke="#14532D" strokeWidth="2" strokeDasharray="2.5 2.5" />
        <path d="M11 5.5L17 10L11 14.5" stroke="#14532D" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" />
      </g>

      {/* Node 3: Mode Guru Wali */}
      <g transform="translate(374, 14)">
        <rect width="160" height="114" rx="11" fill="#FFFFFF" stroke="#BBF7D0" strokeWidth="1.5" />
        <rect x="8" y="9" width="144" height="22" rx="6" fill="#DCFCE7" />
        <circle cx="19" cy="20" r="4.5" fill="#14532D" />
        <text x="28" y="23.5" fill="#14532D" fontSize="8.8" fontWeight="800" fontFamily="sans-serif">
          3. GURU WALI
        </text>
        <text x="10" y="45" fill="#1E293B" fontSize="8" fontWeight="700" fontFamily="sans-serif">
          • Kelas Binaan Master
        </text>
        <text x="10" y="61" fill="#1E293B" fontSize="8" fontWeight="700" fontFamily="sans-serif">
          • Analisis &amp; Jurnal C–D
        </text>
        <text x="10" y="77" fill="#1E293B" fontSize="8" fontWeight="700" fontFamily="sans-serif">
          • 5 Tema Profil Lampiran B
        </text>
        <text x="10" y="93" fill="#14532D" fontSize="7.8" fontWeight="700" fontFamily="sans-serif">
          • Bundel PDF/Word A–D
        </text>
      </g>

      {/* Arrow 3 -> 4 */}
      <g transform="translate(536, 60)">
        <line x1="1" y1="10" x2="14" y2="10" stroke="#14532D" strokeWidth="2" strokeDasharray="2.5 2.5" />
        <path d="M11 5.5L17 10L11 14.5" stroke="#14532D" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" />
      </g>

      {/* Node 4: Supervisi Kepsek */}
      <g transform="translate(555, 14)">
        <rect width="153" height="114" rx="11" fill="#FFFFFF" stroke="#14532D" strokeWidth="1.5" />
        <rect x="8" y="9" width="137" height="22" rx="6" fill="#14532D" />
        <circle cx="19" cy="20" r="4.5" fill="#FDE047" />
        <text x="28" y="23.5" fill="#FFFFFF" fontSize="8.3" fontWeight="800" fontFamily="sans-serif">
          4. SUPERVISI KEPSEK
        </text>
        <text x="10" y="45" fill="#1E293B" fontSize="8" fontWeight="700" fontFamily="sans-serif">
          • Monitoring Read-Only
        </text>
        <text x="10" y="61" fill="#1E293B" fontSize="8" fontWeight="700" fontFamily="sans-serif">
          • 4 Kartu Statistik Sekolah
        </text>
        <text x="10" y="77" fill="#1E293B" fontSize="8" fontWeight="700" fontFamily="sans-serif">
          • Sahkan Digital + Stempel
        </text>
        <text x="10" y="93" fill="#C85A32" fontSize="7.8" fontWeight="700" fontFamily="sans-serif">
          • Cetak Rekap Supervisi A4
        </text>
      </g>
    </svg>
  );
}

/**
 * Custom crisp SVG illustration per guide step using Ice Mist Blue (#F0F6FA),
 * Forest Green (#14532D), and Terracotta (#C85A32).
 */
function StepVisualSvg({ id, compact = false }: { id: StepIllustrationId; compact?: boolean }) {
  const heightClass = compact ? 'h-28' : 'h-36 sm:h-40';

  switch (id) {
    case 'admin_pin_security':
      return (
        <svg
          viewBox="0 0 360 150"
          fill="none"
          xmlns="http://www.w3.org/2000/svg"
          className={`w-full ${heightClass} rounded-xl border border-[#D5E3EC] bg-[#F0F6FA]`}
        >
          {/* Left card: Google Sheet & Deploy Apps Script Web App */}
          <rect x="14" y="14" width="158" height="122" rx="10" fill="#FFFFFF" stroke="#D5E3EC" strokeWidth="1.5" />
          <rect x="24" y="24" width="138" height="20" rx="5" fill="#DCFCE7" />
          <text x="32" y="37" fill="#14532D" fontSize="8" fontWeight="800" fontFamily="sans-serif">
            1. DEPLOY APPS SCRIPT
          </text>
          <text x="24" y="57" fill="#475569" fontSize="7.2" fontWeight="700" fontFamily="sans-serif">
            Akses Web App: &quot;Anyone&quot;
          </text>
          <rect x="24" y="63" width="138" height="22" rx="5" fill="#F0F6FA" stroke="#14532D" strokeWidth="1" />
          <text x="30" y="77" fill="#14532D" fontSize="6.8" fontWeight="700" fontFamily="monospace">
            https://script.google.../exec
          </text>
          <rect x="24" y="93" width="138" height="28" rx="6" fill="#14532D" />
          <text x="93" y="110" textAnchor="middle" fill="#FFFFFF" fontSize="7.8" fontWeight="800" fontFamily="sans-serif">
            Uji &amp; Simpan Koneksi
          </text>

          {/* Right card: Share ?api= Link */}
          <rect x="182" y="14" width="164" height="122" rx="10" fill="#FFFFFF" stroke="#BBF7D0" strokeWidth="1.5" />
          <rect x="192" y="24" width="144" height="20" rx="5" fill="#FDECE6" />
          <text x="200" y="37" fill="#9A3412" fontSize="8" fontWeight="800" fontFamily="sans-serif">
            2. BAGIKAN LINK ?api=
          </text>
          <rect x="192" y="52" width="144" height="28" rx="5" fill="#F0F6FA" stroke="#D5E3EC" />
          <text x="198" y="65" fill="#14532D" fontSize="6.7" fontWeight="700" fontFamily="monospace">
            app.domain/?api=https://...
          </text>
          <text x="198" y="75" fill="#64748B" fontSize="6.5" fontFamily="sans-serif">
            Klik di WA → Otomatis Terhubung
          </text>
          <rect x="192" y="88" width="144" height="22" rx="6" fill="#C85A32" />
          <text x="264" y="102" textAnchor="middle" fill="#FFFFFF" fontSize="7.3" fontWeight="800" fontFamily="sans-serif">
            Salin Tautan Siap Pakai
          </text>
          <text x="264" y="124" textAnchor="middle" fill="#14532D" fontSize="6.8" fontWeight="700" fontFamily="sans-serif">
            Tanpa .env · 100% Google Sheet Sekolah
          </text>
        </svg>
      );

    case 'admin_kop_year':
      return (
        <svg
          viewBox="0 0 360 150"
          fill="none"
          xmlns="http://www.w3.org/2000/svg"
          className={`w-full ${heightClass} rounded-xl border border-[#D5E3EC] bg-[#F0F6FA]`}
        >
          {/* Kop Sekolah 5 Baris + Auto Transparent Logo */}
          <rect x="14" y="10" width="332" height="84" rx="10" fill="#FFFFFF" stroke="#D5E3EC" strokeWidth="1.5" />
          <circle cx="38" cy="46" r="14" fill="#DCFCE7" stroke="#14532D" strokeWidth="1.5" strokeDasharray="2 2" />
          <text x="38" y="45" textAnchor="middle" fill="#14532D" fontSize="6.5" fontWeight="800" fontFamily="sans-serif">
            LOGO
          </text>
          <text x="38" y="53" textAnchor="middle" fill="#16A34A" fontSize="5.5" fontWeight="800" fontFamily="sans-serif">
            PNG AUTO
          </text>

          <rect x="296" y="16" width="42" height="14" rx="4" fill="#DCFCE7" />
          <text x="317" y="25.5" textAnchor="middle" fill="#14532D" fontSize="6" fontWeight="800" fontFamily="sans-serif">
            TRANSPARAN
          </text>

          <text x="176" y="24" textAnchor="middle" fill="#475569" fontSize="6.8" fontWeight="700" fontFamily="sans-serif">
            1) PEMERINTAH PROVINSI · 2) DINAS PENDIDIKAN
          </text>
          <text x="176" y="38" textAnchor="middle" fill="#14532D" fontSize="10.5" fontWeight="900" fontFamily="sans-serif">
            3) NAMA SEKOLAH (KOP 5 BARIS)
          </text>
          <text x="176" y="50" textAnchor="middle" fill="#64748B" fontSize="7" fontFamily="sans-serif">
            4) Jl. Alamat Lengkap Sekolah, Kabupaten/Kota
          </text>
          <text x="176" y="61" textAnchor="middle" fill="#0369A1" fontSize="6.8" fontWeight="700" fontFamily="sans-serif">
            5) Laman sekolah.sch.id, Pos-el info@sekolah.sch.id
          </text>
          <line x1="26" y1="73" x2="334" y2="73" stroke="#14532D" strokeWidth="2.2" />
          <line x1="26" y1="77" x2="334" y2="77" stroke="#14532D" strokeWidth="0.8" />

          {/* Bottom Bar: Tahun Ajaran & 5 Tema Default */}
          <rect x="14" y="100" width="332" height="38" rx="10" fill="#FFFFFF" stroke="#BBF7D0" strokeWidth="1.5" />
          <rect x="22" y="108" width="90" height="22" rx="6" fill="#14532D" />
          <text x="67" y="122" textAnchor="middle" fill="#FFFFFF" fontSize="7.5" fontWeight="800" fontFamily="sans-serif">
            TA &amp; TEMA DEFAULT
          </text>
          <text x="120" y="118" fill="#14532D" fontSize="8.5" fontWeight="800" fontFamily="sans-serif">
            TA Aktif + 5 Tema Laporan Siap Pilih
          </text>
          <text x="120" y="129" fill="#64748B" fontSize="7" fontFamily="sans-serif">
            Hapus background putih logo otomatis aktif
          </text>
        </svg>
      );

    case 'admin_master_rombel':
      return (
        <svg
          viewBox="0 0 360 150"
          fill="none"
          xmlns="http://www.w3.org/2000/svg"
          className={`w-full ${heightClass} rounded-xl border border-[#D5E3EC] bg-[#F0F6FA]`}
        >
          <rect x="12" y="12" width="336" height="126" rx="10" fill="#FFFFFF" stroke="#D5E3EC" strokeWidth="1.5" />
          {/* Table Header */}
          <rect x="20" y="20" width="320" height="22" rx="5" fill="#14532D" />
          <text x="28" y="34" fill="#FFFFFF" fontSize="8" fontWeight="800" fontFamily="sans-serif">
            MASTER ROMBEL
          </text>
          <text x="108" y="34" fill="#FFFFFF" fontSize="8" fontWeight="800" fontFamily="sans-serif">
            KONSENTRASI
          </text>
          <text x="195" y="34" fill="#FFFFFF" fontSize="8" fontWeight="800" fontFamily="sans-serif">
            GURU WALI (SK)
          </text>
          <text x="292" y="34" fill="#FFFFFF" fontSize="8" fontWeight="800" fontFamily="sans-serif">
            AKSI
          </text>

          {/* Row 1 */}
          <rect x="20" y="46" width="320" height="28" rx="4" fill="#F0F6FA" />
          <text x="28" y="63" fill="#14532D" fontSize="9" fontWeight="800" fontFamily="sans-serif">
            X KC 1
          </text>
          <text x="108" y="63" fill="#334155" fontSize="8" fontWeight="600" fontFamily="sans-serif">
            Tata Kecantikan
          </text>
          <rect x="192" y="51" width="84" height="18" rx="4" fill="#DCFCE7" stroke="#BBF7D0" />
          <text x="234" y="63" textAnchor="middle" fill="#14532D" fontSize="7.5" fontWeight="700" fontFamily="sans-serif">
            Budi Santoso, S.Pd.
          </text>
          {/* Edit Button highlighted */}
          <rect x="282" y="51" width="52" height="18" rx="4" fill="#C85A32" />
          <text x="308" y="63" textAnchor="middle" fill="#FFFFFF" fontSize="7.5" fontWeight="800" fontFamily="sans-serif">
            ✎ Edit
          </text>

          {/* Modal Edit Preview Callout */}
          <rect x="20" y="80" width="320" height="50" rx="7" fill="#FDECE6" stroke="#F6C8B6" strokeWidth="1.2" />
          <text x="30" y="96" fill="#9A3412" fontSize="8.5" fontWeight="800" fontFamily="sans-serif">
            MODAL EDIT MASTER ROMBEL &amp; PLOTTING GURU WALI:
          </text>
          <text x="30" y="110" fill="#1E293B" fontSize="8" fontWeight="600" fontFamily="sans-serif">
            Ubah Nama Kelas, Konsentrasi, Tahun Ajaran, atau Ganti Guru Wali
          </text>
          <text x="30" y="122" fill="#14532D" fontSize="7.5" fontWeight="800" fontFamily="sans-serif">
            ✓ Otomatis Sinkron ke Sheet Siswa &amp; GuruWali
          </text>
        </svg>
      );

    case 'admin_users_students':
      return (
        <svg
          viewBox="0 0 360 150"
          fill="none"
          xmlns="http://www.w3.org/2000/svg"
          className={`w-full ${heightClass} rounded-xl border border-[#D5E3EC] bg-[#F0F6FA]`}
        >
          {/* Left: Akun Guru Wali */}
          <rect x="12" y="14" width="158" height="122" rx="10" fill="#FFFFFF" stroke="#D5E3EC" strokeWidth="1.5" />
          <rect x="22" y="24" width="138" height="20" rx="5" fill="#DCFCE7" />
          <text x="30" y="37" fill="#14532D" fontSize="8.5" fontWeight="800" fontFamily="sans-serif">
            AKUN &amp; PIN GURU WALI
          </text>
          <rect x="22" y="52" width="138" height="34" rx="6" fill="#F0F6FA" stroke="#D5E3EC" />
          <text x="30" y="66" fill="#14532D" fontSize="8.5" fontWeight="800" fontFamily="sans-serif">
            Budi Santoso, S.Pd.
          </text>
          <text x="30" y="78" fill="#64748B" fontSize="7.5" fontFamily="monospace">
            PIN: 2468 · WA: +62812...
          </text>
          <rect x="22" y="94" width="138" height="32" rx="6" fill="#F0F6FA" stroke="#D5E3EC" />
          <text x="30" y="108" fill="#14532D" fontSize="8.5" fontWeight="800" fontFamily="sans-serif">
            Siti Aminah, M.Pd.
          </text>
          <text x="30" y="120" fill="#64748B" fontSize="7.5" fontFamily="monospace">
            PIN: 1357 · WA: +62813...
          </text>

          {/* Right: Plotting Massal & Export */}
          <rect x="180" y="14" width="168" height="122" rx="10" fill="#FFFFFF" stroke="#D5E3EC" strokeWidth="1.5" />
          <rect x="190" y="24" width="148" height="20" rx="5" fill="#FDECE6" />
          <text x="198" y="37" fill="#9A3412" fontSize="8.5" fontWeight="800" fontFamily="sans-serif">
            PLOTTING MASSAL &amp; EKSPOR
          </text>
          <rect x="190" y="52" width="148" height="38" rx="6" fill="#F0F6FA" stroke="#BBF7D0" />
          <text x="198" y="67" fill="#14532D" fontSize="8" fontWeight="800" fontFamily="sans-serif">
            ☑ 32 Siswa Dipilih (X KC 1)
          </text>
          <text x="198" y="80" fill="#475569" fontSize="7.5" fontFamily="sans-serif">
            Pindah Guru Wali → Otomatis Sinkron
          </text>
          <rect x="190" y="98" width="71" height="26" rx="6" fill="#14532D" />
          <text x="225.5" y="114" textAnchor="middle" fill="#FFFFFF" fontSize="8" fontWeight="700" fontFamily="sans-serif">
            Unduh Excel
          </text>
          <rect x="267" y="98" width="71" height="26" rx="6" fill="#C85A32" />
          <text x="302.5" y="114" textAnchor="middle" fill="#FFFFFF" fontSize="8" fontWeight="700" fontFamily="sans-serif">
            PDF A4 Siswa
          </text>
        </svg>
      );

    case 'guru_pin_wa':
      return (
        <svg
          viewBox="0 0 360 150"
          fill="none"
          xmlns="http://www.w3.org/2000/svg"
          className={`w-full ${heightClass} rounded-xl border border-[#D5E3EC] bg-[#F0F6FA]`}
        >
          {/* Left: Login PIN Guru Wali */}
          <rect x="14" y="14" width="150" height="122" rx="10" fill="#FFFFFF" stroke="#D5E3EC" strokeWidth="1.5" />
          <rect x="24" y="24" width="130" height="22" rx="5" fill="#14532D" />
          <text x="89" y="38" textAnchor="middle" fill="#FFFFFF" fontSize="8.5" fontWeight="800" fontFamily="sans-serif">
            LOGIN PIN GURU WALI
          </text>
          <rect x="24" y="56" width="130" height="28" rx="6" fill="#F0F6FA" stroke="#14532D" />
          <text x="89" y="74" textAnchor="middle" fill="#14532D" fontSize="12" fontWeight="800" fontFamily="monospace">
            • • • •
          </text>
          <rect x="24" y="94" width="130" height="28" rx="6" fill="#DCFCE7" stroke="#BBF7D0" />
          <text x="89" y="107" textAnchor="middle" fill="#14532D" fontSize="8" fontWeight="800" fontFamily="sans-serif">
            ✓ Filter Otomatis Aktif
          </text>
          <text x="89" y="117" textAnchor="middle" fill="#14532D" fontSize="7" fontFamily="sans-serif">
            guruWaliId === Akun Login
          </text>

          {/* Right: Profil WA Aktif */}
          <rect x="176" y="14" width="170" height="122" rx="10" fill="#FFFFFF" stroke="#D5E3EC" strokeWidth="1.5" />
          <rect x="186" y="24" width="150" height="22" rx="5" fill="#DCFCE7" />
          <text x="196" y="38" fill="#14532D" fontSize="8.5" fontWeight="800" fontFamily="sans-serif">
            NOMOR WA AKTIF GURU WALI
          </text>
          <text x="188" y="60" fill="#475569" fontSize="7.5" fontWeight="700" fontFamily="sans-serif">
            Tujuan Konfirmasi WhatsApp Murid:
          </text>
          <rect x="186" y="66" width="150" height="26" rx="6" fill="#F0F6FA" stroke="#14532D" />
          <text x="196" y="83" fill="#14532D" fontSize="9.5" fontWeight="800" fontFamily="monospace">
            +6281234567890
          </text>
          <rect x="186" y="100" width="150" height="24" rx="6" fill="#14532D" />
          <text x="261" y="115" textAnchor="middle" fill="#FFFFFF" fontSize="8" fontWeight="700" fontFamily="sans-serif">
            Simpan &amp; Sinkronkan WA
          </text>
        </svg>
      );

    case 'guru_master_binaan':
      return (
        <svg
          viewBox="0 0 360 150"
          fill="none"
          xmlns="http://www.w3.org/2000/svg"
          className={`w-full ${heightClass} rounded-xl border border-[#D5E3EC] bg-[#F0F6FA]`}
        >
          {/* Left: Checklist Master Rombel Sekolah */}
          <rect x="12" y="14" width="162" height="122" rx="10" fill="#FFFFFF" stroke="#D5E3EC" strokeWidth="1.5" />
          <text x="22" y="30" fill="#14532D" fontSize="8.5" fontWeight="800" fontFamily="sans-serif">
            PILIH DARI MASTER ROMBEL
          </text>
          <rect x="22" y="38" width="142" height="24" rx="5" fill="#DCFCE7" stroke="#14532D" />
          <text x="30" y="53" fill="#14532D" fontSize="8" fontWeight="800" fontFamily="sans-serif">
            ☑ X KC 1 — Tata Kecantikan
          </text>
          <rect x="22" y="66" width="142" height="24" rx="5" fill="#DCFCE7" stroke="#14532D" />
          <text x="30" y="81" fill="#14532D" fontSize="8" fontWeight="800" fontFamily="sans-serif">
            ☑ XI KUL 2 — Kuliner
          </text>
          <rect x="22" y="98" width="142" height="26" rx="6" fill="#C85A32" />
          <text x="93" y="114" textAnchor="middle" fill="#FFFFFF" fontSize="8" fontWeight="800" fontFamily="sans-serif">
            + Tambahkan ke Binaan Saya
          </text>

          {/* Right: Daftar Binaan Saya + Lepas Non-Destruktif */}
          <rect x="184" y="14" width="164" height="122" rx="10" fill="#FFFFFF" stroke="#D5E3EC" strokeWidth="1.5" />
          <text x="194" y="30" fill="#14532D" fontSize="8.5" fontWeight="800" fontFamily="sans-serif">
            DAFTAR KELAS BINAAN SAYA
          </text>
          <rect x="194" y="38" width="144" height="44" rx="6" fill="#F0F6FA" stroke="#BBF7D0" />
          <text x="202" y="53" fill="#14532D" fontSize="9" fontWeight="800" fontFamily="sans-serif">
            01. X KC 1 (32 Siswa)
          </text>
          <rect x="202" y="60" width="128" height="16" rx="4" fill="#FDECE6" stroke="#F6C8B6" />
          <text x="266" y="71" textAnchor="middle" fill="#9A3412" fontSize="7.5" fontWeight="800" fontFamily="sans-serif">
            ✕ Lepas dari Binaan Saya
          </text>
          <rect x="194" y="88" width="144" height="38" rx="6" fill="#DCFCE7" />
          <text x="202" y="103" fill="#14532D" fontSize="7.5" fontWeight="800" fontFamily="sans-serif">
            ✓ Master Rombel Tetap Aktif
          </text>
          <text x="202" y="116" fill="#14532D" fontSize="7" fontFamily="sans-serif">
            Tetap muncul di Form Isian Murid
          </text>
        </svg>
      );

    case 'guru_analytics_followup':
      return (
        <svg
          viewBox="0 0 360 150"
          fill="none"
          xmlns="http://www.w3.org/2000/svg"
          className={`w-full ${heightClass} rounded-xl border border-[#D5E3EC] bg-[#F0F6FA]`}
        >
          {/* Left: Grafik Gaya Belajar & BMW */}
          <rect x="12" y="14" width="150" height="122" rx="10" fill="#FFFFFF" stroke="#D5E3EC" strokeWidth="1.5" />
          <text x="22" y="30" fill="#14532D" fontSize="8.5" fontWeight="800" fontFamily="sans-serif">
            GRAFIK V-A-K &amp; BMW
          </text>
          {/* Bar chart illustration */}
          <rect x="28" y="62" width="24" height="48" rx="4" fill="#14532D" />
          <rect x="64" y="76" width="24" height="34" rx="4" fill="#166534" />
          <rect x="100" y="50" width="24" height="60" rx="4" fill="#C85A32" />
          <text x="40" y="122" textAnchor="middle" fill="#475569" fontSize="7" fontWeight="700" fontFamily="sans-serif">
            Visual
          </text>
          <text x="76" y="122" textAnchor="middle" fill="#475569" fontSize="7" fontWeight="700" fontFamily="sans-serif">
            Auditori
          </text>
          <text x="112" y="122" textAnchor="middle" fill="#475569" fontSize="7" fontWeight="700" fontFamily="sans-serif">
            Kinestetik
          </text>

          {/* Right: Modal Tindak Lanjut Bagian D */}
          <rect x="172" y="14" width="176" height="122" rx="10" fill="#FFFFFF" stroke="#D5E3EC" strokeWidth="1.5" />
          <rect x="182" y="24" width="156" height="18" rx="4" fill="#DCFCE7" />
          <text x="190" y="36" fill="#14532D" fontSize="8" fontWeight="800" fontFamily="sans-serif">
            ANALISIS &amp; TINDAK LANJUT (BAGIAN D)
          </text>
          <text x="184" y="55" fill="#475569" fontSize="7.5" fontWeight="700" fontFamily="sans-serif">
            Kategori: Pendampingan Reguler / Khusus
          </text>
          <rect x="182" y="62" width="156" height="36" rx="5" fill="#F0F6FA" stroke="#D5E3EC" />
          <text x="190" y="76" fill="#1E293B" fontSize="7.5" fontFamily="sans-serif">
            &quot;Siswa memiliki cita-cita wirausaha kuliner,
          </text>
          <text x="190" y="88" fill="#1E293B" fontSize="7.5" fontFamily="sans-serif">
            perlu penguatan Bahasa Inggris &amp; modal...&quot;
          </text>
          <rect x="182" y="106" width="156" height="20" rx="5" fill="#14532D" />
          <text x="260" y="119" textAnchor="middle" fill="#FFFFFF" fontSize="8" fontWeight="700" fontFamily="sans-serif">
            ✓ Simpan Analisis Bagian D
          </text>
        </svg>
      );

    case 'guru_bundle_laporan':
      return (
        <svg
          viewBox="0 0 360 150"
          fill="none"
          xmlns="http://www.w3.org/2000/svg"
          className={`w-full ${heightClass} rounded-xl border border-[#D5E3EC] bg-[#F0F6FA]`}
        >
          <rect x="14" y="12" width="332" height="126" rx="10" fill="#FFFFFF" stroke="#D5E3EC" strokeWidth="1.5" />
          <text x="24" y="28" fill="#14532D" fontSize="8.2" fontWeight="800" fontFamily="sans-serif">
            5 TEMA PROFIL MURID &amp; BUNDEL A–D (STEMPEL SAH KEPSEK)
          </text>
          {/* 5 Theme chips */}
          {[
            { x: 24, label: 'Formal', bg: '#F1F5F9', fg: '#1E293B' },
            { x: 86, label: 'Colorful Biru', bg: '#E0F2FE', fg: '#0369A1' },
            { x: 160, label: 'Jurnal Krem', bg: '#FEF3C7', fg: '#92400E' },
            { x: 228, label: 'Loker Biru', bg: '#DBEAFE', fg: '#1E40AF' },
            { x: 290, label: 'Terracota', bg: '#FDECE6', fg: '#9A3412' },
          ].map((t) => (
            <g key={t.label} transform={`translate(${t.x}, 34)`}>
              <rect width={t.label.length > 10 ? 70 : 58} height="16" rx="4" fill={t.bg} stroke="#CBD5E1" strokeWidth="0.8" />
              <text x={t.label.length > 10 ? 35 : 29} y="10.8" textAnchor="middle" fill={t.fg} fontSize="6.5" fontWeight="800" fontFamily="sans-serif">
                {t.label}
              </text>
            </g>
          ))}

          {[
            { x: 24, code: 'COVER & SOP', desc: 'Sampul + 10 SOP', bg: '#DCFCE7', fg: '#14532D' },
            { x: 104, code: 'LAMPIRAN A–B', desc: 'Daftar & 5 Tema', bg: '#F0F6FA', fg: '#14532D' },
            { x: 184, code: 'LAMPIRAN C', desc: 'Jurnal Pertemuan', bg: '#F0F6FA', fg: '#14532D' },
            { x: 264, code: 'LAMPIRAN D', desc: '✓ Stempel Kepsek', bg: '#DCFCE7', fg: '#14532D' },
          ].map((item) => (
            <g key={item.code} transform={`translate(${item.x}, 56)`}>
              <rect width="74" height="44" rx="6" fill={item.bg} stroke="#BBF7D0" />
              <text x="37" y="19" textAnchor="middle" fill={item.fg} fontSize="7.2" fontWeight="800" fontFamily="sans-serif">
                {item.code}
              </text>
              <text x="37" y="32" textAnchor="middle" fill="#475569" fontSize="6.4" fontWeight="700" fontFamily="sans-serif">
                {item.desc}
              </text>
            </g>
          ))}
          <rect x="24" y="106" width="152" height="22" rx="6" fill="#14532D" />
          <text x="100" y="120" textAnchor="middle" fill="#FFFFFF" fontSize="7.8" fontWeight="800" fontFamily="sans-serif">
            Cetak / Simpan PDF A4
          </text>
          <rect x="184" y="106" width="154" height="22" rx="6" fill="#C85A32" />
          <text x="261" y="120" textAnchor="middle" fill="#FFFFFF" fontSize="7.8" fontWeight="800" fontFamily="sans-serif">
            Unduh File Word (.doc)
          </text>
        </svg>
      );

    case 'murid_step1_identity':
      return (
        <svg
          viewBox="0 0 360 150"
          fill="none"
          xmlns="http://www.w3.org/2000/svg"
          className={`w-full ${heightClass} rounded-xl border border-[#D5E3EC] bg-[#F0F6FA]`}
        >
          <rect x="12" y="12" width="336" height="126" rx="10" fill="#FFFFFF" stroke="#D5E3EC" strokeWidth="1.5" />
          {/* 5 Step pills bar */}
          {[1, 2, 3, 4, 5].map((num) => (
            <g key={num} transform={`translate(${22 + (num - 1) * 64}, 20)`}>
              <rect
                width="56"
                height="18"
                rx="9"
                fill={num === 1 ? '#14532D' : '#F0F6FA'}
                stroke="#D5E3EC"
              />
              <text
                x="28"
                y="12"
                textAnchor="middle"
                fill={num === 1 ? '#FFFFFF' : '#64748B'}
                fontSize="7.5"
                fontWeight="800"
                fontFamily="sans-serif"
              >
                Langkah {num}
              </text>
            </g>
          ))}

          {/* Form fields preview */}
          <rect x="22" y="48" width="152" height="34" rx="6" fill="#F0F6FA" stroke="#D5E3EC" />
          <text x="30" y="61" fill="#64748B" fontSize="7" fontWeight="700" fontFamily="sans-serif">
            KELAS / ROMBEL (MASTER SEKOLAH)
          </text>
          <text x="30" y="74" fill="#14532D" fontSize="9" fontWeight="800" fontFamily="sans-serif">
            X KC 1 — Tata Kecantikan ▾
          </text>

          <rect x="184" y="48" width="154" height="34" rx="6" fill="#DCFCE7" stroke="#14532D" strokeWidth="1.2" />
          <text x="192" y="61" fill="#14532D" fontSize="7" fontWeight="800" fontFamily="sans-serif">
            GURU WALI PEMBIMBING (AUTO) *
          </text>
          <text x="192" y="74" fill="#14532D" fontSize="9" fontWeight="800" fontFamily="sans-serif">
            Budi Santoso, S.Pd. ▾
          </text>

          <rect x="22" y="90" width="316" height="36" rx="6" fill="#F0F6FA" stroke="#D5E3EC" />
          <text x="30" y="105" fill="#1E293B" fontSize="8" fontWeight="700" fontFamily="sans-serif">
            ✓ Identitas Siswa, NIS/NISN, Tempat/Tgl Lahir, &amp; Kontak Orang Tua/Wali
          </text>
          <text x="30" y="118" fill="#14532D" fontSize="7.5" fontWeight="700" fontFamily="sans-serif">
            Otomatis terhubung ke akun Guru Wali yang dipilih saat formulir disimpan
          </text>
        </svg>
      );

    case 'murid_step23_bmw_citacita':
      return (
        <svg
          viewBox="0 0 360 150"
          fill="none"
          xmlns="http://www.w3.org/2000/svg"
          className={`w-full ${heightClass} rounded-xl border border-[#D5E3EC] bg-[#F0F6FA]`}
        >
          <rect x="12" y="12" width="336" height="126" rx="10" fill="#FFFFFF" stroke="#D5E3EC" strokeWidth="1.5" />
          {/* Gaya Belajar & BMW chips */}
          <rect x="22" y="20" width="98" height="24" rx="6" fill="#DCFCE7" stroke="#14532D" />
          <text x="71" y="35" textAnchor="middle" fill="#14532D" fontSize="8" fontWeight="800" fontFamily="sans-serif">
            ✓ Gaya Belajar: Visual
          </text>
          <rect x="128" y="20" width="210" height="24" rx="6" fill="#FDECE6" stroke="#C85A32" />
          <text x="233" y="35" textAnchor="middle" fill="#9A3412" fontSize="8" fontWeight="800" fontFamily="sans-serif">
            ✓ Rencana BMW: Wirausaha / Kuliah / Bekerja
          </text>

          {/* Cita-Cita yang Ingin Diraih Textarea */}
          <rect x="22" y="52" width="316" height="44" rx="6" fill="#F0F6FA" stroke="#14532D" strokeWidth="1.3" />
          <text x="30" y="66" fill="#14532D" fontSize="8" fontWeight="800" fontFamily="sans-serif">
            CITA-CITA YANG INGIN DIRAIH (TAB 3 — POTENSI &amp; BMW):
          </text>
          <text x="30" y="80" fill="#1E293B" fontSize="8" fontFamily="sans-serif">
            &quot;Menjadi pengusaha kuliner dan membuka studio kreatif mandiri...&quot;
          </text>

          {/* Hambatan Cita-Cita */}
          <rect x="22" y="102" width="316" height="26" rx="6" fill="#FFFFFF" stroke="#D5E3EC" />
          <text x="30" y="118" fill="#475569" fontSize="8" fontWeight="700" fontFamily="sans-serif">
            Hambatan Cita-Cita: Akademik · Keluarga · Finansial · Lainnya
          </text>
        </svg>
      );

    case 'murid_step45_reflection_photo':
      return (
        <svg
          viewBox="0 0 360 150"
          fill="none"
          xmlns="http://www.w3.org/2000/svg"
          className={`w-full ${heightClass} rounded-xl border border-[#D5E3EC] bg-[#F0F6FA]`}
        >
          {/* Left: Skala Sosial Emosional */}
          <rect x="12" y="14" width="200" height="122" rx="10" fill="#FFFFFF" stroke="#D5E3EC" strokeWidth="1.5" />
          <text x="22" y="30" fill="#14532D" fontSize="8.5" fontWeight="800" fontFamily="sans-serif">
            REFLEKSI SOSIAL-EMOSIONAL
          </text>
          <rect x="22" y="38" width="180" height="20" rx="4" fill="#DCFCE7" />
          <text x="30" y="51" fill="#14532D" fontSize="7.5" fontWeight="700" fontFamily="sans-serif">
            Disiplin &amp; Tanggung Jawab: Sangat Sesuai
          </text>
          <rect x="22" y="62" width="180" height="20" rx="4" fill="#DCFCE7" />
          <text x="30" y="75" fill="#14532D" fontSize="7.5" fontWeight="700" fontFamily="sans-serif">
            Kerjasama &amp; Empati: Sangat Sesuai
          </text>
          <rect x="22" y="88" width="180" height="36" rx="5" fill="#F0F6FA" stroke="#D5E3EC" />
          <text x="30" y="102" fill="#1E293B" fontSize="7.5" fontWeight="700" fontFamily="sans-serif">
            Target &amp; Harapan Semester Ini:
          </text>
          <text x="30" y="115" fill="#475569" fontSize="7" fontFamily="sans-serif">
            &quot;Lebih mahir praktik kejuruan &amp; aktif...&quot;
          </text>

          {/* Right: Pas Foto 3x4 & Simpan */}
          <rect x="222" y="14" width="126" height="122" rx="10" fill="#FFFFFF" stroke="#D5E3EC" strokeWidth="1.5" />
          <rect x="255" y="24" width="60" height="68" rx="6" fill="#F0F6FA" stroke="#14532D" strokeDasharray="3 2" />
          <circle cx="285" cy="48" r="10" fill="#BBF7D0" />
          <path d="M269 78C269 69 301 69 301 78" fill="#14532D" />
          <text x="285" y="88" textAnchor="middle" fill="#14532D" fontSize="6.5" fontWeight="700" fontFamily="sans-serif">
            PAS FOTO 3x4
          </text>
          <rect x="232" y="100" width="106" height="26" rx="6" fill="#14532D" />
          <text x="285" y="116" textAnchor="middle" fill="#FFFFFF" fontSize="8" fontWeight="800" fontFamily="sans-serif">
            Simpan &amp; Buat Bukti
          </text>
        </svg>
      );

    case 'murid_receipt_pdf_wa':
      return (
        <svg
          viewBox="0 0 360 150"
          fill="none"
          xmlns="http://www.w3.org/2000/svg"
          className={`w-full ${heightClass} rounded-xl border border-[#D5E3EC] bg-[#F0F6FA]`}
        >
          {/* Left: Mini A4 Bukti Pengisian Card with Framed Photo */}
          <rect x="14" y="12" width="112" height="126" rx="6" fill="#FFFFFF" stroke="#14532D" strokeWidth="1.5" />
          <rect x="22" y="20" width="96" height="12" rx="2" fill="#14532D" />
          <text x="70" y="29" textAnchor="middle" fill="#FFFFFF" fontSize="6" fontWeight="800" fontFamily="sans-serif">
            KOP 5 BARIS / TEMA A4
          </text>
          <rect x="22" y="38" width="64" height="8" rx="2" fill="#DCFCE7" />
          {/* Framed Photo */}
          <rect x="90" y="38" width="28" height="34" rx="4" fill="#F0F6FA" stroke="#14532D" strokeWidth="1.2" />
          <circle cx="104" cy="49" r="5" fill="#14532D" opacity="0.25" />
          <path d="M95 67C95 61 113 61 113 67" fill="#14532D" opacity="0.45" />
          <rect x="22" y="50" width="64" height="6" rx="2" fill="#E2E8F0" />
          <rect x="22" y="60" width="64" height="6" rx="2" fill="#E2E8F0" />
          <rect x="22" y="76" width="96" height="18" rx="3" fill="#F0F6FA" stroke="#BBF7D0" />
          <text x="28" y="88" fill="#14532D" fontSize="6.5" fontWeight="800" fontFamily="sans-serif">
            Cita-Cita &amp; Rencana BMW
          </text>
          <rect x="22" y="98" width="96" height="18" rx="3" fill="#FDECE6" />
          <text x="28" y="110" fill="#9A3412" fontSize="6.5" fontWeight="800" fontFamily="sans-serif">
            Refleksi &amp; Tanda Tangan
          </text>

          {/* Right: 5 Pilihan Tema + Unduh PDF A4 & Kirim WA */}
          <rect x="136" y="12" width="212" height="126" rx="10" fill="#FFFFFF" stroke="#D5E3EC" strokeWidth="1.5" />
          <text x="148" y="29" fill="#14532D" fontSize="8.5" fontWeight="800" fontFamily="sans-serif">
            5 PILIHAN TEMA BUKTI PENGISIAN A4
          </text>
          {[
            { x: 148, bg: '#F1F5F9', b: '#94A3B8', t: 'Formal' },
            { x: 186, bg: '#E0F2FE', b: '#0284C7', t: 'Biru' },
            { x: 218, bg: '#FEF3C7', b: '#D97706', t: 'Krem' },
            { x: 252, bg: '#DBEAFE', b: '#1D4ED8', t: 'Loker' },
            { x: 288, bg: '#FDECE6', b: '#C85A32', t: 'Kolase' },
          ].map((c) => (
            <g key={c.t} transform={`translate(${c.x}, 35)`}>
              <rect width={c.t === 'Formal' ? 35 : c.t === 'Kolase' ? 42 : 30} height="15" rx="4" fill={c.bg} stroke={c.b} strokeWidth="0.9" />
              <text x={c.t === 'Formal' ? 17.5 : c.t === 'Kolase' ? 21 : 15} y="10" textAnchor="middle" fill="#1E293B" fontSize="6.2" fontWeight="800" fontFamily="sans-serif">
                {c.t}
              </text>
            </g>
          ))}
          <rect x="148" y="58" width="188" height="28" rx="7" fill="#C85A32" />
          <text x="242" y="75" textAnchor="middle" fill="#FFFFFF" fontSize="8.2" fontWeight="800" fontFamily="sans-serif">
            ⬇ Unduh Bukti Pengisian (PDF A4)
          </text>
          <rect x="148" y="94" width="188" height="28" rx="7" fill="#14532D" />
          <text x="242" y="111" textAnchor="middle" fill="#FFFFFF" fontSize="8.2" fontWeight="800" fontFamily="sans-serif">
            💬 Kirim Konfirmasi via WhatsApp
          </text>
        </svg>
      );

    case 'supervisi_access':
      return (
        <svg
          viewBox="0 0 360 150"
          fill="none"
          xmlns="http://www.w3.org/2000/svg"
          className={`w-full ${heightClass} rounded-xl border border-[#D5E3EC] bg-[#F0F6FA]`}
        >
          <rect x="14" y="14" width="160" height="122" rx="10" fill="#FFFFFF" stroke="#D5E3EC" strokeWidth="1.5" />
          <rect x="24" y="24" width="140" height="20" rx="5" fill="#14532D" />
          <text x="94" y="37" textAnchor="middle" fill="#FFFFFF" fontSize="8" fontWeight="800" fontFamily="sans-serif">
            MODE SUPERVISI KEPSEK
          </text>
          <text x="24" y="58" fill="#475569" fontSize="7.2" fontWeight="700" fontFamily="sans-serif">
            PIN Supervisi / PIN Admin:
          </text>
          <rect x="24" y="64" width="140" height="24" rx="5" fill="#F0F6FA" stroke="#14532D" />
          <text x="94" y="80" textAnchor="middle" fill="#14532D" fontSize="11" fontWeight="800" fontFamily="monospace">
            • • • • • •
          </text>
          <rect x="24" y="96" width="140" height="28" rx="6" fill="#C85A32" />
          <text x="94" y="113" textAnchor="middle" fill="#FFFFFF" fontSize="7.8" fontWeight="800" fontFamily="sans-serif">
            Masuk Mode Supervisi
          </text>

          <rect x="184" y="14" width="162" height="122" rx="10" fill="#FFFFFF" stroke="#BBF7D0" strokeWidth="1.5" />
          <rect x="194" y="24" width="142" height="22" rx="5" fill="#DCFCE7" />
          <text x="265" y="38" textAnchor="middle" fill="#14532D" fontSize="7.8" fontWeight="800" fontFamily="sans-serif">
            PERLINDUNGAN READ-ONLY
          </text>
          <text x="196" y="62" fill="#1E293B" fontSize="7.5" fontWeight="700" fontFamily="sans-serif">
            ✓ Data Murid Tidak Dapat Diubah
          </text>
          <text x="196" y="78" fill="#1E293B" fontSize="7.5" fontWeight="700" fontFamily="sans-serif">
            ✓ Log Guru Wali Tetap Utuh
          </text>
          <text x="196" y="94" fill="#C85A32" fontSize="7.5" fontWeight="700" fontFamily="sans-serif">
            ✓ Fokus Pengawasan &amp; Pengesahan
          </text>
          <text x="196" y="116" fill="#64748B" fontSize="6.8" fontFamily="sans-serif">
            Akses via Admin / Tombol Beranda
          </text>
        </svg>
      );

    case 'supervisi_kpi_stats':
      return (
        <svg
          viewBox="0 0 360 150"
          fill="none"
          xmlns="http://www.w3.org/2000/svg"
          className={`w-full ${heightClass} rounded-xl border border-[#D5E3EC] bg-[#F0F6FA]`}
        >
          <rect x="12" y="12" width="336" height="126" rx="10" fill="#FFFFFF" stroke="#D5E3EC" strokeWidth="1.5" />
          {/* 4 Mini KPI Cards */}
          {[
            { x: 22, label: 'Guru & Rombel', val: '18 / 24', bg: '#F0F6FA', fg: '#14532D' },
            { x: 102, label: 'Asesmen', val: '94%', bg: '#F0F6FA', fg: '#14532D' },
            { x: 182, label: 'Sesi Log', val: '142', bg: '#FDECE6', fg: '#C85A32' },
            { x: 262, label: 'Disahkan', val: '15/18', bg: '#DCFCE7', fg: '#14532D' },
          ].map((k) => (
            <g key={k.label} transform={`translate(${k.x}, 20)`}>
              <rect width="74" height="42" rx="6" fill={k.bg} stroke="#D5E3EC" />
              <text x="7" y="14" fill="#475569" fontSize="6.3" fontWeight="700" fontFamily="sans-serif">
                {k.label}
              </text>
              <text x="7" y="32" fill={k.fg} fontSize="11" fontWeight="900" fontFamily="monospace">
                {k.val}
              </text>
            </g>
          ))}
          {/* Table preview */}
          <rect x="22" y="70" width="314" height="18" rx="4" fill="#14532D" />
          <text x="30" y="82" fill="#FFFFFF" fontSize="7" fontWeight="800" fontFamily="sans-serif">
            GURU WALI · ROMBEL · MURID · SESI · STATUS LAPORAN
          </text>
          <rect x="22" y="92" width="314" height="18" rx="4" fill="#F8FAFC" stroke="#E2E8F0" />
          <text x="30" y="104" fill="#14532D" fontSize="7" fontWeight="700" fontFamily="sans-serif">
            Budi Santoso, S.Pd. · X KC 1 · 32 Murid · 12 Sesi · Menunggu Pengesahan
          </text>
          <rect x="22" y="114" width="314" height="18" rx="4" fill="#DCFCE7" stroke="#BBF7D0" />
          <text x="30" y="126" fill="#14532D" fontSize="7" fontWeight="700" fontFamily="sans-serif">
            Siti Aminah, M.Pd. · XI KUL 2 · 30 Murid · 15 Sesi · ✓ Disahkan Kepsek
          </text>
        </svg>
      );

    case 'supervisi_review_approve':
      return (
        <svg
          viewBox="0 0 360 150"
          fill="none"
          xmlns="http://www.w3.org/2000/svg"
          className={`w-full ${heightClass} rounded-xl border border-[#D5E3EC] bg-[#F0F6FA]`}
        >
          <rect x="14" y="12" width="332" height="126" rx="10" fill="#FFFFFF" stroke="#D5E3EC" strokeWidth="1.5" />
          <rect x="24" y="20" width="150" height="58" rx="6" fill="#F0F6FA" stroke="#D5E3EC" />
          <text x="32" y="34" fill="#14532D" fontSize="7.5" fontWeight="800" fontFamily="sans-serif">
            TINJAUAN LAMPIRAN C &amp; D
          </text>
          <text x="32" y="48" fill="#475569" fontSize="7" fontFamily="sans-serif">
            • Log Pertemuan &amp; Kehadiran
          </text>
          <text x="32" y="60" fill="#475569" fontSize="7" fontFamily="sans-serif">
            • Temuan &amp; Rekomendasi Guru Wali
          </text>

          <rect x="182" y="20" width="154" height="58" rx="6" fill="#DCFCE7" stroke="#14532D" strokeWidth="1.2" />
          <text x="190" y="34" fill="#14532D" fontSize="7.5" fontWeight="900" fontFamily="sans-serif">
            STEMPEL PENGESAHAN KEPSEK
          </text>
          <text x="190" y="48" fill="#166534" fontSize="6.8" fontFamily="sans-serif">
            Telah diperiksa &amp; disahkan tgl ...
          </text>
          <text x="190" y="60" fill="#14532D" fontSize="6.8" fontWeight="700" fontFamily="sans-serif">
            Otomatis Tercetak di Bundel A–D
          </text>

          <rect x="24" y="84" width="312" height="22" rx="5" fill="#F8FAFC" stroke="#CBD5E1" />
          <text x="32" y="98" fill="#334155" fontSize="7" fontFamily="sans-serif">
            Catatan Supervisi: &quot;Pendampingan sangat baik, lanjutkan koordinasi BK...&quot;
          </text>
          <rect x="24" y="111" width="312" height="20" rx="6" fill="#14532D" />
          <text x="180" y="124" textAnchor="middle" fill="#FFFFFF" fontSize="8" fontWeight="800" fontFamily="sans-serif">
            ✓ Sahkan Laporan Semester Ini (Digital)
          </text>
        </svg>
      );

    case 'supervisi_recap_pdf':
      return (
        <svg
          viewBox="0 0 360 150"
          fill="none"
          xmlns="http://www.w3.org/2000/svg"
          className={`w-full ${heightClass} rounded-xl border border-[#D5E3EC] bg-[#F0F6FA]`}
        >
          <rect x="14" y="12" width="114" height="126" rx="6" fill="#FFFFFF" stroke="#14532D" strokeWidth="1.5" />
          <text x="71" y="26" textAnchor="middle" fill="#14532D" fontSize="6.8" fontWeight="800" fontFamily="sans-serif">
            KOP RESMI 5 BARIS
          </text>
          <line x1="22" y1="31" x2="120" y2="31" stroke="#14532D" strokeWidth="1.4" />
          <rect x="22" y="37" width="96" height="14" rx="2" fill="#F0F6FA" />
          <text x="70" y="46.5" textAnchor="middle" fill="#14532D" fontSize="6" fontWeight="800" fontFamily="sans-serif">
            REKAP SUPERVISI A4
          </text>
          <rect x="22" y="56" width="96" height="44" rx="3" fill="#F8FAFC" stroke="#CBD5E1" />
          <line x1="22" y1="70" x2="118" y2="70" stroke="#CBD5E1" />
          <line x1="22" y1="84" x2="118" y2="84" stroke="#CBD5E1" />
          <text x="74" y="124" fill="#14532D" fontSize="6" fontWeight="700" fontFamily="sans-serif">
            TTD Kepala Sekolah
          </text>

          <rect x="140" y="14" width="206" height="122" rx="10" fill="#FFFFFF" stroke="#D5E3EC" strokeWidth="1.5" />
          <text x="152" y="34" fill="#14532D" fontSize="8.5" fontWeight="800" fontFamily="sans-serif">
            ARSIP SUPERVISI SEKOLAH (A4)
          </text>
          <text x="152" y="49" fill="#475569" fontSize="7.2" fontFamily="sans-serif">
            Permendikdasmen No. 11 Tahun 2025
          </text>
          <rect x="152" y="60" width="182" height="28" rx="7" fill="#C85A32" />
          <text x="243" y="77" textAnchor="middle" fill="#FFFFFF" fontSize="7.8" fontWeight="800" fontFamily="sans-serif">
            🖨 Cetak Rekap Supervisi (PDF A4)
          </text>
          <rect x="152" y="95" width="182" height="28" rx="7" fill="#14532D" />
          <text x="243" y="112" textAnchor="middle" fill="#FFFFFF" fontSize="7.8" fontWeight="800" fontFamily="sans-serif">
            👁 Pratinjau Bundel PDF / Word Guru
          </text>
        </svg>
      );
  }
}

/**
 * Dedicated 1-Page A4 Colourful Cover Page (Halaman Sampul Colourful) for the Universal Guidebook PDF (No School Kop)
 */
function GuideA4CoverPage({
  scopeLabel,
  totalPages,
}: {
  scopeLabel?: string;
  totalPages: number;
}) {
  return (
    <div
      data-guide-a4-page="true"
      style={{
        width: '794px',
        height: '1123px',
        background: 'linear-gradient(160deg, #E0F2FE 0%, #F0FDF4 38%, #FFFBEB 72%, #FFEDD5 100%)',
        color: '#0F291E',
        padding: '0px',
        boxSizing: 'border-box',
        display: 'flex',
        flexDirection: 'column',
        justifyContent: 'space-between',
        fontFamily: '"Plus Jakarta Sans", ui-sans-serif, system-ui, sans-serif',
        overflow: 'hidden',
        pageBreakAfter: 'always',
        breakAfter: 'page',
        position: 'relative',
      }}
    >
      {/* Top Colourful Decorative Wave & Geometric SVG Header */}
      <div style={{ position: 'relative', width: '794px', height: '108px', flexShrink: 0 }}>
        <svg
          width="794"
          height="108"
          viewBox="0 0 794 108"
          fill="none"
          xmlns="http://www.w3.org/2000/svg"
          style={{ display: 'block' }}
        >
          <defs>
            <linearGradient id="coverTopGrad" x1="0" y1="0" x2="794" y2="90" gradientUnits="userSpaceOnUse">
              <stop offset="0%" stopColor="#14532D" />
              <stop offset="36%" stopColor="#0369A1" />
              <stop offset="72%" stopColor="#D97706" />
              <stop offset="100%" stopColor="#C85A32" />
            </linearGradient>
            <linearGradient id="coverGoldRibbon" x1="0" y1="0" x2="794" y2="0" gradientUnits="userSpaceOnUse">
              <stop offset="0%" stopColor="#22C55E" />
              <stop offset="35%" stopColor="#38BDF8" />
              <stop offset="70%" stopColor="#FBBF24" />
              <stop offset="100%" stopColor="#FB923C" />
            </linearGradient>
          </defs>
          {/* Base Wave */}
          <path
            d="M0 0H794V74C670 104 530 50 397 78C264 106 125 66 0 88V0Z"
            fill="url(#coverTopGrad)"
          />
          {/* Accent Ribbon */}
          <path
            d="M0 76C125 54 264 96 397 68C530 40 670 94 794 64V78C670 108 530 54 397 82C264 110 125 70 0 92V76Z"
            fill="url(#coverGoldRibbon)"
            opacity="0.92"
          />
          {/* Decorative Circles & Sparkles */}
          <circle cx="58" cy="34" r="22" fill="#FFFFFF" opacity="0.12" />
          <circle cx="96" cy="22" r="10" fill="#FDE047" opacity="0.35" />
          <circle cx="728" cy="32" r="26" fill="#FFFFFF" opacity="0.14" />
          <circle cx="684" cy="24" r="11" fill="#38BDF8" opacity="0.35" />
          <circle cx="400" cy="24" r="16" fill="#FFFFFF" opacity="0.1" />
          <path
            d="M158 22L161 30L169 33L161 36L158 44L155 36L147 33L155 30L158 22Z"
            fill="#FDE047"
            opacity="0.75"
          />
          <path
            d="M632 18L635 25L642 28L635 31L632 38L629 31L622 28L629 25L632 18Z"
            fill="#FEF08A"
            opacity="0.75"
          />
        </svg>

        {/* Top Header Floating Pill Strip */}
        <div
          style={{
            position: 'absolute',
            top: '18px',
            left: '38px',
            right: '38px',
            display: 'flex',
            alignItems: 'center',
            justifyContent: 'space-between',
          }}
        >
          <div
            style={{
              display: 'inline-flex',
              alignItems: 'center',
              gap: '8px',
              backgroundColor: 'rgba(255, 255, 255, 0.94)',
              padding: '5px 14px',
              borderRadius: '999px',
              boxShadow: '0 4px 12px rgba(15, 23, 42, 0.12)',
            }}
          >
            <span
              style={{
                width: '8px',
                height: '8px',
                borderRadius: '50%',
                backgroundColor: '#16A34A',
                display: 'inline-block',
              }}
            />
            <span
              style={{
                fontSize: '9.5px',
                fontWeight: 900,
                letterSpacing: '0.07em',
                color: '#14532D',
                textTransform: 'uppercase',
              }}
            >
              DOKUMEN PANDUAN RESMI APLIKASI · EDISI UNIVERSAL SEKOLAH
            </span>
          </div>

          <div
            style={{
              backgroundColor: '#FEF3C7',
              border: '1.5px solid #F59E0B',
              color: '#92400E',
              fontSize: '9.5px',
              fontWeight: 900,
              padding: '4px 12px',
              borderRadius: '999px',
              letterSpacing: '0.05em',
              boxShadow: '0 4px 10px rgba(245, 158, 11, 0.2)',
            }}
          >
            STANDAR CETAK A4
          </div>
        </div>
      </div>

      {/* Main Content Card Container */}
      <div
        style={{
          flex: 1,
          margin: '0 34px 14px 34px',
          backgroundColor: 'rgba(255, 255, 255, 0.92)',
          border: '2px solid #BAE6FD',
          borderRadius: '26px',
          padding: '20px 30px 20px 30px',
          display: 'flex',
          flexDirection: 'column',
          justifyContent: 'space-between',
          boxShadow: '0 14px 34px rgba(3, 105, 161, 0.09)',
          position: 'relative',
          overflow: 'hidden',
        }}
      >
        {/* Decorative Corner Soft Colour Blobs */}
        <div
          style={{
            position: 'absolute',
            top: '-36px',
            left: '-36px',
            width: '140px',
            height: '140px',
            borderRadius: '50%',
            background: 'radial-gradient(circle, rgba(56,189,248,0.22) 0%, rgba(56,189,248,0) 72%)',
            pointerEvents: 'none',
          }}
        />
        <div
          style={{
            position: 'absolute',
            top: '-30px',
            right: '-30px',
            width: '150px',
            height: '150px',
            borderRadius: '50%',
            background: 'radial-gradient(circle, rgba(251,191,36,0.24) 0%, rgba(251,191,36,0) 72%)',
            pointerEvents: 'none',
          }}
        />

        {/* Hero Logo + Colourful Title Block */}
        <div style={{ textAlign: 'center', position: 'relative' }}>
          {/* Official Large App Logo Centered with Soft Colourful Halo */}
          <div
            style={{
              display: 'flex',
              justifyContent: 'center',
              alignItems: 'center',
              marginBottom: '10px',
            }}
          >
            <div
              style={{
                position: 'relative',
                display: 'inline-flex',
                alignItems: 'center',
                justifyContent: 'center',
                padding: '6px 18px',
                borderRadius: '999px',
                background:
                  'radial-gradient(circle, rgba(224,242,254,0.85) 0%, rgba(254,249,195,0.55) 52%, rgba(255,255,255,0) 75%)',
              }}
            >
              <CanvasTransparentLogo
                src="/logo-siapa-diriku.png"
                alt="Logo Resmi SIAPA DIRIKU?"
                style={{
                  height: '188px',
                  width: 'auto',
                  objectFit: 'contain',
                  display: 'block',
                  padding: '4px',
                }}
              />
            </div>
          </div>

          {/* Multi-Colour Accent Bar Above Title */}
          <div
            style={{
              width: '190px',
              height: '5px',
              margin: '0 auto 10px auto',
              borderRadius: '999px',
              background: 'linear-gradient(90deg, #14532D 0%, #0284C7 35%, #F59E0B 68%, #C85A32 100%)',
            }}
          />

          {/* Main Book Title */}
          <div
            style={{
              fontSize: '21px',
              fontWeight: 900,
              color: '#0F172A',
              letterSpacing: '-0.01em',
              lineHeight: 1.22,
              textTransform: 'uppercase',
            }}
          >
            BUKU PANDUAN PENGGUNAAN &amp; KONFIGURASI APLIKASI
          </div>

          {/* Vibrant Gradient Subtitle Banner */}
          <div
            style={{
              marginTop: '8px',
              display: 'inline-block',
              background: 'linear-gradient(90deg, #14532D 0%, #0369A1 50%, #C85A32 100%)',
              color: '#FFFFFF',
              fontSize: '12.5px',
              fontWeight: 800,
              padding: '6px 20px',
              borderRadius: '999px',
              letterSpacing: '0.01em',
              boxShadow: '0 4px 12px rgba(3, 105, 161, 0.18)',
            }}
          >
            SIAPA DIRIKU? — Sistem Informasi Asesmen &amp; Profil Diagnostik Murid
          </div>

          <div
            style={{
              fontSize: '10.2px',
              color: '#334155',
              fontWeight: 500,
              marginTop: '8px',
              maxWidth: '590px',
              marginLeft: 'auto',
              marginRight: 'auto',
              lineHeight: 1.45,
            }}
          >
            Panduan visual interaktif langkah demi langkah untuk mengelola Master Rombel Sekolah,
            pemetaan bimbingan Guru Wali, serta pengisian asesmen diagnostik holistik peserta didik.
          </div>

          {scopeLabel && (
            <div
              style={{
                marginTop: '8px',
                display: 'inline-block',
                background: 'linear-gradient(90deg, #FEF3C7 0%, #FFEDD5 100%)',
                border: '1.5px solid #F59E0B',
                color: '#9A3412',
                fontSize: '9.8px',
                fontWeight: 900,
                padding: '4px 14px',
                borderRadius: '999px',
              }}
            >
              EDISI MODUL KHUSUS: {scopeLabel.toUpperCase()}
            </div>
          )}
        </div>

        {/* Visual Ecosystem Flow Diagram in a Colourful Frame */}
        <div
          style={{
            marginTop: '10px',
            marginBottom: '10px',
            padding: '8px 10px',
            borderRadius: '16px',
            background: 'linear-gradient(90deg, #F0FDF4 0%, #F0F9FF 50%, #FFF7ED 100%)',
            border: '1.5px solid #BAE6FD',
          }}
        >
          <GuideEcosystemFlowSvg />
        </div>

        {/* 4 Colourful User Role Cards */}
        <div>
          <div
            style={{
              fontSize: '10px',
              fontWeight: 900,
              color: '#0369A1',
              textTransform: 'uppercase',
              letterSpacing: '0.07em',
              marginBottom: '8px',
              textAlign: 'center',
            }}
          >
            4 PERAN UTAMA DALAM EKOSISTEM PENDAMPINGAN &ldquo;SIAPA DIRIKU?&rdquo;
          </div>

          <div
            style={{
              display: 'grid',
              gridTemplateColumns: '1fr 1fr',
              gap: '10px',
            }}
          >
            {/* Card 1: Administrator Sekolah (Emerald Green Theme) */}
            <div
              style={{
                background: 'linear-gradient(180deg, #ECFDF5 0%, #FFFFFF 100%)',
                border: '1.5px solid #86EFAC',
                borderRadius: '14px',
                overflow: 'hidden',
                boxShadow: '0 4px 10px rgba(20, 83, 45, 0.06)',
              }}
            >
              <div
                style={{
                  background: 'linear-gradient(90deg, #14532D 0%, #16A34A 100%)',
                  color: '#FFFFFF',
                  padding: '6px 11px',
                  fontSize: '8.5px',
                  fontWeight: 900,
                  letterSpacing: '0.04em',
                  display: 'flex',
                  alignItems: 'center',
                  justifyContent: 'space-between',
                }}
              >
                <span>1. ADMINISTRATOR SEKOLAH</span>
                <span
                  style={{
                    backgroundColor: '#DCFCE7',
                    color: '#14532D',
                    padding: '1px 6px',
                    borderRadius: '999px',
                    fontSize: '7.2px',
                    fontWeight: 900,
                  }}
                >
                  MASTER
                </span>
              </div>
              <div style={{ padding: '8px 11px' }}>
                <div style={{ fontSize: '8.4px', color: '#334155', lineHeight: 1.42 }}>
                  Mengatur Logo Transparan Otomatis, Kop 5 Baris (termasuk Laman &amp; Pos-el), Tahun Ajaran, Master Rombel, Akun Guru Wali, dan PIN Supervisi.
                </div>
              </div>
            </div>

            {/* Card 2: Peserta Didik (Royal Sky Blue Theme) */}
            <div
              style={{
                background: 'linear-gradient(180deg, #F0F9FF 0%, #FFFFFF 100%)',
                border: '1.5px solid #7DD3FC',
                borderRadius: '14px',
                overflow: 'hidden',
                boxShadow: '0 4px 10px rgba(3, 105, 161, 0.07)',
              }}
            >
              <div
                style={{
                  background: 'linear-gradient(90deg, #0369A1 0%, #0284C7 100%)',
                  color: '#FFFFFF',
                  padding: '6px 11px',
                  fontSize: '8.5px',
                  fontWeight: 900,
                  letterSpacing: '0.04em',
                  display: 'flex',
                  alignItems: 'center',
                  justifyContent: 'space-between',
                }}
              >
                <span>2. PESERTA DIDIK (MURID)</span>
                <span
                  style={{
                    backgroundColor: '#E0F2FE',
                    color: '#0369A1',
                    padding: '1px 6px',
                    borderRadius: '999px',
                    fontSize: '7.2px',
                    fontWeight: 900,
                  }}
                >
                  5 LANGKAH
                </span>
              </div>
              <div style={{ padding: '8px 11px' }}>
                <div style={{ fontSize: '8.4px', color: '#334155', lineHeight: 1.42 }}>
                  Mengisi profil, gaya belajar, BMW &amp; refleksi sosial-emosional, mengunggah pas foto berbingkai rapi, serta mengunduh 5 Tema Bukti PDF A4.
                </div>
              </div>
            </div>

            {/* Card 3: Guru Wali (Terracotta & Amber Theme) */}
            <div
              style={{
                background: 'linear-gradient(180deg, #FFF7ED 0%, #FFFFFF 100%)',
                border: '1.5px solid #FDBA74',
                borderRadius: '14px',
                overflow: 'hidden',
                boxShadow: '0 4px 10px rgba(200, 90, 50, 0.07)',
              }}
            >
              <div
                style={{
                  background: 'linear-gradient(90deg, #C85A32 0%, #F59E0B 100%)',
                  color: '#FFFFFF',
                  padding: '6px 11px',
                  fontSize: '8.5px',
                  fontWeight: 900,
                  letterSpacing: '0.04em',
                  display: 'flex',
                  alignItems: 'center',
                  justifyContent: 'space-between',
                }}
              >
                <span>3. GURU WALI PEMBIMBING</span>
                <span
                  style={{
                    backgroundColor: '#FEF3C7',
                    color: '#9A3412',
                    padding: '1px 6px',
                    borderRadius: '999px',
                    fontSize: '7.2px',
                    fontWeight: 900,
                  }}
                >
                  PENDAMPING
                </span>
              </div>
              <div style={{ padding: '8px 11px' }}>
                <div style={{ fontSize: '8.4px', color: '#334155', lineHeight: 1.42 }}>
                  Memilih rombel binaan Master, menganalisis grafik V-A-K/BMW, mencetak 5 Tema Profil Murid, mengisi Jurnal C–D, &amp; Bundel PDF/Word A–D.
                </div>
              </div>
            </div>

            {/* Card 4: Kepala Sekolah / Supervisi (Deep Forest & Gold Theme) */}
            <div
              style={{
                background: 'linear-gradient(180deg, #FEFCE8 0%, #FFFFFF 100%)',
                border: '1.5px solid #FCD34D',
                borderRadius: '14px',
                overflow: 'hidden',
                boxShadow: '0 4px 10px rgba(202, 138, 4, 0.08)',
              }}
            >
              <div
                style={{
                  background: 'linear-gradient(90deg, #0F291E 0%, #14532D 100%)',
                  color: '#FFFFFF',
                  padding: '6px 11px',
                  fontSize: '8.5px',
                  fontWeight: 900,
                  letterSpacing: '0.04em',
                  display: 'flex',
                  alignItems: 'center',
                  justifyContent: 'space-between',
                }}
              >
                <span>4. KEPALA SEKOLAH / WAKA</span>
                <span
                  style={{
                    backgroundColor: '#FEF3C7',
                    color: '#92400E',
                    padding: '1px 6px',
                    borderRadius: '999px',
                    fontSize: '7.2px',
                    fontWeight: 900,
                  }}
                >
                  SUPERVISI
                </span>
              </div>
              <div style={{ padding: '8px 11px' }}>
                <div style={{ fontSize: '8.4px', color: '#334155', lineHeight: 1.42 }}>
                  Memantau statistik bimbingan read-only, memberi catatan supervisi, mengesahkan laporan Lampiran D (stempel digital), &amp; cetak Rekap A4.
                </div>
              </div>
            </div>
          </div>
        </div>

        {/* Cover Bottom Colourful Ribbon Banner */}
        <div
          style={{
            marginTop: '12px',
            background: 'linear-gradient(90deg, #ECFDF5 0%, #E0F2FE 52%, #FEF3C7 100%)',
            border: '1.5px solid #7DD3FC',
            borderRadius: '14px',
            padding: '9px 16px',
            display: 'flex',
            alignItems: 'center',
            justifyContent: 'space-between',
          }}
        >
          <div style={{ display: 'flex', alignItems: 'center', gap: '10px' }}>
            <CanvasTransparentLogo
              src="/logo-siapa-diriku.png"
              alt="Logo Mini SIAPA DIRIKU?"
              style={{
                height: '32px',
                width: 'auto',
                objectFit: 'contain',
                padding: '1px',
              }}
            />
            <div>
              <div style={{ fontSize: '10px', fontWeight: 900, color: '#14532D' }}>
                Dikembangkan untuk Mendukung Layanan Pendampingan Guru Wali
              </div>
              <div style={{ fontSize: '8.5px', fontWeight: 700, color: '#0369A1' }}>
                SIAPA DIRIKU? — Kenali Diri, Raih Masa Depan · Edisi Colourful A4
              </div>
            </div>
          </div>
          <div
            style={{
              fontSize: '9px',
              fontWeight: 900,
              color: '#FFFFFF',
              background: 'linear-gradient(90deg, #14532D 0%, #0369A1 100%)',
              padding: '4.5px 12px',
              borderRadius: '999px',
            }}
          >
            Sampul · Hal. 1 dari {totalPages}
          </div>
        </div>
      </div>

      {/* Bottom Multi-Colour Accent Bar */}
      <div
        style={{
          height: '12px',
          width: '100%',
          background:
            'linear-gradient(90deg, #14532D 0%, #16A34A 25%, #0284C7 50%, #F59E0B 75%, #C85A32 100%)',
          flexShrink: 0,
        }}
      />
    </div>
  );
}

/**
 * Single A4 Sheet (794x1123px) rendering a Role Section for crisp A4 PDF export (Page 2+, No School Kop)
 */
function GuideA4PageSheet({
  section,
  pageNumber,
  totalPages,
}: {
  section: RoleGuideSection;
  pageNumber: number;
  totalPages: number;
}) {
  const isTerracotta = section.accentColor === 'terracotta';

  return (
    <div
      data-guide-a4-page="true"
      style={{
        width: '794px',
        height: '1123px',
        backgroundColor: '#FFFFFF',
        color: '#0F291E',
        padding: '28px 34px 24px 34px',
        boxSizing: 'border-box',
        display: 'flex',
        flexDirection: 'column',
        justifyContent: 'space-between',
        fontFamily: '"Plus Jakarta Sans", ui-sans-serif, system-ui, sans-serif',
        overflow: 'hidden',
        pageBreakAfter: pageNumber < totalPages ? 'always' : 'auto',
        breakAfter: pageNumber < totalPages ? 'page' : 'auto',
      }}
    >
      <div>
        {/* Universal Guidebook Top Header Bar (Without School Kop) */}
        <div
          style={{
            display: 'flex',
            alignItems: 'center',
            justifyContent: 'space-between',
            borderBottom: '2px solid #D5E3EC',
            paddingBottom: '10px',
            marginBottom: '14px',
          }}
        >
          <div style={{ display: 'flex', alignItems: 'center', gap: '10px' }}>
            <CanvasTransparentLogo
              src="/logo-siapa-diriku.png"
              alt="Logo SIAPA DIRIKU?"
              style={{
                height: '36px',
                width: 'auto',
                objectFit: 'contain',
                padding: '1px',
              }}
            />
            <div>
              <div
                style={{
                  fontSize: '10px',
                  fontWeight: 900,
                  color: '#14532D',
                  letterSpacing: '0.04em',
                  textTransform: 'uppercase',
                }}
              >
                BUKU PANDUAN PENGGUNAAN &amp; KONFIGURASI APLIKASI
              </div>
              <div style={{ fontSize: '8.5px', fontWeight: 700, color: '#C85A32' }}>
                SIAPA DIRIKU? — Kenali Diri, Raih Masa Depan
              </div>
            </div>
          </div>

          <div
            style={{
              backgroundColor: isTerracotta ? '#FDECE6' : '#DCFCE7',
              border: `1.5px solid ${isTerracotta ? '#F6C8B6' : '#BBF7D0'}`,
              color: isTerracotta ? '#9A3412' : '#14532D',
              fontSize: '9px',
              fontWeight: 800,
              padding: '4px 10px',
              borderRadius: '8px',
            }}
          >
            MODUL PERAN: {section.shortRoleName.toUpperCase()}
          </div>
        </div>

        {/* Role Section Title Banner */}
        <div
          style={{
            backgroundColor: isTerracotta ? '#FDECE6' : '#DCFCE7',
            border: `1.5px solid ${isTerracotta ? '#F6C8B6' : '#BBF7D0'}`,
            borderRadius: '14px',
            padding: '12px 16px',
            marginBottom: '16px',
          }}
        >
          <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', gap: '8px' }}>
            <span
              style={{
                fontSize: '9px',
                fontWeight: 800,
                textTransform: 'uppercase',
                letterSpacing: '0.06em',
                color: isTerracotta ? '#9A3412' : '#14532D',
              }}
            >
              PANDUAN LANGKAH DEMI LANGKAH + ILUSTRASI VISUAL ANTARMUKA
            </span>
            <span
              style={{
                fontSize: '8.5px',
                fontWeight: 700,
                color: '#475569',
                backgroundColor: '#FFFFFF',
                padding: '2px 8px',
                borderRadius: '6px',
                border: '1px solid #D5E3EC',
              }}
            >
              4 Langkah Utama
            </span>
          </div>
          <div
            style={{
              fontSize: '15px',
              fontWeight: 900,
              color: '#14532D',
              marginTop: '3px',
            }}
          >
            {section.documentTitle}
          </div>
          <div style={{ fontSize: '9.5px', color: '#334155', marginTop: '3px', lineHeight: 1.4 }}>
            {section.subtitle}
          </div>
        </div>

        {/* 2x2 Grid of Illustrated Steps */}
        <div
          style={{
            display: 'grid',
            gridTemplateColumns: '1fr 1fr',
            gap: '14px',
          }}
        >
          {section.steps.map((step) => (
            <div
              key={step.stepNumber}
              style={{
                border: '1.5px solid #D5E3EC',
                borderRadius: '14px',
                backgroundColor: '#FFFFFF',
                padding: '12px 13px',
                display: 'flex',
                flexDirection: 'column',
                justifyContent: 'space-between',
              }}
            >
              <div>
                <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', gap: '6px', marginBottom: '8px' }}>
                  <span
                    style={{
                      display: 'inline-flex',
                      alignItems: 'center',
                      gap: '5px',
                      backgroundColor: isTerracotta ? '#C85A32' : '#14532D',
                      color: '#FFFFFF',
                      fontSize: '8.5px',
                      fontWeight: 800,
                      padding: '3px 9px',
                      borderRadius: '6px',
                    }}
                  >
                    LANGKAH {step.stepNumber}
                  </span>
                  <span
                    style={{
                      fontSize: '8px',
                      fontWeight: 700,
                      color: isTerracotta ? '#9A3412' : '#14532D',
                      backgroundColor: '#F0F6FA',
                      padding: '2.5px 7px',
                      borderRadius: '5px',
                      border: '1px solid #D5E3EC',
                    }}
                  >
                    {step.badge}
                  </span>
                </div>

                {/* SVG Visual Illustration */}
                <div style={{ marginBottom: '9px' }}>
                  <StepVisualSvg id={step.illustrationId} compact={false} />
                </div>

                <div style={{ fontSize: '11px', fontWeight: 800, color: '#14532D', lineHeight: 1.32 }}>
                  {step.title}
                </div>
                <div style={{ fontSize: '8.8px', color: '#475569', marginTop: '3.5px', lineHeight: 1.38 }}>
                  {step.description}
                </div>

                <ul style={{ margin: '6px 0 0 0', paddingLeft: '14px', fontSize: '8.5px', color: '#1E293B', lineHeight: 1.42 }}>
                  {step.bullets.map((b, i) => (
                    <li key={i} style={{ marginBottom: '2.5px' }}>
                      {b}
                    </li>
                  ))}
                </ul>
              </div>

              <div
                style={{
                  marginTop: '8px',
                  backgroundColor: '#F0F6FA',
                  border: '1px solid #D5E3EC',
                  borderRadius: '8px',
                  padding: '5.5px 8px',
                  fontSize: '8px',
                  fontWeight: 600,
                  color: '#14532D',
                  lineHeight: 1.35,
                }}
              >
                {step.highlightTip}
              </div>
            </div>
          ))}
        </div>
      </div>

      {/* Footer A4 */}
      <div
        style={{
          borderTop: '1px solid #D5E3EC',
          paddingTop: '8px',
          display: 'flex',
          alignItems: 'center',
          justifyContent: 'space-between',
          fontSize: '8.5px',
          color: '#64748B',
        }}
      >
        <div style={{ display: 'flex', alignItems: 'center', gap: '7px' }}>
          <CanvasTransparentLogo
            src="/logo-siapa-diriku.png"
            alt="Logo SIAPA DIRIKU?"
            style={{
              height: '20px',
              width: 'auto',
              objectFit: 'contain',
              padding: '1px',
            }}
          />
          <span>
            <strong style={{ color: '#14532D' }}>SIAPA DIRIKU?</strong> — Kenali Diri, Raih Masa Depan · Buku Panduan Penggunaan &amp; Konfigurasi Aplikasi
          </span>
        </div>
        <span style={{ fontWeight: 700, color: '#14532D' }}>
          Halaman {pageNumber} dari {totalPages}
        </span>
      </div>
    </div>
  );
}

export function AppGuideModal({
  isOpen,
  onClose,
  initialTab = 'murid',
  settings,
  activeAcademicYear,
}: AppGuideModalProps) {
  const { showToast } = useToast();
  const [activeTab, setActiveTab] = useState<GuideRoleTab>(initialTab);
  const [showCoverPreview, setShowCoverPreview] = useState(false);
  const [downloadingSinglePdf, setDownloadingSinglePdf] = useState(false);
  const [downloadingFullPdf, setDownloadingFullPdf] = useState(false);
  const [printingGuide, setPrintingGuide] = useState(false);

  const singleTabPdfRef = useRef<HTMLDivElement | null>(null);
  const fullBookPdfRef = useRef<HTMLDivElement | null>(null);

  useEffect(() => {
    if (isOpen && initialTab) {
      setActiveTab(initialTab);
      setShowCoverPreview(false);
    }
  }, [isOpen, initialTab]);

  useEffect(() => {
    if (!isOpen) return;
    document.body.classList.add('guide-modal-open');
    const handleKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') onClose();
    };
    window.addEventListener('keydown', handleKeyDown);
    return () => {
      document.body.classList.remove('guide-modal-open');
      window.removeEventListener('keydown', handleKeyDown);
    };
  }, [isOpen, onClose]);

  if (!isOpen) return null;

  const currentSection = ROLE_GUIDE_SECTIONS[activeTab];

  const handleDownloadCurrentTabPdf = async () => {
    if (!singleTabPdfRef.current) return;
    setDownloadingSinglePdf(true);
    try {
      const roleLabel =
        activeTab === 'admin'
          ? 'Mode_Admin'
          : activeTab === 'guru'
            ? 'Guru_Wali'
            : activeTab === 'supervisi'
              ? 'Supervisi_Kepsek'
              : 'Form_Murid';
      await exportMultiPageA4Pdf(
        singleTabPdfRef.current,
        `Panduan_SIAPA_DIRIKU_${roleLabel}.pdf`
      );
      showToast(
        'success',
        `Panduan ${currentSection.tabLabel} berhasil diunduh`,
        'File PDF A4 lengkap dengan Halaman Sampul Colourful dan ilustrasi visual telah disimpan.'
      );
    } catch (err) {
      showToast(
        'error',
        'Gagal mengunduh PDF panduan',
        err instanceof Error ? err.message : 'Coba ulangi beberapa saat lagi.'
      );
    } finally {
      setDownloadingSinglePdf(false);
    }
  };

  const handleDownloadFullGuideBookPdf = async () => {
    if (!fullBookPdfRef.current) return;
    setDownloadingFullPdf(true);
    try {
      await exportMultiPageA4Pdf(
        fullBookPdfRef.current,
        `Buku_Panduan_Lengkap_SIAPA_DIRIKU.pdf`
      );
      showToast(
        'success',
        'Buku Panduan Lengkap (PDF A4) berhasil diunduh',
        'Berisi Halaman Sampul Colourful A4 serta panduan lengkap Admin, Guru Wali, Murid, dan Supervisi Kepala Sekolah.'
      );
    } catch (err) {
      showToast(
        'error',
        'Gagal mengunduh Buku Panduan Lengkap',
        err instanceof Error ? err.message : 'Coba ulangi beberapa saat lagi.'
      );
    } finally {
      setDownloadingFullPdf(false);
    }
  };

  const handlePrintFullGuideBook = async () => {
    if (!fullBookPdfRef.current) return;
    setPrintingGuide(true);
    try {
      await printGuideBookA4(
        fullBookPdfRef.current,
        `BUKU PANDUAN PENGGUNAAN & KONFIGURASI APLIKASI SIAPA DIRIKU?`
      );
    } catch (err) {
      showToast(
        'error',
        'Gagal menyiapkan cetak A4',
        err instanceof Error ? err.message : ''
      );
    } finally {
      setPrintingGuide(false);
    }
  };

  const renderPdfActionButtons = (position: 'top' | 'bottom') => (
    <div
      className={`guide-modal-no-print flex flex-col gap-1.5 ${
        position === 'bottom' ? 'w-full sm:w-auto sm:items-end' : 'items-start lg:items-end'
      }`}
    >
      <div className="flex flex-wrap items-center gap-2">
        <button
          type="button"
          onClick={handleDownloadCurrentTabPdf}
          disabled={downloadingSinglePdf || downloadingFullPdf}
          className="inline-flex min-h-[40px] items-center justify-center gap-2 rounded-xl border border-[#14532D] bg-[#DCFCE7]/85 px-3.5 py-2 text-xs font-bold text-[#14532D] hover:bg-[#DCFCE7] disabled:opacity-60 transition-colors cursor-pointer"
        >
          <Download className="h-4 w-4 shrink-0" />
          {downloadingSinglePdf
            ? 'Menyiapkan PDF Tab Ini...'
            : `Unduh Panduan Tab Ini (PDF)`}
        </button>

        <button
          type="button"
          onClick={handleDownloadFullGuideBookPdf}
          disabled={downloadingSinglePdf || downloadingFullPdf}
          className="inline-flex min-h-[40px] items-center justify-center gap-2 rounded-xl bg-[#C85A32] px-4 py-2 text-xs font-bold text-white hover:bg-[#A94825] disabled:opacity-60 shadow-xs transition-colors cursor-pointer"
        >
          <FileText className="h-4 w-4 shrink-0" />
          {downloadingFullPdf
            ? 'Menyusun Buku Panduan A4...'
            : 'Unduh Buku Panduan Lengkap (PDF)'}
        </button>

        <button
          type="button"
          onClick={handlePrintFullGuideBook}
          disabled={printingGuide || downloadingSinglePdf || downloadingFullPdf}
          className="inline-flex min-h-[40px] items-center justify-center gap-1.5 rounded-xl border border-[#D5E3EC] bg-white px-3.5 py-2 text-xs font-bold text-[#14532D] hover:bg-[#F0F6FA] disabled:opacity-60 transition-colors cursor-pointer"
          title="Cetak atau Simpan PDF A4 via Dialog Print Browser"
        >
          <Printer className="h-3.5 w-3.5 shrink-0 text-[#14532D]" />
          <span>{printingGuide ? 'Menyiapkan Cetak...' : 'Cetak / Simpan PDF (A4)'}</span>
        </button>
      </div>
      <p
        className={`text-[11px] leading-snug ${
          position === 'top' ? 'text-emerald-100/90' : 'text-slate-500 sm:text-right'
        }`}
      >
        Tips: Jika dialog cetak tidak muncul otomatis di mode preview, buka aplikasi di tab browser
        penuh (Vercel) lalu klik Cetak A4.
      </p>
    </div>
  );

  return (
    <div
      className="guide-modal-overlay fixed inset-0 z-50 flex items-center justify-center bg-slate-900/55 backdrop-blur-xs p-3 sm:p-5 overflow-y-auto"
      role="dialog"
      aria-modal="true"
      aria-labelledby="guide-modal-title"
    >
      <div className="guide-modal-card relative my-auto w-full max-w-5xl rounded-3xl border border-[#D5E3EC] bg-white shadow-2xl overflow-hidden flex flex-col max-h-[92vh]">
        {/* Modal Header */}
        <div className="bg-gradient-to-r from-[#14532D] via-[#0369A1] to-[#166534] px-5 py-4 sm:px-7 sm:py-5 text-white shrink-0">
          <div className="flex items-start justify-between gap-4">
            <div className="flex items-start gap-3.5">
              <div
                className="flex h-13 w-13 shrink-0 items-center justify-center rounded-full bg-[#F0F6FA] p-1.5 shadow-xs border border-white/40"
                style={{ borderRadius: '50%' }}
              >
                <CanvasTransparentLogo
                  src="/logo-siapa-diriku.png"
                  alt="Logo SIAPA DIRIKU?"
                  className="h-full w-full object-contain p-0.5"
                />
              </div>
              <div>
                <div className="flex flex-wrap items-center gap-2">
                  <span className="inline-flex items-center gap-1 rounded-md bg-[#FEF3C7] px-2 py-0.5 text-[10px] font-extrabold uppercase tracking-wider text-[#92400E]">
                    <Sparkles className="h-3 w-3" />
                    Buku Panduan Visual &amp; Sampul Colourful A4
                  </span>
                  <span className="text-xs text-emerald-100 font-medium">
                    {settings.schoolName} · {activeAcademicYear.label}
                  </span>
                </div>
                <h2
                  id="guide-modal-title"
                  className="mt-1 font-display text-lg sm:text-xl font-bold text-white"
                >
                  Panduan Penggunaan &amp; Konfigurasi Aplikasi &ldquo;SIAPA DIRIKU?&rdquo;
                </h2>
              </div>
            </div>

            <button
              type="button"
              onClick={onClose}
              aria-label="Tutup panduan"
              className="guide-modal-no-print rounded-xl bg-white/10 p-2 text-white/85 hover:bg-white/20 hover:text-white transition-colors cursor-pointer"
            >
              <X className="h-5 w-5" />
            </button>
          </div>

          {/* Role Switcher Tabs + Sampul Colourful Preview Tab + Top PDF Download Bar */}
          <div className="guide-modal-no-print mt-4 pt-3 border-t border-white/15 flex flex-col lg:flex-row lg:items-center lg:justify-between gap-3">
            <div className="flex flex-wrap items-center gap-1.5">
              <button
                type="button"
                onClick={() => setShowCoverPreview(true)}
                className={`inline-flex min-h-[38px] items-center gap-2 rounded-xl px-3.5 py-1.5 text-xs font-bold transition-all cursor-pointer ${
                  showCoverPreview
                    ? 'bg-gradient-to-r from-[#FDE047] to-[#FDBA74] text-[#0F172A] shadow-xs'
                    : 'bg-white/15 text-amber-200 hover:bg-white/25'
                }`}
              >
                <BookOpen className="h-3.5 w-3.5 shrink-0" />
                <span>Sampul Panduan (Colourful)</span>
              </button>

              {[
                {
                  id: 'murid' as GuideRoleTab,
                  label: 'Tab Murid (5 Langkah)',
                  icon: Pencil,
                },
                {
                  id: 'guru' as GuideRoleTab,
                  label: 'Tab Guru Wali',
                  icon: GraduationCap,
                },
                {
                  id: 'supervisi' as GuideRoleTab,
                  label: 'Tab Supervisi Kepsek',
                  icon: Award,
                },
                {
                  id: 'admin' as GuideRoleTab,
                  label: 'Tab Admin',
                  icon: ShieldCheck,
                },
              ].map((t) => {
                const Icon = t.icon;
                const isActive = !showCoverPreview && activeTab === t.id;
                return (
                  <button
                    key={t.id}
                    type="button"
                    onClick={() => {
                      setActiveTab(t.id);
                      setShowCoverPreview(false);
                    }}
                    className={`inline-flex min-h-[38px] items-center gap-2 rounded-xl px-3.5 py-1.5 text-xs font-bold transition-all cursor-pointer ${
                      isActive
                        ? 'bg-white text-[#14532D] shadow-xs'
                        : 'bg-white/10 text-white/90 hover:bg-white/20'
                    }`}
                  >
                    <Icon className="h-3.5 w-3.5 shrink-0" />
                    <span>{t.label}</span>
                  </button>
                );
              })}
            </div>

            {renderPdfActionButtons('top')}
          </div>
        </div>

        {/* Scrollable Modal Body */}
        <div className="flex-1 overflow-y-auto p-5 sm:p-7 space-y-6 bg-[#F0F6FA]/55">
          {showCoverPreview ? (
            <div className="space-y-4">
              <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2 rounded-2xl border border-[#7DD3FC] bg-gradient-to-r from-[#E0F2FE] via-[#F0FDF4] to-[#FEF3C7] px-4 py-3">
                <div>
                  <h3 className="text-xs sm:text-sm font-extrabold text-[#14532D]">
                    Pratinjau Halaman Sampul Buku Panduan (Edisi Colourful 1 Halaman A4)
                  </h3>
                  <p className="text-xs text-slate-700">
                    Sampul ini otomatis dicetak sebagai Halaman 1 (tanpa Kop Sekolah) saat Anda
                    mengunduh atau mencetak Buku Panduan PDF A4.
                  </p>
                </div>
                <button
                  type="button"
                  onClick={() => setShowCoverPreview(false)}
                  className="inline-flex items-center gap-1.5 rounded-xl bg-[#14532D] px-3.5 py-2 text-xs font-bold text-white hover:bg-[#166534] self-start sm:self-auto cursor-pointer"
                >
                  <span>Kembali ke Langkah Panduan</span>
                </button>
              </div>

              {/* Responsive A4 Cover Preview Wrapper */}
              <div className="w-full overflow-x-auto flex justify-center py-2">
                <div className="rounded-2xl shadow-xl border-2 border-[#BAE6FD] overflow-hidden bg-white shrink-0">
                  <GuideA4CoverPage totalPages={5} />
                </div>
              </div>
            </div>
          ) : (
            <>
              {/* Ecosystem Flow Banner */}
              <div className="rounded-2xl border border-[#D5E3EC] bg-white p-4 shadow-2xs">
                <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2 mb-3">
                  <div>
                    <h3 className="text-xs font-extrabold uppercase tracking-wider text-[#14532D]">
                      Alur Kerja Terpadu 4 Peran Pengguna (Admin → Murid → Guru Wali → Supervisi Kepsek)
                    </h3>
                    <p className="text-xs text-slate-600">
                      Mencakup Branding Logo Transparan &amp; Kop 5 Baris, 5 Tema Cetak Laporan berbingkai pas foto rapi, hingga Pengesahan Digital Kepala Sekolah.
                    </p>
                  </div>
                  <div className="flex flex-wrap items-center gap-2 self-start sm:self-auto">
                    <button
                      type="button"
                      onClick={() => setShowCoverPreview(true)}
                      className="inline-flex items-center gap-1.5 rounded-lg border border-[#F59E0B] bg-gradient-to-r from-[#FEF3C7] to-[#FFEDD5] px-2.5 py-1 text-[11px] font-extrabold text-[#9A3412] hover:brightness-95 transition-all cursor-pointer"
                    >
                      <BookOpen className="h-3.5 w-3.5" />
                      <span>Lihat Sampul Colourful A4</span>
                    </button>
                    <span className="inline-flex items-center gap-1 rounded-lg bg-[#DCFCE7] px-2.5 py-1 text-[11px] font-bold text-[#14532D]">
                      <CheckCircle2 className="h-3.5 w-3.5" />
                      Sinkronisasi Real-Time
                    </span>
                  </div>
                </div>
                <GuideEcosystemFlowSvg />
              </div>

              {/* Active Role Section Banner */}
              <div
                className={`rounded-2xl border p-4 sm:p-5 ${
                  currentSection.accentColor === 'terracotta'
                    ? 'border-[#F6C8B6] bg-[#FDECE6]/75'
                    : 'border-[#BBF7D0] bg-[#DCFCE7]/65'
                }`}
              >
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <span
                    className={`inline-flex items-center gap-1.5 rounded-lg px-2.5 py-1 text-[11px] font-extrabold uppercase tracking-wider ${
                      currentSection.accentColor === 'terracotta'
                        ? 'bg-[#C85A32] text-white'
                        : 'bg-[#14532D] text-white'
                    }`}
                  >
                    {currentSection.tabLabel} · {currentSection.shortRoleName}
                  </span>
                  <span className="text-xs font-semibold text-slate-700">
                    4 Langkah Terstruktur + Ilustrasi Visual
                  </span>
                </div>
                <h3 className="mt-2 font-display text-lg sm:text-xl font-bold text-[#14532D]">
                  {currentSection.documentTitle}
                </h3>
                <p className="mt-1 text-xs sm:text-sm text-slate-700 leading-relaxed">
                  {currentSection.subtitle}
                </p>
              </div>

              {/* 2-Column Step Cards with Custom SVG Illustrations */}
              <div className="grid grid-cols-1 md:grid-cols-2 gap-5">
                {currentSection.steps.map((step) => {
                  const isTerracotta = currentSection.accentColor === 'terracotta';
                  return (
                    <div
                      key={step.stepNumber}
                      className="rounded-2xl border border-[#D5E3EC] bg-white p-5 shadow-2xs flex flex-col justify-between gap-4 hover:border-[#14532D]/40 transition-colors"
                    >
                      <div className="space-y-3.5">
                        {/* Step Badge Header */}
                        <div className="flex items-center justify-between gap-2">
                          <span
                            className={`inline-flex items-center gap-1.5 rounded-lg px-2.5 py-1 text-xs font-extrabold text-white ${
                              isTerracotta ? 'bg-[#C85A32]' : 'bg-[#14532D]'
                            }`}
                          >
                            LANGKAH {step.stepNumber}
                          </span>
                          <span className="rounded-lg border border-[#D5E3EC] bg-[#F0F6FA] px-2.5 py-1 text-[11px] font-bold text-[#14532D]">
                            {step.badge}
                          </span>
                        </div>

                        {/* Crisp Custom SVG Illustration Card */}
                        <div className="overflow-hidden rounded-xl">
                          <StepVisualSvg id={step.illustrationId} />
                        </div>

                        {/* Step Title & Description */}
                        <div>
                          <h4 className="text-base font-bold text-[#14532D] leading-snug">
                            {step.title}
                          </h4>
                          <p className="mt-1 text-xs text-slate-600 leading-relaxed">
                            {step.description}
                          </p>
                        </div>

                        {/* Structured Bullet List */}
                        <ul className="space-y-1.5 text-xs text-slate-800">
                          {step.bullets.map((bullet, idx) => (
                            <li key={idx} className="flex items-start gap-2 leading-relaxed">
                              <span
                                className={`mt-1 h-1.5 w-1.5 shrink-0 rounded-full ${
                                  isTerracotta ? 'bg-[#C85A32]' : 'bg-[#14532D]'
                                }`}
                              />
                              <span>{bullet}</span>
                            </li>
                          ))}
                        </ul>
                      </div>

                      {/* Highlight Tip Box */}
                      <div className="rounded-xl border border-[#BBF7D0] bg-[#DCFCE7]/45 px-3.5 py-2.5 text-[11px] font-semibold text-[#14532D] leading-relaxed">
                        {step.highlightTip}
                      </div>
                    </div>
                  );
                })}
              </div>
            </>
          )}
        </div>

        {/* Modal Footer with PDF Download Buttons */}
        <div className="guide-modal-no-print border-t border-[#D5E3EC] bg-white px-5 py-4 sm:px-7 flex flex-col sm:flex-row items-center justify-between gap-3 shrink-0">
          <div className="text-xs text-slate-600">
            Format PDF terkalibrasi ke kertas <strong>A4 Portrait</strong> dengan{' '}
            <strong className="text-[#14532D]">Halaman Sampul Colourful (1 Halaman Tersendiri)</strong>.
          </div>

          <div className="flex flex-wrap items-center justify-end gap-2.5 w-full sm:w-auto">
            {renderPdfActionButtons('bottom')}
            <button
              type="button"
              onClick={onClose}
              className="inline-flex min-h-[40px] items-center justify-center rounded-xl border border-[#D5E3EC] bg-[#F0F6FA] px-4 py-2 text-xs font-bold text-slate-700 hover:bg-slate-200/70 transition-colors cursor-pointer"
            >
              Tutup
            </button>
          </div>
        </div>
      </div>

      {/* =================================================================== */}
      {/* OFFSCREEN A4 DOM CONTAINERS FOR CRISP PDF EXPORT & ISOLATED PRINT   */}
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
        {/* 1) Single-Tab A4 Document (2 Pages A4: Cover Page + Active Role Tab) */}
        <div ref={singleTabPdfRef}>
          <GuideA4CoverPage
            scopeLabel={currentSection.shortRoleName}
            totalPages={2}
          />
          <GuideA4PageSheet
            section={currentSection}
            pageNumber={2}
            totalPages={2}
          />
        </div>

        {/* 2) Complete Guidebook A4 Document (5 Pages A4: Cover Page + Admin + Guru Wali + Murid + Supervisi Kepsek) */}
        <div ref={fullBookPdfRef}>
          <GuideA4CoverPage totalPages={5} />
          <GuideA4PageSheet
            section={ROLE_GUIDE_SECTIONS.admin}
            pageNumber={2}
            totalPages={5}
          />
          <GuideA4PageSheet
            section={ROLE_GUIDE_SECTIONS.guru}
            pageNumber={3}
            totalPages={5}
          />
          <GuideA4PageSheet
            section={ROLE_GUIDE_SECTIONS.murid}
            pageNumber={4}
            totalPages={5}
          />
          <GuideA4PageSheet
            section={ROLE_GUIDE_SECTIONS.supervisi}
            pageNumber={5}
            totalPages={5}
          />
        </div>
      </div>
    </div>
  );
}
