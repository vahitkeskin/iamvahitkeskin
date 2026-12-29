import { useI18n } from "../i18n/I18nProvider";
import { APP_VERSION } from "../version";

export function Footer() {
  const { t } = useI18n();
  return (
    <footer className="shrink-0 px-3 pb-[max(0.5rem,env(safe-area-inset-bottom))] pt-0.5 text-center text-[11px] text-[var(--muted)]">
      {t.developedBefore}
      <a
        href="https://vahitkeskin.github.io/iamvahitkeskin/"
        target="_blank"
        rel="noopener noreferrer"
        className="underline underline-offset-2"
      >
        vahitkeskin
      </a>
      {t.developedAfter}
      <p dir="ltr" className="mt-0.5 text-[10px] tabular-nums opacity-80">
        {APP_VERSION}
      </p>
    </footer>
  );
}
