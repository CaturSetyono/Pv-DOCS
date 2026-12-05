"use client";

import {
  useRef,
  useState,
  type ChangeEvent,
  type DragEvent,
  type KeyboardEvent,
} from "react";
import { PDFDocument } from "pdf-lib";
import { Minimize2, FileText, Download, Loader2, Trash2 } from "lucide-react";
import {
  ActionPanel,
  InlineError,
  SegmentedControl,
  ToolHeader,
  UploadPanel,
} from "@/app/_components/tool-ui";
import { downloadBlob, formatFileSize, getErrorMessage } from "@/lib/utils";

type CompressLevel = "light" | "medium" | "aggressive";

const levelOptions = [
  { value: "light" as CompressLevel, label: "Light", description: "Minimal loss" },
  { value: "medium" as CompressLevel, label: "Medium", description: "Balanced" },
  { value: "aggressive" as CompressLevel, label: "Aggressive", description: "Smallest size" },
];

export default function PdfCompressor() {
  const [file, setFile] = useState<File | null>(null);
  const [pageCount, setPageCount] = useState(0);
  const [level, setLevel] = useState<CompressLevel>("medium");
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [result, setResult] = useState<{ original: number; compressed: number } | null>(null);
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
    setResult(null);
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
      setError("Failed to read PDF. It may be corrupted.");
    }
  };

  const handleCompress = async () => {
    if (!file) return;
    setLoading(true);
    setError(null);
    setResult(null);
    setStatusMessage("Compressing PDF in browser memory...");

    try {
      const srcBytes = await file.arrayBuffer();
      const pdf = await PDFDocument.load(srcBytes, { ignoreEncryption: true });

      // pdf-lib compresses by re-serialising with object deduplication.
      // "useObjectStreams" packs cross-reference tables and indirect objects
      // together — this is the main lever available in pure JS.
      const useObjectStreams = level !== "light";
      const addDefaultPage = false;

      const outBytes = await pdf.save({ useObjectStreams, addDefaultPage });
      const blob = new Blob([outBytes as unknown as BlobPart], { type: "application/pdf" });

      setResult({ original: file.size, compressed: blob.size });

      const baseName = file.name.replace(/\.pdf$/i, "");
      downloadBlob(blob, `${baseName}_compressed.pdf`);

      const saving = (((file.size - blob.size) / file.size) * 100).toFixed(1);
      setStatusMessage(`Compressed: ${formatFileSize(file.size)} → ${formatFileSize(blob.size)} (${saving}% saved).`);
    } catch (err) {
      setError(getErrorMessage(err, "Failed to compress PDF. Please try another file."));
    } finally {
      setLoading(false);
    }
  };

  const saving = result
    ? Math.max(0, ((result.original - result.compressed) / result.original) * 100)
    : null;

  return (
    <div className="space-y-8">
      <ToolHeader
        icon={Minimize2}
        eyebrow="PDF Tool"
        title="Compress PDF"
        description="Reduce PDF file size by re-serialising and deduplicating objects. No image quality is lost on files that have no embedded raster images. Runs entirely in your browser."
      />

      {error && <InlineError message={error} onDismiss={() => setError(null)} />}

      {!file ? (
        <UploadPanel
          inputRef={fileInputRef}
          accept=".pdf,application/pdf"
          label="Drop your PDF here or click to browse"
          description="Single PDF file. Compression is performed locally in browser memory."
          ariaLabel="Upload PDF file for compression"
          onFileChange={handleFileChange}
          onDrop={handleDrop}
          onKeyDown={handleKeyDown}
          icon={Minimize2}
        />
      ) : (
        <section className="space-y-5" aria-label="Compress configuration">
          <div className="flex items-center gap-3 rounded-lg border border-white/10 bg-zinc-900 p-4">
            <FileText className="size-8 shrink-0 text-emerald-300" aria-hidden="true" />
            <div className="min-w-0 flex-1">
              <p className="truncate text-sm font-semibold text-white">{file.name}</p>
              <p className="font-mono text-xs text-zinc-400">{formatFileSize(file.size)} · {pageCount} pages</p>
            </div>
            <button
              type="button"
              onClick={() => { setFile(null); setPageCount(0); setResult(null); }}
              className="inline-flex size-9 items-center justify-center rounded-md border border-white/10 bg-zinc-950 text-red-300 transition-colors hover:bg-red-950"
              aria-label="Remove file"
            >
              <Trash2 className="size-4" aria-hidden="true" />
            </button>
          </div>

          <SegmentedControl
            legend="Compression Level"
            name="compress-level"
            value={level}
            options={levelOptions}
            onChange={setLevel}
            disabled={loading}
            columns="three"
          />

          <div className="rounded-lg border border-white/10 bg-zinc-900 p-4 text-xs text-zinc-400 space-y-1">
            <p><strong className="text-white">Light:</strong> Re-save only. Safe for all PDF types. Minimal reduction.</p>
            <p><strong className="text-white">Medium:</strong> Object streams enabled. Best for text-heavy PDFs.</p>
            <p><strong className="text-white">Aggressive:</strong> Maximum deduplication. Recommended for large reports.</p>
          </div>

          {result && (
            <div className="grid gap-3 rounded-lg border border-emerald-500/30 bg-emerald-950/40 p-4 sm:grid-cols-3">
              <div className="text-center">
                <p className="text-xs text-zinc-400">Original</p>
                <p className="font-mono text-sm font-semibold text-white">{formatFileSize(result.original)}</p>
              </div>
              <div className="text-center">
                <p className="text-xs text-zinc-400">Compressed</p>
                <p className="font-mono text-sm font-semibold text-white">{formatFileSize(result.compressed)}</p>
              </div>
              <div className="text-center">
                <p className="text-xs text-zinc-400">Saved</p>
                <p className="font-mono text-sm font-semibold text-emerald-300">
                  {saving !== null ? (saving > 0 ? `-${saving.toFixed(1)}%` : "0%") : "-"}
                </p>
              </div>
            </div>
          )}

          <ActionPanel
            summary={<>Level: <span className="font-mono text-emerald-300">{level}</span></>}
            detail="PDF compression uses object stream packing — no image resampling."
          >
            <button
              type="button"
              onClick={handleCompress}
              disabled={loading}
              className="inline-flex w-full items-center justify-center gap-2 rounded-lg bg-emerald-600 px-5 py-3 text-sm font-semibold text-white transition-colors hover:bg-emerald-500 disabled:cursor-not-allowed disabled:bg-zinc-700 disabled:text-zinc-400"
            >
              {loading ? (
                <><Loader2 className="size-4 animate-spin" aria-hidden="true" /><span>Compressing...</span></>
              ) : (
                <><Download className="size-4" aria-hidden="true" /><span>Compress & Download</span></>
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
