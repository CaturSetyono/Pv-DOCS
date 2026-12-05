import type { Metadata } from "next";
import { Geist_Mono, Outfit } from "next/font/google";
import Link from "next/link";
import { Github, Shield } from "lucide-react";
import "./globals.css";

const outfit = Outfit({
  variable: "--font-outfit",
  subsets: ["latin"],
  weight: ["400", "500", "600", "700", "800"],
});

const geistMono = Geist_Mono({
  variable: "--font-geist-mono",
  subsets: ["latin"],
});

export const metadata: Metadata = {
  title: "PrivateDocs — Privacy-First PDF & Image Suite (18 Tools)",
  description:
    "Free, open-source, 100% client-side PDF and image suite. Merge, split, compress, organize, rotate, crop, sign, edit, watermark, number, protect, unlock, inspect metadata, convert images/text to PDF, and edit images — all in your browser.",
};

const organizeConvertTools = [
  { href: "/pdf-merger", label: "Merge PDF" },
  { href: "/pdf-splitter", label: "Split PDF" },
  { href: "/pdf-organizer", label: "Organize & Extract" },
  { href: "/pdf-compressor", label: "Compress PDF" },
  { href: "/images-to-pdf", label: "Images to PDF" },
  { href: "/text-to-pdf", label: "Text / MD to PDF" },
];

const editSecurityTools = [
  { href: "/pdf-editor", label: "Edit & Annotate PDF" },
  { href: "/pdf-sign", label: "Sign PDF" },
  { href: "/pdf-rotate", label: "Rotate PDF" },
  { href: "/pdf-crop", label: "Crop PDF" },
  { href: "/pdf-watermark", label: "Watermark PDF" },
  { href: "/pdf-page-numbers", label: "Page Numbers" },
  { href: "/pdf-protect", label: "Protect PDF" },
  { href: "/pdf-unlock", label: "Unlock PDF" },
  { href: "/pdf-metadata", label: "PDF Metadata" },
];

const imageTools = [
  { href: "/image-editor", label: "Image Editor" },
  { href: "/image-compressor", label: "Image Compressor" },
  { href: "/image-converter", label: "Image Converter" },
];

const quickNav = [
  { href: "/pdf-merger", label: "Merge" },
  { href: "/pdf-splitter", label: "Split" },
  { href: "/pdf-compressor", label: "Compress" },
  { href: "/pdf-sign", label: "Sign" },
  { href: "/pdf-editor", label: "Edit PDF" },
  { href: "/images-to-pdf", label: "Img→PDF" },
  { href: "/image-editor", label: "Img Editor" },
  { href: "/", label: "All 18 Tools" },
];

