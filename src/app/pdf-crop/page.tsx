"use client";

import {
  useRef,
  useState,
  type ChangeEvent,
  type DragEvent,
  type KeyboardEvent,
} from "react";
import { PDFDocument } from "pdf-lib";
import { Crop, Download, FileText, Loader2, Trash2 } from "lucide-react";
import {
  ActionPanel,
  InlineError,
  SegmentedControl,
  ToolHeader,
  UploadPanel,
} from "@/app/_components/tool-ui";
import { downloadBlob, formatFileSize, getErrorMessage } from "@/lib/utils";

type CropUnit = "pt" | "percent";

const unitOptions = [
  { value: "pt" as CropUnit, label: "Points (pt)", description: "72 pt = 1 inch" },
  { value: "percent" as CropUnit, label: "Percentage (%)", description: "Relative to page" },
];

export default function PdfCrop() {
  const [file, setFile] = useState<File | null>(null);
  const [pageCount, setPageCount] = useState(0);
  const [sampleSize, setSampleSize] = useState<{ w: number; h: number } | null>(null);
  const [unit, setUnit] = useState<CropUnit>("pt");
  const [top, setTop] = useState(36);
  const [right, setRight] = useState(36);
  const [bottom, setBottom] = useState(36);
  const [left, setLeft] = useState(36);
  const [pageRange, setPageRange] = useState("all");
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [statusMessage, setStatusMessage] = useState("");
  const fileInputRef = useRef<HTMLInputElement>(null);

  const handleFileChange = (e: ChangeEvent<HTMLInputElement>) => {
    if (e.target.files?.[0]) loadFile(e.target.files[0]);
  };
  const handleDrop = (e: DragEvent<HTMLDivElement>) => {
    e.preventDefault();
    if (e.dataTransfer.files?.[0]) loadFile(e.dataTransfer.files[0]);
  };
  const handleKeyDown = (e: KeyboardEvent<HTMLDivElement>) => {
    if (e.key === "Enter" || e.key === " ") {
      e.preventDefault();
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
      const first = pdf.getPages()[0];
      if (first) {
        const { width, height } = first.getSize();
        setSampleSize({ w: Math.round(width), h: Math.round(height) });
      }
      setPageCount(pdf.getPageCount());
      setFile(f);
      setStatusMessage(`Loaded "${f.name}" — ${pdf.getPageCount()} pages.`);
    } catch {
      setError("Failed to read PDF. It may be corrupted.");
    }
  };

  const parseTargetPages = (input: string, total: number): Set<number> => {
    if (!input.trim() || input.trim().toLowerCase() === "all") {
      return new Set(Array.from({ length: total }, (_, i) => i));
    }
    const result = new Set<number>();
    for (const part of input.split(",").map((p) => p.trim()).filter(Boolean)) {
      if (part.includes("-")) {
        const [a, b] = part.split("-").map((s) => parseInt(s, 10));
        if (!isNaN(a!) && !isNaN(b!)) {
          for (let i = Math.max(1, a!); i <= Math.min(total, b!); i++) result.add(i - 1);
        }
      } else {
        const n = parseInt(part, 10);
        if (!isNaN(n) && n >= 1 && n <= total) result.add(n - 1);
      }
    }
    return result;
  };

  const handleCrop = async () => {
    if (!file) return;
    setLoading(true);
    setError(null);
    setStatusMessage("Cropping PDF pages in browser memory...");

    try {
      const srcBytes = await file.arrayBuffer();
      const pdf = await PDFDocument.load(srcBytes, { ignoreEncryption: true });
      const pages = pdf.getPages();
      const targets = parseTargetPages(pageRange, pages.length);

      if (targets.size === 0) {
        setError("No valid target pages. Enter 'all' or e.g. '1-3, 5'.");
        setLoading(false);
        return;
      }

      for (const idx of targets) {
        const page = pages[idx];
        if (!page) continue;
        const { x, y, width, height } = page.getMediaBox();

        const l = unit === "percent" ? (width * left) / 100 : left;
        const r = unit === "percent" ? (width * right) / 100 : right;
        const t = unit === "percent" ? (height * top) / 100 : top;
        const b = unit === "percent" ? (height * bottom) / 100 : bottom;

        const newW = Math.max(20, width - l - r);
        const newH = Math.max(20, height - t - b);

        page.setCropBox(x + l, y + b, newW, newH);
        page.setMediaBox(x + l, y + b, newW, newH);
      }

      const outBytes = await pdf.save();
      const baseName = file.name.replace(/\.pdf$/i, "");
      downloadBlob(
        new Blob([outBytes as unknown as BlobPart], { type: "application/pdf" }),
        `${baseName}_cropped.pdf`,
      );
      setStatusMessage(`Cropped ${targets.size} page(s) and downloaded.`);
    } catch (err) {
      setError(getErrorMessage(err, "Failed to crop PDF."));
    } finally {
      setLoading(false);
    }
  };

  const applyPreset = (val: number) => {
    setTop(val);
    setRight(val);
    setBottom(val);
    setLeft(val);
  };

  return (
    <div className="space-y-8">
      <ToolHeader
        icon={Crop}
        eyebrow="PDF Tool"
        title="Crop PDF"
        description="Trim margins or whitespace from all or selected pages of your PDF. Set margins in points or percentages. Runs locally in browser memory."
      />

      {error && <InlineError message={error} onDismiss={() => setError(null)} />}

      {!file ? (
        <UploadPanel
          inputRef={fileInputRef}
          accept=".pdf,application/pdf"
          label="Drop your PDF here or click to browse"
          description="Single PDF file. Crop box and media box are adjusted locally."
          ariaLabel="Upload PDF file to crop"
          onFileChange={handleFileChange}
          onDrop={handleDrop}
          onKeyDown={handleKeyDown}
          icon={Crop}
        />
      ) : (
        <section className="space-y-5" aria-label="Crop configuration">
          <div className="flex items-center gap-3 rounded-lg border border-white/10 bg-zinc-900 p-4">
            <FileText className="size-8 shrink-0 text-emerald-300" aria-hidden="true" />
            <div className="min-w-0 flex-1">
              <p className="truncate text-sm font-semibold text-white">{file.name}</p>
              <p className="font-mono text-xs text-zinc-400">
                {formatFileSize(file.size)} · {pageCount} pages
                {sampleSize && ` · Page 1: ${sampleSize.w} × ${sampleSize.h} pt`}
              </p>
            </div>
            <button
              type="button"
              onClick={() => { setFile(null); setPageCount(0); setSampleSize(null); }}
              className="inline-flex size-9 items-center justify-center rounded-md border border-white/10 bg-zinc-950 text-red-300 hover:bg-red-950"
              aria-label="Remove file"
            >
              <Trash2 className="size-4" aria-hidden="true" />
            </button>
          </div>

          <SegmentedControl
            legend="Margin Unit"
            name="crop-unit"
            value={unit}
            options={unitOptions}
            onChange={(next) => {
              setUnit(next);
              applyPreset(next === "percent" ? 5 : 36);
            }}
            disabled={loading}
            columns="two"
          />

          <div className="space-y-3 rounded-lg border border-white/10 bg-zinc-900 p-5">
            <div className="flex flex-wrap items-center justify-between gap-2">
              <p className="text-sm font-semibold text-white">Trim Margins ({unit})</p>
              <div className="flex flex-wrap gap-2">
                {(unit === "pt" ? [18, 36, 54, 72] : [5, 10, 15, 20]).map((val) => (
                  <button
                    key={val}
                    type="button"
                    onClick={() => applyPreset(val)}
                    className="rounded border border-white/10 bg-zinc-950 px-2.5 py-1 text-xs font-semibold text-zinc-300 hover:bg-zinc-800 hover:text-white"
                  >
                    Uniform {val}{unit === "percent" ? "%" : "pt"}
                  </button>
                ))}
              </div>
            </div>

            <div className="grid gap-4 sm:grid-cols-4">
              {[
                { label: "Top", val: top, set: setTop },
                { label: "Right", val: right, set: setRight },
                { label: "Bottom", val: bottom, set: setBottom },
                { label: "Left", val: left, set: setLeft },
              ].map((side) => (
                <div key={side.label} className="space-y-1.5">
                  <label htmlFor={`crop-${side.label}`} className="text-xs font-semibold uppercase text-zinc-400">
                    {side.label}
                  </label>
                  <input
                    id={`crop-${side.label}`}
                    type="number"
                    min={0}
                    max={unit === "percent" ? 45 : 500}
                    value={side.val}
                    onChange={(e) => side.set(Math.max(0, parseInt(e.target.value, 10) || 0))}
                    disabled={loading}
                    className="w-full rounded-lg border border-white/10 bg-zinc-950 px-3 py-2.5 text-sm text-white focus:border-emerald-500 focus:outline-none"
                  />
                </div>
              ))}
            </div>
          </div>

          <div className="space-y-2">
            <label htmlFor="crop-pages" className="text-sm font-semibold text-white">
              Target Pages
            </label>
            <input
              id="crop-pages"
              type="text"
              value={pageRange}
              onChange={(e) => setPageRange(e.target.value)}
              placeholder="all (or e.g. 1-3, 5)"
              disabled={loading}
              className="w-full rounded-lg border border-white/10 bg-zinc-950 px-4 py-3 text-sm text-white placeholder-zinc-500 focus:border-emerald-500 focus:outline-none"
            />
            <p className="text-xs text-zinc-400">Enter &quot;all&quot; or comma-separated page numbers / ranges.</p>
          </div>

          <ActionPanel
            summary={<>Trim: <span className="font-mono text-emerald-300">T:{top} R:{right} B:{bottom} L:{left} {unit}</span></>}
            detail="Crop box and media box are updated directly in browser memory."
          >
            <button
              type="button"
              onClick={handleCrop}
              disabled={loading}
              className="inline-flex w-full items-center justify-center gap-2 rounded-lg bg-emerald-600 px-5 py-3 text-sm font-semibold text-white transition-colors hover:bg-emerald-500 disabled:cursor-not-allowed disabled:bg-zinc-700 disabled:text-zinc-400"
            >
              {loading ? (
                <><Loader2 className="size-4 animate-spin" aria-hidden="true" /><span>Cropping...</span></>
              ) : (
                <><Download className="size-4" aria-hidden="true" /><span>Crop & Download</span></>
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
