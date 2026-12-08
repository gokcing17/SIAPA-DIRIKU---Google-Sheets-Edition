export const GAS_URL_STORAGE_KEY = 'siapa_diriku_gas_url';

export interface GasPingResult {
  connected: boolean;
  message: string;
  latencyMs: number;
  spreadsheetName?: string;
}

export interface GasAllDataResponse {
  config: Record<string, unknown>;
  guruWali: Record<string, unknown>[];
  siswa: Record<string, unknown>[];
  logPertemuan: Record<string, unknown>[];
  laporanSemester: Record<string, unknown>[];
  academicYears?: Record<string, unknown>[];
  konsentrasiKeahlian?: Record<string, unknown>[];
  rombels?: Record<string, unknown>[];
}

export type GasPostPayload =
  | { action: 'saveConfig'; data: Record<string, unknown> }
  | {
      action: 'upsertRecord';
      sheetName: 'GuruWali' | 'Siswa' | 'LogPertemuan' | 'LaporanSemester';
      idField: 'id';
      record: Record<string, unknown>;
    }
  | {
      action: 'batchUpsert';
      sheetName: 'GuruWali' | 'Siswa' | 'LogPertemuan' | 'LaporanSemester';
      idField: 'id';
      records: Record<string, unknown>[];
    }
  | {
      action: 'deleteRecord';
      sheetName: 'GuruWali' | 'Siswa' | 'LogPertemuan' | 'LaporanSemester';
      idField: 'id';
      idValue: string;
    };

export function normalizeGasUrl(raw: string): string {
  const trimmed = (raw || '').trim();
  if (!trimmed) return '';
  return trimmed;
}

export function isValidGasUrl(raw: string): boolean {
  const clean = normalizeGasUrl(raw);
  if (!clean) return false;
  try {
    const parsed = new URL(clean);
    return parsed.protocol === 'https:' || parsed.protocol === 'http:';
  } catch {
    return false;
  }
}

export function getSavedGasUrl(): string {
  try {
    if (typeof window === 'undefined' || !window.localStorage) return '';
    return normalizeGasUrl(window.localStorage.getItem(GAS_URL_STORAGE_KEY) || '');
  } catch {
    return '';
  }
}

export function saveGasUrlToStorage(url: string): void {
  try {
    if (typeof window === 'undefined' || !window.localStorage) return;
    const clean = normalizeGasUrl(url);
    if (clean) {
      window.localStorage.setItem(GAS_URL_STORAGE_KEY, clean);
    } else {
      window.localStorage.removeItem(GAS_URL_STORAGE_KEY);
    }
  } catch {
    // ignore storage restriction
  }
}

export function clearGasUrlFromStorage(): void {
  try {
    if (typeof window === 'undefined' || !window.localStorage) return;
    window.localStorage.removeItem(GAS_URL_STORAGE_KEY);
  } catch {
    // ignore storage restriction
  }
}

/**
 * Checks URL query `?api=...`. If valid, saves automatically to localStorage
 * and cleans `?api=` from browser address bar using history.replaceState.
 */
export function resolveGasUrlFromQueryOrStorage(): {
  gasUrl: string;
  autoConnectedFromQuery: boolean;
} {
  if (typeof window === 'undefined') {
    return { gasUrl: '', autoConnectedFromQuery: false };
  }

  try {
    const currentUrl = new URL(window.location.href);
    const apiParam = normalizeGasUrl(currentUrl.searchParams.get('api') || '');
    if (apiParam && isValidGasUrl(apiParam)) {
      saveGasUrlToStorage(apiParam);
      currentUrl.searchParams.delete('api');
      const cleanedRelative =
        currentUrl.pathname +
        (currentUrl.searchParams.toString() ? `?${currentUrl.searchParams.toString()}` : '') +
        currentUrl.hash;
      window.history.replaceState({}, document.title, cleanedRelative);
      return { gasUrl: apiParam, autoConnectedFromQuery: true };
    }
  } catch {
    // ignore URL parse error
  }

  return { gasUrl: getSavedGasUrl(), autoConnectedFromQuery: false };
}

export function buildShareableAppUrl(gasUrl: string): string {
  if (typeof window === 'undefined') return '';
  const clean = normalizeGasUrl(gasUrl);
  const base = `${window.location.origin}${window.location.pathname}`;
  if (!clean) return base;
  return `${base}?api=${encodeURIComponent(clean)}`;
}

function buildGasActionUrl(baseUrl: string, action: string): string {
  const url = new URL(baseUrl);
  url.searchParams.set('action', action);
  // Cache-buster so browser never serves stale GET responses from GAS
  url.searchParams.set('_t', String(Date.now()));
  return url.toString();
}

