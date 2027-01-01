import { useId } from "react";

export default function Field({ label, hint, error, children }) {
  const id = useId();
  const described = [hint && `${id}-hint`, error && `${id}-error`].filter(Boolean).join(" ") || undefined;
  return (
    <div>
      <label htmlFor={id} className="font-medium">{label}</label>
      {hint && <p id={`${id}-hint`} className="text-base text-ink-soft">{hint}</p>}
      <div className="mt-1">{children({ id, className: "field", "aria-describedby": described, "aria-invalid": error ? true : undefined })}</div>
      {error && <p id={`${id}-error`} className="mt-1 font-medium text-alert">{error}</p>}
    </div>
  );
}
