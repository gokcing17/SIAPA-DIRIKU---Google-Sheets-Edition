import React, { useEffect, useMemo, useRef, useState } from 'react';
import { CalendarDays, ChevronLeft, ChevronRight } from 'lucide-react';
import {
  formatIndonesianDateSlash,
  getTodayIsoLocal,
  parseIndonesianDateSlashToIso,
} from '../types';

const BULAN_KALENDER = [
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

const HARI_KALENDER = ['Min', 'Sen', 'Sel', 'Rab', 'Kam', 'Jum', 'Sab'];

interface IndonesianDateInputProps {
  id?: string;
  value: string; // ISO yyyy-mm-dd
  onChange: (isoDate: string) => void;
  required?: boolean;
  ariaLabel?: string;
  placeholder?: string;
}

function autoFormatDigitsToSlash(rawValue: string, prevValue: string): string {
  const digits = rawValue.replace(/\D/g, '').slice(0, 8);
  const isDeleting = rawValue.length < prevValue.length;

  // Izinkan penghapusan tanda '/' dengan mulus
  if (isDeleting && /^(\d{2}|\d{2}\/\d{2})$/.test(rawValue)) {
    return rawValue;
  }

  if (digits.length <= 2) {
    return digits.length === 2 && !isDeleting ? `${digits}/` : digits;
  }
  if (digits.length <= 4) {
    const base = `${digits.slice(0, 2)}/${digits.slice(2)}`;
    return digits.length === 4 && !isDeleting ? `${base}/` : base;
  }
  return `${digits.slice(0, 2)}/${digits.slice(2, 4)}/${digits.slice(4)}`;
}

export function IndonesianDateInput({
  id,
  value,
  onChange,
  required = false,
  ariaLabel = 'Tanggal format dd/mm/yyyy',
  placeholder = 'dd/mm/yyyy',
}: IndonesianDateInputProps) {
  const containerRef = useRef<HTMLDivElement | null>(null);
  const inputRef = useRef<HTMLInputElement | null>(null);
  const [displayText, setDisplayText] = useState<string>(() =>
    value ? formatIndonesianDateSlash(value) : ''
  );
  const [hasError, setHasError] = useState(false);
  const [isOpen, setIsOpen] = useState(false);

  const todayIso = getTodayIsoLocal();

  const parseIsoParts = (iso: string): { year: number; month: number; day: number } => {
    const match = /^(\d{4})-(\d{2})-(\d{2})$/.exec(iso || '');
    if (match) {
      return {
        year: Number(match[1]),
        month: Number(match[2]) - 1,
        day: Number(match[3]),
      };
    }
    const now = new Date();
    return {
      year: now.getFullYear(),
      month: now.getMonth(),
      day: now.getDate(),
    };
  };

  const initialView = parseIsoParts(value || todayIso);
  const [viewYear, setViewYear] = useState(initialView.year);
  const [viewMonth, setViewMonth] = useState(initialView.month);

  // Sinkronkan tampilan teks saat prop `value` berubah dari luar (mis. Edit Log / Muat Semester / Reset)
  useEffect(() => {
    setDisplayText(value ? formatIndonesianDateSlash(value) : '');
    setHasError(false);
    inputRef.current?.setCustomValidity('');
    if (value) {
      const parts = parseIsoParts(value);
      setViewYear(parts.year);
      setViewMonth(parts.month);
    }
  }, [value]);

  // Tutup kalender saat klik di luar komponen atau tekan Escape
  useEffect(() => {
    if (!isOpen) return;
    const handlePointerDown = (event: MouseEvent) => {
      if (containerRef.current && !containerRef.current.contains(event.target as Node)) {
        setIsOpen(false);
      }
    };
    const handleKeyDown = (event: KeyboardEvent) => {
      if (event.key === 'Escape') {
        setIsOpen(false);
      }
    };
    document.addEventListener('mousedown', handlePointerDown);
    document.addEventListener('keydown', handleKeyDown);
    return () => {
      document.removeEventListener('mousedown', handlePointerDown);
      document.removeEventListener('keydown', handleKeyDown);
    };
  }, [isOpen]);

  const calendarCells = useMemo(() => {
    const firstDayWeekday = new Date(viewYear, viewMonth, 1).getDay();
    const daysInMonth = new Date(viewYear, viewMonth + 1, 0).getDate();
    const cells: Array<{ day: number; iso: string } | null> = [];

    for (let i = 0; i < firstDayWeekday; i += 1) {
      cells.push(null);
    }
    for (let d = 1; d <= daysInMonth; d += 1) {
      const iso = `${viewYear}-${String(viewMonth + 1).padStart(2, '0')}-${String(d).padStart(
        2,
        '0'
      )}`;
      cells.push({ day: d, iso });
    }
    return cells;
  }, [viewYear, viewMonth]);

  const handleTextChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    const raw = e.target.value;
    const formatted = autoFormatDigitsToSlash(raw, displayText);
    setDisplayText(formatted);

    if (!formatted.trim()) {
      setHasError(false);
      inputRef.current?.setCustomValidity(
        required ? 'Tanggal wajib diisi dengan format dd/mm/yyyy.' : ''
      );
      return;
    }

    const parsedIso = parseIndonesianDateSlashToIso(formatted);
    if (parsedIso) {
      setHasError(false);
      inputRef.current?.setCustomValidity('');
      onChange(parsedIso);
      const parts = parseIsoParts(parsedIso);
      setViewYear(parts.year);
      setViewMonth(parts.month);
    } else if (formatted.length === 10) {
      setHasError(true);
      inputRef.current?.setCustomValidity(
        'Tanggal tidak valid. Gunakan format dd/mm/yyyy (contoh: 02/12/2026).'
      );
    } else {
      setHasError(false);
      inputRef.current?.setCustomValidity(
        'Lengkapi tanggal dengan format dd/mm/yyyy (contoh: 02/12/2026).'
      );
    }
  };

  const handleBlur = () => {
    const trimmed = displayText.trim();
    if (!trimmed) {
      if (required && value) {
        setDisplayText(formatIndonesianDateSlash(value));
        setHasError(false);
        inputRef.current?.setCustomValidity('');
      }
      return;
    }

    const parsedIso = parseIndonesianDateSlashToIso(trimmed);
    if (parsedIso) {
      setHasError(false);
      inputRef.current?.setCustomValidity('');
      setDisplayText(formatIndonesianDateSlash(parsedIso));
      if (parsedIso !== value) {
        onChange(parsedIso);
      }
    } else {
      setHasError(true);
      inputRef.current?.setCustomValidity(
        'Tanggal tidak valid. Gunakan format dd/mm/yyyy (contoh: 02/12/2026).'
      );
    }
  };

  const handlePrevMonth = () => {
    if (viewMonth === 0) {
      setViewYear((y) => y - 1);
      setViewMonth(11);
    } else {
      setViewMonth((m) => m - 1);
    }
  };

  const handleNextMonth = () => {
    if (viewMonth === 11) {
      setViewYear((y) => y + 1);
      setViewMonth(0);
    } else {
      setViewMonth((m) => m + 1);
    }
  };

  const handleSelectIso = (iso: string) => {
    onChange(iso);
    setDisplayText(formatIndonesianDateSlash(iso));
    setHasError(false);
    inputRef.current?.setCustomValidity('');
    setIsOpen(false);
  };

  return (
    <div ref={containerRef} className="relative">
      <div
        className={`flex min-h-[42px] w-full items-center rounded-xl border bg-[#F0F6FA]/60 transition-colors focus-within:bg-white focus-within:ring-4 ${
          hasError
            ? 'border-rose-400 focus-within:border-rose-500 focus-within:ring-rose-500/15'
            : 'border-[#D5E3EC] focus-within:border-[#14532D] focus-within:ring-[#14532D]/10'
        }`}
      >
        <input
          ref={inputRef}
          id={id}
          type="text"
          inputMode="numeric"
          maxLength={10}
          required={required}
          value={displayText}
          onChange={handleTextChange}
          onBlur={handleBlur}
          placeholder={placeholder}
          aria-label={ariaLabel}
          className="w-full min-w-0 bg-transparent px-3.5 py-2 font-mono text-sm font-semibold text-slate-900 tabular-nums placeholder:font-sans placeholder:font-normal placeholder:text-slate-400 focus:outline-none"
        />

        <span
          aria-hidden="true"
          className="hidden sm:inline-block shrink-0 pr-1.5 font-mono text-[10px] font-medium text-slate-400 select-none"
        >
          dd/mm/yyyy
        </span>

        <button
          type="button"
          onClick={() => setIsOpen((prev) => !prev)}
          aria-label="Pilih tanggal dari kalender Indonesia"
          aria-expanded={isOpen}
          className="mr-1 inline-flex h-[34px] w-[34px] shrink-0 items-center justify-center rounded-lg text-[#14532D] hover:bg-[#DCFCE7] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#14532D] transition-colors"
        >
          <CalendarDays className="h-4 w-4" />
        </button>
      </div>

      {hasError && (
        <p className="mt-1 text-[11px] font-medium text-rose-600">
          Tanggal tidak valid. Gunakan format dd/mm/yyyy (contoh: 02/12/2026).
        </p>
      )}

      {isOpen && (
        <div
          role="dialog"
          aria-label="Pemilih tanggal Indonesia"
          className="absolute left-0 top-[calc(100%+6px)] z-50 w-[280px] rounded-xl border border-[#D5E3EC] bg-white p-3.5 shadow-lg"
        >
          <div className="flex items-center justify-between gap-2 pb-2.5 border-b border-[#E6F0F6]">
            <button
              type="button"
              onClick={handlePrevMonth}
              aria-label="Bulan sebelumnya"
              className="inline-flex h-8 w-8 items-center justify-center rounded-lg border border-[#D5E3EC] bg-[#F0F6FA] text-[#14532D] hover:bg-[#DCFCE7] transition-colors"
            >
              <ChevronLeft className="h-4 w-4" />
            </button>
            <div className="text-xs font-bold text-[#14532D]">
              {BULAN_KALENDER[viewMonth]} {viewYear}
            </div>
            <button
              type="button"
              onClick={handleNextMonth}
              aria-label="Bulan berikutnya"
              className="inline-flex h-8 w-8 items-center justify-center rounded-lg border border-[#D5E3EC] bg-[#F0F6FA] text-[#14532D] hover:bg-[#DCFCE7] transition-colors"
            >
              <ChevronRight className="h-4 w-4" />
            </button>
          </div>

          <div className="mt-2.5 grid grid-cols-7 gap-1 text-center">
            {HARI_KALENDER.map((hari) => (
              <div key={hari} className="py-1 text-[10px] font-bold text-slate-500">
                {hari}
              </div>
            ))}

            {calendarCells.map((cell, idx) => {
              if (!cell) {
                return <div key={`empty-${idx}`} className="h-8" />;
              }
              const isSelected = cell.iso === value;
              const isToday = cell.iso === todayIso;
              return (
                <button
                  key={cell.iso}
                  type="button"
                  onClick={() => handleSelectIso(cell.iso)}
                  className={`h-8 w-full rounded-lg font-mono text-xs tabular-nums transition-colors ${
                    isSelected
                      ? 'bg-[#14532D] font-bold text-white'
                      : isToday
                        ? 'border border-[#C85A32] bg-[#FDECE6]/70 font-bold text-[#9A3412] hover:bg-[#FDECE6]'
                        : 'text-slate-700 hover:bg-[#F0F6FA] hover:text-[#14532D]'
                  }`}
                >
                  {cell.day}
                </button>
              );
            })}
          </div>

          <div className="mt-3 pt-2.5 border-t border-[#E6F0F6] flex items-center justify-between gap-2">
            <button
              type="button"
              onClick={() => handleSelectIso(todayIso)}
              className="rounded-lg border border-[#BBF7D0] bg-[#DCFCE7] px-2.5 py-1 text-[11px] font-semibold text-[#14532D] hover:bg-[#BBF7D0]/60 transition-colors"
            >
              Hari Ini ({formatIndonesianDateSlash(todayIso)})
            </button>
            <button
              type="button"
              onClick={() => setIsOpen(false)}
              className="rounded-lg border border-[#D5E3EC] px-2.5 py-1 text-[11px] font-semibold text-slate-600 hover:bg-[#F0F6FA] transition-colors"
            >
              Tutup
            </button>
          </div>
        </div>
      )}
    </div>
  );
}
