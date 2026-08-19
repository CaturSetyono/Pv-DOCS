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
  title: "PrivateDocs - Privacy-First Document Utilities",
  description:
    "Secure, instant, and private PDF Merger, Image Converter (PNG, JPG, WEBP, SVG), and Image Compressor. Zero server-side file uploads.",
};

const navigation = [
  { href: "/pdf-merger", label: "PDF Merger" },
  { href: "/image-converter", label: "Image Converter" },
  { href: "/image-compressor", label: "Image Compressor" },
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
          className="app-header sticky top-0 z-40 w-full border-b border-white/10 bg-zinc-950/95"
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
              className="ml-auto flex min-w-0 items-center gap-1 overflow-x-auto rounded-lg border border-white/10 bg-zinc-900 p-1 text-sm font-medium text-zinc-300 sm:gap-2 sm:border-0 sm:bg-transparent sm:p-0"
            >
              {navigation.map((item) => (
                <Link
                  key={item.href}
                  href={item.href}
                  className="shrink-0 rounded-md px-3 py-2 transition-colors hover:bg-zinc-900 hover:text-white"
                >
                  {item.label}
                </Link>
              ))}
              <a
                href="https://github.com"
                target="_blank"
                rel="noopener noreferrer"
                className="hidden shrink-0 items-center gap-2 rounded-md px-3 py-2 transition-colors hover:bg-zinc-900 hover:text-white md:flex"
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
          <div className="mx-auto grid max-w-7xl grid-cols-1 gap-8 md:grid-cols-5">
            <div className="space-y-3 md:col-span-2">
              <div className="flex items-center gap-2 text-lg font-bold text-white">
                <div className="flex size-8 items-center justify-center rounded-lg border border-emerald-500/30 bg-emerald-950 text-emerald-300">
                  <Shield className="size-4" aria-hidden="true" />
                </div>
                <span>PrivateDocs</span>
              </div>
              <p className="max-w-sm text-pretty text-sm leading-6">
                Local document utilities for private PDFs and images. Files stay
                in browser memory and never need a server upload.
              </p>
            </div>

            <div className="space-y-3 text-sm">
              <h4 className="font-semibold text-white">Tools</h4>
              <ul className="space-y-2">
                {navigation.map((item) => (
                  <li key={item.href}>
                    <Link href={item.href} className="transition-colors hover:text-white">
                      {item.label}
                    </Link>
                  </li>
                ))}
              </ul>
            </div>

            <div className="space-y-3 text-sm">
              <h4 className="font-semibold text-white">Security</h4>
              <ul className="space-y-2">
                <li>
                  <Link href="/" className="transition-colors hover:text-white">
                    How it works
                  </Link>
                </li>
                <li>
                  <Link href="/" className="transition-colors hover:text-white">
                    Zero data policy
                  </Link>
                </li>
                <li>
                  <a
                    href="https://github.com"
                    target="_blank"
                    rel="noopener noreferrer"
                    className="transition-colors hover:text-white"
                  >
                    Source code
                  </a>
                </li>
              </ul>
            </div>

            <div className="space-y-3 text-sm">
              <h4 className="font-semibold text-white">Project</h4>
              <ul className="space-y-2">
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
                    href="https://saweria.co"
                    target="_blank"
                    rel="noopener noreferrer"
                    className="transition-colors hover:text-white"
                  >
                    Sponsor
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
              </ul>
            </div>
          </div>

          <div className="mx-auto mt-8 flex max-w-7xl flex-col gap-2 border-t border-white/10 pt-5 text-xs text-zinc-500 sm:flex-row sm:items-center sm:justify-between">
            <p>&copy; 2026 PrivateDocs. Free and open source.</p>
            <p>Built for privacy-first web utilities.</p>
          </div>
        </footer>
      </body>
    </html>
  );
}
