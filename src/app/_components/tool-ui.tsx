"use client";

import {
  useRef,
  useState,
  type ChangeEvent,
  type DragEvent,
  type KeyboardEvent,
  type ReactNode,
  type RefObject,
} from "react";
import type { LucideIcon } from "lucide-react";
import { ArrowDownCircle, Sparkles, Upload, X } from "lucide-react";
import { cn } from "@/lib/utils";

interface ToolHeaderProps {
  icon: LucideIcon;
  eyebrow: string;
  title: string;
  description: string;
}

interface UploadPanelProps {
  inputRef: RefObject<HTMLInputElement | null>;
  accept: string;
  label: string;
  description: string;
  ariaLabel: string;
  onFileChange: (event: ChangeEvent<HTMLInputElement>) => void;
  onDrop: (event: DragEvent<HTMLDivElement>) => void;
  onKeyDown: (event: KeyboardEvent<HTMLDivElement>) => void;
  activeLabel?: string;
  activeDescription?: string;
  icon?: LucideIcon;
}

interface InlineErrorProps {
  message: string;
  onDismiss: () => void;
}

interface QueueHeaderProps {
  title: string;
  onClear: () => void;
  disabled?: boolean;
}

interface ActionPanelProps {
  summary: ReactNode;
  detail: ReactNode;
  children: ReactNode;
}

interface SegmentedOption<TValue extends string> {
  value: TValue;
  label: string;
  description?: string;
}

interface SegmentedControlProps<TValue extends string> {
  legend: string;
  name: string;
  value: TValue;
  options: SegmentedOption<TValue>[];
  onChange: (value: TValue) => void;
  disabled?: boolean;
  columns?: "two" | "three" | "four";
}

export function ToolHeader({
  icon: Icon,
  eyebrow,
  title,
  description,
}: ToolHeaderProps) {
  return (
    <div className="space-y-3">
      <div className="inline-flex items-center gap-2 rounded-md border border-emerald-500/30 bg-emerald-950 px-3 py-1 text-xs font-semibold uppercase text-emerald-300">
        <Icon className="size-3.5" aria-hidden="true" />
        <span>{eyebrow}</span>
      </div>
      <div className="space-y-2">
        <h1 className="text-balance text-3xl font-bold text-white sm:text-4xl">
          {title}
        </h1>
        <p className="max-w-3xl text-pretty text-sm leading-6 text-zinc-400 sm:text-base">
          {description}
        </p>
      </div>
    </div>
  );
}

export function UploadPanel({
  inputRef,
  accept,
  label,
  description,
  ariaLabel,
  onFileChange,
  onDrop,
  onKeyDown,
  activeLabel = "Drop files here to upload",
  activeDescription = "Release to immediately add your files (100% private in browser memory)",
  icon: Icon = Upload,
}: UploadPanelProps) {
  const [isDragActive, setIsDragActive] = useState(false);
  const dragCounter = useRef(0);

  const handleDragEnter = (event: DragEvent<HTMLDivElement>) => {
    event.preventDefault();
    event.stopPropagation();
    dragCounter.current += 1;
    if (event.dataTransfer?.items && event.dataTransfer.items.length > 0) {
      setIsDragActive(true);
    }
  };

  const handleDragOver = (event: DragEvent<HTMLDivElement>) => {
    event.preventDefault();
    event.stopPropagation();
    if (!isDragActive) {
      setIsDragActive(true);
    }
  };

  const handleDragLeave = (event: DragEvent<HTMLDivElement>) => {
    event.preventDefault();
    event.stopPropagation();
    dragCounter.current -= 1;
    if (dragCounter.current <= 0) {
      dragCounter.current = 0;
      setIsDragActive(false);
    }
  };

  const handleDropInternal = (event: DragEvent<HTMLDivElement>) => {
    event.preventDefault();
    event.stopPropagation();
    dragCounter.current = 0;
    setIsDragActive(false);
    onDrop(event);
  };

  return (
    <div
      role="button"
      tabIndex={0}
      aria-label={ariaLabel}
      onKeyDown={onKeyDown}
      onDragEnter={handleDragEnter}
      onDragOver={handleDragOver}
      onDragLeave={handleDragLeave}
      onDrop={handleDropInternal}
      onClick={() => inputRef.current?.click()}
      className={cn(
        "group relative flex min-h-56 cursor-pointer flex-col items-center justify-center gap-4 rounded-xl border-2 border-dashed p-6 text-center transition-all duration-200 focus-visible:rounded-xl sm:p-10",
        isDragActive
          ? "border-emerald-400 bg-emerald-950/70 shadow-[0_0_35px_rgba(16,185,129,0.3)] ring-4 ring-emerald-500/40 scale-[1.015] -translate-y-0.5"
          : "border-zinc-700 bg-zinc-900/70 hover:border-emerald-500 hover:bg-zinc-900/90 hover:shadow-lg hover:shadow-emerald-950/20",
      )}
    >
      <input
        ref={inputRef}
        type="file"
        multiple
        accept={accept}
        onChange={onFileChange}
        className="hidden"
        tabIndex={-1}
      />

      <div
        className={cn(
          "flex size-14 items-center justify-center rounded-xl transition-all duration-200",
          isDragActive
            ? "border-2 border-emerald-400 bg-emerald-500 text-zinc-950 scale-110 shadow-lg shadow-emerald-500/40 animate-bounce"
            : "border border-emerald-500/30 bg-emerald-950 text-emerald-300 group-hover:scale-105 group-hover:border-emerald-400/50",
        )}
      >
        {isDragActive ? (
          <ArrowDownCircle className="size-7" aria-hidden="true" />
        ) : (
          <Icon className="size-6" aria-hidden="true" />
        )}
      </div>

      <div className="pointer-events-none space-y-1.5 max-w-md">
        {isDragActive ? (
          <>
            <div className="inline-flex items-center gap-1.5 rounded-full border border-emerald-400/40 bg-emerald-900/80 px-3 py-0.5 text-xs font-semibold text-emerald-200 animate-pulse">
              <Sparkles className="size-3.5" aria-hidden="true" />
              <span>Release to drop</span>
            </div>
            <p className="text-balance text-lg font-bold text-emerald-200 sm:text-xl">
              {activeLabel}
            </p>
            <p className="text-pretty text-xs leading-5 text-emerald-300/80">
              {activeDescription}
            </p>
          </>
        ) : (
          <>
            <p className="text-balance text-base font-semibold text-white sm:text-lg">
              {label}
            </p>
            <p className="text-pretty text-xs leading-5 text-zinc-400">
              {description}
            </p>
          </>
        )}
      </div>
    </div>
  );
}

