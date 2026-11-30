"use client";

import {
  useCallback,
  useEffect,
  useRef,
  useState,
  type ChangeEvent,
  type DragEvent,
  type KeyboardEvent,
} from "react";
import {
  Crop,
  Download,
  FlipHorizontal,
  FlipVertical,
  ImageIcon,
  Loader2,
  RefreshCw,
  RotateCw,
  Sliders,
  Trash2,
  ZoomIn,
  ZoomOut,
} from "lucide-react";
import {
  InlineError,
  SegmentedControl,
  ToolHeader,
  UploadPanel,
} from "@/app/_components/tool-ui";
import { cn, createFileId, downloadBlob, formatFileSize, getBaseName } from "@/lib/utils";

// ─── Types ───────────────────────────────────────────────────────────────────

type ActiveTab = "adjust" | "resize" | "crop" | "filters";
type FilterPreset = "none" | "grayscale" | "sepia" | "invert" | "vintage" | "cool" | "warm";

interface Adjustments {
  brightness: number; // 0–200 (100 = neutral)
  contrast: number;   // 0–200
  saturation: number; // 0–200
  blur: number;       // 0–10 px
  sharpness: number;  // 0–10 (simulated via contrast boost)
}

interface ResizeSettings {
  width: number;
  height: number;
  maintainAspect: boolean;
}

interface CropSettings {
  x: number;
  y: number;
  width: number;
  height: number;
}

// ─── Constants ────────────────────────────────────────────────────────────────

const DEFAULT_ADJUSTMENTS: Adjustments = {
  brightness: 100,
  contrast: 100,
  saturation: 100,
  blur: 0,
  sharpness: 0,
};

const FILTER_PRESETS: Record<FilterPreset, Partial<Adjustments>> = {
  none: DEFAULT_ADJUSTMENTS,
  grayscale: { brightness: 100, contrast: 110, saturation: 0, blur: 0, sharpness: 0 },
  sepia: { brightness: 110, contrast: 110, saturation: 50, blur: 0, sharpness: 0 },
  invert: { brightness: 100, contrast: 100, saturation: 100, blur: 0, sharpness: 0 },
  vintage: { brightness: 95, contrast: 115, saturation: 70, blur: 0.5, sharpness: 0 },
  cool: { brightness: 100, contrast: 105, saturation: 110, blur: 0, sharpness: 0 },
  warm: { brightness: 108, contrast: 105, saturation: 120, blur: 0, sharpness: 0 },
};

const TAB_OPTIONS = [
  { value: "adjust" as ActiveTab, label: "Adjust" },
  { value: "resize" as ActiveTab, label: "Resize" },
  { value: "crop" as ActiveTab, label: "Crop" },
  { value: "filters" as ActiveTab, label: "Filters" },
];

const FILTER_LABELS: Record<FilterPreset, string> = {
  none: "Original",
  grayscale: "Grayscale",
  sepia: "Sepia",
  invert: "Invert",
  vintage: "Vintage",
  cool: "Cool",
  warm: "Warm",
};

// ─── Component ────────────────────────────────────────────────────────────────

function Slider({
  id,
  label,
  value,
  min,
  max,
  step = 1,
  unit = "",
  neutralAt,
  onChange,
}: {
  id: string;
  label: string;
  value: number;
  min: number;
  max: number;
  step?: number;
  unit?: string;
  neutralAt?: number;
  onChange: (v: number) => void;
}) {
  return (
    <div className="space-y-1.5">
      <div className="flex items-center justify-between text-sm">
        <label htmlFor={id} className="font-medium text-zinc-300">{label}</label>
        <span className={cn("font-mono text-xs", neutralAt !== undefined && value !== neutralAt ? "text-emerald-300" : "text-zinc-400")}>
          {value}{unit}
        </span>
      </div>
      <input
        id={id}
        type="range"
        min={min}
        max={max}
        step={step}
        value={value}
        onChange={(e) => onChange(parseFloat(e.target.value))}
        className="w-full accent-emerald-500"
      />
    </div>
  );
}

