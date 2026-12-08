function blobToDataUrl(blob: Blob): Promise<string> {
  return new Promise((resolve, reject) => {
    const reader = new FileReader();
    reader.onloadend = () => resolve(typeof reader.result === 'string' ? reader.result : '');
    reader.onerror = () => reject(reader.error);
    reader.readAsDataURL(blob);
  });
}

async function toInlineDataUrl(src: string): Promise<string> {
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

async function cloneWithInlinedImages(source: HTMLElement): Promise<HTMLElement> {
  const clone = source.cloneNode(true) as HTMLElement;
  const imgs = Array.from(clone.querySelectorAll('img'));
  await Promise.all(
    imgs.map(async (img) => {
      const originalSrc = img.getAttribute('src') || '';
      if (!originalSrc) return;
      const inlined = await toInlineDataUrl(originalSrc);
      img.setAttribute('src', inlined);
    })
  );
  return clone;
}

/**
 * Mencetak atau menyimpan bundel lengkap Laporan Guru Wali (Cover, SOP, Lampiran A-D)
 * dalam format multi-halaman A4 portrait melalui iframe terisolasi (tanpa window.open).
 */
export async function printGuruWaliBundleA4(
  element: HTMLElement,
  documentTitle: string
): Promise<void> {
  const clone = await cloneWithInlinedImages(element);
  const safeTitle = (documentTitle || 'Laporan_Guru_Wali').replace(/[<>]/g, '');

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
    throw new Error('Tidak dapat menyiapkan frame cetak PDF.');
  }

  iframeDoc.open();
  iframeDoc.write(`<!doctype html>
<html lang="id">
  <head>
    <meta charset="utf-8" />
    <title>${safeTitle}</title>
    <style>
      @page {
        size: A4 portrait;
        margin: 14mm 14mm 15mm 14mm;
      }
      @page :first {
        margin: 12mm 14mm 12mm 14mm;
      }
      * {
        box-sizing: border-box;
        -webkit-print-color-adjust: exact !important;
        print-color-adjust: exact !important;
      }
      html, body {
        margin: 0;
        padding: 0;
        background: #ffffff;
        color: #1e293b;
        font-family: 'Plus Jakarta Sans', 'Segoe UI', Arial, sans-serif;
        font-size: 10.5pt;
        line-height: 1.45;
      }
      .bundle-doc-root {
        width: 100% !important;
        max-width: none !important;
        padding: 0 !important;
        margin: 0 !important;
        box-shadow: none !important;
        border: none !important;
      }
      .bundle-page-break {
        break-before: page !important;
        page-break-before: always !important;
        margin-top: 0 !important;
        padding-top: 0 !important;
        border-top: none !important;
      }
      .bundle-avoid-break {
        break-inside: avoid !important;
        page-break-inside: avoid !important;
      }
      table {
        width: 100%;
        border-collapse: collapse;
        page-break-inside: auto;
      }
      thead {
        display: table-header-group;
      }
      tr {
        break-inside: avoid;
        page-break-inside: avoid;
      }
      img {
        max-width: 100%;
      }
    </style>
  </head>
  <body>
    ${clone.outerHTML}
  </body>
</html>`);
  iframeDoc.close();

  const imgs = Array.from(iframeDoc.querySelectorAll('img'));
  await Promise.all(
    imgs.map(
      (img) =>
        new Promise<void>((resolve) => {
          if (img.complete) {
            resolve();
          } else {
            img.onload = () => resolve();
            img.onerror = () => resolve();
          }
        })
    )
  );

  setTimeout(() => {
    iframe.contentWindow?.focus();
    iframe.contentWindow?.print();
    setTimeout(() => {
      if (iframe.parentNode) {
        iframe.parentNode.removeChild(iframe);
      }
    }, 1800);
  }, 180);
}

/**
 * Mengekspor bundel lengkap Laporan Guru Wali (Cover, SOP, Lampiran A-D)
 * menjadi file Microsoft Word (.doc) agar mudah diarsipkan atau diserahkan ke Waka Kesiswaan/Kurikulum.
 */
export async function exportGuruWaliBundleToWord(
  element: HTMLElement,
  fileName: string
): Promise<void> {
  const clone = await cloneWithInlinedImages(element);

  // Set explicit image dimensions on cover/logo images so Word renders cleanly
  const imgs = Array.from(clone.querySelectorAll('img'));
  imgs.forEach((img) => {
    const role = img.getAttribute('data-word-role');
    if (role === 'cover') {
      img.setAttribute('width', '460');
      img.setAttribute('height', '345');
    } else if (role === 'logo') {
      img.setAttribute('width', '58');
      img.setAttribute('height', '58');
    }
  });

  // Insert explicit Word section/page breaks before every .bundle-page-break section
  const breakNodes = Array.from(clone.querySelectorAll('.bundle-page-break'));
  breakNodes.forEach((node) => {
    const wordBreak = document.createElement('br');
    wordBreak.setAttribute('clear', 'all');
    wordBreak.setAttribute(
      'style',
      'page-break-before:always;mso-break-type:section-break;'
    );
    node.parentNode?.insertBefore(wordBreak, node);
  });

  const cleanFileName = (fileName || 'Laporan_Lengkap_Guru_Wali')
    .replace(/[^a-zA-Z0-9_.-]+/g, '_')
    .replace(/\.docx?$/i, '');

  const htmlDocument = `<html xmlns:o="urn:schemas-microsoft-com:office:office"
xmlns:w="urn:schemas-microsoft-com:office:word"
xmlns="http://www.w3.org/TR/REC-html40">
<head>
<meta charset="utf-8" />
<title>${cleanFileName}</title>
<!--[if gte mso 9]>
<xml>
  <w:WordDocument>
    <w:View>Print</w:View>
    <w:Zoom>100</w:Zoom>
    <w:DoNotOptimizeForBrowser/>
  </w:WordDocument>
</xml>
<![endif]-->
<style>
  @page Section1 {
    size: 21.0cm 29.7cm;
    margin: 1.5cm 1.5cm 1.5cm 1.5cm;
    mso-header-margin: 1.0cm;
    mso-footer-margin: 1.0cm;
    mso-paper-source: 0;
  }
  div.Section1 {
    page: Section1;
  }
  body {
    font-family: 'Calibri', 'Arial', sans-serif;
    font-size: 10.5pt;
    color: #1e293b;
    line-height: 1.4;
  }
  table {
    border-collapse: collapse;
    width: 100%;
  }
  th, td {
    vertical-align: top;
  }
</style>
</head>
<body>
  <div class="Section1">
    ${clone.innerHTML}
  </div>
</body>
</html>`;

  const blob = new Blob(['\ufeff', htmlDocument], {
    type: 'application/msword;charset=utf-8',
  });
  const url = URL.createObjectURL(blob);
  const anchor = document.createElement('a');
  anchor.href = url;
  anchor.download = `${cleanFileName}.doc`;
  document.body.appendChild(anchor);
  anchor.click();
  document.body.removeChild(anchor);
  setTimeout(() => URL.revokeObjectURL(url), 1000);
}
