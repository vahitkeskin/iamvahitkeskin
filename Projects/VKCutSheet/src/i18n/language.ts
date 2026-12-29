export type Language = "tr" | "en" | "ar";

export const LANGUAGES: Language[] = ["tr", "en", "ar"];

export const LANGUAGE_NAMES: Record<Language, string> = {
  tr: "Türkçe",
  en: "English",
  ar: "العربية",
};

const LANGUAGE_STORAGE_KEY = "vkcutsheet-language";

function isLanguage(value: string | null | undefined): value is Language {
  return value === "tr" || value === "en" || value === "ar";
}

export function detectSystemLanguage(locale = navigator.language): Language {
  const code = locale?.toLowerCase().split(/[-_]/)[0];
  return isLanguage(code) ? code : "en";
}

export function orderLanguages(system: Language): Language[] {
  return [system, ...LANGUAGES.filter((language) => language !== system)];
}

export function readInitialLanguage(): Language {
  try {
    const stored = localStorage.getItem(LANGUAGE_STORAGE_KEY);
    if (isLanguage(stored)) {
      return stored;
    }
  } catch {
    // Fall back to the device language.
  }
  return detectSystemLanguage();
}

export function persistLanguage(language: Language): void {
  try {
    localStorage.setItem(LANGUAGE_STORAGE_KEY, language);
  } catch {
    // Ignore quota / private-mode failures.
  }
}
