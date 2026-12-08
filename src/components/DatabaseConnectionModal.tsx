import { useEffect, useState } from 'react';
import {
  BookOpen,
  Check,
  CheckCircle2,
  ChevronDown,
  Copy,
  Database,
  Link2,
  Loader2,
  RefreshCw,
  Share2,
  ShieldCheck,
  Unplug,
  X,
  AlertCircle,
} from 'lucide-react';
import {
  GAS_TEMPLATE_CODE,
  buildShareableAppUrl,
  isValidGasUrl,
  type GasPingResult,
} from '../services/googleSheetsClient';
import {
  connectToGoogleSheets,
  disconnectGoogleSheets,
} from '../services/googleSheetsService';
import { useToast } from './ToastProvider';

interface DatabaseConnectionModalProps {
  isOpen: boolean;
  currentGasUrl: string;
  onClose: () => void;
  onEnterDemoMode?: () => void;
  onOpenGuide?: () => void;
}

export function DatabaseConnectionModal({
  isOpen,
  currentGasUrl,
  onClose,
  onEnterDemoMode,
  onOpenGuide,
}: DatabaseConnectionModalProps) {
  const { showToast } = useToast();
  const [urlInput, setUrlInput] = useState(currentGasUrl);
  const [testing, setTesting] = useState(false);
  const [pingResult, setPingResult] = useState<GasPingResult | null>(null);
  const [showScript, setShowScript] = useState(false);
  const [copiedScript, setCopiedScript] = useState(false);
  const [copiedLink, setCopiedLink] = useState(false);

  useEffect(() => {
    if (isOpen) {
      setUrlInput(currentGasUrl);
      setPingResult(null);
      setCopiedLink(false);
      setCopiedScript(false);
    }
  }, [isOpen, currentGasUrl]);

  if (!isOpen) return null;

  const trimmedUrl = urlInput.trim();
  const isCurrentlyConnected = Boolean(currentGasUrl);
  const shareableUrl = buildShareableAppUrl(trimmedUrl || currentGasUrl);

  const handleTestAndSave = async () => {
    if (!trimmedUrl) {
      showToast('warning', 'URL Web App Kosong', 'Tempelkan URL Web App Google Apps Script terlebih dahulu.');
      return;
    }
    if (!isValidGasUrl(trimmedUrl)) {
      showToast('error', 'Format URL Tidak Valid', 'URL harus diawali https://script.google.com/macros/s/...');
      return;
    }

    setTesting(true);
    setPingResult(null);
    try {
      const result = await connectToGoogleSheets(trimmedUrl);
      setPingResult(result);
      if (result.connected) {
        showToast(
          'success',
          'Database Google Sheets Terhubung',
          result.spreadsheetName
            ? `Berhasil memuat data dari "${result.spreadsheetName}".`
            : 'Koneksi aktif dan seluruh data sekolah telah dimuat.'
        );
      } else {
        showToast('error', 'Koneksi Gagal', result.message);
      }
    } catch (err) {
      const msg = err instanceof Error ? err.message : 'Gagal menghubungi Google Apps Script.';
      setPingResult({ connected: false, message: msg, latencyMs: 0 });
      showToast('error', 'Gagal Memuat Data', msg);
    } finally {
      setTesting(false);
    }
  };

  const handleCopyShareLink = async () => {
    const targetUrl = trimmedUrl || currentGasUrl;
    if (!isValidGasUrl(targetUrl)) {
      showToast('warning', 'URL Belum Valid', 'Masukkan atau simpan URL Web App yang valid terlebih dahulu.');
      return;
    }
    const fullLink = buildShareableAppUrl(targetUrl);
    try {
      await navigator.clipboard.writeText(fullLink);
      setCopiedLink(true);
      showToast(
        'success',
        'Tautan Siap Pakai Disalin',
        'Bagikan tautan ini ke Guru Wali & murid via WhatsApp agar langsung terhubung otomatis.'
      );
      setTimeout(() => setCopiedLink(false), 3000);
    } catch {
      showToast('info', 'Salin Manual', fullLink);
    }
  };

  const handleCopyScript = async () => {
    try {
      await navigator.clipboard.writeText(GAS_TEMPLATE_CODE);
      setCopiedScript(true);
      showToast('success', 'Kode Apps Script Disalin', 'Tempelkan ke Code.gs di Google Sheets sekolah.');
      setTimeout(() => setCopiedScript(false), 3000);
    } catch {
      showToast('error', 'Gagal Menyalin', 'Silakan blok dan salin teks kode secara manual.');
    }
  };

  const handleDisconnect = () => {
    disconnectGoogleSheets();
    setUrlInput('');
    setPingResult(null);
    showToast('info', 'Koneksi Database Diputus', 'Aplikasi beralih ke mode lokal sementara.');
  };

  return (
    <div
      className="fixed inset-0 z-[85] flex items-center justify-center bg-[#0F2417]/55 backdrop-blur-[3px] p-3 sm:p-5 overflow-y-auto"
      role="dialog"
      aria-modal="true"
      aria-labelledby="db-setup-modal-title"
    >
      <div className="my-auto w-full max-w-2xl rounded-3xl border border-[#D5E3EC] bg-white shadow-2xl overflow-hidden">
        {/* Modal Header */}
        <div className="flex items-start justify-between gap-4 border-b border-[#E6F0F6] bg-[#F0F6FA]/85 px-5 sm:px-7 py-5">
          <div className="flex items-start gap-3.5">
            <div className="flex h-11 w-11 shrink-0 items-center justify-center rounded-2xl bg-[#14532D] text-white shadow-xs">
              <Database className="h-5 w-5" />
            </div>
            <div>
              <p className="text-[11px] font-bold uppercase tracking-wider text-[#C85A32]">
                Konektor Google Sheets Mandiri (BYOD)
              </p>
              <h2
                id="db-setup-modal-title"
                className="mt-0.5 font-display text-xl sm:text-2xl font-bold text-[#14532D] leading-tight"
              >
                Hubungkan Database Google Sheets Sekolah
              </h2>
              <p className="mt-1 text-xs sm:text-sm text-slate-600 leading-relaxed">
                Seluruh profil murid, log pendampingan, dan laporan semester tersimpan langsung di
                Google Drive milik sekolah tanpa biaya server.
              </p>
            </div>
          </div>

          <button
            type="button"
            onClick={() => {
              if (!isCurrentlyConnected && onEnterDemoMode) {
                onEnterDemoMode();
              } else {
                onClose();
              }
            }}
            aria-label="Tutup jendela koneksi database"
            className="rounded-xl p-2 text-slate-400 hover:bg-white hover:text-[#14532D] transition-colors shrink-0 cursor-pointer"
          >
            <X className="h-5 w-5" />
          </button>
        </div>

        {/* Modal Body */}
        <div className="p-5 sm:p-7 space-y-5 max-h-[calc(100vh-12rem)] overflow-y-auto">
          {/* Status Card if Connected */}
          {isCurrentlyConnected && (
            <div className="flex flex-wrap items-center justify-between gap-3 rounded-2xl border border-[#BBF7D0] bg-[#DCFCE7]/55 px-4 py-3">
              <div className="flex items-center gap-2.5 min-w-0">
                <CheckCircle2 className="h-5 w-5 shrink-0 text-[#14532D]" />
                <div className="min-w-0">
                  <p className="text-xs font-bold text-[#14532D]">
                    Database Google Sheets Aktif
                  </p>
                  <p className="truncate text-[11px] font-mono text-slate-600 max-w-md">
                    {currentGasUrl}
                  </p>
                </div>
              </div>
              <button
                type="button"
                onClick={handleDisconnect}
                className="inline-flex items-center gap-1.5 rounded-xl border border-rose-200 bg-white px-3 py-1.5 text-xs font-semibold text-rose-700 hover:bg-rose-50 transition-colors whitespace-nowrap shrink-0 cursor-pointer"
              >
                <Unplug className="h-3.5 w-3.5" />
                <span>Putuskan / Ganti Database</span>
              </button>
            </div>
          )}

          {/* Input URL Web App */}
          <div className="space-y-2">
            <label
              htmlFor="gas-webapp-url-input"
              className="block text-sm font-bold text-[#14532D]"
            >
              URL Web App Google Apps Script
            </label>
            <div className="relative">
              <Link2 className="pointer-events-none absolute left-3.5 top-1/2 -translate-y-1/2 h-4 w-4 text-slate-400" />
              <input
                id="gas-webapp-url-input"
                type="url"
                value={urlInput}
                onChange={(e) => setUrlInput(e.target.value)}
                placeholder="https://script.google.com/macros/s/.../exec"
                className="w-full rounded-xl border border-[#D5E3EC] bg-[#F8FAFC] pl-10 pr-4 py-3 text-sm font-mono text-slate-800 placeholder:text-slate-400 focus:border-[#14532D] focus:bg-white focus:outline-none focus:ring-4 focus:ring-[#14532D]/10 transition-all"
              />
            </div>
            <p className="text-xs text-slate-500 leading-relaxed">
              Dapatkan URL ini setelah melakukan <strong>Deploy &rarr; Web app</strong> (akses:{' '}
              <strong>Anyone</strong>) di Google Apps Script pada spreadsheet sekolah.
            </p>
          </div>

          {/* Primary Action Buttons */}
          <div className="flex flex-wrap items-center gap-2.5">
            <button
              type="button"
              onClick={handleTestAndSave}
              disabled={testing}
              className="inline-flex items-center justify-center gap-2 rounded-xl bg-[#14532D] px-4 py-2.5 text-sm font-semibold text-white hover:bg-[#166534] disabled:opacity-60 transition-colors whitespace-nowrap shrink-0 cursor-pointer"
            >
              {testing ? (
                <Loader2 className="h-4 w-4 animate-spin" />
              ) : (
                <RefreshCw className="h-4 w-4" />
              )}
              <span>{testing ? 'Menguji & Memuat Data...' : 'Uji & Simpan Koneksi'}</span>
            </button>

            <button
              type="button"
              onClick={handleCopyShareLink}
              disabled={!isValidGasUrl(trimmedUrl || currentGasUrl)}
              className="inline-flex items-center justify-center gap-2 rounded-xl border border-[#D5E3EC] bg-white px-4 py-2.5 text-sm font-semibold text-[#14532D] hover:border-[#14532D]/40 hover:bg-[#F0F6FA] disabled:opacity-50 transition-colors whitespace-nowrap shrink-0 cursor-pointer"
            >
              {copiedLink ? (
                <Check className="h-4 w-4 text-[#14532D]" />
              ) : (
                <Share2 className="h-4 w-4 text-[#C85A32]" />
              )}
              <span>
                {copiedLink
                  ? 'Tautan Disalin!'
                  : 'Salin Tautan Aplikasi Siap Pakai (Untuk Murid & Guru)'}
              </span>
            </button>
          </div>

          {/* Ping Test Feedback */}
          {pingResult && (
            <div
              className={`rounded-2xl border p-3.5 text-xs leading-relaxed flex items-start gap-2.5 ${
                pingResult.connected
                  ? 'border-[#BBF7D0] bg-[#DCFCE7]/50 text-[#14532D]'
                  : 'border-rose-200 bg-rose-50 text-rose-800'
              }`}
            >
              {pingResult.connected ? (
                <CheckCircle2 className="h-4 w-4 shrink-0 mt-0.5 text-[#14532D]" />
              ) : (
                <AlertCircle className="h-4 w-4 shrink-0 mt-0.5 text-rose-600" />
              )}
              <div className="min-w-0 flex-1">
                <p className="font-bold">
                  {pingResult.connected ? 'Koneksi Berhasil' : 'Koneksi Belum Berhasil'}
                  {pingResult.latencyMs > 0 && (
                    <span className="ml-2 font-mono font-normal opacity-80 tabular-nums">
                      ({pingResult.latencyMs} ms)
                    </span>
                  )}
                </p>
                <p className="mt-0.5">{pingResult.message}</p>
                {pingResult.connected && isValidGasUrl(trimmedUrl || currentGasUrl) && (
                  <p className="mt-1.5 text-[11px] font-medium text-[#14532D]/85">
                    Link siap bagikan: <span className="font-mono break-all">{shareableUrl}</span>
                  </p>
                )}
              </div>
            </div>
          )}

          {/* Quick 3-step guide + Copy Code.gs */}
          <div className="rounded-2xl border border-[#D5E3EC] bg-[#F0F6FA]/70 p-4 space-y-3">
            <div className="flex flex-wrap items-center justify-between gap-2">
              <div className="flex items-center gap-2">
                <ShieldCheck className="h-4 w-4 text-[#14532D]" />
                <h3 className="text-xs sm:text-sm font-bold text-[#14532D]">
                  Belum punya Web App? Siapkan dalam 2 menit
                </h3>
              </div>
              {onOpenGuide && (
                <button
                  type="button"
                  onClick={onOpenGuide}
                  className="inline-flex items-center gap-1.5 text-xs font-bold text-[#C85A32] hover:underline whitespace-nowrap shrink-0 cursor-pointer"
                >
                  <BookOpen className="h-3.5 w-3.5" />
                  <span>Lihat Panduan Lengkap</span>
                </button>
              )}
            </div>

            <ol className="space-y-1.5 text-xs text-slate-700 list-decimal pl-4 leading-relaxed">
              <li>
                Buat Google Spreadsheet baru di Google Drive sekolah (misalnya:{' '}
                <strong>Database Siapa Diriku</strong>).
              </li>
              <li>
                Buka menu <strong>Extensions &rarr; Apps Script</strong>, hapus kode bawaan, lalu
                tempelkan kode konektor di bawah ini.
              </li>
              <li>
                Klik <strong>Deploy &rarr; New deployment &rarr; Web app</strong> (Execute as:{' '}
                <strong>Me</strong>, Who has access: <strong>Anyone</strong>), lalu salin URL{' '}
                <code className="font-mono text-[#14532D]">/exec</code> ke kolom di atas.
              </li>
            </ol>

            <div className="pt-1 flex flex-wrap items-center justify-between gap-2">
              <button
                type="button"
                onClick={() => setShowScript((prev) => !prev)}
                className="inline-flex items-center gap-1.5 rounded-lg border border-[#D5E3EC] bg-white px-3 py-1.5 text-xs font-semibold text-[#14532D] hover:bg-[#F8FAFC] transition-colors whitespace-nowrap shrink-0 cursor-pointer"
              >
                <ChevronDown
                  className={`h-3.5 w-3.5 transition-transform ${showScript ? 'rotate-180' : ''}`}
                />
                <span>{showScript ? 'Sembunyikan Kode Apps Script' : 'Lihat Kode Apps Script (Code.gs)'}</span>
              </button>

              <button
                type="button"
                onClick={handleCopyScript}
                className="inline-flex items-center gap-1.5 rounded-lg bg-[#C85A32] px-3 py-1.5 text-xs font-semibold text-white hover:bg-[#A94825] transition-colors whitespace-nowrap shrink-0 cursor-pointer"
              >
                {copiedScript ? <Check className="h-3.5 w-3.5" /> : <Copy className="h-3.5 w-3.5" />}
                <span>{copiedScript ? 'Kode Disalin' : 'Salin Kode Code.gs'}</span>
              </button>
            </div>

            {showScript && (
              <pre className="max-h-56 overflow-auto rounded-xl border border-[#D5E3EC] bg-[#0F2417] p-3.5 text-[11px] font-mono text-emerald-100 leading-relaxed">
                {GAS_TEMPLATE_CODE}
              </pre>
            )}
          </div>
        </div>

        {/* Footer Actions */}
        <div className="flex flex-wrap items-center justify-between gap-3 border-t border-[#E6F0F6] bg-[#F8FAFC] px-5 sm:px-7 py-4">
          {!isCurrentlyConnected && onEnterDemoMode ? (
            <button
              type="button"
              onClick={onEnterDemoMode}
              className="text-xs font-semibold text-slate-600 hover:text-[#14532D] underline-offset-4 hover:underline whitespace-nowrap shrink-0 cursor-pointer"
            >
              Masuk Mode Demo Lokal (Sementara)
            </button>
          ) : (
            <span className="text-xs text-slate-500">
              Murid &amp; Guru Wali otomatis terhubung lewat link <code className="font-mono">?api=</code>.
            </span>
          )}

          <div className="flex items-center gap-2 ml-auto">
            {isCurrentlyConnected && (
              <button
                type="button"
                onClick={onClose}
                className="rounded-xl bg-[#14532D] px-4 py-2 text-xs sm:text-sm font-semibold text-white hover:bg-[#166534] transition-colors whitespace-nowrap shrink-0 cursor-pointer"
              >
                Selesai &amp; Lanjutkan
              </button>
            )}
          </div>
        </div>
      </div>
    </div>
  );
}
