import { OUTPUT_FORMATS } from "../constants";
import { useI18n } from "../i18n/I18nProvider";
import type { OutputFormat, ThemePreference } from "../types";
import { Icon, type IconName } from "./Icon";
import { LanguageMenu } from "./LanguageMenu";

interface HeaderProps {
  preference: ThemePreference;
  onThemeChange: (preference: ThemePreference) => void;
  outputFormat: OutputFormat;
  onOutputFormatChange: (format: OutputFormat) => void;
  busy: boolean;
}

const THEMES: Record<ThemePreference, { icon: IconName; next: ThemePreference }> = {
  system: { icon: "auto", next: "light" },
  light: { icon: "sun", next: "dark" },
  dark: { icon: "moon", next: "system" },
};

export function Header({ preference, onThemeChange, outputFormat, onOutputFormatChange, busy }: HeaderProps) {
  const { t } = useI18n();
  const theme = THEMES[preference];
  const themeLabels: Record<ThemePreference, string> = {
    system: t.themeSystem,
    light: t.themeLight,
    dark: t.themeDark,
  };
  return (
    <header className="glass relative z-20 flex shrink-0 flex-wrap items-center gap-x-2 gap-y-2 px-3 py-2.5 md:gap-x-3 md:flex-nowrap md:px-4">
      <div className="flex min-w-0 flex-1 items-center gap-2.5">
        <span className="flex h-9 w-9 shrink-0 items-center justify-center max-[359px]:hidden rounded-xl bg-[var(--accent)] text-white shadow-sm">
          <Icon name="scissors" />
        </span>
        <div className="min-w-0">
          <h1 className="truncate text-[17px] font-semibold leading-tight tracking-tight">VKCutSheet</h1>
          <p className="hidden truncate text-xs text-[var(--muted)] lg:block">
            {outputFormat === "png" ? t.taglinePaperless : t.taglinePaper}
          </p>
        </div>
      </div>

      <div
        role="group"
        aria-label={t.outputType}
        className="segmented order-last w-full md:order-none md:w-auto"
      >
        {(Object.keys(OUTPUT_FORMATS) as OutputFormat[]).map((format) => (
          <button
            key={format}
            type="button"
            aria-pressed={outputFormat === format}
            disabled={busy}
            className="px-1.5 md:px-4"
            onClick={() => onOutputFormatChange(format)}
          >
            {format === "png" ? t.paperless : t.withPaper}{" "}
            <bdi dir="ltr" className="text-[11px] font-normal text-[var(--muted)]">
              {OUTPUT_FORMATS[format]}
            </bdi>
          </button>
        ))}
      </div>

      <div className="flex items-center justify-end gap-1.5 md:flex-1">
        <LanguageMenu />
        <button
          type="button"
          className="chip h-9 min-w-9 px-2.5 lg:px-3"
          onClick={() => onThemeChange(theme.next)}
          aria-label={t.themeSwitch(themeLabels[preference], themeLabels[theme.next])}
          title={`${t.theme}: ${themeLabels[preference]}`}
        >
          <Icon name={theme.icon} size={16} />
          <span className="hidden lg:inline">{themeLabels[preference]}</span>
        </button>
      </div>
    </header>
  );
}
