import { APP_VERSION } from "../version";

export function Footer() {
  return (
    <footer className="shrink-0 px-3 pb-[max(0.5rem,env(safe-area-inset-bottom))] pt-0.5 text-center text-[11px] text-[var(--muted)]">
      <a
        href="https://vahitkeskin.github.io/iamvahitkeskin/"
        target="_blank"
        rel="noopener noreferrer"
        className="underline underline-offset-2"
      >
        vahitkeskin
      </a>{" "}
      tarafından geliştirildi
      <p className="mt-0.5 text-[10px] tabular-nums opacity-80">{APP_VERSION}</p>
    </footer>
  );
}
