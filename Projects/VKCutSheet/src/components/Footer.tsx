export function Footer() {
  return (
    <footer className="shrink-0 border-t border-[var(--line)] px-3 py-2 pb-[max(0.5rem,env(safe-area-inset-bottom))] text-center text-xs text-[var(--muted)] sm:px-4">
      <a
        href="https://vahitkeskin.github.io/iamvahitkeskin/"
        target="_blank"
        rel="noopener noreferrer"
        className="underline underline-offset-2"
      >
        vahitkeskin
      </a>{" "}
      tarafından geliştirildi
    </footer>
  );
}
