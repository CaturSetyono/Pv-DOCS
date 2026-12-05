import Link from "next/link";
import {
  ArrowRight,
  ArrowUpRight,
  CheckCircle2,
  Crop,
  Edit3,
  FileImage,
  FileSearch,
  FileText,
  FileType,
  Hash,
  ImageIcon,
  Layers,
  Lock,
  Minimize2,
  PenTool,
  RefreshCw,
  RotateCw,
  Scissors,
  Shield,
  Sliders,
  Stamp,
  Unlock,
} from "lucide-react";

const organizeTools = [
  {
    id: "pdf-merger",
    name: "Merge PDF",
    description: "Combine multiple PDFs into one document with drag-to-reorder.",
    href: "/pdf-merger",
    icon: FileText,
    badge: "pdf-lib",
  },
  {
    id: "pdf-splitter",
    name: "Split PDF",
    description: "Extract individual pages, custom ranges, or split every N pages into ZIP.",
    href: "/pdf-splitter",
    icon: Scissors,
    badge: "pdf-lib + zip",
  },
  {
    id: "pdf-organizer",
    name: "Organize & Extract",
    description: "Reorder, delete, duplicate, rotate individual pages, or extract selected pages.",
    href: "/pdf-organizer",
    icon: Layers,
    badge: "pdf-lib",
  },
  {
    id: "pdf-compressor",
    name: "Compress PDF",
    description: "Reduce PDF file size using object stream packing with zero quality loss.",
    href: "/pdf-compressor",
    icon: Minimize2,
    badge: "pdf-lib",
  },
  {
    id: "images-to-pdf",
    name: "Images to PDF",
    description: "Convert JPG, PNG, WEBP, GIF, BMP, or SVG into a multi-page PDF.",
    href: "/images-to-pdf",
    icon: FileImage,
    badge: "pdf-lib + canvas",
  },
  {
    id: "text-to-pdf",
    name: "Text / MD to PDF",
    description: "Turn plain text, notes, logs, or Markdown into a paginated PDF.",
    href: "/text-to-pdf",
    icon: FileType,
    badge: "pdf-lib",
  },
];

const editSecureTools = [
  {
    id: "pdf-editor",
    name: "Edit & Annotate PDF",
    description: "Add custom text notes, highlight boxes, and stamps onto any PDF page.",
    href: "/pdf-editor",
    icon: Edit3,
    badge: "pdf-lib",
  },
  {
    id: "pdf-sign",
    name: "Sign PDF",
    description: "Draw, type, or upload an electronic signature and stamp it with date.",
    href: "/pdf-sign",
    icon: PenTool,
    badge: "canvas + pdf-lib",
  },
  {
    id: "pdf-rotate",
    name: "Rotate PDF",
    description: "Rotate all, odd, even, or custom pages by 90°, 180°, or 270°.",
    href: "/pdf-rotate",
    icon: RotateCw,
    badge: "pdf-lib",
  },
  {
    id: "pdf-crop",
    name: "Crop PDF",
    description: "Trim margins or whitespace uniformly or per-side in pt or %.",
    href: "/pdf-crop",
    icon: Crop,
    badge: "pdf-lib",
  },
  {
    id: "pdf-watermark",
    name: "Watermark PDF",
    description: "Stamp custom text across every page with position, color, and opacity.",
    href: "/pdf-watermark",
    icon: Stamp,
    badge: "pdf-lib",
  },
  {
    id: "pdf-page-numbers",
    name: "Page Numbers",
    description: "Add page numbers in multiple formats and positions to any PDF.",
    href: "/pdf-page-numbers",
    icon: Hash,
    badge: "pdf-lib",
  },
  {
    id: "pdf-protect",
    name: "Protect PDF",
    description: "Add RC4-128 user and owner passwords directly in browser memory.",
    href: "/pdf-protect",
    icon: Lock,
    badge: "rc4-128",
  },
  {
    id: "pdf-unlock",
    name: "Unlock PDF",
    description: "Strip owner/permission restrictions by rebuilding a clean PDF container.",
    href: "/pdf-unlock",
    icon: Unlock,
    badge: "pdf-lib",
  },
  {
    id: "pdf-metadata",
    name: "PDF Metadata",
    description: "Inspect, edit, or wipe hidden Title, Author, Subject, and Keywords.",
    href: "/pdf-metadata",
    icon: FileSearch,
    badge: "privacy",
  },
];