export default function ImageEditor() {
  const [image, setImage] = useState<{ id: string; file: File; src: string; naturalWidth: number; naturalHeight: number } | null>(null);
  const [activeTab, setActiveTab] = useState<ActiveTab>("adjust");
  const [adjustments, setAdjustments] = useState<Adjustments>(DEFAULT_ADJUSTMENTS);
  const [rotation, setRotation] = useState(0);
  const [flipH, setFlipH] = useState(false);
  const [flipV, setFlipV] = useState(false);
  const [filterPreset, setFilterPreset] = useState<FilterPreset>("none");
  const [resize, setResize] = useState<ResizeSettings>({ width: 0, height: 0, maintainAspect: true });
  const [crop, setCrop] = useState<CropSettings>({ x: 0, y: 0, width: 0, height: 0 });
  const [isCropping, setIsCropping] = useState(false);
  const [cropStart, setCropStart] = useState<{ x: number; y: number } | null>(null);
  const [outputFormat, setOutputFormat] = useState<"image/jpeg" | "image/png" | "image/webp">("image/jpeg");
  const [quality, setQuality] = useState(90);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const fileInputRef = useRef<HTMLInputElement>(null);
  const previewCanvasRef = useRef<HTMLCanvasElement>(null);
  const previewContainerRef = useRef<HTMLDivElement>(null);

  // ── File Loading ──
  const handleFileChange = (event: ChangeEvent<HTMLInputElement>) => {
    if (event.target.files?.[0]) loadImage(event.target.files[0]);
  };
  const handleDrop = (event: DragEvent<HTMLDivElement>) => {
    event.preventDefault();
    if (event.dataTransfer.files?.[0]) loadImage(event.dataTransfer.files[0]);
  };
  const handleKeyDown = (event: KeyboardEvent<HTMLDivElement>) => {
    if (event.key === "Enter" || event.key === " ") {
      event.preventDefault();
      fileInputRef.current?.click();
    }
  };

  const loadImage = (f: File) => {
    setError(null);
    const supportedTypes = ["image/jpeg", "image/jpg", "image/png", "image/webp", "image/gif", "image/bmp"];
    if (!supportedTypes.includes(f.type) && !f.name.match(/\.(jpe?g|png|webp|gif|bmp)$/i)) {
      setError("Supported formats: JPG, PNG, WEBP, GIF, BMP.");
      return;
    }
    const reader = new FileReader();
    reader.onload = (e) => {
      const src = e.target?.result as string;
      const img = new Image();
      img.onload = () => {
        setImage({ id: createFileId(), file: f, src, naturalWidth: img.width, naturalHeight: img.height });
        setResize({ width: img.width, height: img.height, maintainAspect: true });
        setCrop({ x: 0, y: 0, width: img.width, height: img.height });
        setAdjustments(DEFAULT_ADJUSTMENTS);
        setRotation(0);
        setFlipH(false);
        setFlipV(false);
        setFilterPreset("none");
      };
      img.src = src;
    };
    reader.readAsDataURL(f);
  };

  // ── Preview Rendering ──
  const renderPreview = useCallback(() => {
    if (!image || !previewCanvasRef.current) return;
    const canvas = previewCanvasRef.current;
    const ctx = canvas.getContext("2d");
    if (!ctx) return;

    const img = new Image();
    img.onload = () => {
      // Determine effective dimensions after crop
      const srcX = Math.round((crop.x / image.naturalWidth) * img.naturalWidth);
      const srcY = Math.round((crop.y / image.naturalHeight) * img.naturalHeight);
      const srcW = Math.round((crop.width / image.naturalWidth) * img.naturalWidth);
      const srcH = Math.round((crop.height / image.naturalHeight) * img.naturalHeight);

      const targetW = resize.width || srcW;
      const targetH = resize.height || srcH;

      // Handle rotation — swap dimensions for 90/270
      const isRotated90 = rotation % 180 !== 0;
      canvas.width = isRotated90 ? targetH : targetW;
      canvas.height = isRotated90 ? targetW : targetH;

      ctx.save();
      ctx.translate(canvas.width / 2, canvas.height / 2);
      ctx.rotate((rotation * Math.PI) / 180);
      ctx.scale(flipH ? -1 : 1, flipV ? -1 : 1);

      // Build CSS filter
      const isInvert = filterPreset === "invert";
      const isCool = filterPreset === "cool";
      const isWarm = filterPreset === "warm";

      const filterStr = [
        `brightness(${adjustments.brightness}%)`,
        `contrast(${adjustments.contrast}%)`,
        `saturate(${adjustments.saturation}%)`,
        adjustments.blur > 0 ? `blur(${adjustments.blur}px)` : "",
        isInvert ? "invert(100%)" : "",
        filterPreset === "sepia" ? "sepia(80%)" : "",
        isCool ? "hue-rotate(195deg)" : "",
        isWarm ? "hue-rotate(345deg)" : "",
      ].filter(Boolean).join(" ");

      ctx.filter = filterStr || "none";

      ctx.drawImage(
        img,
        srcX, srcY, srcW, srcH,
        -targetW / 2, -targetH / 2, targetW, targetH,
      );
      ctx.restore();
    };
    img.src = image.src;
  }, [image, adjustments, rotation, flipH, flipV, crop, resize, filterPreset]);

  useEffect(() => {
    renderPreview();
  }, [renderPreview]);

  // ── Adjustment helpers ──
  const setAdj = (key: keyof Adjustments, value: number) => {
    setAdjustments((prev) => ({ ...prev, [key]: value }));
    setFilterPreset("none");
  };

  const resetAdjustments = () => {
    setAdjustments(DEFAULT_ADJUSTMENTS);
    setRotation(0);
    setFlipH(false);
    setFlipV(false);
    setFilterPreset("none");
    if (image) {
      setResize({ width: image.naturalWidth, height: image.naturalHeight, maintainAspect: true });
      setCrop({ x: 0, y: 0, width: image.naturalWidth, height: image.naturalHeight });
    }
  };

  const applyPreset = (preset: FilterPreset) => {
    setFilterPreset(preset);
    setAdjustments((prev) => ({ ...prev, ...FILTER_PRESETS[preset] }));
  };

  // ── Resize helpers ──
  const handleResizeWidth = (w: number) => {
    if (resize.maintainAspect && image) {
      const ratio = image.naturalHeight / image.naturalWidth;
      setResize({ width: w, height: Math.round(w * ratio), maintainAspect: true });
    } else {
      setResize((prev) => ({ ...prev, width: w }));
    }
  };

  const handleResizeHeight = (h: number) => {
    if (resize.maintainAspect && image) {
      const ratio = image.naturalWidth / image.naturalHeight;
      setResize({ width: Math.round(h * ratio), height: h, maintainAspect: true });
    } else {
      setResize((prev) => ({ ...prev, height: h }));
    }
  };

  // ── Download ──
  const handleDownload = async () => {
    if (!image || !previewCanvasRef.current) return;
    setLoading(true);
    try {
      // Final render at full resolution
      const img = new Image();
      await new Promise<void>((resolve) => { img.onload = () => resolve(); img.src = image.src; });

      const offscreen = document.createElement("canvas");
      const ctx = offscreen.getContext("2d")!;

      const srcX = Math.round((crop.x / image.naturalWidth) * img.naturalWidth);
      const srcY = Math.round((crop.y / image.naturalHeight) * img.naturalHeight);
      const srcW = Math.round((crop.width / image.naturalWidth) * img.naturalWidth);
      const srcH = Math.round((crop.height / image.naturalHeight) * img.naturalHeight);

      const targetW = resize.width || srcW;
      const targetH = resize.height || srcH;
      const isRotated90 = rotation % 180 !== 0;

      offscreen.width = isRotated90 ? targetH : targetW;
      offscreen.height = isRotated90 ? targetW : targetH;

      ctx.save();
      ctx.translate(offscreen.width / 2, offscreen.height / 2);
      ctx.rotate((rotation * Math.PI) / 180);
      ctx.scale(flipH ? -1 : 1, flipV ? -1 : 1);

      const isInvert = filterPreset === "invert";
      const isCool = filterPreset === "cool";
      const isWarm = filterPreset === "warm";

      ctx.filter = [
        `brightness(${adjustments.brightness}%)`,
        `contrast(${adjustments.contrast}%)`,
        `saturate(${adjustments.saturation}%)`,
        adjustments.blur > 0 ? `blur(${adjustments.blur}px)` : "",
        isInvert ? "invert(100%)" : "",
        filterPreset === "sepia" ? "sepia(80%)" : "",
        isCool ? "hue-rotate(195deg)" : "",
        isWarm ? "hue-rotate(345deg)" : "",
      ].filter(Boolean).join(" ") || "none";

      ctx.drawImage(img, srcX, srcY, srcW, srcH, -targetW / 2, -targetH / 2, targetW, targetH);
      ctx.restore();

      offscreen.toBlob(
        (blob) => {
          if (blob) {
            const ext = outputFormat === "image/jpeg" ? "jpg" : outputFormat === "image/png" ? "png" : "webp";
            downloadBlob(blob, `${getBaseName(image.file.name)}_edited.${ext}`);
          }
          setLoading(false);
        },
        outputFormat,
        quality / 100,
      );
    } catch {
      setError("Export failed. Please try again.");
      setLoading(false);
    }
  };

  // ── Render ──
  return (
    <div className="space-y-8">
      <ToolHeader
        icon={Crop}
        eyebrow="Image Tool"
        title="Image Editor"
        description="Adjust brightness, contrast, saturation, blur, rotate, flip, crop, resize, and apply filters. Full canvas-based processing — your images never leave the browser."
      />

      {error && <InlineError message={error} onDismiss={() => setError(null)} />}

      {!image ? (
        <UploadPanel
          inputRef={fileInputRef}
          accept="image/jpeg,image/png,image/webp,image/gif,image/bmp,.jpg,.jpeg,.png,.webp,.gif,.bmp"
          label="Drop your image here or click to browse"
          description="Supports JPG, PNG, WEBP, GIF, BMP. Editing is fully client-side."
          ariaLabel="Upload image for editing"
          onFileChange={handleFileChange}
          onDrop={handleDrop}
          onKeyDown={handleKeyDown}
          icon={ImageIcon}
        />
      ) : (
        <div className="grid gap-6 lg:grid-cols-[1fr_320px]">
          {/* ── Preview ── */}
          <div className="space-y-4">
            <div
              ref={previewContainerRef}
              className="flex min-h-72 items-center justify-center overflow-hidden rounded-xl border border-white/10 bg-zinc-900 p-4"
            >
              <canvas
                ref={previewCanvasRef}
                className="max-h-[500px] max-w-full rounded-lg object-contain shadow-lg"
                style={{ imageRendering: "auto" }}
                aria-label="Image preview"
              />
            </div>

            <div className="flex flex-wrap items-center gap-3 text-xs text-zinc-400">
              <span className="font-mono">{image.file.name}</span>
              <span>·</span>
              <span className="font-mono">{formatFileSize(image.file.size)}</span>
              <span>·</span>
              <span className="font-mono">{image.naturalWidth} × {image.naturalHeight}px</span>

              <div className="ml-auto flex items-center gap-2">
                <button
                  type="button"
                  onClick={() => setRotation((r) => (r - 90 + 360) % 360)}
                  title="Rotate counter-clockwise"
                  className="inline-flex size-8 items-center justify-center rounded-md border border-white/10 bg-zinc-900 text-zinc-300 hover:text-white"
                >
                  <RotateCw className="size-4 scale-x-[-1]" aria-hidden="true" />
                </button>
                <button
                  type="button"
                  onClick={() => setRotation((r) => (r + 90) % 360)}
                  title="Rotate clockwise"
                  className="inline-flex size-8 items-center justify-center rounded-md border border-white/10 bg-zinc-900 text-zinc-300 hover:text-white"
                >
                  <RotateCw className="size-4" aria-hidden="true" />
                </button>
                <button
                  type="button"
                  onClick={() => setFlipH((v) => !v)}
                  title="Flip horizontal"
                  className={cn("inline-flex size-8 items-center justify-center rounded-md border border-white/10 bg-zinc-900 text-zinc-300 hover:text-white", flipH && "border-emerald-500 text-emerald-300")}
                >
                  <FlipHorizontal className="size-4" aria-hidden="true" />
                </button>
                <button
                  type="button"
                  onClick={() => setFlipV((v) => !v)}
                  title="Flip vertical"
                  className={cn("inline-flex size-8 items-center justify-center rounded-md border border-white/10 bg-zinc-900 text-zinc-300 hover:text-white", flipV && "border-emerald-500 text-emerald-300")}
                >
                  <FlipVertical className="size-4" aria-hidden="true" />
                </button>
                <button
                  type="button"
                  onClick={resetAdjustments}
                  title="Reset all"
                  className="inline-flex size-8 items-center justify-center rounded-md border border-white/10 bg-zinc-900 text-zinc-300 hover:text-white"
                >
                  <RefreshCw className="size-4" aria-hidden="true" />
                </button>
                <button
                  type="button"
                  onClick={() => { setImage(null); }}
                  title="Remove image"
                  className="inline-flex size-8 items-center justify-center rounded-md border border-white/10 bg-zinc-900 text-red-300 hover:bg-red-950"
                >
                  <Trash2 className="size-4" aria-hidden="true" />
                </button>
              </div>
            </div>
          </div>

          {/* ── Controls ── */}
          <div className="space-y-4">
            <SegmentedControl
              legend="Edit Mode"
              name="editor-tab"
              value={activeTab}
              options={TAB_OPTIONS}
              onChange={setActiveTab}
              columns="four"
            />

            {/* Adjust Tab */}
            {activeTab === "adjust" && (
              <div className="space-y-4 rounded-lg border border-white/10 bg-zinc-900 p-4">
                <Slider id="brightness" label="Brightness" value={adjustments.brightness} min={0} max={200} neutralAt={100} unit="%" onChange={(v) => setAdj("brightness", v)} />
                <Slider id="contrast" label="Contrast" value={adjustments.contrast} min={0} max={200} neutralAt={100} unit="%" onChange={(v) => setAdj("contrast", v)} />
                <Slider id="saturation" label="Saturation" value={adjustments.saturation} min={0} max={200} neutralAt={100} unit="%" onChange={(v) => setAdj("saturation", v)} />
                <Slider id="blur" label="Blur" value={adjustments.blur} min={0} max={10} step={0.5} neutralAt={0} unit="px" onChange={(v) => setAdj("blur", v)} />
              </div>
            )}

            {/* Resize Tab */}
            {activeTab === "resize" && (
              <div className="space-y-4 rounded-lg border border-white/10 bg-zinc-900 p-4">
                <div className="grid gap-3 sm:grid-cols-2">
                  <div className="space-y-1.5">
                    <label htmlFor="resize-w" className="text-sm font-medium text-zinc-300">Width (px)</label>
                    <input
                      id="resize-w"
                      type="number"
                      min={1}
                      max={8192}
                      value={resize.width}
                      onChange={(e) => handleResizeWidth(Math.max(1, parseInt(e.target.value, 10) || 1))}
                      className="w-full rounded-lg border border-white/10 bg-zinc-950 px-3 py-2 text-sm text-white focus:border-emerald-500 focus:outline-none"
                    />
                  </div>
                  <div className="space-y-1.5">
                    <label htmlFor="resize-h" className="text-sm font-medium text-zinc-300">Height (px)</label>
                    <input
                      id="resize-h"
                      type="number"
                      min={1}
                      max={8192}
                      value={resize.height}
                      onChange={(e) => handleResizeHeight(Math.max(1, parseInt(e.target.value, 10) || 1))}
                      className="w-full rounded-lg border border-white/10 bg-zinc-950 px-3 py-2 text-sm text-white focus:border-emerald-500 focus:outline-none"
                    />
                  </div>
                </div>

                <label className="flex cursor-pointer items-center gap-2.5">
                  <input
                    type="checkbox"
                    checked={resize.maintainAspect}
                    onChange={(e) => setResize((prev) => ({ ...prev, maintainAspect: e.target.checked }))}
                    className="size-4 rounded accent-emerald-500"
                  />
                  <span className="text-sm text-zinc-300">Maintain aspect ratio</span>
                </label>

                <div className="flex flex-wrap gap-2">
                  {[25, 50, 75, 100].map((pct) => (
                    <button
                      key={pct}
                      type="button"
                      onClick={() => {
                        const w = Math.round(image.naturalWidth * pct / 100);
                        const h = Math.round(image.naturalHeight * pct / 100);
                        setResize({ width: w, height: h, maintainAspect: true });
                      }}
                      className="rounded-md border border-white/10 bg-zinc-950 px-3 py-1.5 text-xs font-semibold text-zinc-300 hover:bg-zinc-800 hover:text-white"
                    >
                      {pct}%
                    </button>
                  ))}
                </div>

                <p className="text-xs text-zinc-500">
                  Original: {image.naturalWidth} × {image.naturalHeight}px
                </p>
              </div>
            )}

            {/* Crop Tab */}
            {activeTab === "crop" && (
              <div className="space-y-4 rounded-lg border border-white/10 bg-zinc-900 p-4">
                <p className="text-sm text-zinc-400">Set crop region by entering pixel coordinates manually.</p>
                <div className="grid gap-3 grid-cols-2">
                  {(["x", "y", "width", "height"] as const).map((field) => (
                    <div key={field} className="space-y-1.5">
                      <label htmlFor={`crop-${field}`} className="text-sm font-medium capitalize text-zinc-300">{field}</label>
                      <input
                        id={`crop-${field}`}
                        type="number"
                        min={0}
                        max={field === "x" || field === "width" ? image.naturalWidth : image.naturalHeight}
                        value={crop[field]}
                        onChange={(e) => {
                          const val = Math.max(0, parseInt(e.target.value, 10) || 0);
                          setCrop((prev) => ({ ...prev, [field]: val }));
                        }}
                        className="w-full rounded-lg border border-white/10 bg-zinc-950 px-3 py-2 text-sm text-white focus:border-emerald-500 focus:outline-none"
                      />
                    </div>
                  ))}
                </div>

                <div className="flex flex-wrap gap-2">
                  {[
                    { label: "1:1", w: Math.min(image.naturalWidth, image.naturalHeight), h: Math.min(image.naturalWidth, image.naturalHeight) },
                    { label: "16:9", w: image.naturalWidth, h: Math.round(image.naturalWidth * 9 / 16) },
                    { label: "4:3", w: image.naturalWidth, h: Math.round(image.naturalWidth * 3 / 4) },
                    { label: "Reset", w: image.naturalWidth, h: image.naturalHeight },
                  ].map((preset) => (
                    <button
                      key={preset.label}
                      type="button"
                      onClick={() => {
                        const w = Math.min(preset.w, image.naturalWidth);
                        const h = Math.min(preset.h, image.naturalHeight);
                        setCrop({ x: 0, y: 0, width: w, height: h });
                      }}
                      className="rounded-md border border-white/10 bg-zinc-950 px-3 py-1.5 text-xs font-semibold text-zinc-300 hover:bg-zinc-800 hover:text-white"
                    >
                      {preset.label}
                    </button>
                  ))}
                </div>
              </div>
            )}

            {/* Filters Tab */}
            {activeTab === "filters" && (
              <div className="grid gap-2 grid-cols-2 rounded-lg border border-white/10 bg-zinc-900 p-4">
                {(Object.keys(FILTER_LABELS) as FilterPreset[]).map((preset) => (
                  <button
                    key={preset}
                    type="button"
                    onClick={() => applyPreset(preset)}
                    className={cn(
                      "rounded-lg border px-3 py-2.5 text-sm font-semibold transition-colors",
                      filterPreset === preset
                        ? "border-emerald-500 bg-emerald-950 text-white"
                        : "border-white/10 bg-zinc-950 text-zinc-300 hover:bg-zinc-800 hover:text-white",
                    )}
                  >
                    {FILTER_LABELS[preset]}
                  </button>
                ))}
              </div>
            )}

            {/* Export Settings */}
            <div className="space-y-4 rounded-lg border border-white/10 bg-zinc-900 p-4">
              <p className="text-xs font-semibold uppercase text-zinc-400">Export Settings</p>

              <div className="space-y-1.5">
                <label htmlFor="output-format" className="text-sm font-medium text-zinc-300">Format</label>
                <select
                  id="output-format"
                  value={outputFormat}
                  onChange={(e) => setOutputFormat(e.target.value as typeof outputFormat)}
                  className="w-full rounded-lg border border-white/10 bg-zinc-950 px-3 py-2 text-sm text-white focus:border-emerald-500 focus:outline-none"
                >
                  <option value="image/jpeg">JPEG</option>
                  <option value="image/png">PNG (lossless)</option>
                  <option value="image/webp">WEBP</option>
                </select>
              </div>

              {outputFormat !== "image/png" && (
                <Slider
                  id="export-quality"
                  label="Quality"
                  value={quality}
                  min={10}
                  max={100}
                  step={5}
                  unit="%"
                  neutralAt={100}
                  onChange={setQuality}
                />
              )}

              <button
                type="button"
                onClick={handleDownload}
                disabled={loading}
                className="inline-flex w-full items-center justify-center gap-2 rounded-lg bg-emerald-600 px-5 py-3 text-sm font-semibold text-white transition-colors hover:bg-emerald-500 disabled:cursor-not-allowed disabled:bg-zinc-700 disabled:text-zinc-400"
              >
                {loading ? (
                  <><Loader2 className="size-4 animate-spin" aria-hidden="true" /><span>Exporting...</span></>
                ) : (
                  <><Download className="size-4" aria-hidden="true" /><span>Download Edited Image</span></>
                )}
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
