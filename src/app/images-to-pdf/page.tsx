"use client";

import {
  useRef,
  useState,
  type ChangeEvent,
  type DragEvent,
  type KeyboardEvent,
} from "react";
import { PDFDocument, PageSizes } from "pdf-lib";
import {
  ArrowDown,
  ArrowUp,
  Download,
  FileImage,
  Loader2,
  Trash2,
} from "lucide-react";
import {
  ActionPanel,
  InlineError,
  QueueHeader,
  SegmentedControl,
  ToolHeader,
  UploadPanel,
} from "@/app/_components/tool-ui";
import {
  cn,
  createFileId,
  downloadBlob,
  formatFileSize,
  getErrorMessage,
} from "@/lib/utils";

interface ImageItem {
  id: string;
  file: File;
  name: string;
  size: number;
  previewUrl: string;
}

type PageSizeOption = "fit" | "a4" | "letter";
type OrientationOption = "auto" | "portrait" | "landscape";
type MarginOption = "none" | "small" | "large";

const pageSizeOptions = [
  { value: "fit" as PageSizeOption, label: "Fit Image", description: "Original dimensions" },
  { value: "a4" as PageSizeOption, label: "A4", description: "210 × 297 mm" },
  { value: "letter" as PageSizeOption, label: "US Letter", description: "8.5 × 11 in" },
];

const orientationOptions = [
  { value: "auto" as OrientationOption, label: "Auto", description: "Match image" },
  { value: "portrait" as OrientationOption, label: "Portrait", description: "Vertical" },
  { value: "landscape" as OrientationOption, label: "Landscape", description: "Horizontal" },
];

const marginOptions = [
  { value: "none" as MarginOption, label: "No Margin", description: "0 pt" },
  { value: "small" as MarginOption, label: "Small", description: "20 pt" },
  { value: "large" as MarginOption, label: "Large", description: "48 pt" },
];

const MARGIN_PT: Record<MarginOption, number> = {
  none: 0,
  small: 20,
  large: 48,
};

async function imageFileToPngOrJpgBytes(
  file: File,
): Promise<{ type: "jpg" | "png"; bytes: Uint8Array }> {
  const lower = file.name.toLowerCase();
  const isJpg = file.type === "image/jpeg" || lower.endsWith(".jpg") || lower.endsWith(".jpeg");
  const isPng = file.type === "image/png" || lower.endsWith(".png");

  if (isJpg) {
    return { type: "jpg", bytes: new Uint8Array(await file.arrayBuffer()) };
  }
  if (isPng) {
    return { type: "png", bytes: new Uint8Array(await file.arrayBuffer()) };
  }

  // Convert WEBP / GIF / BMP / SVG via Canvas to PNG
  const bitmapUrl = URL.createObjectURL(file);
  try {
    const img = new Image();
    await new Promise<void>((resolve, reject) => {
      img.onload = () => resolve();
      img.onerror = () => reject(new Error(`Failed to decode ${file.name}`));
      img.src = bitmapUrl;
    });
    const canvas = document.createElement("canvas");
    canvas.width = img.naturalWidth || img.width;
    canvas.height = img.naturalHeight || img.height;
    const ctx = canvas.getContext("2d");
    if (!ctx) throw new Error("Canvas context unavailable");
    ctx.drawImage(img, 0, 0);
    const pngBlob = await new Promise<Blob | null>((resolve) =>
      canvas.toBlob((b) => resolve(b), "image/png"),
    );
    if (!pngBlob) throw new Error(`Failed to convert ${file.name}`);
    return { type: "png", bytes: new Uint8Array(await pngBlob.arrayBuffer()) };
  } finally {
    URL.revokeObjectURL(bitmapUrl);
  }
}

