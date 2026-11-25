"use client";

import Image from "next/image";
import { useRef, useState, type ChangeEvent } from "react";
import { FormError } from "./form-error";
import { labelCls } from "./styles";

const MAX_BYTES = 2 * 1024 * 1024;

/**
 * Photo slot. Compresses in the browser (browser-image-compression) and puts the result into a
 * file input named `name`, so the native FormData carries it. Remount with `key` to clear.
 */
export function PhotoPicker({
  label,
  emptyLabel = "+ Tambah foto",
  initialUrl,
  wide,
  name = "photo",
  onBusyChange,
}: {
  label?: string;
  emptyLabel?: string;
  initialUrl?: string | null;
  wide?: boolean;
  name?: string;
  onBusyChange?: (busy: boolean) => void;
}) {
  const inputRef = useRef<HTMLInputElement>(null);
  const [preview, setPreview] = useState<string | null>(initialUrl ?? null);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string>();

  async function onChange(e: ChangeEvent<HTMLInputElement>) {
    const file = e.target.files?.[0];
    if (!file) return;
    setError(undefined);
    setBusy(true);
    onBusyChange?.(true);
    try {
      const { default: compress } = await import("browser-image-compression");
      const out = await compress(file, { maxSizeMB: 1, maxWidthOrHeight: 1600, fileType: "image/jpeg", useWebWorker: true });
      const jpeg = new File([out], "foto.jpg", { type: "image/jpeg" });
      if (jpeg.size > MAX_BYTES) throw new Error("too big");
      const dt = new DataTransfer();
      dt.items.add(jpeg);
      if (inputRef.current) inputRef.current.files = dt.files;
      if (preview?.startsWith("blob:")) URL.revokeObjectURL(preview);
      setPreview(URL.createObjectURL(jpeg));
    } catch {
      if (inputRef.current) inputRef.current.value = "";
      setError("Foto tidak bisa diproses atau terlalu besar. Coba foto lain.");
    } finally {
      setBusy(false);
      onBusyChange?.(false);
    }
  }

  return (
    <div className="flex flex-col gap-1.5">
      {label && <span className={labelCls}>{label}</span>}
      <label
        className={`press relative flex cursor-pointer items-center justify-center overflow-hidden rounded-panel focus-within:shadow-focus ${
          wide ? "aspect-[16/9] w-full" : "h-28 w-full"
        } ${preview ? "bg-sheet" : "border-[1.5px] border-dashed border-line-ui bg-white"}`}
      >
        <input ref={inputRef} type="file" name={name} accept="image/jpeg,image/png,image/webp" onChange={onChange} className="sr-only" />
        {preview && <Image src={preview} alt="Pratinjau foto" fill unoptimized sizes="390px" className="object-cover" />}
        {preview ? (
          <span className="absolute bottom-2 right-2 rounded-full bg-white px-3 py-1.5 font-sans text-small font-semibold text-ink shadow-l2">
            {busy ? "Memproses…" : "Ganti foto"}
          </span>
        ) : (
          <span className="font-sans text-body font-semibold text-cobalt">{busy ? "Memproses…" : emptyLabel}</span>
        )}
      </label>
      <FormError message={error} />
    </div>
  );
}
