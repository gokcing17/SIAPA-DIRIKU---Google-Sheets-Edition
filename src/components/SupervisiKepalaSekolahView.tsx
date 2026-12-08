import React, { useState } from 'react';
import { Award, Eye, EyeOff, KeyRound, LogOut, ShieldCheck } from 'lucide-react';
import { type AcademicYear, type RombelItem, type SchoolSettings } from '../types';
import { MonitoringKepalaSekolahPanel } from './MonitoringKepalaSekolahPanel';
import { useToast } from './ToastProvider';

interface SupervisiKepalaSekolahViewProps {
  settings: SchoolSettings;
  academicYears: AcademicYear[];
  activeAcademicYear: AcademicYear;
  rombels: RombelItem[];
  isAuthenticated: boolean;
  onLoginSuccess: () => void;
  onLogout: () => void;
}

const INPUT_CLASS =
  'w-full min-h-[42px] rounded-xl border border-[#D5E3EC] bg-[#F0F6FA]/60 px-3.5 text-sm text-slate-900 placeholder:text-slate-400 focus:border-[#14532D] focus:bg-white focus:outline-none focus:ring-4 focus:ring-[#14532D]/10 transition-all';

export function SupervisiKepalaSekolahView({
  settings,
  academicYears,
  activeAcademicYear,
  rombels,
  isAuthenticated,
  onLoginSuccess,
  onLogout,
}: SupervisiKepalaSekolahViewProps) {
  const { showToast } = useToast();
  const [pinInput, setPinInput] = useState('');
  const [showPin, setShowPin] = useState(false);

  const hasDedicatedSupervisiPin = Boolean(
    settings.supervisiPin && settings.supervisiPin.trim().length >= 4
  );

  const handleLogin = (e: React.FormEvent) => {
    e.preventDefault();
    const cleanInput = pinInput.trim();
    if (cleanInput.length < 4) {
      showToast('warning', 'PIN tidak valid', 'Masukkan minimal 4–6 digit angka PIN.');
      return;
    }

    const adminPin = (settings.adminPin || '').trim() || '123456';
    const supervisiPin = (settings.supervisiPin || '').trim();

    const isMatch =
      cleanInput === adminPin || (supervisiPin.length >= 4 && cleanInput === supervisiPin);

    if (!isMatch) {
      showToast(
        'error',
        'PIN Supervisi tidak cocok',
        hasDedicatedSupervisiPin
          ? 'Masukkan PIN Supervisi Kepala Sekolah atau PIN Admin yang berlaku.'
          : 'Masukkan PIN Admin yang berlaku untuk masuk ke Mode Supervisi.'
      );
      return;
    }

    setPinInput('');
    onLoginSuccess();
    showToast(
      'success',
      'Berhasil masuk Mode Supervisi Kepala Sekolah',
      'Tampilan bersifat read-only terhadap data murid & catatan Guru Wali.'
    );
  };

  if (!isAuthenticated) {
    return (
      <div className="mx-auto max-w-md px-4 py-12 sm:py-16">
        <div className="rounded-3xl border border-[#D5E3EC] bg-white p-7 sm:p-8 shadow-sm">
          <div className="flex h-12 w-12 items-center justify-center rounded-2xl bg-[#14532D] text-white">
            <Award className="h-6 w-6" />
          </div>
          <h1 className="mt-4 font-display text-2xl font-bold text-[#14532D]">
            Mode Supervisi Kepala Sekolah
          </h1>
          <p className="mt-1.5 text-sm text-slate-600 leading-relaxed">
            Masukkan{' '}
            <strong>
              {hasDedicatedSupervisiPin
                ? 'PIN Supervisi Kepala Sekolah atau PIN Admin'
                : '6 digit PIN Admin'}
            </strong>{' '}
            untuk memantau keterisian asesmen murid, progres pertemuan Guru Wali, serta mengesahkan
            laporan semester (Permendikdasmen No. 11 Tahun 2025).
          </p>

          <form onSubmit={handleLogin} className="mt-6 space-y-4">
            <div>
              <label className="block text-xs font-semibold text-slate-700 mb-1.5">
                PIN Supervisi / Admin (6 Digit Angka) <span className="text-rose-600">*</span>
              </label>
              <div className="relative">
                <input
                  type={showPin ? 'text' : 'password'}
                  inputMode="numeric"
                  pattern="[0-9]{4,20}"
                  maxLength={6}
                  required
                  autoFocus
                  value={pinInput}
                  onChange={(e) => setPinInput(e.target.value.replace(/\D/g, '').slice(0, 6))}
                  placeholder={
                    hasDedicatedSupervisiPin
                      ? 'Masukkan PIN Supervisi / PIN Admin'
                      : 'Masukkan 6 digit PIN Admin'
                  }
                  className={`${INPUT_CLASS} pr-11 font-mono text-base tracking-[0.3em] placeholder:font-sans placeholder:text-sm placeholder:tracking-normal`}
                />
                <button
                  type="button"
                  onClick={() => setShowPin((p) => !p)}
                  aria-label={showPin ? 'Sembunyikan PIN' : 'Tampilkan PIN'}
                  className="absolute inset-y-0 right-0 flex items-center px-3.5 text-slate-400 hover:text-[#14532D] transition-colors"
                >
                  {showPin ? <EyeOff className="h-4 w-4" /> : <Eye className="h-4 w-4" />}
                </button>
              </div>
              <p className="mt-1.5 text-[11px] text-slate-500">
                Akses ini bersifat <strong>read-only</strong> terhadap data siswa dan log bimbingan
                Guru Wali; pengesahan hanya menambahkan status supervisi resmi Kepala Sekolah.
              </p>
            </div>

            <button
              type="submit"
              disabled={pinInput.trim().length < 4}
              className="w-full min-h-[48px] inline-flex items-center justify-center gap-2 rounded-2xl bg-[#14532D] px-5 py-2.5 text-sm font-semibold text-white hover:bg-[#166534] disabled:opacity-60 transition-colors shadow-xs cursor-pointer"
            >
              <KeyRound className="h-4 w-4" />
              Masuk Mode Supervisi Kepala Sekolah
            </button>
          </form>
        </div>
      </div>
    );
  }

  return (
    <div className="mx-auto max-w-[1360px] px-4 py-6 sm:px-6 lg:px-8">
      <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4 pb-6 mb-6 border-b border-[#D5E3EC]">
        <div>
          <div className="flex flex-wrap items-center gap-2 text-xs font-medium text-slate-600">
            <span className="inline-flex items-center gap-1.5 font-semibold text-[#14532D]">
              <ShieldCheck className="h-4 w-4 text-[#C85A32]" />
              Mode Supervisi Kepala Sekolah · {settings.schoolName}
            </span>
            <span aria-hidden="true">·</span>
            <span className="font-semibold text-[#14532D]">
              TA Aktif: {activeAcademicYear.label}
            </span>
          </div>
          <h1 className="mt-1 font-display text-2xl sm:text-3xl font-bold text-[#14532D]">
            Dasbor Supervisi Kepala Sekolah
          </h1>
          <p className="mt-0.5 text-xs text-slate-600">
            {settings.headmasterName?.trim()
              ? `Kepala Sekolah: ${settings.headmasterName.trim()}${
                  settings.headmasterNip?.trim() ? ` (NIP. ${settings.headmasterNip.trim()})` : ''
                }`
              : 'Mode pengawasan implementasi Guru Wali (Read-Only Data Murid & Log)'}
          </p>
        </div>

        <button
          type="button"
          onClick={onLogout}
          className="inline-flex self-start sm:self-auto items-center gap-2 rounded-xl border border-[#D5E3EC] bg-white px-4 py-2 text-xs font-semibold text-slate-700 hover:bg-rose-50 hover:text-rose-700 hover:border-rose-200 transition-colors whitespace-nowrap cursor-pointer"
        >
          <LogOut className="h-3.5 w-3.5" />
          Keluar Mode Supervisi
        </button>
      </div>

      <MonitoringKepalaSekolahPanel
        settings={settings}
        academicYears={academicYears}
        activeAcademicYear={activeAcademicYear}
        rombels={rombels}
        supervisorLabel={settings.headmasterName?.trim() || 'Kepala Sekolah'}
        isStandaloneMode={true}
      />
    </div>
  );
}
