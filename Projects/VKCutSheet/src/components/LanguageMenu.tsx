import { useEffect, useRef, useState } from "react";
import { useI18n } from "../i18n/I18nProvider";
import { LANGUAGE_NAMES } from "../i18n/language";
import { Flag } from "./Flag";
import { Icon } from "./Icon";

export function LanguageMenu() {
  const { language, languages, setLanguage, t } = useI18n();
  const [open, setOpen] = useState(false);
  const rootRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    if (!open) {
      return;
    }
    const onPointerDown = (event: PointerEvent) => {
      if (!rootRef.current?.contains(event.target as Node)) {
        setOpen(false);
      }
    };
    const onKeyDown = (event: KeyboardEvent) => {
      if (event.key === "Escape") {
        setOpen(false);
        rootRef.current?.querySelector("button")?.focus();
      }
    };
    document.addEventListener("pointerdown", onPointerDown);
    document.addEventListener("keydown", onKeyDown);
    return () => {
      document.removeEventListener("pointerdown", onPointerDown);
      document.removeEventListener("keydown", onKeyDown);
    };
  }, [open]);

  return (
    <div ref={rootRef} className="relative">
      <button
        type="button"
        className="chip h-9 gap-1.5 px-2.5"
        aria-haspopup="listbox"
        aria-expanded={open}
        aria-label={`${t.language}: ${LANGUAGE_NAMES[language]}`}
        title={t.language}
        onClick={() => setOpen((value) => !value)}
      >
        <Flag language={language} size={22} />
        <span lang={language}>{LANGUAGE_NAMES[language]}</span>
        <Icon name="down" size={12} />
      </button>
      {open ? (
        <ul
          role="listbox"
          aria-label={t.language}
          className="glass toast absolute end-0 top-full z-30 mt-2 w-48 rounded-2xl bg-[var(--menu)] p-1.5"
        >
          {languages.map((item) => (
            <li key={item} role="presentation">
              <button
                type="button"
                role="option"
                aria-selected={item === language}
                className={`flex w-full items-center gap-3 rounded-xl px-2.5 py-2.5 text-start text-sm font-medium transition-colors hover:bg-[var(--fill)] ${
                  item === language ? "bg-[var(--accent-soft)]" : ""
                }`}
                onClick={() => {
                  setLanguage(item);
                  setOpen(false);
                }}
              >
                <Flag language={item} size={30} />
                <span className="flex-1" lang={item}>
                  {LANGUAGE_NAMES[item]}
                </span>
                {item === language ? (
                  <span className="text-[var(--accent)]">
                    <Icon name="check" size={16} />
                  </span>
                ) : null}
              </button>
            </li>
          ))}
        </ul>
      ) : null}
    </div>
  );
}
