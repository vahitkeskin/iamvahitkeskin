import { useState } from "react";

interface NumberFieldProps {
  value: number;
  onChange: (value: number) => void;
  label: string;
  min?: number;
  max?: number;
  className?: string;
}

export function NumberField({ value, onChange, label, min, max, className }: NumberFieldProps) {
  const [draft, setDraft] = useState<string | null>(null);

  return (
    <input
      className={`field ${className ?? ""}`}
      type="number"
      inputMode="decimal"
      min={min}
      max={max}
      step={0.1}
      value={draft ?? value}
      onFocus={() => setDraft(String(value))}
      onBlur={() => {
        setDraft(null);
        if (max !== undefined && min !== undefined) {
          const clamped = Math.min(max, Math.max(min, value));
          if (clamped !== value) {
            onChange(clamped);
          }
        }
      }}
      onChange={(event) => {
        const next = event.target.value;
        setDraft(document.activeElement === event.target ? next : null);
        const parsed = Number(next);
        if (next.trim() !== "" && Number.isFinite(parsed) && parsed > 0) {
          onChange(parsed);
        }
      }}
      aria-label={label}
    />
  );
}
