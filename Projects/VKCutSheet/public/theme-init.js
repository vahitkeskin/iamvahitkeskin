(function () {
  var storageKey = "vkcutsheet-theme";
  var legacyKey = "cutsheet-theme";
  var preference = "system";
  try {
    var stored = localStorage.getItem(storageKey) || localStorage.getItem(legacyKey);
    if (stored === "light" || stored === "dark" || stored === "system") {
      preference = stored;
    }
  } catch (error) {
    preference = "system";
  }

  var dark =
    preference === "dark" ||
    (preference === "system" &&
      window.matchMedia("(prefers-color-scheme: dark)").matches);

  var root = document.documentElement;
  root.classList.toggle("dark", dark);
  root.dataset.theme = preference;
  root.style.colorScheme = dark ? "dark" : "light";

  var supported = ["tr", "en", "ar"];
  var language = (navigator.language || "").toLowerCase().split(/[-_]/)[0];
  if (supported.indexOf(language) === -1) language = "en";
  try {
    var storedLanguage = localStorage.getItem("vkcutsheet-language");
    if (supported.indexOf(storedLanguage) !== -1) language = storedLanguage;
  } catch (error) {}
  root.lang = language;
  root.dir = language === "ar" ? "rtl" : "ltr";
})();
