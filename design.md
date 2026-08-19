Sip, penyesuaian yang sangat masuk akal! Navbar yang bersih tanpa *clutter* bikin fokus pengguna langsung tertuju ke *workspace* aplikasi. Sementara footer bergaya multi-kolom ala SaaS modern (seperti pada gambar) bikin impresi web-nya jadi kelihatan makin profesional, mapan, dan *aesthetic*.

Berikut revisi berkas **`DESIGN.md`** yang sudah disesuaikan:

---

```markdown
# 🎨 Design System & Style Guide: PrivateDocs

Dokumen ini berisi panduan UI/UX, token desain, komponen, dan tata letak (*layout*) untuk membangun antarmuka **PrivateDocs** yang estetis, rapi, modern, dan minimalis.

---

## 1. Design Vision & Core Philosophy

- **Dark Tech Minimalist:** Menggunakan skema warna gelap (*Dark Mode First*) untuk memberikan kesan canggih, fokus, dan nyaman di mata.
- **Ultra-Clean Header:** Navbar yang ringkas dan minimalis (hanya Logo & Navigasi Utama) tanpa *badge* atau tombol donasi berlebihan.
- **Structured Multi-Column Footer:** Footer gaya SaaS modern (seperti pada acuan desain) dengan struktur kolom tautan yang rapi, *branding*, dan hak cipta.
- **Sleek & Tactical:** Mengambil inspirasi dari antarmuka modern (Linear/Vercel) dengan sudut kartu membulat halus (*rounded-xl*), batas transparan (*border-white/10*), dan efek *subtle glow*.

---

## 2. Visual Tokens & Color Palette

### 2.1 Color Palette

| Usage | Color Name | Hex Code | Tailwind Class |
| :--- | :--- | :--- | :--- |
| **Background Main** | Deep Charcoal / Pitch Black | `#090D16` / `#09090B` | `bg-[#090d16]` |
| **Card Surface** | Dark Slate (Semi-transparent) | `rgba(15, 23, 42, 0.6)` | `bg-slate-900/60 backdrop-blur-md` |
| **Border / Divider** | Subtle Ghost White | `rgba(255, 255, 255, 0.08)` | `border-white/10` |
| **Text Primary** | Pure / Off White | `#FAFAFA` | `text-neutral-50` |
| **Text Secondary / Muted** | Muted Slate Gray | `#94A3B8` / `#64748B` | `text-slate-400` / `text-slate-500` |
| **Accent Primary** | Electric Indigo / Violet | `#6366F1` / `#8B5CF6` | `bg-indigo-600 hover:bg-indigo-500` |
| **Glow / Highlight** | Neon Blue / Cyan Glow | `rgba(56, 189, 248, 0.15)` | `shadow-[0_0_25px_rgba(99,102,241,0.2)]` |

### 2.2 Background Pattern (Inspired by Image)
Gunakan efek *grid line pattern* tipis di latar belakang aplikasi untuk memberikan nuansa *high-tech workspace*.

```css
/* CSS Grid Pattern Effect */
.bg-grid-pattern {
  background-size: 32px 32px;
  background-image: 
    linear-gradient(to right, rgba(255, 255, 255, 0.03) 1px, transparent 1px),
    linear-gradient(to bottom, rgba(255, 255, 255, 0.03) 1px, transparent 1px);
  mask-image: radial-gradient(ellipse 60% 50% at 50% 0%, #000 70%, transparent 100%);
}

```

---

## 3. Component Design Specifications

### 3.1 Header (Navbar) — Minimalist & Clean

Header berada di posisi *sticky/fixed* bagian atas dengan gaya *glassmorphism*.

* **Left:** Brand Logo (Icon Minimalis + Teks `PrivateDocs`).
* **Right (Opsional):** Tautan cepat navigasi internal (misal: *Tools*, *Security*, *GitHub*) atau dibiarkan hanya logo saja untuk gaya *ultra-minimalist*.

### 3.2 Tab Navigator (Selection Feature)

Menggunakan navigasi pill segmented terintegrasi di bagian atas *Hero/Workspace*.

* **Active Tab:** `bg-white/10 text-white shadow-inner border border-white/20 rounded-lg`
* **Inactive Tab:** `text-slate-400 hover:text-white transition-colors`

### 3.3 Drag-and-Drop Area (Upload Zone)

* **Idle State:** `bg-slate-900/40 border-2 border-dashed border-white/15 rounded-2xl`
* **Hover State:** `border-indigo-500/50 bg-indigo-500/5 shadow-[0_0_30px_rgba(99,102,241,0.1)]`
* **Inner Content:** Icon upload bercahaya + teks petunjuk (*"Drag & drop file di sini atau Klik untuk memilih"*).

---

## 4. App Layout Architecture & Multi-Column Footer

