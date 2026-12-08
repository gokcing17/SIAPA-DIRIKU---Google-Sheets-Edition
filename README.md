# SIAPA DIRIKU? — Pemetaan Profil & Asesmen Diagnostik Awal

Aplikasi web full-stack berbasis **React + Vite + Tailwind CSS + TypeScript + Firebase (Firestore & Storage)** untuk pemetaan profil dan asesmen diagnostik awal peserta didik bimbingan Guru Wali (mendukung implementasi Permendikdasmen No. 11 Tahun 2025).

## Fitur Utama
1. **Form Murid (4 Langkah Mobile-First)**: Identitas & latar belakang, gaya belajar & lingkungan belajar, potensi/minat/rencana BMW/hambatan cita-cita/refleksi sosial-emosional, unggah pas foto 3×4 (kompresi otomatis), kartu refleksi personal, konfirmasi WhatsApp ke Guru Wali, dan unduh bukti PDF 1 halaman A4.
2. **Mode Guru Wali**: Ringkasan KPI & grafik interaktif (Recharts), Kartu Ringkasan Profil Siswa, Manajemen Rombel Bimbingan lintas tahun ajaran, Tabel Rekapitulasi + ekspor Excel (`.xlsx`), Input Bagian D (Tindak Lanjut & Aspek Karakter), Jurnal Pertemuan & Laporan Semester (Lampiran A–D Word `.doc` / PDF A4), serta pilihan 5 tema desain laporan individu (**Formal**, **Colorful Biru**, **Jurnal Grid Krem**, **Loker Sekolah Biru**, **Kolase Terracota**).
3. **Mode Supervisi Kepala Sekolah (Read-Only + Pengesahan)**: Pemantauan progres keterisian murid, log pertemuan Guru Wali, peninjauan & pengesahan resmi laporan semester, serta cetak Rekap Supervisi Sekolah PDF A4.
4. **Mode Admin**: Pengaturan Tahun Ajaran, Konsentrasi Keahlian, Master Rombel & Plotting Guru Wali, Kop Surat & Logo Sekolah, Pilihan 5 Tema Layout Laporan, Manajemen Pengguna Multi-User (`Guru Wali` & `Admin`), Pengaturan PIN Admin/Supervisi, dan Panel Koneksi & Diagnostik Firebase.

---

## Setup Environment Variables (Lokal)
1. Salin `.env.example` menjadi `.env`:
   ```bash
   cp .env.example .env
   ```
2. Isi seluruh variabel konfigurasi proyek Firebase sekolah Anda pada `.env`:
   ```env
   VITE_FIREBASE_API_KEY="isi_api_key_firebase_anda"
   VITE_FIREBASE_AUTH_DOMAIN="isi_project_id.firebaseapp.com"
   VITE_FIREBASE_PROJECT_ID="isi_project_id_anda"
   VITE_FIREBASE_STORAGE_BUCKET="isi_project_id.firebasestorage.app"
   VITE_FIREBASE_MESSAGING_SENDER_ID="isi_sender_id_anda"
   VITE_FIREBASE_APP_ID="isi_app_id_anda"
   VITE_FIREBASE_DATABASE_ID="(default)"
   ```
3. Jalankan server pengembangan lokal:
   ```bash
   npm install
   npm run dev
   ```

> Catatan: Jangan pernah melakukan commit file `.env` ke repositori publik. Anda juga dapat menguji konfigurasi Firebase langsung dari **Mode Admin → Koneksi Firebase** tanpa rebuild.

---

