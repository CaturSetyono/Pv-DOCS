"use client";

import {
  useEffect,
  useRef,
  useState,
  type ChangeEvent,
  type DragEvent,
  type KeyboardEvent,
  type PointerEvent,
} from "react";
import { PDFDocument, rgb, StandardFonts } from "pdf-lib";
import {
  Download,
  Eraser,
  FileText,
  Loader2,
  PenTool,
  Trash2,
  Upload,
} from "lucide-react";
import {
  ActionPanel,
  InlineError,
  SegmentedControl,
  ToolHeader,
  UploadPanel,
} from "@/app/_components/tool-ui";
import { downloadBlob, formatFileSize, getErrorMessage } from "@/lib/utils";

type SignMode = "draw" | "type" | "upload";
type PlacementPreset = "bottom-right" | "bottom-left" | "bottom-center" | "center" | "custom";
type PageScope = "last" | "first" | "all" | "specific";

const modeOptions = [
  { value: "draw" as SignMode, label: "Draw", description: "Freehand canvas" },
  { value: "type" as SignMode, label: "Type", description: "Styled text" },
  { value: "upload" as SignMode, label: "Upload", description: "PNG / JPG image" },
];

const placementOptions = [
  { value: "bottom-right" as PlacementPreset, label: "Bottom Right" },
  { value: "bottom-left" as PlacementPreset, label: "Bottom Left" },
  { value: "bottom-center" as PlacementPreset, label: "Bottom Center" },
  { value: "custom" as PlacementPreset, label: "Custom X / Y" },
];

const pageScopeOptions = [
  { value: "last" as PageScope, label: "Last Page" },
  { value: "first" as PageScope, label: "First Page" },
  { value: "all" as PageScope, label: "All Pages" },
  { value: "specific" as PageScope, label: "Specific Page" },
];

