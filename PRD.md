Berikut adalah berkas spesifikasi teknis lengkap (**Specification as Source**) untuk proyek aplikasi konversi & manipulasi dokumen berbasis *Privacy-First* dan *Zero-Cost*.

Kamu bisa langsung menyalin (*copy-paste*) isi Markdown di bawah ini ke dalam repositori kamu sebagai file `README.md` atau `SPECIFICATION.md`.

---

# 📜 Product Specification: PrivateDocs (Working Title)

> **Client-Side & Zero-Data Retention Document Utilities**
> *A 100% open-source, privacy-first alternative to online file converters. No file uploads, no tracking, zero server costs.*

---

## 1. Project Overview & Philosophy

### 1.1 Mission

Menyediakan *tools* pengolahan dokumen dan gambar yang dapat diakses secara gratis, instan, dan **100% aman** tanpa risiko kebocoran data sensitif (KTP, ijazah, laporan keuangan, kontrak kerja).

### 1.2 Core Guiding Principles

1. **Zero-Data Retention (Client-Side First):** Seluruh pemrosesan file dilakukan langsung di dalam memori/RAM browser pengguna (*WebAssembly/JavaScript*). File **tidak pernah** dikirim ke server mana pun.
2. **Zero-Cost Infrastructure:** Dirancang khusus agar dapat berjalan di *free tier* platform serverless/CDN (Vercel) tanpa memicu beban biaya operasional.
3. **Transparency & Trust:** Berkode sumber terbuka (*Open-Source*) sehingga arsitektur *privacy-first* dapat diaudit oleh siapa saja.
4. **Community-Driven Monetization:** Menggunakan model donasi (*Buy Me a Coffee* / Saweria) untuk menutup biaya domain kustom dan keberlanjutan proyek.

---

## 2. Tech Stack Architecture

| Layer | Technology / Library | Purpose | Cost |
| --- | --- | --- | --- |
| **Framework** | **Next.js 14+ (App Router)** | Fullstack React Framework dengan optimasi statis (SSG). | $0 |
| **Language** | **TypeScript** | Memastikan *type safety* saat menangani manipulasi file (`Blob`, `File`, `ArrayBuffer`). | $0 |
| **Styling & UI** | **Tailwind CSS + shadcn/ui** | Desain UI modern, responsif, dan komprehensif. | $0 |
| **PDF Processing** | `pdf-lib` | Manipulasi PDF (Merge, Split, Watermark) secara *client-side*. | $0 |
| **Image Compression** | `browser-image-compression` | Kompresi gambar *lossy/lossless* berbasis HTML5 Canvas. | $0 |
| **Image Conversion** | Native HTML5 Canvas + `heic2any` | Konversi format gambar (`JPG`, `PNG`, `WEBP`, `HEIC`). | $0 |
| **Deployment / Hosting** | **Vercel (Hobby Tier)** | Hosting file statis via Edge CDN Global dengan dukungan *auto-deploy* Git. | $0 |
| **PWA Engine** | `@ducanh27012/next-pwa` | Mengubah web app menjadi Progressive Web App yang dapat berjalan *offline*. | $0 |

---

## 3. MVP Scope & Features (Phase 1)

### 📄 Feature 1: PDF Merger

* **User Flow:**
1. User memilih atau *drag-and-drop* beberapa file PDF.
2. User dapat mengatur urutan file menggunakan antarmuka *drag-and-drop*.
3. Klik tombol **"Merge PDF"**.
4. File diproses via `pdf-lib` di memori browser.
5. Browser memicu otomatis pengunduhan (*download*) file hasil penggabungan.


* **Constraints:** Maksimal ukuran total file disesuaikan dengan batasan RAM browser pengguna (disarankan peringatan UI jika total file > 100 MB).

### 🖼️ Feature 2: Image Format Converter

* **Supported Input Formats:** `.jpg`, `.jpeg`, `.png`, `.webp`, `.heic` (foto iPhone).
* **Supported Output Formats:** `.png`, `.jpg`, `.webp`.
* **User Flow:**
1. User mengunggah 1 atau banyak gambar (*batch processing*).
2. Pilih format target (misal: HEIC ke JPG, PNG ke WEBP).
3. Konversi diproses via Canvas / WebAssembly.
4. Unduh file individu atau sebagai satu paket `.zip` (menggunakan `jszip`).



### 🗜️ Feature 3: Image Compressor

* **User Flow:**
1. User mengunggah gambar (`JPG`/`PNG`).
2. User memilih preset kompresi (misal: *Low, Medium, High*) atau menentukan target ukuran maksimal (misal: `< 200 KB` untuk pendaftaran CPNS/kerja).
3. Sistem menampilkan estimasi reduksi ukuran secara *real-time*.
4. Unduh gambar yang telah dikompresi.



---

## 4. Security & Privacy Guarantees

1. **No External API Calls for Conversion:**
* Seluruh fungsi konversi dijalankan sebagai fungsi *pure JavaScript* di browser.
* `Network Tab` di Developer Tools browser tidak boleh mencatat adanya transmisi file keluar (`POST`/`PUT` data payload file) saat proses konversi.


2. **Offline Mode Capability (PWA):**
* Setelah halaman web dimuat pertama kali, PWA akan meng-caching aset statis (HTML/JS/CSS).
* Aplikasi **dapat digunakan penuh tanpa koneksi internet**.


3. **No Database & Analytics Tracking File Content:**
* Tidak ada integrasi database (*no database required*).
* Analitik (jika ada) hanya mencatat angka agregat non-personal (misal: *"Fitur Merge PDF digunakan 100 kali hari ini"* via Vercel Analytics anonim).



---

## 5. UI/UX Specifications

### Layout Structure

* **Header:**
* Logo & Nama App (*PrivateDocs*)
* Status Badge: `🟢 100% Offline & Private Processing`
* Link Repositori GitHub & Tombol Donasi (*Buy Me a Coffee* / Saweria)


* **Main Area:**
* Tab / Card Pemilihan Fitur (Merge PDF | Image Convert | Compress Image)
* Interactive Drag & Drop Zone
* File Queue / List Item
* Action Button (Primary CTA)


* **Footer:**
* Pernyataan Transparansi Data
* Link Lisensi Open Source (MIT License)



---

## 6. Roadmap Extensions (Phase 2 & Beyond)

* [ ] **PDF Split & Remove Pages:** Memecah halaman PDF atau menghapus halaman tertentu.
* [ ] **Metadata Cleaner:** Hapus metadata EXIF (lokasi GPS, jenis kamera/HP) dari foto sebelum dibagikan.
* [ ] **PDF Watermark:** Menambahkan teks/gambar *watermark* pada dokumen PDF secara lokal.
* [ ] **Dark Mode / Light Mode:** Dukungan tema visual adaptif.

---