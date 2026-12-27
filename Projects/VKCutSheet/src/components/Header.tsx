import type { ThemePreference } from "../types";

interface HeaderProps {
  preference: ThemePreference;
  onThemeChange: (preference: ThemePreference) => void;
  onExportPdf: () => void;
  onExportZip: () => void;
  onPrint: () => void;
  busy: boolean;
  queueCount: number;
}

const THEMES: Array<{ id: ThemePreference; label: string }> = [
  { id: "light", label: "Açık" },
  { id: "dark", label: "Kapalı" },
  { id: "system", label: "Sistem" },
];

export function Header({
  preference,
  onThemeChange,
  onExportPdf,
  onExportZip,
  onPrint,
  busy,
  queueCount,
}: HeaderProps) {
  return (
    <header className="glass z-20 mx-3 mt-3 flex shrink-0 flex-wrap items-center justify-between gap-3 rounded-[24px] px-4 py-3">
      <div>
        <p className="text-[11px] font-semibold uppercase tracking-[0.22em] text-[var(--muted)]">
          Baskı stüdyosu
        </p>
        <h1 className="text-xl font-semibold tracking-tight">CutSheet</h1>
      </div>

      <div className="flex rounded-full bg-black/5 p-1 dark:bg-white/8">
        {THEMES.map((theme) => (
          <button
            key={theme.id}
            type="button"
            className={`pressable rounded-full px-3 py-1.5 text-xs font-semibold ${
              preference === theme.id ? "bg-[var(--accent)] text-white" : "text-[var(--muted)]"
            }`}
            onClick={() => onThemeChange(theme.id)}
          >
            {theme.label}
          </button>
        ))}
      </div>

      <div className="flex flex-wrap gap-2">
        <button
          type="button"
          className="pressable rounded-full bg-[var(--accent)] px-3.5 py-2 text-sm font-semibold text-white disabled:opacity-50"
          onClick={onExportPdf}
          disabled={busy}
        >
          PDF indir
        </button>
        <button
          type="button"
          className="pressable rounded-full bg-black/8 px-3.5 py-2 text-sm font-semibold dark:bg-white/10 disabled:opacity-50"
          onClick={onExportZip}
          disabled={busy || queueCount === 0}
        >
          ZIP indir
        </button>
        <button
          type="button"
          className="pressable rounded-full bg-black/8 px-3.5 py-2 text-sm font-semibold dark:bg-white/10 disabled:opacity-50"
          onClick={onPrint}
          disabled={busy || queueCount === 0}
        >
          Yazdır
        </button>
      </div>
    </header>
  );
}
