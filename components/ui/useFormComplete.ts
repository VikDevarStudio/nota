"use client";

import { useCallback, useState, type FormEvent } from "react";

/**
 * Tracks whether a form's required fields/checkboxes (and pattern/minLength/custom validity) are satisfied,
 * so the submit button can look disabled until then. Spread `{ ref, onChange }` onto the <form>.
 */
export function useFormComplete() {
  const [complete, setComplete] = useState(false);
  // Not memoized on purpose: React calls it after every render, so field swaps (mode tabs, reset) re-check too.
  const ref = (f: HTMLFormElement | null) => {
    if (f) setComplete(f.checkValidity());
  };
  // setTimeout: re-check after React re-renders (fields set custom validity from state during render).
  const onChange = useCallback((e: FormEvent<HTMLFormElement>) => {
    const f = e.currentTarget;
    setTimeout(() => setComplete(f.checkValidity()));
  }, []);
  return { form: { ref, onChange }, complete };
}
