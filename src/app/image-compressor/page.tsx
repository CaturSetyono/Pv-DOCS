"use client";

import {
  useRef,
  useState,
  type ChangeEvent,
  type DragEvent,
  type KeyboardEvent,
} from "react";
import type { Options as CompressionOptions } from "browser-image-compression";
import {
  Download,
  ImageIcon,
  Loader2,
  Sliders,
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
  createFileId,
  downloadBlob,
  formatFileSize,
  getErrorMessage,
} from "@/lib/utils";

interface CompressedFile {
  id: string;
  file: File;
  name: string;
  originalSize: number;
  compressedSize?: number;
  status: "idle" | "compressing" | "done" | "error";
  compressedBlob?: Blob;
  errorMsg?: string;
}

type CompressionMode = "preset" | "size-limit";
type PresetQuality = "low" | "medium" | "high";

const modeOptions: {
  value: CompressionMode;
  label: string;
  description: string;
}[] = [
  { value: "preset", label: "Quality Presets", description: "Fast defaults" },
  { value: "size-limit", label: "Target Limit", description: "Exact KB cap" },
];

const presetOptions: {
  value: PresetQuality;
  label: string;
  description: string;
}[] = [
  { value: "low", label: "Low", description: "Smallest file" },
  { value: "medium", label: "Medium", description: "Balanced" },
  { value: "high", label: "High", description: "Clearer image" },
];

