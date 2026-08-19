import Link from "next/link";
import {
  ArrowRight,
  ArrowUpRight,
  CheckCircle2,
  FileText,
  Lock,
  RefreshCw,
  Shield,
  Sliders,
} from "lucide-react";

export default function Home() {
  const tools = [
    {
      id: "pdf-merger",
      name: "PDF Merger",
      description:
        "Combine multiple PDF documents into one file with predictable ordering. Processing runs entirely in browser memory.",
      href: "/pdf-merger",
      icon: FileText,
      badge: "pdf-lib",
    },
    {
      id: "image-converter",
      name: "Image Converter",
      description:
        "Convert JPG, PNG, WEBP, SVG, and HEIC files into PNG, JPG, WEBP, or SVG in batches. Download individually or as a ZIP archive.",
      href: "/image-converter",
      icon: RefreshCw,
      badge: "canvas + svg + zip",
    },
    {
      id: "image-compressor",
      name: "Image Compressor",
      description:
        "Compress JPG and PNG images with presets or exact size limits for portals that require strict file sizes.",
      href: "/image-compressor",
      icon: Sliders,
      badge: "local canvas",
    },
  ];

  return (
    <div className="space-y-10">
      <section
        aria-labelledby="hero-title"
        className="grid gap-8 lg:grid-cols-[minmax(0,1fr)_22rem] lg:items-start"
      >
        <div className="space-y-6">
          <div className="inline-flex items-center gap-2 rounded-md border border-emerald-500/30 bg-emerald-950 px-3 py-1.5 text-xs font-semibold text-emerald-300">
            <Shield className="size-3.5" aria-hidden="true" />
            <span>100% client-side processing</span>
          </div>

          <div className="space-y-4">
            <h1
              id="hero-title"
              className="max-w-3xl text-balance text-4xl font-bold leading-tight text-white sm:text-5xl"
            >
              PrivateDocs
            </h1>
            <p className="max-w-3xl text-pretty text-base leading-7 text-zinc-400 sm:text-lg">
              Merge PDFs, convert images (JPG, PNG, WEBP, SVG), and compress files locally in your
              browser. Sensitive documents stay in memory instead of being
              uploaded to a remote conversion service.
            </p>
          </div>

          <div className="grid gap-3 text-sm text-zinc-300 sm:grid-cols-3">
            {[
              "Zero server transmission",
              "Batch-friendly file queues",
              "Open source MIT project",
            ].map((item) => (
              <div key={item} className="flex min-w-0 items-center gap-2">
                <CheckCircle2 className="size-4 shrink-0 text-emerald-300" aria-hidden="true" />
                <span className="truncate">{item}</span>
              </div>
            ))}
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
              <div className="flex items-center justify-between gap-3 border-t border-white/10 pt-3">
                <dt className="text-zinc-400">Processing</dt>
                <dd className="font-semibold text-white">Browser RAM</dd>
              </div>
              <div className="flex items-center justify-between gap-3 border-t border-white/10 pt-3">
                <dt className="text-zinc-400">Storage</dt>
                <dd className="font-semibold text-white">None</dd>
              </div>
              <div className="flex items-center justify-between gap-3 border-t border-white/10 pt-3">
                <dt className="text-zinc-400">Tools</dt>
                <dd className="font-semibold text-white">3 active</dd>
              </div>
            </dl>
          </div>
        </aside>
      </section>

      <nav
        aria-label="Tool shortcuts"
        className="grid gap-2 rounded-lg border border-white/10 bg-zinc-900 p-1 text-sm font-medium sm:grid-cols-3"
      >
        {tools.map((tool) => {
          const Icon = tool.icon;

          return (
            <Link
              key={tool.id}
              href={tool.href}
              className="flex min-w-0 items-center justify-center gap-2 rounded-md px-3 py-2 text-zinc-300 transition-colors hover:bg-zinc-800 hover:text-white"
            >
              <Icon className="size-4 shrink-0 text-emerald-300" aria-hidden="true" />
              <span className="truncate">{tool.name}</span>
            </Link>
          );
        })}
      </nav>

      <section aria-label="Tools Grid" className="grid grid-cols-1 gap-4 md:grid-cols-3">
        {tools.map((tool) => {
          const Icon = tool.icon;

          return (
            <div
              key={tool.id}
              className="flex min-h-72 flex-col justify-between rounded-lg border border-white/10 bg-zinc-900 p-5 transition-colors hover:border-emerald-500/60"
            >
              <div className="space-y-4">
                <div className="flex items-center justify-between gap-3">
                  <div className="flex size-11 shrink-0 items-center justify-center rounded-lg border border-white/10 bg-zinc-950 text-emerald-300">
                    <Icon className="size-5" aria-hidden="true" />
                  </div>
                  <span className="max-w-36 truncate rounded-md border border-white/10 bg-zinc-950 px-2.5 py-1 text-xs font-medium uppercase text-zinc-400">
                    {tool.badge}
                  </span>
                </div>

                <div className="space-y-2">
                  <h2 className="text-xl font-bold text-white">{tool.name}</h2>
                  <p className="text-pretty text-sm leading-6 text-zinc-400">
                    {tool.description}
                  </p>
                </div>
              </div>

              <div className="pt-5">
                <Link
                  href={tool.href}
                  className="flex w-full items-center justify-between rounded-lg bg-emerald-600 px-4 py-3 text-sm font-semibold text-white transition-colors hover:bg-emerald-500"
                >
                  <span>Open Tool</span>
                  <ArrowRight className="size-4" aria-hidden="true" />
                </Link>
              </div>
            </div>
          );
        })}
      </section>

      <section
        aria-label="Security Assurance"
        className="flex flex-col gap-4 border-y border-white/10 py-5 text-sm text-zinc-400 sm:flex-row sm:items-center sm:justify-between"
      >
        <div className="flex min-w-0 items-center gap-3">
          <div className="flex size-9 shrink-0 items-center justify-center rounded-lg border border-emerald-500/30 bg-emerald-950 text-emerald-300">
            <Lock className="size-4" aria-hidden="true" />
          </div>
          <span className="text-pretty">
            Files stay in local browser RAM and are never transmitted over
            network sockets for conversion.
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

