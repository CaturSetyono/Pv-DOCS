"use client";

import {
  useRef,
  useState,
  type ChangeEvent,
  type DragEvent,
  type KeyboardEvent,
} from "react";
import { PDFDocument, degrees } from "pdf-lib";
import { RotateCw, FileText, Download, Loader2, Trash2 } from "lucide-react";
import {
  ActionPanel,
  InlineError,
  SegmentedControl,
  ToolHeader,
  UploadPanel,
} from "@/app/_components/tool-ui";
import { createFileId, downloadBlob, formatFileSize, getErrorMessage } from "@/lib/utils";

type RotateAngle = "90" | "180" | "270";
type PageTarget = "all" | "odd" | "even";

const angleOptions = [
  { value: "90" as RotateAngle, label: "90° Clockwise", description: "Portrait → Landscape" },
  { value: "180" as RotateAngle, label: "180° Flip", description: "Upside down" },
  { value: "270" as RotateAngle, label: "90° Counter-CW", description: "Landscape → Portrait" },
];

const targetOptions = [
  { value: "all" as PageTarget, label: "All Pages", description: "Rotate every page" },
  { value: "odd" as PageTarget, label: "Odd Pages", description: "1, 3, 5..." },
  { value: "even" as PageTarget, label: "Even Pages", description: "2, 4, 6..." },
];