const imageTools = [
  {
    id: "image-editor",
    name: "Image Editor",
    description: "Crop, resize, rotate, flip, adjust brightness/contrast/saturation/blur, and apply filters.",
    href: "/image-editor",
    icon: Crop,
    badge: "canvas API",
  },
  {
    id: "image-compressor",
    name: "Image Compressor",
    description: "Compress JPG and PNG images with quality presets or exact KB size targets.",
    href: "/image-compressor",
    icon: Sliders,
    badge: "canvas",
  },
  {
    id: "image-converter",
    name: "Image Converter",
    description: "Batch convert JPG, PNG, WEBP, SVG, and HEIC into PNG, JPG, WEBP, or SVG.",
    href: "/image-converter",
    icon: RefreshCw,
    badge: "canvas + zip",
  },
];

const features = [
  "Zero server transmission",
  "Batch-friendly file queues",
  "Open source MIT license",
  "18 tools — 100% free",
  "No login required",
  "Self-hostable on Vercel",
];

export default function Home() {
  return (
    <div className="space-y-14">
      {/* Hero */}
      <section
        aria-labelledby="hero-title"
        className="grid gap-8 lg:grid-cols-[minmax(0,1fr)_22rem] lg:items-start"
      >
        <div className="space-y-6">
          <div className="inline-flex items-center gap-2 rounded-md border border-emerald-500/30 bg-emerald-950 px-3 py-1.5 text-xs font-semibold text-emerald-300">
            <Shield className="size-3.5" aria-hidden="true" />
            <span>100% client-side · Zero uploads · 18 Document & Image Tools</span>
          </div>

          <div className="space-y-4">
            <h1
              id="hero-title"
              className="max-w-3xl text-balance text-4xl font-bold leading-tight text-white sm:text-5xl"
            >
              PrivateDocs
            </h1>
            <p className="max-w-3xl text-pretty text-base leading-7 text-zinc-400 sm:text-lg">
              A complete, self-hosted alternative to iLovePDF — 18 PDF, document, and image tools
              running entirely in your browser. Merge, split, organize, compress, crop, sign,
              annotate, watermark, protect, unlock, inspect metadata, convert images or text to PDF,
              and edit images. Files never leave your device.
            </p>
          </div>

          <div className="grid gap-3 text-sm text-zinc-300 sm:grid-cols-3">
            {features.map((item) => (
              <div key={item} className="flex min-w-0 items-center gap-2">
                <CheckCircle2 className="size-4 shrink-0 text-emerald-300" aria-hidden="true" />
                <span className="truncate">{item}</span>
              </div>
            ))}
          </div>

          <div className="flex flex-wrap gap-3">
            <Link
              href="/pdf-merger"
              className="inline-flex items-center gap-2 rounded-lg bg-emerald-600 px-5 py-2.5 text-sm font-semibold text-white transition-colors hover:bg-emerald-500"
            >
              <span>Start Merging PDFs</span>
              <ArrowRight className="size-4" aria-hidden="true" />
            </Link>
            <Link
              href="/pdf-sign"
              className="inline-flex items-center gap-2 rounded-lg border border-white/10 bg-zinc-900 px-5 py-2.5 text-sm font-semibold text-zinc-200 transition-colors hover:bg-zinc-800 hover:text-white"
            >
              <span>Sign a PDF</span>
            </Link>
            <a
              href="https://github.com"
              target="_blank"
              rel="noopener noreferrer"
              className="inline-flex items-center gap-2 rounded-lg border border-white/10 bg-zinc-900 px-5 py-2.5 text-sm font-semibold text-zinc-200 transition-colors hover:bg-zinc-800 hover:text-white"
            >
              <span>View Source</span>
              <ArrowUpRight className="size-3.5" aria-hidden="true" />
            </a>
          </div>
        </div>

        <aside className="rounded-lg border border-white/10 bg-zinc-900 p-5">
          <div className="space-y-4">
            <div className="flex items-center gap-3">
              <div className="flex size-10 items-center justify-center rounded-lg border border-emerald-500/30 bg-emerald-950 text-emerald-300">
                <Lock className="size-5" aria-hidden="true" />
              </div>
              <div>
                <h2 className="text-sm font-semibold text-white">Privacy model</h2>
                <p className="text-xs text-zinc-400">No upload endpoint required.</p>
              </div>
            </div>
            <dl className="grid gap-3 text-sm">
              {[
                ["Processing", "Browser RAM"],
                ["Storage", "None"],
                ["Network", "Zero transmissions"],
                ["PDF & Doc Tools", "15 active"],
                ["Image Tools", "3 active"],
                ["Licence", "MIT"],
              ].map(([label, value]) => (
                <div key={label} className="flex items-center justify-between gap-3 border-t border-white/10 pt-3">
                  <dt className="text-zinc-400">{label}</dt>
                  <dd className="font-semibold text-white">{value}</dd>
                </div>
              ))}
            </dl>
          </div>
        </aside>
      </section>

      {/* Organize & Convert PDF */}
      <section aria-labelledby="organize-tools-heading">
        <div className="mb-5 flex items-center gap-3">
          <div className="flex size-8 items-center justify-center rounded-lg border border-emerald-500/30 bg-emerald-950 text-emerald-300">
            <Layers className="size-4" aria-hidden="true" />
          </div>
          <h2 id="organize-tools-heading" className="text-lg font-bold text-white">Organize & Convert PDF</h2>
          <span className="rounded-md border border-white/10 bg-zinc-900 px-2 py-0.5 text-xs font-semibold text-zinc-400">
            {organizeTools.length} tools
          </span>
        </div>

        <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-3">
          {organizeTools.map((tool) => {
            const Icon = tool.icon;
            return (
              <div
                key={tool.id}
                className="flex min-h-52 flex-col justify-between rounded-lg border border-white/10 bg-zinc-900 p-5 transition-colors hover:border-emerald-500/60"
              >
                <div className="space-y-3">
                  <div className="flex items-center justify-between gap-3">
                    <div className="flex size-10 shrink-0 items-center justify-center rounded-lg border border-white/10 bg-zinc-950 text-emerald-300">
                      <Icon className="size-5" aria-hidden="true" />
                    </div>
                    <span className="max-w-28 truncate rounded-md border border-white/10 bg-zinc-950 px-2 py-0.5 text-xs font-medium uppercase text-zinc-400">
                      {tool.badge}
                    </span>
                  </div>
                  <div className="space-y-1.5">
                    <h3 className="text-base font-bold text-white">{tool.name}</h3>
                    <p className="text-pretty text-xs leading-5 text-zinc-400">{tool.description}</p>
                  </div>
                </div>
                <div className="pt-4">
                  <Link
                    href={tool.href}
                    className="flex w-full items-center justify-between rounded-lg bg-emerald-600 px-4 py-2.5 text-sm font-semibold text-white transition-colors hover:bg-emerald-500"
                  >
                    <span>Open Tool</span>
                    <ArrowRight className="size-4" aria-hidden="true" />
                  </Link>
                </div>
              </div>
            );
          })}
        </div>
      </section>

      {/* Edit, Sign & Secure PDF */}
      <section aria-labelledby="edit-tools-heading">
        <div className="mb-5 flex items-center gap-3">
          <div className="flex size-8 items-center justify-center rounded-lg border border-sky-500/30 bg-sky-950 text-sky-300">
            <Edit3 className="size-4" aria-hidden="true" />
          </div>
          <h2 id="edit-tools-heading" className="text-lg font-bold text-white">Edit, Sign & Secure PDF</h2>
          <span className="rounded-md border border-white/10 bg-zinc-900 px-2 py-0.5 text-xs font-semibold text-zinc-400">
            {editSecureTools.length} tools
          </span>
        </div>

        <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-3">
          {editSecureTools.map((tool) => {
            const Icon = tool.icon;
            return (
              <div
                key={tool.id}
                className="flex min-h-52 flex-col justify-between rounded-lg border border-white/10 bg-zinc-900 p-5 transition-colors hover:border-sky-500/60"
              >
                <div className="space-y-3">
                  <div className="flex items-center justify-between gap-3">
                    <div className="flex size-10 shrink-0 items-center justify-center rounded-lg border border-white/10 bg-zinc-950 text-sky-300">
                      <Icon className="size-5" aria-hidden="true" />
                    </div>
                    <span className="max-w-28 truncate rounded-md border border-white/10 bg-zinc-950 px-2 py-0.5 text-xs font-medium uppercase text-zinc-400">
                      {tool.badge}
                    </span>
                  </div>
                  <div className="space-y-1.5">
                    <h3 className="text-base font-bold text-white">{tool.name}</h3>
                    <p className="text-pretty text-xs leading-5 text-zinc-400">{tool.description}</p>
                  </div>
                </div>
                <div className="pt-4">
                  <Link
                    href={tool.href}
                    className="flex w-full items-center justify-between rounded-lg bg-sky-600 px-4 py-2.5 text-sm font-semibold text-white transition-colors hover:bg-sky-500"
                  >
                    <span>Open Tool</span>
                    <ArrowRight className="size-4" aria-hidden="true" />
                  </Link>
                </div>
              </div>
            );
          })}
        </div>
      </section>

      {/* Image Tools */}
      <section aria-labelledby="image-tools-heading">
        <div className="mb-5 flex items-center gap-3">
          <div className="flex size-8 items-center justify-center rounded-lg border border-violet-500/30 bg-violet-950 text-violet-300">
            <ImageIcon className="size-4" aria-hidden="true" />
          </div>
          <h2 id="image-tools-heading" className="text-lg font-bold text-white">Image Tools</h2>
          <span className="rounded-md border border-white/10 bg-zinc-900 px-2 py-0.5 text-xs font-semibold text-zinc-400">
            {imageTools.length} tools
          </span>
        </div>

        <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-3">
          {imageTools.map((tool) => {
            const Icon = tool.icon;
            return (
              <div
                key={tool.id}
                className="flex min-h-52 flex-col justify-between rounded-lg border border-white/10 bg-zinc-900 p-5 transition-colors hover:border-violet-500/60"
              >
                <div className="space-y-3">
                  <div className="flex items-center justify-between gap-3">
                    <div className="flex size-10 shrink-0 items-center justify-center rounded-lg border border-white/10 bg-zinc-950 text-violet-300">
                      <Icon className="size-5" aria-hidden="true" />
                    </div>
                    <span className="max-w-28 truncate rounded-md border border-white/10 bg-zinc-950 px-2 py-0.5 text-xs font-medium uppercase text-zinc-400">
                      {tool.badge}
                    </span>
                  </div>
                  <div className="space-y-1.5">
                    <h3 className="text-base font-bold text-white">{tool.name}</h3>
                    <p className="text-pretty text-xs leading-5 text-zinc-400">{tool.description}</p>
                  </div>
                </div>
                <div className="pt-4">
                  <Link
                    href={tool.href}
                    className="flex w-full items-center justify-between rounded-lg bg-violet-600 px-4 py-2.5 text-sm font-semibold text-white transition-colors hover:bg-violet-500"
                  >
                    <span>Open Tool</span>
                    <ArrowRight className="size-4" aria-hidden="true" />
                  </Link>
                </div>
              </div>
            );
          })}
        </div>
      </section>

      {/* Privacy banner */}
      <section
        aria-label="Security Assurance"
        className="flex flex-col gap-4 border-y border-white/10 py-5 text-sm text-zinc-400 sm:flex-row sm:items-center sm:justify-between"
      >
        <div className="flex min-w-0 items-center gap-3">
          <div className="flex size-9 shrink-0 items-center justify-center rounded-lg border border-emerald-500/30 bg-emerald-950 text-emerald-300">
            <Lock className="size-4" aria-hidden="true" />
          </div>
          <span className="text-pretty">
            Files stay in local browser RAM and are never transmitted over network sockets.
            All 18 tools are 100% client-side. Self-host this on Vercel for free — see the README.
          </span>
        </div>
        <a
          href="https://github.com"
          target="_blank"
          rel="noopener noreferrer"
          className="inline-flex items-center gap-1 text-sm font-semibold text-zinc-200 underline transition-colors hover:text-white"
        >
          <span>Audit Source Code</span>
          <ArrowUpRight className="size-3.5" aria-hidden="true" />
        </a>
      </section>
    </div>
  );
}
