"use client";

import {
  useRef,
  useState,
  type ChangeEvent,
  type DragEvent,
  type KeyboardEvent,
} from "react";
import { PDFDocument, rgb, StandardFonts } from "pdf-lib";
import {
  Download,
  Edit3,
  FileText,
  Highlighter,
  Loader2,
  Plus,
  Stamp,
  Trash2,
  Type,
} from "lucide-react";
import {
  ActionPanel,
  InlineError,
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

type AnnotationKind = "text" | "highlight" | "stamp";
type ColorChoice = "black" | "red" | "blue" | "green" | "yellow";

interface PdfAnnotation {
  id: string;
  kind: AnnotationKind;
  page: number;      // 1-based
  xPercent: number;  // 0..100 from left
  yPercent: number;  // 0..100 from bottom
  text?: string;
  fontSize?: number;
  widthPercent?: number;
  heightPercent?: number;
  color: ColorChoice;
}

const kindOptions = [
  { value: "text" as AnnotationKind, label: "Add Text", description: "Custom text note" },
  { value: "highlight" as AnnotationKind, label: "Highlight / Box", description: "Colored rectangle" },
  { value: "stamp" as AnnotationKind, label: "Stamp", description: "APPROVED / DRAFT" },
];

const RGB_MAP: Record<ColorChoice, [number, number, number]> = {
  black: [0.1, 0.1, 0.1],
  red: [0.82, 0.15, 0.15],
  blue: [0.12, 0.35, 0.85],
  green: [0.1, 0.6, 0.25],
  yellow: [0.98, 0.85, 0.15],
};

export default function PdfEditor() {
  const [file, setFile] = useState<File | null>(null);
  const [pageCount, setPageCount] = useState(0);
  const [annotations, setAnnotations] = useState<PdfAnnotation[]>([]);

  const [kind, setKind] = useState<AnnotationKind>("text");
  const [pageNum, setPageNum] = useState(1);
  const [xPercent, setXPercent] = useState(10);
  const [yPercent, setYPercent] = useState(85);
  const [text, setText] = useState("Approved for release");
  const [fontSize, setFontSize] = useState(14);
  const [widthPercent, setWidthPercent] = useState(30);
  const [heightPercent, setHeightPercent] = useState(5);
  const [color, setColor] = useState<ColorChoice>("red");
  const [stampLabel, setStampLabel] = useState("APPROVED");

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
      setPageCount(pdf.getPageCount());
      setFile(f);
      setAnnotations([]);
      setStatusMessage(`Loaded "${f.name}" — ${pdf.getPageCount()} pages.`);
    } catch {
      setError("Failed to read PDF. It may be corrupted.");
    }
  };

  const addAnnotation = () => {
    setError(null);
    const clampedPage = Math.min(Math.max(1, pageNum), pageCount || 1);

    if (kind === "text" && !text.trim()) {
      setError("Please enter text for the annotation.");
      return;
    }

    const item: PdfAnnotation = {
      id: createFileId(),
      kind,
      page: clampedPage,
      xPercent,
      yPercent,
      color,
      text: kind === "text" ? text.trim() : kind === "stamp" ? stampLabel : undefined,
      fontSize: kind === "text" ? fontSize : kind === "stamp" ? 20 : undefined,
      widthPercent: kind === "highlight" ? widthPercent : undefined,
      heightPercent: kind === "highlight" ? heightPercent : undefined,
    };

    setAnnotations((prev) => [...prev, item]);
    setStatusMessage(`Added ${kind} annotation on page ${clampedPage}.`);
  };

  const removeAnnotation = (id: string) => {
    setAnnotations((prev) => prev.filter((a) => a.id !== id));
  };

  const handleApplyAndDownload = async () => {
    if (!file || annotations.length === 0) return;
    setLoading(true);
    setError(null);
    setStatusMessage("Applying annotations to PDF in browser memory...");

    try {
      const srcBytes = await file.arrayBuffer();
      const pdf = await PDFDocument.load(srcBytes, { ignoreEncryption: true });
      const font = await pdf.embedFont(StandardFonts.Helvetica);
      const boldFont = await pdf.embedFont(StandardFonts.HelveticaBold);
      const pages = pdf.getPages();

      for (const ann of annotations) {
        const page = pages[ann.page - 1];
        if (!page) continue;
        const { width, height } = page.getSize();
        const x = (width * ann.xPercent) / 100;
        const y = (height * ann.yPercent) / 100;
        const [r, g, b] = RGB_MAP[ann.color];

        if (ann.kind === "text" && ann.text) {
          page.drawText(ann.text, {
            x,
            y,
            size: ann.fontSize || 14,
            font,
            color: rgb(r, g, b),
          });
        } else if (ann.kind === "highlight") {
          const w = (width * (ann.widthPercent || 30)) / 100;
          const h = (height * (ann.heightPercent || 5)) / 100;
          page.drawRectangle({
            x,
            y,
            width: w,
            height: h,
            color: rgb(r, g, b),
            opacity: ann.color === "yellow" ? 0.35 : 0.2,
            borderColor: rgb(r, g, b),
            borderWidth: 1,
          });
        } else if (ann.kind === "stamp" && ann.text) {
          const sz = ann.fontSize || 20;
          const tw = boldFont.widthOfTextAtSize(ann.text, sz);
          page.drawRectangle({
            x: x - 6,
            y: y - 5,
            width: tw + 12,
            height: sz + 10,
            borderColor: rgb(r, g, b),
            borderWidth: 2,
            opacity: 0.85,
          });
          page.drawText(ann.text, {
            x,
            y,
            size: sz,
            font: boldFont,
            color: rgb(r, g, b),
            opacity: 0.85,
          });
        }
      }

      const outBytes = await pdf.save();
      const baseName = file.name.replace(/\.pdf$/i, "");
      downloadBlob(
        new Blob([outBytes as unknown as BlobPart], { type: "application/pdf" }),
        `${baseName}_edited.pdf`,
      );
      setStatusMessage(`Applied ${annotations.length} annotation(s) and downloaded.`);
    } catch (err) {
      setError(getErrorMessage(err, "Failed to edit PDF."));
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="space-y-8">
      <ToolHeader
        icon={Edit3}
        eyebrow="PDF Tool"
        title="Edit & Annotate PDF"
        description="Add custom text notes, highlight boxes, and stamps (APPROVED, DRAFT, CONFIDENTIAL) onto any page of your PDF. Processed 100% in your browser."
      />

      {error && <InlineError message={error} onDismiss={() => setError(null)} />}

      {!file ? (
        <UploadPanel
          inputRef={fileInputRef}
          accept=".pdf,application/pdf"
          label="Drop your PDF here or click to browse"
          description="Single PDF file. Annotations are drawn locally in browser memory."
          ariaLabel="Upload PDF file for editing"
          onFileChange={handleFileChange}
          onDrop={handleDrop}
          onKeyDown={handleKeyDown}
          icon={Edit3}
        />
      ) : (
        <section className="space-y-6" aria-label="PDF annotation builder">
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
              onClick={() => { setFile(null); setPageCount(0); setAnnotations([]); }}
              className="inline-flex size-9 items-center justify-center rounded-md border border-white/10 bg-zinc-950 text-red-300 hover:bg-red-950"
              aria-label="Remove file"
            >
              <Trash2 className="size-4" aria-hidden="true" />
            </button>
          </div>

          <SegmentedControl
            legend="Annotation Type"
            name="ann-kind"
            value={kind}
            options={kindOptions}
            onChange={(next) => {
              setKind(next);
              if (next === "highlight") setColor("yellow");
              else if (next === "stamp") setColor("red");
              else setColor("black");
            }}
            disabled={loading}
            columns="three"
          />

          <div className="space-y-4 rounded-lg border border-white/10 bg-zinc-900 p-5">
            {kind === "text" && (
              <div className="grid gap-4 sm:grid-cols-[1fr_140px]">
                <div className="space-y-1.5">
                  <label htmlFor="ann-text" className="text-sm font-semibold text-white">Text Content</label>
                  <input
                    id="ann-text"
                    type="text"
                    value={text}
                    onChange={(e) => setText(e.target.value)}
                    placeholder="Enter text to place on page"
                    className="w-full rounded-lg border border-white/10 bg-zinc-950 px-4 py-2.5 text-sm text-white focus:border-emerald-500 focus:outline-none"
                  />
                </div>
                <div className="space-y-1.5">
                  <label htmlFor="ann-fsize" className="text-sm font-semibold text-white">Size (pt)</label>
                  <input
                    id="ann-fsize"
                    type="number"
                    min={6}
                    max={72}
                    value={fontSize}
                    onChange={(e) => setFontSize(Math.max(6, parseInt(e.target.value, 10) || 12))}
                    className="w-full rounded-lg border border-white/10 bg-zinc-950 px-3 py-2.5 text-sm text-white focus:border-emerald-500 focus:outline-none"
                  />
                </div>
              </div>
            )}

            {kind === "stamp" && (
              <div className="space-y-2">
                <label className="text-sm font-semibold text-white">Stamp Label</label>
                <div className="flex flex-wrap gap-2">
                  {["APPROVED", "DRAFT", "CONFIDENTIAL", "REVIEWED", "URGENT", "VOID"].map((lbl) => (
                    <button
                      key={lbl}
                      type="button"
                      onClick={() => setStampLabel(lbl)}
                      className={`rounded-md border px-3 py-1.5 text-xs font-bold ${
                        stampLabel === lbl
                          ? "border-emerald-500 bg-emerald-950 text-white"
                          : "border-white/10 bg-zinc-950 text-zinc-300 hover:bg-zinc-800"
                      }`}
                    >
                      {lbl}
                    </button>
                  ))}
                </div>
              </div>
            )}

            {kind === "highlight" && (
              <div className="grid gap-4 sm:grid-cols-2">
                <div className="space-y-1.5">
                  <label htmlFor="hl-w" className="text-xs font-semibold text-zinc-300">Box Width ({widthPercent}%)</label>
                  <input
                    id="hl-w"
                    type="range"
                    min={5}
                    max={95}
                    value={widthPercent}
                    onChange={(e) => setWidthPercent(parseInt(e.target.value, 10))}
                    className="w-full accent-emerald-500"
                  />
                </div>
                <div className="space-y-1.5">
                  <label htmlFor="hl-h" className="text-xs font-semibold text-zinc-300">Box Height ({heightPercent}%)</label>
                  <input
                    id="hl-h"
                    type="range"
                    min={1}
                    max={50}
                    value={heightPercent}
                    onChange={(e) => setHeightPercent(parseInt(e.target.value, 10))}
                    className="w-full accent-emerald-500"
                  />
                </div>
              </div>
            )}

            <div className="grid gap-4 sm:grid-cols-4">
              <div className="space-y-1.5">
                <label htmlFor="ann-page" className="text-xs font-semibold text-zinc-300">Page (1–{pageCount})</label>
                <input
                  id="ann-page"
                  type="number"
                  min={1}
                  max={pageCount}
                  value={pageNum}
                  onChange={(e) => setPageNum(Math.max(1, parseInt(e.target.value, 10) || 1))}
                  className="w-full rounded-lg border border-white/10 bg-zinc-950 px-3 py-2 text-sm text-white focus:border-emerald-500 focus:outline-none"
                />
              </div>

              <div className="space-y-1.5">
                <label htmlFor="ann-x" className="text-xs font-semibold text-zinc-300">X from Left ({xPercent}%)</label>
                <input
                  id="ann-x"
                  type="range"
                  min={0}
                  max={95}
                  value={xPercent}
                  onChange={(e) => setXPercent(parseInt(e.target.value, 10))}
                  className="w-full accent-emerald-500"
                />
              </div>

              <div className="space-y-1.5">
                <label htmlFor="ann-y" className="text-xs font-semibold text-zinc-300">Y from Bottom ({yPercent}%)</label>
                <input
                  id="ann-y"
                  type="range"
                  min={0}
                  max={95}
                  value={yPercent}
                  onChange={(e) => setYPercent(parseInt(e.target.value, 10))}
                  className="w-full accent-emerald-500"
                />
              </div>

              <div className="space-y-1.5">
                <label htmlFor="ann-color" className="text-xs font-semibold text-zinc-300">Color</label>
                <select
                  id="ann-color"
                  value={color}
                  onChange={(e) => setColor(e.target.value as ColorChoice)}
                  className="w-full rounded-lg border border-white/10 bg-zinc-950 px-3 py-2 text-sm text-white focus:border-emerald-500 focus:outline-none"
                >
                  <option value="black">Black</option>
                  <option value="red">Red</option>
                  <option value="blue">Blue</option>
                  <option value="green">Green</option>
                  <option value="yellow">Yellow</option>
                </select>
              </div>
            </div>

            <button
              type="button"
              onClick={addAnnotation}
              disabled={loading}
              className="inline-flex items-center gap-2 rounded-lg border border-emerald-500/40 bg-emerald-950 px-4 py-2.5 text-sm font-semibold text-emerald-200 transition-colors hover:bg-emerald-900"
            >
              <Plus className="size-4" aria-hidden="true" />
              <span>Add Annotation to Queue</span>
            </button>
          </div>

          {annotations.length > 0 && (
            <div className="space-y-3">
              <h2 className="text-xs font-semibold uppercase text-zinc-400">
                Queued Annotations ({annotations.length})
              </h2>
              <div className="space-y-2">
                {annotations.map((ann) => (
                  <div
                    key={ann.id}
                    className="flex items-center justify-between gap-3 rounded-lg border border-white/10 bg-zinc-900 px-4 py-3 text-sm"
                  >
                    <div className="flex items-center gap-3 min-w-0">
                      {ann.kind === "text" && <Type className="size-4 shrink-0 text-emerald-300" />}
                      {ann.kind === "highlight" && <Highlighter className="size-4 shrink-0 text-amber-300" />}
                      {ann.kind === "stamp" && <Stamp className="size-4 shrink-0 text-red-300" />}
                      <span className="truncate font-semibold text-white">
                        {ann.text || `Highlight (${ann.widthPercent}%×${ann.heightPercent}%)`}
                      </span>
                      <span className="font-mono text-xs text-zinc-400">
                        p.{ann.page} · ({ann.xPercent}%, {ann.yPercent}%) · {ann.color}
                      </span>
                    </div>
                    <button
                      type="button"
                      onClick={() => removeAnnotation(ann.id)}
                      className="text-red-300 hover:text-red-100"
                      aria-label="Remove annotation"
                    >
                      <Trash2 className="size-4" aria-hidden="true" />
                    </button>
                  </div>
                ))}
              </div>
            </div>
          )}

          <ActionPanel
            summary={<>Queued: <span className="font-mono text-emerald-300">{annotations.length} annotation(s)</span></>}
            detail="Add one or more annotations above, then apply and download."
          >
            <button
              type="button"
              onClick={handleApplyAndDownload}
              disabled={loading || annotations.length === 0}
              className="inline-flex w-full items-center justify-center gap-2 rounded-lg bg-emerald-600 px-5 py-3 text-sm font-semibold text-white transition-colors hover:bg-emerald-500 disabled:cursor-not-allowed disabled:bg-zinc-700 disabled:text-zinc-400"
            >
              {loading ? (
                <><Loader2 className="size-4 animate-spin" aria-hidden="true" /><span>Applying...</span></>
              ) : (
                <><Download className="size-4" aria-hidden="true" /><span>Apply & Download PDF</span></>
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
