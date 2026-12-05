# PrivateDocs

> **A self-hosted, privacy-first alternative to ilovepdf.com** — 18 PDF, document, and image tools that run 100% inside the browser. Files never leave your device.

[![Deploy with Vercel](https://vercel.com/button)](https://vercel.com/new/clone?repository-url=https://github.com/your-username/privatedocs)
[![License: MIT](https://img.shields.io/badge/License-MIT-emerald.svg)](https://opensource.org/licenses/MIT)
[![Next.js](https://img.shields.io/badge/Next.js-16-black)](https://nextjs.org)

---

## 🛠 Tools (18 Total)

### Organize & Convert PDF (6)

| Tool | Description | Library |
|------|-------------|---------|
| **Merge PDF** | Combine multiple PDFs with drag-to-reorder | `pdf-lib` |
| **Split PDF** | Extract pages, ranges, or split every N pages → ZIP | `pdf-lib` + `jszip` |
| **Organize & Extract Pages** | Reorder, delete, duplicate, rotate individual pages, or extract selected pages | `pdf-lib` |
| **Compress PDF** | Reduce file size via object stream packing | `pdf-lib` |
| **Images to PDF** | Convert JPG, PNG, WEBP, GIF, BMP, SVG into a multi-page PDF | `pdf-lib` + Canvas |
| **Text / Markdown to PDF** | Turn plain text, notes, logs, or Markdown into a paginated PDF | `pdf-lib` |

### Edit, Sign & Secure PDF (9)

| Tool | Description | Library |
|------|-------------|---------|
| **Edit & Annotate PDF** | Add custom text notes, highlight boxes, and stamps onto any page | `pdf-lib` |
| **Sign PDF** | Draw, type, or upload an electronic signature with optional date stamp | Canvas + `pdf-lib` |
| **Rotate PDF** | Rotate all / odd / even / custom pages (90°, 180°, 270°) | `pdf-lib` |
| **Crop PDF** | Trim margins uniformly or per-side (pt or %) | `pdf-lib` |
| **Watermark PDF** | Stamp custom text — position, color, opacity, font size | `pdf-lib` |
| **Page Numbers** | Add page numbers in multiple formats and positions | `pdf-lib` |
| **Protect PDF** | Add RC4-128 user + owner passwords | RC4-128 + `pdf-lib` |
| **Unlock PDF** | Strip owner/permission restrictions by rebuilding a clean PDF container | `pdf-lib` |
| **PDF Metadata & Inspector** | View, edit, or wipe hidden Title, Author, Subject, Keywords, Creator | `pdf-lib` |

### Image Tools (3)

| Tool | Description | Library |
|------|-------------|---------|
| **Image Editor** | Crop, resize, rotate, flip; brightness/contrast/saturation/blur; 7 filter presets | Canvas API |
| **Image Compressor** | Compress JPG/PNG with quality presets or exact KB target | `browser-image-compression` |
| **Image Converter** | Batch convert JPG ↔ PNG ↔ WEBP ↔ SVG (HEIC supported) → ZIP | Canvas + `jszip` |

---

## 🔒 Privacy Model

```
┌─────────────────────────────────────────────────────────────────┐
│  User's Device (Browser RAM)                                    │
│                                                                 │
│  File Input  →  pdf-lib / Canvas API  →  Blob URL  →  Download │
│                                                                 │
│  ✗ No fetch()   ✗ No FormData upload   ✗ No IndexedDB writes   │
└─────────────────────────────────────────────────────────────────┘
```

Every transformation runs in the browser's JavaScript runtime. No WebSocket, no REST endpoint, no cloud function is invoked. The Vercel deployment only serves static HTML, CSS, and JS — it never receives or processes your files.

---

## 🚀 Self-Host on Vercel (Free)

This project is designed to be deployed on Vercel's **Hobby (free) tier** in under two minutes. Because all processing is client-side, there are no serverless functions, no databases, and no cold-start costs.

### Option A — One-Click Deploy

Click the button at the top of this README, or visit:

```
https://vercel.com/new/clone?repository-url=https://github.com/your-username/privatedocs
```

Vercel will:
1. Fork the repository to your GitHub account
2. Auto-detect the Next.js framework
3. Build and deploy to a `*.vercel.app` domain

No environment variables are required.

### Option B — CLI Deploy

```bash
# 1. Clone the repository
git clone https://github.com/your-username/privatedocs
cd privatedocs

# 2. Install dependencies
npm install

# 3. Install the Vercel CLI (if not already installed)
npm install -g vercel

# 4. Deploy (follow the prompts)
vercel

# 5. For subsequent deployments
vercel --prod
```

### Option C — GitHub + Vercel Integration (Recommended for teams)

1. Push this repository to GitHub (or fork it)
2. Go to [vercel.com/new](https://vercel.com/new)
3. Import the repository
4. Click **Deploy** — no configuration needed
5. Every `git push` to `main` will trigger an automatic deployment

---

## 🖥 Run Locally

```bash
git clone https://github.com/your-username/privatedocs
cd privatedocs
npm install
npm run dev      # http://localhost:3000
npm run build    # Production build
npm start
```

**Requirements:** Node.js ≥ 18, npm ≥ 9

---

## 🏗 Architecture

```
src/
├── app/
│   ├── _components/tool-ui.tsx    # Shared UI primitives
│   ├── pdf-merger/page.tsx        # Merge PDF
│   ├── pdf-splitter/page.tsx      # Split PDF
│   ├── pdf-organizer/page.tsx     # Organize, Remove & Extract Pages
│   ├── pdf-compressor/page.tsx    # Compress PDF
│   ├── images-to-pdf/page.tsx     # Images to PDF
│   ├── text-to-pdf/page.tsx       # Text / Markdown to PDF
│   ├── pdf-editor/page.tsx        # Edit & Annotate PDF
│   ├── pdf-sign/page.tsx          # Sign PDF (Draw / Type / Upload)
│   ├── pdf-rotate/page.tsx        # Rotate PDF
│   ├── pdf-crop/page.tsx          # Crop PDF
│   ├── pdf-watermark/page.tsx     # Watermark PDF
│   ├── pdf-page-numbers/page.tsx  # Page Numbers
│   ├── pdf-protect/page.tsx       # Protect PDF
│   ├── pdf-unlock/page.tsx        # Unlock PDF
│   ├── pdf-metadata/page.tsx      # PDF Metadata & Inspector
│   ├── image-editor/page.tsx      # Image Editor
│   ├── image-compressor/page.tsx  # Image Compressor
│   ├── image-converter/page.tsx   # Image Converter
│   ├── layout.tsx                 # Root layout (header + footer)
│   ├── page.tsx                   # Homepage (18-tool grid)
│   └── globals.css                # Tailwind base
└── lib/
    └── utils.ts                   # Shared helpers
```

---

## 🆚 Comparison with ilovepdf.com

| Feature | ilovepdf.com | PrivateDocs |
|---------|-------------|-------------|
| Merge PDF | ✅ | ✅ |
| Split PDF | ✅ | ✅ |
| Organize / Remove / Extract Pages | ✅ | ✅ |
| Compress PDF | ✅ | ✅ |
| Images to PDF | ✅ | ✅ |
| Text / Markdown to PDF | ❌ | ✅ |
| Edit & Annotate PDF | ✅ | ✅ |
| Sign PDF | ✅ | ✅ |
| Rotate PDF | ✅ | ✅ |
| Crop PDF | ✅ | ✅ |
| Watermark PDF | ✅ | ✅ |
| Page Numbers | ✅ | ✅ |
| Protect PDF | ✅ | ✅ |
| Unlock PDF | ✅ | ✅ |
| PDF Metadata & Privacy Stripper | ❌ | ✅ |
| Image Editor / Compressor / Converter | Separate site | ✅ Built-in |
| File privacy | ❌ Uploaded to servers | ✅ 100% local |
| Self-hostable on Vercel | ❌ | ✅ |
| Open source | ❌ | ✅ MIT |
| Free forever / No login | ❌ Freemium | ✅ |

---

## 📄 License

[MIT](https://opensource.org/licenses/MIT) © 2026 PrivateDocs Contributors