## Konfigurasi Firebase (Firestore, Auth & Storage)
1. Buat proyek baru di [Firebase Console](https://console.firebase.google.com/) dan daftarkan aplikasi Web (`</>`) untuk memperoleh nilai `VITE_FIREBASE_*`.
2. Aktifkan **Cloud Firestore** (pilih lokasi region terdekat, misalnya `asia-southeast2` Jakarta), **Firebase Authentication (Provider: Google)**, dan **Firebase Storage** (opsional — jika Storage belum aktif, foto otomatis dikompresi aman ke fallback base64).
3. Terapkan file `firestore.rules` dari repositori ini ke menu **Firestore Database → Rules** di Firebase Console.
4. (Opsional) Untuk **Firebase Storage Rules**, gunakan aturan berikut agar siswa dapat mengunggah pas foto (maks 2 MB) dan staf dapat mengunggah logo:

```rules
rules_version = '2';
service firebase.storage {
  match /b/{bucket}/o {
    match /students/{fileName} {
      allow read: if true;
      allow write: if request.resource.size < 2 * 1024 * 1024
                   && request.resource.contentType.matches('image/.*');
    }
    match /school/{fileName} {
      allow read: if true;
      allow write: if request.auth != null
                   && request.resource.size < 2 * 1024 * 1024
                   && request.resource.contentType.matches('image/.*');
    }
  }
}
```

---

## Konektor Google Sheets (Sinkronisasi & Rekap Spreadsheet)
Untuk kebutuhan pelaporan sekolah atau cadangan data ke **Google Sheets**, tersedia dua cara integrasi:

### Opsi A — Ekspor Langsung ke Excel (`.xlsx`) & Buka di Google Sheets
1. Masuk ke **Mode Guru Wali** atau **Mode Admin → Data Siswa**.
2. Gunakan filter Tahun Ajaran / Kelas sesuai kebutuhan, lalu klik tombol **Ekspor Excel (`.xlsx`)**.
3. Buka [Google Drive](https://drive.google.com) / [Google Sheets](https://sheets.google.com) → **File → Import → Upload**, lalu pilih file `.xlsx` hasil unduhan untuk langsung diolah sebagai Google Spreadsheet.

### Opsi B — Konektor Otomatis Google Apps Script (Firestore → Google Sheets)
Jika sekolah ingin menarik rekap data siswa dari Firestore langsung ke Google Sheets secara terjadwal:
1. Buka Google Sheets baru → pilih menu **Extensions → Apps Script**.
2. Buat skrip konektor menggunakan Firestore REST API (`https://firestore.googleapis.com/v1/projects/PROJECT_ID/databases/(default)/documents/students`):
   ```javascript
   function syncSiapaDirikuToSheet() {
     var projectId = 'ISI_VITE_FIREBASE_PROJECT_ID_ANDA';
     var url =
       'https://firestore.googleapis.com/v1/projects/' +
       projectId +
       '/databases/(default)/documents/students?pageSize=500';
     var response = UrlFetchApp.fetch(url, { muteHttpExceptions: true });
     var json = JSON.parse(response.getContentText());
     var docs = json.documents || [];

     var sheet = SpreadsheetApp.getActiveSpreadsheet().getActiveSheet();
     sheet.clear();
     sheet.appendRow([
       'Tahun Ajaran',
       'NIS',
       'Nama Lengkap',
       'Kelas',
       'Konsentrasi Keahlian',
       'Gaya Belajar',
       'Rencana BMW',
       'Kategori Pendampingan',
       'Status Analisis',
       'Guru Wali'
     ]);

     docs.forEach(function (doc) {
       var f = doc.fields || {};
       var val = function (key) {
         return f[key] && f[key].stringValue ? f[key].stringValue : '';
       };
       sheet.appendRow([
         val('tahunAjaranLabel'),
         val('nis'),
         val('namaLengkap'),
         val('kelas'),
         val('konsentrasiKeahlian'),
         val('gayaBelajar'),
         val('rencanaBmw'),
         val('kategoriPendampingan'),
         val('statusAnalisis'),
         val('guruWaliName')
       ]);
     });
   }
   ```
3. Simpan proyek Apps Script, klik **Run → `syncSiapaDirikuToSheet`** (izinkan akses saat pertama kali dijalankan), dan atur **Triggers** (ikon jam) bila ingin sinkronisasi otomatis harian/mingguan.

---

## Otorisasi Mode Admin, Supervisi & Manajemen Pengguna Guru Wali
1. **PIN Bawaan (Default Awal)**: Sebelum diubah dan disimpan ke Firestore, PIN bawaan untuk **Mode Admin** dan **Mode Supervisi Kepala Sekolah** adalah **`123456`**.
2. Segera ubah **PIN Admin**, **PIN Supervisi**, **Identitas Kop Surat Sekolah**, serta **Nomor WhatsApp Pemulihan Admin** melalui **Mode Admin → Identitas & Kop Surat / Pengaturan Keamanan** setelah aplikasi pertama kali dijalankan.
3. Tambahkan akun **Guru Wali** (beserta PIN unik, email Google opsional, nomor WhatsApp, dan rombel binaan) melalui **Mode Admin → Pengguna**.
4. Jika menggunakan otorisasi email Admin utama pada `firestore.rules`, sesuaikan `ADMIN_EMAIL` di `src/services/firestoreService.ts` dan `firestore.rules` dengan email administrator sekolah Anda.

---

## Deploy ke GitHub & Vercel (Panduan Lengkap)
1. **Push repositori ke GitHub**:
   ```bash
   git init
   git add .
   git commit -m "Initial commit: SIAPA DIRIKU Starter Template"
   git branch -M main
   git remote add origin https://github.com/username/siapa-diriku.git
   git push -u origin main
   ```
2. **Impor Proyek di Vercel**:
   - Buka [Vercel Dashboard](https://vercel.com/new) → klik **Add New… → Project**.
   - Pilih repositori GitHub Anda dan klik **Import**.
   - Pastikan pengaturan build terdeteksi sebagai:
     - **Framework Preset**: `Vite`
     - **Build Command**: `npm run build`
     - **Output Directory**: `dist`
3. **Atur Environment Variables di Vercel**:
   - Sebelum klik Deploy, buka bagian **Environment Variables** pada halaman konfigurasi proyek Vercel (atau melalui **Project Settings → Environment Variables**).
   - Tambahkan variabel berikut satu per satu sesuai kredensial proyek Firebase sekolah Anda:
     - `VITE_FIREBASE_API_KEY`
     - `VITE_FIREBASE_AUTH_DOMAIN`
     - `VITE_FIREBASE_PROJECT_ID`
     - `VITE_FIREBASE_STORAGE_BUCKET`
     - `VITE_FIREBASE_MESSAGING_SENDER_ID`
     - `VITE_FIREBASE_APP_ID`
     - `VITE_FIREBASE_DATABASE_ID` (isi `(default)`)
   - Pastikan centang **Production**, **Preview**, dan **Development** aktif.
4. **Deploy**:
   - Klik tombol **Deploy** dan tunggu proses build hingga selesai.
   - Setelah URL Vercel aktif (misalnya `https://nama-sekolah-siapadiriku.vercel.app`), buka **Firebase Console → Authentication → Settings → Authorized domains**, klik **Add domain**, lalu tambahkan domain Vercel Anda agar fitur Login Google berjalan lancar.

### Alternatif: Deploy ke Netlify
Repositori ini juga menyediakan `netlify.toml` (`npm run build`, direktori `dist`) dan `public/_redirects` (`/* /index.html 200`). Jika memilih Netlify, impor repositori di [Netlify](https://app.netlify.com), masukkan seluruh variabel `VITE_FIREBASE_*` pada **Site Configuration → Environment Variables**, lalu klik **Deploy site** dan daftarkan domain Netlify ke **Authorized domains** di Firebase Console.
