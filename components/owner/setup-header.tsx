export const SETUP_STEPS = ["Profil", "Menu", "Meja"] as const;

/** "Langkah N dari 3 · <step>" with 3 segments (DESIGN.md setup progress). */
export function SetupHeader({ step, title }: { step: 1 | 2 | 3; title: string }) {
  return (
    <header className="flex flex-col gap-3 pt-6">
      <div className="flex flex-col gap-2">
        <p className="font-sans text-small font-medium text-ink-2">
          Langkah {step} dari 3 · {SETUP_STEPS[step - 1]}
        </p>
        <div className="flex gap-1" aria-hidden="true">
          {SETUP_STEPS.map((s, i) => (
            <span key={s} className={`h-1 flex-1 rounded-[2px] ${i < step ? "bg-cobalt" : "bg-line"}`} />
          ))}
        </div>
      </div>
      <h1 className="font-display text-title font-bold text-ink">{title}</h1>
    </header>
  );
}
