"use client";

import {
  useRef,
  useState,
  type ChangeEvent,
  type DragEvent,
  type KeyboardEvent,
} from "react";
import { PDFDocument, rgb, StandardFonts, degrees } from "pdf-lib";
import { Stamp, FileText, Download, Loader2, Trash2 } from "lucide-react";
import {
  ActionPanel,
  InlineError,
  SegmentedControl,
  ToolHeader,
  UploadPanel,
} from "@/app/_components/tool-ui";
import { downloadBlob, formatFileSize, getErrorMessage } from "@/lib/utils";

type WatermarkPosition = "center" | "diagonal" | "top" | "bottom";
type WatermarkColor = "gray" | "red" | "blue" | "green";

const positionOptions = [
  { value: "diagonal" as WatermarkPosition, label: "Diagonal", description: "Across page" },
  { value: "center" as WatermarkPosition, label: "Center", description: "Middle of page" },
  { value: "top" as WatermarkPosition, label: "Top", description: "Upper area" },
  { value: "bottom" as WatermarkPosition, label: "Bottom", description: "Lower area" },
];

const colorOptions = [
  { value: "gray" as WatermarkColor, label: "Gray", description: "Neutral" },
  { value: "red" as WatermarkColor, label: "Red", description: "Warning" },
  { value: "blue" as WatermarkColor, label: "Blue", description: "Informational" },
  { value: "green" as WatermarkColor, label: "Green", description: "Approved" },
];

const colorMap: Record<WatermarkColor, [number, number, number]> = {
  gray: [0.5, 0.5, 0.5],
  red: [0.8, 0.1, 0.1],
  blue: [0.1, 0.3, 0.8],
  green: [0.1, 0.6, 0.2],
};

