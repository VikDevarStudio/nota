import Image from "next/image";
import Link from "next/link";
import type { ReactNode } from "react";
import { cx } from "./cx";
import { TearLine } from "./TearLine";

type Props = {
  image?: { src: string; alt: string };
  href?: string;
  /** Color class for the tear-line notches; match the surface behind the card. */
  notchClassName?: string;
  className?: string;
  bodyClassName?: string;
  children: ReactNode;
};

export function TicketCard({ image, href, notchClassName, className, bodyClassName, children }: Props) {
  const cls = cx(
    // shrink-0: overflow-hidden drops the flex min-height, so inside a scrolling flex column the card would get squashed.
    "block shrink-0 overflow-hidden rounded-ticket bg-white text-left shadow-l2 transition-[box-shadow,transform] duration-200",
    href && "hover:shadow-l3 active:scale-[0.98] active:duration-100",
    className,
  );
  const inner = (
    <>
      {image && (
        <>
          <div className="relative aspect-[16/10] w-full">
            <Image src={image.src} alt={image.alt} fill sizes="390px" className="object-cover" />
          </div>
          <TearLine notchClassName={notchClassName} />
        </>
      )}
      <div className={cx("p-4", bodyClassName)}>{children}</div>
    </>
  );
  return href ? (
    <Link href={href} className={cls}>
      {inner}
    </Link>
  ) : (
    <div className={cls}>{inner}</div>
  );
}
