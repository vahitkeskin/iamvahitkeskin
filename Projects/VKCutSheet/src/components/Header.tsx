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
    <header className="panel z-20 shrink-0 border-x-0 border-t-0 px-3 py-3 pt-[max(0.75rem,env(safe-area-inset-top))] sm:px-4">
      <div className="flex flex-col gap-3 lg:flex-row lg:items-center lg:justify-between">
        <div className="flex items-start justify-between gap-3">
          <div className="min-w-0">
            <h1 className="text-lg font-semibold tracking-tight">VKCutSheet</h1>
            <p className="hidden text-sm text-[var(--muted)] sm:block">
              Görseli kesim çerçeveli baskı sayfasına yerleştirin.
            </p>
          </div>
          <label className="flex shrink-0 items-center gap-2 text-xs text-[var(--muted)]">
            Tema
            <select
              className="field w-auto py-1.5 text-sm"
              value={preference}
              onChange={(event) => onThemeChange(event.target.value as ThemePreference)}
            >
              <option value="light">Açık</option>
              <option value="dark">Kapalı</option>
              <option value="system">Sistem</option>
            </select>
          </label>
        </div>

        <div className="grid grid-cols-3 gap-2 sm:flex">
          <button
            type="button"
            className="btn btn-primary"
            onClick={onExportPdf}
            disabled={busy || !hasSelection}
          >
            PDF indir
          </button>
          <button
            type="button"
            className="btn"
            onClick={onExportZip}
            disabled={busy || checkedCount === 0}
          >
            {checkedCount > 1 ? `ZIP (${checkedCount})` : "ZIP indir"}
          </button>
          <button
            type="button"
            className="btn"
            onClick={onPrint}
            disabled={busy || checkedCount === 0}
          >
            Yazdır
          </button>
        </div>
      </div>
    </header>
  );
}
