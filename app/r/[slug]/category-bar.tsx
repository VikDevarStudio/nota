"use client";

import { useState } from "react";
import { Chip } from "@/components/ui";

/** Horizontal chip bar; tapping scrolls to the matching menu section. */
export function CategoryBar({ categories }: { categories: { id: string; name: string }[] }) {
  const [active, setActive] = useState(categories[0]?.id);
  if (categories.length < 2) return null;
  return (
    <nav aria-label="Kategori menu" className="sticky top-0 z-10 bg-paper py-2">
      <div className="flex gap-2 overflow-x-auto [scrollbar-width:none] px-4 py-1">
        {categories.map((c) => (
          <Chip
            key={c.id}
            selected={active === c.id}
            onClick={() => {
              setActive(c.id);
              const reduce = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
              document.getElementById(`kat-${c.id}`)?.scrollIntoView({ behavior: reduce ? "auto" : "smooth", block: "start" });
            }}
          >
            {c.name}
          </Chip>
        ))}
      </div>
    </nav>
  );
}
