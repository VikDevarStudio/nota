"use client";

import { MagnifyingGlass } from "@phosphor-icons/react";
import { useRouter, useSearchParams } from "next/navigation";
import { useEffect, useRef, useState } from "react";

/** Debounced search input; keeps `?q=` in the URL via router.replace. */
export function SearchBox() {
  const router = useRouter();
  const params = useSearchParams();
  const [value, setValue] = useState(params.get("q") ?? "");
  const first = useRef(true);

  useEffect(() => {
    if (first.current) {
      first.current = false;
      return;
    }
    const t = setTimeout(() => {
      const q = value.trim();
      router.replace(q ? `/cari?q=${encodeURIComponent(q)}` : "/cari");
    }, 300);
    return () => clearTimeout(t);
  }, [value, router]);

  return (
    <label className="relative block min-w-0 flex-1">
      <span className="sr-only">Cari restoran atau menu</span>
      <MagnifyingGlass size={24} aria-hidden="true" className="pointer-events-none absolute top-1/2 left-3 -translate-y-1/2 text-ink-3" />
      <input
        type="search"
        value={value}
        onChange={(e) => setValue(e.target.value)}
        maxLength={60}
        placeholder="Cari restoran atau menu"
        className="h-12 w-full rounded-panel border-[1.5px] border-line-ui bg-white pr-4 pl-11 font-sans text-lead text-ink outline-none placeholder:text-ink-3 focus:border-cobalt focus:shadow-input-focus focus-visible:shadow-input-focus"
      />
    </label>
  );
}
