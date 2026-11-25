export function Loading() {
  return (
    <div className="flex flex-1 items-center justify-center py-16" role="status" aria-label="Memuat">
      <span className="size-8 animate-spin rounded-full border-4 border-line border-t-cobalt" />
    </div>
  );
}
