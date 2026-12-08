# Security Specification — SIAPA DIRIKU?

## 1. Data Invariants
1. **Default-Deny Catch-All**: All unmatched paths are denied for read and write.
2. **Public Student Intake vs. PII Protection**:
   - `settings/school` (public school branding & dynamic class list) is readable via `get` so students can fill the diagnostic form without signing in.
   - `students/{studentId}` allows validated `create` for student submission with strict schema, enum, size limits, server timestamp (`request.time`), and forced initial status (`statusAnalisis == 'Belum Dianalisis'`).
   - `students` `get`, `list`, `update`, and `delete` are strictly restricted to authenticated verified staff (`isAdmin()` or `isStaff()`). Student PII is never publicly readable.
3. **Tiered Identity Logic**:
   - **Admin** (`isAdmin()`): Full management of `settings`, `users`, `staff_access`, and `students`. Bootstrapped admin is verified email `admin@sekolah.sch.id` or verified email listed with `role == 'admin'` in `staff_access`.
   - **Guru Wali** (`isGuru()`): Can read/update follow-up analysis (`Bagian D`) on `students`, delete duplicate entries, and update only `['classes', 'updatedAt']` on `settings/school`. Cannot modify Kop Surat, report layout defaults, or `users`.
4. **Temporal & Immutability Integrity**:
   - `createdAt` must equal `request.time` on create and remain unchanged on update.
   - `updatedAt` must equal `request.time` on create and update.

## 2. The "Dirty Dozen" Attack Payloads (Expected: PERMISSION_DENIED)
1. Unauthenticated `get` or `list` on `/students` (PII scraping attempt).
2. Unauthenticated `get` or `list` on `/users` (PIN & NIP credential theft).
3. Unauthenticated `create` on `/students` with ghost field `isAdmin: true` (shadow field injection).
4. Unauthenticated `create` on `/students` with `statusAnalisis: 'Sudah Dianalisis'` (state shortcutting).
5. Unauthenticated `create` on `/students` with forged past `createdAt` timestamp.
6. Unauthenticated `create` on `/students` with 500KB oversized `namaLengkap` string (resource poisoning).
7. Unauthenticated `create` on `/students/../../../evil` invalid document ID (ID poisoning).
8. Unverified email spoofing `admin@sekolah.sch.id` with `email_verified: false`.
9. Guru Wali attempting to modify `kopBorderStyle` or `schoolName` in `/settings/school`.
10. Guru Wali attempting to create or escalate own role in `/users`.
11. Guru Wali attempting to mutate immutable `createdAt` on `/students/{id}`.
12. Student or Guru attempting to write arbitrary unvalidated fields to `/students/{id}` on update.
