"use client";

import {
  useRef,
  useState,
  type ChangeEvent,
  type DragEvent,
  type KeyboardEvent,
} from "react";
import { PDFDocument } from "pdf-lib";
import { Scissors, FileText, Download, Loader2, Trash2 } from "lucide-react";
import {
  ActionPanel,
  InlineError,
  QueueHeader,
  SegmentedControl,
  ToolHeader,
  UploadPanel,
} from "@/app/_components/tool-ui";
import {
  createFileId,
  downloadBlob,
  formatFileSize,
  getErrorMessage,
} from "@/lib/utils";
import JSZip from "jszip";

type SplitMode = "all" | "range" | "every";

const modeOptions = [
  { value: "all" as SplitMode, label: "Extract All Pages", description: "One PDF per page" },
  { value: "range" as SplitMode, label: "Page Range", description: "e.g. 1-3, 5" },
  { value: "every" as SplitMode, label: "Split Every N", description: "Fixed page groups" },
];

export default function PdfSplitter() {
  const [file, setFile] = useState<File | null>(null);
  const [pageCount, setPageCount] = useState<number>(0);
  const [mode, setMode] = useState<SplitMode>("all");
  const [rangeInput, setRangeInput] = useState("1-3");
  const [everyN, setEveryN] = useState(1);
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

  const handleKeyDownDropzone = (event: KeyboardEvent<HTMLDivElement>) => {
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
      setStatusMessage(`Loaded "${f.name}" — ${pdf.getPageCount()} pages detected.`);
    } catch {
      setError("Failed to read the PDF. It may be corrupted or heavily encrypted.");
    }
  };

  const parseRange = (input: string, total: number): number[][] => {
    const groups: number[][] = [];
    const parts = input.split(",").map((p) => p.trim()).filter(Boolean);
    for (const part of parts) {
      if (part.includes("-")) {
        const [startStr, endStr] = part.split("-");
        const start = Math.max(1, parseInt(startStr ?? "1", 10));
        const end = Math.min(total, parseInt(endStr ?? String(total), 10));
        if (!isNaN(start) && !isNaN(end) && start <= end) {
          const pages: number[] = [];
          for (let i = start; i <= end; i++) pages.push(i - 1);
          groups.push(pages);
        }
      } else {
        const n = parseInt(part, 10);
        if (!isNaN(n) && n >= 1 && n <= total) groups.push([n - 1]);
      }
    }
    return groups;
  };

  const handleSplit = async () => {
    if (!file) return;
    setLoading(true);
    setError(null);
    setStatusMessage("Splitting PDF in browser memory...");

    try {
      const srcBytes = await file.arrayBuffer();
      const srcPdf = await PDFDocument.load(srcBytes, { ignoreEncryption: true });
      const total = srcPdf.getPageCount();

      let groups: number[][] = [];

      if (mode === "all") {
        groups = Array.from({ length: total }, (_, i) => [i]);
      } else if (mode === "range") {
        groups = parseRange(rangeInput, total);
        if (groups.length === 0) {
          setError("No valid page ranges found. Use format like: 1-3, 5, 7-9");
          setLoading(false);
          return;
        }
      } else {
        const n = Math.max(1, everyN);
        for (let i = 0; i < total; i += n) {
          const pages: number[] = [];
          for (let j = i; j < Math.min(i + n, total); j++) pages.push(j);
          groups.push(pages);
        }
      }

      if (groups.length === 1) {
        // Single output — direct download
        const outPdf = await PDFDocument.create();
        const copied = await outPdf.copyPages(srcPdf, groups[0]);
        copied.forEach((p) => outPdf.addPage(p));
        const bytes = await outPdf.save();
        const baseName = file.name.replace(/\.pdf$/i, "");
        downloadBlob(new Blob([bytes as unknown as BlobPart], { type: "application/pdf" }), `${baseName}_split.pdf`);
        setStatusMessage("Split complete — 1 file downloaded.");
      } else {
        // Multiple outputs — ZIP
        const zip = new JSZip();
        const baseName = file.name.replace(/\.pdf$/i, "");

        for (let i = 0; i < groups.length; i++) {
          const outPdf = await PDFDocument.create();
          const copied = await outPdf.copyPages(srcPdf, groups[i]);
          copied.forEach((p) => outPdf.addPage(p));
          const outBytes = await outPdf.save();
          const label = groups[i].length === 1
            ? `page${groups[i][0] + 1}`
            : `pages${groups[i][0] + 1}-${groups[i][groups[i].length - 1] + 1}`;
          zip.file(`${baseName}_${label}.pdf`, outBytes);
        }

        const zipBlob = await zip.generateAsync({ type: "blob" });
        downloadBlob(zipBlob, `${baseName}_split.zip`);
        setStatusMessage(`Split complete — ${groups.length} files packaged in ZIP.`);
      }
    } catch (err) {
      setError(getErrorMessage(err, "Failed to split the PDF. Please try another file."));
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="space-y-8">
      <ToolHeader
        icon={Scissors}
        eyebrow="PDF Tool"
        title="PDF Splitter"
        description="Extract individual pages or page ranges from a PDF. All splitting happens locally in browser memory — your file is never uploaded."
      />

      {error && (
        <InlineError message={error} onDismiss={() => setError(null)} />
      )}

      {!file ? (
        <UploadPanel
          inputRef={fileInputRef}
          accept=".pdf,application/pdf"
          label="Drop your PDF here or click to browse"
          description="Supports single PDF files. Pages are detected automatically."
          ariaLabel="Upload PDF file for splitting"
          onFileChange={handleFileChange}
          onDrop={handleDrop}
          onKeyDown={handleKeyDownDropzone}
          icon={Scissors}
        />
      ) : (
        <section className="space-y-5" aria-label="Split configuration">
          <div className="flex items-center gap-3 rounded-lg border border-white/10 bg-zinc-900 p-4">
            <FileText className="size-8 shrink-0 text-emerald-300" aria-hidden="true" />
            <div className="min-w-0 flex-1">
              <p className="truncate text-sm font-semibold text-white">{file.name}</p>
              <p className="font-mono text-xs text-zinc-400">
                {formatFileSize(file.size)} · {pageCount} pages
              </p>
            </div>
            <button
              type="button"
              onClick={() => { setFile(null); setPageCount(0); setStatusMessage(""); }}
              className="inline-flex size-9 items-center justify-center rounded-md border border-white/10 bg-zinc-950 text-red-300 transition-colors hover:bg-red-950"
              aria-label="Remove file"
              title="Remove"
            >
              <Trash2 className="size-4" aria-hidden="true" />
            </button>
          </div>

          <SegmentedControl
            legend="Split Mode"
            name="split-mode"
            value={mode}
            options={modeOptions}
            onChange={setMode}
            disabled={loading}
            columns="three"
          />

          {mode === "range" && (
            <div className="space-y-2">
              <label htmlFor="range-input" className="text-sm font-semibold text-white">
                Page Ranges
              </label>
              <input
                id="range-input"
                type="text"
                value={rangeInput}
                onChange={(e) => setRangeInput(e.target.value)}
                placeholder="e.g. 1-3, 5, 7-9"
                disabled={loading}
                className="w-full rounded-lg border border-white/10 bg-zinc-950 px-4 py-3 text-sm text-white placeholder-zinc-500 focus:border-emerald-500 focus:outline-none disabled:opacity-50"
              />
              <p className="text-xs text-zinc-400">
                Separate ranges with commas. Each group becomes a separate PDF. Total: {pageCount} pages.
              </p>
            </div>
          )}

          {mode === "every" && (
            <div className="space-y-2">
              <label htmlFor="every-n" className="text-sm font-semibold text-white">
                Pages per chunk
              </label>
              <input
                id="every-n"
                type="number"
                min={1}
                max={Math.max(1, pageCount - 1)}
                value={everyN}
                onChange={(e) => setEveryN(Math.max(1, parseInt(e.target.value, 10) || 1))}
                disabled={loading}
                className="w-full rounded-lg border border-white/10 bg-zinc-950 px-4 py-3 text-sm text-white focus:border-emerald-500 focus:outline-none disabled:opacity-50"
              />
              <p className="text-xs text-zinc-400">
                Will produce {Math.ceil(pageCount / Math.max(1, everyN))} chunks from {pageCount} pages.
              </p>
            </div>
          )}

          <ActionPanel
            summary={<>Source: <span className="font-mono text-emerald-300">{pageCount} pages</span></>}
            detail="Multiple output files are bundled as a ZIP archive."
          >
            <button
              type="button"
              onClick={handleSplit}
              disabled={loading}
              className="inline-flex w-full items-center justify-center gap-2 rounded-lg bg-emerald-600 px-5 py-3 text-sm font-semibold text-white transition-colors hover:bg-emerald-500 disabled:cursor-not-allowed disabled:bg-zinc-700 disabled:text-zinc-400"
            >
              {loading ? (
                <>
                  <Loader2 className="size-4 animate-spin" aria-hidden="true" />
                  <span>Splitting...</span>
                </>
              ) : (
                <>
                  <Download className="size-4" aria-hidden="true" />
                  <span>Split PDF</span>
                </>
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