export default function PdfSign() {
  const [file, setFile] = useState<File | null>(null);
  const [pageCount, setPageCount] = useState(0);
  const [signMode, setSignMode] = useState<SignMode>("draw");
  const [inkColor, setInkColor] = useState("#111827");
  const [strokeWidth, setStrokeWidth] = useState(3);
  const [hasDrawn, setHasDrawn] = useState(false);

  const [typedName, setTypedName] = useState("John Doe");
  const [uploadedSigBytes, setUploadedSigBytes] = useState<{ bytes: Uint8Array; type: "png" | "jpg"; preview: string } | null>(null);

  const [placement, setPlacement] = useState<PlacementPreset>("bottom-right");
  const [pageScope, setPageScope] = useState<PageScope>("last");
  const [specificPage, setSpecificPage] = useState(1);
  const [customX, setCustomX] = useState(65);
  const [customY, setCustomY] = useState(12);
  const [sigWidth, setSigWidth] = useState(150);
  const [addDate, setAddDate] = useState(false);

  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [statusMessage, setStatusMessage] = useState("");

  const fileInputRef = useRef<HTMLInputElement>(null);
  const sigUploadRef = useRef<HTMLInputElement>(null);
  const canvasRef = useRef<HTMLCanvasElement>(null);
  const isDrawingRef = useRef(false);

  useEffect(() => {
    const canvas = canvasRef.current;
    if (!canvas) return;
    const ctx = canvas.getContext("2d");
    if (!ctx) return;
    ctx.lineCap = "round";
    ctx.lineJoin = "round";
  }, [signMode, file]);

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
      setStatusMessage(`Loaded "${f.name}" — ${pdf.getPageCount()} pages.`);
    } catch {
      setError("Failed to read PDF. It may be corrupted.");
    }
  };

  const getCanvasPoint = (e: PointerEvent<HTMLCanvasElement>) => {
    const canvas = canvasRef.current!;
    const rect = canvas.getBoundingClientRect();
    return {
      x: ((e.clientX - rect.left) / rect.width) * canvas.width,
      y: ((e.clientY - rect.top) / rect.height) * canvas.height,
    };
  };

  const startDrawing = (e: PointerEvent<HTMLCanvasElement>) => {
    const canvas = canvasRef.current;
    if (!canvas) return;
    const ctx = canvas.getContext("2d");
    if (!ctx) return;
    canvas.setPointerCapture(e.pointerId);
    const pt = getCanvasPoint(e);
    ctx.strokeStyle = inkColor;
    ctx.lineWidth = strokeWidth;
    ctx.beginPath();
    ctx.moveTo(pt.x, pt.y);
    isDrawingRef.current = true;
    setHasDrawn(true);
  };

  const draw = (e: PointerEvent<HTMLCanvasElement>) => {
    if (!isDrawingRef.current || !canvasRef.current) return;
    const ctx = canvasRef.current.getContext("2d");
    if (!ctx) return;
    const pt = getCanvasPoint(e);
    ctx.lineTo(pt.x, pt.y);
    ctx.stroke();
  };

  const stopDrawing = () => {
    isDrawingRef.current = false;
  };

  const clearCanvas = () => {
    const canvas = canvasRef.current;
    if (!canvas) return;
    const ctx = canvas.getContext("2d");
    ctx?.clearRect(0, 0, canvas.width, canvas.height);
    setHasDrawn(false);
  };

  const handleSigImageUpload = async (e: ChangeEvent<HTMLInputElement>) => {
    const f = e.target.files?.[0];
    if (!f) return;
    const isPng = f.type === "image/png" || f.name.toLowerCase().endsWith(".png");
    const isJpg = f.type === "image/jpeg" || /\.(jpe?g)$/i.test(f.name);
    if (!isPng && !isJpg) {
      setError("Please upload a PNG or JPG signature image.");
      return;
    }
    const bytes = new Uint8Array(await f.arrayBuffer());
    setUploadedSigBytes({
      bytes,
      type: isPng ? "png" : "jpg",
      preview: URL.createObjectURL(f),
    });
  };

  const getSignatureImageBytes = async (): Promise<{ bytes: Uint8Array; type: "png" | "jpg" }> => {
    if (signMode === "upload") {
      if (!uploadedSigBytes) throw new Error("Please upload a signature image first.");
      return { bytes: uploadedSigBytes.bytes, type: uploadedSigBytes.type };
    }

    if (signMode === "draw") {
      if (!hasDrawn || !canvasRef.current) throw new Error("Please draw your signature first.");
      const blob = await new Promise<Blob | null>((resolve) =>
        canvasRef.current!.toBlob((b) => resolve(b), "image/png"),
      );
      if (!blob) throw new Error("Failed to export signature.");
      return { bytes: new Uint8Array(await blob.arrayBuffer()), type: "png" };
    }

    // Typed signature rendered to offscreen canvas
    if (!typedName.trim()) throw new Error("Please type your signature name.");
    const offscreen = document.createElement("canvas");
    offscreen.width = 500;
    offscreen.height = 150;
    const ctx = offscreen.getContext("2d")!;
    ctx.fillStyle = inkColor;
    ctx.font = "italic 60px Georgia, 'Times New Roman', serif";
    ctx.textBaseline = "middle";
    ctx.textAlign = "center";
    ctx.fillText(typedName.trim(), 250, 75);
    const blob = await new Promise<Blob | null>((resolve) =>
      offscreen.toBlob((b) => resolve(b), "image/png"),
    );
    if (!blob) throw new Error("Failed to render typed signature.");
    return { bytes: new Uint8Array(await blob.arrayBuffer()), type: "png" };
  };

  const handleSign = async () => {
    if (!file) return;
    setLoading(true);
    setError(null);
    setStatusMessage("Applying signature to PDF in browser memory...");

    try {
      const sigData = await getSignatureImageBytes();
      const srcBytes = await file.arrayBuffer();
      const pdf = await PDFDocument.load(srcBytes, { ignoreEncryption: true });

      const embeddedSig =
        sigData.type === "png"
          ? await pdf.embedPng(sigData.bytes)
          : await pdf.embedJpg(sigData.bytes);

      const sigHeight = (embeddedSig.height / embeddedSig.width) * sigWidth;
      const pages = pdf.getPages();
      const total = pages.length;

      let targetIndices: number[] = [];
      if (pageScope === "first") targetIndices = [0];
      else if (pageScope === "last") targetIndices = [total - 1];
      else if (pageScope === "all") targetIndices = pages.map((_, i) => i);
      else {
        const idx = Math.min(Math.max(1, specificPage), total) - 1;
        targetIndices = [idx];
      }

      const font = addDate ? await pdf.embedFont(StandardFonts.Helvetica) : null;
      const dateLabel = addDate ? `Signed: ${new Date().toISOString().slice(0, 10)}` : "";

      for (const idx of targetIndices) {
        const page = pages[idx];
        if (!page) continue;
        const { width, height } = page.getSize();
        const margin = 36;

        let x = width - sigWidth - margin;
        let y = margin;

        if (placement === "bottom-left") {
          x = margin;
          y = margin;
        } else if (placement === "bottom-center") {
          x = (width - sigWidth) / 2;
          y = margin;
        } else if (placement === "center") {
          x = (width - sigWidth) / 2;
          y = (height - sigHeight) / 2;
        } else if (placement === "custom") {
          x = (width * customX) / 100;
          y = (height * customY) / 100;
        }

        page.drawImage(embeddedSig, { x, y, width: sigWidth, height: sigHeight });

        if (addDate && font) {
          page.drawText(dateLabel, {
            x,
            y: Math.max(8, y - 12),
            size: 9,
            font,
            color: rgb(0.35, 0.35, 0.35),
          });
        }
      }

      const outBytes = await pdf.save();
      const baseName = file.name.replace(/\.pdf$/i, "");
      downloadBlob(
        new Blob([outBytes as unknown as BlobPart], { type: "application/pdf" }),
        `${baseName}_signed.pdf`,
      );
      setStatusMessage(`Signed ${targetIndices.length} page(s) and downloaded.`);
    } catch (err) {
      setError(getErrorMessage(err, "Failed to sign PDF."));
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="space-y-8">
      <ToolHeader
        icon={PenTool}
        eyebrow="PDF Tool"
        title="Sign PDF"
        description="Draw, type, or upload your electronic signature and stamp it onto any page of your PDF with optional date stamp. Runs 100% locally in your browser."
      />

      {error && <InlineError message={error} onDismiss={() => setError(null)} />}

      {!file ? (
        <UploadPanel
          inputRef={fileInputRef}
          accept=".pdf,application/pdf"
          label="Drop your PDF here or click to browse"
          description="Single PDF file. Signatures are embedded directly in browser memory."
          ariaLabel="Upload PDF file to sign"
          onFileChange={handleFileChange}
          onDrop={handleDrop}
          onKeyDown={handleKeyDown}
          icon={PenTool}
        />
      ) : (
        <section className="space-y-6" aria-label="Signature configuration">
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
              onClick={() => { setFile(null); setPageCount(0); }}
              className="inline-flex size-9 items-center justify-center rounded-md border border-white/10 bg-zinc-950 text-red-300 hover:bg-red-950"
              aria-label="Remove file"
            >
              <Trash2 className="size-4" aria-hidden="true" />
            </button>
          </div>

          <SegmentedControl
            legend="Signature Method"
            name="sign-mode"
            value={signMode}
            options={modeOptions}
            onChange={setSignMode}
            disabled={loading}
            columns="three"
          />

          {signMode === "draw" && (
            <div className="space-y-3 rounded-lg border border-white/10 bg-zinc-900 p-4">
              <div className="flex flex-wrap items-center justify-between gap-3">
                <div className="flex items-center gap-3">
                  <span className="text-xs font-semibold uppercase text-zinc-400">Ink:</span>
                  {[
                    { label: "Black", val: "#111827" },
                    { label: "Blue", val: "#1d4ed8" },
                    { label: "Red", val: "#b91c1c" },
                  ].map((c) => (
                    <button
                      key={c.val}
                      type="button"
                      onClick={() => setInkColor(c.val)}
                      className={`rounded px-2.5 py-1 text-xs font-semibold border ${
                        inkColor === c.val
                          ? "border-emerald-500 bg-emerald-950 text-white"
                          : "border-white/10 bg-zinc-950 text-zinc-300"
                      }`}
                    >
                      {c.label}
                    </button>
                  ))}
                </div>
                <div className="flex items-center gap-3">
                  <label htmlFor="pen-size" className="text-xs text-zinc-400">Size: {strokeWidth}px</label>
                  <input
                    id="pen-size"
                    type="range"
                    min={1}
                    max={8}
                    value={strokeWidth}
                    onChange={(e) => setStrokeWidth(parseInt(e.target.value, 10))}
                    className="w-24 accent-emerald-500"
                  />
                  <button
                    type="button"
                    onClick={clearCanvas}
                    className="inline-flex items-center gap-1.5 rounded border border-white/10 bg-zinc-950 px-3 py-1.5 text-xs font-semibold text-zinc-300 hover:bg-zinc-800 hover:text-white"
                  >
                    <Eraser className="size-3.5" aria-hidden="true" />
                    <span>Clear</span>
                  </button>
                </div>
              </div>
              <canvas
                ref={canvasRef}
                width={640}
                height={200}
                onPointerDown={startDrawing}
                onPointerMove={draw}
                onPointerUp={stopDrawing}
                onPointerCancel={stopDrawing}
                className="w-full h-44 touch-none cursor-crosshair rounded-lg border border-white/10 bg-white"
                aria-label="Signature drawing pad"
              />
              <p className="text-xs text-zinc-400">Draw your signature in the white box above using mouse or touch.</p>
            </div>
          )}

          {signMode === "type" && (
            <div className="space-y-3 rounded-lg border border-white/10 bg-zinc-900 p-4">
              <label htmlFor="typed-sig" className="text-sm font-semibold text-white">Type your name</label>
              <input
                id="typed-sig"
                type="text"
                value={typedName}
                onChange={(e) => setTypedName(e.target.value)}
                placeholder="Your signature name"
                className="w-full rounded-lg border border-white/10 bg-zinc-950 px-4 py-3 text-sm text-white focus:border-emerald-500 focus:outline-none"
              />
              <div className="flex items-center justify-center rounded-lg border border-white/10 bg-white p-6">
                <span
                  className="text-4xl italic font-serif"
                  style={{ color: inkColor }}
                >
                  {typedName || "Preview"}
                </span>
              </div>
            </div>
          )}

          {signMode === "upload" && (
            <div className="space-y-3 rounded-lg border border-white/10 bg-zinc-900 p-4">
              <input
                ref={sigUploadRef}
                type="file"
                accept="image/png,image/jpeg,.png,.jpg,.jpeg"
                onChange={handleSigImageUpload}
                className="hidden"
              />
              <button
                type="button"
                onClick={() => sigUploadRef.current?.click()}
                className="inline-flex items-center gap-2 rounded-lg border border-white/10 bg-zinc-950 px-4 py-2.5 text-sm font-semibold text-zinc-200 hover:bg-zinc-800 hover:text-white"
              >
                <Upload className="size-4" aria-hidden="true" />
                <span>Choose Signature Image (PNG / JPG)</span>
              </button>
              {uploadedSigBytes && (
                <div className="flex items-center justify-center rounded-lg border border-white/10 bg-white p-4">
                  <img src={uploadedSigBytes.preview} alt="Uploaded signature" className="max-h-28 object-contain" />
                </div>
              )}
            </div>
          )}

          <div className="grid gap-5 lg:grid-cols-2">
            <SegmentedControl
              legend="Placement"
              name="sig-placement"
              value={placement}
              options={placementOptions}
              onChange={setPlacement}
              disabled={loading}
              columns="two"
            />
            <SegmentedControl
              legend="Target Page(s)"
              name="sig-pages"
              value={pageScope}
              options={pageScopeOptions}
              onChange={setPageScope}
              disabled={loading}
              columns="two"
            />
          </div>

          {placement === "custom" && (
            <div className="grid gap-4 rounded-lg border border-white/10 bg-zinc-900 p-4 sm:grid-cols-2">
              <div className="space-y-1.5">
                <label htmlFor="sig-x" className="text-xs font-semibold text-zinc-300">X Position ({customX}%)</label>
                <input
                  id="sig-x"
                  type="range"
                  min={0}
                  max={90}
                  value={customX}
                  onChange={(e) => setCustomX(parseInt(e.target.value, 10))}
                  className="w-full accent-emerald-500"
                />
              </div>
              <div className="space-y-1.5">
                <label htmlFor="sig-y" className="text-xs font-semibold text-zinc-300">Y Position from Bottom ({customY}%)</label>
                <input
                  id="sig-y"
                  type="range"
                  min={0}
                  max={90}
                  value={customY}
                  onChange={(e) => setCustomY(parseInt(e.target.value, 10))}
                  className="w-full accent-emerald-500"
                />
              </div>
            </div>
          )}

          {pageScope === "specific" && (
            <div className="space-y-2">
              <label htmlFor="specific-page" className="text-sm font-semibold text-white">Page Number (1–{pageCount})</label>
              <input
                id="specific-page"
                type="number"
                min={1}
                max={pageCount}
                value={specificPage}
                onChange={(e) => setSpecificPage(Math.max(1, parseInt(e.target.value, 10) || 1))}
                className="w-40 rounded-lg border border-white/10 bg-zinc-950 px-4 py-2.5 text-sm text-white focus:border-emerald-500 focus:outline-none"
              />
            </div>
          )}

          <div className="grid gap-5 rounded-lg border border-white/10 bg-zinc-900 p-4 sm:grid-cols-2 sm:items-center">
            <div className="space-y-1.5">
              <label htmlFor="sig-width" className="flex items-center justify-between text-sm font-semibold text-white">
                <span>Signature Width</span>
                <span className="font-mono text-emerald-300">{sigWidth}pt</span>
              </label>
              <input
                id="sig-width"
                type="range"
                min={60}
                max={300}
                step={10}
                value={sigWidth}
                onChange={(e) => setSigWidth(parseInt(e.target.value, 10))}
                className="w-full accent-emerald-500"
              />
            </div>

            <label className="flex cursor-pointer items-center gap-3 sm:justify-end">
              <input
                type="checkbox"
                checked={addDate}
                onChange={(e) => setAddDate(e.target.checked)}
                className="size-4 rounded accent-emerald-500"
              />
              <span className="text-sm font-semibold text-white">Add signing date below</span>
            </label>
          </div>

          <ActionPanel
            summary={<>Mode: <span className="font-mono text-emerald-300">{signMode}</span> · {placement}</>}
            detail={`Applied on ${pageScope === "specific" ? `page ${specificPage}` : `${pageScope} page(s)`}`}
          >
            <button
              type="button"
              onClick={handleSign}
              disabled={loading}
              className="inline-flex w-full items-center justify-center gap-2 rounded-lg bg-emerald-600 px-5 py-3 text-sm font-semibold text-white transition-colors hover:bg-emerald-500 disabled:cursor-not-allowed disabled:bg-zinc-700 disabled:text-zinc-400"
            >
              {loading ? (
                <><Loader2 className="size-4 animate-spin" aria-hidden="true" /><span>Signing...</span></>
              ) : (
                <><Download className="size-4" aria-hidden="true" /><span>Sign & Download PDF</span></>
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