export default function ImageCompressor() {
  const [files, setFiles] = useState<CompressedFile[]>([]);
  const [mode, setMode] = useState<CompressionMode>("preset");
  const [preset, setPreset] = useState<PresetQuality>("medium");
  const [sizeLimitKB, setSizeLimitKB] = useState(200);
  const [isProcessing, setIsProcessing] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [statusMessage, setStatusMessage] = useState("");
  const fileInputRef = useRef<HTMLInputElement>(null);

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

  const resetProcessedFiles = () => {
    setFiles((previousFiles) =>
      previousFiles.map((file) =>
        file.status === "done" || file.status === "error"
          ? {
              ...file,
              status: "idle",
              compressedSize: undefined,
              compressedBlob: undefined,
              errorMsg: undefined,
            }
          : file,
      ),
    );
  };

  const addFiles = (newFiles: File[]) => {
    setError(null);

    const imageFiles = newFiles.filter((file) => {
      const nameLower = file.name.toLowerCase();
      return (
        ["image/jpeg", "image/png", "image/jpg"].includes(file.type) ||
        nameLower.endsWith(".jpg") ||
        nameLower.endsWith(".jpeg") ||
        nameLower.endsWith(".png")
      );
    });

    if (imageFiles.length !== newFiles.length) {
      setError("Only JPG and PNG image files are supported in this compressor.");
    }

    const formattedFiles: CompressedFile[] = imageFiles.map((file) => ({
      id: createFileId(),
      file,
      name: file.name,
      originalSize: file.size,
      status: "idle",
    }));

    setFiles((previousFiles) => {
      const updatedFiles = [...previousFiles, ...formattedFiles];
      setStatusMessage(`${formattedFiles.length} image(s) added to compressor queue.`);
      return updatedFiles;
    });

    if (fileInputRef.current) {
      fileInputRef.current.value = "";
    }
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

  const handleModeChange = (nextMode: CompressionMode) => {
    if (nextMode === mode) return;

    setMode(nextMode);
    resetProcessedFiles();
    setStatusMessage(
      nextMode === "preset"
        ? "Method switched to quality presets."
        : "Method switched to target size limit.",
    );
  };

  const handlePresetChange = (nextPreset: PresetQuality) => {
    if (nextPreset === preset) return;

    setPreset(nextPreset);
    resetProcessedFiles();
    setStatusMessage(`Preset set to ${nextPreset}.`);
  };

  const handleSizeLimitChange = (event: ChangeEvent<HTMLInputElement>) => {
    const nextValue = Math.max(10, Number.parseInt(event.target.value, 10) || 10);
    setSizeLimitKB(nextValue);
    resetProcessedFiles();
    setStatusMessage(`Target size limit set to ${nextValue} KB.`);
  };

  const buildCompressionOptions = (): CompressionOptions => {
    const compressionOptions: CompressionOptions = {
      useWebWorker: false,
      maxIteration: 12,
    };

    if (mode === "size-limit") {
      compressionOptions.maxSizeMB = sizeLimitKB / 1024;
      compressionOptions.initialQuality = 0.8;
      return compressionOptions;
    }

    if (preset === "low") {
      compressionOptions.maxSizeMB = 0.1;
      compressionOptions.initialQuality = 0.5;
      compressionOptions.maxWidthOrHeight = 1024;
      return compressionOptions;
    }

    if (preset === "medium") {
      compressionOptions.maxSizeMB = 0.4;
      compressionOptions.initialQuality = 0.75;
      compressionOptions.maxWidthOrHeight = 1600;
      return compressionOptions;
    }

    compressionOptions.maxSizeMB = 1;
    compressionOptions.initialQuality = 0.9;
    compressionOptions.maxWidthOrHeight = 2048;
    return compressionOptions;
  };

  const handleCompress = async () => {
    if (files.length === 0) return;

    setIsProcessing(true);
    setError(null);
    setStatusMessage("Compressing images in local memory...");

    const imageCompression = (await import("browser-image-compression")).default;
    const compressionOptions = buildCompressionOptions();

    setFiles((previousFiles) =>
      previousFiles.map((file) =>
        file.status === "done"
          ? file
          : { ...file, status: "compressing", errorMsg: undefined },
      ),
    );

    for (const currentFile of files) {
      if (currentFile.status === "done") continue;

      try {
        const compressedFile = await imageCompression(currentFile.file, compressionOptions);

        setFiles((previousFiles) =>
          previousFiles.map((file) =>
            file.id === currentFile.id
              ? {
                  ...file,
                  status: "done",
                  compressedSize: compressedFile.size,
                  compressedBlob: compressedFile,
                }
              : file,
          ),
        );
      } catch (compressionError: unknown) {
        console.error("Compression error:", compressionError);
        setFiles((previousFiles) =>
          previousFiles.map((file) =>
            file.id === currentFile.id
              ? {
                  ...file,
                  status: "error",
                  errorMsg: getErrorMessage(compressionError, "Compression failed."),
                }
              : file,
          ),
        );
      }
    }

    setIsProcessing(false);
    setStatusMessage("Image compression complete.");
  };

  const downloadFile = (item: CompressedFile) => {
    if (!item.compressedBlob) return;
    downloadBlob(item.compressedBlob, `compressed_${item.name}`);
  };

  return (
    <div className="mx-auto max-w-5xl space-y-8">
      <div className="sr-only" aria-live="polite" aria-atomic="true">
        {statusMessage}
      </div>

      <ToolHeader
        icon={Sliders}
        eyebrow="local image compression"
        title="Image Compressor"
        description="Reduce JPG and PNG file sizes in browser memory. Choose a quality preset or set a target maximum size for strict upload portals."
      />

      <div className="grid gap-5 rounded-lg border border-white/10 bg-zinc-900 p-5 md:grid-cols-2">
        <SegmentedControl
          legend="Compression method"
          name="compression-method"
          value={mode}
          options={modeOptions}
          onChange={handleModeChange}
          disabled={isProcessing}
        />

        {mode === "preset" ? (
          <SegmentedControl
            legend="Preset quality"
            name="preset-quality"
            value={preset}
            options={presetOptions}
            onChange={handlePresetChange}
            disabled={isProcessing}
            columns="three"
          />
        ) : (
          <div className="space-y-3">
            <label
              htmlFor="size-limit-input"
              className="block text-sm font-semibold text-white"
            >
              Target maximum size
            </label>
            <div className="grid gap-2 sm:grid-cols-[9rem_minmax(0,1fr)] sm:items-center">
              <input
                id="size-limit-input"
                type="number"
                min="10"
                max="10000"
                value={sizeLimitKB}
                onChange={handleSizeLimitChange}
                disabled={isProcessing}
                className="w-full rounded-md border border-white/10 bg-zinc-950 px-3 py-2 font-mono text-sm font-semibold text-white transition-colors focus:border-emerald-500 focus:outline-none disabled:cursor-not-allowed disabled:opacity-60"
              />
              <p className="text-pretty text-xs leading-5 text-zinc-400">
                KB. Use 200 KB for common job or government portal limits.
              </p>
            </div>
          </div>
        )}
      </div>

      <UploadPanel
        inputRef={fileInputRef}
        accept="image/png,image/jpeg,image/jpg"
        label="Drop images here, or click to browse"
        description="Supports PNG and JPG/JPEG files."
        activeLabel="Drop images to compress!"
        activeDescription="Release to immediately add images to the compression queue."
        ariaLabel="Upload images for compression. Click or press Enter to browse files."
        icon={ImageIcon}
        onFileChange={handleFileChange}
        onDrop={handleDrop}
        onKeyDown={handleKeyDownDropzone}
      />

      {error && <InlineError message={error} onDismiss={() => setError(null)} />}

      {files.length > 0 && (
        <section aria-label="Image Compression Queue" className="space-y-5">
          <QueueHeader
            title={`Selected Images (${files.length})`}
            disabled={isProcessing}
            onClear={() => {
              setFiles([]);
              setStatusMessage("Queue cleared.");
            }}
          />

          <div className="overflow-hidden rounded-lg border border-white/10 bg-zinc-900">
            <div className="hidden grid-cols-[minmax(0,2fr)_1fr_1fr_1fr_auto] gap-3 border-b border-white/10 bg-zinc-950 p-4 text-xs font-semibold uppercase text-zinc-400 sm:grid">
              <div>File name</div>
              <div>Original</div>
              <div>Compressed</div>
              <div>Savings</div>
              <div className="text-right">Action</div>
            </div>

            <div className="divide-y divide-white/10">
              {files.map((imageFile) => {
                const reduction = imageFile.compressedSize
                  ? Math.max(
                      0,
                      (1 - imageFile.compressedSize / imageFile.originalSize) * 100,
                    )
                  : null;

                return (
                  <div
                    key={imageFile.id}
                    className="grid gap-3 p-4 text-sm transition-colors hover:bg-zinc-950/60 sm:grid-cols-[minmax(0,2fr)_1fr_1fr_1fr_auto] sm:items-center"
                  >
                    <div className="flex min-w-0 items-center gap-3">
                      <ImageIcon className="size-5 shrink-0 text-emerald-300" aria-hidden="true" />
                      <span
                        className="truncate font-semibold text-white"
                        title={imageFile.name}
                      >
                        {imageFile.name}
                      </span>
                    </div>

                    <div>
                      <span className="mr-1 text-xs font-semibold uppercase text-zinc-500 sm:hidden">
                        Original:
                      </span>
                      <span className="font-mono text-xs text-zinc-300">
                        {formatFileSize(imageFile.originalSize)}
                      </span>
                    </div>

                    <div>
                      <span className="mr-1 text-xs font-semibold uppercase text-zinc-500 sm:hidden">
                        Compressed:
                      </span>
                      {imageFile.status === "compressing" && (
                        <span className="inline-flex items-center gap-1.5 text-xs font-semibold text-amber-300">
                          <Loader2 className="size-3.5 animate-spin" aria-hidden="true" />
                          Compressing
                        </span>
                      )}
                      {imageFile.status === "error" && (
                        <span className="text-xs font-semibold text-red-300" title={imageFile.errorMsg}>
                          Failed
                        </span>
                      )}
                      {imageFile.status === "done" && imageFile.compressedSize && (
                        <span className="font-mono text-xs font-semibold text-white">
                          {formatFileSize(imageFile.compressedSize)}
                        </span>
                      )}
                      {imageFile.status === "idle" && (
                        <span className="font-mono text-xs text-zinc-500">-</span>
                      )}
                    </div>

                    <div>
                      <span className="mr-1 text-xs font-semibold uppercase text-zinc-500 sm:hidden">
                        Savings:
                      </span>
                      {imageFile.status === "done" && reduction !== null ? (
                        <span className="inline-flex rounded-md border border-emerald-500/30 bg-emerald-950 px-2 py-0.5 font-mono text-xs font-semibold text-emerald-200">
                          -{reduction.toFixed(0)}%
                        </span>
                      ) : (
                        <span className="font-mono text-xs text-zinc-500">-</span>
                      )}
                    </div>

                    <div className="flex items-center gap-2 sm:justify-end">
                      {imageFile.status === "done" && imageFile.compressedBlob && (
                        <button
                          type="button"
                          onClick={() => downloadFile(imageFile)}
                          className="inline-flex items-center gap-2 rounded-md border border-white/10 bg-zinc-950 px-3 py-2 text-xs font-semibold text-white transition-colors hover:bg-zinc-800"
                          aria-label={`Download compressed ${imageFile.name}`}
                          title="Download"
                        >
                          <Download className="size-3.5" aria-hidden="true" />
                          <span>Download</span>
                        </button>
                      )}
                      {imageFile.status !== "compressing" && (
                        <button
                          type="button"
                          onClick={() => deleteFile(imageFile.id)}
                          disabled={isProcessing}
                          className="inline-flex size-9 items-center justify-center rounded-md border border-white/10 bg-zinc-950 text-red-300 transition-colors hover:bg-red-950 hover:text-red-100 disabled:cursor-not-allowed disabled:opacity-50"
                          aria-label={`Remove ${imageFile.name}`}
                          title="Remove"
                        >
                          <Trash2 className="size-4" aria-hidden="true" />
                        </button>
                      )}
                    </div>
                  </div>
                );
              })}
            </div>
          </div>

          <ActionPanel
            summary={
              <>
                Active settings:{" "}
                <span className="font-mono text-emerald-300">
                  {mode === "preset"
                    ? `Preset ${preset.toUpperCase()}`
                    : `Limit ${sizeLimitKB} KB`}
                </span>
              </>
            }
            detail="Compression is performed locally in this browser tab."
          >
            <button
              type="button"
              onClick={handleCompress}
              disabled={isProcessing || files.length === 0}
              className="inline-flex w-full items-center justify-center gap-2 rounded-lg bg-emerald-600 px-5 py-3 text-sm font-semibold text-white transition-colors hover:bg-emerald-500 disabled:cursor-not-allowed disabled:bg-zinc-700 disabled:text-zinc-400"
            >
              {isProcessing ? (
                <>
                  <Loader2 className="size-4 animate-spin" aria-hidden="true" />
                  <span>Compressing...</span>
                </>
              ) : (
                <>
                  <Sliders className="size-4" aria-hidden="true" />
                  <span>Compress Images</span>
                </>
              )}
            </button>
          </ActionPanel>
        </section>
      )}
    </div>
  );
}