export default function PdfWatermark() {
  const [file, setFile] = useState<File | null>(null);
  const [pageCount, setPageCount] = useState(0);
  const [watermarkText, setWatermarkText] = useState("CONFIDENTIAL");
  const [position, setPosition] = useState<WatermarkPosition>("diagonal");
  const [color, setColor] = useState<WatermarkColor>("gray");
  const [opacity, setOpacity] = useState(30);
  const [fontSize, setFontSize] = useState(48);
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

  const handleWatermark = async () => {
    if (!file) return;
    if (!watermarkText.trim()) {
      setError("Please enter watermark text.");
      return;
    }

    setLoading(true);
    setError(null);
    setStatusMessage("Adding watermark in browser memory...");

    try {
      const srcBytes = await file.arrayBuffer();
      const pdf = await PDFDocument.load(srcBytes, { ignoreEncryption: true });
      const font = await pdf.embedFont(StandardFonts.HelveticaBold);
      const [r, g, b] = colorMap[color];
      const alpha = opacity / 100;
      const pages = pdf.getPages();

      for (const page of pages) {
        const { width, height } = page.getSize();
        const textWidth = font.widthOfTextAtSize(watermarkText, fontSize);
        const textHeight = font.heightAtSize(fontSize);

        let x: number;
        let y: number;
        let rotate = 0;

        if (position === "diagonal") {
          x = width / 2 - textWidth / 2;
          y = height / 2 - textHeight / 2;
          rotate = 45;
        } else if (position === "center") {
          x = width / 2 - textWidth / 2;
          y = height / 2 - textHeight / 2;
        } else if (position === "top") {
          x = width / 2 - textWidth / 2;
          y = height - textHeight - 40;
        } else {
          x = width / 2 - textWidth / 2;
          y = 30;
        }

        page.drawText(watermarkText, {
          x,
          y,
          size: fontSize,
          font,
          color: rgb(r, g, b),
          opacity: alpha,
          rotate: degrees(rotate),
        });
      }

      const outBytes = await pdf.save();
      const baseName = file.name.replace(/\.pdf$/i, "");
      downloadBlob(new Blob([outBytes as unknown as BlobPart], { type: "application/pdf" }), `${baseName}_watermarked.pdf`);
      setStatusMessage(`Watermark added to ${pages.length} pages and downloaded.`);
    } catch (err) {
      setError(getErrorMessage(err, "Failed to add watermark. Please try another file."));
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="space-y-8">
      <ToolHeader
        icon={Stamp}
        eyebrow="PDF Tool"
        title="PDF Watermark"
        description="Stamp custom text onto every page of your PDF — CONFIDENTIAL, DRAFT, or any label. Adjust position, color, opacity, and size. 100% client-side."
      />

      {error && <InlineError message={error} onDismiss={() => setError(null)} />}

      {!file ? (
        <UploadPanel
          inputRef={fileInputRef}
          accept=".pdf,application/pdf"
          label="Drop your PDF here or click to browse"
          description="Single PDF file. Watermark is drawn directly on each page."
          ariaLabel="Upload PDF file for watermarking"
          onFileChange={handleFileChange}
          onDrop={handleDrop}
          onKeyDown={handleKeyDown}
          icon={Stamp}
        />
      ) : (
        <section className="space-y-5" aria-label="Watermark configuration">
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

          <div className="space-y-2">
            <label htmlFor="watermark-text" className="text-sm font-semibold text-white">Watermark Text</label>
            <input
              id="watermark-text"
              type="text"
              value={watermarkText}
              onChange={(e) => setWatermarkText(e.target.value)}
              placeholder="e.g. CONFIDENTIAL"
              maxLength={60}
              disabled={loading}
              className="w-full rounded-lg border border-white/10 bg-zinc-950 px-4 py-3 text-sm text-white placeholder-zinc-500 focus:border-emerald-500 focus:outline-none disabled:opacity-50"
            />
          </div>

          <SegmentedControl
            legend="Position"
            name="watermark-position"
            value={position}
            options={positionOptions}
            onChange={setPosition}
            disabled={loading}
            columns="four"
          />

          <SegmentedControl
            legend="Color"
            name="watermark-color"
            value={color}
            options={colorOptions}
            onChange={setColor}
            disabled={loading}
            columns="four"
          />

          <div className="grid gap-5 sm:grid-cols-2">
            <div className="space-y-2">
              <label htmlFor="opacity-slider" className="flex items-center justify-between text-sm font-semibold text-white">
                <span>Opacity</span>
                <span className="font-mono text-emerald-300">{opacity}%</span>
              </label>
              <input
                id="opacity-slider"
                type="range"
                min={5}
                max={100}
                step={5}
                value={opacity}
                onChange={(e) => setOpacity(parseInt(e.target.value, 10))}
                disabled={loading}
                className="w-full accent-emerald-500 disabled:opacity-50"
              />
            </div>

            <div className="space-y-2">
              <label htmlFor="font-size" className="flex items-center justify-between text-sm font-semibold text-white">
                <span>Font Size</span>
                <span className="font-mono text-emerald-300">{fontSize}pt</span>
              </label>
              <input
                id="font-size"
                type="range"
                min={12}
                max={120}
                step={4}
                value={fontSize}
                onChange={(e) => setFontSize(parseInt(e.target.value, 10))}
                disabled={loading}
                className="w-full accent-emerald-500 disabled:opacity-50"
              />
            </div>
          </div>

          <ActionPanel
            summary={<>Watermark: <span className="font-mono text-emerald-300">&quot;{watermarkText}&quot;</span></>}
            detail={`${position} · ${color} · ${opacity}% opacity · ${fontSize}pt`}
          >
            <button
              type="button"
              onClick={handleWatermark}
              disabled={loading || !watermarkText.trim()}
              className="inline-flex w-full items-center justify-center gap-2 rounded-lg bg-emerald-600 px-5 py-3 text-sm font-semibold text-white transition-colors hover:bg-emerald-500 disabled:cursor-not-allowed disabled:bg-zinc-700 disabled:text-zinc-400"
            >
              {loading ? (
                <><Loader2 className="size-4 animate-spin" aria-hidden="true" /><span>Adding watermark...</span></>
              ) : (
                <><Download className="size-4" aria-hidden="true" /><span>Apply & Download</span></>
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