export default function PdfRotate() {
  const [file, setFile] = useState<File | null>(null);
  const [pageCount, setPageCount] = useState(0);
  const [angle, setAngle] = useState<RotateAngle>("90");
  const [target, setTarget] = useState<PageTarget>("all");
  const [customPages, setCustomPages] = useState("");
  const [useCustom, setUseCustom] = useState(false);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [statusMessage, setStatusMessage] = useState("");
  const fileInputRef = useRef<HTMLInputElement>(null);

  const handleFileChange = (event: ChangeEvent<HTMLInputElement>) => {
    if (event.target.files?.[0]) loadFile(event.target.files[0]);
  };
  const handleDrop = (event: DragEvent<HTMLDivElement>) => {
    event.preventDefault();
    if (event.dataTransfer.files?.[0]) loadFile(event.dataTransfer.files[0]);
  };
  const handleKeyDown = (event: KeyboardEvent<HTMLDivElement>) => {
    if (event.key === "Enter" || event.key === " ") {
      event.preventDefault();
      fileInputRef.current?.click();
    }
  };

  const loadFile = async (f: File) => {
    setError(null);
    if (!(f.type === "application/pdf" || f.name.toLowerCase().endsWith(".pdf"))) {
      setError("Only PDF files are supported.");
      return;
    }
    try {
      const bytes = await f.arrayBuffer();
      const pdf = await PDFDocument.load(bytes, { ignoreEncryption: true });
      setPageCount(pdf.getPageCount());
      setFile(f);
      setStatusMessage(`Loaded "${f.name}" — ${pdf.getPageCount()} pages.`);
    } catch {
      setError("Failed to read PDF. It may be corrupted or encrypted.");
    }
  };

  const parseCustomPages = (input: string, total: number): Set<number> => {
    const result = new Set<number>();
    const parts = input.split(",").map((p) => p.trim()).filter(Boolean);
    for (const part of parts) {
      if (part.includes("-")) {
        const [a, b] = part.split("-").map((s) => parseInt(s, 10));
        if (!isNaN(a) && !isNaN(b)) {
          for (let i = Math.max(1, a); i <= Math.min(total, b); i++) result.add(i - 1);
        }
      } else {
        const n = parseInt(part, 10);
        if (!isNaN(n) && n >= 1 && n <= total) result.add(n - 1);
      }
    }
    return result;
  };

  const handleRotate = async () => {
    if (!file) return;
    setLoading(true);
    setError(null);
    setStatusMessage("Rotating pages in browser memory...");

    try {
      const srcBytes = await file.arrayBuffer();
      const pdf = await PDFDocument.load(srcBytes, { ignoreEncryption: true });
      const total = pdf.getPageCount();
      const rotDeg = parseInt(angle, 10);

      let pagesToRotate: Set<number>;

      if (useCustom) {
        pagesToRotate = parseCustomPages(customPages, total);
        if (pagesToRotate.size === 0) {
          setError("No valid page numbers found. Use format like: 1, 3-5, 7");
          setLoading(false);
          return;
        }
      } else if (target === "all") {
        pagesToRotate = new Set(Array.from({ length: total }, (_, i) => i));
      } else if (target === "odd") {
        pagesToRotate = new Set(Array.from({ length: total }, (_, i) => i).filter((i) => i % 2 === 0));
      } else {
        pagesToRotate = new Set(Array.from({ length: total }, (_, i) => i).filter((i) => i % 2 === 1));
      }

      const pages = pdf.getPages();
      for (const idx of pagesToRotate) {
        const page = pages[idx];
        if (page) {
          const current = page.getRotation().angle;
          page.setRotation(degrees((current + rotDeg) % 360));
        }
      }

      const outBytes = await pdf.save();
      const baseName = file.name.replace(/\.pdf$/i, "");
      downloadBlob(new Blob([outBytes as unknown as BlobPart], { type: "application/pdf" }), `${baseName}_rotated.pdf`);
      setStatusMessage(`Done! Rotated ${pagesToRotate.size} page(s) by ${angle}°.`);
    } catch (err) {
      setError(getErrorMessage(err, "Rotation failed. Please try another file."));
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="space-y-8">
      <ToolHeader
        icon={RotateCw}
        eyebrow="PDF Tool"
        title="Rotate PDF"
        description="Rotate all pages or specific pages of a PDF by 90°, 180°, or 270°. Processed entirely in your browser — nothing uploaded."
      />

      {error && <InlineError message={error} onDismiss={() => setError(null)} />}

      {!file ? (
        <UploadPanel
          inputRef={fileInputRef}
          accept=".pdf,application/pdf"
          label="Drop your PDF here or click to browse"
          description="Single PDF file. Page orientations are adjusted locally."
          ariaLabel="Upload PDF file for rotation"
          onFileChange={handleFileChange}
          onDrop={handleDrop}
          onKeyDown={handleKeyDown}
          icon={RotateCw}
        />
      ) : (
        <section className="space-y-5" aria-label="Rotate configuration">
          <div className="flex items-center gap-3 rounded-lg border border-white/10 bg-zinc-900 p-4">
            <FileText className="size-8 shrink-0 text-emerald-300" aria-hidden="true" />
            <div className="min-w-0 flex-1">
              <p className="truncate text-sm font-semibold text-white">{file.name}</p>
              <p className="font-mono text-xs text-zinc-400">{formatFileSize(file.size)} · {pageCount} pages</p>
            </div>
            <button
              type="button"
              onClick={() => { setFile(null); setPageCount(0); }}
              className="inline-flex size-9 items-center justify-center rounded-md border border-white/10 bg-zinc-950 text-red-300 transition-colors hover:bg-red-950"
              aria-label="Remove file"
            >
              <Trash2 className="size-4" aria-hidden="true" />
            </button>
          </div>

          <SegmentedControl
            legend="Rotation Angle"
            name="rotate-angle"
            value={angle}
            options={angleOptions}
            onChange={setAngle}
            disabled={loading}
            columns="three"
          />

          <div className="space-y-3">
            <label className="flex items-center gap-3 cursor-pointer">
              <input
                type="checkbox"
                checked={useCustom}
                onChange={(e) => setUseCustom(e.target.checked)}
                disabled={loading}
                className="size-4 rounded border-zinc-600 bg-zinc-900 accent-emerald-500"
              />
              <span className="text-sm font-semibold text-white">Specify custom page numbers</span>
            </label>

            {!useCustom && (
              <SegmentedControl
                legend="Target Pages"
                name="page-target"
                value={target}
                options={targetOptions}
                onChange={setTarget}
                disabled={loading}
                columns="three"
              />
            )}

            {useCustom && (
              <div className="space-y-2">
                <input
                  type="text"
                  value={customPages}
                  onChange={(e) => setCustomPages(e.target.value)}
                  placeholder="e.g. 1, 3-5, 8"
                  disabled={loading}
                  className="w-full rounded-lg border border-white/10 bg-zinc-950 px-4 py-3 text-sm text-white placeholder-zinc-500 focus:border-emerald-500 focus:outline-none disabled:opacity-50"
                />
                <p className="text-xs text-zinc-400">Comma-separated page numbers or ranges. Total: {pageCount} pages.</p>
              </div>
            )}
          </div>

          <ActionPanel
            summary={<>Rotate: <span className="font-mono text-emerald-300">{angle}°</span></>}
            detail="Output PDF will be downloaded directly to your device."
          >
            <button
              type="button"
              onClick={handleRotate}
              disabled={loading}
              className="inline-flex w-full items-center justify-center gap-2 rounded-lg bg-emerald-600 px-5 py-3 text-sm font-semibold text-white transition-colors hover:bg-emerald-500 disabled:cursor-not-allowed disabled:bg-zinc-700 disabled:text-zinc-400"
            >
              {loading ? (
                <><Loader2 className="size-4 animate-spin" aria-hidden="true" /><span>Rotating...</span></>
              ) : (
                <><Download className="size-4" aria-hidden="true" /><span>Rotate & Download</span></>
              )}
            </button>
          </ActionPanel>

          {statusMessage && (
            <p aria-live="polite" className="text-xs text-zinc-400">{statusMessage}</p>
          )}
        </section>
      )}
    </div>
  );
}
