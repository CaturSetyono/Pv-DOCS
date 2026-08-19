"use client";

import {
  useRef,
  useState,
  type ChangeEvent,
  type DragEvent,
  type KeyboardEvent,
} from "react";
import { PDFDocument } from "pdf-lib";
import {
  ArrowDown,
  ArrowUp,
  FileText,
  Loader2,
  ShieldAlert,
  Trash2,
} from "lucide-react";
import {
  ActionPanel,
  InlineError,
  QueueHeader,
  ToolHeader,
  UploadPanel,
} from "@/app/_components/tool-ui";
import {
  bytesToArrayBuffer,
  cn,
  createFileId,
  downloadBlob,
  formatFileSize,
} from "@/lib/utils";

interface PdfFile {
  id: string;
  file: File;
  name: string;
  size: number;
}

export default function PdfMerger() {
  const [files, setFiles] = useState<PdfFile[]>([]);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [statusMessage, setStatusMessage] = useState("");
  const [draggedIndex, setDraggedIndex] = useState<number | null>(null);
  const fileInputRef = useRef<HTMLInputElement>(null);

  const totalSizeBytes = files.reduce((sum, file) => sum + file.size, 0);
  const totalSizeMB = totalSizeBytes / (1024 * 1024);

  const handleFileChange = (event: ChangeEvent<HTMLInputElement>) => {
    if (event.target.files) {
      addFiles(Array.from(event.target.files));
    }
  };

  const handleDrop = (event: DragEvent<HTMLDivElement>) => {
    event.preventDefault();
    if (event.dataTransfer.files) {
      addFiles(Array.from(event.dataTransfer.files));
    }
  };

  const handleKeyDownDropzone = (event: KeyboardEvent<HTMLDivElement>) => {
    if (event.key === "Enter" || event.key === " ") {
      event.preventDefault();
      fileInputRef.current?.click();
    }
  };

  const addFiles = (newFiles: File[]) => {
    setError(null);

    const pdfs = newFiles.filter(
      (file) =>
        file.type === "application/pdf" || file.name.toLowerCase().endsWith(".pdf"),
    );

    if (pdfs.length !== newFiles.length) {
      setError("Only PDF files are supported in this tool.");
    }

    const formattedFiles: PdfFile[] = pdfs.map((file) => ({
      id: createFileId(),
      file,
      name: file.name,
      size: file.size,
    }));

    setFiles((previousFiles) => {
      const updatedFiles = [...previousFiles, ...formattedFiles];
      const fileLabel = formattedFiles.length === 1 ? "file" : "files";
      setStatusMessage(
        `${formattedFiles.length} PDF ${fileLabel} added. Queue total: ${updatedFiles.length}.`,
      );
      return updatedFiles;
    });

    if (fileInputRef.current) {
      fileInputRef.current.value = "";
    }
  };

  const moveFile = (index: number, direction: "up" | "down") => {
    const newIndex = direction === "up" ? index - 1 : index + 1;
    if (newIndex < 0 || newIndex >= files.length) return;

    const updatedFiles = [...files];
    const movedFile = updatedFiles[index];
    updatedFiles[index] = updatedFiles[newIndex];
    updatedFiles[newIndex] = movedFile;
    setFiles(updatedFiles);
    setStatusMessage(`Moved ${movedFile.name} ${direction}.`);
  };

  const deleteFile = (id: string) => {
    setFiles((previousFiles) => {
      const removedFile = previousFiles.find((file) => file.id === id);
      const updatedFiles = previousFiles.filter((file) => file.id !== id);

      if (removedFile) {
        setStatusMessage(`Removed ${removedFile.name}.`);
      }

      return updatedFiles;
    });
  };

  const handleSortDragStart = (index: number) => {
    setDraggedIndex(index);
  };

  const handleSortDragOver = (event: DragEvent<HTMLDivElement>, index: number) => {
    event.preventDefault();
    if (draggedIndex === null || draggedIndex === index) return;

    const updatedFiles = [...files];
    const draggedFile = updatedFiles[draggedIndex];
    updatedFiles.splice(draggedIndex, 1);
    updatedFiles.splice(index, 0, draggedFile);

    setDraggedIndex(index);
    setFiles(updatedFiles);
  };

  const handleSortDragEnd = () => {
    setDraggedIndex(null);
  };

  const handleMerge = async () => {
    if (files.length < 2) {
      setError("Please select at least 2 PDF files to merge.");
      return;
    }

    setLoading(true);
    setError(null);
    setStatusMessage("Merging PDF files in browser memory...");

    try {
      const mergedPdf = await PDFDocument.create();

      for (const pdfFile of files) {
        const fileBytes = await pdfFile.file.arrayBuffer();
        const pdf = await PDFDocument.load(fileBytes, { ignoreEncryption: true });
        const copiedPages = await mergedPdf.copyPages(pdf, pdf.getPageIndices());
        copiedPages.forEach((page) => mergedPdf.addPage(page));
      }

      const mergedPdfBytes = await mergedPdf.save();
      const blob = new Blob([bytesToArrayBuffer(mergedPdfBytes)], {
        type: "application/pdf",
      });

      downloadBlob(blob, `merged_${Date.now()}.pdf`);
      setStatusMessage("Merge successful. File download started.");
    } catch (mergeError: unknown) {
      console.error(mergeError);
      setError("Failed to merge PDFs. Verify that files are not encrypted or corrupted.");
      setStatusMessage("Merge failed.");
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="mx-auto max-w-5xl space-y-8">
      <div className="sr-only" aria-live="polite" aria-atomic="true">
        {statusMessage}
      </div>

      <ToolHeader
        icon={FileText}
        eyebrow="pdf-lib engine"
        title="PDF Merger"
        description="Select PDF documents, arrange their sequence, and merge them into one local download without sending file contents to a server."
      />

      {totalSizeMB > 100 && (
        <div
          role="alert"
          className="grid gap-3 rounded-lg border border-amber-500/30 bg-amber-950/60 p-4 text-sm text-amber-100 sm:grid-cols-[auto_minmax(0,1fr)]"
        >
          <ShieldAlert className="size-5 text-amber-300" aria-hidden="true" />
          <div className="space-y-1">
            <p className="font-semibold uppercase">Large queue warning</p>
            <p className="text-pretty text-zinc-300">
              Total payload exceeds 100 MB. Processing may consume substantial
              browser memory and slow down this tab.
            </p>
          </div>
        </div>
      )}

      <UploadPanel
        inputRef={fileInputRef}
        accept=".pdf"
        label="Drop PDF files here, or click to browse"
        description="Supports batch selection of local PDF files."
        activeLabel="Drop PDF files here!"
        activeDescription="Release to immediately add PDF documents to your merge queue."
        ariaLabel="Upload PDF documents. Click or press Enter to browse files."
        icon={FileText}
        onFileChange={handleFileChange}
        onDrop={handleDrop}
        onKeyDown={handleKeyDownDropzone}
      />

      {error && <InlineError message={error} onDismiss={() => setError(null)} />}

      {files.length > 0 && (
        <section aria-label="PDF Queue" className="space-y-5">
          <QueueHeader
            title={`Selected Files (${files.length})`}
            onClear={() => {
              setFiles([]);
              setStatusMessage("Queue cleared.");
            }}
          />

          <div className="space-y-3">
            {files.map((pdf, index) => (
              <div
                key={pdf.id}
                draggable
                onDragStart={() => handleSortDragStart(index)}
                onDragOver={(event) => handleSortDragOver(event, index)}
                onDragEnd={handleSortDragEnd}
                className={cn(
                  "grid gap-3 rounded-lg border border-white/10 bg-zinc-900 p-4 transition-colors sm:grid-cols-[minmax(0,1fr)_auto] sm:items-center",
                  draggedIndex === index
                    ? "border-dashed border-emerald-500 bg-emerald-950/40 opacity-70"
                    : "hover:border-zinc-600",
                )}
              >
                <div className="flex min-w-0 items-center gap-3">
                  <span className="flex size-8 shrink-0 items-center justify-center rounded-md border border-white/10 bg-zinc-950 font-mono text-xs font-semibold text-zinc-300">
                    {index + 1}
                  </span>
                  <FileText className="size-5 shrink-0 text-emerald-300" aria-hidden="true" />
                  <div className="min-w-0">
                    <p className="truncate text-sm font-semibold text-white" title={pdf.name}>
                      {pdf.name}
                    </p>
                    <p className="font-mono text-xs text-zinc-400">
                      {formatFileSize(pdf.size)}
                    </p>
                  </div>
                </div>

                <div className="flex items-center gap-2 sm:justify-end">
                  <button
                    type="button"
                    onClick={() => moveFile(index, "up")}
                    disabled={index === 0}
                    aria-label={`Move ${pdf.name} up`}
                    title="Move up"
                    className="inline-flex size-9 items-center justify-center rounded-md border border-white/10 bg-zinc-950 text-zinc-300 transition-colors hover:bg-zinc-800 hover:text-white disabled:cursor-not-allowed disabled:opacity-40"
                  >
                    <ArrowUp className="size-4" aria-hidden="true" />
                  </button>
                  <button
                    type="button"
                    onClick={() => moveFile(index, "down")}
                    disabled={index === files.length - 1}
                    aria-label={`Move ${pdf.name} down`}
                    title="Move down"
                    className="inline-flex size-9 items-center justify-center rounded-md border border-white/10 bg-zinc-950 text-zinc-300 transition-colors hover:bg-zinc-800 hover:text-white disabled:cursor-not-allowed disabled:opacity-40"
                  >
                    <ArrowDown className="size-4" aria-hidden="true" />
                  </button>
                  <button
                    type="button"
                    onClick={() => deleteFile(pdf.id)}
                    aria-label={`Remove ${pdf.name}`}
                    title="Remove"
                    className="inline-flex size-9 items-center justify-center rounded-md border border-white/10 bg-zinc-950 text-red-300 transition-colors hover:bg-red-950 hover:text-red-100"
                  >
                    <Trash2 className="size-4" aria-hidden="true" />
                  </button>
                </div>
              </div>
            ))}
          </div>

          <ActionPanel
            summary={
              <>
                Total payload:{" "}
                <span className="font-mono text-emerald-300">
                  {formatFileSize(totalSizeBytes, 2)}
                </span>
              </>
            }
            detail="All merges are executed in local browser memory."
          >
            <button
              type="button"
              onClick={handleMerge}
              disabled={loading || files.length < 2}
              className="inline-flex w-full items-center justify-center gap-2 rounded-lg bg-emerald-600 px-5 py-3 text-sm font-semibold text-white transition-colors hover:bg-emerald-500 disabled:cursor-not-allowed disabled:bg-zinc-700 disabled:text-zinc-400"
            >
              {loading ? (
                <>
                  <Loader2 className="size-4 animate-spin" aria-hidden="true" />
                  <span>Merging PDF...</span>
                </>
              ) : (
                <>
                  <FileText className="size-4" aria-hidden="true" />
                  <span>Merge PDFs ({files.length})</span>
                </>
              )}
            </button>
          </ActionPanel>
        </section>
      )}
    </div>
  );
}