export default function ImagesToPdf() {
  const [files, setFiles] = useState<ImageItem[]>([]);
  const [pageSize, setPageSize] = useState<PageSizeOption>("a4");
  const [orientation, setOrientation] = useState<OrientationOption>("auto");
  const [margin, setMargin] = useState<MarginOption>("small");
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [statusMessage, setStatusMessage] = useState("");
  const [draggedIndex, setDraggedIndex] = useState<number | null>(null);
  const fileInputRef = useRef<HTMLInputElement>(null);

  const handleFileChange = (event: ChangeEvent<HTMLInputElement>) => {
    if (event.target.files) addFiles(Array.from(event.target.files));
  };

  const handleDrop = (event: DragEvent<HTMLDivElement>) => {
    event.preventDefault();
    if (event.dataTransfer.files) addFiles(Array.from(event.dataTransfer.files));
  };

  const handleKeyDown = (event: KeyboardEvent<HTMLDivElement>) => {
    if (event.key === "Enter" || event.key === " ") {
      event.preventDefault();
      fileInputRef.current?.click();
    }
  };

  const addFiles = (newFiles: File[]) => {
    setError(null);
    const valid = newFiles.filter((f) => {
      const lower = f.name.toLowerCase();
      return (
        f.type.startsWith("image/") ||
        /\.(jpe?g|png|webp|gif|bmp|svg)$/.test(lower)
      );
    });

    if (valid.length !== newFiles.length) {
      setError("Only image files (JPG, PNG, WEBP, GIF, BMP, SVG) are supported.");
    }

    const items: ImageItem[] = valid.map((file) => ({
      id: createFileId(),
      file,
      name: file.name,
      size: file.size,
      previewUrl: URL.createObjectURL(file),
    }));

    setFiles((prev) => {
      const updated = [...prev, ...items];
      setStatusMessage(`${items.length} image(s) added. Total: ${updated.length}.`);
      return updated;
    });

    if (fileInputRef.current) fileInputRef.current.value = "";
  };

  const moveFile = (index: number, direction: "up" | "down") => {
    const newIndex = direction === "up" ? index - 1 : index + 1;
    if (newIndex < 0 || newIndex >= files.length) return;
    const updated = [...files];
    const [moved] = updated.splice(index, 1);
    updated.splice(newIndex, 0, moved!);
    setFiles(updated);
  };

  const deleteFile = (id: string) => {
    setFiles((prev) => {
      const target = prev.find((f) => f.id === id);
      if (target) URL.revokeObjectURL(target.previewUrl);
      return prev.filter((f) => f.id !== id);
    });
  };

  const clearAll = () => {
    files.forEach((f) => URL.revokeObjectURL(f.previewUrl));
    setFiles([]);
    setStatusMessage("Queue cleared.");
  };

  const handleSortDragStart = (index: number) => setDraggedIndex(index);
  const handleSortDragOver = (event: DragEvent<HTMLDivElement>, index: number) => {
    event.preventDefault();
    if (draggedIndex === null || draggedIndex === index) return;
    const updated = [...files];
    const [dragged] = updated.splice(draggedIndex, 1);
    updated.splice(index, 0, dragged!);
    setDraggedIndex(index);
    setFiles(updated);
  };
  const handleSortDragEnd = () => setDraggedIndex(null);

  const handleConvert = async () => {
    if (files.length === 0) return;
    setLoading(true);
    setError(null);
    setStatusMessage("Building PDF from images in browser memory...");

    try {
      const pdf = await PDFDocument.create();
      const marginPt = MARGIN_PT[margin];

      for (const item of files) {
        const decoded = await imageFileToPngOrJpgBytes(item.file);
        const embedded =
          decoded.type === "jpg"
            ? await pdf.embedJpg(decoded.bytes)
            : await pdf.embedPng(decoded.bytes);

        const imgW = embedded.width;
        const imgH = embedded.height;

        let pageW: number;
        let pageH: number;

        if (pageSize === "fit") {
          pageW = imgW + marginPt * 2;
          pageH = imgH + marginPt * 2;
        } else {
          const [baseW, baseH] = pageSize === "a4" ? PageSizes.A4 : PageSizes.Letter;
          const isLandscape =
            orientation === "landscape" ||
            (orientation === "auto" && imgW > imgH);
          pageW = isLandscape ? baseH : baseW;
          pageH = isLandscape ? baseW : baseH;
        }

        const page = pdf.addPage([pageW, pageH]);
        const availW = Math.max(10, pageW - marginPt * 2);
        const availH = Math.max(10, pageH - marginPt * 2);

        const scale = Math.min(availW / imgW, availH / imgH);
        const drawW = imgW * scale;
        const drawH = imgH * scale;
        const x = (pageW - drawW) / 2;
        const y = (pageH - drawH) / 2;

        page.drawImage(embedded, { x, y, width: drawW, height: drawH });
      }

      const outBytes = await pdf.save();
      downloadBlob(
        new Blob([outBytes as unknown as BlobPart], { type: "application/pdf" }),
        `images_to_pdf_${files.length}pages.pdf`,
      );
      setStatusMessage(`PDF created with ${files.length} page(s) and downloaded.`);
    } catch (err) {
      setError(getErrorMessage(err, "Failed to create PDF from images."));
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="space-y-8">
      <ToolHeader
        icon={FileImage}
        eyebrow="PDF Tool"
        title="Images to PDF"
        description="Convert JPG, PNG, WEBP, GIF, BMP, or SVG images into a single PDF document. Drag to reorder pages and customize size, orientation, and margins locally."
      />

      {error && <InlineError message={error} onDismiss={() => setError(null)} />}

      <UploadPanel
        inputRef={fileInputRef}
        accept="image/*,.jpg,.jpeg,.png,.webp,.gif,.bmp,.svg"
        label="Drop images here or click to browse"
        description="Supports JPG, PNG, WEBP, GIF, BMP, and SVG. Add multiple images to combine into one PDF."
        ariaLabel="Upload images to convert to PDF"
        onFileChange={handleFileChange}
        onDrop={handleDrop}
        onKeyDown={handleKeyDown}
        icon={FileImage}
      />

      {files.length > 0 && (
        <section className="space-y-6" aria-label="Images queue and PDF settings">
          <QueueHeader
            title={`Image Queue (${files.length})`}
            onClear={clearAll}
            disabled={loading}
          />

          <div className="space-y-3">
            {files.map((item, index) => (
              <div
                key={item.id}
                draggable
                onDragStart={() => handleSortDragStart(index)}
                onDragOver={(e) => handleSortDragOver(e, index)}
                onDragEnd={handleSortDragEnd}
                className={cn(
                  "grid gap-3 rounded-lg border border-white/10 bg-zinc-900 p-3 transition-colors sm:grid-cols-[minmax(0,1fr)_auto] sm:items-center",
                  draggedIndex === index
                    ? "border-dashed border-emerald-500 bg-emerald-950/40 opacity-70"
                    : "hover:border-zinc-600",
                )}
              >
                <div className="flex min-w-0 items-center gap-3">
                  <span className="flex size-8 shrink-0 items-center justify-center rounded-md border border-white/10 bg-zinc-950 font-mono text-xs font-semibold text-zinc-300">
                    {index + 1}
                  </span>
                  <img
                    src={item.previewUrl}
                    alt={item.name}
                    className="size-10 shrink-0 rounded border border-white/10 object-cover bg-zinc-950"
                  />
                  <div className="min-w-0">
                    <p className="truncate text-sm font-semibold text-white" title={item.name}>
                      {item.name}
                    </p>
                    <p className="font-mono text-xs text-zinc-400">
                      {formatFileSize(item.size)}
                    </p>
                  </div>
                </div>

                <div className="flex items-center gap-2 sm:justify-end">
                  <button
                    type="button"
                    onClick={() => moveFile(index, "up")}
                    disabled={index === 0 || loading}
                    aria-label={`Move ${item.name} up`}
                    className="inline-flex size-9 items-center justify-center rounded-md border border-white/10 bg-zinc-950 text-zinc-300 transition-colors hover:bg-zinc-800 hover:text-white disabled:opacity-40"
                  >
                    <ArrowUp className="size-4" aria-hidden="true" />
                  </button>
                  <button
                    type="button"
                    onClick={() => moveFile(index, "down")}
                    disabled={index === files.length - 1 || loading}
                    aria-label={`Move ${item.name} down`}
                    className="inline-flex size-9 items-center justify-center rounded-md border border-white/10 bg-zinc-950 text-zinc-300 transition-colors hover:bg-zinc-800 hover:text-white disabled:opacity-40"
                  >
                    <ArrowDown className="size-4" aria-hidden="true" />
                  </button>
                  <button
                    type="button"
                    onClick={() => deleteFile(item.id)}
                    disabled={loading}
                    aria-label={`Remove ${item.name}`}
                    className="inline-flex size-9 items-center justify-center rounded-md border border-white/10 bg-zinc-950 text-red-300 transition-colors hover:bg-red-950"
                  >
                    <Trash2 className="size-4" aria-hidden="true" />
                  </button>
                </div>
              </div>
            ))}
          </div>

          <div className="grid gap-5 lg:grid-cols-3">
            <SegmentedControl
              legend="Page Size"
              name="page-size"
              value={pageSize}
              options={pageSizeOptions}
              onChange={setPageSize}
              disabled={loading}
              columns="three"
            />
            <SegmentedControl
              legend="Orientation"
              name="orientation"
              value={orientation}
              options={orientationOptions}
              onChange={setOrientation}
              disabled={loading || pageSize === "fit"}
              columns="three"
            />
            <SegmentedControl
              legend="Margin"
              name="margin"
              value={margin}
              options={marginOptions}
              onChange={setMargin}
              disabled={loading}
              columns="three"
            />
          </div>

          <ActionPanel
            summary={<>Ready to create <span className="font-mono text-emerald-300">{files.length}-page PDF</span></>}
            detail={`Page: ${pageSize.toUpperCase()} · Orientation: ${pageSize === "fit" ? "fit" : orientation} · Margin: ${margin}`}
          >
            <button
              type="button"
              onClick={handleConvert}
              disabled={loading || files.length === 0}
              className="inline-flex w-full items-center justify-center gap-2 rounded-lg bg-emerald-600 px-5 py-3 text-sm font-semibold text-white transition-colors hover:bg-emerald-500 disabled:cursor-not-allowed disabled:bg-zinc-700 disabled:text-zinc-400"
            >
              {loading ? (
                <><Loader2 className="size-4 animate-spin" aria-hidden="true" /><span>Creating PDF...</span></>
              ) : (
                <><Download className="size-4" aria-hidden="true" /><span>Convert to PDF ({files.length})</span></>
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
