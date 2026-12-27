import type { ThemePreference } from "../types";

interface HeaderProps {
  preference: ThemePreference;
  onThemeChange: (preference: ThemePreference) => void;
  onExportPdf: () => void;
  onExportZip: () => void;
  onPrint: () => void;
  busy: boolean;
  checkedCount: number;
  hasSelection: boolean;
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
  checkedCount,
  hasSelection,
}: HeaderProps) {
  return (
    <header className="glass z-20 mx-2 mt-[max(0.5rem,env(safe-area-inset-top))] flex shrink-0 flex-col gap-2 rounded-[22px] px-3 py-2.5 sm:mx-3 sm:mt-3 sm:flex-row sm:flex-wrap sm:items-center sm:justify-between sm:gap-3 sm:rounded-[24px] sm:px-4 sm:py-3">
      <div className="flex items-center justify-between gap-3">
        <div className="min-w-0">
          <p className="text-[10px] font-semibold uppercase tracking-[0.18em] text-[var(--muted)] sm:text-[11px] sm:tracking-[0.22em]">
            Baskı stüdyosu
          </p>
          <h1 className="text-lg font-semibold tracking-tight sm:text-xl">VKCutSheet</h1>
        </div>
        <div className="flex shrink-0 rounded-full bg-black/5 p-1 dark:bg-white/8 sm:hidden">
          {THEMES.map((theme) => (
            <button
              key={theme.id}
              type="button"
              className={`pressable min-h-9 rounded-full px-2 py-1.5 text-[11px] font-semibold min-[360px]:px-2.5 min-[360px]:text-xs ${
                preference === theme.id ? "bg-[var(--accent)] text-white" : "text-[var(--muted)]"
              }`}
              onClick={() => onThemeChange(theme.id)}
            >
              {theme.label}
            </button>
          ))}
        </div>
      </div>

      <div className="hidden rounded-full bg-black/5 p-1 dark:bg-white/8 sm:flex">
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

      <div className="grid grid-cols-3 gap-2 sm:flex sm:flex-wrap">
        <button
          type="button"
          className="pressable min-h-11 rounded-full bg-[var(--accent)] px-2 py-2 text-sm font-semibold text-white disabled:opacity-50 sm:px-3.5"
          onClick={onExportPdf}
          disabled={busy || !hasSelection}
        >
          PDF indir
        </button>
        <button
          type="button"
          className="pressable min-h-11 rounded-full bg-black/8 px-2 py-2 text-sm font-semibold dark:bg-white/10 disabled:opacity-50 sm:px-3.5"
          onClick={onExportZip}
          disabled={busy || checkedCount === 0}
        >
          {checkedCount > 1 ? `ZIP (${checkedCount})` : "ZIP indir"}
        </button>
        <button
          type="button"
          className="pressable min-h-11 rounded-full bg-black/8 px-2 py-2 text-sm font-semibold dark:bg-white/10 disabled:opacity-50 sm:px-3.5"
          onClick={onPrint}
          disabled={busy || checkedCount === 0}
        >
          Yazdır
        </button>
      </div>
    </header>
  );
}
