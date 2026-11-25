export function FormError({ message }: { message?: string }) {
  if (!message) return null;
  return (
    <p role="alert" className="font-sans text-small text-err-tx">
      {message}
    </p>
  );
}
