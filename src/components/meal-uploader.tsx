"use client";

import Image from "next/image";
import { ChangeEvent, DragEvent, useCallback, useRef, useState } from "react";

interface MealUploaderProps {
  onFileSelected?: (file: File) => void;
}

export function MealUploader({ onFileSelected }: MealUploaderProps) {
  const inputRef = useRef<HTMLInputElement>(null);
  const [file, setFile] = useState<File | null>(null);
  const [previewUrl, setPreviewUrl] = useState<string | null>(null);
  const [isDragging, setIsDragging] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const revokePreview = useCallback(() => {
    if (previewUrl) {
      URL.revokeObjectURL(previewUrl);
    }
  }, [previewUrl]);

  const acceptFile = useCallback((nextFile: File) => {
    if (!nextFile.type.startsWith("image/")) {
      setError("Escolha uma imagem JPG, PNG, WebP ou HEIC.");
      return;
    }

    revokePreview();
    setFile(nextFile);
    setPreviewUrl(URL.createObjectURL(nextFile));
    setError(null);
    onFileSelected?.(nextFile);
  }, [onFileSelected, revokePreview]);

  const onFiles = useCallback((files: FileList | null) => {
    const nextFile = files?.[0];
    if (!nextFile) return;
    acceptFile(nextFile);
  }, [acceptFile]);

  const onInputChange = (event: ChangeEvent<HTMLInputElement>) => {
    onFiles(event.target.files);
    event.currentTarget.value = "";
  };

  const onDrop = (event: DragEvent<HTMLDivElement>) => {
    event.preventDefault();
    setIsDragging(false);
    onFiles(event.dataTransfer.files);
  };

  return (
    <section className="rounded-[2rem] border border-white/10 bg-slate-900/70 p-6 shadow-2xl shadow-black/30 backdrop-blur-xl">
      <div
        onDragEnter={(event) => {
          event.preventDefault();
          setIsDragging(true);
        }}
        onDragOver={(event) => event.preventDefault()}
        onDragLeave={(event) => {
          event.preventDefault();
          setIsDragging(false);
        }}
        onDrop={onDrop}
        className={[
          "group relative flex min-h-[420px] cursor-pointer flex-col items-center justify-center rounded-[1.75rem] border-2 border-dashed p-8 text-center transition",
          isDragging
            ? "border-emerald-300 bg-emerald-300/10"
            : "border-slate-700 bg-slate-950/60 hover:border-emerald-300/60 hover:bg-slate-900",
        ].join(" ")}
        onClick={() => inputRef.current?.click()}
        role="button"
        tabIndex={0}
        onKeyDown={(event) => {
          if (event.key === "Enter" || event.key === " ") {
            event.preventDefault();
            inputRef.current?.click();
          }
        }}
      >
        <input
          ref={inputRef}
          type="file"
          accept="image/*"
          className="hidden"
          onChange={onInputChange}
          aria-label="Escolher foto da refeição"
        />

        {previewUrl && file ? (
          <div className="w-full">
            <div className="relative h-[320px] overflow-hidden rounded-[1.5rem] border border-white/10 bg-slate-950">
              <Image
                src={previewUrl}
                alt={`Pré-visualização de ${file.name}`}
                fill
                unoptimized
                className="object-contain"
              />
            </div>
            <div className="mt-5 flex flex-wrap items-center justify-between gap-3 rounded-3xl bg-white/[0.04] p-4 text-left">
              <div>
                <p className="font-medium text-white">{file.name}</p>
                <p className="text-sm text-slate-500">{formatBytes(file.size)}</p>
              </div>
              <button
                type="button"
                onClick={(event) => {
                  event.stopPropagation();
                  revokePreview();
                  setFile(null);
                  setPreviewUrl(null);
                  setError(null);
                }}
                className="rounded-full border border-white/10 px-4 py-2 text-sm font-medium text-slate-300 transition hover:border-rose-300/40 hover:text-rose-200"
              >
                Remover
              </button>
            </div>
          </div>
        ) : (
          <div className="max-w-md">
            <div className="mx-auto grid h-20 w-20 place-items-center rounded-[1.5rem] bg-emerald-300/10 text-4xl text-emerald-200 ring-1 ring-emerald-300/20 transition group-hover:scale-105">
              ↑
            </div>
            <h2 className="mt-6 text-2xl font-semibold tracking-tight text-white">
              Arraste sua foto aqui
            </h2>
            <p className="mt-3 text-slate-400">
              ou clique para escolher um arquivo do seu dispositivo.
            </p>
            <button
              type="button"
              onClick={(event) => {
                event.stopPropagation();
                inputRef.current?.click();
              }}
              className="mt-7 rounded-full bg-emerald-300 px-6 py-3 font-semibold text-slate-950 shadow-[0_0_34px_rgba(52,211,153,0.28)] transition hover:bg-emerald-200 focus:outline-none focus:ring-2 focus:ring-emerald-200 focus:ring-offset-2 focus:ring-offset-slate-950"
            >
              Selecionar foto
            </button>
          </div>
        )}
      </div>

      {error ? (
        <p className="mt-4 rounded-2xl border border-rose-300/20 bg-rose-300/10 px-4 py-3 text-sm text-rose-200">
          {error}
        </p>
      ) : (
        <p className="mt-4 text-sm text-slate-500">
          Formatos aceitos: JPG, PNG, WebP e HEIC. A análise por IA será adicionada em seguida.
        </p>
      )}
    </section>
  );
}

function formatBytes(bytes: number) {
  if (bytes < 1024) return `${bytes} B`;
  if (bytes < 1024 * 1024) return `${(bytes / 1024).toFixed(1)} KB`;
  return `${(bytes / 1024 / 1024).toFixed(1)} MB`;
}