export function InlineError({ message, onDismiss }: InlineErrorProps) {
  return (
    <div
      role="alert"
      className="grid gap-3 rounded-lg border border-red-500/30 bg-red-950/60 p-4 text-sm text-red-100 sm:grid-cols-[minmax(0,1fr)_auto] sm:items-center"
    >
      <span className="text-pretty">{message}</span>
      <button
        type="button"
        onClick={onDismiss}
        className="inline-flex size-8 items-center justify-center rounded-md text-red-200 transition-colors hover:bg-red-900 focus-visible:rounded-md"
        aria-label="Dismiss error message"
        title="Dismiss"
      >
        <X className="size-4" aria-hidden="true" />
      </button>
    </div>
  );
}

export function QueueHeader({ title, onClear, disabled }: QueueHeaderProps) {
  return (
    <div className="flex items-center justify-between gap-4 border-b border-white/10 pb-3">
      <h2 className="text-xs font-semibold uppercase text-zinc-400">{title}</h2>
      <button
        type="button"
        onClick={onClear}
        disabled={disabled}
        className="rounded-md px-3 py-1.5 text-xs font-semibold text-red-300 transition-colors hover:bg-red-950 disabled:cursor-not-allowed disabled:opacity-50"
      >
        Clear Queue
      </button>
    </div>
  );
}

export function ActionPanel({ summary, detail, children }: ActionPanelProps) {
  return (
    <div className="grid gap-5 rounded-lg border border-white/10 bg-zinc-900 p-5 sm:grid-cols-[minmax(0,1fr)_auto] sm:items-center">
      <div className="min-w-0 space-y-1">
        <div className="text-sm font-semibold text-white">{summary}</div>
        <div className="text-pretty text-xs leading-5 text-zinc-400">{detail}</div>
      </div>
      <div className="flex w-full flex-col gap-3 sm:w-auto sm:flex-row sm:justify-end">
        {children}
      </div>
    </div>
  );
}

export function SegmentedControl<TValue extends string>({
  legend,
  name,
  value,
  options,
  onChange,
  disabled,
  columns = "two",
}: SegmentedControlProps<TValue>) {
  const gridClass =
    columns === "four"
      ? "grid-cols-2 sm:grid-cols-4"
      : columns === "three"
        ? "grid-cols-1 sm:grid-cols-3"
        : "grid-cols-1 sm:grid-cols-2";

  return (
    <fieldset className="space-y-3" disabled={disabled}>
      <legend className="text-sm font-semibold text-white">{legend}</legend>
      <div className={cn("grid gap-2 rounded-lg border border-white/10 bg-zinc-950 p-1", gridClass)}>
        {options.map((option) => {
          const selected = value === option.value;

          return (
            <label
              key={option.value}
              className={cn(
                "min-w-0 cursor-pointer rounded-md border px-3 py-2 transition-colors",
                selected
                  ? "border-emerald-500 bg-emerald-950 text-white"
                  : "border-transparent text-zinc-400 hover:bg-zinc-900 hover:text-white",
                disabled && "cursor-not-allowed opacity-60",
              )}
            >
              <input
                type="radio"
                name={name}
                value={option.value}
                checked={selected}
                disabled={disabled}
                onChange={() => onChange(option.value)}
                className="sr-only"
              />
              <span className="block truncate text-sm font-semibold">{option.label}</span>
              {option.description && (
                <span className="block truncate text-xs text-zinc-400">
                  {option.description}
                </span>
              )}
            </label>
          );
        })}
      </div>
    </fieldset>
  );
}
