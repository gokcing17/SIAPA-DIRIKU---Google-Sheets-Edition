import { toPng } from 'html-to-image';
import { jsPDF } from 'jspdf';
import * as XLSX from 'xlsx';
import {
  formatBirthDateId,
  getActiveHambatanList,
  getShortSkalaRefleksi,
  type StudentProfile,
} from '../types';

const REPORT_FONT_CSS_URL =
  'https://fonts.googleapis.com/css2?family=Plus+Jakarta+Sans:wght@400;500;600;700;800&display=swap';

let cachedFontEmbedCssPromise: Promise<string> | null = null;

function blobToDataUrl(blob: Blob): Promise<string> {
  return new Promise((resolve, reject) => {
    const reader = new FileReader();
    reader.onloadend = () => resolve(typeof reader.result === 'string' ? reader.result : '');
    reader.onerror = () => reject(reader.error);
    reader.readAsDataURL(blob);
  });
}

/**
 * Fetches and inlines Plus Jakarta Sans font files cleanly via CORS fetch so
 * html-to-image never reads cross-origin CSSStyleSheet.cssRules (avoiding SecurityError).
 */
function getReportFontEmbedCss(): Promise<string> {
  if (cachedFontEmbedCssPromise) {
    return cachedFontEmbedCssPromise;
  }

  cachedFontEmbedCssPromise = (async () => {
    try {
      const cssRes = await fetch(REPORT_FONT_CSS_URL, { mode: 'cors' });
      if (!cssRes.ok) return '';
      let cssText = await cssRes.text();

      const matches = Array.from(cssText.matchAll(/url\((['"]?)(https?:\/\/[^'")]+)\1\)/g));
      const uniqueUrls = Array.from(new Set(matches.map((m) => m[2])));

      await Promise.all(
        uniqueUrls.map(async (fontUrl) => {
          try {
            const fontRes = await fetch(fontUrl, { mode: 'cors' });
            if (!fontRes.ok) return;
            const blob = await fontRes.blob();
            const dataUrl = await blobToDataUrl(blob);
            if (dataUrl) {
              cssText = cssText.split(fontUrl).join(dataUrl);
            }
          } catch {
            // Skip individual font subset on transient fetch error
          }
        })
      );

      return cssText;
    } catch {
      return '';
    }
  })();

  return cachedFontEmbedCssPromise;
}

async function renderReportElementToPng(element: HTMLElement): Promise<string> {
  const fontEmbedCSS = await getReportFontEmbedCss();
  return toPng(element, {
    cacheBust: true,
    pixelRatio: 2.2,
    width: 794,
    height: 1123,
    backgroundColor: '#FFFFFF',
    fontEmbedCSS,
    style: {
      transform: 'scale(1)',
      transformOrigin: 'top left',
      margin: '0',
    },
  });
}

/**
 * Exports a rendered A4 portrait DOM node (794x1123px) into a crisp single-page A4 PDF (210x297mm).
 */
export async function exportElementToA4Pdf(
  element: HTMLElement,
  fileName: string
): Promise<void> {
  const dataUrl = await renderReportElementToPng(element);

  const pdf = new jsPDF({
    orientation: 'portrait',
    unit: 'mm',
    format: 'a4',
    compress: true,
  });

  pdf.addImage(dataUrl, 'PNG', 0, 0, 210, 297, undefined, 'FAST');
  pdf.save(fileName.endsWith('.pdf') ? fileName : `${fileName}.pdf`);
}

/**
 * Exports one or more rendered A4 portrait page nodes ([data-guide-a4-page="true"], 794x1123px each)
 * inside a container into a crisp multi-page A4 PDF (210x297mm per page).
 */
export async function exportMultiPageA4Pdf(
  container: HTMLElement,
  fileName: string
): Promise<void> {
  const pageNodes = Array.from(
    container.querySelectorAll<HTMLElement>('[data-guide-a4-page="true"]')
  );
  const targets = pageNodes.length > 0 ? pageNodes : [container];

  const pdf = new jsPDF({
    orientation: 'portrait',
    unit: 'mm',
    format: 'a4',
    compress: true,
  });

  for (let i = 0; i < targets.length; i += 1) {
    const dataUrl = await renderReportElementToPng(targets[i]);
    if (i > 0) {
      pdf.addPage('a4', 'portrait');
    }
    pdf.addImage(dataUrl, 'PNG', 0, 0, 210, 297, undefined, 'FAST');
  }

  pdf.save(fileName.endsWith('.pdf') ? fileName : `${fileName}.pdf`);
}

async function toInlineImageDataUrl(src: string): Promise<string> {
  if (!src || src.startsWith('data:')) return src;
  try {
    const res = await fetch(src, { mode: 'cors' });
    if (!res.ok) return src;
    const blob = await res.blob();
    const dataUrl = await blobToDataUrl(blob);
    return dataUrl || src;
  } catch {
    return src;
  }
}

/**
 * Prints multi-page A4 Guidebook HTML content cleanly via a dedicated body-level
 * print container (#guide-print-portal) while hiding the app/modal overlay under @media print.
 */
export async function printGuideBookA4(
  container: HTMLElement,
  documentTitle: string
): Promise<void> {
  const existingPortal = document.getElementById('guide-print-portal');
  if (existingPortal && existingPortal.parentNode) {
    existingPortal.parentNode.removeChild(existingPortal);
  }
  const existingStyle = document.getElementById('guide-print-dynamic-style');
  if (existingStyle && existingStyle.parentNode) {
    existingStyle.parentNode.removeChild(existingStyle);
  }

  const pageNodes = Array.from(
    container.querySelectorAll<HTMLElement>('[data-guide-a4-page="true"]')
  );
  const targets = pageNodes.length > 0 ? pageNodes : [container];

  const portal = document.createElement('div');
  portal.id = 'guide-print-portal';
  portal.style.display = 'none';

  // Scale 794x1123px A4 pages to fit cleanly inside A4 with 15mm margin (180mm x 267mm printable area)
  const scaleFactor = 0.84;
  const scaledWidth = Math.floor(794 * scaleFactor);
  const scaledHeight = Math.floor(1123 * scaleFactor);

  for (let i = 0; i < targets.length; i += 1) {
    const sourceNode = targets[i];
    const clonedPage = sourceNode.cloneNode(true) as HTMLElement;

    // Inline <img> sources so images render instantly during print
    const imgs = Array.from(clonedPage.querySelectorAll('img'));
    await Promise.all(
      imgs.map(async (img) => {
        const src = img.getAttribute('src') || '';
        if (!src) return;
        const inlined = await toInlineImageDataUrl(src);
        img.setAttribute('src', inlined);
      })
    );

    // Copy rendered canvas elements (e.g. CanvasTransparentLogo) into crisp static <img> nodes
    const sourceCanvases = Array.from(sourceNode.querySelectorAll('canvas'));
    const clonedCanvases = Array.from(clonedPage.querySelectorAll('canvas'));
    clonedCanvases.forEach((clonedCanvas, idx) => {
      const srcCanvas = sourceCanvases[idx];
      if (!srcCanvas) return;
      try {
        const dataUrl = srcCanvas.toDataURL('image/png');
        const img = document.createElement('img');
        img.src = dataUrl;
        img.alt = srcCanvas.getAttribute('aria-label') || 'Logo SIAPA DIRIKU?';
        img.className = srcCanvas.className;
        img.setAttribute('style', srcCanvas.getAttribute('style') || '');
        clonedCanvas.replaceWith(img);
      } catch {
        // ignore tainted canvas fallback
      }
    });

    clonedPage.style.pageBreakAfter = 'auto';
    clonedPage.style.breakAfter = 'auto';
    clonedPage.style.transform = `scale(${scaleFactor})`;
    clonedPage.style.transformOrigin = 'top left';

    const sheetWrapper = document.createElement('div');
    sheetWrapper.className = 'guide-print-sheet';
    sheetWrapper.style.width = `${scaledWidth}px`;
    sheetWrapper.style.height = `${scaledHeight}px`;
    sheetWrapper.style.margin = '0 auto';
    sheetWrapper.style.overflow = 'hidden';
    sheetWrapper.style.background = '#FFFFFF';
    sheetWrapper.style.pageBreakAfter = i < targets.length - 1 ? 'always' : 'auto';
    sheetWrapper.style.breakAfter = i < targets.length - 1 ? 'page' : 'auto';
    sheetWrapper.appendChild(clonedPage);
    portal.appendChild(sheetWrapper);
  }

  const styleTag = document.createElement('style');
  styleTag.id = 'guide-print-dynamic-style';
  styleTag.textContent = `
    @media print {
      @page {
        size: A4 portrait;
        margin: 15mm;
      }
      html, body {
        background: #FFFFFF !important;
        -webkit-print-color-adjust: exact !important;
        print-color-adjust: exact !important;
      }
      body.printing-guidebook > #root {
        display: none !important;
      }
      body.printing-guidebook > #guide-print-portal {
        display: block !important;
      }
      .guide-print-sheet {
        page-break-inside: avoid !important;
        break-inside: avoid !important;
      }
    }
  `;

  document.head.appendChild(styleTag);
  document.body.appendChild(portal);

  const prevTitle = document.title;
  if (documentTitle) {
    document.title = documentTitle;
  }
  document.body.classList.add('printing-guidebook');

  const imgs = Array.from(portal.querySelectorAll('img'));
  await Promise.all(
    imgs.map(
      (img) =>
        new Promise<void>((resolve) => {
          if (img.complete) resolve();
          else {
            img.onload = () => resolve();
            img.onerror = () => resolve();
          }
        })
    )
  );

  const cleanup = () => {
    document.body.classList.remove('printing-guidebook');
    document.title = prevTitle;
    if (portal.parentNode) {
      portal.parentNode.removeChild(portal);
    }
    if (styleTag.parentNode) {
      styleTag.parentNode.removeChild(styleTag);
    }
    window.removeEventListener('afterprint', cleanup);
  };

  window.addEventListener('afterprint', cleanup);

  await new Promise<void>((resolve) => {
    window.setTimeout(() => {
      window.focus();
      window.print();
      window.setTimeout(() => {
        cleanup();
        resolve();
      }, 1500);
    }, 120);
  });
}

/**
 * Prints an A4 DOM node cleanly using a hidden, isolated iframe (no window.open).
 */
export async function printElementIsolated(
  element: HTMLElement,
  documentTitle: string
): Promise<void> {
  const dataUrl = await renderReportElementToPng(element);

  const iframe = document.createElement('iframe');
  iframe.style.position = 'fixed';
  iframe.style.right = '0';
  iframe.style.bottom = '0';
  iframe.style.width = '0';
  iframe.style.height = '0';
  iframe.style.border = '0';
  iframe.setAttribute('aria-hidden', 'true');
  document.body.appendChild(iframe);

  const iframeDoc = iframe.contentDocument || iframe.contentWindow?.document;
  if (!iframeDoc) {
    document.body.removeChild(iframe);
    throw new Error('Tidak dapat menyiapkan frame cetak.');
  }

  iframeDoc.open();
  iframeDoc.write(`<!doctype html>
<html lang="id">
  <head>
    <meta charset="utf-8" />
    <title>${documentTitle.replace(/[<>]/g, '')}</title>
    <style>
      @page { size: A4 portrait; margin: 0; }
      * {
        box-sizing: border-box;
        -webkit-print-color-adjust: exact !important;
        print-color-adjust: exact !important;
      }
      html, body {
        margin: 0;
        padding: 0;
        width: 210mm;
        height: 297mm;
        background: #ffffff;
        overflow: hidden;
        -webkit-print-color-adjust: exact !important;
        print-color-adjust: exact !important;
      }
      img {
        display: block;
        width: 210mm;
        height: 297mm;
        object-fit: contain;
      }
    </style>
  </head>
  <body>
    <img id="print-page" src="${dataUrl}" alt="Laporan Profil Siswa" />
  </body>
</html>`);
  iframeDoc.close();

  await new Promise<void>((resolve) => {
    const img = iframeDoc.getElementById('print-page') as HTMLImageElement | null;
    if (!img || img.complete) {
      resolve();
    } else {
      img.onload = () => resolve();
      img.onerror = () => resolve();
    }
  });

  setTimeout(() => {
    iframe.contentWindow?.focus();
    iframe.contentWindow?.print();
    setTimeout(() => {
      if (iframe.parentNode) {
        iframe.parentNode.removeChild(iframe);
      }
    }, 1500);
  }, 150);
}

/**
 * Exports filtered student records to a structured Excel (.xlsx) workbook.
 */
export function exportStudentsToExcel(
  students: StudentProfile[],
  schoolName: string
): void {
  const rows = students.map((s, idx) => {
    const activeHambatan = getActiveHambatanList(s.hambatanCitaCita);
    const hambatanText =
      activeHambatan.length > 0
        ? activeHambatan
            .map((h) => (h.keterangan ? `${h.shortLabel} (${h.keterangan})` : h.shortLabel))
            .join('; ')
        : 'Tidak ada hambatan';

    return {
      No: idx + 1,
      'Tahun Ajaran': s.tahunAjaranLabel || '-',
      'Nama Lengkap': s.namaLengkap,
      'NIS / NISN': s.nis,
      'Jenis Kelamin': s.jenisKelamin || '-',
      Kelas: s.kelas,
      'Konsentrasi Keahlian': s.konsentrasiKeahlian,
      'Tempat, Tgl Lahir': `${s.tempatLahir || '-'}, ${formatBirthDateId(s.tanggalLahir)}`,
      'No. HP/WA Siswa': s.noHpSiswa || '-',
      Alamat: s.alamat || '-',
      'Nama Ayah': s.namaAyah || '-',
      'Nama Ibu': s.namaIbu || '-',
      'Pekerjaan Ortu/Wali': s.pekerjaanOrtu || '-',
      'No. HP/WA Wali': s.noHpWali || '-',
      'Tinggal Bersama': s.tinggalBersama,
      Transportasi: s.transportasi,
      'Gaya Belajar': s.gayaBelajar,
      'Mapel Diminati': s.mapelDiminati || '-',
      'Alasan Minat': s.alasanMapelDiminati || '-',
      'Mapel Sulit': s.mapelSulit || '-',
      'Kendala Belajar': s.kendalaMapelSulit || '-',
      'Fasilitas Belajar': (s.fasilitasBelajar || []).join(', ') || '-',
      'Waktu Belajar Mandiri': s.waktuBelajar || '-',
      'Kondisi Kesehatan': s.kondisiKesehatan || '-',
      'Hobi & Keterampilan': s.hobiKeterampilan || '-',
      Ekstrakurikuler: s.ekstrakurikuler || '-',
      Prestasi: s.prestasi || '-',
      'Rencana Pasca-SMK (BMW)': s.rencanaBmw,
      'Hambatan Cita-Cita': hambatanText,
      'Refleksi: Disiplin & Tanggung Jawab': getShortSkalaRefleksi(
        s.karakterSosialEmosional?.disiplinTanggungJawab
      ),
      'Refleksi: Kerjasama & Empati': getShortSkalaRefleksi(
        s.karakterSosialEmosional?.kerjasamaEmpati
      ),
      'Refleksi: Pengelolaan Emosi': getShortSkalaRefleksi(
        s.karakterSosialEmosional?.pengelolaanEmosi
      ),
      'Refleksi: Refleksi Diri': s.karakterSosialEmosional?.refleksiDiri?.trim() || '-',
      'Target & Harapan': s.targetHarapan || '-',
      'Kategori Pendampingan': s.kategoriPendampingan,
      'Status Analisis': s.statusAnalisis,
      'Catatan Tindak Lanjut Guru Wali': s.catatanTindakLanjut || '-',
      'Guru Wali': s.guruWaliName || '-',
    };
  });

  const worksheet = XLSX.utils.json_to_sheet(rows);
  const workbook = XLSX.utils.book_new();
  XLSX.utils.book_append_sheet(workbook, worksheet, 'Rekap SIAPA DIRIKU');

  const safeSchool = (schoolName || 'Sekolah').replace(/[^a-zA-Z0-9]+/g, '_');
  const today = new Date().toISOString().slice(0, 10);
  XLSX.writeFile(workbook, `Rekap_SIAPA_DIRIKU_${safeSchool}_${today}.xlsx`);
}
