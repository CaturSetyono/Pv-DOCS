"use client";

import {
  useRef,
  useState,
  type ChangeEvent,
  type DragEvent,
  type KeyboardEvent,
} from "react";
import { PDFDocument, rgb, StandardFonts } from "pdf-lib";
import { Hash, FileText, Download, Loader2, Trash2 } from "lucide-react";
import {
  ActionPanel,
  InlineError,
  SegmentedControl,
  ToolHeader,
  UploadPanel,
} from "@/app/_components/tool-ui";
import { downloadBlob, formatFileSize, getErrorMessage } from "@/lib/utils";

type NumberPosition = "bottom-center" | "bottom-right" | "bottom-left" | "top-center";
type NumberFormat = "numeric" | "dashes" | "page-of";

const positionOptions = [
  { value: "bottom-center" as NumberPosition, label: "Bottom Center", description: "Standard" },
  { value: "bottom-right" as NumberPosition, label: "Bottom Right", description: "Classic" },
  { value: "bottom-left" as NumberPosition, label: "Bottom Left", description: "Alternate" },
  { value: "top-center" as NumberPosition, label: "Top Center", description: "Header style" },
];

const formatOptions = [
  { value: "numeric" as NumberFormat, label: "1, 2, 3", description: "Plain numbers" },
  { value: "dashes" as NumberFormat, label: "— 1 —", description: "With dashes" },
  { value: "page-of" as NumberFormat, label: "1 of N", description: "With total" },
];

export default function PdfPageNumbers() {
  const [file, setFile] = useState<File | null>(null);
  const [pageCount, setPageCount] = useState(0);
  const [position, setPosition] = useState<NumberPosition>("bottom-center");
  const [format, setFormat] = useState<NumberFormat>("numeric");
  const [startFrom, setStartFrom] = useState(1);
  const [fontSize, setFontSize] = useState(11);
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
      setError("Failed to read PDF. It may be corrupted.");
    }
  };

  const getLabel = (pageNum: number, totalPages: number): string => {
    const displayNum = pageNum + startFrom - 1;
    if (format === "numeric") return String(displayNum);
    if (format === "dashes") return `— ${displayNum} —`;
    return `${displayNum} of ${totalPages + startFrom - 1}`;
  };

  const handleAddNumbers = async () => {
    if (!file) return;
    setLoading(true);
    setError(null);
    setStatusMessage("Adding page numbers in browser memory...");

    try {
      const srcBytes = await file.arrayBuffer();
      const pdf = await PDFDocument.load(srcBytes, { ignoreEncryption: true });
      const font = await pdf.embedFont(StandardFonts.Helvetica);
      const pages = pdf.getPages();
      const total = pages.length;
      const margin = 24;

      for (let i = 0; i < total; i++) {
        const page = pages[i];
        const { width, height } = page.getSize();
        const label = getLabel(i + 1, total);
        const textWidth = font.widthOfTextAtSize(label, fontSize);

        let x: number;
        let y: number;

        if (position === "bottom-center") {
          x = width / 2 - textWidth / 2;
          y = margin;
        } else if (position === "bottom-right") {
          x = width - textWidth - margin;
          y = margin;
        } else if (position === "bottom-left") {
          x = margin;
          y = margin;
        } else {
          x = width / 2 - textWidth / 2;
          y = height - margin - fontSize;
        }

        page.drawText(label, {
          x,
          y,
          size: fontSize,
          font,
          color: rgb(0.3, 0.3, 0.3),
        });
      }

      const outBytes = await pdf.save();
      const baseName = file.name.replace(/\.pdf$/i, "");
      downloadBlob(new Blob([outBytes as unknown as BlobPart], { type: "application/pdf" }), `${baseName}_numbered.pdf`);
      setStatusMessage(`Page numbers added to ${total} pages and downloaded.`);
    } catch (err) {
      setError(getErrorMessage(err, "Failed to add page numbers. Please try another file."));
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="space-y-8">
      <ToolHeader
        icon={Hash}
        eyebrow="PDF Tool"
        title="Add Page Numbers"
        description="Add page numbers to every page of your PDF. Choose position, format, starting number, and font size. Runs entirely in your browser."
      />

      {error && <InlineError message={error} onDismiss={() => setError(null)} />}

      {!file ? (
        <UploadPanel
          inputRef={fileInputRef}
          accept=".pdf,application/pdf"
          label="Drop your PDF here or click to browse"
          description="Single PDF file. Page numbers are drawn directly on each page."
          ariaLabel="Upload PDF file for page numbering"
          onFileChange={handleFileChange}
          onDrop={handleDrop}
          onKeyDown={handleKeyDown}
          icon={Hash}
        />
      ) : (
        <section className="space-y-5" aria-label="Page numbers configuration">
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
            legend="Position"
            name="number-position"
            value={position}
            options={positionOptions}
            onChange={setPosition}
            disabled={loading}
            columns="four"
          />

          <SegmentedControl
            legend="Format"
            name="number-format"
            value={format}
            options={formatOptions}
            onChange={setFormat}
            disabled={loading}
            columns="three"
          />

          <div className="grid gap-5 sm:grid-cols-2">
            <div className="space-y-2">
              <label htmlFor="start-from" className="text-sm font-semibold text-white">Start numbering from</label>
              <input
                id="start-from"
                type="number"
                min={0}
                max={9999}
                value={startFrom}
                onChange={(e) => setStartFrom(Math.max(0, parseInt(e.target.value, 10) || 1))}
                disabled={loading}
                className="w-full rounded-lg border border-white/10 bg-zinc-950 px-4 py-3 text-sm text-white focus:border-emerald-500 focus:outline-none disabled:opacity-50"
              />
              <p className="text-xs text-zinc-400">First page will display this number.</p>
            </div>

            <div className="space-y-2">
              <label htmlFor="font-size-num" className="flex items-center justify-between text-sm font-semibold text-white">
                <span>Font Size</span>
                <span className="font-mono text-emerald-300">{fontSize}pt</span>
              </label>
              <input
                id="font-size-num"
                type="range"
                min={6}
                max={24}
                step={1}
                value={fontSize}
                onChange={(e) => setFontSize(parseInt(e.target.value, 10))}
                disabled={loading}
                className="w-full accent-emerald-500 disabled:opacity-50"
              />
            </div>
          </div>

          <div className="rounded-lg border border-white/10 bg-zinc-900 p-4 text-xs text-zinc-400">
            Preview: page 1 → <span className="font-mono text-white">{getLabel(1, pageCount)}</span>,
            {" "}page {pageCount} → <span className="font-mono text-white">{getLabel(pageCount, pageCount)}</span>
          </div>

          <ActionPanel
            summary={<>Format: <span className="font-mono text-emerald-300">{format}</span></>}
            detail={`${position} · start at ${startFrom} · ${fontSize}pt`}
          >
            <button
              type="button"
              onClick={handleAddNumbers}
              disabled={loading}
              className="inline-flex w-full items-center justify-center gap-2 rounded-lg bg-emerald-600 px-5 py-3 text-sm font-semibold text-white transition-colors hover:bg-emerald-500 disabled:cursor-not-allowed disabled:bg-zinc-700 disabled:text-zinc-400"
            >
              {loading ? (
                <><Loader2 className="size-4 animate-spin" aria-hidden="true" /><span>Adding numbers...</span></>
              ) : (
                <><Download className="size-4" aria-hidden="true" /><span>Add Numbers & Download</span></>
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