export function safeJsonParse<T>(value: unknown, fallback: T): T {
  if (value === undefined || value === null) return fallback;
  if (typeof value !== 'string') return value as T;
  const trimmed = value.trim();
  if (!trimmed) return fallback;
  if (
    trimmed.startsWith('{') ||
    trimmed.startsWith('[') ||
    trimmed === 'true' ||
    trimmed === 'false'
  ) {
    try {
      return JSON.parse(trimmed) as T;
    } catch {
      return fallback;
    }
  }
  return fallback;
}

function normalizeConfigPayload(rawConfig: unknown): Record<string, unknown> {
  if (!rawConfig) return {};
  if (Array.isArray(rawConfig)) {
    const acc: Record<string, unknown> = {};
    for (const row of rawConfig) {
      if (row && typeof row === 'object') {
        const rec = row as Record<string, unknown>;
        const k = String(rec.key ?? rec.Key ?? rec.name ?? '').trim();
        const v = rec.value ?? rec.Value ?? rec.data;
        if (k) {
          acc[k] = typeof v === 'string' ? safeJsonParse(v, v) : v;
        }
      }
    }
    return acc;
  }
  if (typeof rawConfig === 'object') {
    const obj = rawConfig as Record<string, unknown>;
    const normalized: Record<string, unknown> = {};
    for (const [k, v] of Object.entries(obj)) {
      normalized[k] = typeof v === 'string' ? safeJsonParse(v, v) : v;
    }
    return normalized;
  }
  return {};
}

export async function pingGasEndpoint(gasUrl: string): Promise<GasPingResult> {
  const clean = normalizeGasUrl(gasUrl);
  if (!isValidGasUrl(clean)) {
    return {
      connected: false,
      message: 'URL Web App Google Apps Script tidak valid. Pastikan diawali https://',
      latencyMs: 0,
    };
  }

  const start = performance.now();
  try {
    const res = await fetch(buildGasActionUrl(clean, 'ping'), {
      method: 'GET',
      redirect: 'follow',
    });
    const latencyMs = Math.round(performance.now() - start);
    if (!res.ok) {
      return {
        connected: false,
        message: `Server merespons status HTTP ${res.status}. Pastikan Web App di-deploy dengan akses "Anyone".`,
        latencyMs,
      };
    }
    const text = await res.text();
    let json: Record<string, unknown> = {};
    try {
      json = JSON.parse(text) as Record<string, unknown>;
    } catch {
      return {
        connected: false,
        message:
          'Respons bukan JSON yang valid. Pastikan Anda menempelkan URL Web App (/exec), bukan URL editor Google Sheet.',
        latencyMs,
      };
    }

    if (json.status === 'ok' || json.ok === true) {
      const sheetName =
        typeof json.spreadsheetName === 'string'
          ? json.spreadsheetName
          : typeof json.sheetName === 'string'
            ? json.sheetName
            : undefined;
      return {
        connected: true,
        message: sheetName
          ? `Terhubung ke Google Sheets "${sheetName}".`
          : 'Koneksi ke Google Apps Script Web App berhasil.',
        latencyMs,
        spreadsheetName: sheetName,
      };
    }

    return {
      connected: false,
      message: String(json.message || json.error || 'Web App tidak merespons status "ok".'),
      latencyMs,
    };
  } catch (err) {
    const latencyMs = Math.round(performance.now() - start);
    return {
      connected: false,
      message:
        err instanceof Error
          ? `Gagal menghubungi URL Web App: ${err.message}. Pastikan deploy Apps Script disetel "Who has access: Anyone".`
          : 'Gagal menghubungi URL Web App Google Apps Script.',
      latencyMs,
    };
  }
}

