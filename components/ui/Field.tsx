import { useId, type ComponentProps } from "react";
import { cx } from "./cx";

type Props = {
  label: string;
  error?: string;
  helper?: string;
} & Omit<ComponentProps<"input">, "id">;

export function Field({ label, error, helper, className, disabled, ...rest }: Props) {
  const uid = useId();
  const msgId = `${uid}-m`;
  const msg = error ?? helper;
  return (
    <div className={cx("flex flex-col gap-1.5", className)}>
      <label htmlFor={uid} className="font-sans text-small font-medium text-ink-2">
        {label}
        {rest.required && (
          <span aria-hidden className="text-err-tx">
            {" "}*
          </span>
        )}
      </label>
      <input
        id={uid}
        disabled={disabled}
        aria-invalid={error ? true : undefined}
        aria-describedby={msg ? msgId : undefined}
        className={cx(
          "h-12 w-full rounded-panel border-[1.5px] px-4 font-sans text-lead text-ink outline-none placeholder:text-ink-3",
          "focus:border-cobalt focus:shadow-input-focus focus-visible:shadow-input-focus",
          error ? "border-err-tx" : "border-line-ui",
          disabled ? "bg-sheet" : "bg-white",
        )}
        {...rest}
      />
      {msg && (
        <p id={msgId} className={cx("font-sans text-small", error ? "text-err-tx" : "text-ink-2")}>
          {msg}
        </p>
      )}
    </div>
  );
}
