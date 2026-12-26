"use client";

import * as React from "react";
import {
  AlertCircle,
  CheckCircle2,
  FileUp,
  Film,
  Image as ImageIcon,
  Loader2,
  UploadCloud,
  X,
} from "lucide-react";
import { Button } from "@/components/ui/button";
import { Progress } from "@/components/ui/progress";
import { cn } from "@/lib/utils";

export type UploadIntent = "thumbnail" | "trailer" | "lesson_video" | "attachment";

export interface ImageKitUploadResult {
  fileId: string;
  filePath: string;
  url: string;
  name: string;
  size: number;
  mimeType: string;
  durationSeconds?: number;
}

interface ImageKitAuthResponse {
  token: string;
  expire: number;
  signature: string;
  publicKey: string;
  urlEndpoint: string;
  folder: string;
  isPrivateFile: boolean;
  maxFileSizeBytes: number;
  error?: string;
}

interface ImageKitUploaderProps {
  intent: UploadIntent;
  courseId?: string;
  lessonId?: string;
  label: string;
  helperText?: string;
  accept: string;
  maxSizeLabel: string;
  compact?: boolean;
  disabled?: boolean;
  onUploaded: (result: ImageKitUploadResult) => void | Promise<void>;
}

function formatBytes(bytes: number): string {
  if (bytes < 1024) return `${bytes} B`;
  if (bytes < 1024 * 1024) return `${(bytes / 1024).toFixed(1)} KB`;
  if (bytes < 1024 * 1024 * 1024) {
    return `${(bytes / (1024 * 1024)).toFixed(1)} MB`;
  }
  return `${(bytes / (1024 * 1024 * 1024)).toFixed(2)} GB`;
}

function readVideoDurationSeconds(file: File): Promise<number | undefined> {
  return new Promise((resolve) => {
    if (!file.type.startsWith("video/")) {
      resolve(undefined);
      return;
    }
    const video = document.createElement("video");
    video.preload = "metadata";
    const url = URL.createObjectURL(file);
    const cleanup = () => {
      URL.revokeObjectURL(url);
      video.remove();
    };
    const timer = window.setTimeout(() => {
      cleanup();
      resolve(undefined);
    }, 5000);

    video.onloadedmetadata = () => {
      window.clearTimeout(timer);
      const dur = Number.isFinite(video.duration)
        ? Math.round(video.duration)
        : undefined;
      cleanup();
      resolve(dur);
    };
    video.onerror = () => {
      window.clearTimeout(timer);
      cleanup();
      resolve(undefined);
    };
    video.src = url;
  });
}

