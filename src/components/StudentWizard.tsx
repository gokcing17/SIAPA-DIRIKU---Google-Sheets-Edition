import React, { useEffect, useMemo, useRef, useState } from 'react';
import { AnimatePresence, MotionConfig, motion } from 'motion/react';
import {
  ArrowLeft,
  ArrowRight,
  Award,
  Briefcase,
  Camera,
  Check,
  CheckCircle2,
  Compass,
  Download,
  Eye,
  FileSearch,
  GraduationCap,
  Hand,
  Headphones,
  HeartHandshake,
  LampDesk,
  Laptop,
  Lightbulb,
  MessageCircle,
  RefreshCw,
  Rocket,
  Smartphone,
  Trash2,
  Upload,
  User,
  UserRound,
  Wifi,
  X,
} from 'lucide-react';
import {
  BMW_OPTIONS,
  DEFAULT_HAMBATAN_CITA_CITA,
  DEFAULT_KARAKTER_SOSIAL_EMOSIONAL,
  FASILITAS_OPTIONS,
  HAMBATAN_ASPEK_LIST,
  JENIS_KELAMIN_OPTIONS,
  KARAKTER_SOSIAL_EMOSIONAL_LIST,
  LEARNING_STYLE_INSIGHTS,
  REFLEKSI_DIRI_META,
  REPORT_LAYOUT_OPTIONS,
  SKALA_REFLEKSI_OPTIONS,
  TINGGAL_OPTIONS,
  TRANSPORTASI_OPTIONS,
  WAKTU_BELAJAR_OPTIONS,
  compressImageFile,
  formatBirthDateId,
  formatSentenceCaseLive,
  formatTitleCaseLive,
  getActiveHambatanList,
  getReportLayoutMeta,
  getShortSkalaRefleksi,
  resolveGuruWaliWhatsapp,
  toSentenceCase,
  toTitleCase,
  type AcademicYear,
  type AdaTidak,
  type AppUser,
  type GayaBelajar,
  type HambatanCitaCita,
  type JenisKelamin,
  type KarakterSosialEmosional,
  type KarakterSosialEmosionalScaleKey,
  type RencanaBmw,
  type ReportLayoutType,
  type RombelItem,
  type SchoolSettings,
  type SkalaRefleksi,
  type StudentProfile,
  type TinggalBersama,
  type Transportasi,
} from '../types';
import { prepareImageForSheets } from '../services/googleSheetsClient';
import { createStudentProfile } from '../services/googleSheetsService';
import { exportElementToA4Pdf } from '../utils/exportPdfPrint';
import { ReportDocument } from './ReportDocument';
import { StudentStatusModal } from './StudentStatusModal';
import { CanvasTransparentLogo } from './CanvasTransparentLogo';
import { useToast } from './ToastProvider';
import welcomeIllustrationUrl from '../assets/images/welcome_self_reflection_1796096944486.jpg';
import defaultHeaderBannerUrl from '../assets/images/student_header_banner_1796119035632.jpg';

interface StudentWizardProps {
  settings: SchoolSettings;
  activeAcademicYear: AcademicYear;
  activeRombels: RombelItem[];
  allRombels?: RombelItem[];
  guruWaliList: AppUser[];
  onOpenSupervisi?: () => void;
}

const STEPS = [
  {
    id: 1,
    title: 'Identitas & Keluarga',
    shortTitle: 'Identitas',
    subtitle:
      'Kenalkan dirimu dan lingkungan keluargamu agar Guru Wali dapat mendampingimu lebih personal.',
    icon: UserRound,
  },
  {
    id: 2,
    title: 'Gaya & Lingkungan Belajar',
    shortTitle: 'Gaya Belajar',
    subtitle:
      'Pilih cara belajar yang paling bikin kamu nyaman serta suasana belajarmu di rumah.',
    icon: Lightbulb,
  },
  {
    id: 3,
    title: 'Potensi, Minat & BMW',
    shortTitle: 'Potensi & BMW',
    subtitle:
      'Ceritakan hal yang kamu kuasai, impianmu setelah lulus SMK, dan hambatan yang kamu rasakan.',
    icon: Compass,
  },
  {
    id: 4,
    title: 'Karakter & Sosial-Emosional',
    shortTitle: 'Sosial-Emosional',
    subtitle:
      'Refleksikan kebiasaan disiplin, kerja sama, pengelolaan emosi, dan evaluasi dirimu secara jujur.',
    icon: HeartHandshake,
  },
  {
    id: 5,
    title: 'Pas Foto & Konfirmasi',
    shortTitle: 'Pas Foto',
    subtitle:
      'Unggah pas foto 3×4 terbaikmu lalu cek ringkasan profil sebelum dikirim ke Guru Wali.',
    icon: Camera,
  },
] as const;

const GAYA_BELAJAR_CARDS: {
  id: GayaBelajar;
  title: string;
  desc: string;
  cue: string;
  feedback: string;
  icon: typeof Eye;
}[] = [
  {
    id: 'Visual',
    title: 'Visual',
    desc: 'Lebih cepat paham lewat gambar, diagram, video, warna catatan, dan contoh tampilan.',
    cue: 'Suka melihat bagan & catatan rapi',
    feedback:
      'Keren! Pembelajar Visual makin mudah memahami pelajaran lewat mind-map berwarna, sketsa, dan video praktik.',
    icon: Eye,
  },
  {
    id: 'Auditori',
    title: 'Auditori',
    desc: 'Lebih mudah menangkap materi lewat penjelasan lisan, diskusi kelompok, atau rekaman suara.',
    cue: 'Suka menyimak & berdiskusi',
    feedback:
      'Mantap! Pembelajar Auditori makin tajam saat berdiskusi dengan teman, menjelaskan ulang dengan suara, atau menyimak audio.',
    icon: Headphones,
  },
  {
    id: 'Kinestetik',
    title: 'Kinestetik',
    desc: 'Paling cepat menguasai pelajaran saat langsung praktik, menyentuh alat, dan bergerak aktif.',
    cue: 'Suka mencoba & praktik langsung',
    feedback:
      'Seru! Pembelajar Kinestetik bersinar saat praktik langsung di bengkel/lab, membuat proyek nyata, dan belajar aktif.',
    icon: Hand,
  },
];

const BMW_CARD_META: Record<
  RencanaBmw,
  {
    shortTag: string;
    subtitle: string;
    feedback: string;
    icon: typeof Briefcase;
  }
> = {
  'Bekerja di Industri / Perusahaan / Klinik': {
    shortTag: 'B · Bekerja',
    subtitle: 'Siap berkarya profesional langsung setelah lulus SMK',
    feedback:
      'Pilihan mantap! Guru Wali bisa membantu memetakan kesiapan magang, portofolio kejuruan, dan sertifikasi kompetensimu.',
    icon: Briefcase,
  },
  'Melanjutkan Kuliah (Perguruan Tinggi / Vokasi)': {
    shortTag: 'M · Melanjutkan',
    subtitle: 'Mendalami ilmu lebih tinggi di kampus atau politeknik',
    feedback:
      'Semangat! Guru Wali dapat mendampingimu menyusun target nilai rapor, jalur SNBP/vokasi, dan pilihan jurusan kuliah.',
    icon: GraduationCap,
  },
  'Wirausaha / Membuka Usaha Mandiri': {
    shortTag: 'W · Wirausaha',
    subtitle: 'Membangun karya, bisnis kreatif, atau jasa mandiri',
    feedback:
      'Kreatif dan berani! Guru Wali bisa mendukung pengembangan ide produk, literasi keuangan, dan proyek kewirausahaanmu.',
    icon: Rocket,
  },
};

function getFasilitasIcon(item: string) {
  if (item.toLowerCase().includes('smartphone')) return Smartphone;
  if (item.toLowerCase().includes('laptop')) return Laptop;
  if (item.toLowerCase().includes('internet') || item.toLowerCase().includes('wi-fi')) return Wifi;
  return LampDesk;
}

const INPUT_CLASS =
  'w-full min-h-[46px] rounded-2xl border border-[#D5E3EC] bg-[#F0F6FA]/60 px-4 py-2.5 text-sm text-slate-900 placeholder:text-slate-400 transition-all hover:border-[#14532D]/40 hover:bg-white focus:border-[#14532D] focus:bg-white focus:outline-none focus:ring-4 focus:ring-[#14532D]/10';

const SELECT_CLASS =
  'w-full min-h-[46px] rounded-2xl border border-[#D5E3EC] bg-[#F0F6FA]/60 px-4 py-2.5 text-sm text-slate-900 transition-all hover:border-[#14532D]/40 hover:bg-white focus:border-[#14532D] focus:bg-white focus:outline-none focus:ring-4 focus:ring-[#14532D]/10';

interface FormState {
  namaLengkap: string;
  nis: string;
  jenisKelamin: JenisKelamin | '';
  rombelId: string;
  kelas: string;
  konsentrasiKeahlian: string;
  guruWaliId: string;
  guruWaliName: string;
  guruWaliNip: string;
  tempatLahir: string;
  tanggalLahir: string;
  noHpSiswa: string;
  alamat: string;
  namaAyah: string;
  namaIbu: string;
  pekerjaanOrtu: string;
  noHpWali: string;
  tinggalBersama: TinggalBersama;
  transportasi: Transportasi;
  gayaBelajar: GayaBelajar;
  mapelDiminati: string;
  alasanMapelDiminati: string;
  mapelSulit: string;
  kendalaMapelSulit: string;
  fasilitasBelajar: string[];
  waktuBelajar: string;
  kondisiKesehatan: string;
  hobiKeterampilan: string;
  ekstrakurikuler: string;
  prestasi: string;
  rencanaBmw: RencanaBmw;
  citaCita: string;
  hambatanCitaCita: HambatanCitaCita;
  karakterSosialEmosional: KarakterSosialEmosional;
  targetHarapan: string;
  photoPreviewUrl: string;
  agreed: boolean;
}

function findDefaultGuruForRombel(
  rombel: RombelItem | undefined,
  guruWaliList: AppUser[]
): { guruWaliId: string; guruWaliName: string; guruWaliNip: string } {
  if (rombel) {
    // 1. Direct match by rombel.guruWaliId in guruWaliList
    if (rombel.guruWaliId) {
      const byId = guruWaliList.find((u) => u.id === rombel.guruWaliId);
      if (byId) {
        return { guruWaliId: byId.id, guruWaliName: byId.nama, guruWaliNip: byId.nip || '' };
      }
    }
    // 2. Match by rombel.guruWaliName in guruWaliList
    if (rombel.guruWaliName) {
      const targetName = rombel.guruWaliName.trim().toLowerCase();
      const byName = guruWaliList.find((u) => u.nama.trim().toLowerCase() === targetName);
      if (byName) {
        return { guruWaliId: byName.id, guruWaliName: byName.nama, guruWaliNip: byName.nip || '' };
      }
    }
    // 3. Match by Guru Wali user's plotted `rombels` array
    const targetKelas = rombel.namaKelas.trim().toLowerCase();
    if (targetKelas) {
      const byPlottedKelas = guruWaliList.find((u) =>
        (u.rombels || []).some((r) => r.trim().toLowerCase() === targetKelas)
      );
      if (byPlottedKelas) {
        return {
          guruWaliId: byPlottedKelas.id,
          guruWaliName: byPlottedKelas.nama,
          guruWaliNip: byPlottedKelas.nip || '',
        };
      }
    }
    // 4. Fallback if rombel itself has guruWaliId & guruWaliName
    if (rombel.guruWaliId && rombel.guruWaliName) {
      return {
        guruWaliId: rombel.guruWaliId,
        guruWaliName: rombel.guruWaliName,
        guruWaliNip: '',
      };
    }
  }
  if (guruWaliList.length === 1) {
    return {
      guruWaliId: guruWaliList[0].id,
      guruWaliName: guruWaliList[0].nama,
      guruWaliNip: guruWaliList[0].nip || '',
    };
  }
  return { guruWaliId: '', guruWaliName: '', guruWaliNip: '' };
}

const initialFormState = (
  settings: SchoolSettings,
  activeRombels: RombelItem[],
  guruWaliList: AppUser[]
): FormState => {
  const firstRombel = activeRombels[0];
  const defaultGuru = findDefaultGuruForRombel(firstRombel, guruWaliList);
  return {
    namaLengkap: '',
    nis: '',
    jenisKelamin: '',
    rombelId: firstRombel?.id || '',
    kelas: firstRombel?.namaKelas || '',
    konsentrasiKeahlian: firstRombel?.konsentrasiKeahlian || '',
    guruWaliId: defaultGuru.guruWaliId,
    guruWaliName: defaultGuru.guruWaliName,
    guruWaliNip: defaultGuru.guruWaliNip,
    tempatLahir: toTitleCase(settings.signatureCity || ''),
    tanggalLahir: '',
    noHpSiswa: '',
    alamat: '',
    namaAyah: '',
    namaIbu: '',
    pekerjaanOrtu: '',
    noHpWali: '',
    tinggalBersama: 'Orang Tua Kandung',
    transportasi: 'Diantar Orang Tua',
    gayaBelajar: 'Visual',
    mapelDiminati: '',
    alasanMapelDiminati: '',
    mapelSulit: '',
    kendalaMapelSulit: '',
    fasilitasBelajar: ['Smartphone pribadi'],
    waktuBelajar: WAKTU_BELAJAR_OPTIONS[0],
    kondisiKesehatan: 'Normal dan sehat',
    hobiKeterampilan: '',
    ekstrakurikuler: '',
    prestasi: '',
    rencanaBmw: BMW_OPTIONS[0],
    citaCita: '',
    hambatanCitaCita: {
      akademik: { ...DEFAULT_HAMBATAN_CITA_CITA.akademik },
      keluarga: { ...DEFAULT_HAMBATAN_CITA_CITA.keluarga },
      finansial: { ...DEFAULT_HAMBATAN_CITA_CITA.finansial },
      lainnya: { ...DEFAULT_HAMBATAN_CITA_CITA.lainnya },
    },
    karakterSosialEmosional: { ...DEFAULT_KARAKTER_SOSIAL_EMOSIONAL },
    targetHarapan: '',
    photoPreviewUrl: '',
    agreed: false,
  };
};