```
┌─────────────────────────────────────────────────────────────────────────┐
│ [ Logo ] PrivateDocs                                                    │ (Simple Navbar)
├─────────────────────────────────────────────────────────────────────────┤
│                                                                         │
│                 PRIVACY-FIRST DOCUMENT UTILITIES                        │ (Hero Title)
│        Process your files locally. Zero uploads, zero tracking.        │
│                                                                         │
│       ┌─────────────────────────────────────────────────────────┐       │
│       │   [ 📄 Merge PDF ]   [ 🖼️ Convert ]   [ 🗜️ Compress ]   │       │ (Tab Switcher)
│       └─────────────────────────────────────────────────────────┘       │
│                                                                         │
│    ┌───────────────────────────────────────────────────────────────┐    │
│    │                                                               │    │
│    │               📥 Drag & Drop Files Here                       │    │ (Main Workspace Card)
│    │                 or click to browse from device                │    │
│    │                                                               │    │
│    └───────────────────────────────────────────────────────────────┘    │
│                                                                         │
│    ┌───────────────────────────────────────────────────────────────┐    │
│    │ ☰ File1.pdf (2.4 MB)                           [Preview] [❌] │    │ (File Queue List)
│    │ ☰ File2.pdf (1.1 MB)                           [Preview] [❌] │    │
│    └───────────────────────────────────────────────────────────────┘    │
│                                                                         │
│                      [ ⚡ Process & Download ]                           │ (Primary CTA)
│                                                                         │
├─────────────────────────────────────────────────────────────────────────┤
│                                                                         │
│  [Logo] PrivateDocs        Product        Resources      Community      │
│  Fast, secure, and         • Merge PDF    • Security     • GitHub       │
│  100% private file         • Convert      • Open Source  • Contribute   │ (Multi-Column
│  conversion.               • Compress     • Privacy      • Donate       │  Footer)
│                                                                         │
│  ─────────────────────────────────────────────────────────────────────  │
│  © 2026 PrivateDocs. All rights reserved. Built with Next.js & WebAssembly │
└─────────────────────────────────────────────────────────────────────────┘

```

---

## 5. Multi-Column Footer Specification (Inspired by Reference)

Footer disusun dalam kisi (*grid layout*) 4-5 kolom dengan latar belakang gelap pekat dan pembatas garis tipis (`border-t border-white/10`).

```tsx
// Contoh Struktur Komponen Footer (React / Next.js)
export function Footer() {
  return (
    <footer className="w-full border-t border-white/10 bg-[#06080F] text-slate-400 py-12 px-6">
      <div className="max-w-6xl mx-auto grid grid-cols-1 md:grid-cols-5 gap-8 mb-12">
        {/* Column 1: Brand Info */}
        <div className="md:col-span-2 space-y-3">
          <div className="flex items-center space-x-2 text-white font-bold text-lg">
            <span>🛡️ PrivateDocs</span>
          </div>
          <p className="text-sm text-slate-500 max-w-sm">
            Utilitas dokumen lokal tanpa server. Mengolah file pribadi Anda secara instan, aman, dan 100% privat.
          </p>
        </div>

        {/* Column 2: Tools */}
        <div className="space-y-3 text-sm">
          <h4 className="text-white font-medium">Tools</h4>
          <ul className="space-y-2 text-slate-500">
            <li><a href="#" className="hover:text-white transition">Merge PDF</a></li>
            <li><a href="#" className="hover:text-white transition">Image Converter</a></li>
            <li><a href="#" className="hover:text-white transition">Image Compressor</a></li>
          </ul>
        </div>

        {/* Column 3: Trust & Security */}
        <div className="space-y-3 text-sm">
          <h4 className="text-white font-medium">Security</h4>
          <ul className="space-y-2 text-slate-500">
            <li><a href="#" className="hover:text-white transition">How it works</a></li>
            <li><a href="#" className="hover:text-white transition">Zero Data Policy</a></li>
            <li><a href="#" className="hover:text-white transition">Source Code</a></li>
          </ul>
        </div>

        {/* Column 4: Project / Legal */}
        <div className="space-y-3 text-sm">
          <h4 className="text-white font-medium">Project</h4>
          <ul className="space-y-2 text-slate-500">
            <li><a href="#" className="hover:text-white transition">GitHub</a></li>
            <li><a href="#" className="hover:text-white transition">Donate / Sponsor</a></li>
            <li><a href="#" className="hover:text-white transition">MIT License</a></li>
          </ul>
        </div>
      </div>

      {/* Bottom Bar / Copyright */}
      <div className="max-w-6xl mx-auto border-t border-white/5 pt-6 flex flex-col md:flex-row justify-between items-center text-xs text-slate-600">
        <p>© 2026 PrivateDocs. Free & Open Source.</p>
        <p className="mt-2 md:mt-0">Built for privacy-first web.</p>
      </div>
    </footer>
  );
}

```

```

```