export async function fetchAllDataFromGas(gasUrl: string): Promise<GasAllDataResponse> {
  const clean = normalizeGasUrl(gasUrl);
  if (!isValidGasUrl(clean)) {
    throw new Error('URL Web App Google Apps Script belum diatur atau tidak valid.');
  }

  const res = await fetch(buildGasActionUrl(clean, 'getAllData'), {
    method: 'GET',
    redirect: 'follow',
  });
  if (!res.ok) {
    throw new Error(`Gagal memuat data dari Google Sheets (HTTP ${res.status}).`);
  }

  const text = await res.text();
  let parsed: Record<string, unknown>;
  try {
    parsed = JSON.parse(text) as Record<string, unknown>;
  } catch {
    throw new Error(
      'Format respons getAllData bukan JSON valid. Pastikan URL Web App (/exec) benar dan akses "Anyone" aktif.'
    );
  }

  if (parsed.status === 'error') {
    throw new Error(String(parsed.message || parsed.error || 'Google Apps Script mengembalikan error.'));
  }

  const root =
    parsed.data && typeof parsed.data === 'object' && !Array.isArray(parsed.data)
      ? (parsed.data as Record<string, unknown>)
      : parsed;

  return {
    config: normalizeConfigPayload(root.config),
    guruWali: Array.isArray(root.guruWali) ? (root.guruWali as Record<string, unknown>[]) : [],
    siswa: Array.isArray(root.siswa) ? (root.siswa as Record<string, unknown>[]) : [],
    logPertemuan: Array.isArray(root.logPertemuan)
      ? (root.logPertemuan as Record<string, unknown>[])
      : [],
    laporanSemester: Array.isArray(root.laporanSemester)
      ? (root.laporanSemester as Record<string, unknown>[])
      : [],
    academicYears: Array.isArray(root.academicYears)
      ? (root.academicYears as Record<string, unknown>[])
      : undefined,
    konsentrasiKeahlian: Array.isArray(root.konsentrasiKeahlian)
      ? (root.konsentrasiKeahlian as Record<string, unknown>[])
      : undefined,
    rombels: Array.isArray(root.rombels)
      ? (root.rombels as Record<string, unknown>[])
      : undefined,
  };
}

export async function postGasAction(
  gasUrl: string,
  payload: GasPostPayload
): Promise<Record<string, unknown>> {
  const clean = normalizeGasUrl(gasUrl);
  if (!isValidGasUrl(clean)) {
    throw new Error('URL Web App Google Apps Script belum terhubung.');
  }

  const res = await fetch(clean, {
    method: 'POST',
    redirect: 'follow',
    headers: {
      'Content-Type': 'text/plain;charset=utf-8',
    },
    body: JSON.stringify(payload),
  });

  if (!res.ok) {
    throw new Error(`Gagal menyimpan ke Google Sheets (HTTP ${res.status}).`);
  }

  const text = await res.text();
  if (!text) return { status: 'ok' };

  try {
    const json = JSON.parse(text) as Record<string, unknown>;
    if (json.status === 'error') {
      throw new Error(String(json.message || json.error || 'Operasi Google Sheets gagal.'));
    }
    return json;
  } catch (err) {
    if (err instanceof Error && err.message !== 'Unexpected end of JSON input') {
      throw err;
    }
    return { status: 'ok' };
  }
}

/**
 * Ensures any base64 image Data URL stays safely under Google Sheets' 50,000-character per-cell limit
 * by re-encoding on canvas if needed.
 */
export async function prepareImageForSheets(
  blob: Blob | null,
  fallbackDataUrl: string,
  maxLength = 42000
): Promise<{ url: string; storageMode: 'sheets-dataurl' | 'url' }> {
  if (!fallbackDataUrl) {
    return { url: '', storageMode: 'sheets-dataurl' };
  }
  if (!fallbackDataUrl.startsWith('data:')) {
    return { url: fallbackDataUrl, storageMode: 'url' };
  }
  if (fallbackDataUrl.length <= maxLength) {
    return { url: fallbackDataUrl, storageMode: 'sheets-dataurl' };
  }

  // Re-compress down safely to stay within Google Sheets 50k cell character limit
  try {
    const srcUrl = blob ? URL.createObjectURL(blob) : fallbackDataUrl;
    const img = await new Promise<HTMLImageElement>((resolve, reject) => {
      const el = new Image();
      el.onload = () => resolve(el);
      el.onerror = () => reject(new Error('Gagal memproses ulang gambar'));
      el.src = srcUrl;
    });
    if (blob && srcUrl.startsWith('blob:')) {
      URL.revokeObjectURL(srcUrl);
    }

    const isPng = fallbackDataUrl.startsWith('data:image/png');
    let scale = 0.8;
    let quality = 0.72;
    let best = fallbackDataUrl;

    for (let attempt = 0; attempt < 6; attempt += 1) {
      const w = Math.max(80, Math.round(img.width * scale));
      const h = Math.max(80, Math.round(img.height * scale));
      const canvas = document.createElement('canvas');
      canvas.width = w;
      canvas.height = h;
      const ctx = canvas.getContext('2d');
      if (!ctx) break;
      if (!isPng) {
        ctx.fillStyle = '#FFFFFF';
        ctx.fillRect(0, 0, w, h);
      }
      ctx.drawImage(img, 0, 0, w, h);
      const candidate = isPng
        ? canvas.toDataURL('image/png')
        : canvas.toDataURL('image/jpeg', quality);
      best = candidate;
      if (candidate.length <= maxLength) {
        return { url: candidate, storageMode: 'sheets-dataurl' };
      }
      scale *= 0.8;
      quality = Math.max(0.45, quality - 0.08);
    }

    if (best.length <= 49000) {
      return { url: best, storageMode: 'sheets-dataurl' };
    }
    return { url: best.slice(0, maxLength), storageMode: 'sheets-dataurl' };
  } catch {
    return { url: fallbackDataUrl.slice(0, maxLength), storageMode: 'sheets-dataurl' };
  }
}

