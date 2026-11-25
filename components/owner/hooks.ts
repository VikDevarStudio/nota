"use client";

import { useRouter } from "next/navigation";
import { useActionState, useOptimistic, useState, useTransition, type FormEvent } from "react";
import type { ActionResult } from "@/app/owner/actions";

type FormAction = (prev: ActionResult, formData: FormData) => Promise<ActionResult>;

/**
 * Wraps a server action for a <form onSubmit>. Unlike `<form action>`, React does not reset
 * the fields after a failed save, so owners never lose what they typed.
 */
export function useSubmit(action: FormAction, onSuccess?: (result: ActionResult) => void) {
  const [state, formAction, pending] = useActionState<ActionResult, FormData>(
    async (prev, formData) => {
      const result = await action(prev, formData);
      if (result.ok) onSuccess?.(result);
      return result;
    },
    { ok: false },
  );
  const [, startTransition] = useTransition();
  const onSubmit = (e: FormEvent<HTMLFormElement>) => {
    e.preventDefault();
    const formData = new FormData(e.currentTarget);
    startTransition(() => formAction(formData));
  };
  return { state, pending, onSubmit };
}

/** Optimistic value for toggles that call an action directly; reverts and exposes the error on failure. */
export function useOptimisticAction<T>(value: T, run: (next: T) => Promise<ActionResult>) {
  const router = useRouter();
  const [optimistic, setOptimistic] = useOptimistic(value);
  const [error, setError] = useState<string>();
  const [, startTransition] = useTransition();
  const set = (next: T) => {
    setError(undefined);
    startTransition(async () => {
      setOptimistic(next);
      const result = await run(next);
      if (result.ok) router.refresh();
      else setError(result.error ?? "Gagal menyimpan. Coba lagi.");
    });
  };
  return { value: optimistic, set, error };
}