export function StudentWizard({
  settings,
  activeAcademicYear,
  activeRombels,
  allRombels,
  guruWaliList,
  onOpenSupervisi,
}: StudentWizardProps) {
  const { showToast } = useToast();
  const [step, setStep] = useState(1);
  const [form, setForm] = useState<FormState>(() =>
    initialFormState(settings, activeRombels, guruWaliList)
  );
  const [photoBlob, setPhotoBlob] = useState<Blob | null>(null);
  const [photoSizeKb, setPhotoSizeKb] = useState<number | null>(null);
  const [isCompressing, setIsCompressing] = useState(false);
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [isExportingPdf, setIsExportingPdf] = useState(false);
  const [selectedProofLayout, setSelectedProofLayout] = useState<ReportLayoutType>('resmi');
  const [submittedStudent, setSubmittedStudent] = useState<StudentProfile | null>(null);
  const [welcomeImgFailed, setWelcomeImgFailed] = useState(false);
  const [headerBannerFailed, setHeaderBannerFailed] = useState(false);
  const [showWelcomeModal, setShowWelcomeModal] = useState(true);
  const [showStatusModal, setShowStatusModal] = useState(false);

  const fileInputRef = useRef<HTMLInputElement | null>(null);
  const pdfTargetRef = useRef<HTMLDivElement | null>(null);
  const formCardRef = useRef<HTMLFormElement | null>(null);
  const firstInputRef = useRef<HTMLInputElement | null>(null);

  const dismissWelcome = () => {
    setShowWelcomeModal(false);
  };

  const handleStartFromWelcome = () => {
    dismissWelcome();
    setStep(1);
    window.setTimeout(() => {
      formCardRef.current?.scrollIntoView({ behavior: 'smooth', block: 'start' });
      firstInputRef.current?.focus({ preventScroll: true });
    }, 240);
  };

  const activeWelcomeImage = settings.welcomeImageUrl?.trim() || welcomeIllustrationUrl;
  const activeHeaderBanner = settings.headerBannerUrl?.trim() || defaultHeaderBannerUrl;

  useEffect(() => {
    setWelcomeImgFailed(false);
  }, [activeWelcomeImage]);

  useEffect(() => {
    setHeaderBannerFailed(false);
  }, [activeHeaderBanner]);

  useEffect(() => {
    if (!showWelcomeModal) return;
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') dismissWelcome();
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [showWelcomeModal]);

  // Keep selected rombel synchronized with active academic year's rombels
  useEffect(() => {
    if (activeRombels.length === 0) {
      if (form.rombelId) {
        setForm((prev) => ({ ...prev, rombelId: '', kelas: '', konsentrasiKeahlian: '' }));
      }
      return;
    }
    const stillValid = activeRombels.some((r) => r.id === form.rombelId);
    if (!stillValid) {
      const first = activeRombels[0];
      const defaultGuru = findDefaultGuruForRombel(first, guruWaliList);
      setForm((prev) => ({
        ...prev,
        rombelId: first.id,
        kelas: first.namaKelas,
        konsentrasiKeahlian: first.konsentrasiKeahlian,
        guruWaliId: defaultGuru.guruWaliId || prev.guruWaliId,
        guruWaliName: defaultGuru.guruWaliName || prev.guruWaliName,
        guruWaliNip: defaultGuru.guruWaliNip || prev.guruWaliNip,
      }));
    }
  }, [activeRombels, form.rombelId, guruWaliList]);

  // Auto-select default Guru Wali when guruWaliList or rombel loads and guruWaliId is not yet chosen
  useEffect(() => {
    if (form.guruWaliId) {
      const found = guruWaliList.find((u) => u.id === form.guruWaliId);
      if (found && (found.nama !== form.guruWaliName || (found.nip || '') !== form.guruWaliNip)) {
        setForm((prev) => ({
          ...prev,
          guruWaliName: found.nama,
          guruWaliNip: found.nip || '',
        }));
      }
      return;
    }
    const currentRombel = activeRombels.find((r) => r.id === form.rombelId);
    const defaultGuru = findDefaultGuruForRombel(currentRombel, guruWaliList);
    if (defaultGuru.guruWaliId) {
      setForm((prev) => ({
        ...prev,
        guruWaliId: defaultGuru.guruWaliId,
        guruWaliName: defaultGuru.guruWaliName,
        guruWaliNip: defaultGuru.guruWaliNip,
      }));
    }
  }, [guruWaliList, activeRombels, form.rombelId, form.guruWaliId, form.guruWaliName, form.guruWaliNip]);

  const handlePrefillFromStatusCheck = (prefill: {
    nis?: string;
    kelas?: string;
    namaLengkap?: string;
    existingStudent?: StudentProfile;
  }) => {
    setForm((prev) => {
      if (prefill.existingStudent) {
        const s = prefill.existingStudent;
        const matchedRombel =
          activeRombels.find((r) => r.id === s.rombelId) ||
          activeRombels.find((r) => r.namaKelas === s.kelas);
        const defaultGuru = matchedRombel
          ? findDefaultGuruForRombel(matchedRombel, guruWaliList)
          : null;
        return {
          ...prev,
          namaLengkap: toTitleCase(s.namaLengkap || prev.namaLengkap),
          nis: s.nis || prev.nis,
          jenisKelamin: s.jenisKelamin || prev.jenisKelamin,
          rombelId: matchedRombel?.id || s.rombelId || prev.rombelId,
          kelas: matchedRombel?.namaKelas || s.kelas || prev.kelas,
          konsentrasiKeahlian:
            matchedRombel?.konsentrasiKeahlian || s.konsentrasiKeahlian || prev.konsentrasiKeahlian,
          guruWaliId: s.guruWaliId || defaultGuru?.guruWaliId || prev.guruWaliId,
          guruWaliName: s.guruWaliName || defaultGuru?.guruWaliName || prev.guruWaliName,
          guruWaliNip: s.guruWaliNip || defaultGuru?.guruWaliNip || prev.guruWaliNip,
          tempatLahir: s.tempatLahir || prev.tempatLahir,
          tanggalLahir: s.tanggalLahir || prev.tanggalLahir,
          noHpSiswa: s.noHpSiswa || prev.noHpSiswa,
          alamat: s.alamat || prev.alamat,
          namaAyah: s.namaAyah || prev.namaAyah,
          namaIbu: s.namaIbu || prev.namaIbu,
          pekerjaanOrtu: s.pekerjaanOrtu || prev.pekerjaanOrtu,
          noHpWali: s.noHpWali || prev.noHpWali,
          tinggalBersama: s.tinggalBersama || prev.tinggalBersama,
          transportasi: s.transportasi || prev.transportasi,
          gayaBelajar: s.gayaBelajar || prev.gayaBelajar,
          mapelDiminati: s.mapelDiminati || prev.mapelDiminati,
          alasanMapelDiminati: s.alasanMapelDiminati || prev.alasanMapelDiminati,
          mapelSulit: s.mapelSulit || prev.mapelSulit,
          kendalaMapelSulit: s.kendalaMapelSulit || prev.kendalaMapelSulit,
          fasilitasBelajar:
            Array.isArray(s.fasilitasBelajar) && s.fasilitasBelajar.length > 0
              ? s.fasilitasBelajar
              : prev.fasilitasBelajar,
          waktuBelajar: s.waktuBelajar || prev.waktuBelajar,
          kondisiKesehatan: s.kondisiKesehatan || prev.kondisiKesehatan,
          hobiKeterampilan: s.hobiKeterampilan || prev.hobiKeterampilan,
          ekstrakurikuler: s.ekstrakurikuler || prev.ekstrakurikuler,
          prestasi: s.prestasi || prev.prestasi,
          rencanaBmw: s.rencanaBmw || prev.rencanaBmw,
          citaCita: typeof s.citaCita === 'string' ? s.citaCita : '',
          hambatanCitaCita: s.hambatanCitaCita
            ? {
                akademik: { ...DEFAULT_HAMBATAN_CITA_CITA.akademik, ...s.hambatanCitaCita.akademik },
                keluarga: { ...DEFAULT_HAMBATAN_CITA_CITA.keluarga, ...s.hambatanCitaCita.keluarga },
                finansial: {
                  ...DEFAULT_HAMBATAN_CITA_CITA.finansial,
                  ...s.hambatanCitaCita.finansial,
                },
                lainnya: { ...DEFAULT_HAMBATAN_CITA_CITA.lainnya, ...s.hambatanCitaCita.lainnya },
              }
            : prev.hambatanCitaCita,
          karakterSosialEmosional: s.karakterSosialEmosional
            ? { ...DEFAULT_KARAKTER_SOSIAL_EMOSIONAL, ...s.karakterSosialEmosional }
            : prev.karakterSosialEmosional,
          targetHarapan: s.targetHarapan || prev.targetHarapan,
          photoPreviewUrl: s.photoUrl || prev.photoPreviewUrl,
        };
      }

      const matchedRombel = prefill.kelas
        ? activeRombels.find((r) => r.namaKelas === prefill.kelas)
        : undefined;
      const defaultGuru = matchedRombel
        ? findDefaultGuruForRombel(matchedRombel, guruWaliList)
        : null;
      return {
        ...prev,
        nis: prefill.nis || prev.nis,
        namaLengkap: prefill.namaLengkap ? toTitleCase(prefill.namaLengkap) : prev.namaLengkap,
        rombelId: matchedRombel?.id || prev.rombelId,
        kelas: matchedRombel?.namaKelas || prev.kelas,
        konsentrasiKeahlian: matchedRombel?.konsentrasiKeahlian || prev.konsentrasiKeahlian,
        guruWaliId: defaultGuru?.guruWaliId || prev.guruWaliId,
        guruWaliName: defaultGuru?.guruWaliName || prev.guruWaliName,
        guruWaliNip: defaultGuru?.guruWaliNip || prev.guruWaliNip,
      };
    });
    setSubmittedStudent(null);
    setStep(1);
    window.setTimeout(() => {
      formCardRef.current?.scrollIntoView({ behavior: 'smooth', block: 'start' });
    }, 150);
  };

  const updateField = <K extends keyof FormState>(key: K, value: FormState[K]) => {
    setForm((prev) => ({ ...prev, [key]: value }));
  };

  const handleRombelChange = (selectedId: string) => {
    const found = activeRombels.find((r) => r.id === selectedId);
    if (found) {
      const defaultGuru = findDefaultGuruForRombel(found, guruWaliList);
      setForm((prev) => ({
        ...prev,
        rombelId: found.id,
        kelas: found.namaKelas,
        konsentrasiKeahlian: found.konsentrasiKeahlian,
        guruWaliId: defaultGuru.guruWaliId || prev.guruWaliId,
        guruWaliName: defaultGuru.guruWaliName || prev.guruWaliName,
        guruWaliNip: defaultGuru.guruWaliNip || prev.guruWaliNip,
      }));
    }
  };

  const handleGuruWaliChange = (selectedGuruId: string) => {
    const foundGuru = guruWaliList.find((u) => u.id === selectedGuruId);
    if (foundGuru) {
      setForm((prev) => ({
        ...prev,
        guruWaliId: foundGuru.id,
        guruWaliName: foundGuru.nama,
        guruWaliNip: foundGuru.nip || '',
      }));
    } else {
      setForm((prev) => ({
        ...prev,
        guruWaliId: '',
        guruWaliName: '',
        guruWaliNip: '',
      }));
    }
  };

  const toggleFasilitas = (item: string) => {
    setForm((prev) => {
      const exists = prev.fasilitasBelajar.includes(item);
      return {
        ...prev,
        fasilitasBelajar: exists
          ? prev.fasilitasBelajar.filter((f) => f !== item)
          : [...prev.fasilitasBelajar, item],
      };
    });
  };

  const updateHambatanStatus = (key: keyof HambatanCitaCita, status: AdaTidak) => {
    setForm((prev) => ({
      ...prev,
      hambatanCitaCita: {
        ...prev.hambatanCitaCita,
        [key]: {
          status,
          keterangan: status === 'Ada' ? prev.hambatanCitaCita[key].keterangan : '',
        },
      },
    }));
  };

  const updateHambatanKeterangan = (key: keyof HambatanCitaCita, keterangan: string) => {
    setForm((prev) => ({
      ...prev,
      hambatanCitaCita: {
        ...prev.hambatanCitaCita,
        [key]: {
          ...prev.hambatanCitaCita[key],
          keterangan,
        },
      },
    }));
  };

  const updateKarakterSosialEmosional = (
    key: KarakterSosialEmosionalScaleKey,
    value: SkalaRefleksi
  ) => {
    setForm((prev) => ({
      ...prev,
      karakterSosialEmosional: {
        ...prev.karakterSosialEmosional,
        [key]: value,
      },
    }));
  };

  const updateRefleksiDiri = (value: string) => {
    setForm((prev) => ({
      ...prev,
      karakterSosialEmosional: {
        ...prev.karakterSosialEmosional,
        refleksiDiri: value,
      },
    }));
  };

  const handlePhotoUpload = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    if (!file.type.startsWith('image/')) {
      showToast('error', 'File tidak didukung', 'Silakan pilih file gambar (JPG, PNG, atau WebP).');
      return;
    }

    setIsCompressing(true);
    try {
      const { dataUrl, blob } = await compressImageFile(file, {
        maxWidth: 360,
        maxHeight: 480,
        quality: 0.78,
      });
      setPhotoBlob(blob);
      setPhotoSizeKb(Math.max(1, Math.round(blob.size / 1024)));
      updateField('photoPreviewUrl', dataUrl);
      showToast('success', 'Pas foto siap diunggah', 'Foto otomatis disesuaikan ke rasio 3×4.');
    } catch (err) {
      showToast(
        'error',
        'Gagal memproses foto',
        err instanceof Error ? err.message : 'Coba pilih foto lain.'
      );
    } finally {
      setIsCompressing(false);
      if (fileInputRef.current) fileInputRef.current.value = '';
    }
  };

  const validateStep = (targetStep: number): boolean => {
    if (targetStep === 1) {
      if (form.namaLengkap.trim().length < 2) {
        showToast('warning', 'Nama lengkap belum diisi', 'Mohon isi nama lengkap minimal 2 huruf.');
        return false;
      }
      if (!form.nis.trim()) {
        showToast('warning', 'NIS / NISN wajib diisi', 'Masukkan nomor NIS atau NISN kamu.');
        return false;
      }
      if (!form.jenisKelamin) {
        showToast('warning', 'Jenis Kelamin belum dipilih', 'Pilih Laki-laki atau Perempuan.');
        return false;
      }
      if (!form.kelas.trim()) {
        showToast(
          'warning',
          'Kelas / Rombel belum tersedia',
          'Hubungi Guru Wali agar rombel untuk tahun ajaran aktif ditambahkan terlebih dahulu.'
        );
        return false;
      }
      if (!form.guruWaliId.trim()) {
        showToast(
          'warning',
          'Guru Wali Pembimbing belum dipilih',
          'Pilih nama Bapak/Ibu Guru Wali pembimbingmu pada daftar.'
        );
        return false;
      }
      if (!form.tempatLahir.trim() || !form.tanggalLahir.trim()) {
        showToast(
          'warning',
          'Tempat & tanggal lahir belum lengkap',
          'Lengkapi tempat dan tanggal lahir kamu.'
        );
        return false;
      }
    }
    if (targetStep === 2) {
      if (!form.mapelDiminati.trim()) {
        showToast(
          'warning',
          'Mapel diminati belum diisi',
          'Tuliskan minimal 1 mata pelajaran yang kamu sukai.'
        );
        return false;
      }
    }
    if (targetStep === 3) {
      if (!form.hobiKeterampilan.trim()) {
        showToast(
          'warning',
          'Hobi atau keterampilan belum diisi',
          'Ceritakan hobi atau bakat yang kamu miliki.'
        );
        return false;
      }
      if (!form.targetHarapan.trim()) {
        showToast(
          'warning',
          'Target semester belum diisi',
          'Tuliskan harapan atau target belajarmu semester ini.'
        );
        return false;
      }
    }
    if (targetStep === 4) {
      if (form.karakterSosialEmosional.refleksiDiri.trim().length < 5) {
        showToast(
          'warning',
          'Refleksi Diri wajib diisi',
          'Ceritakan secara singkat hal yang kamu banggakan dan kebiasaan yang ingin diperbaiki.'
        );
        return false;
      }
    }
    return true;
  };

  const goNext = () => {
    if (!validateStep(step)) return;
    setStep((prev) => Math.min(STEPS.length, prev + 1));
    formCardRef.current?.scrollIntoView({ behavior: 'smooth', block: 'start' });
  };

  const goBack = () => {
    setStep((prev) => Math.max(1, prev - 1));
    formCardRef.current?.scrollIntoView({ behavior: 'smooth', block: 'start' });
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!validateStep(1)) {
      setStep(1);
      return;
    }
    if (!validateStep(4)) {
      setStep(4);
      return;
    }
    if (!form.agreed) {
      showToast(
        'warning',
        'Persetujuan refleksi diperlukan',
        'Centang pernyataan konfirmasi sebelum mengirim profil.'
      );
      return;
    }

    setIsSubmitting(true);
    try {
      let finalPhotoUrl = form.photoPreviewUrl;
      if (form.photoPreviewUrl) {
        const uploadRes = await prepareImageForSheets(photoBlob, form.photoPreviewUrl);
        finalPhotoUrl = uploadRes.url;
      }

      const selectedGuru = guruWaliList.find((u) => u.id === form.guruWaliId);

      const created = await createStudentProfile({
        tahunAjaranId: activeAcademicYear.id,
        tahunAjaranLabel: activeAcademicYear.label,
        rombelId: form.rombelId,
        namaLengkap: form.namaLengkap,
        nis: form.nis,
        ...(form.jenisKelamin ? { jenisKelamin: form.jenisKelamin } : {}),
        kelas: form.kelas,
        konsentrasiKeahlian: form.konsentrasiKeahlian,
        guruWaliId: selectedGuru?.id || form.guruWaliId,
        guruWaliName: selectedGuru?.nama || form.guruWaliName,
        guruWaliNip: selectedGuru?.nip || form.guruWaliNip,
        tempatLahir: form.tempatLahir,
        tanggalLahir: form.tanggalLahir,
        noHpSiswa: form.noHpSiswa,
        alamat: form.alamat,
        namaAyah: form.namaAyah,
        namaIbu: form.namaIbu,
        pekerjaanOrtu: form.pekerjaanOrtu,
        noHpWali: form.noHpWali,
        tinggalBersama: form.tinggalBersama,
        transportasi: form.transportasi,
        gayaBelajar: form.gayaBelajar,
        mapelDiminati: form.mapelDiminati,
        alasanMapelDiminati: form.alasanMapelDiminati,
        mapelSulit: form.mapelSulit,
        kendalaMapelSulit: form.kendalaMapelSulit,
        fasilitasBelajar: form.fasilitasBelajar,
        waktuBelajar: form.waktuBelajar,
        kondisiKesehatan: form.kondisiKesehatan || 'Normal dan sehat',
        hobiKeterampilan: form.hobiKeterampilan,
        ekstrakurikuler: form.ekstrakurikuler || 'Belum ada',
        prestasi: form.prestasi || 'Belum ada',
        rencanaBmw: form.rencanaBmw,
        citaCita: form.citaCita || '',
        hambatanCitaCita: form.hambatanCitaCita,
        karakterSosialEmosional: form.karakterSosialEmosional,
        targetHarapan: form.targetHarapan,
        photoUrl: finalPhotoUrl,
      });

      setSubmittedStudent(created);
      showToast(
        'success',
        'Refleksi berhasil tersimpan!',
        `Tercatat pada Tahun Ajaran ${activeAcademicYear.label} untuk Guru Wali ${created.guruWaliName || ''}.`
      );
      window.scrollTo({ top: 0, behavior: 'smooth' });
    } catch (error) {
      showToast(
        'error',
        'Gagal menyimpan data',
        error instanceof Error ? error.message : 'Periksa koneksi internet Anda lalu coba lagi.'
      );
    } finally {
      setIsSubmitting(false);
    }
  };

  const handleDownloadProofPdf = async () => {
    if (!submittedStudent || !pdfTargetRef.current) return;
    setIsExportingPdf(true);
    try {
      const safeName = submittedStudent.namaLengkap.replace(/[^a-zA-Z0-9]+/g, '_');
      const themeMeta = getReportLayoutMeta(selectedProofLayout);
      await exportElementToA4Pdf(
        pdfTargetRef.current,
        `Bukti_SIAPA_DIRIKU_${safeName}_${themeMeta.fileSuffix}.pdf`
      );
      showToast(
        'success',
        `Bukti PDF (${themeMeta.label}) berhasil diunduh`,
        'Dokumen 1 halaman A4 siap disimpan.'
      );
    } catch (error) {
      showToast(
        'error',
        'Gagal mengunduh PDF',
        error instanceof Error ? error.message : 'Silakan coba kembali.'
      );
    } finally {
      setIsExportingPdf(false);
    }
  };

  const whatsappTarget = useMemo(() => {
    if (!submittedStudent) {
      return { nomorWa: '', guruWaliName: '', source: 'settings' as const };
    }
    if (submittedStudent.guruWaliId) {
      const directGuru = guruWaliList.find((u) => u.id === submittedStudent.guruWaliId);
      const directWa = directGuru?.nomorWa || directGuru?.whatsapp || '';
      if (directWa) {
        return {
          nomorWa: directWa,
          guruWaliName: directGuru?.nama || submittedStudent.guruWaliName,
          source: 'rombel' as const,
        };
      }
    }
    return resolveGuruWaliWhatsapp(
      submittedStudent,
      allRombels && allRombels.length > 0 ? allRombels : activeRombels,
      settings.whatsappGuruWali
    );
  }, [submittedStudent, guruWaliList, allRombels, activeRombels, settings.whatsappGuruWali]);

  const whatsappHref = useMemo(() => {
    if (!submittedStudent) return '#';
    const waNumber = whatsappTarget.nomorWa;
    const greetingTarget = whatsappTarget.guruWaliName
      ? `Bapak/Ibu ${whatsappTarget.guruWaliName} (Guru Wali)`
      : `Bapak/Ibu Guru Wali`;
    const text = [
      `Assalamu'alaikum / Selamat pagi ${greetingTarget},`,
      `Saya telah menyelesaikan pengisian *SIAPA DIRIKU? (Pemetaan Profil & Asesmen Diagnostik)*:`,
      ``,
      `• Tahun Ajaran: ${submittedStudent.tahunAjaranLabel || activeAcademicYear.label}`,
      `• Nama: ${submittedStudent.namaLengkap}`,
      `• NIS/NISN: ${submittedStudent.nis}`,
      `• Kelas: ${submittedStudent.kelas} (${submittedStudent.konsentrasiKeahlian})`,
      `• Guru Wali Pembimbing: ${submittedStudent.guruWaliName || whatsappTarget.guruWaliName || '-'}`,
      `• Gaya Belajar Dominan: ${submittedStudent.gayaBelajar}`,
      `• Rencana Pasca-SMK: ${submittedStudent.rencanaBmw}`,
      ``,
      `Terima kasih atas bimbingannya.`,
    ].join('\n');
    const encoded = encodeURIComponent(text);
    return waNumber ? `https://wa.me/${waNumber}?text=${encoded}` : `https://wa.me/?text=${encoded}`;
  }, [submittedStudent, whatsappTarget, activeAcademicYear.label]);

  const handleReset = () => {
    setSubmittedStudent(null);
    setPhotoBlob(null);
    setPhotoSizeKb(null);
    setForm(initialFormState(settings, activeRombels, guruWaliList));
    setStep(1);
    window.scrollTo({ top: 0, behavior: 'smooth' });
  };

  // =========================================================================
  // LAYAR SELESAI SISWA (Kartu Refleksi Personal + WhatsApp + Unduh PDF)
  // =========================================================================
  if (submittedStudent) {
    const insight = LEARNING_STYLE_INSIGHTS[submittedStudent.gayaBelajar];

    return (
      <MotionConfig reducedMotion="user">
        <div className="relative overflow-hidden">
          <div
            aria-hidden="true"
            className="pointer-events-none absolute inset-x-0 top-0 h-80 bg-gradient-to-b from-[#DCFCE7]/50 via-[#F0F6FA] to-transparent"
          />
          <motion.div
            initial={{ opacity: 0, y: 12 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ duration: 0.24, ease: [0.16, 1, 0.3, 1] }}
            className="relative mx-auto max-w-4xl px-4 py-8 sm:px-6 sm:py-12"
          >
            <div className="overflow-hidden rounded-3xl border border-[#D5E3EC] bg-white shadow-sm">
              <div className="h-2 w-full bg-gradient-to-r from-[#14532D] via-[#2D7A50] to-[#C85A32]" />
              <div className="p-6 sm:p-10">
                <div className="flex flex-col sm:flex-row sm:items-center gap-5 pb-7 border-b border-[#E6F0F6]">
                  <div className="relative h-24 w-[74px] shrink-0 overflow-hidden rounded-2xl border border-[#D5E3EC] bg-[#F0F6FA] flex items-center justify-center shadow-xs">
                    {submittedStudent.photoUrl ? (
                      <img
                        src={submittedStudent.photoUrl}
                        alt={submittedStudent.namaLengkap}
                        referrerPolicy="no-referrer"
                        className="h-full w-full object-cover"
                      />
                    ) : (
                      <User className="h-8 w-8 text-[#14532D]/40" />
                    )}
                  </div>
                  <div className="min-w-0 flex-1">
                    <div className="flex items-center gap-2 text-xs font-semibold text-[#14532D]">
                      <CheckCircle2 className="h-4 w-4 shrink-0 text-[#14532D]" />
                      <span>
                        Profil Refleksi Berhasil Tersimpan · {submittedStudent.tahunAjaranLabel}
                      </span>
                    </div>
                    <h1 className="mt-1.5 font-display text-2xl sm:text-3xl font-bold tracking-tight text-[#14532D] [text-wrap:balance]">
                      Hebat, {submittedStudent.namaLengkap}!
                    </h1>
                    <p className="mt-1 text-sm text-slate-600">
                      {submittedStudent.kelas} <span aria-hidden="true">·</span>{' '}
                      {submittedStudent.konsentrasiKeahlian} <span aria-hidden="true">·</span> NIS{' '}
                      <span className="font-mono tabular-nums">{submittedStudent.nis}</span>
                    </p>
                    {submittedStudent.guruWaliName && (
                      <p className="mt-1 text-xs font-semibold text-[#14532D]">
                        Guru Wali Pembimbing: {submittedStudent.guruWaliName}
                      </p>
                    )}
                  </div>
                </div>

                {/* Kartu Refleksi Personal */}
                <div className="mt-7 rounded-2xl border border-[#D5E3EC] bg-[#F0F6FA] p-6 sm:p-7">
                  <div className="flex flex-wrap items-center gap-2">
                    <span className="inline-flex items-center rounded-lg border border-[#F6C8B6] bg-[#FDECE6] px-2.5 py-1 text-xs font-semibold text-[#9A3412]">
                      Hasil Diagnostik · Gaya Belajar {submittedStudent.gayaBelajar}
                    </span>
                  </div>
                  <h2 className="mt-3 text-xl font-bold text-[#14532D] leading-snug">
                    {insight.headline}
                  </h2>
                  <p className="mt-2 text-sm text-slate-700 leading-relaxed">{insight.summary}</p>

                  <div className="mt-6 grid grid-cols-1 md:grid-cols-2 gap-6">
                    <div>
                      <h3 className="text-sm font-bold text-[#14532D]">Kekuatan Gaya Belajarmu</h3>
                      <ul className="mt-3 space-y-2.5 text-sm text-slate-700">
                        {insight.strengths.map((item) => (
                          <li key={item} className="flex items-start gap-2.5">
                            <Check className="h-4 w-4 text-[#14532D] shrink-0 mt-0.5" />
                            <span>{item}</span>
                          </li>
                        ))}
                      </ul>
                    </div>
                    <div>
                      <h3 className="text-sm font-bold text-[#14532D]">
                        Saran Belajar Efektif Untukmu
                      </h3>
                      <ul className="mt-3 space-y-2.5 text-sm text-slate-700">
                        {insight.tips.map((tip, idx) => (
                          <li key={tip} className="flex items-start gap-2.5">
                            <span className="font-mono text-xs font-bold text-[#C85A32] mt-0.5 tabular-nums">
                              0{idx + 1}.
                            </span>
                            <span>{tip}</span>
                          </li>
                        ))}
                      </ul>
                    </div>
                  </div>

                  <div className="mt-6 pt-5 border-t border-[#D5E3EC] grid grid-cols-1 sm:grid-cols-3 gap-4 text-sm">
                    <div>
                      <p className="text-xs text-slate-500">Mapel Paling Diminati</p>
                      <p className="mt-0.5 font-semibold text-[#14532D]">
                        {submittedStudent.mapelDiminati || '-'}
                      </p>
                    </div>
                    <div>
                      <p className="text-xs text-slate-500">Rencana Pasca-SMK (BMW)</p>
                      <p className="mt-0.5 font-semibold text-[#14532D]">
                        {submittedStudent.rencanaBmw}
                      </p>
                    </div>
                    <div>
                      <p className="text-xs text-slate-500">Target Semester Ini</p>
                      <p className="mt-0.5 font-semibold text-[#14532D]">
                        {submittedStudent.targetHarapan || '-'}
                      </p>
                    </div>
                  </div>
                </div>

                {/* Bar Pemilih 5 Tema Desain Bukti Pengisian Murid (Sebelum Cetak/Unduh PDF) */}
                <div className="mt-6 rounded-2xl border border-[#D5E3EC] bg-[#F0F6FA]/85 p-3.5">
                  <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-1.5 mb-2.5">
                    <p className="text-xs font-bold text-[#14532D]">
                      Pilih Tema Desain Bukti Pengisian (1 Halaman A4):
                    </p>
                    <span className="text-[11px] font-semibold text-slate-600">
                      Tema terpilih:{' '}
                      <strong className="text-[#C85A32]">
                        {getReportLayoutMeta(selectedProofLayout).label}
                      </strong>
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
                          className={`flex items-center justify-center gap-1.5 rounded-xl px-2.5 py-2 text-xs font-semibold transition-all cursor-pointer ${
                            active
                              ? 'bg-[#14532D] text-white shadow-xs ring-2 ring-[#14532D]/20'
                              : 'bg-white text-slate-700 border border-[#D5E3EC] hover:border-[#14532D]/40 hover:text-[#14532D]'
                          }`}
                        >
                          <span
                            className="h-2.5 w-2.5 rounded-full shrink-0 border border-white/60"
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

                {/* Tombol Aksi Siswa */}
                <div className="mt-4 flex flex-col sm:flex-row items-stretch sm:items-center gap-3">
                  <motion.a
                    whileHover={{ y: -1 }}
                    whileTap={{ scale: 0.985 }}
                    href={whatsappHref}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="inline-flex flex-1 min-h-[48px] items-center justify-center gap-2 rounded-2xl bg-[#14532D] px-5 py-3.5 text-sm font-semibold text-white shadow-sm hover:bg-[#166534] transition-colors whitespace-nowrap"
                  >
                    <MessageCircle className="h-4 w-4 shrink-0" />
                    Kirim Konfirmasi via WhatsApp
                  </motion.a>

                  <motion.button
                    whileHover={{ y: -1 }}
                    whileTap={{ scale: 0.985 }}
                    type="button"
                    onClick={handleDownloadProofPdf}
                    disabled={isExportingPdf}
                    className="inline-flex flex-1 min-h-[48px] items-center justify-center gap-2 rounded-2xl bg-[#C85A32] px-5 py-3.5 text-sm font-semibold text-white shadow-sm hover:bg-[#A94825] disabled:opacity-60 transition-colors whitespace-nowrap"
                  >
                    <Download className="h-4 w-4 shrink-0" />
                    {isExportingPdf
                      ? 'Menyiapkan PDF A4...'
                      : `Unduh Bukti PDF (${getReportLayoutMeta(selectedProofLayout).label})`}
                  </motion.button>
                </div>

                {whatsappTarget.nomorWa && (
                  <p className="mt-3 text-center text-xs text-slate-600">
                    Konfirmasi WhatsApp diarahkan ke{' '}
                    <strong className="text-[#14532D]">
                      {whatsappTarget.guruWaliName || 'Guru Wali'}
                    </strong>{' '}
                    (<span className="font-mono tabular-nums">+{whatsappTarget.nomorWa}</span>)
                  </p>
                )}

                <div className="mt-5 flex flex-wrap items-center justify-center gap-2.5">
                  <button
                    type="button"
                    onClick={() =>
                      handlePrefillFromStatusCheck({
                        nis: submittedStudent.nis,
                        kelas: submittedStudent.kelas,
                        namaLengkap: submittedStudent.namaLengkap,
                        existingStudent: submittedStudent,
                      })
                    }
                    className="inline-flex items-center gap-2 rounded-xl border border-[#D5E3EC] bg-white px-4 py-2 text-sm font-semibold text-[#14532D] hover:bg-[#DCFCE7]/50 transition-colors"
                  >
                    Perbarui Refleksi Semester Ini
                  </button>
                  <button
                    type="button"
                    onClick={handleReset}
                    className="inline-flex items-center gap-2 rounded-xl px-4 py-2 text-sm font-medium text-slate-600 hover:bg-[#F0F6FA] hover:text-[#14532D] transition-colors"
                  >
                    <RefreshCw className="h-4 w-4" />
                    Isi Profil untuk Peserta Didik Lainnya
                  </button>
                </div>
              </div>
            </div>

            {/* Off-screen calibrated A4 report node for student 1-page PDF download */}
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
                ref={pdfTargetRef}
                student={submittedStudent}
                settings={settings}
                layout={selectedProofLayout}
              />
            </div>
          </motion.div>
        </div>
      </MotionConfig>
    );
  }

  // =========================================================================
  // FORM PENGISIAN BERTAHAP 5 LANGKAH (ICE MIST BLUE + FOREST GREEN + TERRACOTA)
  // =========================================================================
  const progressPercent = (step / STEPS.length) * 100;
  const activeStepMeta = STEPS[step - 1];
  const ActiveStepIcon = activeStepMeta.icon;
  const activeGayaCard =
    GAYA_BELAJAR_CARDS.find((c) => c.id === form.gayaBelajar) || GAYA_BELAJAR_CARDS[0];
  const activeBmwMeta = BMW_CARD_META[form.rencanaBmw];

  return (
    <MotionConfig reducedMotion="user">
      <div className="relative overflow-hidden">
        {/* Soft Ice Mist Blue & Forest Ambient Wash */}
        <div
          aria-hidden="true"
          className="pointer-events-none absolute inset-x-0 top-0 h-[380px] overflow-hidden"
        >
          <div className="absolute -top-24 left-1/2 h-72 w-[680px] -translate-x-1/2 rounded-full bg-gradient-to-r from-[#DCFCE7]/60 via-[#FDECE6]/45 to-[#DBEAFE]/60 blur-3xl" />
        </div>

        <div className="relative mx-auto max-w-5xl px-4 py-6 sm:px-6 sm:py-10">
          {/* Gambar Banner Header Halaman Awal Form Murid (Dapat Diubah Admin) */}
          <div className="mb-7 overflow-hidden rounded-3xl border border-[#D5E3EC] bg-white shadow-sm">
            <div className="relative aspect-[21/9] sm:aspect-[24/9] max-h-[260px] w-full overflow-hidden bg-[#F0F6FA]">
              <img
                src={headerBannerFailed ? defaultHeaderBannerUrl : activeHeaderBanner}
                alt={`Banner ${settings.schoolName} — SIAPA DIRIKU?`}
                referrerPolicy="no-referrer"
                onError={() => setHeaderBannerFailed(true)}
                className="h-full w-full object-cover"
              />
            </div>
          </div>

          {/* Intro Hero Header */}
          <section className="mb-8 text-center max-w-2xl mx-auto">
            <div className="mx-auto mb-3 flex justify-center">
              <CanvasTransparentLogo
                src="/logo-siapa-diriku.png"
                alt="Logo Resmi SIAPA DIRIKU? — Kenali Diri, Raih Masa Depan"
                className="h-24 sm:h-28 w-auto object-contain p-1"
              />
            </div>
            <p className="text-xs sm:text-sm font-medium text-slate-600">
              {settings.schoolName} <span aria-hidden="true">·</span> Tahun Ajaran{' '}
              <span className="font-semibold text-[#14532D] tabular-nums">
                {activeAcademicYear.label}
              </span>
            </p>
            <h1 className="mt-2 font-display text-3xl sm:text-5xl font-bold tracking-tight text-[#14532D] [text-wrap:balance]">
              SIAPA DIRIKU?
            </h1>
            <p className="mt-2.5 text-base sm:text-lg font-semibold text-[#14532D]/85">
              Pemetaan Profil &amp; Asesmen Diagnostik
            </p>
            <p className="mt-2.5 text-sm sm:text-[15px] text-slate-600 leading-relaxed">
              Luangkan sekitar 4 menit untuk mengenali gaya belajarmu, potensimu, dan langkah
              impianmu bersama Guru Wali. Tidak ada jawaban benar atau salah—cukup isi dengan jujur.
            </p>

            {/* Akses Cepat Cek Status Pengisian & Mode Supervisi Kepala Sekolah */}
            <div className="mt-5 flex flex-wrap items-center justify-center gap-2.5">
              <motion.button
                whileHover={{ y: -1 }}
                whileTap={{ scale: 0.985 }}
                type="button"
                onClick={() => setShowStatusModal(true)}
                className="inline-flex min-h-[44px] items-center justify-center gap-2 rounded-2xl border border-[#D5E3EC] bg-white px-5 py-2.5 text-xs sm:text-sm font-semibold text-[#14532D] hover:bg-[#DCFCE7]/50 hover:border-[#14532D]/40 transition-colors shadow-2xs whitespace-nowrap cursor-pointer"
              >
                <FileSearch className="h-4 w-4 shrink-0 text-[#C85A32]" />
                Sudah Pernah Mengisi? Cek Bukti Pengisian
              </motion.button>

              {onOpenSupervisi && (
                <motion.button
                  whileHover={{ y: -1 }}
                  whileTap={{ scale: 0.985 }}
                  type="button"
                  onClick={onOpenSupervisi}
                  className="inline-flex min-h-[44px] items-center justify-center gap-2 rounded-2xl border border-[#D5E3EC] bg-white px-4 py-2.5 text-xs sm:text-sm font-semibold text-slate-700 hover:bg-[#F0F6FA] hover:text-[#14532D] hover:border-[#14532D]/40 transition-colors shadow-2xs whitespace-nowrap cursor-pointer"
                >
                  <Award className="h-4 w-4 shrink-0 text-[#14532D]" />
                  Mode Supervisi Kepala Sekolah
                </motion.button>
              )}
            </div>
          </section>

          {/* Progress Stepper */}
          <div className="mb-6">
            <div className="flex items-center justify-between text-xs font-semibold text-slate-600 mb-2.5">
              <span>
                Langkah <span className="tabular-nums text-[#14532D]">{step}</span> dari{' '}
                {STEPS.length} — <span className="text-[#14532D]">{activeStepMeta.title}</span>
              </span>
              <span className="font-mono tabular-nums text-[#9A3412] font-bold">
                {Math.round(progressPercent)}%
              </span>
            </div>
            <div className="h-2.5 w-full overflow-hidden rounded-full bg-[#DCE7F0] p-0.5">
              <motion.div
                className="h-full rounded-full bg-[#C85A32]"
                initial={false}
                animate={{ width: `${progressPercent}%` }}
                transition={{ duration: 0.3, ease: [0.16, 1, 0.3, 1] }}
              />
            </div>

            <div className="mt-3.5 grid grid-cols-5 gap-1.5 sm:gap-2.5">
              {STEPS.map((s) => {
                const StepIcon = s.icon;
                const active = s.id === step;
                const done = s.id < step;
                return (
                  <button
                    key={s.id}
                    type="button"
                    onClick={() => {
                      if (s.id < step) setStep(s.id);
                    }}
                    disabled={s.id > step}
                    className={`flex min-h-[44px] items-center justify-center sm:justify-start gap-2 rounded-2xl border px-2 sm:px-3 py-2 text-xs font-semibold transition-all ${
                      active
                        ? 'bg-[#DCFCE7]/70 text-[#14532D] border-[#14532D] shadow-2xs'
                        : done
                          ? 'bg-white text-[#14532D] border-[#D5E3EC] hover:bg-[#DCFCE7]/40'
                          : 'bg-white/75 text-slate-400 border-[#D5E3EC]/80 cursor-not-allowed'
                    }`}
                  >
                    <span
                      className={`flex h-7 w-7 shrink-0 items-center justify-center rounded-xl transition-colors ${
                        active
                          ? 'bg-[#14532D] text-white'
                          : done
                            ? 'bg-[#C85A32] text-white'
                            : 'bg-[#F0F6FA] text-slate-400'
                      }`}
                    >
                      {done ? <Check className="h-3.5 w-3.5" /> : <StepIcon className="h-3.5 w-3.5" />}
                    </span>
                    <span className="hidden md:inline truncate">{s.shortTitle}</span>
                  </button>
                );
              })}
            </div>
          </div>

          {/* Main Form Sheet */}
          <form
            ref={formCardRef}
            onSubmit={handleSubmit}
            className="scroll-mt-6 rounded-3xl border border-[#D5E3EC] bg-white p-5 sm:p-8 shadow-sm"
          >
            {/* Thematic Step Banner */}
            <div className="mb-7 flex items-start gap-3.5 rounded-2xl border border-[#D5E3EC] bg-[#F0F6FA] p-4 sm:p-5">
              <div className="flex h-11 w-11 shrink-0 items-center justify-center rounded-2xl bg-[#14532D] text-white shadow-xs">
                <ActiveStepIcon className="h-5 w-5" />
              </div>
              <div className="min-w-0">
                <p className="text-xs font-semibold text-[#14532D]/70">
                  Bagian 0{step} <span aria-hidden="true">·</span> {STEPS.length} Langkah Singkat
                </p>
                <h2 className="mt-0.5 text-lg sm:text-xl font-bold text-[#14532D]">
                  {activeStepMeta.title}
                </h2>
                <p className="mt-1 text-xs sm:text-sm text-slate-600 leading-relaxed">
                  {activeStepMeta.subtitle}
                </p>
              </div>
            </div>

            <AnimatePresence mode="wait" initial={false}>
              {/* ================= LANGKAH 1 ================= */}
              {step === 1 && (
                <motion.div
                  key="step-1"
                  initial={{ opacity: 0, y: 10 }}
                  animate={{ opacity: 1, y: 0 }}
                  exit={{ opacity: 0, y: -8 }}
                  transition={{ duration: 0.2, ease: [0.16, 1, 0.3, 1] }}
                  className="space-y-7"
                >
                  <div>
                    <p className="text-xs font-bold tracking-wide text-[#14532D] mb-3.5">
                      Data Diri Kamu
                    </p>
                    <div className="grid grid-cols-1 sm:grid-cols-2 gap-4 sm:gap-5">
                      <div className="sm:col-span-2">
                        <label className="block text-sm font-semibold text-slate-800 mb-1.5">
                          Nama Lengkap <span className="text-rose-600">*</span>
                        </label>
                        <input
                          ref={firstInputRef}
                          type="text"
                          required
                          value={form.namaLengkap}
                          onChange={(e) =>
                            updateField('namaLengkap', formatTitleCaseLive(e.target.value))
                          }
                          onBlur={(e) => updateField('namaLengkap', toTitleCase(e.target.value))}
                          placeholder="Tuliskan nama lengkap sesuai rapor"
                          className={INPUT_CLASS}
                        />
                      </div>

                      <div>
                        <label className="block text-sm font-semibold text-slate-800 mb-1.5">
                          NIS / NISN <span className="text-rose-600">*</span>
                        </label>
                        <input
                          type="text"
                          required
                          value={form.nis}
                          onChange={(e) => updateField('nis', e.target.value)}
                          placeholder="Nomor Induk Siswa atau NISN"
                          className={`${INPUT_CLASS} font-mono tabular-nums placeholder:font-sans`}
                        />
                      </div>

                      <div>
                        <label className="block text-sm font-semibold text-slate-800 mb-1.5">
                          Jenis Kelamin <span className="text-rose-600">*</span>
                        </label>
                        <div className="grid grid-cols-2 gap-2.5">
                          {JENIS_KELAMIN_OPTIONS.map((jk) => {
                            const selected = form.jenisKelamin === jk;
                            return (
                              <label
                                key={jk}
                                className={`flex min-h-[46px] cursor-pointer items-center justify-center gap-2 rounded-2xl border px-3.5 py-2 text-sm font-semibold transition-all ${
                                  selected
                                    ? 'border-[#14532D] bg-[#DCFCE7]/70 text-[#14532D] shadow-2xs'
                                    : 'border-[#D5E3EC] bg-[#F0F6FA]/60 text-slate-700 hover:border-[#14532D]/40 hover:bg-white'
                                }`}
                              >
                                <input
                                  type="radio"
                                  name="jenisKelamin"
                                  value={jk}
                                  checked={selected}
                                  onChange={() => updateField('jenisKelamin', jk)}
                                  className="h-4 w-4 accent-[#14532D]"
                                />
                                <span>{jk}</span>
                              </label>
                            );
                          })}
                        </div>
                      </div>

                      <div>
                        <label className="block text-sm font-semibold text-slate-800 mb-1.5">
                          Kelas / Konsentrasi Keahlian <span className="text-rose-600">*</span>
                        </label>
                        <select
                          required
                          value={form.rombelId}
                          onChange={(e) => handleRombelChange(e.target.value)}
                          className={SELECT_CLASS}
                        >
                          {activeRombels.length === 0 ? (
                            <option value="">
                              Belum ada rombel aktif untuk {activeAcademicYear.label}
                            </option>
                          ) : (
                            activeRombels.map((rmb) => (
                              <option key={rmb.id} value={rmb.id}>
                                {rmb.namaKelas} — {rmb.konsentrasiKeahlian}
                              </option>
                            ))
                          )}
                        </select>
                        {activeRombels.length === 0 && (
                          <p className="mt-1.5 text-xs text-[#9A3412]">
                            Guru Wali belum membuka daftar rombel untuk Tahun Ajaran{' '}
                            {activeAcademicYear.label}.
                          </p>
                        )}
                      </div>

                      <div>
                        <label className="block text-sm font-semibold text-slate-800 mb-1.5">
                          Guru Wali Pembimbing <span className="text-rose-600">*</span>
                        </label>
                        <select
                          required
                          value={form.guruWaliId}
                          onChange={(e) => handleGuruWaliChange(e.target.value)}
                          className={SELECT_CLASS}
                        >
                          <option value="">-- Pilih Guru Wali Pembimbing --</option>
                          {guruWaliList.map((g) => (
                            <option key={g.id} value={g.id}>
                              {g.nama}
                              {g.nip ? ` (NIP. ${g.nip})` : ''}
                            </option>
                          ))}
                        </select>
                        <p className="mt-1 text-[11px] text-slate-500">
                          Otomatis terisi sesuai plotting kelas, namun kamu tetap dapat memilih Guru Wali pembimbingmu yang sesuai.
                        </p>
                      </div>

                      <div>
                        <label className="block text-sm font-semibold text-slate-800 mb-1.5">
                          Tempat Lahir <span className="text-rose-600">*</span>
                        </label>
                        <input
                          type="text"
                          required
                          value={form.tempatLahir}
                          onChange={(e) =>
                            updateField('tempatLahir', formatTitleCaseLive(e.target.value))
                          }
                          onBlur={(e) => updateField('tempatLahir', toTitleCase(e.target.value))}
                          placeholder="Contoh: Kota Kelahiran"
                          className={INPUT_CLASS}
                        />
                      </div>

                      <div>
                        <label className="block text-sm font-semibold text-slate-800 mb-1.5">
                          Tanggal Lahir <span className="text-rose-600">*</span>
                        </label>
                        <input
                          type="date"
                          required
                          value={form.tanggalLahir}
                          onChange={(e) => updateField('tanggalLahir', e.target.value)}
                          className={INPUT_CLASS}
                        />
                      </div>

                      <div>
                        <label className="block text-sm font-semibold text-slate-800 mb-1.5">
                          No. HP / WhatsApp Siswa
                        </label>
                        <input
                          type="tel"
                          value={form.noHpSiswa}
                          onChange={(e) => updateField('noHpSiswa', e.target.value)}
                          placeholder="08xxxxxxxxxx"
                          className={`${INPUT_CLASS} font-mono tabular-nums placeholder:font-sans`}
                        />
                      </div>

                      <div>
                        <label className="block text-sm font-semibold text-slate-800 mb-1.5">
                          Alamat Lengkap Tempat Tinggal
                        </label>
                        <input
                          type="text"
                          value={form.alamat}
                          onChange={(e) =>
                            updateField('alamat', formatTitleCaseLive(e.target.value))
                          }
                          onBlur={(e) => updateField('alamat', toTitleCase(e.target.value))}
                          placeholder="Dusun/Jalan, RT/RW, Desa, Kecamatan"
                          className={INPUT_CLASS}
                        />
                      </div>
                    </div>
                  </div>

                  <div className="pt-6 border-t border-[#E6F0F6]">
                    <p className="text-xs font-bold tracking-wide text-[#14532D] mb-3.5">
                      Keluarga &amp; Keseharian ke Sekolah
                    </p>
                    <div className="grid grid-cols-1 sm:grid-cols-2 gap-4 sm:gap-5">
                      <div>
                        <label className="block text-sm font-semibold text-slate-800 mb-1.5">
                          Nama Ayah
                        </label>
                        <input
                          type="text"
                          value={form.namaAyah}
                          onChange={(e) =>
                            updateField('namaAyah', formatTitleCaseLive(e.target.value))
                          }
                          onBlur={(e) => updateField('namaAyah', toTitleCase(e.target.value))}
                          placeholder="Nama lengkap ayah / wali"
                          className={INPUT_CLASS}
                        />
                      </div>

                      <div>
                        <label className="block text-sm font-semibold text-slate-800 mb-1.5">
                          Nama Ibu
                        </label>
                        <input
                          type="text"
                          value={form.namaIbu}
                          onChange={(e) =>
                            updateField('namaIbu', formatTitleCaseLive(e.target.value))
                          }
                          onBlur={(e) => updateField('namaIbu', toTitleCase(e.target.value))}
                          placeholder="Nama lengkap ibu"
                          className={INPUT_CLASS}
                        />
                      </div>

                      <div>
                        <label className="block text-sm font-semibold text-slate-800 mb-1.5">
                          Pekerjaan Orang Tua / Wali
                        </label>
                        <input
                          type="text"
                          value={form.pekerjaanOrtu}
                          onChange={(e) =>
                            updateField('pekerjaanOrtu', formatTitleCaseLive(e.target.value))
                          }
                          onBlur={(e) => updateField('pekerjaanOrtu', toTitleCase(e.target.value))}
                          placeholder="Contoh: Wiraswasta, Petani, ASN, Karyawan"
                          className={INPUT_CLASS}
                        />
                      </div>

                      <div>
                        <label className="block text-sm font-semibold text-slate-800 mb-1.5">
                          No. HP / WhatsApp Orang Tua / Wali
                        </label>
                        <input
                          type="tel"
                          value={form.noHpWali}
                          onChange={(e) => updateField('noHpWali', e.target.value)}
                          placeholder="08xxxxxxxxxx"
                          className={`${INPUT_CLASS} font-mono tabular-nums placeholder:font-sans`}
                        />
                      </div>

                      <div>
                        <label
                          htmlFor="tinggal-bersama-select"
                          className="block text-sm font-semibold text-slate-800 mb-1.5"
                        >
                          Saat Ini Tinggal Bersama <span className="text-rose-600">*</span>
                        </label>
                        <select
                          id="tinggal-bersama-select"
                          required
                          value={form.tinggalBersama}
                          onChange={(e) =>
                            updateField('tinggalBersama', e.target.value as TinggalBersama)
                          }
                          className={SELECT_CLASS}
                        >
                          {TINGGAL_OPTIONS.map((opt) => (
                            <option key={opt} value={opt}>
                              {opt}
                            </option>
                          ))}
                        </select>
                      </div>

                      <div>
                        <label
                          htmlFor="transportasi-select"
                          className="block text-sm font-semibold text-slate-800 mb-1.5"
                        >
                          Transportasi Utama ke Sekolah <span className="text-rose-600">*</span>
                        </label>
                        <select
                          id="transportasi-select"
                          required
                          value={form.transportasi}
                          onChange={(e) =>
                            updateField('transportasi', e.target.value as Transportasi)
                          }
                          className={SELECT_CLASS}
                        >
                          {TRANSPORTASI_OPTIONS.map((opt) => (
                            <option key={opt} value={opt}>
                              {opt}
                            </option>
                          ))}
                        </select>
                      </div>
                    </div>
                  </div>
                </motion.div>
              )}

              {/* ================= LANGKAH 2 ================= */}
              {step === 2 && (
                <motion.div
                  key="step-2"
                  initial={{ opacity: 0, y: 10 }}
                  animate={{ opacity: 1, y: 0 }}
                  exit={{ opacity: 0, y: -8 }}
                  transition={{ duration: 0.2, ease: [0.16, 1, 0.3, 1] }}
                  className="space-y-6"
                >
                  <div>
                    <label className="block text-sm font-semibold text-slate-800 mb-2.5">
                      Gaya Belajar Dominan Kamu <span className="text-rose-600">*</span>
                    </label>
                    <div className="grid grid-cols-1 md:grid-cols-3 gap-3.5">
                      {GAYA_BELAJAR_CARDS.map((card) => {
                        const Icon = card.icon;
                        const active = form.gayaBelajar === card.id;
                        return (
                          <motion.button
                            key={card.id}
                            type="button"
                            whileHover={{ y: -3 }}
                            whileTap={{ scale: 0.98 }}
                            transition={{ duration: 0.16 }}
                            onClick={() => updateField('gayaBelajar', card.id)}
                            aria-pressed={active}
                            className={`group flex flex-col items-start rounded-2xl border p-4.5 text-left transition-colors ${
                              active
                                ? 'border-[#14532D] bg-[#DCFCE7]/65 ring-2 ring-[#14532D]/15 shadow-xs'
                                : 'border-[#D5E3EC] bg-white hover:border-[#14532D]/40 hover:bg-[#F0F6FA]/70'
                            }`}
                          >
                            <div className="flex w-full items-center justify-between">
                              <div
                                className={`flex h-11 w-11 items-center justify-center rounded-2xl transition-transform duration-200 group-hover:scale-105 ${
                                  active
                                    ? 'bg-[#14532D] text-white shadow-xs'
                                    : 'bg-[#F0F6FA] text-[#14532D]/75 border border-[#D5E3EC]'
                                }`}
                              >
                                <Icon className="h-5 w-5" />
                              </div>
                              <AnimatePresence mode="wait">
                                {active && (
                                  <motion.span
                                    key="check"
                                    initial={{ scale: 0.5, opacity: 0 }}
                                    animate={{ scale: 1, opacity: 1 }}
                                    exit={{ scale: 0.5, opacity: 0 }}
                                    transition={{ duration: 0.18, ease: [0.16, 1, 0.3, 1] }}
                                    className="flex h-6 w-6 items-center justify-center rounded-full bg-[#14532D] text-white"
                                  >
                                    <Check className="h-3.5 w-3.5" />
                                  </motion.span>
                                )}
                              </AnimatePresence>
                            </div>
                            <h3 className="mt-3.5 text-base font-bold text-[#14532D]">
                              {card.title}
                            </h3>
                            <p className="mt-1 text-xs text-slate-600 leading-relaxed">
                              {card.desc}
                            </p>
                            <p
                              className={`mt-3 text-xs font-semibold ${
                                active ? 'text-[#14532D]' : 'text-slate-500'
                              }`}
                            >
                              {card.cue}
                            </p>
                          </motion.button>
                        );
                      })}
                    </div>

                    {/* Diagnostic Reflection Feedback Tag */}
                    <motion.div
                      key={activeGayaCard.id}
                      initial={{ opacity: 0, y: 4 }}
                      animate={{ opacity: 1, y: 0 }}
                      transition={{ duration: 0.18 }}
                      className="mt-3 rounded-2xl border border-[#F6C8B6] bg-[#FDECE6] px-4 py-3 text-xs sm:text-[13px] leading-relaxed text-[#9A3412]"
                    >
                      <strong className="font-semibold">
                        Diagnostik Gaya {activeGayaCard.title}:{' '}
                      </strong>
                      {activeGayaCard.feedback}
                    </motion.div>
                  </div>

                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-4 sm:gap-5">
                    <div>
                      <label className="block text-sm font-semibold text-slate-800 mb-1.5">
                        Mata Pelajaran Paling Diminati <span className="text-rose-600">*</span>
                      </label>
                      <input
                        type="text"
                        required
                        value={form.mapelDiminati}
                        onChange={(e) =>
                          updateField('mapelDiminati', formatSentenceCaseLive(e.target.value))
                        }
                        onBlur={(e) => updateField('mapelDiminati', toSentenceCase(e.target.value))}
                        placeholder="Contoh: Informatika, Praktik Kejuruan, Bahasa Inggris"
                        className={INPUT_CLASS}
                      />
                    </div>

                    <div>
                      <label className="block text-sm font-semibold text-slate-800 mb-1.5">
                        Alasan Menyukai Mapel Tersebut
                      </label>
                      <input
                        type="text"
                        value={form.alasanMapelDiminati}
                        onChange={(e) =>
                          updateField(
                            'alasanMapelDiminati',
                            formatSentenceCaseLive(e.target.value)
                          )
                        }
                        onBlur={(e) =>
                          updateField('alasanMapelDiminati', toSentenceCase(e.target.value))
                        }
                        placeholder="Contoh: Banyak praktik kreatif dan seru"
                        className={INPUT_CLASS}
                      />
                    </div>

                    <div>
                      <label className="block text-sm font-semibold text-slate-800 mb-1.5">
                        Mata Pelajaran yang Dianggap Sulit
                      </label>
                      <input
                        type="text"
                        value={form.mapelSulit}
                        onChange={(e) =>
                          updateField('mapelSulit', formatSentenceCaseLive(e.target.value))
                        }
                        onBlur={(e) => updateField('mapelSulit', toSentenceCase(e.target.value))}
                        placeholder="Contoh: Matematika, Bahasa Inggris"
                        className={INPUT_CLASS}
                      />
                    </div>

                    <div>
                      <label className="block text-sm font-semibold text-slate-800 mb-1.5">
                        Kendala Utama pada Mapel Tersebut
                      </label>
                      <input
                        type="text"
                        value={form.kendalaMapelSulit}
                        onChange={(e) =>
                          updateField('kendalaMapelSulit', formatSentenceCaseLive(e.target.value))
                        }
                        onBlur={(e) =>
                          updateField('kendalaMapelSulit', toSentenceCase(e.target.value))
                        }
                        placeholder="Contoh: Kesulitan menghafal rumus atau kosakata"
                        className={INPUT_CLASS}
                      />
                    </div>
                  </div>

                  <div>
                    <label className="block text-sm font-semibold text-slate-800 mb-2">
                      Fasilitas Belajar yang Tersedia di Rumah (boleh pilih lebih dari satu)
                    </label>
                    <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5">
                      {FASILITAS_OPTIONS.map((item) => {
                        const active = form.fasilitasBelajar.includes(item);
                        const FacilityIcon = getFasilitasIcon(item);
                        return (
                          <motion.button
                            key={item}
                            type="button"
                            whileTap={{ scale: 0.985 }}
                            onClick={() => toggleFasilitas(item)}
                            aria-pressed={active}
                            className={`flex min-h-[48px] items-center justify-between gap-3 rounded-2xl border px-4 py-2.5 text-sm font-medium transition-colors ${
                              active
                                ? 'border-[#14532D] bg-[#DCFCE7]/65 text-[#14532D] shadow-2xs'
                                : 'border-[#D5E3EC] bg-white text-slate-700 hover:border-[#14532D]/40 hover:bg-[#F0F6FA]/70'
                            }`}
                          >
                            <span className="flex items-center gap-2.5">
                              <FacilityIcon
                                className={`h-4 w-4 shrink-0 ${
                                  active ? 'text-[#14532D]' : 'text-slate-400'
                                }`}
                              />
                              <span>{item}</span>
                            </span>
                            <span
                              className={`flex h-5 w-5 shrink-0 items-center justify-center rounded-md border transition-colors ${
                                active
                                  ? 'border-[#14532D] bg-[#14532D] text-white'
                                  : 'border-[#D5E3EC] bg-white'
                              }`}
                            >
                              {active && <Check className="h-3.5 w-3.5" />}
                            </span>
                          </motion.button>
                        );
                      })}
                    </div>
                  </div>

                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-4 sm:gap-5">
                    <div>
                      <label className="block text-sm font-semibold text-slate-800 mb-1.5">
                        Kebiasaan Waktu Belajar Mandiri di Rumah
                      </label>
                      <select
                        value={form.waktuBelajar}
                        onChange={(e) => updateField('waktuBelajar', e.target.value)}
                        className={SELECT_CLASS}
                      >
                        {WAKTU_BELAJAR_OPTIONS.map((opt) => (
                          <option key={opt} value={opt}>
                            {opt}
                          </option>
                        ))}
                      </select>
                    </div>

                    <div>
                      <label className="block text-sm font-semibold text-slate-800 mb-1.5">
                        Kondisi Kesehatan / Catatan Khusus
                      </label>
                      <input
                        type="text"
                        value={form.kondisiKesehatan}
                        onChange={(e) =>
                          updateField('kondisiKesehatan', formatSentenceCaseLive(e.target.value))
                        }
                        onBlur={(e) =>
                          updateField('kondisiKesehatan', toSentenceCase(e.target.value))
                        }
                        placeholder="Contoh: Normal dan sehat / memakai kacamata / alergi debu"
                        className={INPUT_CLASS}
                      />
                    </div>
                  </div>
                </motion.div>
              )}

              {/* ================= LANGKAH 3 ================= */}
              {step === 3 && (
                <motion.div
                  key="step-3"
                  initial={{ opacity: 0, y: 10 }}
                  animate={{ opacity: 1, y: 0 }}
                  exit={{ opacity: 0, y: -8 }}
                  transition={{ duration: 0.2, ease: [0.16, 1, 0.3, 1] }}
                  className="space-y-6"
                >
                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-4 sm:gap-5">
                    <div>
                      <label className="block text-sm font-semibold text-slate-800 mb-1.5">
                        Hobi &amp; Keterampilan Unggulan <span className="text-rose-600">*</span>
                      </label>
                      <input
                        type="text"
                        required
                        value={form.hobiKeterampilan}
                        onChange={(e) =>
                          updateField('hobiKeterampilan', formatSentenceCaseLive(e.target.value))
                        }
                        onBlur={(e) =>
                          updateField('hobiKeterampilan', toSentenceCase(e.target.value))
                        }
                        placeholder="Contoh: Menggambar, Fotografi, Desain Grafis, Memasak"
                        className={INPUT_CLASS}
                      />
                    </div>

                    <div>
                      <label className="block text-sm font-semibold text-slate-800 mb-1.5">
                        Ekstrakurikuler yang Diikuti / Diminati
                      </label>
                      <input
                        type="text"
                        value={form.ekstrakurikuler}
                        onChange={(e) =>
                          updateField('ekstrakurikuler', formatSentenceCaseLive(e.target.value))
                        }
                        onBlur={(e) =>
                          updateField('ekstrakurikuler', toSentenceCase(e.target.value))
                        }
                        placeholder="Contoh: Pramuka, OSIS, PMR, Futsal (atau Belum ada)"
                        className={INPUT_CLASS}
                      />
                    </div>

                    <div className="sm:col-span-2">
                      <label className="block text-sm font-semibold text-slate-800 mb-1.5">
                        Prestasi yang Pernah Diraih (Akademik / Nonakademik)
                      </label>
                      <input
                        type="text"
                        value={form.prestasi}
                        onChange={(e) =>
                          updateField('prestasi', formatSentenceCaseLive(e.target.value))
                        }
                        onBlur={(e) => updateField('prestasi', toSentenceCase(e.target.value))}
                        placeholder="Contoh: Juara 2 Lomba Poster tingkat Kabupaten (tulis 'Belum ada' jika belum)"
                        className={INPUT_CLASS}
                      />
                    </div>
                  </div>

                  <div>
                    <label className="block text-sm font-semibold text-slate-800 mb-2.5">
                      Rencana Utama Pasca-SMK (BMW) <span className="text-rose-600">*</span>
                    </label>
                    <div className="grid grid-cols-1 md:grid-cols-3 gap-3.5">
                      {BMW_OPTIONS.map((opt) => {
                        const active = form.rencanaBmw === opt;
                        const meta = BMW_CARD_META[opt];
                        const BmwIcon = meta.icon;
                        return (
                          <motion.button
                            key={opt}
                            type="button"
                            whileHover={{ y: -3 }}
                            whileTap={{ scale: 0.98 }}
                            transition={{ duration: 0.16 }}
                            onClick={() => updateField('rencanaBmw', opt)}
                            aria-pressed={active}
                            className={`group flex flex-col items-start rounded-2xl border p-4.5 text-left transition-colors ${
                              active
                                ? 'border-[#14532D] bg-[#DCFCE7]/65 ring-2 ring-[#14532D]/15 shadow-xs'
                                : 'border-[#D5E3EC] bg-white hover:border-[#14532D]/40 hover:bg-[#F0F6FA]/70'
                            }`}
                          >
                            <div className="flex w-full items-center justify-between">
                              <div
                                className={`flex h-10 w-10 items-center justify-center rounded-xl transition-transform duration-200 group-hover:scale-105 ${
                                  active
                                    ? 'bg-[#14532D] text-white shadow-xs'
                                    : 'bg-[#F0F6FA] text-[#14532D]/75 border border-[#D5E3EC]'
                                }`}
                              >
                                <BmwIcon className="h-5 w-5" />
                              </div>
                              <AnimatePresence mode="wait">
                                {active && (
                                  <motion.span
                                    key="bmw-check"
                                    initial={{ scale: 0.5, opacity: 0 }}
                                    animate={{ scale: 1, opacity: 1 }}
                                    exit={{ scale: 0.5, opacity: 0 }}
                                    transition={{ duration: 0.18, ease: [0.16, 1, 0.3, 1] }}
                                    className="flex h-6 w-6 items-center justify-center rounded-full bg-[#14532D] text-white"
                                  >
                                    <Check className="h-3.5 w-3.5" />
                                  </motion.span>
                                )}
                              </AnimatePresence>
                            </div>
                            <p
                              className={`mt-3 text-xs font-bold ${
                                active ? 'text-[#14532D]' : 'text-slate-500'
                              }`}
                            >
                              {meta.shortTag}
                            </p>
                            <p className="mt-1 text-sm font-bold text-slate-900 leading-snug">
                              {opt}
                            </p>
                            <p className="mt-1.5 text-xs text-slate-600 leading-relaxed">
                              {meta.subtitle}
                            </p>
                          </motion.button>
                        );
                      })}
                    </div>

                    {/* Interactive BMW encouragement diagnostic box */}
                    <motion.div
                      key={form.rencanaBmw}
                      initial={{ opacity: 0, y: 4 }}
                      animate={{ opacity: 1, y: 0 }}
                      transition={{ duration: 0.18 }}
                      className="mt-3 rounded-2xl border border-[#F6C8B6] bg-[#FDECE6] px-4 py-3 text-xs sm:text-[13px] leading-relaxed text-[#9A3412]"
                    >
                      <strong className="font-semibold">{activeBmwMeta.shortTag}: </strong>
                      {activeBmwMeta.feedback}
                    </motion.div>
                  </div>

                  {/* Cita-Cita yang Ingin Diraih */}
                  <div>
                    <label className="block text-sm font-semibold text-slate-800 mb-1.5">
                      Cita-Cita yang Ingin Diraih
                    </label>
                    <textarea
                      rows={3}
                      value={form.citaCita}
                      onChange={(e) =>
                        updateField('citaCita', formatSentenceCaseLive(e.target.value))
                      }
                      onBlur={(e) => updateField('citaCita', toSentenceCase(e.target.value))}
                      placeholder="Tuliskan cita-cita atau profesi impianmu di masa depan, misalnya: Menjadi pengusaha kuliner, bekerja di perusahaan otomotif/perhotelan, atau kuliah di bidang tata busana..."
                      className="w-full rounded-2xl border border-[#D5E3EC] bg-[#F0F6FA]/60 px-4 py-3 text-sm text-slate-900 placeholder:text-slate-400 transition-all hover:border-[#14532D]/40 hover:bg-white focus:border-[#14532D] focus:bg-white focus:outline-none focus:ring-4 focus:ring-[#14532D]/10"
                    />
                  </div>

                  {/* Hambatan untuk Mencapai Cita-Cita Tersebut */}
                  <div className="rounded-2xl border border-[#D5E3EC] bg-[#F0F6FA]/75 p-4 sm:p-5 space-y-3.5">
                    <div>
                      <p className="text-sm font-bold text-[#14532D]">
                        Hambatan untuk Mencapai Cita-Cita Tersebut
                      </p>
                      <p className="mt-0.5 text-xs text-slate-600 leading-relaxed">
                        Pilih <strong>Ada</strong> atau <strong>Tidak</strong> untuk setiap aspek
                        di bawah ini. Jika memilih <strong>Ada</strong>, kamu boleh menuliskan
                        keterangan singkat agar Guru Wali bisa membantumu mencari solusi.
                      </p>
                    </div>

                    <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                      {HAMBATAN_ASPEK_LIST.map((item) => {
                        const val = form.hambatanCitaCita[item.key];
                        const isAda = val.status === 'Ada';
                        return (
                          <div
                            key={item.key}
                            className={`rounded-2xl border p-3.5 transition-colors ${
                              isAda
                                ? 'border-[#F6C8B6] bg-[#FDECE6]/55'
                                : 'border-[#D5E3EC] bg-white'
                            }`}
                          >
                            <div className="flex items-center justify-between gap-2">
                              <span className="text-xs sm:text-sm font-semibold text-slate-800">
                                <span className="font-mono text-[#14532D] mr-1">{item.code}.</span>
                                {item.label}
                              </span>

                              <div
                                role="radiogroup"
                                aria-label={`Hambatan ${item.label}`}
                                className="inline-flex rounded-xl border border-[#D5E3EC] bg-[#F0F6FA] p-0.5 shrink-0"
                              >
                                {(['Tidak', 'Ada'] as AdaTidak[]).map((opt) => {
                                  const selected = val.status === opt;
                                  return (
                                    <button
                                      key={opt}
                                      type="button"
                                      role="radio"
                                      aria-checked={selected}
                                      onClick={() => updateHambatanStatus(item.key, opt)}
                                      className={`min-h-[32px] rounded-lg px-3 py-1 text-xs font-semibold transition-all ${
                                        selected
                                          ? opt === 'Ada'
                                            ? 'bg-[#C85A32] text-white shadow-2xs'
                                            : 'bg-[#14532D] text-white shadow-2xs'
                                          : 'text-slate-600 hover:text-[#14532D]'
                                      }`}
                                    >
                                      {opt}
                                    </button>
                                  );
                                })}
                              </div>
                            </div>

                            <AnimatePresence initial={false}>
                              {isAda && (
                                <motion.div
                                  initial={{ opacity: 0, height: 0 }}
                                  animate={{ opacity: 1, height: 'auto' }}
                                  exit={{ opacity: 0, height: 0 }}
                                  transition={{ duration: 0.18 }}
                                  className="overflow-hidden"
                                >
                                  <input
                                    type="text"
                                    maxLength={200}
                                    value={val.keterangan}
                                    onChange={(e) =>
                                      updateHambatanKeterangan(
                                        item.key,
                                        formatSentenceCaseLive(e.target.value)
                                      )
                                    }
                                    onBlur={(e) =>
                                      updateHambatanKeterangan(
                                        item.key,
                                        toSentenceCase(e.target.value)
                                      )
                                    }
                                    placeholder={item.placeholder}
                                    className="mt-2.5 w-full min-h-[38px] rounded-xl border border-[#F6C8B6] bg-white px-3 py-1.5 text-xs text-slate-900 placeholder:text-slate-400 focus:border-[#C85A32] focus:outline-none focus:ring-2 focus:ring-[#FDECE6]"
                                  />
                                </motion.div>
                              )}
                            </AnimatePresence>
                          </div>
                        );
                      })}
                    </div>
                  </div>

                  <div>
                    <label className="block text-sm font-semibold text-slate-800 mb-1.5">
                      Target &amp; Harapan Kamu di Semester Ini{' '}
                      <span className="text-rose-600">*</span>
                    </label>
                    <textarea
                      rows={3}
                      required
                      value={form.targetHarapan}
                      onChange={(e) =>
                        updateField('targetHarapan', formatSentenceCaseLive(e.target.value))
                      }
                      onBlur={(e) => updateField('targetHarapan', toSentenceCase(e.target.value))}
                      placeholder="Tuliskan hal yang ingin kamu capai semester ini atau dukungan yang kamu harapkan dari Guru Wali..."
                      className="w-full rounded-2xl border border-[#D5E3EC] bg-[#F0F6FA]/60 px-4 py-3 text-sm text-slate-900 placeholder:text-slate-400 transition-all hover:border-[#14532D]/40 hover:bg-white focus:border-[#14532D] focus:bg-white focus:outline-none focus:ring-4 focus:ring-[#14532D]/10"
                    />
                  </div>
                </motion.div>
              )}

              {/* ================= LANGKAH 4: KARAKTER & SOSIAL-EMOSIONAL ================= */}
              {step === 4 && (
                <motion.div
                  key="step-4"
                  initial={{ opacity: 0, y: 10 }}
                  animate={{ opacity: 1, y: 0 }}
                  exit={{ opacity: 0, y: -8 }}
                  transition={{ duration: 0.2, ease: [0.16, 1, 0.3, 1] }}
                  className="space-y-5"
                >
                  <div className="rounded-2xl border border-[#BBF7D0] bg-[#DCFCE7]/50 px-4 py-3 text-xs sm:text-sm text-[#14532D] leading-relaxed">
                    <strong>Aspek Karakter dan Perkembangan Sosial-Emosional:</strong> Tidak ada
                    penilaian benar atau salah di sini. Pilih pernyataan yang paling menggambarkan
                    dirimu saat ini agar Guru Wali dapat mendampingimu dengan tepat.
                  </div>

                  <div className="space-y-4">
                    {KARAKTER_SOSIAL_EMOSIONAL_LIST.map((aspek) => {
                      const selectedVal = form.karakterSosialEmosional[aspek.key];
                      const needsSupport = selectedVal === 'Perlu Pendampingan / Jarang';
                      return (
                        <div
                          key={aspek.key}
                          className={`rounded-2xl border p-4 sm:p-5 transition-colors ${
                            needsSupport
                              ? 'border-[#F6C8B6] bg-[#FDECE6]/45'
                              : 'border-[#D5E3EC] bg-white'
                          }`}
                        >
                          <p className="text-sm font-bold text-[#14532D]">
                            <span className="font-mono mr-1.5">{aspek.code}.</span>
                            {aspek.label}
                          </p>
                          <p className="mt-1.5 text-xs sm:text-sm text-slate-600 leading-relaxed">
                            &ldquo;{aspek.question}&rdquo;
                          </p>

                          <div
                            role="radiogroup"
                            aria-label={aspek.label}
                            className="mt-3.5 grid grid-cols-1 sm:grid-cols-3 gap-2.5"
                          >
                            {SKALA_REFLEKSI_OPTIONS.map((skala) => {
                              const active = selectedVal === skala;
                              const isAttentionOpt = skala === 'Perlu Pendampingan / Jarang';
                              return (
                                <motion.button
                                  key={skala}
                                  type="button"
                                  role="radio"
                                  aria-checked={active}
                                  whileTap={{ scale: 0.985 }}
                                  onClick={() => updateKarakterSosialEmosional(aspek.key, skala)}
                                  className={`flex min-h-[44px] items-center justify-between gap-2 rounded-xl border px-3.5 py-2.5 text-left text-xs font-semibold transition-all ${
                                    active
                                      ? isAttentionOpt
                                        ? 'border-[#C85A32] bg-[#FDECE6] text-[#9A3412] ring-2 ring-[#F6C8B6]'
                                        : 'border-[#14532D] bg-[#DCFCE7]/70 text-[#14532D] ring-2 ring-[#14532D]/15'
                                      : 'border-[#D5E3EC] bg-[#F0F6FA]/60 text-slate-700 hover:bg-white hover:border-[#14532D]/40'
                                  }`}
                                >
                                  <span>{skala}</span>
                                  <span
                                    className={`flex h-4.5 w-4.5 shrink-0 items-center justify-center rounded-full border ${
                                      active
                                        ? isAttentionOpt
                                          ? 'border-[#C85A32] bg-[#C85A32] text-white'
                                          : 'border-[#14532D] bg-[#14532D] text-white'
                                        : 'border-[#D5E3EC] bg-white'
                                    }`}
                                  >
                                    {active && <Check className="h-3 w-3" />}
                                  </span>
                                </motion.button>
                              );
                            })}
                          </div>
                        </div>
                      );
                    })}

                    {/* d. Refleksi Diri (Kolom Isian Teks Wajib Diisi) */}
                    <div className="rounded-2xl border border-[#D5E3EC] bg-white p-4 sm:p-5">
                      <label
                        htmlFor="refleksi-diri-textarea"
                        className="block text-sm font-bold text-[#14532D]"
                      >
                        <span className="font-mono mr-1.5">{REFLEKSI_DIRI_META.code}.</span>
                        {REFLEKSI_DIRI_META.label}{' '}
                        <span className="text-rose-600" aria-hidden="true">
                          *
                        </span>
                      </label>
                      <p className="mt-1.5 text-xs sm:text-sm text-slate-600 leading-relaxed">
                        &ldquo;{REFLEKSI_DIRI_META.question}&rdquo;
                      </p>
                      <textarea
                        id="refleksi-diri-textarea"
                        rows={4}
                        maxLength={600}
                        required
                        value={form.karakterSosialEmosional.refleksiDiri}
                        onChange={(e) =>
                          updateRefleksiDiri(formatSentenceCaseLive(e.target.value))
                        }
                        onBlur={(e) => updateRefleksiDiri(toSentenceCase(e.target.value))}
                        placeholder={REFLEKSI_DIRI_META.placeholder}
                        className="mt-3 w-full rounded-2xl border border-[#D5E3EC] bg-[#F0F6FA]/60 px-4 py-3 text-sm text-slate-900 placeholder:text-slate-400 transition-all hover:border-[#14532D]/40 hover:bg-white focus:border-[#14532D] focus:bg-white focus:outline-none focus:ring-4 focus:ring-[#14532D]/10"
                      />
                      <div className="mt-1.5 flex items-center justify-between text-[11px] text-slate-500">
                        <span>Tulis dengan jujur dan santai menggunakan bahasamu sendiri.</span>
                        <span className="font-mono tabular-nums">
                          {form.karakterSosialEmosional.refleksiDiri.length}/600
                        </span>
                      </div>
                    </div>
                  </div>
                </motion.div>
              )}

              {/* ================= LANGKAH 5: PAS FOTO & KONFIRMASI ================= */}
              {step === 5 && (
                <motion.div
                  key="step-5"
                  initial={{ opacity: 0, y: 10 }}
                  animate={{ opacity: 1, y: 0 }}
                  exit={{ opacity: 0, y: -8 }}
                  transition={{ duration: 0.2, ease: [0.16, 1, 0.3, 1] }}
                  className="grid grid-cols-1 md:grid-cols-12 gap-6 items-start"
                >
                  {/* Upload Area */}
                  <div className="md:col-span-5 flex flex-col items-center rounded-2xl border border-dashed border-[#14532D]/35 bg-[#F0F6FA] p-6 text-center">
                    <div className="relative h-48 w-36 overflow-hidden rounded-2xl border-2 border-white bg-white shadow-sm flex items-center justify-center">
                      {form.photoPreviewUrl ? (
                        <img
                          src={form.photoPreviewUrl}
                          alt="Pratinjau Pas Foto 3x4"
                          referrerPolicy="no-referrer"
                          className="h-full w-full object-cover"
                        />
                      ) : (
                        <div className="px-3 text-slate-500 flex flex-col items-center gap-2">
                          <Camera className="h-8 w-8 text-[#14532D]/45" />
                          <span className="text-xs font-medium">Pratinjau 3 × 4</span>
                        </div>
                      )}
                    </div>

                    <input
                      ref={fileInputRef}
                      type="file"
                      accept="image/*"
                      onChange={handlePhotoUpload}
                      className="hidden"
                    />

                    <div className="mt-4 flex flex-wrap items-center justify-center gap-2">
                      <motion.button
                        whileHover={{ y: -1 }}
                        whileTap={{ scale: 0.98 }}
                        type="button"
                        disabled={isCompressing}
                        onClick={() => fileInputRef.current?.click()}
                        className="inline-flex min-h-[44px] items-center gap-2 rounded-2xl bg-[#14532D] px-4 py-2 text-xs font-semibold text-white shadow-xs hover:bg-[#166534] disabled:opacity-60 transition-colors"
                      >
                        <Upload className="h-4 w-4" />
                        {isCompressing
                          ? 'Mengompresi...'
                          : form.photoPreviewUrl
                            ? 'Ganti Pas Foto'
                            : 'Pilih Foto / Kamera'}
                      </motion.button>

                      {form.photoPreviewUrl && (
                        <button
                          type="button"
                          onClick={() => {
                            updateField('photoPreviewUrl', '');
                            setPhotoBlob(null);
                            setPhotoSizeKb(null);
                          }}
                          className="inline-flex min-h-[44px] items-center gap-1.5 rounded-2xl border border-[#D5E3EC] bg-white px-3.5 py-2 text-xs font-semibold text-rose-600 hover:bg-rose-50 transition-colors"
                        >
                          <Trash2 className="h-3.5 w-3.5" />
                          Hapus
                        </button>
                      )}
                    </div>

                    <p className="mt-2.5 text-xs text-slate-500">
                      {photoSizeKb
                        ? `Terkompresi otomatis (${photoSizeKb} KB · rasio 3:4)`
                        : 'Format JPG/PNG, disarankan foto rapi berlatar polos.'}
                    </p>
                  </div>

                  {/* Ringkasan Konfirmasi */}
                  <div className="md:col-span-7 space-y-4">
                    <div className="rounded-2xl border border-[#D5E3EC] bg-[#F0F6FA] p-5">
                      <h3 className="text-sm font-bold text-[#14532D]">Ringkasan Profil Kamu</h3>
                      <dl className="mt-3 space-y-2.5 text-sm">
                        <div className="flex justify-between gap-4 border-b border-[#D5E3EC]/80 pb-2">
                          <dt className="text-slate-600">Tahun Ajaran</dt>
                          <dd className="font-semibold text-[#14532D] text-right">
                            {activeAcademicYear.label}
                          </dd>
                        </div>
                        <div className="flex justify-between gap-4 border-b border-[#D5E3EC]/80 pb-2">
                          <dt className="text-slate-600">Nama / NIS</dt>
                          <dd className="font-semibold text-slate-900 text-right">
                            {form.namaLengkap} ({form.nis})
                          </dd>
                        </div>
                        <div className="flex justify-between gap-4 border-b border-[#D5E3EC]/80 pb-2">
                          <dt className="text-slate-600">Jenis Kelamin</dt>
                          <dd className="font-semibold text-slate-900 text-right">
                            {form.jenisKelamin || '-'}
                          </dd>
                        </div>
                        <div className="flex justify-between gap-4 border-b border-[#D5E3EC]/80 pb-2">
                          <dt className="text-slate-600">Kelas &amp; Jurusan</dt>
                          <dd className="font-semibold text-slate-900 text-right">
                            {form.kelas} · {form.konsentrasiKeahlian}
                          </dd>
                        </div>
                        <div className="flex justify-between gap-4 border-b border-[#D5E3EC]/80 pb-2">
                          <dt className="text-slate-600">Guru Wali Pembimbing</dt>
                          <dd className="font-semibold text-[#14532D] text-right">
                            {form.guruWaliName || '-'}
                          </dd>
                        </div>
                        <div className="flex justify-between gap-4 border-b border-[#D5E3EC]/80 pb-2">
                          <dt className="text-slate-600">Tempat, Tgl Lahir</dt>
                          <dd className="font-medium text-slate-800 text-right">
                            {form.tempatLahir}, {formatBirthDateId(form.tanggalLahir)}
                          </dd>
                        </div>
                        <div className="flex justify-between gap-4 border-b border-[#D5E3EC]/80 pb-2">
                          <dt className="text-slate-600">Gaya Belajar Dominan</dt>
                          <dd className="font-semibold text-[#14532D] text-right">
                            {form.gayaBelajar}
                          </dd>
                        </div>
                        <div className="flex justify-between gap-4 border-b border-[#D5E3EC]/80 pb-2">
                          <dt className="text-slate-600">Mapel Diminati / Sulit</dt>
                          <dd className="font-medium text-slate-800 text-right">
                            {form.mapelDiminati || '-'} / {form.mapelSulit || '-'}
                          </dd>
                        </div>
                        <div className="flex justify-between gap-4 border-b border-[#D5E3EC]/80 pb-2">
                          <dt className="text-slate-600">Rencana Pasca-SMK</dt>
                          <dd className="font-semibold text-[#9A3412] text-right">
                            {form.rencanaBmw}
                          </dd>
                        </div>
                        <div className="flex justify-between gap-4 border-b border-[#D5E3EC]/80 pb-2">
                          <dt className="text-slate-600">Hambatan Cita-Cita</dt>
                          <dd className="font-medium text-slate-800 text-right">
                            {(() => {
                              const active = getActiveHambatanList(form.hambatanCitaCita);
                              return active.length > 0
                                ? active.map((a) => a.shortLabel).join(', ')
                                : 'Tidak ada hambatan';
                            })()}
                          </dd>
                        </div>
                        <div className="flex justify-between gap-4 border-b border-[#D5E3EC]/80 pb-2">
                          <dt className="text-slate-600">Sosial-Emosional</dt>
                          <dd className="font-medium text-slate-800 text-right text-xs">
                            Disiplin:{' '}
                            {getShortSkalaRefleksi(
                              form.karakterSosialEmosional.disiplinTanggungJawab
                            )}{' '}
                            · Emosi:{' '}
                            {getShortSkalaRefleksi(form.karakterSosialEmosional.pengelolaanEmosi)}
                          </dd>
                        </div>
                        <div className="space-y-1">
                          <dt className="text-slate-600">Refleksi Diri</dt>
                          <dd className="rounded-xl border border-[#D5E3EC] bg-white px-3 py-2 text-xs text-slate-700 leading-relaxed whitespace-pre-wrap">
                            {form.karakterSosialEmosional.refleksiDiri.trim() || '-'}
                          </dd>
                        </div>
                      </dl>
                    </div>

                    <label className="flex items-start gap-3 rounded-2xl border border-[#D5E3EC] bg-white p-4 cursor-pointer hover:border-[#14532D]/40 hover:bg-[#DCFCE7]/35 transition-colors">
                      <input
                        type="checkbox"
                        checked={form.agreed}
                        onChange={(e) => updateField('agreed', e.target.checked)}
                        className="mt-0.5 h-5 w-5 rounded border-[#D5E3EC] accent-[#14532D] focus:ring-[#14532D]"
                      />
                      <span className="text-sm text-slate-700 leading-relaxed">
                        Saya menyatakan bahwa seluruh informasi profil dan refleksi diri di atas
                        saya isi dengan jujur untuk keperluan pendampingan belajar bersama Guru
                        Wali.
                      </span>
                    </label>
                  </div>
                </motion.div>
              )}
            </AnimatePresence>

            {/* Navigasi Langkah */}
            <div className="mt-8 pt-5 border-t border-[#E6F0F6] flex items-center justify-between gap-3">
              {step > 1 ? (
                <motion.button
                  whileTap={{ scale: 0.98 }}
                  type="button"
                  onClick={goBack}
                  className="inline-flex min-h-[46px] items-center gap-2 rounded-2xl border border-[#D5E3EC] bg-white px-4.5 py-2.5 text-sm font-semibold text-[#14532D] hover:bg-[#F0F6FA] transition-colors whitespace-nowrap"
                >
                  <ArrowLeft className="h-4 w-4" />
                  Kembali
                </motion.button>
              ) : (
                <div />
              )}

              {step < STEPS.length ? (
                <motion.button
                  whileHover={{ y: -1 }}
                  whileTap={{ scale: 0.985 }}
                  type="button"
                  onClick={goNext}
                  className="inline-flex min-h-[46px] items-center gap-2 rounded-2xl bg-[#C85A32] px-6 py-2.5 text-sm font-semibold text-white shadow-sm shadow-[#C85A32]/25 hover:bg-[#A94825] transition-colors whitespace-nowrap"
                >
                  Lanjutkan ke Langkah {step + 1}
                  <ArrowRight className="h-4 w-4" />
                </motion.button>
              ) : (
                <motion.button
                  whileHover={{ y: -1 }}
                  whileTap={{ scale: 0.985 }}
                  type="submit"
                  disabled={isSubmitting}
                  className="inline-flex min-h-[46px] items-center gap-2 rounded-2xl bg-[#C85A32] px-6 py-2.5 text-sm font-semibold text-white shadow-sm shadow-[#C85A32]/25 hover:bg-[#A94825] disabled:opacity-60 transition-colors whitespace-nowrap"
                >
                  <CheckCircle2 className="h-4 w-4" />
                  {isSubmitting ? 'Menyimpan ke Cloud...' : 'Kirim Refleksi Diriku'}
                </motion.button>
              )}
            </div>
          </form>

          {/* Pop-up / Modal Sambutan Awal */}
          <AnimatePresence>
            {showWelcomeModal && (
              <motion.div
                key="welcome-backdrop"
                initial={{ opacity: 0 }}
                animate={{ opacity: 1 }}
                exit={{ opacity: 0 }}
                transition={{ duration: 0.2 }}
                onClick={(e) => {
                  if (e.target === e.currentTarget) dismissWelcome();
                }}
                className="fixed inset-0 z-[60] flex items-center justify-center bg-[#0F2417]/50 backdrop-blur-xs p-4"
                role="dialog"
                aria-modal="true"
                aria-labelledby="welcome-modal-title"
              >
                <motion.div
                  key="welcome-card"
                  initial={{ opacity: 0, scale: 0.94, y: 14 }}
                  animate={{ opacity: 1, scale: 1, y: 0 }}
                  exit={{ opacity: 0, scale: 0.96, y: 10 }}
                  transition={{ duration: 0.24, ease: [0.16, 1, 0.3, 1] }}
                  className="relative w-full max-w-[460px] max-h-[92vh] overflow-y-auto rounded-3xl border border-[#D5E3EC] bg-white shadow-2xl"
                >
                  {/* Top Illustration Banner */}
                  <div className="relative aspect-[16/9] w-full overflow-hidden bg-[#F0F6FA]">
                    {!welcomeImgFailed ? (
                      <img
                        src={activeWelcomeImage}
                        alt="Ilustrasi refleksi diri pelajar SMK"
                        referrerPolicy="no-referrer"
                        onError={() => setWelcomeImgFailed(true)}
                        className="h-full w-full object-cover"
                      />
                    ) : (
                      <div className="flex h-full w-full flex-col items-center justify-center gap-2 bg-[#F0F6FA] text-[#14532D]">
                        <div className="flex h-14 w-14 items-center justify-center rounded-2xl bg-white shadow-sm border border-[#D5E3EC]">
                          <Compass className="h-7 w-7 text-[#14532D]" />
                        </div>
                        <span className="text-xs font-semibold text-[#14532D]/80">
                          Ruang Refleksi Diri Siswa
                        </span>
                      </div>
                    )}

                    {/* Soft bottom vignette into card body */}
                    <div
                      aria-hidden="true"
                      className="pointer-events-none absolute inset-x-0 bottom-0 h-14 bg-gradient-to-t from-white via-white/40 to-transparent"
                    />

                    {/* Discreet corner close button */}
                    <button
                      type="button"
                      onClick={dismissWelcome}
                      aria-label="Tutup sambutan"
                      className="absolute top-3 right-3 flex h-9 w-9 items-center justify-center rounded-full bg-white/90 text-[#14532D] backdrop-blur-xs shadow-xs hover:bg-white transition-colors"
                    >
                      <X className="h-4 w-4" />
                    </button>
                  </div>

                  {/* Modal Body */}
                  <div className="px-6 pb-6 pt-2 sm:px-7 sm:pb-7 text-center">
                    <div
                      className="mx-auto -mt-12 relative z-10 flex h-22 w-22 items-center justify-center rounded-full bg-[#F0F6FA] p-2 shadow-md shadow-[#14532D]/15 ring-4 ring-white border border-[#D5E3EC]"
                      style={{ borderRadius: '50%' }}
                    >
                      <CanvasTransparentLogo
                        src="/logo-siapa-diriku.png"
                        alt="Logo SIAPA DIRIKU?"
                        className="h-full w-full object-contain p-0.5"
                      />
                    </div>

                    <p className="mt-3 text-xs font-medium text-slate-500">
                      {settings.schoolName} <span aria-hidden="true">·</span>{' '}
                      <span className="tabular-nums">{activeAcademicYear.label}</span>
                    </p>

                    <h2
                      id="welcome-modal-title"
                      className="mt-2 font-display text-xl sm:text-[23px] font-bold leading-snug text-[#14532D] [text-wrap:balance]"
                    >
                      Siapa diriku hari ini? Yuk, temukan jawabannya lewat beberapa pertanyaan
                      singkat di halaman ini.
                    </h2>

                    <p className="mt-2.5 text-xs sm:text-sm text-slate-600 leading-relaxed">
                      Santai saja—tidak ada nilai benar atau salah. Jawabanmu membantu Guru Wali
                      memahami potensi dan cara belajarmu.
                    </p>

                    {/* Primary & Secondary Actions */}
                    <div className="mt-6 space-y-2.5">
                      <motion.button
                        whileHover={{ y: -1.5, scale: 1.01 }}
                        whileTap={{ scale: 0.98 }}
                        transition={{ duration: 0.15 }}
                        type="button"
                        onClick={handleStartFromWelcome}
                        className="inline-flex w-full min-h-[48px] items-center justify-center gap-2 rounded-2xl bg-gradient-to-r from-[#2563EB] via-[#1D4ED8] to-[#0284C7] px-6 py-3 text-sm font-bold text-white shadow-md shadow-blue-600/30 hover:from-[#1D4ED8] hover:via-[#1E40AF] hover:to-[#0369A1] focus-visible:outline-none focus-visible:ring-4 focus-visible:ring-blue-200 transition-all"
                      >
                        Yuk, Mulai
                        <ArrowRight className="h-4 w-4 shrink-0" />
                      </motion.button>

                      <button
                        type="button"
                        onClick={() => {
                          dismissWelcome();
                          setShowStatusModal(true);
                        }}
                        className="inline-flex w-full min-h-[44px] items-center justify-center gap-2 rounded-2xl border border-[#D5E3EC] bg-[#F0F6FA] px-5 py-2.5 text-xs sm:text-sm font-semibold text-[#14532D] hover:bg-[#DCFCE7]/50 hover:border-[#14532D]/30 transition-colors"
                      >
                        <FileSearch className="h-4 w-4 shrink-0 text-[#C85A32]" />
                        Sudah Pernah Mengisi? Cek Bukti Pengisian
                      </button>
                    </div>

                    {/* Low-pressure subtle dismiss link */}
                    <div className="mt-4">
                      <button
                        type="button"
                        onClick={dismissWelcome}
                        className="inline-flex items-center justify-center px-3 py-1.5 text-xs font-medium text-slate-400 hover:text-[#14532D] underline-offset-4 hover:underline transition-colors"
                      >
                        Nanti Saja
                      </button>
                    </div>
                  </div>
                </motion.div>
              </motion.div>
            )}
          </AnimatePresence>

          {/* Modal Cek Status Pengisian Murid */}
          <StudentStatusModal
            isOpen={showStatusModal}
            onClose={() => setShowStatusModal(false)}
            settings={settings}
            activeAcademicYear={activeAcademicYear}
            activeRombels={activeRombels}
            allRombels={allRombels}
            onFillFormNow={handlePrefillFromStatusCheck}
          />
        </div>
      </div>
    </MotionConfig>
  );
}