export default function RootLayout({
  children,
}: Readonly<{
  children: React.ReactNode;
}>) {
  return (
    <html lang="en" className={`${outfit.variable} ${geistMono.variable} antialiased`}>
      <body className="flex min-h-dvh flex-col bg-zinc-950 text-zinc-50 font-sans">
        <a
          href="#main-content"
          className="sr-only focus:not-sr-only focus:fixed focus:left-4 focus:top-4 focus:z-50 focus:rounded-md focus:bg-emerald-600 focus:px-4 focus:py-2 focus:text-sm focus:font-semibold focus:text-white"
        >
          Skip to main content
        </a>

        <header
          role="banner"
          className="app-header sticky top-0 z-40 w-full border-b border-white/10 bg-zinc-950/95 backdrop-blur-sm"
        >
          <div className="mx-auto flex min-h-16 max-w-7xl items-center gap-4 px-4 sm:px-6 lg:px-8">
            <Link
              href="/"
              className="flex shrink-0 items-center gap-2 text-lg font-bold text-white transition-colors hover:text-emerald-300"
              aria-label="PrivateDocs Home"
            >
              <div className="flex size-9 items-center justify-center rounded-lg border border-emerald-500/30 bg-emerald-950 text-emerald-300">
                <Shield className="size-5" aria-hidden="true" />
              </div>
              <span>PrivateDocs</span>
            </Link>

            <nav
              role="navigation"
              aria-label="Main Navigation"
              className="ml-auto flex min-w-0 items-center gap-1 overflow-x-auto text-xs font-medium text-zinc-300"
            >
              <div className="flex items-center gap-1 rounded-lg border border-white/10 bg-zinc-900 p-1 md:border-0 md:bg-transparent md:p-0">
                {quickNav.map((item) => (
                  <Link
                    key={item.href + item.label}
                    href={item.href}
                    className="shrink-0 rounded-md px-2.5 py-1.5 transition-colors hover:bg-zinc-900 hover:text-white"
                  >
                    {item.label}
                  </Link>
                ))}
              </div>

              <a
                href="https://github.com"
                target="_blank"
                rel="noopener noreferrer"
                className="hidden shrink-0 items-center gap-2 rounded-md px-3 py-2 transition-colors hover:bg-zinc-900 hover:text-white lg:flex ml-2"
                aria-label="GitHub Repository"
              >
                <Github className="size-4" aria-hidden="true" />
                <span>GitHub</span>
              </a>
            </nav>
          </div>
        </header>

        <main
          id="main-content"
          role="main"
          className="mx-auto w-full max-w-7xl flex-1 px-4 py-8 outline-none sm:px-6 sm:py-10 lg:px-8"
        >
          {children}
        </main>

        <footer
          role="contentinfo"
          className="w-full border-t border-white/10 bg-zinc-950 px-4 py-10 text-zinc-400 sm:px-6 lg:px-8"
        >
          <div className="mx-auto grid max-w-7xl grid-cols-2 gap-8 md:grid-cols-5">
            <div className="col-span-2 space-y-3 md:col-span-1">
              <div className="flex items-center gap-2 text-lg font-bold text-white">
                <div className="flex size-8 items-center justify-center rounded-lg border border-emerald-500/30 bg-emerald-950 text-emerald-300">
                  <Shield className="size-4" aria-hidden="true" />
                </div>
                <span>PrivateDocs</span>
              </div>
              <p className="text-pretty text-xs leading-5">
                Free, open-source PDF and image suite running 100% in your browser. Zero uploads.
              </p>
            </div>

            <div className="space-y-3 text-sm">
              <h4 className="font-semibold text-white">Organize & Convert</h4>
              <ul className="space-y-2 text-xs">
                {organizeConvertTools.map((item) => (
                  <li key={item.href}>
                    <Link href={item.href} className="transition-colors hover:text-white">
                      {item.label}
                    </Link>
                  </li>
                ))}
              </ul>
            </div>

            <div className="space-y-3 text-sm">
              <h4 className="font-semibold text-white">Edit & Security</h4>
              <ul className="space-y-2 text-xs">
                {editSecurityTools.map((item) => (
                  <li key={item.href}>
                    <Link href={item.href} className="transition-colors hover:text-white">
                      {item.label}
                    </Link>
                  </li>
                ))}
              </ul>
            </div>

            <div className="space-y-3 text-sm">
              <h4 className="font-semibold text-white">Image Tools</h4>
              <ul className="space-y-2 text-xs">
                {imageTools.map((item) => (
                  <li key={item.href}>
                    <Link href={item.href} className="transition-colors hover:text-white">
                      {item.label}
                    </Link>
                  </li>
                ))}
              </ul>
            </div>

            <div className="space-y-3 text-sm">
              <h4 className="font-semibold text-white">Project</h4>
              <ul className="space-y-2 text-xs">
                <li>
                  <a
                    href="https://github.com"
                    target="_blank"
                    rel="noopener noreferrer"
                    className="transition-colors hover:text-white"
                  >
                    GitHub
                  </a>
                </li>
                <li>
                  <a
                    href="https://opensource.org/licenses/MIT"
                    target="_blank"
                    rel="noopener noreferrer"
                    className="transition-colors hover:text-white"
                  >
                    MIT License
                  </a>
                </li>
                <li>
                  <a
                    href="https://vercel.com/new"
                    target="_blank"
                    rel="noopener noreferrer"
                    className="transition-colors hover:text-white"
                  >
                    Deploy to Vercel
                  </a>
                </li>
              </ul>
            </div>
          </div>

          <div className="mx-auto mt-8 flex max-w-7xl flex-col gap-2 border-t border-white/10 pt-5 text-xs text-zinc-500 sm:flex-row sm:items-center sm:justify-between">
            <p>&copy; 2026 PrivateDocs. Free and open source under MIT License.</p>
            <p>18 tools · 100% client-side · Zero uploads</p>
          </div>
        </footer>
      </body>
    </html>
  );
}
