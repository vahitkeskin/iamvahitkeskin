import { OUTPUT_FORMATS } from "../constants";
import type { OutputFormat, ThemePreference } from "../types";
import { Icon, type IconName } from "./Icon";

interface HeaderProps {
  preference: ThemePreference;
  onThemeChange: (preference: ThemePreference) => void;
  outputFormat: OutputFormat;
  onOutputFormatChange: (format: OutputFormat) => void;
  busy: boolean;
}

const THEMES: Record<ThemePreference, { icon: IconName; label: string; next: ThemePreference }> = {
  system: { icon: "auto", label: "Sistem", next: "light" },
  light: { icon: "sun", label: "Açık", next: "dark" },
  dark: { icon: "moon", label: "Koyu", next: "system" },
};

export function Header({ preference, onThemeChange, outputFormat, onOutputFormatChange, busy }: HeaderProps) {
  const theme = THEMES[preference];
  return (
    <header className="glass z-20 flex shrink-0 flex-wrap items-center gap-x-3 gap-y-2 px-3 py-2.5 md:flex-nowrap md:px-4">
      <div className="flex min-w-0 flex-1 items-center gap-2.5">
        <span className="flex h-9 w-9 shrink-0 items-center justify-center rounded-xl bg-[var(--accent)] text-white shadow-sm">
          <Icon name="scissors" />
        </span>
        <div className="min-w-0">
          <h1 className="text-[17px] font-semibold leading-tight tracking-tight">VKCutSheet</h1>
          <p className="hidden truncate text-xs text-[var(--muted)] lg:block">
            {outputFormat === "png"
              ? "Görseli kağıtsız, istediğiniz ölçüde hazırlayın."
              : "Görseli kesim çerçeveli baskı sayfasına yerleştirin."}
          </p>
        </div>
      </div>

      <div
        role="group"
        aria-label="Çıktı türü"
        className="segmented order-last w-full md:order-none md:w-auto"
      >
        {(Object.keys(OUTPUT_FORMATS) as OutputFormat[]).map((format) => (
          <button
            key={format}
            type="button"
            aria-pressed={outputFormat === format}
            disabled={busy}
            className="md:px-4"
            onClick={() => onOutputFormatChange(format)}
          >
            {OUTPUT_FORMATS[format].label}
            <span className="text-[11px] font-normal text-[var(--muted)]">
              {" "}
              {OUTPUT_FORMATS[format].hint}
            </span>
          </button>
        ))}
      </div>

      <div className="flex items-center justify-end md:flex-1">
        <button
          type="button"
          className="chip h-9 px-3"
          onClick={() => onThemeChange(theme.next)}
          aria-label={`Tema: ${theme.label}. ${THEMES[theme.next].label} temasına geç`}
          title={`Tema: ${theme.label}`}
        >
          <Icon name={theme.icon} size={16} />
          {theme.label}
        </button>
      </div>
    </header>
  );
}
