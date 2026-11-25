import { ForkKnife } from "@phosphor-icons/react/ssr";
import Image from "next/image";

/** Square menu photo (8px radius); placeholder block when there is no photo. */
export function Thumb({ url, size = 48 }: { url: string | null; size?: number }) {
  return (
    <span
      className="relative flex shrink-0 items-center justify-center overflow-hidden rounded-badge bg-sheet text-ink-3"
      style={{ width: size, height: size }}
    >
      {url ? <Image src={url} alt="" fill unoptimized sizes={`${size}px`} className="object-cover" /> : <ForkKnife size={size / 2} />}
    </span>
  );
}
