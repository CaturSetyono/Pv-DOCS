"use client";

import {
  useRef,
  useState,
  type ChangeEvent,
  type DragEvent,
  type KeyboardEvent,
} from "react";
import { PDFDocument } from "pdf-lib";
import { Download, Eraser, FileSearch, FileText, Loader2, Trash2 } from "lucide-react";
import {
  ActionPanel,
  InlineError,
  ToolHeader,
  UploadPanel,
} from "@/app/_components/tool-ui";
import { downloadBlob, formatFileSize, getErrorMessage } from "@/lib/utils";

export default function PdfMetadata() {
  const [file, setFile] = useState<File | null>(null);
  const [pageCount, setPageCount] = useState(0);
  const [dimensions, setDimensions] = useState("");
  const [title, setTitle] = useState("");
  const [author, setAuthor] = useState("");
  const [subject, setSubject] = useState("");
  const [keywords, setKeywords] = useState("");
  const [creator, setCreator] = useState("");
  const [producer, setProducer] = useState("");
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
      setFile(f);
      setPageCount(pdf.getPageCount());
      const first = pdf.getPages()[0];
      if (first) {
        const { width, height } = first.getSize();
        setDimensions(`${Math.round(width)} × ${Math.round(height)} pt`);
      }

      setTitle(pdf.getTitle() ?? "");
      setAuthor(pdf.getAuthor() ?? "");
      setSubject(pdf.getSubject() ?? "");
      setKeywords(pdf.getKeywords() ?? "");
      setCreator(pdf.getCreator() ?? "");
      setProducer(pdf.getProducer() ?? "");
      setStatusMessage(`Loaded metadata for "${f.name}".`);
    } catch {
      setError("Failed to read PDF metadata.");
    }
  };

  const stripAllMetadata = () => {
    setTitle("");
    setAuthor("");
    setSubject("");
    setKeywords("");
    setCreator("");
    setProducer("");
    setStatusMessage("Cleared all metadata fields. Click Save to export anonymized PDF.");
  };

  const handleSave = async () => {
    if (!file) return;
    setLoading(true);
    setError(null);
    setStatusMessage("Updating PDF metadata in browser memory...");

    try {
      const bytes = await file.arrayBuffer();
      const pdf = await PDFDocument.load(bytes, { ignoreEncryption: true });

      pdf.setTitle(title);
      pdf.setAuthor(author);
      pdf.setSubject(subject);
      pdf.setKeywords(
        keywords
          .split(",")
          .map((k) => k.trim())
          .filter(Boolean),
      );
      pdf.setCreator(creator);
      pdf.setProducer(producer);

      const outBytes = await pdf.save();
      const baseName = file.name.replace(/\.pdf$/i, "");
      downloadBlob(
        new Blob([outBytes as unknown as BlobPart], { type: "application/pdf" }),
        `${baseName}_metadata.pdf`,
      );
      setStatusMessage("Updated PDF metadata and downloaded.");
    } catch (err) {
      setError(getErrorMessage(err, "Failed to update PDF metadata."));
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="space-y-8">
      <ToolHeader
        icon={FileSearch}
        eyebrow="PDF Tool"
        title="PDF Metadata & Inspector"
        description="View, edit, or completely strip hidden PDF metadata (Title, Author, Subject, Keywords, Creator, Producer) for privacy. 100% client-side."
      />

      {error && <InlineError message={error} onDismiss={() => setError(null)} />}

      {!file ? (
        <UploadPanel
          inputRef={fileInputRef}
          accept=".pdf,application/pdf"
          label="Drop your PDF here or click to browse"
          description="Inspect and edit PDF properties locally in browser memory."
          ariaLabel="Upload PDF file to inspect or edit metadata"
          onFileChange={handleFileChange}
          onDrop={handleDrop}
          onKeyDown={handleKeyDown}
          icon={FileSearch}
        />
      ) : (
        <section className="space-y-5" aria-label="Metadata editor">
          <div className="flex flex-wrap items-center gap-3 rounded-lg border border-white/10 bg-zinc-900 p-4">
            <FileText className="size-8 shrink-0 text-emerald-300" aria-hidden="true" />
            <div className="min-w-0 flex-1">
              <p className="truncate text-sm font-semibold text-white">{file.name}</p>
              <p className="font-mono text-xs text-zinc-400">
                {formatFileSize(file.size)} · {pageCount} pages {dimensions && `· ${dimensions}`}
              </p>
            </div>
            <div className="flex items-center gap-2">
              <button
                type="button"
                onClick={stripAllMetadata}
                disabled={loading}
                className="inline-flex items-center gap-1.5 rounded-md border border-amber-500/40 bg-amber-950/60 px-3 py-1.5 text-xs font-semibold text-amber-200 hover:bg-amber-900/60"
              >
                <Eraser className="size-3.5" aria-hidden="true" />
                <span>Strip All (Privacy)</span>
              </button>
              <button
                type="button"
                onClick={() => setFile(null)}
                className="inline-flex size-9 items-center justify-center rounded-md border border-white/10 bg-zinc-950 text-red-300 hover:bg-red-950"
                aria-label="Remove file"
              >
                <Trash2 className="size-4" aria-hidden="true" />
              </button>
            </div>
          </div>

          <div className="grid gap-4 rounded-lg border border-white/10 bg-zinc-900 p-5 sm:grid-cols-2">
            {[
              { id: "meta-title", label: "Title", val: title, set: setTitle, placeholder: "Document title" },
              { id: "meta-author", label: "Author", val: author, set: setAuthor, placeholder: "Author name" },
              { id: "meta-subject", label: "Subject", val: subject, set: setSubject, placeholder: "Document subject" },
              { id: "meta-keywords", label: "Keywords (comma-separated)", val: keywords, set: setKeywords, placeholder: "invoice, report, 2026" },
              { id: "meta-creator", label: "Creator App", val: creator, set: setCreator, placeholder: "e.g. PrivateDocs" },
              { id: "meta-producer", label: "PDF Producer", val: producer, set: setProducer, placeholder: "e.g. pdf-lib" },
            ].map((field) => (
              <div key={field.id} className="space-y-1.5">
                <label htmlFor={field.id} className="text-xs font-semibold uppercase text-zinc-400">
                  {field.label}
                </label>
                <input
                  id={field.id}
                  type="text"
                  value={field.val}
                  onChange={(e) => field.set(e.target.value)}
                  placeholder={field.placeholder}
                  disabled={loading}
                  className="w-full rounded-lg border border-white/10 bg-zinc-950 px-3.5 py-2.5 text-sm text-white placeholder-zinc-600 focus:border-emerald-500 focus:outline-none"
                />
              </div>
            ))}
          </div>

          <ActionPanel
            summary={<>Title: <span className="font-mono text-emerald-300">{title || "(empty)"}</span></>}
            detail="Changes are written directly to the PDF info dictionary in browser memory."
          >
            <button
              type="button"
              onClick={handleSave}
              disabled={loading}
              className="inline-flex w-full items-center justify-center gap-2 rounded-lg bg-emerald-600 px-5 py-3 text-sm font-semibold text-white transition-colors hover:bg-emerald-500 disabled:cursor-not-allowed disabled:bg-zinc-700 disabled:text-zinc-400"
            >
              {loading ? (
                <><Loader2 className="size-4 animate-spin" aria-hidden="true" /><span>Saving...</span></>
              ) : (
                <><Download className="size-4" aria-hidden="true" /><span>Save & Download PDF</span></>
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
