"use client";

import {
  useRef,
  useState,
  type ChangeEvent,
  type DragEvent,
  type KeyboardEvent,
} from "react";
import { PDFDocument, degrees } from "pdf-lib";
import {
  ArrowDown,
  ArrowUp,
  Copy,
  Download,
  FileText,
  Layers,
  Loader2,
  RotateCw,
  Trash2,
} from "lucide-react";
import {
  ActionPanel,
  InlineError,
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

interface PageItem {
  id: string;
  originalIndex: number; // 0-based index in source PDF
  rotation: number;      // additional rotation in degrees (0, 90, 180, 270)
  width: number;
  height: number;
  selected: boolean;
}

export default function PdfOrganizer() {
  const [file, setFile] = useState<File | null>(null);
  const [pages, setPages] = useState<PageItem[]>([]);
  const [draggedIndex, setDraggedIndex] = useState<number | null>(null);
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
      const pdfPages = pdf.getPages();
      const items: PageItem[] = pdfPages.map((p, idx) => {
        const { width, height } = p.getSize();
        return {
          id: createFileId(),
          originalIndex: idx,
          rotation: 0,
          width: Math.round(width),
          height: Math.round(height),
          selected: false,
        };
      });
      setFile(f);
      setPages(items);
      setStatusMessage(`Loaded "${f.name}" — ${items.length} pages.`);
    } catch {
      setError("Failed to read PDF. It may be corrupted.");
    }
  };

  const movePage = (index: number, direction: "up" | "down") => {
    const target = direction === "up" ? index - 1 : index + 1;
    if (target < 0 || target >= pages.length) return;
    const updated = [...pages];
    const [moved] = updated.splice(index, 1);
    updated.splice(target, 0, moved!);
    setPages(updated);
  };

  const rotatePage = (id: string) => {
    setPages((prev) =>
      prev.map((p) => (p.id === id ? { ...p, rotation: (p.rotation + 90) % 360 } : p)),
    );
  };

  const duplicatePage = (index: number) => {
    const target = pages[index];
    if (!target) return;
    const copy: PageItem = { ...target, id: createFileId(), selected: false };
    const updated = [...pages];
    updated.splice(index + 1, 0, copy);
    setPages(updated);
    setStatusMessage(`Duplicated original page ${target.originalIndex + 1}.`);
  };

  const removePage = (id: string) => {
    if (pages.length <= 1) {
      setError("A PDF must have at least 1 page.");
      return;
    }
    setPages((prev) => prev.filter((p) => p.id !== id));
  };

  const toggleSelect = (id: string) => {
    setPages((prev) =>
      prev.map((p) => (p.id === id ? { ...p, selected: !p.selected } : p)),
    );
  };

  const reverseOrder = () => {
    setPages((prev) => [...prev].reverse());
    setStatusMessage("Page order reversed.");
  };

  const handleSortDragStart = (index: number) => setDraggedIndex(index);
  const handleSortDragOver = (e: DragEvent<HTMLDivElement>, index: number) => {
    e.preventDefault();
    if (draggedIndex === null || draggedIndex === index) return;
    const updated = [...pages];
    const [dragged] = updated.splice(draggedIndex, 1);
    updated.splice(index, 0, dragged!);
    setDraggedIndex(index);
    setPages(updated);
  };
  const handleSortDragEnd = () => setDraggedIndex(null);

  const exportPages = async (onlySelected: boolean) => {
    if (!file) return;
    const targetPages = onlySelected ? pages.filter((p) => p.selected) : pages;
    if (targetPages.length === 0) {
      setError("Select at least one page to extract.");
      return;
    }

    setLoading(true);
    setError(null);
    setStatusMessage("Building organized PDF in browser memory...");

    try {
      const srcBytes = await file.arrayBuffer();
      const srcPdf = await PDFDocument.load(srcBytes, { ignoreEncryption: true });
      const outPdf = await PDFDocument.create();

      for (const item of targetPages) {
        const [copied] = await outPdf.copyPages(srcPdf, [item.originalIndex]);
        if (copied) {
          if (item.rotation !== 0) {
            const current = copied.getRotation().angle;
            copied.setRotation(degrees((current + item.rotation) % 360));
          }
          outPdf.addPage(copied);
        }
      }

      const outBytes = await outPdf.save();
      const baseName = file.name.replace(/\.pdf$/i, "");
      const suffix = onlySelected ? "extracted" : "organized";
      downloadBlob(
        new Blob([outBytes as unknown as BlobPart], { type: "application/pdf" }),
        `${baseName}_${suffix}.pdf`,
      );
      setStatusMessage(`Exported ${targetPages.length} page(s) as ${baseName}_${suffix}.pdf.`);
    } catch (err) {
      setError(getErrorMessage(err, "Failed to organize PDF."));
    } finally {
      setLoading(false);
    }
  };

  const selectedCount = pages.filter((p) => p.selected).length;

  return (
    <div className="space-y-8">
      <ToolHeader
        icon={Layers}
        eyebrow="PDF Tool"
        title="Organize, Remove & Extract Pages"
        description="Reorder pages by dragging, delete unwanted pages, duplicate or rotate individual pages, or extract selected pages into a new PDF. 100% browser-based."
      />

      {error && <InlineError message={error} onDismiss={() => setError(null)} />}

      {!file ? (
        <UploadPanel
          inputRef={fileInputRef}
          accept=".pdf,application/pdf"
          label="Drop your PDF here or click to browse"
          description="Single PDF file. Rearrange, delete, rotate, or extract pages locally."
          ariaLabel="Upload PDF file to organize pages"
          onFileChange={handleFileChange}
          onDrop={handleDrop}
          onKeyDown={handleKeyDown}
          icon={Layers}
        />
      ) : (
        <section className="space-y-5" aria-label="Page organizer">
          <div className="flex flex-wrap items-center gap-3 rounded-lg border border-white/10 bg-zinc-900 p-4">
            <FileText className="size-7 shrink-0 text-emerald-300" aria-hidden="true" />
            <div className="min-w-0 flex-1">
              <p className="truncate text-sm font-semibold text-white">{file.name}</p>
              <p className="font-mono text-xs text-zinc-400">
                {formatFileSize(file.size)} · {pages.length} pages in queue
                {selectedCount > 0 && ` · ${selectedCount} selected`}
              </p>
            </div>
            <div className="flex items-center gap-2">
              <button
                type="button"
                onClick={reverseOrder}
                disabled={loading}
                className="rounded-md border border-white/10 bg-zinc-950 px-3 py-1.5 text-xs font-semibold text-zinc-300 hover:bg-zinc-800 hover:text-white"
              >
                Reverse Order
              </button>
              <button
                type="button"
                onClick={() => { setFile(null); setPages([]); setStatusMessage(""); }}
                className="inline-flex size-9 items-center justify-center rounded-md border border-white/10 bg-zinc-950 text-red-300 hover:bg-red-950"
                aria-label="Remove PDF"
              >
                <Trash2 className="size-4" aria-hidden="true" />
              </button>
            </div>
          </div>

          <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-3">
            {pages.map((page, index) => (
              <div
                key={page.id}
                draggable
                onDragStart={() => handleSortDragStart(index)}
                onDragOver={(e) => handleSortDragOver(e, index)}
                onDragEnd={handleSortDragEnd}
                className={cn(
                  "flex flex-col justify-between gap-3 rounded-lg border bg-zinc-900 p-4 transition-colors",
                  page.selected
                    ? "border-emerald-500 bg-emerald-950/30"
                    : "border-white/10 hover:border-zinc-600",
                  draggedIndex === index && "opacity-60 border-dashed border-emerald-400",
                )}
              >
                <div className="flex items-start justify-between gap-3">
                  <label className="flex cursor-pointer items-center gap-2.5">
                    <input
                      type="checkbox"
                      checked={page.selected}
                      onChange={() => toggleSelect(page.id)}
                      className="size-4 rounded accent-emerald-500"
                    />
                    <div>
                      <p className="text-sm font-semibold text-white">
                        Position #{index + 1}
                      </p>
                      <p className="font-mono text-xs text-zinc-400">
                        Original p.{page.originalIndex + 1} · {page.width}×{page.height}pt
                        {page.rotation > 0 && ` · +${page.rotation}°`}
                      </p>
                    </div>
                  </label>
                </div>

                <div className="flex items-center justify-between gap-1 border-t border-white/10 pt-3">
                  <div className="flex items-center gap-1">
                    <button
                      type="button"
                      onClick={() => movePage(index, "up")}
                      disabled={index === 0 || loading}
                      title="Move earlier"
                      aria-label={`Move page ${index + 1} up`}
                      className="inline-flex size-8 items-center justify-center rounded border border-white/10 bg-zinc-950 text-zinc-300 hover:bg-zinc-800 hover:text-white disabled:opacity-30"
                    >
                      <ArrowUp className="size-3.5" aria-hidden="true" />
                    </button>
                    <button
                      type="button"
                      onClick={() => movePage(index, "down")}
                      disabled={index === pages.length - 1 || loading}
                      title="Move later"
                      aria-label={`Move page ${index + 1} down`}
                      className="inline-flex size-8 items-center justify-center rounded border border-white/10 bg-zinc-950 text-zinc-300 hover:bg-zinc-800 hover:text-white disabled:opacity-30"
                    >
                      <ArrowDown className="size-3.5" aria-hidden="true" />
                    </button>
                  </div>

                  <div className="flex items-center gap-1">
                    <button
                      type="button"
                      onClick={() => rotatePage(page.id)}
                      disabled={loading}
                      title="Rotate 90°"
                      aria-label={`Rotate page ${index + 1}`}
                      className="inline-flex size-8 items-center justify-center rounded border border-white/10 bg-zinc-950 text-zinc-300 hover:bg-zinc-800 hover:text-white"
                    >
                      <RotateCw className="size-3.5" aria-hidden="true" />
                    </button>
                    <button
                      type="button"
                      onClick={() => duplicatePage(index)}
                      disabled={loading}
                      title="Duplicate page"
                      aria-label={`Duplicate page ${index + 1}`}
                      className="inline-flex size-8 items-center justify-center rounded border border-white/10 bg-zinc-950 text-zinc-300 hover:bg-zinc-800 hover:text-white"
                    >
                      <Copy className="size-3.5" aria-hidden="true" />
                    </button>
                    <button
                      type="button"
                      onClick={() => removePage(page.id)}
                      disabled={loading || pages.length <= 1}
                      title="Delete page"
                      aria-label={`Delete page ${index + 1}`}
                      className="inline-flex size-8 items-center justify-center rounded border border-white/10 bg-zinc-950 text-red-300 hover:bg-red-950 disabled:opacity-30"
                    >
                      <Trash2 className="size-3.5" aria-hidden="true" />
                    </button>
                  </div>
                </div>
              </div>
            ))}
          </div>

          <ActionPanel
            summary={<>Output: <span className="font-mono text-emerald-300">{pages.length} pages</span></>}
            detail="Save all pages in current order, or extract only checked pages."
          >
            {selectedCount > 0 && (
              <button
                type="button"
                onClick={() => exportPages(true)}
                disabled={loading}
                className="inline-flex items-center justify-center gap-2 rounded-lg border border-emerald-500/40 bg-emerald-950 px-4 py-3 text-sm font-semibold text-emerald-200 transition-colors hover:bg-emerald-900 disabled:opacity-50"
              >
                <Download className="size-4" aria-hidden="true" />
                <span>Extract Selected ({selectedCount})</span>
              </button>
            )}
            <button
              type="button"
              onClick={() => exportPages(false)}
              disabled={loading}
              className="inline-flex items-center justify-center gap-2 rounded-lg bg-emerald-600 px-5 py-3 text-sm font-semibold text-white transition-colors hover:bg-emerald-500 disabled:cursor-not-allowed disabled:bg-zinc-700 disabled:text-zinc-400"
            >
              {loading ? (
                <><Loader2 className="size-4 animate-spin" aria-hidden="true" /><span>Saving...</span></>
              ) : (
                <><Download className="size-4" aria-hidden="true" /><span>Save Organized PDF ({pages.length})</span></>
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
