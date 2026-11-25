import { CaretDown } from "@phosphor-icons/react/ssr";
import type { SelectHTMLAttributes } from "react";
import { inputCls, labelCls } from "./styles";

/** Native select styled like ui/Field. */
export function SelectField({
  label,
  id,
  children,
  ...rest
}: { label: string; id: string } & Omit<SelectHTMLAttributes<HTMLSelectElement>, "id">) {
  return (
    <div className="flex flex-col gap-1.5">
      <label htmlFor={id} className={labelCls}>
        {label}
      </label>
      <div className="relative">
        <select id={id} className={`${inputCls} h-12 appearance-none pr-11`} {...rest}>
          {children}
        </select>
        <CaretDown size={20} className="pointer-events-none absolute right-4 top-1/2 -translate-y-1/2 text-ink-2" />
      </div>
    </div>
  );
}
