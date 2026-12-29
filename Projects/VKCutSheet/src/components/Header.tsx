import { FILE_FORMATS, OUTPUT_FORMATS } from "../constants";
import type { FileFormat, OutputFormat, ThemePreference } from "../types";

interface HeaderProps {
  preference: ThemePreference;
  onThemeChange: (preference: ThemePreference) => void;
  outputFormat: OutputFormat;
  onOutputFormatChange: (format: OutputFormat) => void;
  fileFormat: FileFormat;
  onExport: (format: FileFormat) => void;
  onExportZip: () => void;
  onPrint: () => void;
  busy: boolean;
  checkedCount: number;
  hasSelection: boolean;
}

export function Header({
  preference,
  onThemeChange,
  outputFormat,
  onOutputFormatChange,
  fileFormat,
  onExport,
  onExportZip,
  onPrint,
  busy,
  checkedCount,
  hasSelection,
}: HeaderProps) {
  const paperless = outputFormat === "png";
  const formats: FileFormat[] = paperless ? ["png", "pdf"] : ["pdf"];
  return (
    <header className="panel z-20 shrink-0 border-x-0 border-t-0 px-3 py-2 pt-[max(0.5rem,env(safe-area-inset-top))] sm:px-4 sm:py-3">
      <div className="flex flex-col gap-2 sm:gap-3 lg:flex-row lg:items-center lg:justify-between">
        <div className="flex items-center justify-between gap-3">
          <div className="min-w-0">
            <h1 className="text-lg font-semibold tracking-tight">VKCutSheet</h1>
            <p className="hidden text-sm text-[var(--muted)] sm:block">
              {outputFormat === "png"
                ? "Görseli kağıtsız, istediğiniz ölçüde hazırlayın."
                : "Görseli kesim çerçeveli baskı sayfasına yerleştirin."}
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

        <div className="flex flex-col gap-2 sm:flex-row sm:flex-wrap sm:items-center lg:justify-end">
          <div
            role="group"
            aria-label="Çıktı türü"
            className="grid grid-cols-2 overflow-hidden rounded-lg border border-[var(--line)] text-[13px] sm:text-sm"
          >
            {(Object.keys(OUTPUT_FORMATS) as OutputFormat[]).map((format) => {
              const active = outputFormat === format;
              return (
                <button
                  key={format}
                  type="button"
                  aria-pressed={active}
                  disabled={busy}
                  className={`min-h-9 whitespace-nowrap px-1.5 font-semibold disabled:opacity-60 sm:min-h-10 sm:px-3 ${
                    active
                      ? "bg-[var(--accent)] text-[var(--accent-text)]"
                      : "bg-[var(--panel-strong)] text-[var(--muted)]"
                  }`}
                  onClick={() => onOutputFormatChange(format)}
                >
                  {OUTPUT_FORMATS[format].label}
                  <span className="text-[0.9em] font-normal"> · {OUTPUT_FORMATS[format].hint}</span>
                </button>
              );
            })}
          </div>

          <div
            className={`header-actions grid gap-2 sm:flex ${paperless ? "grid-cols-2" : "grid-cols-3"}`}
          >
            {formats.map((format) => (
              <button
                key={format}
                type="button"
                className="btn btn-primary"
                onClick={() => onExport(format)}
                disabled={busy || !hasSelection}
              >
                {FILE_FORMATS[format]} indir
              </button>
            ))}
            <button
              type="button"
              className="btn"
              onClick={onExportZip}
              disabled={busy || checkedCount === 0}
            >
              {paperless
                ? `${FILE_FORMATS[fileFormat]} ZIP${checkedCount > 1 ? ` (${checkedCount})` : ""}`
                : checkedCount > 1
                  ? `ZIP (${checkedCount})`
                  : "ZIP indir"}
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
      </div>
    </header>
  );
}
