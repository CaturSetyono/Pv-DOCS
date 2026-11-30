"use client";

import {
  useRef,
  useState,
  type ChangeEvent,
} from "react";
import { PDFDocument, PageSizes, rgb, StandardFonts } from "pdf-lib";
import { Download, FileType, Loader2, Upload } from "lucide-react";
import {
  ActionPanel,
  InlineError,
  SegmentedControl,
  ToolHeader,
} from "@/app/_components/tool-ui";
import { downloadBlob, getErrorMessage } from "@/lib/utils";

type FontChoice = "helvetica" | "times" | "courier";
type PageSizeChoice = "a4" | "letter";

const fontOptions = [
  { value: "helvetica" as FontChoice, label: "Sans (Helvetica)", description: "Clean modern" },
  { value: "times" as FontChoice, label: "Serif (Times)", description: "Classic report" },
  { value: "courier" as FontChoice, label: "Mono (Courier)", description: "Code / logs" },
];

const sizeOptions = [
  { value: "a4" as PageSizeChoice, label: "A4", description: "210 × 297 mm" },
  { value: "letter" as PageSizeChoice, label: "US Letter", description: "8.5 × 11 in" },
];

export default function TextToPdf() {
  const [title, setTitle] = useState("");
  const [text, setText] = useState(
    "# Sample Document\n\nPaste or type your plain text or Markdown here, or upload a .txt / .md file.\n\nEverything is formatted into a clean, multi-page PDF directly in your browser.",
  );
  const [fontChoice, setFontChoice] = useState<FontChoice>("helvetica");
  const [pageSize, setPageSize] = useState<PageSizeChoice>("a4");
  const [fontSize, setFontSize] = useState(11);
  const [includePageNumbers, setIncludePageNumbers] = useState(true);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [statusMessage, setStatusMessage] = useState("");
  const fileInputRef = useRef<HTMLInputElement>(null);

  const handleFileUpload = async (e: ChangeEvent<HTMLInputElement>) => {
    const f = e.target.files?.[0];
    if (!f) return;
    try {
      const content = await f.text();
      setText(content);
      if (!title) setTitle(f.name.replace(/\.(txt|md|csv|log|json)$/i, ""));
      setStatusMessage(`Loaded "${f.name}" (${content.length} chars).`);
    } catch {
      setError("Could not read text file.");
    }
    if (fileInputRef.current) fileInputRef.current.value = "";
  };

  const handleGenerate = async () => {
    if (!text.trim()) {
      setError("Please enter or upload some text first.");
      return;
    }

    setLoading(true);
    setError(null);
    setStatusMessage("Generating PDF in browser memory...");

    try {
      const pdf = await PDFDocument.create();
      const font = await pdf.embedFont(
        fontChoice === "helvetica"
          ? StandardFonts.Helvetica
          : fontChoice === "times"
            ? StandardFonts.TimesRoman
            : StandardFonts.Courier,
      );
      const boldFont = await pdf.embedFont(
        fontChoice === "helvetica"
          ? StandardFonts.HelveticaBold
          : fontChoice === "times"
            ? StandardFonts.TimesRomanBold
            : StandardFonts.CourierBold,
      );

      const [pageW, pageH] = pageSize === "a4" ? PageSizes.A4 : PageSizes.Letter;
      const margin = 52;
      const maxWidth = pageW - margin * 2;
      const lineHeight = fontSize * 1.45;

      let page = pdf.addPage([pageW, pageH]);
      let y = pageH - margin;

      const ensureSpace = (needed: number) => {
        if (y - needed < margin) {
          page = pdf.addPage([pageW, pageH]);
          y = pageH - margin;
        }
      };

      // Optional document title
      if (title.trim()) {
        const titleSize = fontSize + 7;
        page.drawText(title.trim(), {
          x: margin,
          y: y - titleSize,
          size: titleSize,
          font: boldFont,
          color: rgb(0.1, 0.1, 0.1),
        });
        y -= titleSize + 14;
      }

      const rawLines = text.replace(/\r\n/g, "\n").split("\n");

      for (const rawLine of rawLines) {
        // Basic Markdown heading support (#, ##, ###)
        let lineText = rawLine;
        let currentFont = font;
        let currentSize = fontSize;
        let extraTop = 0;

        if (rawLine.startsWith("### ")) {
          lineText = rawLine.slice(4);
          currentFont = boldFont;
          currentSize = fontSize + 2;
          extraTop = 6;
        } else if (rawLine.startsWith("## ")) {
          lineText = rawLine.slice(3);
          currentFont = boldFont;
          currentSize = fontSize + 4;
          extraTop = 8;
        } else if (rawLine.startsWith("# ")) {
          lineText = rawLine.slice(2);
          currentFont = boldFont;
          currentSize = fontSize + 6;
          extraTop = 10;
        }

        if (extraTop > 0) {
          y -= extraTop;
        }

        if (lineText.trim() === "") {
          ensureSpace(lineHeight * 0.7);
          y -= lineHeight * 0.7;
          continue;
        }

        // Word-wrap line
        const words = lineText.split(" ");
        let currentLine = "";

        const flushLine = (txt: string) => {
          const step = currentSize * 1.45;
          ensureSpace(step);
          // Replace unsupported control chars safely
          const safe = txt.replace(/[^\x20-\x7E\xA0-\xFF]/g, "?");
          page.drawText(safe, {
            x: margin,
            y: y - currentSize,
            size: currentSize,
            font: currentFont,
            color: rgb(0.15, 0.15, 0.15),
          });
          y -= step;
        };

        for (const word of words) {
          const testLine = currentLine ? `${currentLine} ${word}` : word;
          const safeTest = testLine.replace(/[^\x20-\x7E\xA0-\xFF]/g, "?");
          const width = currentFont.widthOfTextAtSize(safeTest, currentSize);
          if (width > maxWidth && currentLine) {
            flushLine(currentLine);
            currentLine = word;
          } else {
            currentLine = testLine;
          }
        }
        if (currentLine) {
          flushLine(currentLine);
        }
      }

      if (includePageNumbers) {
        const pages = pdf.getPages();
        pages.forEach((p, idx) => {
          const label = `${idx + 1} / ${pages.length}`;
          const w = font.widthOfTextAtSize(label, 9);
          p.drawText(label, {
            x: pageW / 2 - w / 2,
            y: 22,
            size: 9,
            font,
            color: rgb(0.5, 0.5, 0.5),
          });
        });
      }

      const outBytes = await pdf.save();
      const fileName = title.trim()
        ? `${title.trim().toLowerCase().replace(/[^a-z0-9]+/g, "_")}.pdf`
        : "document.pdf";
      downloadBlob(
        new Blob([outBytes as unknown as BlobPart], { type: "application/pdf" }),
        fileName,
      );
      setStatusMessage(`Generated ${pdf.getPageCount()}-page PDF and downloaded.`);
    } catch (err) {
      setError(getErrorMessage(err, "Failed to generate PDF."));
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="space-y-8">
      <ToolHeader
        icon={FileType}
        eyebrow="Document Tool"
        title="Text & Markdown to PDF"
        description="Turn plain text, notes, logs, or Markdown into a cleanly formatted, multi-page PDF. Paste text or upload .txt / .md files. 100% browser-based."
      />

      {error && <InlineError message={error} onDismiss={() => setError(null)} />}

      <div className="space-y-5">
        <div className="flex flex-wrap items-end gap-4">
          <div className="flex-1 min-w-56 space-y-2">
            <label htmlFor="doc-title" className="text-sm font-semibold text-white">
              Document Title <span className="text-xs font-normal text-zinc-400">(optional)</span>
            </label>
            <input
              id="doc-title"
              type="text"
              value={title}
              onChange={(e) => setTitle(e.target.value)}
              placeholder="e.g. Meeting Notes"
              className="w-full rounded-lg border border-white/10 bg-zinc-950 px-4 py-2.5 text-sm text-white placeholder-zinc-500 focus:border-emerald-500 focus:outline-none"
            />
          </div>

          <div>
            <input
              ref={fileInputRef}
              type="file"
              accept=".txt,.md,.csv,.log,.json,text/plain,text/markdown"
              onChange={handleFileUpload}
              className="hidden"
            />
            <button
              type="button"
              onClick={() => fileInputRef.current?.click()}
              className="inline-flex items-center gap-2 rounded-lg border border-white/10 bg-zinc-900 px-4 py-2.5 text-sm font-semibold text-zinc-200 transition-colors hover:bg-zinc-800 hover:text-white"
            >
              <Upload className="size-4" aria-hidden="true" />
              <span>Load .txt / .md file</span>
            </button>
          </div>
        </div>

        <div className="space-y-2">
          <label htmlFor="doc-body" className="flex items-center justify-between text-sm font-semibold text-white">
            <span>Content</span>
            <span className="font-mono text-xs text-zinc-400">{text.length} chars · {text.split(/\n/).length} lines</span>
          </label>
          <textarea
            id="doc-body"
            rows={12}
            value={text}
            onChange={(e) => setText(e.target.value)}
            placeholder="Type or paste your text here..."
            className="w-full rounded-lg border border-white/10 bg-zinc-950 p-4 font-mono text-sm leading-6 text-zinc-100 placeholder-zinc-500 focus:border-emerald-500 focus:outline-none"
          />
        </div>

        <div className="grid gap-5 lg:grid-cols-2">
          <SegmentedControl
            legend="Font Style"
            name="font-choice"
            value={fontChoice}
            options={fontOptions}
            onChange={setFontChoice}
            disabled={loading}
            columns="three"
          />
          <SegmentedControl
            legend="Page Size"
            name="page-size-choice"
            value={pageSize}
            options={sizeOptions}
            onChange={setPageSize}
            disabled={loading}
            columns="two"
          />
        </div>

        <div className="grid gap-5 rounded-lg border border-white/10 bg-zinc-900 p-4 sm:grid-cols-2 sm:items-center">
          <div className="space-y-1.5">
            <label htmlFor="text-font-size" className="flex items-center justify-between text-sm font-semibold text-white">
              <span>Font Size</span>
              <span className="font-mono text-emerald-300">{fontSize}pt</span>
            </label>
            <input
              id="text-font-size"
              type="range"
              min={8}
              max={18}
              step={1}
              value={fontSize}
              onChange={(e) => setFontSize(parseInt(e.target.value, 10))}
              className="w-full accent-emerald-500"
            />
          </div>

          <label className="flex cursor-pointer items-center gap-3 sm:justify-end">
            <input
              type="checkbox"
              checked={includePageNumbers}
              onChange={(e) => setIncludePageNumbers(e.target.checked)}
              className="size-4 rounded accent-emerald-500"
            />
            <span className="text-sm font-semibold text-white">Include page numbers</span>
          </label>
        </div>

        <ActionPanel
          summary={<>Font: <span className="font-mono text-emerald-300">{fontChoice} {fontSize}pt</span></>}
          detail={`Page: ${pageSize.toUpperCase()} · Supports # headings & auto-wrapping`}
        >
          <button
            type="button"
            onClick={handleGenerate}
            disabled={loading || !text.trim()}
            className="inline-flex w-full items-center justify-center gap-2 rounded-lg bg-emerald-600 px-5 py-3 text-sm font-semibold text-white transition-colors hover:bg-emerald-500 disabled:cursor-not-allowed disabled:bg-zinc-700 disabled:text-zinc-400"
          >
            {loading ? (
              <><Loader2 className="size-4 animate-spin" aria-hidden="true" /><span>Generating PDF...</span></>
            ) : (
              <><Download className="size-4" aria-hidden="true" /><span>Generate PDF</span></>
            )}
          </button>
        </ActionPanel>

        {statusMessage && (
          <p aria-live="polite" className="text-xs text-zinc-400">{statusMessage}</p>
        )}
      </div>
    </div>
  );
}