export function ImageKitUploader({
  intent,
  courseId,
  lessonId,
  label,
  helperText,
  accept,
  maxSizeLabel,
  compact = false,
  disabled = false,
  onUploaded,
}: ImageKitUploaderProps) {
  const inputId = React.useId();
  const inputRef = React.useRef<HTMLInputElement>(null);
  const xhrRef = React.useRef<XMLHttpRequest | null>(null);

  const [dragging, setDragging] = React.useState(false);
  const [uploading, setUploading] = React.useState(false);
  const [progress, setProgress] = React.useState(0);
  const [activeFileName, setActiveFileName] = React.useState<string | null>(
    null
  );
  const [activeFileSize, setActiveFileSize] = React.useState<number | null>(
    null
  );
  const [error, setError] = React.useState<string | null>(null);
  const [successMsg, setSuccessMsg] = React.useState<string | null>(null);

  React.useEffect(() => {
    return () => {
      xhrRef.current?.abort();
    };
  }, []);

  const cancelUpload = () => {
    xhrRef.current?.abort();
    xhrRef.current = null;
    setUploading(false);
    setProgress(0);
    setActiveFileName(null);
    setActiveFileSize(null);
    setError("Upload cancelled.");
  };

  const uploadFile = async (file: File) => {
    setError(null);
    setSuccessMsg(null);
    setUploading(true);
    setProgress(2);
    setActiveFileName(file.name);
    setActiveFileSize(file.size);

    try {
      const [authRes, durationSeconds] = await Promise.all([
        fetch("/api/admin/imagekit-auth", {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({ intent, courseId, lessonId }),
        }),
        intent === "lesson_video" || intent === "trailer"
          ? readVideoDurationSeconds(file)
          : Promise.resolve(undefined),
      ]);

      const authData = (await authRes
        .json()
        .catch(() => ({}))) as ImageKitAuthResponse;

      if (!authRes.ok || !authData.signature) {
        throw new Error(
          authData.error || "Could not authorize upload with ImageKit."
        );
      }

      if (file.size > authData.maxFileSizeBytes) {
        throw new Error(
          `File exceeds maximum size (${formatBytes(authData.maxFileSizeBytes)}).`
        );
      }

      const formData = new FormData();
      formData.append("file", file);
      formData.append("fileName", file.name);
      formData.append("publicKey", authData.publicKey);
      formData.append("signature", authData.signature);
      formData.append("expire", String(authData.expire));
      formData.append("token", authData.token);
      formData.append("folder", authData.folder);
      formData.append("useUniqueFileName", "true");
      formData.append(
        "isPrivateFile",
        authData.isPrivateFile ? "true" : "false"
      );
      formData.append("responseFields", "isPrivateFile,filePath,size,url,name");

      const uploadResponse = await new Promise<{
        fileId: string;
        filePath: string;
        url: string;
        name: string;
        size: number;
      }>((resolve, reject) => {
        const xhr = new XMLHttpRequest();
        xhrRef.current = xhr;

        xhr.open("POST", "https://upload.imagekit.io/api/v1/files/upload");

        xhr.upload.onprogress = (event) => {
          if (event.lengthComputable) {
            const pct = Math.min(
              99,
              Math.max(5, Math.round((event.loaded / event.total) * 100))
            );
            setProgress(pct);
          }
        };

        xhr.onload = () => {
          xhrRef.current = null;
          let parsed: {
            fileId?: string;
            filePath?: string;
            url?: string;
            name?: string;
            size?: number;
            message?: string;
          } = {};
          try {
            parsed = JSON.parse(xhr.responseText);
          } catch {
            // Non-JSON response
          }

          if (xhr.status >= 200 && xhr.status < 300 && parsed.filePath) {
            resolve({
              fileId: parsed.fileId ?? "",
              filePath: parsed.filePath,
              url: parsed.url ?? `${authData.urlEndpoint}${parsed.filePath}`,
              name: parsed.name ?? file.name,
              size: parsed.size ?? file.size,
            });
          } else {
            reject(
              new Error(
                parsed.message ||
                  `ImageKit upload failed (HTTP ${xhr.status}).`
              )
            );
          }
        };

        xhr.onerror = () => {
          xhrRef.current = null;
          reject(new Error("Network error while uploading to ImageKit."));
        };

        xhr.onabort = () => {
          xhrRef.current = null;
          reject(new Error("__ABORTED__"));
        };

        xhr.send(formData);
      });

      setProgress(100);
      await onUploaded({
        ...uploadResponse,
        mimeType: file.type || "application/octet-stream",
        durationSeconds,
      });

      setSuccessMsg(`Uploaded ${file.name}`);
      window.setTimeout(() => setSuccessMsg(null), 3500);
    } catch (err) {
      if (err instanceof Error && err.message === "__ABORTED__") {
        return;
      }
      setError(
        err instanceof Error ? err.message : "Upload failed. Please retry."
      );
    } finally {
      setUploading(false);
      setProgress(0);
      setActiveFileName(null);
      setActiveFileSize(null);
      if (inputRef.current) {
        inputRef.current.value = "";
      }
    }
  };

  const handleFileChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (file) {
      void uploadFile(file);
    }
  };

  const handleDrop = (e: React.DragEvent) => {
    e.preventDefault();
    setDragging(false);
    if (disabled || uploading) return;
    const file = e.dataTransfer.files?.[0];
    if (file) {
      void uploadFile(file);
    }
  };

  const Icon =
    intent === "thumbnail"
      ? ImageIcon
      : intent === "trailer" || intent === "lesson_video"
        ? Film
        : FileUp;

  return (
    <div className="space-y-2">
      <div className="flex items-center justify-between gap-2">
        <label htmlFor={inputId} className="text-xs font-medium text-foreground">
          {label}
        </label>
        <span className="font-mono text-[11px] text-muted-foreground">
          Max {maxSizeLabel}
        </span>
      </div>

      <input
        id={inputId}
        ref={inputRef}
        type="file"
        accept={accept}
        disabled={disabled || uploading}
        onChange={handleFileChange}
        className="sr-only"
      />

      {uploading ? (
        <div className="rounded-xl border border-border-strong bg-card-elevated/70 p-3.5">
          <div className="flex items-center justify-between gap-3">
            <div className="flex min-w-0 items-center gap-2.5">
              <Loader2 className="size-4 shrink-0 animate-spin text-primary" />
              <div className="min-w-0">
                <p className="truncate text-xs font-medium text-foreground">
                  {activeFileName}
                </p>
                <p className="font-mono text-[11px] tabular-nums text-muted-foreground">
                  {activeFileSize ? formatBytes(activeFileSize) : ""} · Uploading
                  to ImageKit ({progress}%)
                </p>
              </div>
            </div>
            <Button
              type="button"
              variant="ghost"
              size="icon"
              onClick={cancelUpload}
              aria-label="Cancel upload"
              className="size-7 shrink-0"
            >
              <X className="size-3.5" />
            </Button>
          </div>
          <Progress value={progress} className="mt-3" />
        </div>
      ) : (
        <div
          onDragOver={(e) => {
            e.preventDefault();
            if (!disabled) setDragging(true);
          }}
          onDragLeave={() => setDragging(false)}
          onDrop={handleDrop}
          className={cn(
            "flex items-center justify-between gap-3 rounded-xl border border-dashed transition-colors",
            compact ? "px-3.5 py-2.5" : "flex-col px-4 py-5 text-center sm:flex-row sm:text-left",
            dragging
              ? "border-primary bg-primary/10"
              : "border-border-strong/70 bg-background/50 hover:border-border-strong hover:bg-card-elevated/40",
            disabled && "opacity-60 pointer-events-none"
          )}
        >
          <div
            className={cn(
              "flex items-center gap-3 min-w-0",
              !compact && "flex-col sm:flex-row"
            )}
          >
            <span className="flex size-9 shrink-0 items-center justify-center rounded-xl border border-border bg-secondary text-primary">
              <Icon className="size-4" strokeWidth={1.75} />
            </span>
            <div className="min-w-0">
              <p className="text-xs font-medium text-foreground">
                Drop file here or browse
              </p>
              {helperText && (
                <p className="mt-0.5 text-[11px] text-muted-foreground">
                  {helperText}
                </p>
              )}
            </div>
          </div>

          <Button
            type="button"
            variant="secondary"
            size="sm"
            disabled={disabled}
            onClick={() => inputRef.current?.click()}
            className="shrink-0"
          >
            <UploadCloud className="size-3.5" />
            Upload
          </Button>
        </div>
      )}

      {error && (
        <p
          role="alert"
          className="inline-flex items-center gap-1.5 text-xs font-medium text-destructive"
        >
          <AlertCircle className="size-3.5 shrink-0" />
          {error}
        </p>
      )}

      {successMsg && (
        <p
          role="status"
          className="inline-flex items-center gap-1.5 text-xs font-medium text-success"
        >
          <CheckCircle2 className="size-3.5 shrink-0" />
          {successMsg}
        </p>
      )}
    </div>
  );
}
