// Tworzenie nazwy z maski i ustawienia karty. Wspólne dla karty na stronie (content.js) i ustawień (options.js).
globalThis.NameFormat = (() => {
  const TEMPLATES = {
    // Zapis z dokumentacji Jellyfin, np. "Avatar (2009) [imdbid-tt0499549]".
    templateJellyfin: { mask: "{title} ({year}) {ids}", letters: "original", separator: " " },
    templateDots: { mask: "{title}.({year}).{ids}", letters: "lower", separator: "." },
    templateUnderscores: { mask: "{title}_({year})_{ids}", letters: "original", separator: "_" },
    templateShort: { mask: "{title} ({year})", letters: "original", separator: " " }
  };
  const DEFAULT = TEMPLATES.templateJellyfin;
  // Automatyczne zamykanie karty.
  const AUTO_CLOSE = { enabled: true, seconds: 5 };
  const MAX_SECONDS = 3600;
  const ID_FIELDS = { imdb: "imdbid", tvdb: "tvdbid", tmdb: "tmdbid" };
  const FIELDS = ["title", "year", "ids", ...Object.keys(ID_FIELDS)];
  const GROUP = /\([^()]*\)|\[[^[\]]*\]|\{[^{}]*\}/;
  const EMPTY = "\u0001";

  // Tytuł bezpieczny jako nazwa pliku w Windows, Linuksie i macOS.
  function cleanTitle(title) {
    return title
      .normalize("NFC")
      .replace(/[\s\u0000-\u001f\u007f…]+/g, " ")
      // Nawiasy kwadratowe Jellyfin rezerwuje dla identyfikatorów.
      .replace(/[?*"<>[\]]/g, "")
      .replace(/(\S)[:/\\|]+(?=\S)/g, "$1-")
      .replace(/[:/\\|]+/g, " ")
      .replace(/ {2,}/g, " ")
      .replace(/^[. ]+| +$/g, "");
  }

  // Zwraca [klucz tekstu, wartość] opisujące błąd w masce albo null.
  function maskError(mask) {
    const unknown = [...mask.matchAll(/\{([^{}]*)\}/g)].find(([, name]) => !FIELDS.includes(name));
    if (unknown) return ["unknownField", unknown[0]];
    if (!mask.includes("{title}")) return ["titleRequired"];
    if (/[{}]/.test(mask.replace(/\{\w+\}/g, ""))) return ["badBraces"];
    if (/[:/\\|?*"<>\u0000-\u001f]/.test(mask)) return ["badCharacters"];
    return null;
  }

  const idTag = ([key, id]) => `[${key}-${id}]`;

  // Czy maska korzysta z danego identyfikatora, np. "imdbid".
  const usesId = (mask, key) =>
    mask.includes("{ids}") ||
    Object.entries(ID_FIELDS).some(([field, id]) => id === key && mask.includes(`{${field}}`));

  function titleText(name, { letters, separator }) {
    const text = letters === "lower" ? name.toLowerCase() : name;
    if (separator === " ") return text;
    return text
      .replace(/ /g, separator)
      .replace(new RegExp(`\\${separator}{2,}`, "g"), separator)
      .replace(new RegExp(`\\${separator}$`), "");
  }

  function values({ name, year, ids }, format) {
    const byKey = Object.fromEntries(ids);
    return {
      title: titleText(name, format),
      year: year ? String(year) : "",
      ids: ids.map(idTag).join(format.separator),
      ...Object.fromEntries(Object.entries(ID_FIELDS).map(([field, key]) => [field, byKey[key] || ""]))
    };
  }

  function build(item, format) {
    const fields = values(item, format);
    return format.mask
      // Puste pole znika razem z całym nawiasem, w którym stoi.
      .replace(new RegExp(GROUP, "g"), (part) => {
        const used = [...part.matchAll(/\{(\w+)\}/g)].map(([, name]) => name);
        if (used.some((name) => !fields[name])) return EMPTY;
        return part.replace(/\{(\w+)\}/g, (_, name) => fields[name]);
      })
      // Po pustym polu zostaje jeden odstęp zamiast dwóch.
      .replace(/[ ._-]*(?:\u0001[ ._-]*)+/g, (gap) => gap.split(EMPTY).find(Boolean) || "")
      // Windows nie pozwala na kropkę ani spację na końcu nazwy, a kropka na początku ukrywa plik w Linuksie.
      .replace(/^[._\- ]+|[._\- ]+$/g, "");
  }

  // Zmienia odstępy między polami maski; zawartość nawiasów zostaje bez zmian.
  const changeSeparator = (mask, from, to) =>
    mask.replace(new RegExp(`(${GROUP.source})|\\${from}`, "g"), (_, group) => group ?? to);

  async function load() {
    const { nameFormat } = await chrome.storage.local.get("nameFormat");
    return { ...DEFAULT, ...nameFormat };
  }

  async function loadAutoClose() {
    const { autoClose } = await chrome.storage.local.get("autoClose");
    return { ...AUTO_CLOSE, ...autoClose };
  }

  return { TEMPLATES, DEFAULT, AUTO_CLOSE, MAX_SECONDS, loadAutoClose, FIELDS, cleanTitle, maskError, usesId, idTag, values, build, changeSeparator, load };
})();
