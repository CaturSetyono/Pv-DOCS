"use client";

import {
  useRef,
  useState,
  type ChangeEvent,
  type DragEvent,
  type KeyboardEvent,
} from "react";
import { PDFDocument } from "pdf-lib";
import { Download, FileText, Info, Loader2, Trash2, Unlock } from "lucide-react";
import {
  ActionPanel,
  InlineError,
  ToolHeader,
  UploadPanel,
} from "@/app/_components/tool-ui";
import { downloadBlob, formatFileSize, getErrorMessage } from "@/lib/utils";

export default function PdfUnlock() {
  const [file, setFile] = useState<File | null>(null);
  const [pageCount, setPageCount] = useState(0);
  const [wasEncrypted, setWasEncrypted] = useState<boolean | null>(null);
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
    setWasEncrypted(null);
    if (!(f.type === "application/pdf" || f.name.toLowerCase().endsWith(".pdf"))) {
      setError("Only PDF files are supported.");
      return;
    }
    try {
      const bytes = await f.arrayBuffer();
      const pdf = await PDFDocument.load(bytes, { ignoreEncryption: true });
      setPageCount(pdf.getPageCount());
      setWasEncrypted(pdf.isEncrypted);
      setFile(f);
      setStatusMessage(
        pdf.isEncrypted
          ? `Loaded "${f.name}" — ${pdf.getPageCount()} pages (encryption/restrictions detected).`
          : `Loaded "${f.name}" — ${pdf.getPageCount()} pages (no encryption flag, will still rebuild clean copy).`,
      );
    } catch {
      setError("Failed to read PDF. It may be corrupted or use strong user-password encryption.");
    }
  };

  const handleUnlock = async () => {
    if (!file) return;
    setLoading(true);
    setError(null);
    setStatusMessage("Removing restrictions and rebuilding clean PDF...");

    try {
      const srcBytes = await file.arrayBuffer();
      const srcPdf = await PDFDocument.load(srcBytes, { ignoreEncryption: true });
      const outPdf = await PDFDocument.create();

      const copied = await outPdf.copyPages(srcPdf, srcPdf.getPageIndices());
      copied.forEach((p) => outPdf.addPage(p));

      const outBytes = await outPdf.save();
      const baseName = file.name.replace(/\.pdf$/i, "");
      downloadBlob(
        new Blob([outBytes as unknown as BlobPart], { type: "application/pdf" }),
        `${baseName}_unlocked.pdf`,
      );
      setStatusMessage("Unlocked PDF rebuilt without security restrictions and downloaded.");
    } catch (err) {
      setError(
        getErrorMessage(
          err,
          "Could not unlock this PDF. Files locked with a strong open-file user password require decryption first.",
        ),
      );
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="space-y-8">
      <ToolHeader
        icon={Unlock}
        eyebrow="PDF Tool"
        title="Unlock PDF"
        description="Remove owner restrictions (printing, copying, editing locks) from PDFs by rebuilding a clean, unrestricted copy in browser memory."
      />

      {error && <InlineError message={error} onDismiss={() => setError(null)} />}

      {!file ? (
        <UploadPanel
          inputRef={fileInputRef}
          accept=".pdf,application/pdf"
          label="Drop your locked PDF here or click to browse"
          description="Single PDF file. Owner permission restrictions are stripped locally."
          ariaLabel="Upload PDF file to unlock"
          onFileChange={handleFileChange}
          onDrop={handleDrop}
          onKeyDown={handleKeyDown}
          icon={Unlock}
        />
      ) : (
        <section className="space-y-5" aria-label="Unlock configuration">
          <div className="flex items-center gap-3 rounded-lg border border-white/10 bg-zinc-900 p-4">
            <FileText className="size-8 shrink-0 text-emerald-300" aria-hidden="true" />
            <div className="min-w-0 flex-1">
              <p className="truncate text-sm font-semibold text-white">{file.name}</p>
              <p className="font-mono text-xs text-zinc-400">
                {formatFileSize(file.size)} · {pageCount} pages ·{" "}
                {wasEncrypted ? (
                  <span className="text-amber-300">Encrypted / Restricted</span>
                ) : (
                  <span className="text-emerald-300">Unencrypted</span>
                )}
              </p>
            </div>
            <button
              type="button"
              onClick={() => { setFile(null); setPageCount(0); setWasEncrypted(null); }}
              className="inline-flex size-9 items-center justify-center rounded-md border border-white/10 bg-zinc-950 text-red-300 hover:bg-red-950"
              aria-label="Remove file"
            >
              <Trash2 className="size-4" aria-hidden="true" />
            </button>
          </div>

          <div className="flex items-start gap-3 rounded-lg border border-white/10 bg-zinc-900 p-4 text-xs text-zinc-300">
            <Info className="size-4 mt-0.5 shrink-0 text-emerald-300" aria-hidden="true" />
            <span>
              This tool strips PDF owner/permission restrictions (e.g. disabled printing or copying) by copying all pages into a brand-new PDF container. Files encrypted with an open-file user password cannot be decrypted without the password.
            </span>
          </div>

          <ActionPanel
            summary={<>Status: <span className="font-mono text-emerald-300">{wasEncrypted ? "Restrictions detected" : "Ready to rebuild"}</span></>}
            detail="Output PDF will have no security dictionary or permission locks."
          >
            <button
              type="button"
              onClick={handleUnlock}
              disabled={loading}
              className="inline-flex w-full items-center justify-center gap-2 rounded-lg bg-emerald-600 px-5 py-3 text-sm font-semibold text-white transition-colors hover:bg-emerald-500 disabled:cursor-not-allowed disabled:bg-zinc-700 disabled:text-zinc-400"
            >
              {loading ? (
                <><Loader2 className="size-4 animate-spin" aria-hidden="true" /><span>Unlocking...</span></>
              ) : (
                <><Download className="size-4" aria-hidden="true" /><span>Unlock & Download PDF</span></>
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