export const GAS_TEMPLATE_CODE = `// ============================================================================
// KONEKTOR GOOGLE SHEETS MANDIRI (BYOD) — APLIKASI "SIAPA DIRIKU?"
// Tempelkan kode ini di Extensions -> Apps Script pada Google Spreadsheet sekolah,
// lalu Deploy -> New deployment -> Web app (Execute as: Me, Who has access: Anyone).
// ============================================================================

const SHEET_NAMES = {
  CONFIG: 'Config',
  GURU: 'GuruWali',
  SISWA: 'Siswa',
  LOG: 'LogPertemuan',
  LAPORAN: 'LaporanSemester',
};

function doGet(e) {
  const action = (e && e.parameter && e.parameter.action) || 'ping';
  if (action === 'ping') {
    const ss = SpreadsheetApp.getActiveSpreadsheet();
    return jsonResponse({
      status: 'ok',
      spreadsheetName: ss.getName(),
      timestamp: new Date().toISOString(),
    });
  }
  if (action === 'getAllData') {
    ensureAllSheets();
    return jsonResponse({
      status: 'ok',
      config: readConfigObject(),
      guruWali: readSheetObjects(SHEET_NAMES.GURU),
      siswa: readSheetObjects(SHEET_NAMES.SISWA),
      logPertemuan: readSheetObjects(SHEET_NAMES.LOG),
      laporanSemester: readSheetObjects(SHEET_NAMES.LAPORAN),
    });
  }
  return jsonResponse({ status: 'error', message: 'Action GET tidak dikenal.' });
}

function doPost(e) {
  const lock = LockService.getScriptLock();
  lock.waitLock(20000);
  try {
    ensureAllSheets();
    const body = JSON.parse((e && e.postData && e.postData.contents) || '{}');
    const action = body.action;

    if (action === 'saveConfig') {
      writeConfigObject(body.data || {});
      return jsonResponse({ status: 'ok' });
    }
    if (action === 'upsertRecord') {
      upsertRow(body.sheetName, body.idField || 'id', body.record || {});
      return jsonResponse({ status: 'ok' });
    }
    if (action === 'batchUpsert') {
      batchUpsertRows(body.sheetName, body.idField || 'id', body.records || []);
      return jsonResponse({ status: 'ok', count: (body.records || []).length });
    }
    if (action === 'deleteRecord') {
      deleteRowById(body.sheetName, body.idField || 'id', body.idValue);
      return jsonResponse({ status: 'ok' });
    }
    return jsonResponse({ status: 'error', message: 'Action POST tidak dikenal.' });
  } catch (err) {
    return jsonResponse({ status: 'error', message: String(err) });
  } finally {
    lock.releaseLock();
  }
}

function jsonResponse(obj) {
  return ContentService
    .createTextOutput(JSON.stringify(obj))
    .setMimeType(ContentService.MimeType.JSON);
}

function ensureAllSheets() {
  const ss = SpreadsheetApp.getActiveSpreadsheet();
  Object.values(SHEET_NAMES).forEach(function (name) {
    if (!ss.getSheetByName(name)) {
      const sheet = ss.insertSheet(name);
      if (name === SHEET_NAMES.CONFIG) {
        sheet.getRange(1, 1, 1, 2).setValues([['key', 'value']]);
      }
    }
  });
}

function readConfigObject() {
  const ss = SpreadsheetApp.getActiveSpreadsheet();
  const sheet = ss.getSheetByName(SHEET_NAMES.CONFIG);
  if (!sheet || sheet.getLastRow() < 2) return {};
  const values = sheet.getDataRange().getValues();
  const result = {};
  for (var i = 1; i < values.length; i++) {
    var k = String(values[i][0] || '').trim();
    var v = values[i][1];
    if (!k) continue;
    if (typeof v === 'string' && (v.startsWith('{') || v.startsWith('['))) {
      try { result[k] = JSON.parse(v); continue; } catch (err) {}
    }
    result[k] = v;
  }
  return result;
}

function writeConfigObject(data) {
  const ss = SpreadsheetApp.getActiveSpreadsheet();
  const sheet = ss.getSheetByName(SHEET_NAMES.CONFIG) || ss.insertSheet(SHEET_NAMES.CONFIG);
  const rows = [['key', 'value']];
  Object.keys(data).forEach(function (k) {
    var val = data[k];
    var serialized = (val !== null && typeof val === 'object') ? JSON.stringify(val) : (val === undefined ? '' : val);
    rows.push([k, serialized]);
  });
  sheet.clearContents();
  sheet.getRange(1, 1, rows.length, 2).setValues(rows);
}

function readSheetObjects(sheetName) {
  const ss = SpreadsheetApp.getActiveSpreadsheet();
  const sheet = ss.getSheetByName(sheetName);
  if (!sheet || sheet.getLastRow() < 2 || sheet.getLastColumn() < 1) return [];
  const data = sheet.getDataRange().getValues();
  const headers = data[0].map(function (h) { return String(h || '').trim(); });
  const list = [];
  for (var r = 1; r < data.length; r++) {
    var obj = {};
    var hasValue = false;
    for (var c = 0; c < headers.length; c++) {
      var h = headers[c];
      if (!h) continue;
      var cell = data[r][c];
      if (cell !== '' && cell !== null && cell !== undefined) hasValue = true;
      if (typeof cell === 'string' && (cell.startsWith('{') || cell.startsWith('['))) {
        try { cell = JSON.parse(cell); } catch (err) {}
      }
      obj[h] = cell;
    }
    if (hasValue) list.push(obj);
  }
  return list;
}

function upsertRow(sheetName, idField, record) {
  batchUpsertRows(sheetName, idField, [record]);
}

function batchUpsertRows(sheetName, idField, records) {
  if (!records || records.length === 0) return;
  const ss = SpreadsheetApp.getActiveSpreadsheet();
  const sheet = ss.getSheetByName(sheetName) || ss.insertSheet(sheetName);
  const lastRow = sheet.getLastRow();
  const lastCol = sheet.getLastColumn();
  var headers = lastRow >= 1 && lastCol >= 1
    ? sheet.getRange(1, 1, 1, lastCol).getValues()[0].map(function (h) { return String(h || '').trim(); })
    : [];

  records.forEach(function (rec) {
    Object.keys(rec || {}).forEach(function (k) {
      if (headers.indexOf(k) === -1) headers.push(k);
    });
  });
  if (headers.indexOf(idField) === -1) headers.unshift(idField);

  if (lastCol < headers.length) {
    sheet.getRange(1, 1, 1, headers.length).setValues([headers]);
  }

  const existingData = lastRow >= 2 ? sheet.getRange(2, 1, lastRow - 1, headers.length).getValues() : [];
  const idColIdx = headers.indexOf(idField);
  const rowIndexById = {};
  existingData.forEach(function (row, idx) {
    var idVal = String(row[idColIdx] || '').trim();
    if (idVal) rowIndexById[idVal] = idx + 2;
  });

  const rowsToAppend = [];
  records.forEach(function (rec) {
    var recId = String((rec && rec[idField]) || '').trim();
    if (!recId) return;
    var rowValues = headers.map(function (h) {
      var val = rec[h];
      if (val === undefined || val === null) return '';
      if (typeof val === 'object') return JSON.stringify(val);
      return val;
    });
    if (rowIndexById[recId]) {
      sheet.getRange(rowIndexById[recId], 1, 1, headers.length).setValues([rowValues]);
    } else {
      rowsToAppend.push(rowValues);
    }
  });

  if (rowsToAppend.length > 0) {
    sheet.getRange(sheet.getLastRow() + 1, 1, rowsToAppend.length, headers.length).setValues(rowsToAppend);
  }
}

function deleteRowById(sheetName, idField, idValue) {
  const ss = SpreadsheetApp.getActiveSpreadsheet();
  const sheet = ss.getSheetByName(sheetName);
  if (!sheet || sheet.getLastRow() < 2) return;
  const headers = sheet.getRange(1, 1, 1, sheet.getLastColumn()).getValues()[0];
  const idColIdx = headers.indexOf(idField);
  if (idColIdx === -1) return;
  const values = sheet.getDataRange().getValues();
  const target = String(idValue || '').trim();
  for (var r = values.length - 1; r >= 1; r--) {
    if (String(values[r][idColIdx] || '').trim() === target) {
      sheet.deleteRow(r + 1);
    }
  }
}
`;
