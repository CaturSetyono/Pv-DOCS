"use client";

import {
  useRef,
  useState,
  type ChangeEvent,
  type DragEvent,
  type KeyboardEvent,
} from "react";
import JSZip from "jszip";
import {
  Check,
  Download,
  ImageIcon,
  Loader2,
  RefreshCw,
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
  getBaseName,
  getErrorMessage,
} from "@/lib/utils";

type TargetFormat = "png" | "jpg" | "webp" | "svg";

interface ImageFile {
  id: string;
  file: File;
  name: string;
  size: number;
  status: "idle" | "converting" | "done" | "error";
  convertedBlob?: Blob;
  errorMsg?: string;
}

const targetFormatOptions: {
  value: TargetFormat;
  label: string;
  description: string;
}[] = [
  { value: "png", label: "PNG", description: "Lossless + alpha" },
  { value: "jpg", label: "JPG", description: "Smaller photos" },
  { value: "webp", label: "WEBP", description: "Modern web" },
  { value: "svg", label: "SVG", description: "Vector container" },
];

export default function ImageConverter() {
  const [files, setFiles] = useState<ImageFile[]>([]);
  const [targetFormat, setTargetFormat] = useState<TargetFormat>("png");
  const [isProcessing, setIsProcessing] = useState(false);
  const [globalError, setGlobalError] = useState<string | null>(null);
  const [statusMessage, setStatusMessage] = useState("");
  const fileInputRef = useRef<HTMLInputElement>(null);

  const completedCount = files.filter((file) => file.status === "done").length;
  const hasDoneFiles = completedCount > 0;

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
    setGlobalError(null);

    const validExtensions = [".jpg", ".jpeg", ".png", ".webp", ".heic", ".svg"];
    const imageFiles = newFiles.filter((file) => {
      const nameLower = file.name.toLowerCase();
      return (
        validExtensions.some((extension) => nameLower.endsWith(extension)) ||
        file.type.startsWith("image/") ||
        file.type === "image/svg+xml"
      );
    });

    if (imageFiles.length !== newFiles.length) {
      setGlobalError(
        "Some files were skipped. Only image formats (.jpg, .png, .webp, .heic, .svg) are supported.",
      );
    }

    const formattedFiles: ImageFile[] = imageFiles.map((file) => ({
      id: createFileId(),
      file,
      name: file.name,
      size: file.size,
      status: "idle",
    }));

    setFiles((previousFiles) => {
      const updatedFiles = [...previousFiles, ...formattedFiles];
      setStatusMessage(`${formattedFiles.length} image(s) added to converter queue.`);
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

  const handleTargetFormatChange = (format: TargetFormat) => {
    setTargetFormat(format);
    setFiles((previousFiles) =>
      previousFiles.map((file) =>
        file.status === "done" || file.status === "error"
          ? {
              ...file,
              status: "idle",
              convertedBlob: undefined,
              errorMsg: undefined,
            }
          : file,
      ),
    );
    setStatusMessage(`Target format set to ${format.toUpperCase()}.`);
  };

  const convertHeicToJpeg = async (file: File): Promise<Blob> => {
    const heic2any = (await import("heic2any")).default;
    const result = await heic2any({
      blob: file,
      toType: "image/jpeg",
    });

    return Array.isArray(result) ? result[0] : result;
  };

  const convertBlobToTargetFormat = async (sourceBlob: Blob): Promise<Blob> => {
    if (targetFormat === "svg" && sourceBlob.type === "image/svg+xml") {
      return sourceBlob;
    }

    return new Promise((resolve, reject) => {
      const reader = new FileReader();

      reader.onload = (event) => {
        const result = event.target?.result;

        if (typeof result !== "string") {
          reject(new Error("File reader did not return an image data URL."));
          return;
        }

        const image = new Image();

        image.onload = () => {
          const width = image.naturalWidth || 300;
          const height = image.naturalHeight || 150;

          if (targetFormat === "svg") {
            const svgMarkup = `<svg xmlns="http://www.w3.org/2000/svg" xmlns:xlink="http://www.w3.org/1999/xlink" viewBox="0 0 ${width} ${height}" width="${width}" height="${height}">\n  <image href="${result}" width="${width}" height="${height}"/>\n</svg>`;
            resolve(new Blob([svgMarkup], { type: "image/svg+xml;charset=utf-8" }));
            return;
          }

          const canvas = document.createElement("canvas");
          canvas.width = width;
          canvas.height = height;

          const context = canvas.getContext("2d");
          if (!context) {
            reject(new Error("2D canvas context is unavailable."));
            return;
          }

          if (targetFormat === "jpg") {
            context.fillStyle = "#ffffff";
            context.fillRect(0, 0, width, height);
          }

          context.drawImage(image, 0, 0);

          let mimeType = "image/png";
          if (targetFormat === "jpg") mimeType = "image/jpeg";
          if (targetFormat === "webp") mimeType = "image/webp";

          canvas.toBlob(
            (blob) => {
              if (blob) {
                resolve(blob);
              } else {
                reject(new Error("Canvas export failed."));
              }
            },
            mimeType,
            0.95,
          );
        };

        image.onerror = () => {
          reject(new Error("Unsupported image format or corrupted file."));
        };
        image.src = result;
      };

      reader.onerror = () => {
        reject(new Error("Failed to read image file."));
      };
      reader.readAsDataURL(sourceBlob);
    });
  };

  const handleConvert = async () => {
    if (files.length === 0) return;

    setIsProcessing(true);
    setGlobalError(null);
    setStatusMessage(`Converting ${files.length} image(s) to ${targetFormat.toUpperCase()}...`);

    setFiles((previousFiles) =>
      previousFiles.map((file) =>
        file.status === "done"
          ? file
          : { ...file, status: "converting", errorMsg: undefined },
      ),
    );

    for (const currentFile of files) {
      if (currentFile.status === "done") continue;

      try {
        const activeBlob = currentFile.name.toLowerCase().endsWith(".heic")
          ? await convertHeicToJpeg(currentFile.file)
          : currentFile.file;

        const convertedBlob = await convertBlobToTargetFormat(activeBlob);

        setFiles((previousFiles) =>
          previousFiles.map((file) =>
            file.id === currentFile.id
              ? { ...file, status: "done", convertedBlob }
              : file,
          ),
        );
      } catch (conversionError: unknown) {
        console.error(conversionError);
        setFiles((previousFiles) =>
          previousFiles.map((file) =>
            file.id === currentFile.id
              ? {
                  ...file,
                  status: "error",
                  errorMsg: getErrorMessage(conversionError, "Conversion process failed."),
                }
              : file,
          ),
        );
      }
    }

    setIsProcessing(false);
    setStatusMessage("Image conversion completed.");
  };

  const downloadSingle = (item: ImageFile) => {
    if (!item.convertedBlob) return;

    downloadBlob(item.convertedBlob, `${getBaseName(item.name)}.${targetFormat}`);
  };

  const downloadAllZip = async () => {
    const completedFiles = files.filter((file) => file.status === "done" && file.convertedBlob);
    if (completedFiles.length === 0) return;

    setStatusMessage("Generating ZIP archive...");
    const zip = new JSZip();

    completedFiles.forEach((item) => {
      if (!item.convertedBlob) return;
      zip.file(`${getBaseName(item.name)}.${targetFormat}`, item.convertedBlob);
    });

    const zipContent = await zip.generateAsync({ type: "blob" });
    downloadBlob(zipContent, `converted_images_${Date.now()}.zip`);
    setStatusMessage("ZIP downloaded successfully.");
  };

  return (
    <div className="mx-auto max-w-5xl space-y-8">
      <div className="sr-only" aria-live="polite" aria-atomic="true">
        {statusMessage}
      </div>

      <ToolHeader
        icon={RefreshCw}
        eyebrow="canvas + zip"
        title="Image Converter"
        description="Batch convert JPG, PNG, WEBP, SVG, and HEIC files locally in browser memory, then download single images or one ZIP archive."
      />

      <div className="rounded-lg border border-white/10 bg-zinc-900 p-5">
        <SegmentedControl
          legend="Target output format"
          name="target-format"
          value={targetFormat}
          options={targetFormatOptions}
          onChange={handleTargetFormatChange}
          disabled={isProcessing}
          columns="four"
        />
      </div>

      <UploadPanel
        inputRef={fileInputRef}
        accept="image/*,.heic,.svg"
        label="Drop images or SVG files here, or click to browse"
        description="Supports PNG, JPG, WEBP, SVG, and iPhone HEIC files."
        activeLabel="Drop images or SVG vectors here!"
        activeDescription="Release to immediately add files to the conversion queue."
        ariaLabel="Upload images for conversion. Click or press Enter to browse files."
        onFileChange={handleFileChange}
        onDrop={handleDrop}
        onKeyDown={handleKeyDownDropzone}
      />

      {globalError && (
        <InlineError message={globalError} onDismiss={() => setGlobalError(null)} />
      )}

      {files.length > 0 && (
        <section aria-label="Image Conversion Queue" className="space-y-5">
          <QueueHeader
            title={`Selected Images (${files.length})`}
            disabled={isProcessing}
            onClear={() => {
              setFiles([]);
              setStatusMessage("Queue cleared.");
            }}
          />

          <div className="space-y-3">
            {files.map((imageFile) => (
              <div
                key={imageFile.id}
                className="grid gap-3 rounded-lg border border-white/10 bg-zinc-900 p-4 transition-colors hover:border-zinc-600 sm:grid-cols-[minmax(0,1fr)_auto] sm:items-center"
              >
                <div className="flex min-w-0 items-center gap-3">
                  <ImageIcon className="size-5 shrink-0 text-emerald-300" aria-hidden="true" />
                  <div className="min-w-0">
                    <p
                      className="truncate text-sm font-semibold text-white"
                      title={imageFile.name}
                    >
                      {imageFile.name}
                    </p>
                    <p className="font-mono text-xs text-zinc-400">
                      {formatFileSize(imageFile.size)}
                    </p>
                  </div>
                </div>

                <div className="flex flex-wrap items-center gap-2 sm:justify-end">
                  {imageFile.status === "converting" && (
                    <span className="inline-flex items-center gap-1.5 rounded-md border border-amber-500/30 bg-amber-950 px-2.5 py-1 text-xs font-semibold text-amber-200">
                      <Loader2 className="size-3.5 animate-spin" aria-hidden="true" />
                      <span>Converting</span>
                    </span>
                  )}
                  {imageFile.status === "error" && (
                    <span
                      className="rounded-md border border-red-500/30 bg-red-950 px-2.5 py-1 text-xs font-semibold text-red-200"
                      title={imageFile.errorMsg}
                    >
                      Failed
                    </span>
                  )}
                  {imageFile.status === "done" && (
                    <span className="inline-flex items-center gap-1.5 rounded-md border border-emerald-500/30 bg-emerald-950 px-2.5 py-1 text-xs font-semibold text-emerald-200">
                      <Check className="size-3.5" aria-hidden="true" />
                      <span>Ready</span>
                    </span>
                  )}

                  {imageFile.status === "done" && imageFile.convertedBlob && (
                    <button
                      type="button"
                      onClick={() => downloadSingle(imageFile)}
                      className="inline-flex size-9 items-center justify-center rounded-md border border-white/10 bg-zinc-950 text-zinc-200 transition-colors hover:bg-zinc-800 hover:text-white"
                      aria-label={`Download converted ${imageFile.name}`}
                      title="Download"
                    >
                      <Download className="size-4" aria-hidden="true" />
                    </button>
                  )}
                  {imageFile.status !== "converting" && (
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
            ))}
          </div>

          <ActionPanel
            summary={
              <>
                Target format:{" "}
                <span className="font-mono text-emerald-300">
                  {targetFormat.toUpperCase()}
                </span>
              </>
            }
            detail="Files remain local to browser memory during conversion."
          >
            <button
              type="button"
              onClick={handleConvert}
              disabled={isProcessing || files.length === 0}
              className="inline-flex w-full items-center justify-center gap-2 rounded-lg bg-emerald-600 px-5 py-3 text-sm font-semibold text-white transition-colors hover:bg-emerald-500 disabled:cursor-not-allowed disabled:bg-zinc-700 disabled:text-zinc-400"
            >
              {isProcessing ? (
                <>
                  <Loader2 className="size-4 animate-spin" aria-hidden="true" />
                  <span>Processing...</span>
                </>
              ) : (
                <>
                  <RefreshCw className="size-4" aria-hidden="true" />
                  <span>Convert Images</span>
                </>
              )}
            </button>

            {hasDoneFiles && files.length > 1 && (
              <button
                type="button"
                onClick={downloadAllZip}
                className="inline-flex w-full items-center justify-center gap-2 rounded-lg border border-white/10 bg-zinc-950 px-5 py-3 text-sm font-semibold text-white transition-colors hover:bg-zinc-800"
              >
                <Download className="size-4" aria-hidden="true" />
                <span>Download ZIP ({completedCount})</span>
              </button>
            )}
          </ActionPanel>
        </section>
      )}
    </div>
  );
}
